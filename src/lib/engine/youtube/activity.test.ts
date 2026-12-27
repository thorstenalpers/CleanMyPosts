import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { siteConfig } from '../config';
import { activityAction } from './activity';

describe('activityAction.isEmpty', () => {
	afterEach(() => {
		document.body.innerHTML = '';
	});

	it('is empty when no delete button is present', () => {
		expect(activityAction.isEmpty()).toBe(true);
	});

	it('is not empty when a delete button is present', () => {
		document.body.innerHTML =
			'<div role="listitem"><button aria-label="Delete activity item"></button></div>';
		expect(activityAction.isEmpty()).toBe(false);
	});

	// The row is what tells this button from the "delete by date and product" control at the top
	// of My Activity, which carries the same word and empties far more than one comment.
	it('ignores a delete button that is not inside an activity row', () => {
		document.body.innerHTML = '<button aria-label="Delete activity"></button>';
		expect(activityAction.isEmpty()).toBe(true);
	});

	it('ignores a row button whose label is not about deleting', () => {
		document.body.innerHTML =
			'<div role="listitem"><button aria-label="More options"></button></div>';
		expect(activityAction.isEmpty()).toBe(true);
	});
});

describe('activityAction.run', () => {
	beforeEach(() => {
		window.chrome = {
			webview: { postMessage: vi.fn(), addEventListener: vi.fn(), removeEventListener: vi.fn() }
		};
	});

	afterEach(() => {
		document.body.innerHTML = '';
	});

	it('returns 0 when no delete button is ever found', async () => {
		const deletedCount = await activityAction.run({
			requestId: 'r1',
			waitAfterDelete: 1,
			waitBetweenRetryDeleteAttempts: 1
		});
		expect(deletedCount).toBe(0);
	}, 20000);

	// The waits being in `siteConfig` is only worth anything if the run reads them from there,
	// which a copy left behind in the module would not show up as anything but slowness.
	it('takes its search budget from the config', async () => {
		const original = { ...siteConfig.youtube.waits };
		siteConfig.youtube.waits.searchMs = 3000;
		try {
			const started = Date.now();
			await activityAction.run({
				requestId: 'r1',
				waitAfterDelete: 1,
				waitBetweenRetryDeleteAttempts: 1
			});
			expect(Date.now() - started).toBeGreaterThan(2500);
		} finally {
			Object.assign(siteConfig.youtube.waits, original);
		}
	}, 20000);

	// A row that goes on the first click asks for no confirmation, and this list does not always
	// put a sheet up. Waiting one out per item is what made a handful of likes take ten seconds.
	it('does not wait for a confirmation sheet once the row has gone', async () => {
		document.body.innerHTML =
			'<div role="listitem"><button aria-label="Delete activity item"></button></div>';
		const row = document.querySelector('div[role="listitem"]');
		// The platform's own behaviour: the row leaves on the click, with nothing to confirm.
		document
			.querySelector('button')
			?.addEventListener('click', () => setTimeout(() => row?.remove(), 10));

		const started = Date.now();
		const deletedCount = await activityAction.run({
			requestId: 'r1',
			waitAfterDelete: 1,
			waitBetweenRetryDeleteAttempts: 50
		});

		expect(deletedCount).toBe(1);
		expect(Date.now() - started).toBeLessThan(3000);
	}, 20000);

	// The point of reading the notice is the time it saves; a version that still waited out the
	// scroll timeouts would pass every other assertion here.
	it('stops at once when the page says there is no activity', async () => {
		document.body.innerHTML = '<div role="main"><p>No activity</p></div>';
		const started = Date.now();
		const deletedCount = await activityAction.run({
			requestId: 'r1',
			waitAfterDelete: 1,
			waitBetweenRetryDeleteAttempts: 1
		});
		expect(deletedCount).toBe(0);
		expect(Date.now() - started).toBeLessThan(1000);
	});

	it('does not read the notice off the surrounding chrome', async () => {
		document.body.innerHTML =
			'<nav>No activity</nav><div role="main"><div role="listitem"></div></div>';
		const started = Date.now();
		await activityAction.run({
			requestId: 'r1',
			waitAfterDelete: 1,
			waitBetweenRetryDeleteAttempts: 1
		});
		// Nothing to delete either way, so the only evidence it did not take the shortcut is
		// that it spent the timeout looking. The upper bound is the point of the number being
		// what it is: the caller reloads and looks again, so this one does not need five seconds.
		const spent = Date.now() - started;
		expect(spent).toBeGreaterThan(500);
		// A one-second budget with one more look possibly in flight. The number is the point of
		// the change, so it is asserted rather than left to whatever the constants happen to be.
		expect(spent).toBeLessThan(3000);
	}, 20000);
});

