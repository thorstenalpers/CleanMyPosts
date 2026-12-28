import {
	clickWithCursor,
	delay,
	highlightElement,
	isVisible,
	postLog,
	postProgress,
	waitForByScrolling
} from '../dom';
import { siteConfig } from '../config';
import type { RunParams } from '../protocol';
import type { DeleteActionDefinition } from '../types';
import { openMenuOf } from './post-menu';

function findUnretweetButton(): HTMLButtonElement | null {
	return document.querySelector<HTMLButtonElement>(siteConfig.x.unretweet);
}

/**
 * The entry that takes the repost back.
 *
 * In the rewritten app the same entry *makes* a repost once the button is off. So there it has
 * to come from this button's own menu, and the button still has to be on.
 */
function findUndoEntry(button: HTMLElement): HTMLElement | null {
	const entry = siteConfig.x.unretweetConfirm;
	if (!button.hasAttribute('data-slot')) return document.querySelector<HTMLElement>(entry);
	if (button.getAttribute('aria-pressed') !== 'true') return null;
	return openMenuOf(button)?.querySelector<HTMLElement>(entry) ?? null;
}

async function confirmUnretweet(
	button: HTMLElement,
	waitTime: number,
	maxRetries = 5
): Promise<boolean> {
	for (let i = 0; i < maxRetries; i++) {
		await delay(waitTime * (i + 1));

		const menuItem = findUndoEntry(button);
		if (isVisible(menuItem)) {
			clickWithCursor(menuItem);
			await delay(waitTime);
			return true;
		}
	}
	return false;
}

async function clickUnretweetButtonWithRetry(waitTime: number, maxTries = 5): Promise<boolean> {
	for (let attempt = 0; attempt < maxTries; attempt++) {
		const btn = findUnretweetButton();
		if (isVisible(btn)) {
			highlightElement(btn.closest('article') ?? btn);
			clickWithCursor(btn);
			await delay(500);

			if (await confirmUnretweet(btn, waitTime)) return true;
		}

		await delay(500);
	}

	return false;
}

export const repostsAction: DeleteActionDefinition = {
	isEmpty(): boolean {
		return document.querySelector(siteConfig.x.article) === null;
	},

	async run(params: RunParams): Promise<number> {
		let deletedCount = 0;

		while (true) {
			const found = await waitForByScrolling(() => findUnretweetButton() !== null, 500, {
				maxWaitMs: 5000,
				intervalMs: 200
			});
			if (!found) {
				postLog('info', 'No more unretweet buttons found.');
				break;
			}

			const deleted = await clickUnretweetButtonWithRetry(params.waitBetweenRetryDeleteAttempts, 5);
			if (!deleted) {
				postLog('info', 'Failed to unretweet; stopping.');
				break;
			}

			deletedCount++;
			postProgress(params.requestId, deletedCount);
			await delay(params.waitAfterDelete);
		}

		return deletedCount;
	}
};
