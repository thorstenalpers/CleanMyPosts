import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { ANSWER_EVENT, COMMAND_EVENT, receive, REPORT_EVENT, send } from './page-protocol';
import type { PageCommand } from './page-protocol';
import type { ContentReport } from './protocol';

const fake = vi.hoisted(() => ({
	sent: [] as ContentReport[],
	listeners: [] as ((message: unknown, sender: unknown, respond: () => void) => void)[]
}));

vi.mock('./browser', () => ({
	browser: {
		runtime: {
			sendMessage: (message: ContentReport) => Promise.resolve(fake.sent.push(message)),
			onMessage: {
				addListener: (callback: (typeof fake.listeners)[number]) => fake.listeners.push(callback)
			}
		}
	}
}));

const errors = () => fake.sent.filter(({ message }) => message.type === 'error');
const tell = (message: unknown) =>
	new Promise<void>((resolve) =>
		fake.listeners.forEach((listener) => listener(message, {}, resolve))
	);
const leave = () => window.dispatchEvent(new Event('pagehide'));

/** The page takes its run with it, and nobody else can tell the worker. */
describe('leaving the page', () => {
	beforeAll(async () => {
		receive<PageCommand>(COMMAND_EVENT, ({ id }) => send(ANSWER_EVENT, { id, value: {} }));
		await import('./content');
	});
	beforeEach(() => {
		fake.sent.length = 0;
	});

	it('is reported while a run is on', async () => {
		await tell({ kind: 'run' });
		leave();
		expect(errors()).toHaveLength(1);
	});

	it('is nobody’s business before a run or after one', async () => {
		send(REPORT_EVENT, { type: 'done', requestId: 'r', deletedCount: 0 });
		fake.sent.length = 0;
		await tell({ kind: 'probe', requestId: 'login', what: 'loginStatus' });
		leave();
		await tell({ kind: 'run' });
		send(REPORT_EVENT, { type: 'done', requestId: 'r', deletedCount: 0 });
		leave();
		expect(errors()).toHaveLength(0);
	});
});
