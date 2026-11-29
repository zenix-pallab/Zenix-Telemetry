# Zenix Telemetry Worker

A small [Cloudflare Worker](https://workers.cloudflare.com/) that gives the website two extra abilities:

| Endpoint | What it does |
|---|---|
| `GET /epg?cc=IN` | Returns the TV program guide (XMLTV, gzip) for a country code, with the CORS headers a browser needs. Powers the "On now" card. |
| `GET /proxy?url=<stream>` | Fetches a stream for the browser, adds CORS, and rewrites `.m3u8` links so every segment also goes through the Worker. This is the **backup route** for channels that cannot be played directly (CORS, referer checks, HTTP streams on an HTTPS site). |
| `GET /` | Returns `Zenix Telemetry worker is running.` so you can check it is alive. |

The site works without the Worker. You only lose program details and the backup route.

## Deploy (about 3 minutes, no tools needed)

1. Create a free account at [dash.cloudflare.com](https://dash.cloudflare.com).
2. Go to **Workers & Pages → Create → Create Worker**, name it (for example `zenix-telemetry`) and press **Deploy**.
3. Press **Edit code**, delete the sample code, paste the whole of [`worker.js`](worker.js), then press **Deploy**.
4. Copy the address Cloudflare shows (it looks like `https://zenix-telemetry.<your-name>.workers.dev`).
5. In the website project open `assets/js/config.js` and set:
   ```js
   const PROXY = "https://zenix-telemetry.<your-name>.workers.dev";
   ```
6. Commit and push; Vercel redeploys the site.

### Allow your website (important)

At the top of `worker.js`, `ALLOWED_ORIGINS` lists the websites that may use the Worker. It already contains `https://zenix-telemetry.vercel.app` and a few `localhost` addresses for testing. If you use another domain, add it, then **deploy the Worker again**.

> This is a soft lock. Browsers always send an `Origin`, so other websites are refused, but a script outside a browser can fake it. Don't treat it as authentication.

## Check that it works

Open these in a browser (replace the address with yours):

- `https://<your-worker>.workers.dev/` shows the "worker is running" text.
- `https://<your-worker>.workers.dev/epg?cc=IN` starts downloading a `.gz` file. If you see **Forbidden**, your address is not in `ALLOWED_ORIGINS` (browser address-bar requests carry no Origin, so this one normally works).

Or from a terminal:

```bash
curl -I "https://<your-worker>.workers.dev/epg?cc=IN"
```

## Limits and good manners

- The free plan allows **100,000 requests per day**. Each video segment through the backup route counts as a request, so heavy use can reach that limit.
- Cloudflare's rules apply to what you proxy. Keep it for personal use and for this site only.
- The Worker refuses private and local addresses (`localhost`, `10.x`, `192.168.x`, …) so it can't be used to reach internal networks.
- The Worker code does not store logs or personal data. Cloudflare may keep its own operational logs. The [Privacy Policy](../privacy.html) describes this; update it if you change the behaviour.

## Troubleshooting

| Problem | Likely cause |
|---|---|
| Program guide never shows | Worker not deployed, wrong `PROXY` address, or the guide source has no file for that country. |
| `Forbidden` from the website | The site's address is missing from `ALLOWED_ORIGINS`. Add it and redeploy the Worker. |
| Backup route still fails | The stream itself is offline, blocked in the region of Cloudflare's servers, or needs a login. |
| Worker changes have no effect | You edited the file in GitHub but didn't paste and deploy it in Cloudflare. |
