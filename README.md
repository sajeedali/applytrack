# ApplyTrack

A Chrome extension that saves a job posting in one click and tracks it from **Saved** to **Offer**, so applications stop living in a spreadsheet you forget to update.

No account, no server, no analytics. Everything is stored in your own browser.

<p align="center">
  <img src="docs/popup-list.png" alt="ApplyTrack popup showing a parsed LinkedIn posting ready to save, above a list of tracked applications" width="340">
  <img src="docs/popup-detail.png" alt="An expanded application card with saved and applied dates, salary, notes and a link to the posting" width="340">
</p>

## Why I built it

I was applying for remote work out of Mumbai and keeping it in a spreadsheet. The spreadsheet was always a week out of date, and I twice followed up on a role I had already been rejected for. The friction was the copy-and-paste — so I removed it.

## What it does

- **One-click capture** on LinkedIn, Indeed and Naukri — title, company, location, salary and the description, read straight off the page.
- **Works beyond those three.** Any careers page that publishes a schema.org `JobPosting` (Greenhouse, Lever, Workable, most ATS pages) is parsed by the generic fallback. Anything else drops to a pre-filled manual form.
- **A pipeline, not a list**: Saved → Applied → Interview → Offer → Closed. The Applied date is stamped automatically.
- **Follow-up reminders.** After a configurable number of days with no reply (default 7), a desktop notification tells you which application has gone quiet. Click it and the posting opens.
- **Search and filter** across roles, companies and your own notes.
- **CSV export** — your data leaves whenever you want it to.
- **Badge count** of live applications on the toolbar icon.

## Try it without installing

`npm run build:demo` produces a static copy of the popup in `demo-dist/` that runs in an
ordinary tab: storage falls back to `localStorage` and a sample posting stands in for the
active tab, so the pipeline, search, status changes and CSV export all work. It is built with
`VITE_DEMO=1`, which is also what seeds the sample applications.

What the demo cannot do is read a real posting or fire a follow-up reminder — both need the
Chrome extension APIs.

The demo flag and the dev-preview flag are build-time constants, so `demo.js` and the sample
data are statically dropped from the extension bundle that `npm run build` produces.

## Install

Not on the Chrome Web Store yet. To run it:

```bash
npm install
npm run build
```

Then open `chrome://extensions`, turn on **Developer mode**, choose **Load unpacked**, and select the `dist/` folder.

## Where your data lives

In `chrome.storage.local`, inside your own browser profile. It is **not** cleared when you close the popup, close the tab, or quit Chrome — it is still there on restart, and it survives updating the extension.

It is only lost if you remove the extension, delete the browser profile, or clear data with extension storage explicitly included.

One trap worth knowing: Chrome derives an *unpacked* extension's ID from the absolute path of its folder, and the storage is keyed to that ID. Move or rename the folder and Chrome treats it as a different extension, so the applications look deleted. This build pins the ID with a `key` in the manifest (`npm run keygen`, once), which removes the problem — but if you ever regenerate the key, the old data is orphaned.

Nothing is sent anywhere. There is no server, no account and no analytics, which is also why there is no sync between machines — CSV export is the way data moves.

## Sharing it with other people

**Zip the build** — free, instant, no review:

```bash
npm run zip        # -> applytrack-0.1.0.zip
```

They unzip it somewhere permanent, open `chrome://extensions`, turn on **Developer mode**, and choose **Load unpacked** on the unzipped folder. Chrome shows a "developer mode extensions" warning on each restart, which is normal. Because the ID is pinned, their saved jobs survive moving the folder and installing a newer zip over the top.

**Chrome Web Store** — the proper route, and the only one that gives non-technical people a one-click install:

1. One-off $5 developer registration.
2. Upload `npm run zip:store` — the same build with the manifest `key` stripped, since the store assigns the ID from the key it holds for your account.
3. Fill in the listing: 128px icon, at least one 1280×800 or 640×400 screenshot, a short description, a single-purpose statement, and a justification for each permission (`storage`, `alarms`, `notifications`, `activeTab`, `scripting` and the three host permissions).
4. Declare data handling. ApplyTrack collects nothing and sends nothing, so the answers are straightforward, but a privacy policy URL is still required.
5. Choose visibility: **Public** (listed and searchable), **Unlisted** (anyone with the link, hidden from search), or **Private** (named testers only).

