/**
 * Everything the engine looks for, in one editable place.
 *
 * The selectors that carry a `data-testid` are the same in every language; the ones that
 * carry a label or a menu word are not, and neither are the regional variants of a platform
 * that ship a different DOM altogether. Those are the reason this object exists: the host
 * evaluates the user's own script against `window.__cmp.config` before a run, so a wording
 * this app has never seen can be added without a new release.
 *
 * It is a plain mutable object on purpose. A patch is one assignment or one `push`, which is
 * something a user — or the assistant writing it for them — can get right in one line.
 */

/**
 * "Delete", in every language the app offers, as a lower-cased substring.
 *
 * Spread into each field that needs it rather than shared by reference: a patch is one
 * `push`, and a shared array would have that push land on three unrelated menus at once.
 */
const DELETE_WORDS = [
	'delete',
	'löschen',
	'supprimer',
	'eliminar',
	'borrar',
	'elimina',
	'excluir',
	'verwijderen',
	'usuń',
	'удалить',
	'削除',
	'删除',
	'حذف',
	'हटाएं',
	'sil'
];

export interface SiteConfig {
	/** Whether cookie banners are clicked away. The host writes the user's setting here. */
	autoConsent: boolean;
	x: {
		/** The profile link in the nav rail. Its href carries the handle every X url needs. */
		profileLink: string;
		/** Second source for the handle: the account button, whose text holds `@handle`. */
		accountSwitcher: string;
		/** What only a signed-out x.com renders. Separates "signed out" from "not sure yet". */
		signedOut: string;
		/** The ⌄ on the user's own post, on the profile timeline. */
		caret: string;
		/** The ⌄ on a single article, used while deleting replies. */
		articleCaret: string;
		/** One post in the timeline. Also what "the list is empty" is decided on. */
		article: string;
		/** Who wrote it, inside the article. Without one the whole article is searched. */
		author: string;
		/** The menu that ⌄ opens, and one entry in it. */
		menu: string;
		menuItem: string;
		/** The red "Delete" in the post menu, matched by text where the colour is not enough. */
		/**
		 * The wording of the menu entry that deletes, in every language the app offers.
		 *
		 * Multilingual rather than English-only because the url no longer asks for English: the
		 * platforms mostly ignored that request anyway and answered in the account's language,
		 * which left the one English word here matching nothing. Matched case-insensitively as
		 * a substring, so a short stem covers the sentence around it.
		 */
		deleteMenuText: string[];
		/** The bin on that entry. The same in every language, so it is asked before the wording. */
		deleteMenuIcon: string;
		confirm: string;
		/** Only ever a control that is switched on: pressing the other kind likes or reposts. */
		unretweet: string;
		unretweetConfirm: string;
		unlike: string;
		unfollow: string;
	};
	youtube: {
		/** Anything only a signed-in page renders, across YouTube and My Activity. */
		signedIn: string;
		/** A real sign-in call to action — not merely a link pointing at the account pages. */
		signedOut: string;
		/** My Activity's per-item delete button, narrowed by `deleteActivityText`. */
		deleteActivity: string;
		/** The wording on that button's `aria-label`. */
		deleteActivityText: string[];
		/** The survey/feedback dialog that steals the next click. */
		closeDialog: string;
		/** "Delete all" in My Activity's side menu, narrowed by `deleteAllText`. */
		deleteAll: string;
		deleteAllText: string[];
		/** Where a page names the list on it; the delete-all dialog has to repeat that name. */
		collectionName: string;
		/** A modal sheet, the delete-all question among them. */
		dialog: string;
		/** A modal that may stand in front of the list: "data deleted", which wants an "Ok". */
		notice: string;
		/** My Activity's confirmation sheet: the button, and the label inside it to read. */
		confirmButton: string;
		confirmLabel: string;
		/** "Delete" in that sheet. */
		confirmDeleteText: string[];
		/** "Show more" under a My Activity day group, narrowed by `loadMoreText`. */
		loadMore: string;
		/** The wording on it. */
		loadMoreText: string[];
		/** Where a "there is nothing here" notice would be, and what it says. */
		emptyScope: string;
		emptyText: string[];
		/**
		 * How long each step of a deletion is given, and how many times a row may refuse.
		 *
		 * Here rather than as constants in the module because they are the numbers a user with a
		 * slow connection or a big list actually has to change, and this object is the one thing
		 * in the engine they can change without a build — see the header of this file.
		 */
		waits: {
			/** For a confirmation sheet to open, and for a row to leave once confirmed. */
			stepMs: number;
			/** For another row to turn up, counted from the last one that did. */
			searchMs: number;
			/** Rows that would not go before the run gives up on the list. */
			maxFailures: number;
		};
	};
}

