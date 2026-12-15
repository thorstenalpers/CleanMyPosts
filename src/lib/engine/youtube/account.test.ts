import { describe, expect, it } from 'vitest';
import { inSameAccount } from './account';

const COMMENTS = 'https://myactivity.google.com/page?page=youtube_comments';

describe('inSameAccount', () => {
	it('carries the index YouTube keeps in ytcfg', () => {
		expect(inSameAccount(COMMENTS, 'https://www.youtube.com/', '2')).toBe(`${COMMENTS}&authuser=2`);
		expect(inSameAccount(COMMENTS, 'https://www.youtube.com/', 1)).toBe(`${COMMENTS}&authuser=1`);
	});

	it('carries the index My Activity shows in its path', () => {
		expect(
			inSameAccount(COMMENTS, 'https://myactivity.google.com/u/1/page?page=youtube_likes')
		).toBe(`${COMMENTS}&authuser=1`);
	});

	it('carries the index My Activity shows as authuser', () => {
		expect(
			inSameAccount(COMMENTS, 'https://myactivity.google.com/page?page=youtube_comments&authuser=3')
		).toBe(`${COMMENTS}&authuser=3`);
	});

	it('prefers what the address says over ytcfg', () => {
		expect(inSameAccount(COMMENTS, 'https://myactivity.google.com/u/1/myactivity', '0')).toBe(
			`${COMMENTS}&authuser=1`
		);
	});

	it('leaves the page alone when no account is named', () => {
		expect(inSameAccount(COMMENTS, 'https://www.youtube.com/')).toBe(COMMENTS);
		expect(inSameAccount(COMMENTS, 'https://www.youtube.com/', 'not-a-number')).toBe(COMMENTS);
	});

	// A Settings override that already names an account is the user's choice, not a default.
	it('never overrides an account the target already names', () => {
		const pinned = 'https://myactivity.google.com/u/4/page?page=youtube_comments';
		expect(inSameAccount(pinned, 'https://www.youtube.com/', '1')).toBe(pinned);
		const queried = `${COMMENTS}&authuser=4`;
		expect(inSameAccount(queried, 'https://www.youtube.com/', '1')).toBe(queried);
	});

	it('only touches My Activity', () => {
		const x = 'https://x.com/someuser/likes';
		expect(inSameAccount(x, 'https://www.youtube.com/', '1')).toBe(x);
	});
});
