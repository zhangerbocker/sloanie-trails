// The rules of Sloanie Trail, with no DOM. Every action takes a state, copies it, and returns
// { state, log, notes, dropped }: `log` lines are worth stopping for, `notes` are passing news.
// Randomness comes from a seeded generator kept inside the state, so a saved game resumes
// exactly and tests are repeatable. Time moves one real week per step, on a fixed calendar.
import {
  TOTAL_UNITS, PROFESSIONS, STARTS, ITEMS, PACES, SLEEPS, LIVING_COST, LOANS, START_DATE, COMMENCEMENT_WEEK,
  TERMS, BREAK_HEALTH, LANDMARKS, TREKS, AILMENTS, DECISIONS, DROPOUT_REASONS, EPITAPHS, WEATHER, TITLES,
  EVENTS, CLASSMATES, RETURN_ODDS, termOf, seasonOf,
} from './data.js';

export const SAVE_VERSION = 2;
const EVENT_CHANCE = 0.15;   // per week, about a dozen events a game
const REST_HEALTH = 4;
const FORAGE_CAP = 100;

// mulberry32: small, fast, and good enough for a game. Advances s.rng in place.
export function rand(s) {
  let t = (s.rng = (s.rng + 0x6D2B79F5) | 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const rint = (s, lo, hi) => lo + Math.floor(rand(s) * (hi - lo + 1));
const pickFrom = (s, arr) => (arr.length ? arr[Math.floor(rand(s) * arr.length)] : undefined);
const clamp = (n, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, Math.round(n)));
const clone = (s) => structuredClone(s);

// Recruiting odds lean on who you know and, a little, on your grades.
export function recruitEdge(s) { return s.network / 150 + (s.grades - 70) / 200; }
const p01 = (n) => Math.max(0, Math.min(1, n));

// The odds of each outcome for each recruiting choice, as { great, ok, none } summing to 1.
// The decision screen shows these, and resolveDecision rolls against them, so they always match.
export function recruitOdds(s, id) {
  const pen = s.outfits > 0 ? 0 : 0.15;
  const edge = recruitEdge(s);
  if (id === 'internship') {
    // Great internships are hard: you need a big network, not just good grades.
    const hustle = (s.network - 30) / 60 + (s.grades - 70) / 200;
    const neg = p01(hustle - pen), coach = p01(hustle + 0.15 - pen * 2);
    return {
      accept: { great: 0, ok: 1, none: 0 },
      negotiate: { great: neg, ok: 0, none: 1 - neg },
      coach: { great: coach, ok: 1 - coach, none: 0 },
    };
  }
  if (s.returnOffer) {
    const base = s.returnOffer;
    const neg = base === 'great' ? 1 : p01(0.1 + edge - pen);
    const coach = base === 'great' ? 1 : p01(0.35 + edge / 2 - pen * 2);
    return {
      accept: { great: base === 'great' ? 1 : 0, ok: base === 'ok' ? 1 : 0, none: 0 },
      negotiate: { great: neg, ok: 0, none: 1 - neg },
      coach: { great: coach, ok: 1 - coach, none: 0 },
    };
  }
  // No return offer: recruiting from scratch in the fall is harder.
  const first = p01(0.45 + edge / 2 - pen), hold = p01(edge - 0.25 - pen), coach = p01(0.1 + edge / 2 - pen * 2);
  return {
    accept: { great: 0, ok: first, none: 1 - first },
    negotiate: { great: hold, ok: 0, none: 1 - hold },
    coach: { great: coach, ok: 1 - coach, none: 0 },
  };
}

export const alive = (s) => s.team.filter((m) => m.alive);
export const byId = (list, id) => list.find((x) => x.id === id);

export function newGame({ profession = 'consultant', names = [], start = 'orientation', seed = Date.now() } = {}) {
  const prof = byId(PROFESSIONS, profession) || byId(PROFESSIONS, 'consultant');
  const st = byId(STARTS, start) || STARTS[0];
  const team = names.slice(0, 5).map((name, i) => ({
    name: String(name).trim().slice(0, 14) || `Sloanie ${i + 1}`,
    player: i === 0, alive: true, health: 100, ailment: null, ailmentWeeks: 0,
  }));
  return {
    v: SAVE_VERSION, rng: seed >>> 0,
    profession: prof.id, multiplier: prof.multiplier, start: st.id,
    team,
    cash: prof.cash + st.cash, food: 0, outfits: 0, chargers: 0, fares: 0, ski: 0,
    grades: 70 + (st.grades || 0), network: 20 + (st.network || 0),
    internship: null, returnOffer: prof.sponsored ? 'ok' : null, sponsored: !!prof.sponsored, offer: null, waits: {},
    units: 0, week: 1, landmark: 0,
    pace: 'normal', sleep: 'meager',
    debt: 0, emergencyDebt: 0, loanTerms: ['fall1'],
    pending: { type: 'loan', id: 'fall1' }, over: null,
  };
}

// ---- Calendar and status helpers (read-only) ----

export function term(s) { return termOf(s.week); }
export function date(s) {
  const [y, m, d] = START_DATE;
  return new Date(Date.UTC(y, m, d + (s.week - 1) * 7));
}
export function dateLabel(s) {
  return date(s).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}
export function weather(s) {
  const options = WEATHER[seasonOf(s)];
  return options[(s.week * 7 + s.landmark) % options.length];
}
export function nextLandmark(s) { return LANDMARKS[s.landmark + 1] || null; }
export function currentLandmark(s) { return LANDMARKS[s.landmark]; }
export function weeksLeft(s) { return COMMENCEMENT_WEEK - s.week; }
export function classWeeksLeft(s) {
  let n = 0;
  for (let w = s.week; w < COMMENCEMENT_WEEK; w++) if (termOf(w).classes) n++;
  return n;
}
// Units you'd finish with if you kept your current load and never rested.
export function projectedUnits(s) { return s.units + classWeeksLeft(s) * byId(PACES, s.pace).units; }
export function unitsShort(s) { return Math.max(0, Math.ceil(TOTAL_UNITS - projectedUnits(s))); }

// The term a loan screen is for, and how many weeks of rent it has to cover.
export function loanTerm(s) { return byId(TERMS, s.pending?.id); }
export function termWeeks(termId) {
  const i = TERMS.findIndex((t) => t.id === termId);
  const nextLoan = TERMS.slice(i + 1).find((t) => t.loan);
  return (nextLoan ? nextLoan.from : COMMENCEMENT_WEEK) - TERMS[i].from;
}

export function healthLabel(h) {
  if (h >= 70) return 'good';
  if (h >= 45) return 'fair';
  if (h >= 20) return 'poor';
  return 'very poor';
}
export function teamHealth(s) {
  const a = alive(s);
  return a.length ? a.reduce((n, m) => n + m.health, 0) / a.length : 0;
}

export function priceOf(s, item) {
  const lm = currentLandmark(s);
  return Math.round(item.price * (lm.priceRise || 1));
}

// ---- Shared mechanics ----

// Health is kept unrounded so small weekly changes add up.
function hurt(m, d) { if (m.alive) m.health = Math.max(0, Math.min(100, m.health + d)); }
function sicken(s, m, name) {
  if (!m.alive || m.ailment) return false;
  m.ailment = name || pickFrom(s, AILMENTS);
  m.ailmentWeeks = rint(s, 3, 7);
  return true;
}
function cure(m) { m.ailment = null; m.ailmentWeeks = 0; }

function eventHelpers(s) {
  return {
    pick: (arr) => pickFrom(s, arr),
    alive: () => alive(s),
    health: hurt,
    all: (st, d) => alive(st).forEach((m) => hurt(m, d)),
    sicken: (m, name) => sicken(s, m, name),
    cure,
    clamp,
  };
}

// Move anyone at zero health off the trail. The player leaving ends the game.
function checkDropouts(s, log, dropped) {
  for (const m of s.team) {
    if (m.alive && m.health <= 0) {
      m.alive = false;
      m.reason = m.ailment ? `${m.ailment}, then ${pickFrom(s, DROPOUT_REASONS)}` : pickFrom(s, DROPOUT_REASONS);
      m.epitaph = pickFrom(s, EPITAPHS);
      log.push(`${m.name} has left the Sloanie Trail: ${m.reason}.`);
      dropped.push({ name: m.name, reason: m.reason, epitaph: m.epitaph, player: m.player });
      if (m.player) s.over = { won: false, reason: 'You left the program before graduating.' };
    }
  }
}

// Running out of cash mid-term triggers emergency loans, which cost double the points.
function checkCash(s, log) {
  while (s.cash < 0 && !s.over) {
    if (s.debt + s.emergencyDebt + LOANS.emergency > LOANS.limit) {
      s.over = { won: false, reason: 'You hit the student loan limit. Your financial aid officer has stopped returning your emails.' };
      log.push('You are out of money and out of loans.');
      return;
    }
    s.cash += LOANS.emergency;
    s.emergencyDebt += LOANS.emergency;
    log.push(`You ran out of money. MIT Student Financial Services sent an emergency loan of $${LOANS.emergency.toLocaleString()}. It costs ${LOANS.emergencyPointsPer1k} points per $1,000 at graduation.`);
  }
}

// One week of life: rent, meals, health, grades, units, ailments. `rest` skips classes.
function passWeek(s, log, notes, dropped, { rest = false, gradeBonus = 0 } = {}) {
  const sleep = byId(SLEEPS, s.sleep);
  const pace = byId(PACES, s.pace);
  const classes = term(s).classes && !rest;
  const team = alive(s);
  s.cash -= LIVING_COST;

  const need = team.length * sleep.food;
  const shortage = s.food < need;
  s.food = shortage ? 0 : s.food - need;
  if (shortage && !s.hungry) log.push('You ran out of food. The team is surviving on vending-machine pretzels.');
  s.hungry = shortage;

  for (const m of team) {
    let d = sleep.health + (classes ? pace.health : BREAK_HEALTH) + (rest ? REST_HEALTH : 0) + (rand(s) - 0.5);
    if (shortage) d -= 5;
    if (m.ailment) {
      d -= 1.5 + rand(s) * 2.5;
      m.ailmentWeeks -= rest ? 2 : 1;
      if (m.ailmentWeeks <= 0) { notes.push(`${m.name} got over ${m.ailment}.`); cure(m); }
    } else if (rand(s) < (0.05 + Math.max(0, 70 - m.health) / 250) / 4) {
      sicken(s, m);
      log.push(`${m.name} has ${m.ailment}.`);
    }
    hurt(m, d);
  }

  if (classes) {
    s.units = Math.min(TOTAL_UNITS + 30, s.units + pace.units);
    s.grades = clamp(s.grades + pace.grades + sleep.grades + gradeBonus - (shortage ? 0.5 : 0));
  } else if (gradeBonus) s.grades = clamp(s.grades + gradeBonus);
  s.network = Math.min(100, s.network + sleep.network); // unrounded, like health
  s.week += 1;
  checkCash(s, log);
  checkDropouts(s, log, dropped);
}

function randomEvent(s, log) {
  if (rand(s) >= EVENT_CHANCE) return;
  const weighted = EVENTS.map((e) => ({ e, w: e.weight(s) })).filter((x) => x.w > 0);
  const total = weighted.reduce((n, x) => n + x.w, 0);
  let r = rand(s) * total;
  const hit = weighted.find((x) => (r -= x.w) < 0) || weighted[weighted.length - 1];
  log.push(hit.e.run(s, eventHelpers(s)));
}

const LANDMARK_EFFECTS = {
  ball(s, log) {
    if (s.outfits > 0) {
      s.network = clamp(s.network + 8);
      alive(s).forEach((m) => hurt(m, 5));
      log.push('Your team looked sharp and danced until close. Network up.');
    } else {
      s.network = clamp(s.network + 2);
      log.push('No business-casual outfits left, so you went in a Sloan hoodie. Bold.');
    }
  },
  summer(s, log) {
    const pay = { great: 20000, ok: 12000 }[s.internship] || 0;
    if (pay) {
      s.cash += pay;
      const odds = Math.round(RETURN_ODDS[s.internship] * 100);
      log.push(`Your internship will pay $${pay.toLocaleString()} after taxes, deposited now. No classes until September. ${s.internship === 'great' ? 'Great' : 'Solid'} internships turn into return offers about ${odds}% of the time.`);
    } else {
      s.network = clamp(s.network + 8);
      log.push("No internship, so you're spending the summer helping a classmate's startup for equity. Network up, cash flat.");
    }
  },
  returnOffer(s, log) {
    const odds = RETURN_ODDS[s.internship];
    const fallback = s.sponsored ? ' Luckily, your sponsoring firm is still holding your solid offer.' : " You'll be recruiting from scratch this fall.";
    if (!odds) {
      log.push(`No internship, so no return offer from a summer firm.${fallback}`);
    } else if (rand(s) < odds) {
      // A sponsored consultant keeps whichever offer is better.
      if (!(s.sponsored && s.internship === 'ok')) s.returnOffer = s.internship;
      log.push(`Your manager made it official: a ${s.internship === 'great' ? 'great' : 'solid'} full-time return offer. It's yours to sign this fall.${s.sponsored && s.internship === 'great' ? ' Your sponsor will understand. Probably.' : ''}`);
    } else {
      log.push(`"We loved having you, but we just don't have headcount." No return offer.${fallback}`);
    }
  },
  glab(s, log) {
    s.network = clamp(s.network + 6);
    const m = pickFrom(s, alive(s));
    hurt(m, -10);
    log.push(`The client loved your final presentation. ${m.name} loved the street food a little too much.`);
  },
  follies(s, log) {
    s.network = clamp(s.network + 4);
    alive(s).forEach((m) => hurt(m, 8));
    log.push('A professor was roasted so hard they gave a standing ovation. Morale up.');
  },
  ski(s, log) {
    if (s.ski > 0) {
      s.network = clamp(s.network + 5);
      alive(s).forEach((m) => hurt(m, 15));
      log.push('Your deposit paid off: three days of powder and hot tubs. Everyone feels restored.');
    } else {
      alive(s).forEach((m) => hurt(m, -4));
      log.push('No deposit, no trip. You watched the Instagram stories from Cambridge.');
    }
  },
};

function arrive(s, log, dropped) {
  const lm = currentLandmark(s);
  log.push(`You have reached ${lm.name}.`);
  if (lm.effect) LANDMARK_EFFECTS[lm.effect](s, log);
  checkDropouts(s, log, dropped);
  if (s.over) return;
  if (lm.kind === 'shop') s.pending = { type: 'shop', id: lm.id };
  else if (lm.kind === 'decision') s.pending = { type: 'decision', id: lm.decision };
  else if (lm.kind === 'trek') s.pending = { type: 'trek', id: lm.id };
  else if (lm.kind === 'end') {
    const short = Math.ceil(TOTAL_UNITS - s.units);
    s.over = short > 0
      ? { won: false, walked: true, reason: `You walked at Commencement, but you're ${short} units short of a degree. Summer school awaits.` }
      : { won: true, reason: 'You graduated!' };
  }
}

// A new term with a loan opens the loan screen.
function checkTerm(s) {
  const t = term(s);
  if (t.loan && !s.loanTerms.includes(t.id) && !s.pending && !s.over) {
    s.loanTerms.push(t.id);
    s.pending = { type: 'loan', id: t.id };
  }
}

function done(s, log, dropped, extra = {}) { return { state: s, log, notes: [], dropped, ...extra }; }

// A full week on the trail: live it, maybe hit an event, then see where you've arrived.
function stepWeek(s, opts = {}) {
  const log = [], notes = [], dropped = [];
  passWeek(s, log, notes, dropped, opts);
  if (!s.over) {
    randomEvent(s, log);
    checkCash(s, log);
    checkDropouts(s, log, dropped);
  }
  let arrived = null;
  const next = nextLandmark(s);
  if (!s.over && next && s.week >= next.week) {
    s.landmark += 1;
    arrived = next;
    arrive(s, log, dropped);
  }
  checkTerm(s);
  return { state: s, log, notes, dropped, arrived };
}

// ---- Actions ----

export function takeLoan(state, amount) {
  if (state.pending?.type !== 'loan') return done(state, [], [], { ok: false });
  const s = clone(state);
  const amt = Math.max(0, Math.min(LOANS.max, Math.round(amount / LOANS.step) * LOANS.step));
  s.cash += amt;
  s.debt += amt;
  s.pending = null;
  return done(s, amt ? [`You borrowed $${amt.toLocaleString()}.`] : ['You borrowed nothing this term.'], [], { ok: true });
}

export function buy(state, cart) {
  const s = clone(state);
  const log = [];
  let total = 0;
  for (const [id, qty] of Object.entries(cart)) {
    const item = byId(ITEMS, id);
    if (!item || !(qty > 0)) continue;
    total += priceOf(s, item) * qty;
  }
  if (total > s.cash) return done(state, ['You cannot afford that.'], [], { ok: false });
  for (const [id, qty] of Object.entries(cart)) {
    const item = byId(ITEMS, id);
    if (!item || !(qty > 0)) continue;
    const n = Math.floor(qty);
    s[id] = item.max ? Math.min(item.max, s[id] + n * item.unit) : s[id] + n * item.unit;
  }
  s.cash -= total;
  if (total) log.push(`You spent $${total.toLocaleString()}.`);
  return done(s, log, [], { ok: true, total });
}

export function leaveShop(state) {
  const s = clone(state);
  if (s.pending?.type === 'shop') s.pending = null;
  checkTerm(s);
  return done(s, [], []);
}

export function setPace(state, pace) { const s = clone(state); if (byId(PACES, pace)) s.pace = pace; return s; }
export function setSleep(state, sleep) { const s = clone(state); if (byId(SLEEPS, sleep)) s.sleep = sleep; return s; }

export function travel(state) {
  if (state.over || state.pending) return done(state, [], []);
  return stepWeek(clone(state));
}

export function rest(state) {
  if (state.over || state.pending) return done(state, [], []);
  const r = stepWeek(clone(state), { rest: true });
  const skipped = termOf(state.week).classes ? ' You skipped class, so no units this week.' : '';
  r.log.unshift(`Your team took a mental health week. Netflix was watched. Feelings were felt.${skipped}`);
  return r;
}

export function chooseTrek(state, trekId) {
  const t = byId(TREKS, trekId);
  if (!t || state.pending?.type !== 'trek') return done(state, [], [], { ok: false });
  if (t.cost > state.cash) return done(state, ['You cannot afford that trek.'], [], { ok: false });
  const s = clone(state);
  s.cash -= t.cost;
  alive(s).forEach((m) => hurt(m, t.health));
  s.network = clamp(s.network + t.network);
  if (t.grades) s.grades = clamp(s.grades + t.grades);
  if (t.units) s.units += t.units;
  s.pending = null;
  return done(s, [t.text], [], { ok: true });
}

// Decision points: the trail's river crossings.
export function resolveDecision(state, choice) {
  if (state.pending?.type !== 'decision') return done(state, [], [], { ok: false });
  const id = state.pending.id;
  const option = DECISIONS[id].options.find((o) => o.id === choice);
  if (!option) return done(state, [], [], { ok: false });
  if ((option.cost || 0) > state.cash) return done(state, ['You cannot afford that.'], [], { ok: false });
  const s = clone(state);
  const log = [], notes = [], dropped = [];
  s.cash -= option.cost || 0;

  if (choice === 'wait') {
    s.waits[id] = (s.waits[id] || 0) + 1;
    if (id !== 'midterms' && s.waits[id] > 2) {
      s[id === 'internship' ? 'internship' : 'offer'] = 'none';
      s.pending = null;
      log.push('You waited too long. The offer exploded, and so did your inbox.');
      return done(s, log, dropped, { ok: true });
    }
    log.push(id === 'midterms' ? 'Your team studied for another week.' : 'You waited a week and did more coffee chats.');
    passWeek(s, log, notes, dropped, { gradeBonus: id === 'midterms' ? 2 : 0 });
    if (id !== 'midterms') s.network = clamp(s.network + 3);
    return { state: s, log, notes, dropped, ok: true };
  }

  if (id === 'midterms') {
    if (choice === 'wing') {
      if (rand(s) < 0.25 + s.grades / 150) {
        s.grades = clamp(s.grades + 4);
        log.push('You winged it, and it worked. Your team will never let you forget this.');
      } else {
        s.grades = clamp(s.grades - 12);
        const m = pickFrom(s, alive(s));
        hurt(m, -15);
        log.push(`You winged it. It did not work. ${m.name} took it especially hard.`);
      }
    } else if (choice === 'allnighter') {
      s.food = Math.max(0, s.food - alive(s).length * 2);
      alive(s).forEach((m) => hurt(m, -10));
      s.grades = clamp(s.grades + 8);
      log.push('Three all-nighters in E62. The grades were great. The faces were grey.');
    } else if (choice === 'tutor') {
      s.grades = clamp(s.grades + 6);
      log.push('A second-year tutor walked you through every past exam. Worth every penny.');
    }
  } else {
    const key = id === 'internship' ? 'internship' : 'offer';
    if (s.outfits === 0) log.push('You have no business-casual outfits left, so you showed up in a fleece vest. It went... fine?');
    const odds = recruitOdds(s, id)[choice];
    const r = rand(s);
    s[key] = r < odds.great ? 'great' : r < odds.great + odds.ok ? 'ok' : 'none';
    const what = key === 'internship' ? 'internship' : 'full-time offer';
    const LINES = {
      great: { accept: 'You signed your great return offer. Your parents can finally relax.',
        negotiate: `All that networking paid off: you landed a great ${what}.`,
        coach: `The coach rewrote your story and you landed a great ${what}.` },
      ok: { accept: key === 'internship' ? 'You accepted the solid offer. Your summer is sorted.' : `You signed a solid ${what}.`,
        coach: `The coach helped a little. You took a solid ${what}.` },
      none: { accept: 'Nothing came through in time.',
        negotiate: key === 'internship' ? 'No great offers came through, and the solid one has exploded. No internship this summer.' : 'No great offers came through. You\'ll be job-hunting after graduation.' },
    };
    log.push(LINES[s[key]][choice]);
  }
  s.pending = null;
  checkDropouts(s, log, dropped);
  checkTerm(s);
  return done(s, log, dropped, { ok: true });
}

// Coffee chats: a week of networking that costs a fare and sometimes comes with a trade offer.
export function network(state) {
  if (state.fares < 1) return done(state, ['You need a Charlie Card fare to get to a coffee chat.'], [], { ok: false });
  if (state.over || state.pending) return done(state, [], [], { ok: false });
  const s = clone(state);
  s.fares -= 1;
  s.network = clamp(s.network + 2);
  const from = pickFrom(s, CLASSMATES);
  const tradable = ['food', 'outfits', 'chargers', 'fares'];
  const qty = { food: 20, outfits: 1, chargers: 2, fares: 5 };
  const give = pickFrom(s, tradable);
  const get = pickFrom(s, tradable.filter((x) => x !== give));
  const r = stepWeek(s);
  r.log.unshift(`You had coffee with ${from}.`);
  return { ...r, ok: true, offer: { from, give: { id: give, qty: qty[give] }, get: { id: get, qty: qty[get] } } };
}

export function acceptTrade(state, offer) {
  if (state[offer.give.id] < offer.give.qty) return done(state, ["You don't have enough to trade."], [], { ok: false });
  const s = clone(state);
  s[offer.give.id] -= offer.give.qty;
  s[offer.get.id] += offer.get.qty;
  return done(s, ['Deal.'], [], { ok: true });
}

// Free Food Rush: costs a fare, takes up a week, brings back what you can carry.
export function forage(state, gathered) {
  if (state.fares < 1) return done(state, ['You need a Charlie Card fare to get to the event.'], [], { ok: false });
  if (state.over || state.pending) return done(state, [], [], { ok: false });
  const s = clone(state);
  s.fares -= 1;
  const got = clamp(gathered, 0, 10000);
  const kept = Math.min(got, FORAGE_CAP);
  s.food += kept;
  const r = stepWeek(s);
  r.log.unshift(got > FORAGE_CAP
    ? `You grabbed ${got} meals worth of food, but you can only carry ${FORAGE_CAP} back to E62.`
    : `You brought back ${kept} meals worth of free food.`);
  return { ...r, ok: true, kept };
}

// ---- Scoring ----

export function scoreBreakdown(s) {
  const healthPts = { good: 500, fair: 400, poor: 300, 'very poor': 200 };
  const rows = [
    ['Teammates who graduated', alive(s).reduce((n, m) => n + healthPts[healthLabel(m.health)], 0)],
    ['Cash', Math.max(0, Math.floor(s.cash / 15))],
    ['Supplies', s.food + s.outfits * 20 + s.chargers * 10 + s.fares * 2],
    ['Grades', s.grades * 20],
    ['Network', Math.round(s.network) * 20],
    ['Internship', { great: 1000, ok: 500 }[s.internship] || 0],
    ['Full-time offer', { great: 3000, ok: 1500 }[s.offer] || 0],
  ];
  const subtotal = rows.reduce((n, [, v]) => n + v, 0);
  const loanCost = (s.debt / 1000) * LOANS.pointsPer1k + (s.emergencyDebt / 1000) * LOANS.emergencyPointsPer1k;
  return {
    rows, subtotal, multiplier: s.multiplier, loanCost,
    total: Math.max(0, Math.round(subtotal * s.multiplier - loanCost)),
  };
}
export function score(s) { return scoreBreakdown(s).total; }
export function titleFor(points) { return [...TITLES].reverse().find((t) => points >= t.min).label; }
