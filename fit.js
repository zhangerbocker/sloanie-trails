// fit.js — scales the title bar and monitor together so the whole game fits the window.
// Both are laid out at a fixed design size in style.css; this sets --s, the zoom, to the
// largest value that fits the window. Because the title bar scales too, browser zoom changes
// nothing's proportions. Phones use a fluid layout instead.

const MIN = 0.4;
const MAX = 1.6;
const GUTTER = 16; // space left at the sides and bottom of the window, in screen pixels

const body = document.body;
const bar = document.querySelector('.bar');
const stage = document.querySelector('.stage'); // the monitor, plus the leaderboard on wide screens
const phone = window.matchMedia('(max-width: 600px)');

function fit() {
  if (phone.matches) { body.style.setProperty('--s', 1); return; }
  const current = parseFloat(getComputedStyle(body).getPropertyValue('--s')) || 1;
  // drawn sizes are already zoomed by `current`, so divide it out to get design sizes
  const box = stage.getBoundingClientRect();
  const designW = box.width / current;
  const designH = (box.height + bar.getBoundingClientRect().height) / current;
  const availW = document.documentElement.clientWidth - 2 * GUTTER;
  const availH = window.innerHeight - GUTTER;
  const s = Math.min(MAX, Math.max(MIN, Math.min(availW / designW, availH / designH)));
  body.style.setProperty('--s', s.toFixed(4));
}

addEventListener('resize', fit);
// the page is always exactly window-sized (body is 100dvh), so this sees every window change
new ResizeObserver(fit).observe(document.documentElement);
phone.addEventListener('change', fit);
document.fonts?.ready.then(fit);
fit();
