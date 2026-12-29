import { describe, expect, it, beforeEach } from 'vitest';
import { pageStructure } from './structure';

describe('the page structure that is sent', () => {
	beforeEach(() => {
		document.body.innerHTML = '';
	});

	function structure(markup: string): string {
		document.body.innerHTML = markup;
		return pageStructure();
	}

	it('carries what a selector is built from', () => {
		const out = structure(
			'<div data-testid="cellInnerDiv" class="css-1dbjc4n"><button role="button" aria-label="Unlike"></button></div>'
		);

		expect(out).toContain('data-testid="cellInnerDiv"');
		expect(out).toContain('role="button"');
		expect(out).toContain('aria-label="Unlike"');
		expect(out).toContain('css-1dbjc4n');
	});

	/**
	 * The whole reason the page may be sent at all: the engine matches menu entries by their
	 * wording, and a user whose platform is in Turkish needs the model to see that wording.
	 */
	it('carries the words on a control, because that is what the engine matches', () => {
		const out = structure('<div role="menuitem">Beğenilenlerden kaldır</div>');

		expect(out).toContain('Beğenilenlerden kaldır');
	});

	it('leaves the words in a post behind', () => {
		const out = structure(
			'<article data-testid="tweet"><div lang="en">the actual thing the user posted</div></article>'
		);

		expect(out).toContain('data-testid="tweet"');
		expect(out).not.toContain('the actual thing the user posted');
	});

	// A label is chrome; a label that names a person is not. X words its reply button after the
	// account being replied to, which is how a handle would otherwise ride out on a button.
	it('drops a label whole once it names somebody', () => {
		const out = structure(
			'<button aria-label="Reply to @someone">Reply to @someone</button><button aria-label="Reply">Reply</button>'
		);

		expect(out).not.toContain('@someone');
		expect(out).toContain('aria-label="Reply"');
	});

	it('drops an address, an email, and anything long enough to be an id', () => {
		const out = structure(
			[
				'<a aria-label="https://x.com/someone/status/1889">go</a>',
				'<button aria-label="someone@example.com">mail</button>',
				'<button aria-label="1899234723409817">id</button>',
				'<button aria-label="a91f3c0de8b7145926ff">token</button>'
			].join('')
		);

		expect(out).not.toContain('x.com/someone');
		expect(out).not.toContain('example.com');
		expect(out).not.toContain('1899234723409817');
		expect(out).not.toContain('a91f3c0de8b7145926ff');
	});

	it('never carries an href or a src', () => {
		const out = structure(
			'<a href="https://x.com/someone/status/1889" data-testid="link">open</a>' +
				'<img src="https://pbs.twimg.com/media/secret.jpg" />'
		);

		expect(out).not.toContain('pbs.twimg.com');
		expect(out).not.toContain('/status/1889');
		expect(out).toContain('data-testid="link"');
	});

	// X hands every element a dozen generated classes. A wall of css-1dbjc4n says nothing a
	// selector can use and would fill the whole budget saying it.
	it('keeps the class list short enough to read', () => {
		const out = structure('<div class="a b c d e f g h"></div>');

		expect(out).toContain('class="a b c d"');
		expect(out).not.toContain(' e f g h');
	});

	it('says so when it had to stop rather than trailing off', () => {
		const rows = Array.from(
			{ length: 4000 },
			(_, index) => `<div data-testid="row-${index}"></div>`
		).join('');

		const out = structure(rows);

		expect(out).toContain('cut at');
		expect(out.length).toBeLessThan(26000);
	});

	// X's rewritten web app has no test ids; these are what its controls are told apart by.
	it('carries what marks a control on a page without test ids', () => {
		const out = structure(
			'<div data-engagement-action="like"><button data-slot="xds-menu-trigger" aria-haspopup="menu" aria-pressed="true"></button></div>' +
				'<div role="menuitem"><span><svg data-icon="icon-trashcan"></svg></span></div>'
		);

		expect(out).toContain('data-engagement-action="like"');
		expect(out).toContain('data-slot="xds-menu-trigger"');
		expect(out).toContain('aria-haspopup="menu"');
		expect(out).toContain('aria-pressed="true"');
		expect(out).toContain('<svg data-icon="icon-trashcan">');
	});

	it('carries the name of an icon and nothing else of it', () => {
		const out = structure(
			'<button><svg data-icon="icon-block" class="size-4" id="s1" aria-label="Verified"><title>Jane Doe</title><path d="M1 2"></path></svg></button>' +
				'<button><svg class="size-5"><path d="M3 4"></path></svg></button>'
		);

		expect(out.match(/<svg.*/g)).toEqual(['<svg data-icon="icon-block">']);
		expect(out).not.toMatch(/path|title|Jane Doe|Verified|size-/);
	});

	// X's old app put the account into the test id of its avatars and follow buttons.
	it('drops an attribute whole once its value names somebody or something', () => {
		const out = structure(
			[
				'<div data-slot="card-@someone"></div>',
				'<div data-engagement-action="https://x.com/someone"></div>',
				'<button data-testid="1899234723409817-unfollow"></button>',
				'<p id="post-a91f3c0de8b7145926ff"></p>',
				'<i><svg data-icon="icon-1899234723409817"></svg></i>'
			].join('')
		);

		expect(out).not.toMatch(/someone|1899234723409817|a91f3c0de8b7145926ff/);
		expect(out).not.toContain('svg');
		expect(out).toContain('<button>');
		expect(out).toContain('<p>');
	});

	// Whose name it is, what the video is called, where the shortened address leads.
	it('leaves behind what a link says, unless it is navigation or a tab', () => {
		const out = structure(
			'<nav><a href="/home" aria-label="Home">Start</a></nav><a role="tab">Replies</a>' +
				'<article><a href="/jane" aria-label="Jane Doe">Jane Doe</a><a href="/x">cnn.it/49PYIB5</a>' +
				'<div role="link">My holiday</div><button>Show more</button></article>'
		);

		expect(out).toContain('aria-label="Home"');
		expect(out).toContain('Start');
		expect(out).toContain('Replies');
		expect(out).toContain('Show more');
		expect(out).not.toMatch(/Jane|cnn\.it|holiday/);
	});

	// On x.com the rail alone used up the budget, and a post's buttons sit some twenty deep.
	it('reaches the controls of a post past a long menu and a deep page', () => {
		const wrap = (depth: number, inner: string): string =>
			'<div>'.repeat(depth) + inner + '</div>'.repeat(depth);
		const out = structure(
			`<nav>${'<a class="one two three four"><span>Entry</span></a>'.repeat(600)}</nav>` +
				wrap(
					4,
					`<main>${wrap(18, '<div data-engagement-action="like"><button></button></div>')}</main>`
				)
		);

		expect(out).toContain('data-engagement-action="like"');
		expect(out.match(/<main>/g)).toHaveLength(1);
		expect(out).toContain('<nav>');
	});

	it('leaves script and style content out entirely', () => {
		const out = structure('<script>window.token = "abc";</script><style>.x{color:red}</style>');

		expect(out).not.toContain('window.token');
		expect(out).not.toContain('color:red');
	});
});
