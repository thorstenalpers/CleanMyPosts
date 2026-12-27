import {
	clickWithCursor,
	delay,
	highlightElement,
	isVisible,
	postLog,
	postProgress,
	waitForByScrolling
} from '../dom';
import { matchesAny, siteConfig } from '../config';
import type { RunParams } from '../protocol';
import type { DeleteActionDefinition } from '../types';

/**
 * The ✕ on an activity row.
 *
 * Structure plus wording, because the only thing that told these buttons apart cheaply was a
 * generated `jscontroller` value, and those rotate with a Google deployment.
 */
function findDeleteButton(): HTMLButtonElement | null {
	for (const button of document.querySelectorAll<HTMLButtonElement>(
		siteConfig.youtube.deleteActivity
	)) {
		const label = button.getAttribute('aria-label') ?? '';
		if (matchesAny(label, siteConfig.youtube.deleteActivityText)) return button;
	}
	return null;
}

/**
 * Whether the page says outright that there is nothing here.
 *
 * Worth asking before the scroll timeout rather than after it: `waitForByScrolling` spends its
 * full five seconds finding nothing on a page that already carries the answer in plain text,
 * and a run that re-runs itself on a reloaded page spends them twice.
 */
function pageSaysEmpty(): boolean {
	// Every match, not the first: `querySelector` on a comma list answers with whichever comes
	// first in the document, and on this page that is a `c-wiz` wrapper around the chrome.
	for (const scope of document.querySelectorAll<HTMLElement>(siteConfig.youtube.emptyScope)) {
		if (matchesAny(scope.innerText ?? '', siteConfig.youtube.emptyText)) return true;
	}
	return false;
}

/** The "Show more" under a day group, found the same way and for the same reason. */
function findLoadMoreButton(): HTMLElement | null {
	for (const button of document.querySelectorAll<HTMLElement>(siteConfig.youtube.loadMore)) {
		if (button.offsetParent === null) continue;
		const text = `${button.textContent ?? ''} ${button.getAttribute('aria-label') ?? ''}`;
		if (matchesAny(text, siteConfig.youtube.loadMoreText)) return button;
	}
	return null;
}

/** A Google feedback/survey dialog can pop up mid-run and, being modal, blocks the next click. */
function dismissSurveyBanner(): void {
	const closeBtn = document.querySelector<HTMLElement>(siteConfig.youtube.closeDialog);
	if (closeBtn && closeBtn.getBoundingClientRect().width > 0) {
		clickWithCursor(closeBtn);
	}
}

/**
 * Polls `check` until it answers or the budget runs out.
 *
 * A budget, not a list of waits. The list this replaced summed to four seconds and was spent
 * in full every time the thing being waited for never arrived — which, for a confirmation
 * sheet that this page does not always put up, was every single item.
 */
async function waitUntil(check: () => boolean, budgetMs: number, pollMs = 150): Promise<boolean> {
	const deadline = Date.now() + budgetMs;
	while (Date.now() < deadline) {
		if (check()) return true;
		await delay(pollMs);
	}
	return check();
}

function findConfirmButton(scope: ParentNode = document): HTMLElement | null {
	for (const btn of scope.querySelectorAll<HTMLElement>(siteConfig.youtube.confirmButton)) {
		if (btn.offsetParent === null) continue;
		// The label lives in a span, except where the sheet does not use one — then the button's
		// own text is the label. A generated class used to pick the span out; it no longer can.
		const label =
			btn.querySelector(siteConfig.youtube.confirmLabel)?.textContent ?? btn.textContent;
		if (matchesAny(label ?? '', siteConfig.youtube.confirmDeleteText)) return btn;
	}
	return null;
}

function findDeleteAllEntry(): HTMLElement | null {
	for (const entry of document.querySelectorAll<HTMLElement>(siteConfig.youtube.deleteAll)) {
		const text = `${entry.textContent ?? ''} ${entry.getAttribute('aria-label') ?? ''}`;
		if (matchesAny(text, siteConfig.youtube.deleteAllText)) return entry;
	}
	return null;
}

