<div align="center">

# Zenix Telemetry

**A fast, free live TV player for the open web.**
Search thousands of public channels by country and category, rewind live TV, and see what's on now. Built for phones first, and just as comfortable on a laptop.

[![Live site](https://img.shields.io/badge/live-zenix--telemetry.vercel.app-1ed760?style=for-the-badge&logo=vercel&logoColor=black)](https://zenix-telemetry.vercel.app)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue?style=for-the-badge)](LICENSE)
[![No build step](https://img.shields.io/badge/build-none-lightgrey?style=for-the-badge)](#getting-started)

</div>

---

## Highlights

- **Live rewind.** Go back through what you have already watched, up to 30 minutes, as far as the stream allows. The timeline is **red only while you are truly live**; rewind and it turns white, with the time behind live shown as `−02:15`. Tap it to jump back to live.
- **Search that finds things.** One box searches every country at once. Several words work (`bangla news`), names that start with your word come first, and matches are highlighted.
- **Country and category filters.** India is pinned on top of the country list, then A to Z. Categories such as News, Sports, Movies, Kids and Cartoon are built from the data and update with the country.
- **What's on now.** Program name, time left and a short description sit under the player. Tap the card for the full description and what's coming up, like a video description.
- **Smooth on slow internet.** Starts at the lowest quality and climbs gradually, buffers generously, and keeps a saved copy of the channel list so the app opens instantly.
- **Quality and audio.** Pick a resolution or an audio language from the player menu.
- **Favorites and Recent.** Saved in your browser. No account.
- **Backup route.** Channels that can't play directly are retried through a small Cloudflare Worker.
- **Frozen-stream detection.** If a channel stops sending video while still looking live, the player recovers, retries, and then tells you honestly.
- **Made for touch.** Swipe up for full screen, double-tap the sides to skip 10 seconds, pinch to fill the screen, turn the phone sideways to go full screen, drag sheets down to close.
- **Made for desktop.** Keyboard shortcuts, mouse wheel on the category row, hover effects, volume that is remembered, large-screen layout.
- **Menu.** The three-dot menu has Share, Install app, App info, Developer info, Privacy Policy and Terms of Use.
- **Private by design.** No accounts, no analytics, no ads, no cookies. Read the [Privacy Policy](privacy.html).

## How it works

```mermaid
flowchart LR
  B[Browser] -->|channel list, cached 6 h| P[iptv-org playlist]
  B -->|hls.js plays the stream| S[Stream servers]
  B -.->|program guide, backup route| W[Cloudflare Worker]
  W -.-> E[Guide source]
  W -.->|stream passed through| S
```

The site is plain HTML, CSS and JavaScript. There is no framework and no build step. The channel list comes from the public [iptv-org](https://github.com/iptv-org/iptv) project, and playback uses [hls.js](https://github.com/video-dev/hls.js). **Zenix Telemetry does not host or store any video.**

## Project structure

```
Zenix-Telemetry/
├── assets/
│   ├── css/
│   │   ├── base.css                        Colours, reset, shared parts, animations
│   │   ├── components.css                  Cards, list, dialogs, developer card, menu
│   │   ├── layout.css                      Header, page grid, footer
│   │   ├── legal.css                       Terms and Privacy pages
│   │   ├── player.css                      Video, controls, menu, gestures
│   │   └── responsive.css                  Phones, tablets, large screens
│   ├── img/
│   │   ├── icons/
│   │   │   ├── apple-touch-icon.png        iPhone home screen icon
│   │   │   ├── favicon-32.png              Tab icon 32 px
│   │   │   ├── favicon.svg                 Tab icon (vector)
│   │   │   ├── icon-192.png                App icon 192 px
│   │   │   ├── icon-512.png                App icon 512 px
│   │   │   └── icon-maskable-512.png       Round-mask app icon
│   │   ├── developer.jpg                   Developer photo
│   │   ├── logo.svg                        Logo (standalone)
│   │   └── og-image.png                    Link preview image (1200x630)
│   └── js/
│       ├── about.js                        Three-dot menu, developer card, app info
│       ├── config.js                       Settings and version
│       ├── guide.js                        Program guide
│       ├── main.js                         Start-up and keyboard shortcuts
│       ├── player.js                       Playback, timeline, gestures
│       ├── playlist.js                     Download, cache and parse the channel list
│       ├── ui.js                           List, search, filters, favorites
│       └── utils.js                        Helpers, icons, storage, dialogs
├── worker/
│   ├── README.md                           This file
│   └── worker.js                           Cloudflare Worker (guide + backup route)
├── .gitignore                              Files Git should ignore
├── .vercelignore                           Files not published to the website
├── 404.html                                Page not found
├── favicon.ico                             Browser tab icon (16, 32, 48 px)
├── index.html                              The app
├── LICENSE                                 MIT License (code only)
├── privacy.html                            Privacy Policy
├── README.md                               This file
├── robots.txt                              Search engine rules
├── site.webmanifest                        "Add to Home screen" settings
├── sitemap.xml                             Page list for search engines
├── terms.html                              Terms & Conditions
└── vercel.json                             Headers and caching for Vercel
```

## Getting started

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
| `PLAYLIST` | The public channel list (M3U) to read |
| `PROXY` | Your Cloudflare Worker address. Set to `""` to turn off the program guide and the backup route |
| `PAGE` | How many channels are drawn per batch |
| `DEAD_MS` | How long a failed channel keeps its "Offline" tag |
| `PLAYLIST_TTL` | How long the saved channel list is reused |
| `CAT_NAME`, `CAT_ORDER` | Category display names and order |
| `HLS_CFG` | hls.js tuning for slow connections and live rewind |

> When you change a CSS or JS file, bump the `?v=2.1.0` number on its `<link>`/`<script>` tag in the HTML. The files are cached for a year, and the number tells browsers to fetch the new copy.

## Deploy

### 1. Website on Vercel

1. Push this repository to GitHub.
2. In [Vercel](https://vercel.com) choose **Add New → Project** and import it.
3. Framework preset: **Other**. Leave *Build Command* and *Output Directory* empty.
4. Deploy. Every push to `main` redeploys automatically.

`vercel.json` adds security headers and caching. `.vercelignore` keeps the README, license and Worker out of the published site.

### 2. Worker on Cloudflare (optional but recommended)

Follow [`worker/README.md`](worker/README.md). It takes about three minutes and needs no tools. Then paste the Worker address into `PROXY` in `config.js`.

## Keyboard shortcuts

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

## Touch gestures

| Gesture | Action |
|---|---|
| Swipe up on the video | Full screen |
| Swipe down (full screen) | Leave full screen |
| Double-tap left / right | Back / forward 10 seconds |
| Double-tap centre | Play / pause |
| Pinch out / in | Fill the screen / fit |
| Turn the phone sideways | Full screen (and back) |
| Drag a sheet down | Close it |

## Browser support

Current Chrome, Edge, Firefox and Safari. Safari on iPhone uses an in-page full screen so the controls and gestures keep working.

## Troubleshooting

| Problem | What it usually means |
|---|---|
| A channel does not play | Many public streams are offline, region-locked, or block other websites. The player tries the backup route automatically, then marks the channel "Offline" for a few minutes. |
| No "On now" card | Program information exists only for some channels, from a free community guide. Channels without data show nothing. |
| The page is blank locally | Open it through a local server, not by double-clicking the file. |
| Changes to CSS/JS don't appear | Bump the `?v=` number, or hard-refresh. |

## Important notice about content

Zenix Telemetry is a player and directory. It links to streams published by third parties and does not host, record or rebroadcast them. You are responsible for watching only content you are allowed to watch where you live. Rights holders can send removal requests to **zenix.pallab@gmail.com**; see the [Terms](terms.html).

## Privacy

No accounts, no analytics, no ads, no cookies. Favorites, history and settings stay in your browser. Details, including which services can see your IP address, are in the [Privacy Policy](privacy.html).

## Contributing

Bug reports and ideas are welcome. Open an [issue](https://github.com/zenix-pallab/Zenix-Telemetry/issues) or email the address above. If you send a pull request, please keep the project dependency-free (plain HTML, CSS and JavaScript) and test on a phone-sized screen as well as a desktop one.

## Changelog

**2.1.0**
- Three-dot menu: Share, Install app, App info, Developer info, Privacy Policy, Terms of Use
- New Developer card (signature-style name, fits the screen without scrolling) and a new App info sheet
- Terms and Privacy pages: no section buttons, centred footer
- Updated icons (favicon, app icons, share image) and web app manifest

**2.0.0**
- Rebuilt as a standard project: separate HTML, CSS and JavaScript files
- Search across all countries, smoother animations, program guide with details sheet, live rewind

## License

The source code is released under the [MIT License](LICENSE). The **Zenix Telemetry** name and logo, and the personal content of the Developer card (photo and text), are © Pallab Ghosh and are not covered by that license.

## Credits

- [iptv-org](https://github.com/iptv-org/iptv) for the public channel list
- [hls.js](https://github.com/video-dev/hls.js) (Apache-2.0) for playback
- [Plus Jakarta Sans](https://fonts.google.com/specimen/Plus+Jakarta+Sans) (SIL OFL) typeface
- [Lucide](https://lucide.dev) (ISC) for the icon shapes
- [epgshare01](https://epgshare01.online) for community program guide data

## Author

**Pallab Ghosh**

[GitHub](https://github.com/zenix-pallab) · [Instagram](https://www.instagram.com/zenix_pallab) · [X](https://x.com/zenix_pallab) · [Portfolio](https://zenix-pallab.netlify.app/) · [Linktree](https://linktr.ee/zenix_pallab) · [Facebook](https://www.facebook.com/share/18Mc2tV4Ag/) · [Email](mailto:zenix.pallab@gmail.com)
