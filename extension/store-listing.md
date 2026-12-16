# Store listing

Copy for the Chrome Web Store developer dashboard, and the fields AMO asks for alongside it.
Kept here so the wording is reviewed like everything else and does not live only in a web form.

Field limits are Chrome's. Nothing below is at its limit; the counts are noted so an edit does
not quietly overrun one.

---

## Item name

`75 characters max — using 12`

```
CleanMyPosts
```

## Item summary

Chrome allows 132 characters, AMO 250. The same line fits both, and one line that is true in
both places is worth more than two that have to be kept in step.

`using 115 of Chrome's 132`

```
Bulk-delete your posts, replies, reposts, likes and followings on X, and your comments and liked videos on YouTube.
```

Naming both lists separately is the point of the length. "posts, replies, reposts, likes and
followings on X or YouTube" is shorter and says the extension deletes reposts and followings on
YouTube, which it cannot — there are none. A summary that promises a platform's features
wrongly is the first thing a reviewer checks and the first thing a user is annoyed by.

If it has to be shorter, this stays true at 97:

```
Bulk-delete what you posted, liked and followed on X, and your YouTube comments and liked videos.
```

## Detailed description

`16,000 characters max — using about 2,800`

AMO warns that only the first 250 characters are read before anything else, and that is a
better rule than a limit: the opening below says what the thing does and stops at 249, so
nothing lands mid-sentence. What used to open it — why the platforms make this necessary — now
comes second, where an explanation belongs.

```
CleanMyPosts deletes your own posts, replies, reposts, likes and followings on X, and your comments and liked videos on YouTube — in bulk, in a tab you already have open, in the account you are signed in to. No API, no token, nothing to sign up for.

WHY IT EXISTS

Neither X nor YouTube will let you delete in bulk. Their interfaces remove one item at a time,
each behind its own menu and its own confirmation — fine for a mistake, hopeless for ten years
of posting.

WHAT IT DELETES

On X:
• Posts
• Replies
• Reposts
• Likes
• Accounts you follow

On YouTube:
• Comments
• Liked and disliked videos

HOW IT WORKS

There is no API, no OAuth and no token. The extension opens the same pages you would, finds
the same menus you would, and clicks the same buttons you would — it just does not stop. You
stay signed in through your normal browser session, and nothing is ever asked of you but a
click on Start.

That matters for two reasons. X keeps API access behind paid tiers, so deleting your own posts
programmatically means paying a monthly fee for the privilege. YouTube's Data API is free but
metered, and a large clean-up runs out of quota long before it runs out of comments. Driving
the page costs nothing and needs no developer account.

Deletion is deliberately slow. The pauses between actions are the only thing keeping the
platforms from treating your session as a bot, and they are not there to be optimised away. A
large account takes a while. That is the trade.

WHAT IT DOES NOT DO

• No account. Nothing to sign up for.
• No server. There is nowhere for your data to go, because there is no "away".
• No analytics, no telemetry, no crash reporting.
• Nothing stored. Your posts, likes and comments are read only long enough to click them, and
  never written down.
• No remote code. Everything it runs ships inside the extension.

It runs on x.com and on Google My Activity — where YouTube keeps both the comments and the
liked videos — and on no other site.

BEFORE YOU START

Deletion cannot be undone. There is no trash, no restore and no export: once an item is gone
from X or YouTube, it is gone. Download your data from the platform first if you want to keep
a copy.

Start with a small list to see what it does before pointing it at ten years of posts.

OPEN SOURCE

Every line is public, including the selectors it clicks and the pauses it waits. If you want
to know what runs in your signed-in session, you can read it — and if a platform changes its
markup, you can see the fix land.

https://github.com/thorstenalpers/CleanMyPosts

There is also a Windows desktop app, which does the same things with settings, saved actions
and an optional AI assistant that writes new ones. Same engine, same repository.
```

## Category

`Privacy & Security`, in both stores — they name it near enough identically, so the add-on is
not filed as two different things.

What it does is remove the user's own trail. The alternative, `Social Networking` on Chrome and
`Social & Communication` on AMO, is where tools that work _with_ a network live: feed filters,
alternative clients, posting aids. This works against what a network has accumulated, and that
is what somebody looking for it searches under.

The argument against, for the record: it protects nothing and blocks nothing. Data minimisation
is the part of that category it belongs to, alongside the trackers and the blockers.

## Language

`English (United States)` as the primary listing. The desktop app ships 12 locales
(`src/lib/i18n/`); the extension UI does not use them yet, so a translated listing would
promise an interface that is still English.

---

## Graphics

None of these exist yet. Nothing here can be submitted without them.

| Asset              | Chrome                                          | AMO                                 |
| ------------------ | ----------------------------------------------- | ----------------------------------- |
| Store icon         | 128×128 PNG (artwork within 96×96)              | 32×32 and 64×64, PNG or JPEG        |
| Screenshot         | 1280×800 or 640×400, square corners, full bleed | 1280×800 recommended, 1.6:1         |
| How many           | at least 1, at most 5 — five is what to aim for | no practical limit, one per feature |
| Small promo tile   | 440×280                                         | —                                   |
| Marquee promo tile | 1400×560, optional                              | —                                   |

