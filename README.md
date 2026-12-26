# RA WIN — Render-ready visual preview package

This package preserves the supplied RA WIN logo, dashboard styling, floating badge, drag behavior, access-key panel, scanning/radar animation, and stream overlay. It removes Auto Trade and all broker order execution routes.

## Included
- `server.js` — Express server, static assets, access-key verification, session, `/health` endpoint, and explicit `/stream.js` route.
- `public/index.html` — original dashboard styling with visual-preview panel and decorative candle animation.
- `public/bot.js` — access-key flow, draggable floating badge, scanning animation, and visual-only candle preview.
- `public/stream.js` — bookmarklet overlay loader.
- `public/ra-win-logo.jpg` — original logo asset.
- `signal-engine.js` and `broker-adapter.js` — explicitly disabled; no signal generation or trading execution.

## Deploy to Render
1. Extract this ZIP. Upload the contents of the `RA_WIN` folder (not the outer folder) to the root of a GitHub repository.
2. Create a Render **Web Service** connected to that repository.
3. Root Directory: leave blank. Runtime: Node. Build Command: `npm install`. Start Command: `npm start`. Health Check Path: `/health`.
4. Add Environment Variables in Render: `ACCESS_KEY` (your private access key) and optionally `SESSION_SECRET` (a long random secret). Never commit these values to GitHub.
5. Deploy. Verify `/health`, `/`, `/bot.js`, and `/stream.js` on your Render URL.

## Bookmarklet
Edit `BOOKMARKLET.txt` and replace the example host with your own Render service host. Create a bookmark and paste its JavaScript URL. Open the target page and activate the bookmark.

## Safety and feature limits
The candle effect is a decorative visual preview only. It does not display CALL/PUT/WAIT recommendations, use market data, claim predictive accuracy, or place trades. Auto Trade and broker execution have been removed.
