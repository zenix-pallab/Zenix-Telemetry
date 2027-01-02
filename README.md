<div align="center">

<img src="assets/img/og-image.png" alt="Zenix Telemetry" width="100%">

# Zenix Telemetry

**A fast, free live TV player for the open web.**

[![Live site](https://img.shields.io/badge/Live-zenix--telemetry.vercel.app-1ed760?style=flat-square)](https://zenix-telemetry.vercel.app)
[![License: MIT](https://img.shields.io/badge/License-MIT-2f81f7?style=flat-square)](LICENSE)

[Features](#features) · [Screenshots](#screenshots) · [Getting started](#getting-started) · [Releases](#version-bumping--release) · [Deploy](#deploy)

</div>

## Features

- **Live TV with rewind** of up to 30 minutes, where the stream allows it
- **Fast search** across every country, with quick picks and recent searches
- **Filters** by country and category, plus Favorites and Recent
- **Program guide** for channels that have schedule data
- **Made for phones and computers**, with touch gestures and keyboard shortcuts
- **Installable** from the browser, with an offline page and an in-app update button
- **Private:** no accounts, ads, analytics or cookies

## Screenshots

<p align="center">
  <img src="assets/img/screenshots/phone-home.png" width="30%" alt="Channel list">
  &nbsp;
  <img src="assets/img/screenshots/phone-search.png" width="30%" alt="Search">
  &nbsp;
  <img src="assets/img/screenshots/phone-favorites.png" width="30%" alt="Favorites">
</p>
<p align="center">
  <img src="assets/img/screenshots/desktop-home.png" width="94%" alt="Desktop view">
</p>

## Install on your device

| Device | How |
|---|---|
| Android (Chrome) | **⋮ → Install app** |
| iPhone / iPad (Safari) | **Share → Add to Home Screen** |
| Computer (Chrome, Edge) | Install icon in the address bar |

On Android, long-press the app icon for shortcuts to **Favorites**, **Recently watched** and **Search**.

## Getting started

Plain HTML, CSS and JavaScript, with no build step. Channels come from [iptv-org](https://github.com/iptv-org/iptv) and playback uses [hls.js](https://github.com/video-dev/hls.js). No video is hosted or stored.

```bash
git clone https://github.com/zenix-pallab/Zenix-Telemetry.git
cd Zenix-Telemetry
npx serve -l 3000
```

## Version Bumping / Release

CSS and JS files are cached for a year, so every release needs a new version number. The **Bump App Version** workflow ([`bump-version.yml`](.github/workflows/bump-version.yml)) sets it everywhere using [`scripts/bump-version.mjs`](scripts/bump-version.mjs).

### Auto mode

Runs on every push to `main`. The first word of the commit message decides the bump:

| Commit message | Bump | Example |
|---|---|---|
| `fix: …` | Patch | 2.5.4 → 2.5.5 |
| `feat: …` | Minor | 2.5.4 → 2.6.0 |
| `feat!: …` or `BREAKING CHANGE: …` | Major | 2.5.4 → 3.0.0 |
| Anything else | None | Stays 2.5.4 |

`fix!:`, `chore!:` and `refactor!:` also count as major.

To change several files without bumping each time, use ordinary messages, and add a keyword only to the **last** commit. Files uploaded on github.com get the message "Add files via upload" unless you type your own.

### Manual mode

1. Open the **Actions** tab and choose **Bump App Version**.
2. Tap **Run workflow** and keep the `main` branch.
3. Enter the target version, such as `2.6.0` (no `v`).
4. Confirm with **Run workflow** and wait for the green tick.

### Labels

Runs are named **(Auto)** or **(Manual)**. The bot commits `chore: bump version to X.Y.Z (Auto) [bot bump]` (or `(Manual)`). The `[bot bump]` mark prevents loops without telling Vercel to skip the deployment.

## Deploy

### 1. Website on Vercel

1. Push this repository to GitHub.
2. In [Vercel](https://vercel.com) choose **Add New → Project** and import it.
3. Framework preset: **Other**. Leave *Build Command* and *Output Directory* empty.
4. Deploy. Every push to `main` redeploys automatically.

`vercel.json` adds security headers and caching. `.vercelignore` keeps the README, license, scripts, workflow and Worker out of the published site.

### 2. Worker on Cloudflare (optional but recommended)

Follow [`worker/README.md`](worker/README.md). It takes about three minutes and needs no tools. Then paste the Worker address into `PROXY` in `config.js`. Without it the site still works; you only lose program details and the backup route.

## Reference

<details>
<summary><b>Settings (config.js)</b></summary>

Everything you may want to change is in [`assets/js/config.js`](assets/js/config.js):

| Setting | Meaning |
|---|---|
| `VERSION` | The app version, shown in App info. Change it with the bump script (below) |
| `TERMS_VERSION` | Date of the Terms and Privacy Policy. Change it after a material change and everyone is asked to agree again |
| `PLAYLIST` | The public channel list (M3U) to read |
| `PROXY` | Your Cloudflare Worker address. Set to `""` to turn off the program guide and the backup route |
| `PAGE` | How many channels are drawn per batch |
| `DEAD_MS` | How long a failed channel keeps its "Offline" tag |
| `PLAYLIST_TTL` | How long the saved channel list is reused |
| `CAT_NAME`, `CAT_ORDER` | Category display names and order |
| `HLS_CFG` | hls.js tuning for slow connections and live rewind |

</details>

<details>
<summary><b>Controls and gestures</b></summary>

**Keyboard**

| Key | Action |
|---|---|
| `/` | Focus search |
| `Space` | Play / pause |
| `←` `→` or `J` `L` | 10 seconds back / forward (never past live) |
| `↑` `↓` | Volume |
| `N` / `P` | Next / previous channel |
| `S` | Add or remove favorite |
| `F` | Full screen |
| `M` | Mute |
| `I` | Picture in picture |
| `Esc` | Leave full screen, leave a text box |

In the channel list, `↑` `↓` move between channels and `Enter` plays.

**Touch**

| Gesture | Action |
|---|---|
| Swipe up on the video | Full screen |
| Swipe down (full screen) | Leave full screen |
| Double-tap left / right | Back / forward 10 seconds |
| Double-tap centre | Play / pause |
| Pinch out / in | Fill the screen / fit |
| Turn the phone sideways | Full screen (and back) |
| Drag a sheet down | Close it |

**Browsers:** current Chrome, Edge, Firefox and Safari. Safari on iPhone uses an in-page full screen so the controls and gestures keep working.

</details>

<details>
<summary><b>Project structure</b></summary>

```
Zenix-Telemetry/                 <- the repository root (Vercel publishes this folder)
├── index.html                   The app
├── terms.html                   Terms & Conditions
├── privacy.html                 Privacy Policy
├── 404.html                     Page not found
├── offline.html                 Shown when the app is opened without internet
├── sw.js                        Service worker: saves the app's files, offline support (keep in the root)
├── site.webmanifest             Name, icon and shortcuts for "Add to Home screen" (keep in the root)
├── favicon.ico                  Browser tab icon
├── vercel.json                  Headers and caching for Vercel
├── robots.txt                   Search engine rules
├── sitemap.xml                  Page list for search engines
├── README.md                    This file (not published to the website)
├── LICENSE                      MIT License, code only (not published)
├── .gitignore                   Files Git should ignore
├── .vercelignore                Files kept out of the website
│
├── assets/
│   ├── css/
│   │   ├── base.css             Colours, reset, shared parts, animations, app-like behaviour
│   │   ├── layout.css           Header, page grid, footer
│   │   ├── player.css           Video, controls, menu, gestures
│   │   ├── components.css       Cards, list, dialogs, menus
│   │   ├── developer.css        The Developer card
│   │   ├── consent.css          The welcome screen (Terms and Privacy)
│   │   ├── responsive.css       Phones, tablets, large screens
│   │   ├── legal.css            Terms and Privacy pages
│   │   └── offline.css          The offline page
│   ├── js/                      Loaded in this order by index.html:
│   │   ├── config.js            Settings and version
│   │   ├── utils.js             Helpers, icons, storage, dialogs
│   │   ├── playlist.js          Download, cache and parse the channel list
│   │   ├── guide.js             Program guide
│   │   ├── player.js            Playback, timeline, gestures
│   │   ├── ui.js                List, search, filters, favorites
│   │   ├── about.js             Three-dot menu, developer card, app info
│   │   ├── consent.js           The welcome screen
│   │   ├── pwa.js               Registers the service worker, "update ready" prompt
│   │   ├── main.js              Start-up, shortcuts, keyboard shortcuts
│   │   └── offline.js           The offline page
│   └── img/
│       ├── developer.jpg        Developer photo
│       ├── logo.svg             Logo
│       ├── og-image.png         Link preview image (1200x630)
│       ├── icons/               App and browser icons
│       │   ├── favicon.svg              Browser tab (vector)
│       │   ├── favicon-32.png           Browser tab (32x32)
│       │   ├── apple-touch-icon.png     iPhone / iPad Home screen
│       │   ├── icon-192.png             Android app icon
│       │   ├── icon-512.png             Android app icon, large
│       │   └── icon-maskable-512.png    Android adaptive icon
│       ├── shortcuts/           Long-press menu icons
│       │   ├── favorites.png            Favorites (star)
│       │   ├── favorites-maskable.png
│       │   ├── recent.png               Recently watched (history clock)
│       │   ├── recent-maskable.png
│       │   ├── search.png               Search channels (magnifier)
│       │   └── search-maskable.png
│       └── screenshots/         README and install-screen pictures
│           ├── phone-home.png
│           ├── phone-search.png
│           ├── phone-favorites.png
│           └── desktop-home.png
│
├── .github/                     GitHub settings (not published)
│   └── workflows/
│       └── bump-version.yml     "Bump App Version" workflow
│
├── scripts/                     Developer tools (not published)
│   └── bump-version.mjs         Sets one version number everywhere
│
└── worker/                      Cloudflare Worker (not published; deployed on Cloudflare)
    ├── worker.js
    └── README.md
```

</details>

<details>
<summary><b>Troubleshooting</b></summary>

| Problem | What it usually means |
|---|---|
| A channel does not play | Many public streams are offline, region-locked, or block other websites. The player tries the backup route automatically, then marks the channel "Offline" for a few minutes. |
| No "On now" card | Program information exists only for some channels, from a free community guide. Channels without data show nothing. |
| Empty channel list and blank home screen | A file that `index.html` loads is missing, so start-up stops. Open the browser console (F12), look for a 404, and upload that file. |
| The page is blank locally | Open it through a local server, not by double-clicking the file. |
| A change does not show up | Bump the version (see above), then tap **Update** when "A new version is ready" appears (or close and reopen the app). |
| The offline page shows although I am online | Tap **Try again**. If it stays, check that the phone really has internet. |
| "Install app" does nothing | Use the browser's own menu (**⋮ → Add to Home screen** on Android, **Share → Add to Home Screen** on iPhone). Some browsers do not offer the one-tap prompt. |
| The icon opens a browser tab, not a full-screen app | The shortcut was made by an older install. Remove it and add it again after the site has updated. |

</details>

<details>
<summary><b>Changelog</b></summary>

**2.5.4**
- The update message now has an **Update** button
- The offline page appears with a staggered animation
- Added the **Bump App Version** workflow

**2.5.3**
- The offline page now appears as soon as the internet drops, even while a channel is playing
- No more white box around the Terms link on the welcome screen

**2.5.2**
- The Favorites shortcut icon is a star again

**2.5.1**
- New shortcut icons: a scalloped green badge with a star, a history clock and a magnifier

**2.5.0**
- A separate round icon for each Home-screen shortcut, with a maskable version for Android
- Restored the missing welcome screen files (`consent.js`, `consent.css`), so start-up finishes again: channel list, home screen and **Resume** button
- The **Resume** button now fits inside the player on small phones

**2.4.1**
- Service worker and offline page kept: the app opens fast and shows a friendly page without internet
- "A new version is ready." keeps a playing video safe

**2.4.0**
- Add to Home screen now opens the site as a full-screen app (own icon and full name, no pull-to-refresh, notch-safe header)
- Round, separate icons for the Favorites, Recent and Search shortcuts
- Removed the Android-app (assetlinks) files and the diagnostic page

**2.3.x**
- Welcome screen: "By tapping Continue, you agree to the Terms and Privacy Policy"

**2.1 – 2.2**
- New Developer card, three-dot menu with App info, search across all countries, program details sheet

</details>

## Privacy and legal

- **No accounts, no analytics, no ads, no cookies.** Favorites, history and settings stay in your browser. Read the [Privacy Policy](privacy.html).
- The first time you open the app, a welcome screen says *"By tapping Continue, you agree to our Terms & Conditions and Privacy Policy"*. Your choice is remembered on your device, and it is asked again only when `TERMS_VERSION` changes. Read the [Terms](terms.html).
- Zenix Telemetry is a player and directory. It links to streams published by third parties and does not host, record or rebroadcast them. You are responsible for watching only content you are allowed to watch where you live. Rights holders can send removal requests to **zenix.pallab@gmail.com**.

## License

The source code is released under the [MIT License](LICENSE). The **Zenix Telemetry** name and logo, and the personal content of the Developer card (photo and text), are © Pallab Ghosh and are not covered by that license.

## Credits

- [iptv-org](https://github.com/iptv-org/iptv) for the public channel list
- [hls.js](https://github.com/video-dev/hls.js) (Apache-2.0) for playback
- [Plus Jakarta Sans](https://fonts.google.com/specimen/Plus+Jakarta+Sans) and [Great Vibes](https://fonts.google.com/specimen/Great+Vibes) (SIL OFL) typefaces
- [Lucide](https://lucide.dev) (ISC) for the icon shapes
- [epgshare01](https://epgshare01.online) for community program guide data

---

<div align="center">

Made in India by **Pallab Ghosh**

[GitHub](https://github.com/zenix-pallab) · [Instagram](https://www.instagram.com/zenix_pallab) · [X](https://x.com/zenix_pallab) · [Portfolio](https://zenix-pallab.netlify.app/) · [Linktree](https://linktr.ee/zenix_pallab) · [Facebook](https://www.facebook.com/share/18Mc2tV4Ag/) · [Email](mailto:zenix.pallab@gmail.com)

</div>