**Formats:** neither store documents what a screenshot may be. Both upload forms take PNG and
JPEG; nothing suggests an animated format is accepted, and a store that downscales every
screenshot to 640×400 for display is not the place to rely on one. Chrome takes a YouTube link
for anything that has to move. AMO shows one set of screenshots to every locale — only their
captions are translated.

The store rejects screenshots that are mostly text, and they have to show the extension itself
rather than a mock-up. Five worth having, in order:

1. The popup open over a platform page, both columns, nothing running — the seven lists at a
   glance, and the two halves of a row.
2. Mid-run: folded to its header with the count climbing and the stop button, the broom pointer
   on the page behind it.
3. The confirmation for **Delete everything**, which names the lists it is about to empty.
4. The settings panel: platforms, the three waits, theme, language.
5. A finished run with the log open under it.

Every screenshot needs the account content in it blurred or replaced with a throwaway account.
A store screenshot is a permanent, indexed copy of whatever is on it.

---

## Privacy tab

The single purpose and the permission justifications are what the review actually turns on.
Each justification has to say what breaks without the permission — a restatement of the
permission's name gets rejected.

### Single purpose

`1000 characters max — using 581`

```
CleanMyPosts deletes the signed-in user's own content on X and YouTube in bulk: posts, replies, reposts, likes and followings on X, and comments and liked videos on YouTube.

It does this by clicking the platforms' own controls on the user's own pages — the same menus and confirmations the user would click themselves, without stopping. Neither platform offers bulk deletion, and neither can be asked for it through an API a private person can afford.

It has no second function. It does not post, read messages, change settings on the platforms, or do anything on any other site.
```

### Permission justifications

One field each, 1000 characters each — and **one field for all host permissions together**,
not one per host. Each has to say what breaks without the permission; a restatement of its name
is what gets a version rejected.

**`tabs`** — `using 729`

```
Used to find the tab to work in, to drive it to the list being emptied, and to reload it.

Reloading happens in two cases: when the user presses Stop, which is what ends a run — the delete loop runs inside the page, and taking the page away is the only way to interrupt it — and when an action has to run a second time on a freshly loaded page, because both platforms leave rows on screen that they have already removed.

That second reload needs the tab's current address to compare against the target. Navigating a tab to the address it already shows may start no load at all, and the extension would then wait forever for one to finish.

No browsing history is read, and no tab other than the one being worked in is looked at.
```

**`storage`** — `using 767`

```
Stores two things, both in the browser's own extension storage.

In session storage, until the browser closes: which action is running, how many items it has removed, the tab it is working in, and the recent lines of its log. Manifest V3 stops and restarts the background worker while a run is going, and without this the count and the target tab are lost every time it does. It also holds the user's X handle for the length of a run, because every X address the extension navigates to is built from it (x.com/<handle>/likes and so on).

In local storage, kept between sessions: the user's own popup preferences — which platforms to show, the three waits, the theme, the language.

Neither ever holds a post, a comment, a video title or any other content from a page.
```

**`activeTab`** — `using 456`

```
Used once per run, on a youtube.com tab the user has opened the popup on: it lets the extension read which of the user's signed-in Google accounts that tab is using.

With several Google accounts signed in, My Activity opens the first one unless told otherwise, and YouTube keeps the account it is using inside the page, not in its address. Without this, the extension deletes the comments and likes of the wrong account.

Nothing else on the page is read.
```

**`scripting`** — `using 379`

```
Runs the one read activeTab allows: a single line in the youtube.com tab that returns the index of the Google account it is signed in as (YouTube's own SESSION_INDEX value). It changes nothing on the page and reads nothing else from it.

The delete loop itself does not use this: it runs from the content scripts declared in the manifest, on x.com and myactivity.google.com only.
```

**Host permissions** — `using 735`

```
Two hosts, and the items being deleted are on them.

https://x.com/* — posts, replies, reposts, likes and followings are listed and deleted here. Removing one means clicking its menu, then the delete entry, then the confirmation, in the user's own signed-in session. There is no API path to the same result that does not cost the user a paid X subscription.

https://myactivity.google.com/* — both YouTube lists live here, not on youtube.com: comments and liked videos are listed on Google My Activity and removed with the button beside each entry. The extension opens only those two pages of that site.

The extension runs on no other host. It asked for youtube.com in an earlier version and no longer does, because nothing needed it.
```

### Remote code

```
No, I am not using remote code.
```

Everything is bundled. This has to stay true — a CDN import added later turns the answer into a
lie and the review into a takedown.

### Data usage

**Every box stays unticked**, and the three certifications are all ticked.

