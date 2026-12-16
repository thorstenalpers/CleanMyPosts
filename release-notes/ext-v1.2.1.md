### What's Changed

One permission fewer, and nothing else.

**Permissions**

- Removed: `tabs`. The extension reads a tab's address only on x.com and
  myactivity.google.com, which it already has access to, and on the tab you open the popup on,
  which `activeTab` covers. Chrome Web Store rejected 1.2.0 for requesting it without needing
  it.

**Version**

- `1.2.0` → `1.2.1`.
