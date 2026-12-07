# The Sloanie Trail

An Oregon Trail–style game about two years of the MIT Sloan MBA. You and your core team set out
from Orientation for Commencement at Killian Court. Manage your cash, your sleep, and your sanity.
Try not to die of case-interview prep.

Plain HTML, CSS and JavaScript with **no dependencies** and no build step. Node 20 or later to run it locally.

A loving parody of *The Oregon Trail* (MECC, 1971). Not affiliated with MIT or MIT Sloan.

## What's here

```
index.html           the page and the CRT "monitor"
data.js              all content and tuning numbers (backgrounds, prices, calendar, events, odds)
engine.js            pure game rules, no DOM; seeded RNG lives in the state so saves resume exactly
game.js              screens and input; the only file that touches the DOM
art.js               pixel art in the Apple II palette
minigame.js          the Free Food Rush mini-game
style.css            the look
fit.js               scales the title bar, monitor and leaderboard together to fit the window
board.js             the shared leaderboard panel and "players have started" counter
qr.svg               QR code in the panel, linking to https://sloanie-trails.gxzhang.com
api/leaderboard.js   the leaderboard's server function (Vercel), backed by Upstash Redis
fyi/                 "Sloanie Trail 101", a field guide to the game (open it at /fyi/)
docs/sloanie-trail.md  design notes and balance targets
dev.js               local static server
test/                engine tests (npm test)
```

## Run it locally

```bash
npm start
```

Then open <http://localhost:3000/>. Run the engine tests with `npm test`.

Locally, the leaderboard keeps scores in memory and forgets them when the server stops.

## Deploy

The game is static, so it runs on any static host (Vercel, Netlify, GitHub Pages). It only uses
relative links, so it also works from a subfolder. On Vercel, `vercel.json` keeps the tests, notes
and config files private.

Saves live in each player's browser (`localStorage`). Leave and come back and the title screen
offers "Continue your saved trip"; clearing the browser's site data erases it.

### The shared leaderboard

The leaderboard and the "players have started their journey" counter need `api/leaderboard.js`,
which runs as a Vercel function. To turn them on:

1. In the Vercel project, open **Storage**, add **Upstash for Redis** (the free plan is plenty) and
   connect it to the project. That sets `KV_REST_API_URL` and `KV_REST_API_TOKEN`.
2. Redeploy.

Until then the panel says the leaderboard is offline, and the game itself works as usual. On other
hosts the game works but there's no leaderboard.

Names come from the first name a player types (no accounts, so names aren't unique). The function
rejects impossible scores, ratings that don't match their points and odd characters in names, and
limits how often one visitor can post, but a determined player could still post a fake score. To
remove one, delete its entry from the `sloanie-trail:scores` sorted set in the Upstash console. The
counter is the `sloanie-trail:starts` key.
