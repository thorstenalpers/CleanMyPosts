const MY_ACTIVITY = 'myactivity.google.com';
const ACCOUNT_PATH = /^\/u\/(\d+)\//;

/**
 * `target`, pinned to the Google account the page at `here` is signed in as.
 *
 * With several accounts signed in, Google tells them apart by an index — `authuser`, or
 * `/u/N/` in the path — and a My Activity url without one opens the first account, not the
 * one the user switched to. YouTube keeps that index out of its address and in `ytcfg`, so
 * it is passed in as `sessionIndex`.
 */
export function inSameAccount(
	target: string,
	here: string,
	sessionIndex?: string | number
): string {
	const url = new URL(target);
	if (url.hostname !== MY_ACTIVITY) return target;
	if (url.searchParams.has('authuser') || ACCOUNT_PATH.test(url.pathname)) return target;

	const current = new URL(here);
	const index = String(
		current.searchParams.get('authuser') ??
			current.pathname.match(ACCOUNT_PATH)?.[1] ??
			sessionIndex ??
			''
	);
	if (!/^\d+$/.test(index)) return target;

	url.searchParams.set('authuser', index);
	return url.href;
}

interface YtCfg {
	get?(key: string): unknown;
}

/** The index of the account this page is signed in as, on youtube.com; nothing elsewhere. */
export function youTubeSessionIndex(): string | number | undefined {
	const index = (window as Window & { ytcfg?: YtCfg }).ytcfg?.get?.('SESSION_INDEX');
	return typeof index === 'string' || typeof index === 'number' ? index : undefined;
}
