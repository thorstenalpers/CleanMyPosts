import { matchesAny, siteConfig } from '../config';

/**
 * Whether the signed-in user wrote this post.
 *
 * The author, not any link to the profile: a stranger's post that mentions the user has one of
 * those as well. And no repost marker, because a repost shows the original author's post.
 */
export function isOwnPost(article: Element, userName: string): boolean {
	const author = article.querySelector(siteConfig.x.author) ?? article;
	const profile = author.querySelector(`a[href="/${userName}"], a[href^="/${userName}/"]`);
	return profile !== null && article.querySelector(siteConfig.x.unretweet) === null;
}

/**
 * The menu this button opened.
 *
 * The rewritten app keeps the previous post's menu on the page while it closes, so the first one
 * found may be the wrong one. Its buttons say which menu is theirs.
 */
export function openMenuOf(button: Element): HTMLElement | null {
	return button.hasAttribute('data-slot')
		? document.getElementById(button.getAttribute('aria-controls') ?? '')
		: document.querySelector<HTMLElement>(siteConfig.x.menu);
}

/**
 * The entry of an open post menu that deletes.
 *
 * Handles are cut out of the wording first: "Block @brasil" contains the Turkish for "delete".
 */
export function findDeleteEntry(items: Element[]): Element | undefined {
	return (
		items.find((item) => item.querySelector(siteConfig.x.deleteMenuIcon) !== null) ??
		items.find((item) =>
			matchesAny((item.textContent ?? '').replace(/@\w+/g, ''), siteConfig.x.deleteMenuText)
		)
	);
}

/** What to press on it. Both of X's apps listen on the entry itself, so any child will do. */
export function pressTarget(entry: Element): HTMLElement {
	return entry.querySelector('span') ?? (entry as HTMLElement);
}
