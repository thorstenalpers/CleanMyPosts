### What's Changed

X replaced its web app, and the extension could not do anything on the new one.

**X's new app**

- Fix: The extension said "not signed in to X" to people who were, and deleted nothing. It now
  works on X's new app and on the old one, for posts, replies, reposts, likes and following.
- Fix: Somebody else's post that linked to your profile could be taken for one of yours. A post
  now counts as yours by its author.
- When your handle cannot be read off the page, the extension says so instead of calling you
  signed out.

**Stop**

- Fix: Stop did not end a run while the list was loading again, and the run went on deleting.
- Fix: When the tab was closed or sent to another page during a run, the popup showed the run as
  still going, and with the tab closed Stop did nothing. The run now ends with a message.
- Fix: Going back to a page that was left during a run could continue the deletion. The page is
  now loaded afresh.

**YouTube: delete all at once**

- Fix: When My Activity's delete-all window opened late, or asked about anything other than the
  list on the page, the run could still confirm it and delete more than was asked. It now
  confirms that window only when it names the list. If the window does not open in time or
  cannot be closed, the run stops with an error.
- The window now gets six seconds to open instead of one and a half, for slow connections.

**Version**

- `1.2.1` → `1.2.2`.

The desktop app gets the same fixes for X's new app as v3.7.2.
