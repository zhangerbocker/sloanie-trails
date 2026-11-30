// Free Food Rush: the hunting trip. Catering is raining down in the E62 atrium;
// catch food, dodge recruiting pamphlets. Resolves with the number of meals grabbed.
import { SPRITES, PALETTE } from './art.js';

const W = 160, H = 100, PX = 1;
const ROUND_SECONDS = 25;
const FOODS = [
  { sprite: 'pizza', meals: 5, weight: 5 },
  { sprite: 'bagel', meals: 3, weight: 4 },
  { sprite: 'donuts', meals: 12, weight: 1 },
  { sprite: 'pamphlet', meals: 0, weight: 3, bad: true },
];

function drawSprite(ctx, name, x, y) {
  SPRITES[name].forEach((row, j) => {
    for (let i = 0; i < row.length; i++) {
      if (row[i] === '.') continue;
      ctx.fillStyle = PALETTE[row[i]];
      ctx.fillRect(Math.round(x) + i * PX, Math.round(y) + j * PX, PX, PX);
    }
  });
}
const size = (name) => ({ w: SPRITES[name][0].length, h: SPRITES[name].length });

export function playFoodRush(canvas, { onTick } = {}) {
  const ctx = canvas.getContext('2d');
  canvas.width = W; canvas.height = H;
  ctx.imageSmoothingEnabled = false;

  const player = { x: W / 2 - 3, y: H - 14, vx: 0, stun: 0 };
  const items = [];
  const keys = new Set();
  let target = null; // pointer x, for touch and mouse
  let meals = 0, spawn = 0, last = performance.now(), elapsed = 0, raf = 0, stopped = false;

  const onKey = (e) => {
    const k = e.key.toLowerCase();
    if (['arrowleft', 'arrowright', 'a', 'd'].includes(k)) {
      e.preventDefault();
      if (e.type === 'keydown') keys.add(k); else keys.delete(k);
    }
  };
  const toX = (e) => {
    const r = canvas.getBoundingClientRect();
    return ((e.clientX - r.left) / r.width) * W;
  };
  const onPointer = (e) => {
    if (e.type === 'pointerdown') canvas.setPointerCapture?.(e.pointerId);
    if (e.type === 'pointerup' || e.type === 'pointercancel') { target = null; return; }
    if (e.buttons || e.pointerType !== 'mouse' || e.type === 'pointerdown') target = toX(e);
  };
  window.addEventListener('keydown', onKey);
  window.addEventListener('keyup', onKey);
  ['pointerdown', 'pointermove', 'pointerup', 'pointercancel'].forEach((t) => canvas.addEventListener(t, onPointer));

  function spawnItem() {
    const total = FOODS.reduce((n, f) => n + f.weight, 0);
    let r = Math.random() * total;
    const kind = FOODS.find((f) => (r -= f.weight) < 0) || FOODS[0];
    const { w } = size(kind.sprite);
    items.push({ ...kind, x: Math.random() * (W - w), y: -8, vy: 22 + Math.random() * 26 + elapsed * 1.4 });
  }

  function step(dt) {
    elapsed += dt;
    spawn -= dt;
    if (spawn <= 0) { spawnItem(); spawn = Math.max(0.28, 0.75 - elapsed * 0.015); }

    if (player.stun > 0) player.stun -= dt;
    else {
      let dir = 0;
      if (keys.has('arrowleft') || keys.has('a')) dir -= 1;
      if (keys.has('arrowright') || keys.has('d')) dir += 1;
      if (target != null && !dir) {
        const d = target - (player.x + 3.5);
        dir = Math.abs(d) < 2 ? 0 : Math.sign(d);
      }
      player.x = Math.max(0, Math.min(W - 7, player.x + dir * 90 * dt));
    }

    for (let i = items.length - 1; i >= 0; i--) {
      const it = items[i];
      it.y += it.vy * dt;
      const { w, h } = size(it.sprite);
      const hit = it.x < player.x + 7 && it.x + w > player.x && it.y + h > player.y && it.y < player.y + 10;
      if (hit) {
        if (it.bad) player.stun = 1.1;
        else meals += it.meals;
        items.splice(i, 1);
      } else if (it.y > H) items.splice(i, 1);
    }
  }

  function draw() {
    ctx.fillStyle = PALETTE.K; ctx.fillRect(0, 0, W, H);
    // The atrium: catering tables along the top, tiled floor along the bottom.
    ctx.fillStyle = PALETTE.w; ctx.fillRect(0, 0, W, 4);
    ctx.fillStyle = PALETTE.o; for (let x = 4; x < W; x += 26) ctx.fillRect(x, 4, 18, 2);
    ctx.fillStyle = PALETTE.g; ctx.fillRect(0, H - 4, W, 4);
    ctx.fillStyle = PALETTE.G; ctx.fillRect(0, H - 4, W, 1);
    items.forEach((it) => drawSprite(ctx, it.sprite, it.x, it.y));
    if (player.stun > 0 && Math.floor(player.stun * 10) % 2) return;
    drawSprite(ctx, 'student', player.x, player.y);
  }

  return new Promise((resolve) => {
    function frame(now) {
      if (stopped) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      step(dt);
      draw();
      const left = Math.max(0, ROUND_SECONDS - elapsed);
      onTick?.({ meals, left: Math.ceil(left), stunned: player.stun > 0 });
      if (left <= 0) return finish();
      raf = requestAnimationFrame(frame);
    }
    function finish() {
      stopped = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKey);
      ['pointerdown', 'pointermove', 'pointerup', 'pointercancel'].forEach((t) => canvas.removeEventListener(t, onPointer));
      resolve(meals);
    }
    canvas.stopRush = finish;
    raf = requestAnimationFrame(frame);
  });
}
