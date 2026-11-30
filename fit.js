// fit.js — scales the monitor as one piece so the whole game fits the window.
// The monitor is laid out at a fixed design size in style.css; this sets --s, the zoom,
// to the largest value that fits the space below the title bar. Phones use a fluid layout instead.

const MIN = 0.5;
const MAX = 1.6;

const body = document.body;
const wrap = document.querySelector('.wrap');
const crt = document.querySelector('.crt');
const phone = window.matchMedia('(max-width: 600px)');

function fit() {
  if (phone.matches) { body.style.setProperty('--s', 1); return; }
  const current = parseFloat(getComputedStyle(body).getPropertyValue('--s')) || 1;
  const box = crt.getBoundingClientRect();          // drawn size, already zoomed by `current`
  const designW = box.width / current;
  const designH = box.height / current;
  const cs = getComputedStyle(wrap);
  const availW = wrap.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  const availH = wrap.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
  const s = Math.min(MAX, Math.max(MIN, Math.min(availW / designW, availH / designH)));
  body.style.setProperty('--s', s.toFixed(4));
}

new ResizeObserver(fit).observe(wrap);
phone.addEventListener('change', fit);
document.fonts?.ready.then(fit);
fit();