Chrome's question is what the extension _collects_. Its own guidance draws that at data leaving
the device or being kept for later; the extension does neither. It reads a page for as long as
it takes to find the next item and click it away, and keeps nothing of what it read. The X
handle it holds for the length of a run is in session storage, never transmitted, and gone when
the browser closes — and the popup preferences that outlive a session are a theme and a
language, not user data in any of the nine categories.

If a reviewer asks about **website content** — the extension does read page text to find the
right menu entry — the answer is that it is read and discarded within the same click, never
stored and never sent. That is the same statement `PRIVACY.md` makes, which is what the URL
below points at.

The three certifications are true as the code stands, and each is a promise about future
versions as much as this one:

- not sold or transferred to third parties
- not used or transferred for any purpose unrelated to the single purpose above
- not used or transferred to determine creditworthiness or for lending

### Privacy policy

Chrome takes a URL. **AMO takes the text itself**, in a field on the submission form — this is
what goes in it. `PRIVACY.md` in the repository root is the same statement covering both
products, and is what the Chrome URL points at; the two have to be kept saying the same thing.

```
CleanMyPosts collects nothing, sends nothing anywhere, and has no server. There is no
account to create and no analytics of any kind.

WHAT IT READS

The extension reads the page you have open on x.com or Google My Activity, for as long as
it takes to find the next item and click it away. Nothing it reads is kept after the click
— no post, comment, video title, or any other content from a page is ever written down or
sent anywhere.

WHAT IT STORES

Two things, both in the browser's own extension storage:

Until you close the browser: which action is running, how many items it has removed, the
tab it is working in, and the recent lines of its log. Firefox stops and restarts an
extension's background worker while it is running, and this is what survives that. It also
holds your X handle for the length of a run, because every address the extension navigates
to is built from it — x.com/<handle>/likes and so on. It is never sent anywhere.

Kept between sessions: your own preferences for the popup — which platforms to show, the
three waits, the theme, the language.

WHAT IT SENDS

Nothing. The extension has no server component and contacts no host of its own. It talks
only to the sites you are already signed in to, by being on their pages.

YOUR LOGIN

Your session stays where it was: in the browser's cookie store, exactly as for any other
site. The extension never reads, copies or transmits it.

PERMISSIONS

- storage: the two things above.
- tabs: to find the tab to work in, drive it to the list being emptied, and reload it.
  No browsing history is read and no other tab is looked at.
- Access to x.com and myactivity.google.com: the pages the items are on. Nowhere else.

No part of what the extension runs is fetched at runtime. Everything is in the package you
installed, and all of it is public:
https://github.com/thorstenalpers/CleanMyPosts
```

### URLs

| Field          | Value                                                               |
| -------------- | ------------------------------------------------------------------- |
| Privacy policy | https://github.com/thorstenalpers/CleanMyPosts/blob/main/PRIVACY.md |
| Homepage       | https://github.com/thorstenalpers/CleanMyPosts                      |
| Support        | https://github.com/thorstenalpers/CleanMyPosts/issues               |

A privacy policy URL is mandatory as soon as any permission is requested. `PRIVACY.md` in the
repository root is that policy.

---

## Firefox (addons.mozilla.org)

AMO reuses the summary and description above, unchanged — it accepts them as plain text, and
the line breaks and bullets survive. It also allows a little HTML (`<b>`, `<a>`, `<ul>`,
`<code>`), which is worth nothing here: a second copy of the description with tags in it would
be a second thing to keep true, and the first one to go stale.

What it asks for separately:

- **Source code.** Because the submitted build is minified and bundled, AMO requires the source
  and exact build instructions. `npm ci && npm run build:extension` reproduces
  `dist/extension/firefox/` from a clean checkout; point the reviewer at
  [extension/README.md](README.md).
- **Add-on id** — `cleanmyposts@thorstenalpers.com`, already in the built manifest.
- **Reviewer notes.** Say plainly that the add-on automates clicking on the user's own account
  pages and why. A reviewer who works that out for themselves reads it as concealment. Then the
  one warning the validator raises, before they have to ask:

```
The "unsafe assignment to innerHTML" in assets/popup-*.js is Svelte 5's template
instantiation, not a data path. Svelte sets innerHTML on a detached <template> element,
from a string its compiler produced at build time, and routes it through a
trustedTypes policy it registers as "svelte-trusted-html". No value from a page, a
network response or a user reaches it — the popup renders no untrusted content at all.
It cannot be avoided without changing UI frameworks; the same warning appears for every
Svelte extension.
```

- **Minimum versions.** Firefox 140 and Firefox for Android 142, because that is where each
  understood `data_collection_permissions`. `world: "MAIN"` already needed 128.

---

## Open questions

- **Store acceptance is unproven.** An extension that clicks through x.com on the user's behalf
  runs into the platform's own rules on automation. Both stores may reject it, and Chrome may
  remove it later. Nothing here changes that; it only makes sure a rejection is about the
  substance rather than a thin listing.
