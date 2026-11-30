# Sloanie Trail: design notes

An Oregon Trail–style game about two years at MIT Sloan.
These notes record the design decisions and balance targets, so future changes start from the reasons, not just the numbers.

## Files

- `data.js`: all content and tuning numbers (backgrounds, prices, calendar, landmarks, events, odds).
- `engine.js`: pure game rules, no DOM. Seeded RNG lives in the state, so saves resume exactly.
- `game.js`: screens and input. The only file that touches the DOM.
- `art.js`, `minigame.js`: pixel art (Apple II palette) and the Free Food Rush mini-game.
- `test/sloanie-trail.test.mjs`: run with `node --test test/sloanie-trail.test.mjs`.

## Decisions so far

- **Look:** a retro Apple II "monitor" on an ink-and-paper page. "Sloanie" is the red word in the title.
- **Time:** real weeks, Aug 24 2026 (Orientation) to week 88 (Commencement, May 2028). Weeks auto-advance ~0.4s each, pausing for events and landmarks; ENTER opens the menu. Aim: 12–15 minutes a game.
- **Units:** 144 needed by Commencement. Course load sets units per class week (light 2, normal 2.6, overload 3.5). Resting during term earns none. Short at Commencement = you walk but don't graduate (a loss).
- **Money:** living costs $550/week. Student loans are offered at the start of each of the 4 terms ($0–15k). Each $1,000 costs 40 points at graduation; emergency loans (automatic, $5k) cost 80. Loan costs are subtracted after the background multiplier, and are shown on the loan screen and score sheet.
- **Backgrounds** (the easier the start, the fewer points; trade-offs are spelled out on the setup screens):
  - Ex-investment banker: $26k savings, ×1.5.
  - Ex-management consultant (sponsored): $20k, ×1, starts with a guaranteed solid return offer from the sponsor.
  - Ex-nonprofit / teacher: $10k, ×3.
- **Start:** Orientation (free) or Pre-F(x) ($1,200, +12 network).
- **Sleep is a recruiting trade-off:** 8h is healthiest but costs grades (−0.4/week) and builds no network; 6h builds +0.3 network/week; 4h +0.4 but wrecks health.
- **Recruiting:**
  - Internship (week 26): accepting is always solid. Great internships need a big network (negotiate odds ≈ (network − 30) / 60).
  - End of Summer (week 49): great internship → great return offer 90%; solid → solid 50%.
  - Full-time deadline (week 58): a return offer makes it safe. Without one, even "take the first offer" can fail.
  - Every recruiting choice shows its odds on screen. The odds come from `recruitOdds()` in engine.js, which is also what the game rolls against.
- **Store** is called The COOP. The midterms are DMD, Financial Accounting, and Economic Analysis for Business Decisions.

## Balance targets (from simulation, 200–300 runs each)

- A careful player graduates ~99%. A careless 6h player who never adjusts ~48%. Overload on 4h sleep ~0%.
- Average scores by background (average play): banker ~12.9k, consultant ~8.2k, nonprofit ~25.5k.
- Great full-time offer: safe player 0%, average ~60%, hustler (Pre-F(x), Tech Trek, coffee chats, 6h) ~95%.

## Open questions

- Ratings (Greenhorn → Trail Guide) use the score after the multiplier, so consultants rarely rate highly. Consider rating on the pre-multiplier subtotal.
- Play a full game by hand to confirm the 12–15 minute length.
