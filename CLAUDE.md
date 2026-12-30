# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Static marketing site for MeetQyl (a private, on-device meeting-notes app for Mac), served at https://www.meetqyl.com/. Plain HTML, CSS and vanilla JS. There is no build step, package manager, linter or test suite. It is a git repo (GitHub: bkareti/LocalMeetTranscript_Web).

## Running locally

Open `index.html` directly, or serve the folder: `python3 -m http.server 8000`.

## Structure

- `index.html`, `privacy.html`, `support.html`: three hand-written pages. Header, nav and footer are duplicated in each file, so a nav or footer change must be made in all three.
- `assets/css/styles.css`: the main stylesheet. Dark theme is the default in `:root`.
- `assets/css/theme-light.css`: the light-theme colours, linked with `media="(prefers-color-scheme: light)"`. The theme switch in the header (all three pages) forces light or dark by setting that `media` (and the theme-color metas and app-icon `<source>`s) to `all` / `not all`. A small inline head script applies a saved choice before first paint; the choice is kept only in `localStorage`.
- `assets/js/main.js`: mobile nav toggle, theme switch and scroll-reveal only. Keep it free of network requests and tracking, since the site's privacy claims depend on this.
- `assets/js/demos.js` (home page only): the product demos (recording demo in Features, search with `/`, data flow, how-it-works progress, floating recorder with ⌥⌘R). Same rules: no network, no storage, no microphone. Demo content is made-up sample text. Demo CSS lives in the "Product demos" block of `styles.css`.
- `assets/img/`: images are paired by size (`-800`/`-1600`, `-64`/`-128`) and light/dark (app icons). Pages use `<picture>` with a `prefers-color-scheme` source for the icons.
- `robots.txt`, `sitemap.xml`: use absolute `www.meetqyl.com` URLs. Update `lastmod` in the sitemap when a page changes. A new page needs a sitemap entry, a canonical link and OG/Twitter meta like the existing ones.

## Conventions to preserve

- Progressive enhancement: `<html>` gets a `js` class from an inline script before the stylesheet applies, and `.reveal` elements only hide when `js` is set. Reveal is skipped under `prefers-reduced-motion`.
- Accessibility is built in (skip link, `aria-*` on the nav toggle, `Escape` closes the menu). Keep it when editing markup.
- The iPhone and iPad section is a teaser only: no link and no download. The same goes for the "coming soon" text line under the download buttons.
- The Mac app is live on the Mac App Store. The download CTA (`#download`) is the target of the "Download" nav button; the hero announcement, hero button, `#download` button and FAQ answer link to the App Store listing. The announcement animation plays once and is off under `prefers-reduced-motion`. `privacy.html#email` still covers emails sent to us, including the earlier early-access list.
- Privacy copy (no account, no tracking, on-device transcription, one-time speech-model download after confirmation, and the storage folder: it holds audio and transcript files only, while the meeting library and drafted summaries stay in the app) must stay consistent across `index.html`, `privacy.html` and `support.html`.

- Positioning: "Private Commitment Intelligence" (decisions, owners, deadlines, follow-through), with "meeting notes for Mac" kept nearby because few people know the term. The hero shows a static task list sample. Claim only what the app does: it has owners, due dates, overdue, waiting and to-review, but no at-risk status and no client or project tracking.

## Related skill

`build-test-dmg` builds time-limited test DMGs of the app. It is about the app, not this site.
