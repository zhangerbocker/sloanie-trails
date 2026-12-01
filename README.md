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
fit.js               scales the title bar and monitor together to fit the window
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

## Deploy

It's a static site, so any static host works (Vercel, Netlify, GitHub Pages). It only uses relative
links, so it also works from a subfolder. On Vercel, `vercel.json` keeps the tests, notes and config
files private. Saves live in each player's browser (`localStorage`).
