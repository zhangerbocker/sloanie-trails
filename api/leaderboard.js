// api/leaderboard.js — the shared leaderboard (Vercel-style handler).
//   GET  /api/leaderboard  → { scores: [{ name, points, title, survivors, background, at }], storage }
//   POST /api/leaderboard  { name, points, title, survivors, background } → { ok, rank, scores }
//   POST /api/leaderboard  { event: 'start' } → { ok, starts }   (counts a new journey)
//   GET also returns { starts }, how many journeys have been started.
//
// Scores live in Upstash Redis (connect it in Vercel: Storage → Upstash for Redis). Vercel then sets
// KV_REST_API_URL and KV_REST_API_TOKEN (or UPSTASH_REDIS_REST_URL / _TOKEN). Without them, a local
// dev server keeps scores in memory, and a deployed site answers 503 ("not set up yet").
//
// There are no accounts, so names aren't unique and a determined player could post a fake score.
// The checks below stop the easy cases: impossible points, a rating that doesn't match the points,
// odd names, and one visitor posting over and over.

import { TITLES, PROFESSIONS } from '../data.js';

const KEY = 'sloanie-trail:scores';
const STARTS_KEY = 'sloanie-trail:starts';
const SHOW = 10;          // rows returned
const KEEP = 100;         // rows kept in the database
const MAX_POINTS = 50000; // the best possible game is well under this (see scoreBreakdown in engine.js)
const NAME_MAX = 16;

const LIMITS = {
  score: { visitor: 6, overall: 300 },   // per 10 minutes / per hour
  start: { visitor: 20, overall: 3000 },
};
const VISITOR_MS = 10 * 60 * 1000;
const OVERALL_MS = 60 * 60 * 1000;

// ---------- storage ----------

const REDIS_URL = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const REDIS_TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const storage = REDIS_URL && REDIS_TOKEN ? 'redis' : process.env.VERCEL ? 'none' : 'memory';

async function redis(commands) {
  const r = await fetch(`${REDIS_URL.replace(/\/$/, '')}/pipeline`, {
    method: 'POST',
    headers: { authorization: `Bearer ${REDIS_TOKEN}`, 'content-type': 'application/json' },
    body: JSON.stringify(commands),
  });
  if (!r.ok) throw new Error(`redis ${r.status}`);
  const out = await r.json();
  const failed = out.find((x) => x.error);
  if (failed) throw new Error(failed.error);
  return out.map((x) => x.result);
}

const memory = []; // [{ points, member }], local dev only
let memoryStarts = 0;

async function starts() {
  if (storage === 'memory') return memoryStarts;
  const [n] = await redis([['GET', STARTS_KEY]]);
  return Number(n) || 0;
}

async function countStart() {
  if (storage === 'memory') return ++memoryStarts;
  const [n] = await redis([['INCR', STARTS_KEY]]);
  return Number(n);
}

async function top() {
  if (storage === 'memory') {
    return memory.slice(0, SHOW).map(({ member, points }) => ({ ...JSON.parse(member), points }));
  }
  const [flat] = await redis([['ZREVRANGE', KEY, 0, SHOW - 1, 'WITHSCORES']]);
  const rows = [];
  for (let i = 0; i < flat.length; i += 2) rows.push({ ...JSON.parse(flat[i]), points: Number(flat[i + 1]) });
  return rows;
}

async function add(points, member) {
  if (storage === 'memory') {
    memory.push({ points, member });
    memory.sort((a, b) => b.points - a.points);
    memory.length = Math.min(memory.length, KEEP);
    const i = memory.findIndex((x) => x.member === member);
    return i < 0 ? null : i + 1;
  }
  const [, , rank] = await redis([
    ['ZADD', KEY, points, member],
    ['ZREMRANGEBYRANK', KEY, 0, -(KEEP + 1)],
    ['ZREVRANK', KEY, member],
  ]);
  return rank == null ? null : Number(rank) + 1;
}

// ---------- checks ----------

const titleFor = (points) => [...TITLES].reverse().find((t) => points >= t.min).label;

// Letters (any language), digits, spaces and . ' - only, trimmed to NAME_MAX.
function cleanName(raw) {
  const name = String(raw ?? '')
    .normalize('NFKC')
    .replace(/[^\p{L}\p{N} .'-]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, NAME_MAX)
    .trim();
  return !name || name.toLowerCase() === 'you' ? 'Anonymous' : name;
}

function check(body) {
  const b = body && typeof body === 'object' ? body : {};
  const points = Number(b.points);
  if (!Number.isInteger(points) || points < 0 || points > MAX_POINTS) return { error: 'that score is not possible' };
  if (b.title !== titleFor(points)) return { error: 'the rating does not match the score' };
  const survivors = Number(b.survivors);
  if (!Number.isInteger(survivors) || survivors < 1 || survivors > 5) return { error: 'bad team size' };
  const background = PROFESSIONS.some((p) => p.id === b.background) ? b.background : null;
  if (!background) return { error: 'unknown background' };
  return { entry: { name: cleanName(b.name), title: b.title, survivors, background }, points };
}

// ---------- rate limits (in memory, per server instance) ----------

const hits = { score: new Map(), start: new Map() };
const overall = { score: [], start: [] };
function allowed(kind, ip) {
  const now = Date.now();
  const limit = LIMITS[kind];
  overall[kind] = overall[kind].filter((t) => now - t < OVERALL_MS);
  const mine = (hits[kind].get(ip) || []).filter((t) => now - t < VISITOR_MS);
  if (mine.length >= limit.visitor || overall[kind].length >= limit.overall) return false;
  mine.push(now); overall[kind].push(now); hits[kind].set(ip, mine);
  if (hits[kind].size > 5000) hits[kind].clear();
  return true;
}

// ---------- handler ----------

function send(res, status, body) {
  res.statusCode = status;
  res.setHeader('content-type', 'application/json; charset=utf-8');
  res.setHeader('cache-control', 'no-store');
  res.end(JSON.stringify(body));
}

export default async function handler(req, res) {
  if (storage === 'none') return send(res, 503, { error: 'the leaderboard is not set up yet', storage });
  try {
    if (req.method === 'GET') return send(res, 200, { scores: await top(), starts: await starts(), storage });
    if (req.method !== 'POST') {
      res.setHeader('allow', 'GET, POST');
      return send(res, 405, { error: 'use GET or POST' });
    }
    let body = req.body;
    if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = null; } }
    const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '').split(',')[0].trim();
    if (body?.event === 'start') {
      // over the limit, quietly don't count it rather than bother the player
      if (!allowed('start', ip)) return send(res, 200, { ok: true, counted: false, starts: await starts() });
      return send(res, 200, { ok: true, counted: true, starts: await countStart() });
    }
    const { error, entry, points } = check(body);
    if (error) return send(res, 400, { error });
    if (!allowed('score', ip)) return send(res, 429, { error: 'too many scores from here; try again later' });
    const member = JSON.stringify({ ...entry, at: new Date().toISOString().slice(0, 10), id: crypto.randomUUID().slice(0, 8) });
    const rank = await add(points, member);
    return send(res, 200, { ok: true, rank, scores: await top(), starts: await starts(), storage });
  } catch {
    return send(res, 502, { error: 'the leaderboard could not be reached' });
  }
}
