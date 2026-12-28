/**
 * A skeleton of the platform page, for the assistant to write a selector against.
 *
 * This is the one thing the app sends that comes off the page itself, so what it leaves out
 * matters more than what it keeps. The rule is the difference between *chrome* and *content*:
 * the words on a button belong to the platform and are exactly what a selector matches, while
 * the words in a post belong to the user and are none of a model's business. A link is content
 * too, outside the navigation: it says a name, a title or an address.
 *
 * Kept: tag names, `data-testid`, the attributes X's rewritten app marks its controls with
 * instead (`data-slot`, `data-engagement-action`), roles, ids, class lists, the state attributes
 * that decide whether a control is live, the name of an icon, and the short label of a
 * button, a menu entry, a tab or a navigation link.
 *
 * Dropped: every text node that is not such a label, every `href` and `src`, anything that
 * looks like a handle, an address, an email or a long opaque id, everything else about an icon,
 * and any attribute not on the list below. A value that survives all of that is still cut to
 * length — a label is a few words, and anything longer is prose that wandered into a button.
 */

/** Attributes a selector is actually built from. Everything else is dropped unread. */
const KEPT_ATTRIBUTES = [
	'data-testid',
	'data-slot',
	'data-engagement-action',
	'role',
	'id',
	'type',
	'aria-haspopup',
	'aria-pressed',
	'aria-expanded',
	'aria-checked',
	'aria-disabled',
	'disabled',
	'hidden'
] as const;

/** Elements whose own label is chrome rather than content, so it may travel. */
const LABELLED = 'a,button,summary,label,option,[role="button"],[role="menuitem"],[role="link"]';
const LINK = 'a:not([role]),[role="link"]';
const NAVIGATION = 'nav,[role="navigation"]';

const SKIPPED_TAGS = new Set(['script', 'style', 'noscript', 'template', 'img']);

/** Past this a label is not a label. */
const MAX_LABEL = 60;
const MAX_CLASSES = 4;
/** Counted from the main part. The icons of a post on X are 23 below it. */
const MAX_DEPTH = 24;
/** What the prompt can carry without crowding out everything else in it. */
const MAX_CHARS = 24000;

/**
 * Anything that identifies a person or a thing rather than describing a control.
 *
 * Deliberately blunt. A label that trips any of these is dropped whole rather than patched:
 * a half-redacted string is a string someone has to check, and nobody checks it.
 */
const IDENTIFYING = [
	/@\w/, // a handle, anywhere in the string
	/https?:\/\//i,
	/\w+@\w+\.\w/, // an email
	/\d{6,}/, // an id, a timestamp, a count that is really an id
	/[0-9a-f]{16,}/i // a token or a hash
];

function isRedactable(value: string): boolean {
	return IDENTIFYING.some((pattern) => pattern.test(value));
}

/** An attribute's value, or nothing where it names somebody: X has put accounts in test ids. */
function valueOf(el: Element, name: string): string | undefined {
	const value = el.getAttribute(name);
	return value === null || isRedactable(value) ? undefined : value.slice(0, MAX_LABEL);
}

/** What an element says, without what an icon inside it says to a screen reader. */
function textOf(node: Node): string {
	if (node.nodeType === Node.TEXT_NODE) return node.nodeValue ?? '';
	const tag = node.nodeName.toLowerCase();
	if (tag === 'svg' || SKIPPED_TAGS.has(tag)) return '';
	return Array.from(node.childNodes, textOf).join('');
}

/** A link that leads to somebody or something, rather than around the platform. */
function isContentLink(el: Element): boolean {
	return el.matches(LINK) && el.closest(NAVIGATION) === null;
}

/** A label only if it is short, chrome, and names nobody. */
function labelOf(el: Element): string | undefined {
	if (!el.matches(LABELLED) || isContentLink(el)) return undefined;
	const text = textOf(el).replace(/\s+/g, ' ').trim();
	if (text === '' || text.length > MAX_LABEL || isRedactable(text)) return undefined;
	return text;
}

/**
 * `aria-label` is how both platforms name an icon-only control, so it is worth as much as the
 * visible label — and carries the same risk, X wording its reply button after the account
 * being replied to. Same test, same all-or-nothing answer.
 */
function ariaLabelOf(el: Element): string | undefined {
	if (isContentLink(el)) return undefined;
	const value = el.getAttribute('aria-label')?.replace(/\s+/g, ' ').trim();
	if (!value || value.length > MAX_LABEL || isRedactable(value)) return undefined;
	return value;
}

/**
 * The classes worth naming.
 *
 * Capped because X hands every element a dozen generated utility classes, and a wall of
 * `css-1dbjc4n` says nothing a selector can use while filling the whole budget.
 */
function classesOf(el: Element): string[] {
	return Array.from(el.classList).filter(Boolean).slice(0, MAX_CLASSES);
}

function describe(el: Element): string {
	const parts = [el.tagName.toLowerCase()];

	for (const name of KEPT_ATTRIBUTES) {
		const value = valueOf(el, name);
		if (value === undefined) continue;
		// A boolean attribute is present or it is not; its value says nothing.
		parts.push(value === '' ? name : `${name}="${value}"`);
	}

	const aria = ariaLabelOf(el);
	if (aria) parts.push(`aria-label="${aria}"`);

	const classes = classesOf(el);
	if (classes.length > 0) parts.push(`class="${classes.join(' ')}"`);

	const label = labelOf(el);
	return label ? `<${parts.join(' ')}> ${label}` : `<${parts.join(' ')}>`;
}

/** An icon is its name. On its own line, so a selector written from the outline still matches. */
function describeIcon(icon: Element): string | undefined {
	const name = valueOf(icon, 'data-icon');
	return name ? `<svg data-icon="${name}">` : undefined;
}

/**
 * Walks the page and writes it out as an indented outline.
 *
 * The main part first and everything around it after: on X the menus alone fill the budget, and
 * an outline that ends before the first post is no use to anyone.
 */
export function pageStructure(root: Element = document.body): string {
	const main = root.querySelector('main,[role="main"]');
	const lines: string[] = [];
	let truncated = false;
	let size = 0;

	const walk = (el: Element, depth: number): void => {
		// Lower-cased here: a browser gives an svg's name in lower case and everyone else's in upper.
		const tag = el.tagName.toLowerCase();
		if (truncated || depth > MAX_DEPTH || SKIPPED_TAGS.has(tag)) return;

		const isIcon = tag === 'svg';
		const description = isIcon ? describeIcon(el) : describe(el);
		if (description === undefined) return;

		const line = `${'  '.repeat(depth)}${description}`;
		if (size + line.length > MAX_CHARS) {
			truncated = true;
			return;
		}
		lines.push(line);
		size += line.length + 1;
		if (isIcon) return;

		for (const child of Array.from(el.children)) {
			if (child !== main) walk(child, depth + 1);
		}
	};

	if (main) walk(main, 0);
	walk(root, 0);
	if (truncated) {
		lines.push(`(cut at ${MAX_CHARS} characters — the rest of the page is not here)`);
	}
	return lines.join('\n');
}
