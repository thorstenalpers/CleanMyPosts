import { afterEach, describe, expect, it } from 'vitest';
import { findDeleteEntry, isOwnPost } from './post-menu';

function article(html: string): Element {
	document.body.innerHTML = `<article>${html}</article>`;
	return document.querySelector('article')!;
}

function entries(...html: string[]): Element[] {
	document.body.innerHTML = html.map((entry) => `<div role="menuitem">${entry}</div>`).join('');
	return [...document.querySelectorAll('[role="menuitem"]')];
}

afterEach(() => {
	document.body.innerHTML = '';
});

describe('whose post it is', () => {
	const author = (handle: string) => `<div id="x-author"><a href="/${handle}">@${handle}</a></div>`;

	it('goes by the author where the page names one, not by a mention', () => {
		expect(isOwnPost(article(author('thorsten')), 'thorsten')).toBe(true);
		expect(
			isOwnPost(article(`${author('cnn')}<a href="/thorsten">@thorsten</a>`), 'thorsten')
		).toBe(false);
	});

	it('does not take a longer handle for the same one', () => {
		expect(isOwnPost(article('<a href="/thorsten2">x</a>'), 'thorsten')).toBe(false);
		expect(isOwnPost(article('<a href="/thorsten/status/1">x</a>'), 'thorsten')).toBe(true);
	});

	it('leaves out what the user reposted', () => {
		const repost = (on: boolean) =>
			`${author('thorsten')}<div data-engagement-action="retweet"><button aria-pressed="${on}"></button></div>`;
		expect(isOwnPost(article(repost(true)), 'thorsten')).toBe(false);
		expect(isOwnPost(article(repost(false)), 'thorsten')).toBe(true);
	});
});

describe('the entry that deletes', () => {
	// The label comes second there; the first span only holds the icon.
	it('reads the wording of an entry that starts with an icon', () => {
		const items = entries(
			'<span><svg></svg></span><div>Anheften</div>',
			'<span><svg></svg></span><div>Löschen</div>'
		);
		expect(findDeleteEntry(items)).toBe(items[1]);
	});

	it('knows the bin in a language it has no word for', () => {
		const items = entries(
			'<span><svg data-icon="icon-pin"></svg></span><div>Fäst</div>',
			'<span><svg data-icon="icon-trashcan"></svg></span><div>Ta bort</div>'
		);
		expect(findDeleteEntry(items)).toBe(items[1]);
	});

	// "sil" is Turkish for "delete".
	it('does not read a handle as the wording', () => {
		expect(findDeleteEntry(entries('<span>Block @brasil</span>'))).toBeUndefined();
	});
});
