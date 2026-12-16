### What's Changed

YouTube with more than one Google account signed in, which deleted from the wrong account and
could run without end.

**The right account**

- Fix: With several Google accounts signed in, comments and likes were always deleted from the
  first one, whichever account YouTube was using. YouTube keeps that account inside the page,
  not in its address, so My Activity opened the default. The extension now reads it from the
  youtube.com tab you open the popup on and opens My Activity as that account. Opening a list
  from the popup keeps the account too.
- Starting from a My Activity tab that already shows an account (`/u/1/`, `authuser=1`) keeps
  that one, as before.

**The "data deleted" notice**

- Fix: After the first deleted item, My Activity shows a "data deleted" notice that blocks the
  list behind it. The run did not answer it, kept counting the same item and never stopped. It
  now presses Ok, which also ticks "don't show this for 30 days", and counts only items that
  are actually gone.

**Delete all at once**

- New: When My Activity offers a delete-all entry for the list, the run uses it instead of
  removing items one by one.

**Permissions**

- New: `activeTab` and `scripting`, to read which account the YouTube tab uses. They give
  access to the tab you open the popup on and to nothing else, and they add no install warning.

**Version**

- `1.1.0` → `1.2.0`.

The desktop app gets the same engine fixes in its next release after v3.6.0.
