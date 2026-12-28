import { afterEach, describe, expect, it, vi } from 'vitest';
import { getLoginStatus, getUserName } from './index';
import { siteConfig } from '../config';

describe('X sign-in detection', () => {
	afterEach(() => {
		document.body.innerHTML = '';
	});

	it('reads the handle from the profile link', () => {
		document.body.innerHTML = '<a data-testid="AppTabBar_Profile_Link" href="/thorsten"></a>';
		expect(getUserName()).toBe('thorsten');
		expect(getLoginStatus()).toBe('logged_in');
	});

	it('falls back to the account button when the nav rail has no profile link', () => {
		document.body.innerHTML =
			'<button data-testid="SideNav_AccountSwitcher_Button"><span>Thorsten</span><span>@thorsten</span></button>';
		expect(getUserName()).toBe('thorsten');
		expect(getLoginStatus()).toBe('logged_in');
	});

	it('reports signed out only when the page offers a way to sign in', () => {
		document.body.innerHTML = '<a data-testid="loginButton">Sign in</a>';
		expect(getUserName()).toBe('');
		expect(getLoginStatus()).toBe('');
	});

	// X's rewritten web app carries none of the old test ids. A post's author is an @handle too.
	it('reads the handle from the rail of the rewritten app, not from a post', () => {
		document.body.innerHTML = `
			<article role="none"><a href="/CNN"><span dir="ltr">@CNN</span></a></article>
			<div data-app-frame-nav="">
				<a href="/home" aria-label="Home"></a>
				<button type="button" aria-haspopup="menu">
					<span><span dir="ltr">3</span></span>
					<span><span dir="auto">Thorsten @work</span><span dir="ltr">@thorsten</span></span>
				</button>
			</div>`;
		expect(getUserName()).toBe('thorsten');
		expect(getLoginStatus()).toBe('logged_in');
	});

	// Below about 500px the rail is an empty element and there is no account button at all.
	it('takes the handle the page came with when a narrow window shows none', () => {
		vi.stubGlobal('__INITIAL_DATA__', { viewerScreenName: 'thorsten' });
		document.body.innerHTML = '<div data-app-frame-nav=""></div>';
		expect(getUserName()).toBe('thorsten');
		vi.unstubAllGlobals();
	});

	it('reports signed out on the landing page of the rewritten app', () => {
		document.body.innerHTML =
			'<a href="/i/jf/onboarding/web?mode=login&amp;redirect_after_login=%2F">Sign in</a>';
		expect(getUserName()).toBe('');
		expect(getLoginStatus()).toBe('');
	});

	it('reports unknown on a page that shows neither, so a slow render is not a sign-out', () => {
		expect(getLoginStatus()).toBe('unknown');
	});
});

describe('selectors that must survive a translated interface', () => {
	afterEach(() => {
		document.body.innerHTML = '';
	});

	// X translates every `aria-label`. The reply caret used to be matched by the English word
	// alone, so deleting replies could not work on any other account language.
	it('finds the reply caret on a German interface', () => {
		document.body.innerHTML =
			'<article><button data-testid="caret" aria-label="Mehr"></button></article>';
		const article = document.querySelector('article');

		expect(article?.querySelector(siteConfig.x.articleCaret)).not.toBeNull();
	});

	it('still finds it where only the English label is there', () => {
		document.body.innerHTML = '<article><button aria-label="More"></button></article>';
		const article = document.querySelector('article');

		expect(article?.querySelector(siteConfig.x.articleCaret)).not.toBeNull();
	});
});