Review is usually a few days. Unlisted is a good first step — it gives a real install link to put on a CV without the listing being judged on day one.

**Not an option:** hosting a signed `.crx` for people to drag in. Chrome has blocked installing extensions from outside the Web Store for years, except via enterprise policy on managed machines.

## Develop

```bash
npm run dev       # rebuild on change (reload the extension in chrome://extensions)
npm run preview   # open the popup in a normal tab at localhost:4710/?demo=1
npm test          # parser and CSV tests
npm run parse -- saved-page.html <url>   # run the parsers over a page you saved
npm run zip       # build + package to share directly (extension ID pinned)
npm run zip:store # build + package for the Chrome Web Store (no manifest key)
npm run keygen    # once: generate the key that pins the extension ID
```

`npm run preview` runs the popup UI outside the extension: `chrome.storage` falls back to `localStorage` and a sample pipeline is seeded, which is how the screenshots above were taken. None of that demo code reaches a production build.

## Testing

**1. Automated** — `npm test` runs the parser and CSV tests against saved page fixtures in `test/fixtures/`.

**2. The UI, without installing** — `npm run preview`, then open `http://localhost:4710/?demo=1` for a seeded pipeline (add `&open=1` to expand the first card).

**3. A real posting, without installing** — open the job page in Chrome, DevTools → Elements → right-click `<html>` → **Copy → Copy outerHTML**, paste into a file, then:

```bash
npm run parse -- linkedin-saved.html "https://www.linkedin.com/jobs/view/4012345678/"
```

Empty fields print in red. When a board changes its markup, this is how you find out which selector died — then save that page into `test/fixtures/` and add a case so it stays fixed.

**4. In the browser** — `npm run build`, load `dist/` unpacked, then open a posting on LinkedIn, Indeed, Naukri and any Greenhouse/Lever page and click the icon. Check: fields fill, saving adds a row, the toolbar badge counts live applications, reopening the same posting says *Already tracked*.

To force a follow-up reminder instead of waiting a week, open `chrome://extensions` → ApplyTrack → **service worker**, and in that console:

```js
// backdate the first application, then fire the sweep
chrome.storage.local.get('applications', ({ applications }) => {
  Object.assign(applications[0], {
    status: 'applied',
    appliedAt: new Date(Date.now() - 10 * 864e5).toISOString(),
    remindedAt: null,
  });
  chrome.storage.local.set({ applications }, () =>
    chrome.alarms.create('applytrack:followup-sweep', { delayInMinutes: 0.5 }));
});
```

A desktop notification should appear within a minute (Chrome clamps alarms to ~30s). Clicking it opens the posting.

## How it is put together

```
src/
  content/           read the page
    parsers/         one module per job board + a schema.org fallback
  background/        service worker: follow-up alarm, badge, notifications
  popup/             React UI
  lib/               model, storage, CSV — shared by all three
scripts/build.js     three Vite passes (popup HTML, IIFE content script, ESM worker)
test/                node:test + jsdom against saved page fixtures
```

Notes on the decisions a reviewer might ask about:

- **Narrow permissions.** `host_permissions` lists three domains rather than `<all_urls>`. Everywhere else the content script is injected on demand under `activeTab`, which means it only ever runs on the tab you had open when you clicked the icon.
- **The content script does nothing until asked.** Parsing on every page load would burn CPU on every LinkedIn scroll; a posting only matters at the moment you decide to save it.
- **Parsers fail soft.** Board markup rots — every parser is wrapped, falls through to the schema.org parser, and finally to a manual form. A broken selector costs you a typed field, not a crash.
- **`storage.local`, not `storage.sync`.** Sync caps at ~100KB total and 8KB per item, which a few dozen saved descriptions exceed. Descriptions are truncated to 4,000 characters either way, and CSV export covers getting your data out.
- **No state in the service worker.** MV3 kills it between events, so every handler reads storage, does its work and exits.

## Roadmap

- Interview dates and a reminder before them, not just after applying
- A dashboard: response rate, time-to-reply, where applications stall
- Optional encrypted sync across machines
- Chrome Web Store listing

## Licence

MIT.

---

Built by **Sajeed Ali Shaikh** — full-stack web developer, Mumbai.
Need something like this built for your team? **sajeed.ali7391@gmail.com**
