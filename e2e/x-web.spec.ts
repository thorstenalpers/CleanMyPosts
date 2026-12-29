import { test, expect, type Page } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import type { XAction } from '../src/lib/engine/protocol';

/**
 * X's rewritten web app, which carries none of the test ids the old one had.
 *
 * Its toggles are the danger: the control that takes a like, a repost or a follow back is the
 * one that hands it out again a moment later. So every run is checked twice — for what it took
 * away, and for what it must not have pressed on the way.
 */
const dirname = path.dirname(fileURLToPath(import.meta.url));
const fixtureUrl = pathToFileURL(path.resolve(dirname, 'fixtures/x-web.html')).href;
const contentScript = path.resolve(dirname, '../dist/content/content.js');

interface XWebWindow {
	__msgs: { type: string; deletedCount?: number; payload?: string }[];
	__wrong: string[];
}

async function open(page: Page, list = 'posts'): Promise<void> {
	await page.addInitScript(() => {
		const own = window as unknown as XWebWindow;
		own.__msgs = [];
		window.chrome = {
			webview: {
				postMessage: (m: unknown) => own.__msgs.push(m as XWebWindow['__msgs'][number]),
				addEventListener: () => {},
				removeEventListener: () => {}
			}
		} as unknown as typeof window.chrome;
	});
	await page.goto(`${fixtureUrl}?list=${list}`);
	await page.addScriptTag({ path: contentScript });
	await expect.poll(() => page.evaluate(() => typeof window.__cmp)).toBe('object');
}

async function run(page: Page, action: XAction, list?: string): Promise<number | undefined> {
	await open(page, list);

	await page.evaluate(
		(name) =>
			window.__cmp!.run(
				'x',
				name,
				JSON.stringify({
					requestId: 'r1',
					userName: 'testuser',
					waitAfterDelete: 20,
					waitBetweenRetryDeleteAttempts: 20
				})
			),
		action
	);

	return finished(page);
}

async function finished(page: Page): Promise<number | undefined> {
	const done = () =>
		page.evaluate(() =>
			(window as unknown as XWebWindow).__msgs.find((m) => m.type === 'done' || m.type === 'error')
		);
	await expect.poll(done, { timeout: 25_000 }).toBeTruthy();
	return (await done())?.deletedCount;
}

const wrong = (page: Page) => page.evaluate(() => (window as unknown as XWebWindow).__wrong);
const posts = (page: Page) =>
	page.evaluate(() =>
		[...document.querySelectorAll('[data-post]')].map((p) => p.getAttribute('data-post'))
	);

/** In a real browser, because an svg's tag name is lower-case there. */
test('the page skeleton shows the markers and names nobody', async ({ page }) => {
	await open(page);
	await page.locator('[data-post="own-1"] button[aria-label="Mer"]').click();
	await page.evaluate(() => window.__cmp!.readStructure('r1'));

	const text = await page.evaluate(
		() => (window as unknown as XWebWindow).__msgs.find((m) => m.type === 'probe')?.payload ?? ''
	);
	expect(text).toContain('data-engagement-action="like"');
	expect(text).toContain('data-slot="xds-menu-trigger"');
	expect(text).toContain('aria-haspopup="menu"');
	expect(text).toContain('<svg data-icon="icon-trashcan">');
	expect(text).not.toMatch(/testuser|brasil|stranger/);
});

for (const action of ['deletePosts', 'deleteReplies'] as const) {
	test(`${action} takes the user's own and leaves everyone else's alone`, async ({ page }) => {
		expect(await run(page, action)).toBe(2);
		expect(await posts(page)).toEqual(['mention', 'repost', 'repost-2']);
		expect(await wrong(page)).toEqual([]);
	});
}

test('deleteReposts takes reposts back and makes none', async ({ page }) => {
	expect(await run(page, 'deleteReposts')).toBe(2);
	const on = page.locator('[data-engagement-action="retweet"] button[aria-pressed="true"]');
	expect(await on.count()).toBe(0);
	expect(await wrong(page)).toEqual([]);
});

test('deleteLikes takes likes back and gives none', async ({ page }) => {
	expect(await run(page, 'deleteLikes')).toBe(2);
	const on = page.locator('[data-engagement-action="like"] button[aria-pressed="true"]');
	expect(await on.count()).toBe(0);
	expect(await wrong(page)).toEqual([]);
});

// The shape the assistant was shown for every list, and so the one most saved plans have.
test('a saved plan that waits for its item goes through the whole list', async ({ page }) => {
	await open(page);
	await page.evaluate(() => {
		const target = { selector: '[data-engagement-action="like"] button[aria-pressed="true"]' };
		window.__cmp!.runPlan(
			JSON.stringify({
				requestId: 'r1',
				waitAfterDelete: 20,
				waitBetweenRetryDeleteAttempts: 20,
				plan: {
					kind: 'loop',
					target,
					steps: [
						{ step: 'click', target },
						{ step: 'waitGone', target, maxWaitMs: 1000 }
					]
				}
			})
		);
	});

	expect(await finished(page)).toBe(2);
	expect(await wrong(page)).toEqual([]);
});

test('deleteFollowing unfollows and never follows', async ({ page }) => {
	expect(await run(page, 'deleteFollowing', 'following')).toBe(2);
	expect(await page.locator('li button[aria-haspopup="dialog"]').count()).toBe(0);
	expect(await wrong(page)).toEqual([]);
});
