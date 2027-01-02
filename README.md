<div align="center">

<img src="assets/img/og-image.png" alt="Zenix Telemetry: a free live TV player" width="100%">

# Zenix Telemetry

**A fast, free live TV player for the open web.**
Search thousands of public channels, rewind live TV, and see what's on now. Made for phones first, and just as comfortable on a laptop.

[![Live site](https://img.shields.io/badge/open-zenix--telemetry.vercel.app-1ed760?style=for-the-badge&logo=vercel&logoColor=black)](https://zenix-telemetry.vercel.app)
[![License: MIT](https://img.shields.io/badge/license-MIT-2f81f7?style=for-the-badge)](LICENSE)
[![No build step](https://img.shields.io/badge/build-none-8b949e?style=for-the-badge)](#-getting-started)
[![No tracking](https://img.shields.io/badge/tracking-none-1ed760?style=for-the-badge)](privacy.html)

[Features](#-features) · [Add to Home screen](#-add-to-home-screen) · [How it works](#-how-it-works) · [Getting started](#-getting-started) · [Deploy](#-deploy) · [Controls](#-controls) · [Privacy](#-privacy-and-legal)

</div>

---

| 📺 Watch | 🔎 Find | 📱 Install | 🔒 Private |
|:---:|:---:|:---:|:---:|
| Live TV with rewind | Search every country at once | Add to Home screen | No accounts or ads |

## 📸 Screenshots

<p align="center">
  <img src="assets/img/screenshots/phone-home.png" width="30%" alt="Channel list on a phone">
  <img src="assets/img/screenshots/phone-search.png" width="30%" alt="Search on a phone">
  <img src="assets/img/screenshots/phone-favorites.png" width="30%" alt="Favorites on a phone">
</p>
<p align="center">
  <img src="assets/img/screenshots/desktop-home.png" width="92%" alt="Zenix Telemetry on a computer">
</p>

<p align="center"><sub>Phone: home, search and favorites · Computer: home. Taken with made-up sample channels.</sub></p>

## ✨ Features

> **New in search:** quick picks and recent searches, every matched word highlighted, and spacing mistakes forgiven (`aajtak` finds *Aaj Tak*).

| | |
|---|---|
| **⏪ Live rewind** | Go back through what you've already watched, up to 30 minutes, as far as the stream allows. The timeline is **red only while you are truly live**. Rewind and it turns white, with the time behind live shown as `−02:15`. Tap it to jump back. |
| **🔎 Search that finds things** | One box searches every country at once. Several words work (`bangla news`), names starting with your word come first, and matches are highlighted. |
| **🌍 Country and category** | India is pinned on top of the country list, then A to Z. Categories such as News, Sports, Movies, Kids and Cartoon are built from the data and follow the country you pick. |
| **📺 What's on now** | Program name, time left and a short description under the player. Tap the card for the full description and what's coming up, like a video description. |
| **🐢 Smooth on slow internet** | Starts at low quality and climbs gradually, buffers generously, and keeps a saved copy of the channel list so the app opens instantly. |
| **🎚️ Quality and audio** | Choose a resolution or audio language from the player menu. |
| **⭐ Favorites and Recent** | Saved in your own browser. No account. |
| **🛟 Backup route** | Channels that can't play directly are retried through a small Cloudflare Worker. |
| **🧊 Frozen-stream detection** | If a channel stops sending video while still looking live, the player recovers, retries, then tells you honestly. |
| **👆 Made for touch** | Swipe up for full screen, double-tap the sides to skip 10 seconds, pinch to fill the screen, turn the phone sideways for full screen, drag sheets down to close. |
| **⌨️ Made for desktop** | Keyboard shortcuts, mouse wheel on the category row, hover effects, remembered volume, large-screen layout. |
| **📴 Opens without internet** | The app's own files are saved on your device, so it opens fast and shows a friendly offline page when there is no connection (the video itself still needs internet). New versions install quietly and ask "Tap to update", so a video is never interrupted. |
| **🔒 Private by design** | No accounts, no analytics, no ads, no cookies. |

## 📱 Add to Home screen

Open the site and add it to your Home screen. It then starts **full screen with its own icon and name, like an app**: no address bar, no browser buttons, and no pull-to-refresh bounce. A service worker (`sw.js`) keeps the app's own files on the device, so it starts quickly even on a weak connection.

| Device | How |
|---|---|
| **Android (Chrome)** | Open **⋮ → Install app** (or **Add to Home screen**). The three-dot menu inside Zenix Telemetry also has **Install app**. |
| **iPhone / iPad (Safari)** | Tap **Share → Add to Home Screen**. |
| **Computer (Chrome, Edge)** | Click the install icon at the right end of the address bar. |

**Long-press the icon** on Android to jump straight to a place:

| Icon | Shortcut | Opens |
|:---:|---|---|
| <img src="assets/img/shortcuts/favorites.png" width="48" alt="Favorites icon"> | **Favorites** | Your starred channels |
| <img src="assets/img/shortcuts/recent.png" width="48" alt="Recently watched icon"> | **Recently watched** | The channels you watched last |
| <img src="assets/img/shortcuts/search.png" width="48" alt="Search icon"> | **Search channels** | The search box, ready to type |

The icon, name, colours and shortcuts live in [`site.webmanifest`](site.webmanifest); the shortcut icons are in [`assets/img/shortcuts/`](assets/img/shortcuts).

## ⚙️ How it works

```mermaid
flowchart LR
  B[Browser] -->|channel list, saved for 6 h| P[iptv-org playlist]
  B -->|hls.js plays the stream| S[Stream servers]
  B -.->|program guide, backup route| W[Cloudflare Worker]
  W -.-> E[Guide source]
  W -.->|stream passed through| S
```

The site is plain HTML, CSS and JavaScript: **no framework and no build step**. The channel list comes from the public [iptv-org](https://github.com/iptv-org/iptv) project, and playback uses [hls.js](https://github.com/video-dev/hls.js). **Zenix Telemetry does not host or store any video.** The service worker only saves the app's own files; it never touches streams, the channel list or the Worker.

## 🗂️ Project structure

Every file and the folder it belongs in. Keep this layout: the pages load files by these paths.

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

## 🚀 Getting started

You only need a static file server. Opening `index.html` by double-click will not work properly, because browsers restrict network access for `file://` pages.

```bash
git clone https://github.com/zenix-pallab/Zenix-Telemetry.git
cd Zenix-Telemetry

# pick one
npx serve -l 3000
python3 -m http.server 3000
```

Open <http://localhost:3000>. The Worker's allow-list already includes `http://localhost:3000`, so the program guide works locally too.

### Settings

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

### Version Bumping / Release

CSS and JS files are cached for a year, so give every release a new version number. No computer is needed: the **Bump App Version** workflow does it on GitHub.

1. Upload or commit your changed files to the repository **first**.
2. Open the repository's **Actions** tab.
3. Choose **Bump App Version** in the list of workflows.
4. Tap **Run workflow**, keep the `main` branch, and enter a new number such as `2.5.5` (three numbers, no `v`).
5. Tap the green **Run workflow** button and wait for the green tick.

The workflow runs `scripts/bump-version.mjs`, which updates `VERSION` in `config.js`, the version in `sw.js` and every `?v=` (pages and `site.webmanifest`), then commits and pushes. Vercel redeploys, and returning visitors see **"A new version is ready."** with an **Update** button.

> On a phone, if the Actions tab or **Run workflow** is hidden, switch your browser to **Desktop site**.

With a computer you can also run `node scripts/bump-version.mjs 2.5.5`, then commit and push.

## ☁️ Deploy

### 1. Website on Vercel

1. Push this repository to GitHub.
2. In [Vercel](https://vercel.com) choose **Add New → Project** and import it.
3. Framework preset: **Other**. Leave *Build Command* and *Output Directory* empty.
4. Deploy. Every push to `main` redeploys automatically.

`vercel.json` adds security headers and caching. `.vercelignore` keeps the README, license, scripts, workflow and Worker out of the published site.

### 2. Worker on Cloudflare (optional but recommended)

Follow [`worker/README.md`](worker/README.md). It takes about three minutes and needs no tools. Then paste the Worker address into `PROXY` in `config.js`. Without it the site still works; you only lose program details and the backup route.

## 🎮 Controls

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

## 🩺 Troubleshooting

| Problem | What it usually means |
|---|---|
| A channel does not play | Many public streams are offline, region-locked, or block other websites. The player tries the backup route automatically, then marks the channel "Offline" for a few minutes. |
| No "On now" card | Program information exists only for some channels, from a free community guide. Channels without data show nothing. |
| Empty channel list and blank home screen | A file that `index.html` loads is missing, so start-up stops. Open the browser console (F12), look for a 404, and upload that file. |
| The page is blank locally | Open it through a local server, not by double-clicking the file. |
| A change does not show up | Run the bump script, push, then tap **Update** when "A new version is ready" appears (or close and reopen the app). |
| The offline page shows although I am online | Tap **Try again**. If it stays, check that the phone really has internet. |
| "Install app" does nothing | Use the browser's own menu (**⋮ → Add to Home screen** on Android, **Share → Add to Home Screen** on iPhone). Some browsers do not offer the one-tap prompt. |
| The icon opens a browser tab, not a full-screen app | The shortcut was made by an older install. Remove it and add it again after the site has updated. |

## 🔒 Privacy and legal

- **No accounts, no analytics, no ads, no cookies.** Favorites, history and settings stay in your browser. Read the [Privacy Policy](privacy.html).
- The first time you open the app, a welcome screen says *"By tapping Continue, you agree to our Terms & Conditions and Privacy Policy"*. Your choice is remembered on your device, and it is asked again only when `TERMS_VERSION` changes. Read the [Terms](terms.html).
- Zenix Telemetry is a player and directory. It links to streams published by third parties and does not host, record or rebroadcast them. You are responsible for watching only content you are allowed to watch where you live. Rights holders can send removal requests to **zenix.pallab@gmail.com**.

## 🤝 Contributing

Bug reports and ideas are welcome. Open an [issue](https://github.com/zenix-pallab/Zenix-Telemetry/issues) or email the address above. If you send a pull request, please keep the project dependency-free (plain HTML, CSS and JavaScript) and test on a phone-sized screen as well as a desktop one.

## 📜 License

The source code is released under the [MIT License](LICENSE). The **Zenix Telemetry** name and logo, and the personal content of the Developer card (photo and text), are © Pallab Ghosh and are not covered by that license.

## 🙏 Credits

- [iptv-org](https://github.com/iptv-org/iptv) for the public channel list
- [hls.js](https://github.com/video-dev/hls.js) (Apache-2.0) for playback
- [Plus Jakarta Sans](https://fonts.google.com/specimen/Plus+Jakarta+Sans) and [Great Vibes](https://fonts.google.com/specimen/Great+Vibes) (SIL OFL) typefaces
- [Lucide](https://lucide.dev) (ISC) for the icon shapes
- [epgshare01](https://epgshare01.online) for community program guide data

## 🧾 Changelog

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
- "A new version is ready. Tap to update." keeps a playing video safe

**2.4.0**
- Add to Home screen now opens the site as a full-screen app (own icon and full name, no pull-to-refresh, notch-safe header)
- Round, separate icons for the Favorites, Recent and Search shortcuts
- Removed the Android-app (assetlinks) files and the diagnostic page

**2.3.x**
- Welcome screen: "By tapping Continue, you agree to the Terms and Privacy Policy"

**2.1 – 2.2**
- New Developer card, three-dot menu with App info, search across all countries, program details sheet

---

<div align="center">

**Pallab Ghosh**

[GitHub](https://github.com/zenix-pallab) · [Instagram](https://www.instagram.com/zenix_pallab) · [X](https://x.com/zenix_pallab) · [Portfolio](https://zenix-pallab.netlify.app/) · [Linktree](https://linktr.ee/zenix_pallab) · [Facebook](https://www.facebook.com/share/18Mc2tV4Ag/) · [Email](mailto:zenix.pallab@gmail.com)

</div>

---

<div align="center">

Made with 💚 in India by <a href="https://github.com/zenix-pallab">Pallab Ghosh</a>

<a href="#zenix-telemetry">Back to top ↑</a>

</div>
