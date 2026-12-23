"use strict";
/* ==========================================================================
   Zenix Telemetry — config.js
   Constants you may want to change. Loaded first.
   ========================================================================== */

// Date of the current Terms and Privacy Policy. Change it when you change those pages: everyone is then asked to agree again.
const TERMS_VERSION = "2026-12-09";

const VERSION = "2.4.1";

// Public channel list (iptv-org). Streams are hosted by third parties, not by this site.
const PLAYLIST = "https://iptv-org.github.io/iptv/index.m3u";

// Cloudflare Worker (see /worker). It provides the program guide and a backup route
// for channels that cannot be played directly. Set to "" to disable both.
const PROXY = "https://zenix-telemetry.gpallab726.workers.dev";

const PAGE = 100;                    // channels rendered per batch
const DEAD_MS = 5 * 60 * 1000;       // how long a failed channel keeps its "Offline" tag
const PLAYLIST_TTL = 6 * 3600 * 1000; // how long the downloaded channel list is reused
const RECENT_MAX = 12;               // recently watched channels to remember

// iptv-org category names shown differently here
const CAT_NAME = {Animation:"Cartoon", Undefined:"Others", Uncategorized:"Others"};
const CAT_ORDER = ["News","Sports","Movies","Entertainment","Music","Kids","Cartoon","Comedy","Documentary","Series","Education","Religious","Lifestyle","Cooking","Travel","Science","Business","Culture","Family","Classic","Outdoor","Relax","Weather","Auto","Shop","General","Public","Legislative","Interactive","Others"];

// hls.js tuning for slow connections: start low, grow slowly, buffer generously
const HLS_CFG = {
  liveDurationInfinity:true, backBufferLength:1800, maxBufferLength:40, maxMaxBufferLength:90, maxBufferSize:60e6,
  liveSyncDurationCount:4, liveMaxLatencyDurationCount:14,
  startLevel:0, capLevelToPlayerSize:true, abrEwmaDefaultEstimate:400000, abrBandWidthFactor:.75, abrBandWidthUpFactor:.55,
  manifestLoadingTimeOut:20000, manifestLoadingMaxRetry:4, levelLoadingTimeOut:20000, levelLoadingMaxRetry:5,
  fragLoadingTimeOut:30000, fragLoadingMaxRetry:6, fragLoadingRetryDelay:1000
};