/** The open sheet that asks to delete, as opposed to the side menu, which is a dialog too. */
function findDeleteDialog(): HTMLElement | null {
	for (const dialog of document.querySelectorAll<HTMLElement>(siteConfig.youtube.dialog)) {
		if (findConfirmButton(dialog)) return dialog;
	}
	return null;
}

/** By the id the sheet itself names as its cancel button, so no wording is involved. */
function cancelDialog(dialog: HTMLElement): void {
	for (const id of (dialog.getAttribute('data-cancelids') ?? '').split(/[\s,]+/)) {
		if (!id) continue;
		for (const button of dialog.querySelectorAll<HTMLElement>(`[data-id="${CSS.escape(id)}"]`)) {
			if (button.offsetParent === null) continue;
			clickWithCursor(button);
			return;
		}
	}
	dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
}

/**
 * Clears "data deleted", which My Activity puts up after the first row and which holds every
 * row behind it until it is answered. Its one unlabelled button is "Ok", with "don't show this
 * for 30 days" already ticked; the labelled one is the ✕, kept as the fallback.
 */
function dismissNotice(): boolean {
	for (const notice of document.querySelectorAll<HTMLElement>(siteConfig.youtube.notice)) {
		if (!isVisible(notice) || findConfirmButton(notice)) continue;
		const buttons = [...notice.querySelectorAll<HTMLElement>('button')].filter(isVisible);
		const answer = buttons.find((b) => !b.hasAttribute('aria-label')) ?? buttons[0];
		if (!answer) continue;
		clickWithCursor(answer);
		return true;
	}
	return false;
}

function countDeleteButtons(): number {
	let count = 0;
	for (const button of document.querySelectorAll<HTMLButtonElement>(
		siteConfig.youtube.deleteActivity
	)) {
		if (matchesAny(button.getAttribute('aria-label') ?? '', siteConfig.youtube.deleteActivityText))
			count++;
	}
	return count;
}

/**
 * The whole list in one request, through My Activity's own "delete all".
 *
 * Only when the sheet names the very list this page shows. The same menu entry on the main My
 * Activity page empties every product of the account, and that sheet names no single list —
 * so the page's own name for its list, repeated in the sheet, is what keeps this to the one
 * list it was asked about. Anything else is cancelled, and the run goes on row by row.
 *
 * Throws while the sheet may still be open or on its way: the row loop confirms the first
 * "Delete" it finds in the document, and that would be this one.
 *
 * Answers with the rows that were loaded, which is fewer than went: the rest were never fetched.
 */
async function deleteAllAtOnce(): Promise<number> {
	const name = document
		.querySelector(siteConfig.youtube.collectionName)
		?.getAttribute('data-activity-collection-name')
		?.trim();
	const entry = findDeleteAllEntry();
	const loaded = countDeleteButtons();
	if (!name || !entry || loaded === 0) return 0;

	const { stepMs } = siteConfig.youtube.waits;
	clickWithCursor(entry);
	await waitUntil(() => findDeleteDialog() !== null, stepMs * 4);
	const dialog = findDeleteDialog();
	if (!dialog) {
		throw new Error('The delete-all sheet did not open in time, so the run was stopped.');
	}

	const named = [...dialog.querySelectorAll('strong')].some((s) =>
		(s.textContent ?? '').includes(name)
	);
	const confirm = findConfirmButton(dialog);
	if (!named || !confirm) {
		cancelDialog(dialog);
		await delay(500);
		if (!(await waitUntil(() => findDeleteDialog() === null, stepMs))) {
			throw new Error(
				'The delete-all sheet did not name this list and would not close, so the run was stopped.'
			);
		}
		postLog('warning', 'The delete-all sheet did not name this list; deleting row by row.');
		return 0;
	}

	clickWithCursor(confirm);
	await waitUntil(() => dismissNotice() || countDeleteButtons() === 0, stepMs * 4);
	await waitUntil(() => countDeleteButtons() === 0, stepMs * 4);
	postLog('info', 'My Activity deleted the whole list at once.');
	return loaded;
}

