// board.js — the shared leaderboard: loads and posts scores, and draws the panel beside the monitor.
// game.js posts a score at Commencement; this file redraws the panel when that happens.

const API = 'api/leaderboard';
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

let latest = { scores: [], starts: null, ok: false, loaded: false };
let mine = null; // the row this browser just posted, highlighted in the panel

export async function loadScores() {
  try {
    const r = await fetch(API, { cache: 'no-store' });
    const data = await r.json();
    latest = { scores: data.scores || [], starts: data.starts ?? latest.starts, ok: r.ok, loaded: true };
  } catch {
    latest = { ...latest, ok: false, loaded: true };
  }
  drawPanel();
  return latest;
}

// Returns { ok, rank } (rank is null if the score didn't make the kept list) or { ok: false, error }.
export async function postScore(entry) {
  try {
    const r = await fetch(API, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(entry),
    });
    const data = await r.json();
    if (!r.ok) return { ok: false, error: data.error || 'the leaderboard could not be reached' };
    latest = { scores: data.scores || [], starts: data.starts ?? latest.starts, ok: true, loaded: true };
    mine = { points: entry.points, rank: data.rank };
    drawPanel();
    return { ok: true, rank: data.rank };
  } catch {
    return { ok: false, error: 'the leaderboard could not be reached' };
  }
}

// Counts a new journey. Fire and forget: the game never waits on it.
export async function countStart() {
  try {
    const r = await fetch(API, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ event: 'start' }),
    });
    const data = await r.json();
    if (r.ok && Number.isFinite(data.starts)) { latest = { ...latest, starts: data.starts }; drawCount(); }
  } catch {}
}

export function latestScores() { return latest; }

// "1,234 players have started their journey", or '' until the count has loaded.
export function startsLine() {
  const n = latest.starts;
  if (!latest.ok || !Number.isFinite(n) || n < 1) return '';
  return `${n.toLocaleString()} ${n === 1 ? 'player has' : 'players have'} started their journey`;
}

// Anything with class "starts-line" shows the count, in the panel and on the title screen.
function drawCount() {
  const line = startsLine();
  for (const el of document.querySelectorAll('.starts-line')) { el.textContent = line; el.hidden = !line; }
}

// Rows as a table, shared by the panel and the in-game Hall of Fame.
export function scoreRows(scores, { highlight = mine } = {}) {
  return scores.map((r, i) => {
    const me = highlight && highlight.rank === i + 1 && highlight.points === r.points;
    return `<tr${me ? ' class="me"' : ''}><td class="rk">${i + 1}</td><td class="nm">${esc(r.name)}</td><td class="pt">${Number(r.points).toLocaleString()}</td></tr>`;
  }).join('');
}

function drawPanel() {
  drawCount();
  const panel = document.getElementById('board-rows');
  if (!panel) return;
  const { scores, ok, loaded } = latest;
  const status = document.getElementById('board-status');
  if (!loaded) { status.textContent = 'Loading…'; panel.innerHTML = ''; return; }
  if (!ok) { status.textContent = 'The leaderboard is offline right now.'; panel.innerHTML = ''; return; }
  status.textContent = scores.length ? '' : 'No one has graduated yet. Be the first.';
  panel.innerHTML = scoreRows(scores);
}

if (document.getElementById('board-rows')) {
  loadScores();
  // keep it fresh while the page is open, without hammering the server
  setInterval(() => { if (!document.hidden) loadScores(); }, 60_000);
}