describe('activityAction.run with delete all', () => {
	beforeEach(() => {
		window.chrome = {
			webview: { postMessage: vi.fn(), addEventListener: vi.fn(), removeEventListener: vi.fn() }
		};
	});

	afterEach(() => {
		document.body.innerHTML = '';
	});

	const params = { requestId: 'r1', waitAfterDelete: 1, waitBetweenRetryDeleteAttempts: 1 };

	function page(sheetNames: string, sheetDelayMs = 0) {
		document.body.innerHTML = `
			<nav><a role="link">My Activity</a><a role="link">Delete all</a></nav>
			<div data-activity-collection-name="Your YouTube likes">
				<div role="listitem"><button aria-label="Delete activity item A"></button></div>
				<div role="listitem"><button aria-label="Delete activity item B"></button></div>
			</div>`;
		for (const button of document.querySelectorAll('div[role="listitem"] button')) {
			button.addEventListener('click', () => button.closest('div[role="listitem"]')?.remove());
		}

		const confirmed = vi.fn();
		const cancelled = vi.fn();
		const openSheet = () => {
			document.body.insertAdjacentHTML(
				'beforeend',
				`<div role="dialog" data-cancelids="c1">
					<p>Delete all <strong>"${sheetNames}"</strong> activity?</p>
					<div role="button" data-id="c1"><span>Cancel</span></div>
					<div role="button" data-id="ok"><span>Delete</span></div>
				</div>`
			);
			const dialog = document.querySelector('div[role="dialog"]');
			dialog?.querySelector('[data-id="c1"]')?.addEventListener('click', () => {
				cancelled();
				dialog.remove();
			});
			dialog?.querySelector('[data-id="ok"]')?.addEventListener('click', () => {
				confirmed();
				dialog.remove();
				for (const row of document.querySelectorAll('div[role="listitem"]')) row.remove();
			});
		};
		document
			.querySelectorAll('nav a')[1]
			?.addEventListener('click', () => setTimeout(openSheet, sheetDelayMs));
		return { confirmed, cancelled };
	}

	it('confirms when the sheet names the list on the page', async () => {
		const { confirmed, cancelled } = page('Your YouTube likes');
		const deletedCount = await activityAction.run(params);
		expect(confirmed).toHaveBeenCalledOnce();
		expect(cancelled).not.toHaveBeenCalled();
		expect(deletedCount).toBe(2);
	}, 20000);

	it('still confirms when a slow connection opens the sheet late', async () => {
		const { confirmed } = page('Your YouTube likes', siteConfig.youtube.waits.stepMs * 2);
		const deletedCount = await activityAction.run(params);
		expect(confirmed).toHaveBeenCalledOnce();
		expect(deletedCount).toBe(2);
	}, 20000);

	// The same entry on the main My Activity page empties every product of the account.
	it('cancels, and goes row by row, when the sheet names anything else', async () => {
		const { confirmed, cancelled } = page('All activity');
		const deletedCount = await activityAction.run(params);
		expect(confirmed).not.toHaveBeenCalled();
		expect(cancelled).toHaveBeenCalledOnce();
		expect(deletedCount).toBe(2);
	}, 20000);
});

