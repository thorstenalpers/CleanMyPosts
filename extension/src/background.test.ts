import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ContentMessage } from '$lib/engine/protocol';
import { DEFAULT_SETTINGS, IDLE, SETTINGS_KEY, type RunState } from './protocol';

type Listener = (...args: never[]) => unknown;

const fake = vi.hoisted(() => {
	const listeners: Record<'message' | 'updated' | 'removed', Set<Listener>> = {
		message: new Set(),
		updated: new Set(),
		removed: new Set()
	};
	const event = (name: keyof typeof listeners) => ({
		addListener: (callback: Listener) => void listeners[name].add(callback),
		removeListener: (callback: Listener) => void listeners[name].delete(callback)
	});
	const area = () => {
		const items = new Map<string, unknown>();
		return {
			items,
			get: (key: string) => Promise.resolve({ [key]: items.get(key) }),
			set: (values: Record<string, unknown>) => {
				for (const [key, value] of Object.entries(values)) items.set(key, value);
				return Promise.resolve();
			}
		};
	};
	return {
		listeners,
		session: area(),
		local: area(),
		runs: 0,
		loads: 0,
		tabGone: false,
		event
	};
});

vi.mock('./browser', () => {
	const gone = () => Promise.reject(new Error('No tab with id: 7.'));
	const load = () => {
		if (fake.tabGone) return gone();
		fake.loads++;
		return Promise.resolve();
	};
	return {
		browser: {
			runtime: { sendMessage: () => Promise.resolve(), onMessage: fake.event('message') },
			tabs: {
				get: () => Promise.resolve({ id: 7, url: 'https://x.com/home' }),
				query: () => Promise.resolve([{ id: 7 }]),
				update: load,
				reload: load,
				sendMessage: (_tab: number, message: { kind: string }) => {
					if (fake.tabGone) return gone();
					if (message.kind === 'run') fake.runs++;
					return Promise.resolve({ started: true });
				},
				onUpdated: fake.event('updated'),
				onRemoved: fake.event('removed')
			},
			storage: { session: fake.session, local: fake.local }
		}
	};
});

const emit = (name: keyof typeof fake.listeners, ...args: unknown[]) =>
	[...fake.listeners[name]].forEach((callback) => callback(...(args as never[])));
const command = (message: unknown) =>
	new Promise((resolve) => emit('message', message, {}, resolve));
const report = (message: Partial<ContentMessage>) =>
	emit('message', { kind: 'content', message }, {}, () => {});
const pageLoaded = () => emit('updated', 7, { status: 'complete' });
const state = () => fake.session.items.get('runState') as RunState;
const settled = () => new Promise((resolve) => setTimeout(resolve, 30));

/** Up to the point where the first round has deleted two and the list is loading again. */
async function betweenRounds(): Promise<void> {
	void command({ kind: 'start', platform: 'x', actions: ['deleteFollowing'] });
	await vi.waitFor(() => expect(fake.loads).toBe(1));
	pageLoaded();
	await vi.waitFor(() => expect(fake.runs).toBe(1));
	report({ type: 'done', requestId: 'deleteFollowing', deletedCount: 2 });
	await vi.waitFor(() => expect(fake.loads).toBe(2));
}

describe('a run that is interrupted', () => {
	beforeEach(async () => {
		Object.assign(fake, { runs: 0, loads: 0, tabGone: false });
		fake.listeners.updated.clear();
		fake.session.items.clear();
		fake.session.items.set('runState', { ...IDLE, userName: 'testuser' });
		fake.local.items.set(SETTINGS_KEY, {
			...DEFAULT_SETTINGS,
			timeouts: { waitAfterDelete: 0, waitBetweenRetryDeleteAttempts: 0, waitAfterDocumentLoad: 0 }
		});
		if (fake.listeners.message.size === 0) await import('./background');
	});

	it('goes on to the next round when nobody interferes', async () => {
		await betweenRounds();
		pageLoaded();
		await vi.waitFor(() => expect(fake.runs).toBe(2));
		expect(state()).toMatchObject({ status: 'running', totalCount: 2 });
	});

	// The reload that Stop does used to be what the next round was waiting for.
	it('deletes nothing more once it was stopped between two rounds', async () => {
		await betweenRounds();
		await command({ kind: 'stop' });
		pageLoaded();
		await settled();
		expect(fake.runs).toBe(1);
		expect(state().status).toBe('idle');
	});

	it('can be stopped when its tab is gone', async () => {
		await betweenRounds();
		fake.tabGone = true;
		await command({ kind: 'stop' });
		expect(state().status).toBe('idle');
	});

	it('ends by itself when its tab is closed, and only then', async () => {
		await betweenRounds();
		emit('removed', 8);
		await settled();
		expect(state().status).toBe('running');
		emit('removed', 7);
		await vi.waitFor(() => expect(state().status).toBe('error'));
		expect(state()).toMatchObject({ totalCount: 2, queue: [] });
	});

	it('says so when the next round cannot be opened', async () => {
		void command({ kind: 'start', platform: 'x', actions: ['deleteFollowing'] });
		await vi.waitFor(() => expect(fake.loads).toBe(1));
		pageLoaded();
		await vi.waitFor(() => expect(fake.runs).toBe(1));
		fake.tabGone = true;
		report({ type: 'done', requestId: 'deleteFollowing', deletedCount: 2 });
		await vi.waitFor(() => expect(state().status).toBe('error'));
		expect(state().message).toContain('No tab');
	});

	it('is not brought back by a report that arrives after the stop', async () => {
		await betweenRounds();
		await command({ kind: 'stop' });
		report({ type: 'progress', requestId: 'deleteFollowing', deletedCount: 1 });
		report({ type: 'done', requestId: 'deleteFollowing', deletedCount: 1 });
		await settled();
		expect(state().status).toBe('idle');
	});
});