export const siteConfig: SiteConfig = {
	autoConsent: true,
	x: {
		profileLink: 'a[data-testid="AppTabBar_Profile_Link"]',
		// X's rewritten web app has no test ids. Where a selector lists more than one, the last is its.
		accountSwitcher:
			'[data-testid="SideNav_AccountSwitcher_Button"], [data-app-frame-nav] button span[dir="ltr"]',
		signedOut: [
			'[data-testid="loginButton"]',
			'[data-testid="signupButton"]',
			'[data-testid="LoginForm_Login_Button"]',
			'a[href*="/onboarding/web?mode=login"]'
		].join(', '),
		caret: "div[data-testid='primaryColumn'] section button[data-testid='caret']",
		// By test id, with the English label only as a last resort: `aria-label` is translated,
		// so matching it alone meant this never worked on a non-English account.
		articleCaret: [
			'button[data-testid="caret"]',
			'button[aria-label="More"]',
			'button[data-slot="xds-menu-trigger"]:not([data-engagement-action]):not([data-engagement-action] *)'
		].join(', '),
		article: 'article',
		author: '[id$="-author"]',
		menu: '[role="menu"]',
		menuItem: '[role="menuitem"]',
		deleteMenuText: [...DELETE_WORDS],
		deleteMenuIcon: '[data-icon^="icon-trashcan"]',
		// By colour as well as by place: the last button of some other sheet may well buy something.
		confirm: [
			'button[data-testid="confirmationSheetConfirm"]',
			'[data-slot="xds-modal-surface"]:not([data-closed]) [data-slot="xds-modal-footer-actions"] button[class*="bg-btn-destructive"]'
		].join(', '),
		unretweet:
			'button[data-testid="unretweet"], [data-engagement-action="retweet"] button[aria-pressed="true"]',
		// The one entry in that menu whose icon has no name.
		unretweetConfirm: [
			'div[role="menuitem"][data-testid="unretweetConfirm"]',
			'[data-slot="xds-menu-item"]:not(:has([data-icon]))'
		].join(', '),
		unlike:
			'button[data-testid="unlike"], [data-engagement-action="like"] button[aria-pressed="true"]',
		// "Following" asks before it acts and "Follow" does not, which no translation changes.
		unfollow:
			'button[data-testid$="-unfollow"], main section li button[data-slot="xds-button"][aria-haspopup="dialog"]'
	},
	youtube: {
		signedIn: [
			'button#avatar-btn img[src]',
			'yt-img-shadow#avatar img[src]',
			'div[role="listitem"]',
			'button[aria-label^="Delete activity item"]',
			'[data-activity-collection-name]',
			'ytd-playlist-video-renderer',
			'yt-lockup-view-model'
		].join(', '),
		// Anchored to YouTube's own sign-in button. A bare `accounts.google.com` link is on
		// every Google page, signed in or not — matching it read My Activity as signed out and
		// disabled the whole panel the moment a user opened their comments.
		signedOut: 'ytd-button-renderer a[href*="accounts.google.com"], a[href*="ServiceLogin"]',
		// Google's `jscontroller`/`jsname`/`jslog` *values* are Closure output and rotate with a
		// deployment; a selector pinned to one of them dies on a Tuesday for no visible reason.
		// The attribute being *present* is what survives, so the structure anchors here and the
		// wording in `deleteActivityText` does the narrowing.
		deleteActivity: 'div[role="listitem"] button[aria-label], div[jscontroller] button[aria-label]',
		deleteActivityText: [...DELETE_WORDS],
		closeDialog: 'button[aria-label="Close this dialog"]',
		// The menu is the only `nav` on the page, and "delete all" is the only entry in it that
		// says delete.
		deleteAll: 'nav a[role="link"]',
		deleteAllText: [...DELETE_WORDS],
		collectionName: '[data-activity-collection-name]',
		dialog: '[role="dialog"]',
		// "Data deleted", up after the first row goes. Modal, so it holds every row behind it.
		notice: '[role="dialog"][aria-modal="true"]',
		confirmButton: 'div[role="button"]',
		// Was `span.Crf1o`. That class is generated and changed under us; the label is simply the
		// text inside the button, and the button itself is the fallback when there is no span.
		confirmLabel: 'span',
		confirmDeleteText: [...DELETE_WORDS],
		loadMore: 'button[jsname], div[role="button"][jsname], button[jsaction]',
		loadMoreText: [
			'show more',
			'load more',
			'mehr anzeigen',
			'afficher plus',
			'mostrar más',
			'mostra altro',
			'mostrar mais',
			'meer weergeven',
			'pokaż więcej',
			'показать больше',
			'もっと見る',
			'显示更多',
			'عرض المزيد',
			'और दिखाएं',
			'daha fazla göster'
		],
		// Read off the page rather than concluded from five seconds of finding nothing: My
		// Activity says so in as many words, and waiting out a scroll timeout to work out what
		// is already written on the screen is the difference between a run ending and hanging.
		// Scoped to the content area — the surrounding chrome carries the word "activity" on
		// every page of the site.
		emptyScope: '[role="main"], c-wiz',
		emptyText: [
			'no activity',
			'keine aktivität',
			'aucune activité',
			'sin actividad',
			'ninguna actividad',
			'nessuna attività',
			'nenhuma atividade',
			'geen activiteit',
			'brak aktywności',
			'нет действий',
			'アクティビティはありません',
			'没有活动',
			'لا يوجد نشاط',
			'कोई गतिविधि नहीं',
			'etkinlik yok'
		],
		waits: {
			stepMs: 1500,
			searchMs: 1000,
			maxFailures: 3
		}
	}
};

/** True if `text` contains any of `patterns`, comparing lower-cased. */
export function matchesAny(text: string, patterns: string[]): boolean {
	const lower = text.toLowerCase();
	return patterns.some((pattern) => lower.includes(pattern.toLowerCase()));
}