describe('activityAction.run with a delete-all sheet it may not confirm', () => {
	beforeEach(() => {
		window.chrome = {
			webview: { postMessage: vi.fn(), addEventListener: vi.fn(), removeEventListener: vi.fn() }
		};
	});

	afterEach(() => {
		document.body.innerHTML = '';
	});

	const params = { requestId: 'r1', waitAfterDelete: 1, waitBetweenRetryDeleteAttempts: 1 };

	// The row stays on its click, as one that asks to be confirmed does: that is what sends the
	// row loop looking for a "Delete" anywhere in the document.
	function page(sheetDelayMs: number) {
		document.body.innerHTML = `
			<nav><a role="link">Delete all</a></nav>
			<div data-activity-collection-name="Your YouTube likes">
				<div role="listitem"><button aria-label="Delete activity item A"></button></div>
			</div>`;

		const confirmed = vi.fn();
		const opened = new Promise<void>((resolve) => {
			document.querySelector('nav a')?.addEventListener('click', () => {
				setTimeout(() => {
					document.body.insertAdjacentHTML(
						'beforeend',
						`<div role="dialog">
							<p>Delete all <strong>"All activity"</strong> activity?</p>
							<div role="button"><span>Cancel</span></div>
							<div role="button" data-id="ok"><span>Delete</span></div>
						</div>`
					);
					document.querySelector('[data-id="ok"]')?.addEventListener('click', confirmed);
					resolve();
				}, sheetDelayMs);
			});
		});
		return { confirmed, opened };
	}

	it('ends the run when the sheet opens too late to be checked', async () => {
		const { confirmed, opened } = page(siteConfig.youtube.waits.stepMs * 4 + 500);
		const outcome = await activityAction.run(params).catch((error: unknown) => error);
		await opened;
		expect(confirmed).not.toHaveBeenCalled();
		expect(outcome).toBeInstanceOf(Error);
	}, 30000);

	it('ends the run when the sheet names anything else and will not close', async () => {
		const { confirmed } = page(0);
		const outcome = await activityAction.run(params).catch((error: unknown) => error);
		expect(document.querySelector('[role="dialog"]')).not.toBeNull();
		expect(confirmed).not.toHaveBeenCalled();
		expect(outcome).toBeInstanceOf(Error);
	}, 30000);
});

describe('activityAction.run with the "data deleted" notice', () => {
	beforeEach(() => {
		window.chrome = {
			webview: { postMessage: vi.fn(), addEventListener: vi.fn(), removeEventListener: vi.fn() }
		};
	});

	afterEach(() => {
		document.body.innerHTML = '';
	});

	const params = { requestId: 'r1', waitAfterDelete: 1, waitBetweenRetryDeleteAttempts: 1 };

	// Shaped like My Activity's: modal, a ✕ with a label, and an unlabelled "Ok".
	it('answers the notice, and only counts rows that went', async () => {
		document.body.innerHTML = `
			<div role="listitem"><button aria-label="Delete activity item A"></button></div>
			<div role="listitem"><button aria-label="Delete activity item B"></button></div>`;
		const acknowledged = vi.fn();
		let shown = false;
		for (const button of document.querySelectorAll('div[role="listitem"] button')) {
			button.addEventListener('click', () => {
				const row = button.closest('div[role="listitem"]');
				if (shown) {
					row?.remove();
					return;
				}
				shown = true;
				document.body.insertAdjacentHTML(
					'beforeend',
					`<div role="dialog" aria-modal="true">
						<button aria-label="Close dialog">close</button>
						<p>Data deleted</p>
						<button>Ok</button>
					</div>`
				);
				const notice = document.querySelector<HTMLElement>('[role="dialog"]');
				notice?.querySelector('button:not([aria-label])')?.addEventListener('click', () => {
					acknowledged();
					notice.remove();
					row?.remove();
				});
			});
		}

		const deletedCount = await activityAction.run(params);

		expect(acknowledged).toHaveBeenCalledOnce();
		expect(deletedCount).toBe(2);
	}, 20000);

	it('stops, rather than counting, when a row will not go', async () => {
		document.body.innerHTML = `<div role="listitem"><button aria-label="Delete activity item A"></button></div>`;

		const deletedCount = await activityAction.run(params);

		expect(deletedCount).toBe(0);
	}, 30000);
});