async function clickDeleteButton(waitBetweenRetryDeleteAttempts: number): Promise<boolean> {
	const deleteButton = findDeleteButton();
	if (!deleteButton) return false;

	highlightElement(deleteButton.closest('div[role="listitem"]') ?? deleteButton);
	clickWithCursor(deleteButton);
	await delay(waitBetweenRetryDeleteAttempts);

	// Gone already means nothing asked to be confirmed. Not every list here puts a sheet up,
	// and waiting one out for a row that has already left is the cost of the whole run.
	if (!document.contains(deleteButton)) return true;

	const { stepMs } = siteConfig.youtube.waits;
	const gone = () => !document.contains(deleteButton);
	if (await waitUntil(() => findConfirmButton() !== null || dismissNotice() || gone(), stepMs)) {
		const confirm = findConfirmButton();
		if (confirm) clickWithCursor(confirm);
	}

	await waitUntil(() => dismissNotice() || gone(), stepMs);
	// A row still there was not deleted. Counting it anyway is how a modal turned one row into
	// an endless run.
	return waitUntil(gone, stepMs);
}

/**
 * One list on Google My Activity, emptied a row at a time.
 *
 * Serves both of YouTube's lists, because both live here: comments under
 * `page=youtube_comments` and liked videos under `page=youtube_likes`. Which one is on screen
 * is the caller's business — the rows are the same rows, and the ✕ on them is the same button.
 *
 * Liked videos used to be taken from the Liked videos playlist instead, where removing one
 * means opening a ⋮ menu and hitting an entry that three different YouTube renderers each
 * place somewhere else. This page has neither the menu nor the renderers, and it lists
 * disliked videos alongside the liked ones, which the playlist never showed at all.
 */
export const activityAction: DeleteActionDefinition = {
	isEmpty(): boolean {
		return findDeleteButton() === null;
	},

	async run(params: RunParams): Promise<number> {
		const all = await deleteAllAtOnce();
		if (all > 0) {
			postProgress(params.requestId, all);
			return all;
		}

		let deletedCount = 0;
		let failures = 0;
		// Read once: a patch applied mid-run would change the terms the loop already started on.
		const { searchMs, maxFailures } = siteConfig.youtube.waits;

		/**
		 * How long the search for another row may go on, in total, since the last one was found.
		 *
		 * A budget rather than a per-attempt timeout: the loop scrolls and looks again, so three
		 * five-second attempts spent fifteen seconds at the end of every run deciding a list was
		 * empty. Nothing is lost by cutting it — the caller re-runs the action on a reloaded page
		 * whenever a pass deleted anything, and a row that needed longer turns up on that pass.
		 *
		 * Reset by a row being found and by "show more", so it bounds the tail of a run rather
		 * than the run itself: a list of two thousand takes as long as it takes.
		 */
		let searchingSince = Date.now();

		while (failures < maxFailures) {
			dismissSurveyBanner();
			dismissNotice();

			// Before the timeout, not after it: the page has already answered.
			if (findDeleteButton() === null && pageSaysEmpty()) {
				postLog('info', 'The page says there is no activity left.');
				break;
			}

			const found = await waitForByScrolling(() => findDeleteButton() !== null, 400, {
				maxWaitMs: 400,
				intervalMs: 200
			});

			if (!found) {
				failures++;

				const loadMoreBtn = findLoadMoreButton();
				if (loadMoreBtn) {
					// More to come is not the case this budget is about, so it starts over.
					clickWithCursor(loadMoreBtn);
					await delay(1000);
					failures = 0;
					searchingSince = Date.now();
					continue;
				}

				if (Date.now() - searchingSince > searchMs) {
					postLog('info', 'Nothing more turned up in time; treating the list as empty.');
					break;
				}

				const prevScroll = window.scrollY;
				window.scrollBy(0, 500);
				await delay(500);

				if (window.scrollY === prevScroll) {
					postLog('info', 'No scroll change; assuming the list is empty.');
					break;
				}
				continue;
			}

			searchingSince = Date.now();

			const success = await clickDeleteButton(params.waitBetweenRetryDeleteAttempts);
			if (success) {
				deletedCount++;
				postProgress(params.requestId, deletedCount);
				failures = 0;
				await delay(params.waitAfterDelete);
			} else {
				failures++;
				await delay(500);
			}
		}

		return deletedCount;
	}
};
