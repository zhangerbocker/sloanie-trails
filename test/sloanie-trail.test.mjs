// Engine tests for Sloanie Trail. Run with: node --test test/sloanie-trail.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../engine.js';
import { TOTAL_UNITS, LANDMARKS, LOANS, LIVING_COST, COMMENCEMENT_WEEK } from '../data.js';

const NAMES = ['Alex', 'Priya', 'Mateo', 'Jun', 'Olu'];

function stocked(seed = 1, profession = 'consultant', loan = 0) {
  let s = E.newGame({ profession, names: NAMES, seed });
  s = E.takeLoan(s, loan).state;
  return E.buy(s, { food: 40, outfits: 2, chargers: 2, fares: 2, ski: 1 }).state;
}

// A sensible player: borrows enough for rent, sleeps more when the team is worn down,
// picks up the pace when behind on units, and takes the safe option at decisions.
function autoplay(s, maxSteps = 500) {
  for (let i = 0; i < maxSteps && !s.over; i++) {
    const p = s.pending;
    if (p?.type === 'loan') {
      const need = E.termWeeks(p.id) * LIVING_COST + 1500 - s.cash;
      s = E.takeLoan(s, Math.max(0, Math.min(LOANS.max, need))).state;
    } else if (p?.type === 'shop') {
      if (s.food < 300) s = E.buy(s, { food: Math.min(30, Math.floor(s.cash / 70)) }).state;
      s = E.leaveShop(s).state;
    } else if (p?.type === 'decision') {
      let r = E.resolveDecision(s, p.id === 'midterms' ? 'tutor' : 'coach');
      if (!r.ok) r = E.resolveDecision(s, 'accept');
      if (!r.ok) r = E.resolveDecision(s, 'wing');
      s = r.state;
    } else if (p?.type === 'trek') {
      s = E.chooseTrek(s, 'home').state;
    } else if (E.teamHealth(s) < 60 && s.sleep !== 'full') {
      s = E.setSleep(s, 'full');
    } else if (E.teamHealth(s) < 40) {
      s = E.rest(s).state;
    } else if (E.unitsShort(s) > 0 && s.pace !== 'overload') {
      s = E.setPace(s, 'overload');
    } else {
      s = E.travel(s).state;
    }
  }
  return s;
}

test('new game starts at Orientation with a loan decision', () => {
  const s = E.newGame({ names: NAMES, seed: 7 });
  assert.equal(s.team.length, 5);
  assert.ok(s.team[0].player);
  assert.equal(s.week, 1);
  assert.equal(E.currentLandmark(s).id, 'orientation');
  assert.equal(s.cash, 20000);
  assert.equal(s.multiplier, 1);
  assert.equal(s.returnOffer, 'ok', 'sponsored consultants start with a solid return offer');
  assert.deepEqual(s.pending, { type: 'loan', id: 'fall1' });
  assert.equal(E.dateLabel(s), 'Aug 24, 2026');
});

test('Pre-F(x) costs $1,200 and grows your network', () => {
  const a = E.newGame({ names: NAMES, seed: 1 });
  const b = E.newGame({ names: NAMES, seed: 1, start: 'prefx' });
  assert.equal(a.cash - b.cash, 1200);
  assert.equal(b.network - a.network, 12);
});

test('loans add cash and debt, in $1,000 steps up to the cap', () => {
  const s = E.newGame({ names: NAMES, seed: 1 });
  const r = E.takeLoan(s, 8400).state;
  assert.equal(r.debt, 8000);
  assert.equal(r.cash, s.cash + 8000);
  assert.equal(r.pending, null);
  assert.equal(E.takeLoan(s, 99999).state.debt, LOANS.max);
});

test('buying deducts cash and refuses what you cannot afford', () => {
  const s = E.takeLoan(E.newGame({ names: NAMES, seed: 1 }), 0).state;
  const r = E.buy(s, { food: 2, outfits: 1 });
  assert.equal(r.state.food, 20);
  assert.equal(r.state.cash, 20000 - 120 - 150);
  assert.equal(E.buy(s, { outfits: 1000 }).ok, false);
  assert.equal(E.buy(s, { ski: 5 }).state.ski, 1, 'ski deposit caps at one');
});

test('a week costs rent, earns units by course load, and stops at landmarks', () => {
  let s = stocked();
  const r = E.travel(s);
  assert.equal(r.state.week, 2);
  assert.equal(r.state.units, 2.6);
  s = E.setPace(s, 'overload');
  assert.equal(E.travel(s).state.units, 3.5);
  for (let i = 0; i < 10 && !s.pending; i++) s = E.travel(s).state;
  assert.equal(s.week, LANDMARKS[1].week);
  assert.equal(s.pending.type, 'shop');
  assert.deepEqual(E.travel(s).state, s, 'cannot travel with a pending stop');
});

test('resting during classes earns no units', () => {
  const s = stocked();
  assert.equal(E.rest(s).state.units, 0);
});

test('a new term asks about the next loan', () => {
  let s = stocked();
  s.week = 22;
  s.landmark = LANDMARKS.findIndex((l) => l.id === 'trek');
  s = E.travel(s).state;
  assert.equal(s.week, 23);
  assert.deepEqual(s.pending, { type: 'loan', id: 'spring1' });
});

test('less sleep eats more food and costs more health', () => {
  const base = stocked(3);
  const rested = E.travel(E.setSleep(base, 'full')).state;
  const tired = E.travel(E.setSleep(base, 'bare')).state;
  assert.ok(tired.food < rested.food);
  assert.ok(E.teamHealth(tired) < E.teamHealth(rested));
});

test('same seed, same game', () => {
  assert.deepEqual(autoplay(stocked(42)), autoplay(stocked(42)));
});

test('a careful player usually graduates on time', () => {
  let wins = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const end = autoplay(stocked(seed));
    if (end.over?.won) {
      wins++;
      assert.equal(end.week, COMMENCEMENT_WEEK);
      assert.ok(end.units >= TOTAL_UNITS);
      assert.ok(E.score(end) > 0);
    }
  }
  assert.ok(wins >= 34, `expected most careful runs to graduate, got ${wins}/40`);
});

test('a light load all the way walks at Commencement without a degree', () => {
  let s = E.setSleep(E.setPace(stocked(9), 'audit'), 'full');
  for (let i = 0; i < 500 && !s.over; i++) {
    const p = s.pending;
    if (p?.type === 'loan') s = E.takeLoan(s, LOANS.max).state;
    else if (p?.type === 'shop') s = E.leaveShop(E.buy(s, { food: 30 }).state).state;
    else if (p?.type === 'decision') s = E.resolveDecision(s, p.id === 'midterms' ? 'wing' : 'accept').state;
    else if (p?.type === 'trek') s = E.chooseTrek(s, 'colombia').state;
    else s = E.travel(s).state;
  }
  assert.equal(s.over.won, false);
  assert.equal(s.over.walked, true);
  assert.match(s.over.reason, /units short/);
});

test('zero health drops a teammate, and the player dropping ends the game', () => {
  let s = stocked();
  s.team[1].health = 0.5;
  s.team[1].ailment = 'burnout'; s.team[1].ailmentWeeks = 3;
  s = E.setSleep(s, 'bare');
  s = E.travel(s).state;
  assert.equal(s.team[1].alive, false);
  assert.match(s.team[1].reason, /burnout/);
  assert.equal(s.over, null);

  s.team[0].health = 0.5;
  s.team[0].ailment = 'burnout'; s.team[0].ailmentWeeks = 3;
  s = E.travel(s).state;
  assert.equal(s.over?.won, false);
});

test('running out of cash takes an emergency loan that costs double', () => {
  let s = stocked();
  s.cash = 10;
  s = E.travel(s).state;
  assert.equal(s.emergencyDebt, LOANS.emergency);
  assert.ok(s.cash > 0);
  assert.equal(E.scoreBreakdown(s).loanCost, (LOANS.emergency / 1000) * LOANS.emergencyPointsPer1k);
});

test('hitting the loan limit ends the game', () => {
  let s = stocked();
  s.debt = LOANS.limit;
  s.cash = 10;
  s = E.travel(s).state;
  assert.equal(s.over?.won, false);
});

test('decision waits run out and the offer explodes', () => {
  let s = stocked();
  s.pending = { type: 'decision', id: 'internship' };
  s = E.resolveDecision(s, 'wait').state;
  s = E.resolveDecision(s, 'wait').state;
  assert.equal(s.pending?.id, 'internship');
  s = E.resolveDecision(s, 'wait').state;
  assert.equal(s.internship, 'none');
  assert.equal(s.pending, null);
});

test('foraging caps at what you can carry, costs a fare, and takes a week', () => {
  const s = stocked();
  const r = E.forage(s, 250);
  assert.equal(r.kept, 100);
  assert.equal(r.state.fares, s.fares - 1);
  assert.equal(r.state.week, s.week + 1);
  assert.equal(E.forage({ ...s, fares: 0 }, 50).ok, false);
});

test('score applies the background bonus, then subtracts loans', () => {
  const a = stocked(5, 'nonprofit', 10000);
  const b = E.scoreBreakdown(a);
  assert.equal(b.multiplier, 3);
  assert.equal(b.loanCost, 10 * LOANS.pointsPer1k);
  assert.equal(b.total, b.subtotal * 3 - b.loanCost);
  const fewer = structuredClone(a);
  fewer.team[4].alive = false;
  assert.ok(E.score(fewer) < E.score(a));
});

test('great internships need a big network; accepting is always solid', () => {
  const s = stocked();
  s.pending = { type: 'decision', id: 'internship' };
  assert.deepEqual(E.recruitOdds(s, 'internship').accept, { great: 0, ok: 1, none: 0 });
  const low = E.recruitOdds({ ...s, network: 30 }, 'internship').negotiate.great;
  const high = E.recruitOdds({ ...s, network: 85 }, 'internship').negotiate.great;
  assert.ok(low < 0.05 && high > 0.85, `low ${low}, high ${high}`);
});

test('internships turn into return offers about 90% (great) and 50% (solid) of the time', () => {
  const rate = (level) => {
    let n = 0;
    for (let seed = 1; seed <= 400; seed++) {
      let s = stocked(seed, 'banker');
      s.internship = level;
      s.week = 48;
      s.landmark = LANDMARKS.findIndex((l) => l.id === 'summer');
      s.pending = null;
      s = E.travel(s).state;
      assert.equal(E.currentLandmark(s).id, 'returnday');
      if (s.returnOffer === level) n++;
    }
    return n / 400;
  };
  assert.ok(Math.abs(rate('great') - 0.9) < 0.05);
  assert.ok(Math.abs(rate('ok') - 0.5) < 0.07);
});

test('a return offer makes the full-time deadline safer', () => {
  const s = stocked();
  const withReturn = E.recruitOdds({ ...s, returnOffer: 'great' }, 'fulltime');
  const without = E.recruitOdds({ ...s, returnOffer: null }, 'fulltime');
  assert.equal(withReturn.accept.great, 1);
  assert.ok(without.accept.none > 0, 'no return offer means even the first offer is not guaranteed');
  assert.ok(without.coach.great < E.recruitOdds({ ...s, returnOffer: 'ok' }, 'fulltime').coach.great);
});

test('only sponsored consultants start with a return offer, and a great internship can upgrade it', () => {
  assert.equal(E.newGame({ profession: 'banker', names: NAMES, seed: 1 }).returnOffer, null);
  assert.equal(E.newGame({ profession: 'nonprofit', names: NAMES, seed: 1 }).returnOffer, null);
  const upgraded = [], kept = [];
  for (let seed = 1; seed <= 60; seed++) {
    let s = stocked(seed);
    s.internship = seed % 2 ? 'great' : 'none';
    s.week = 48;
    s.landmark = LANDMARKS.findIndex((l) => l.id === 'summer');
    s = E.travel(s).state;
    (s.internship === 'great' ? upgraded : kept).push(s.returnOffer);
  }
  assert.ok(upgraded.filter((x) => x === 'great').length > 20);
  assert.ok(kept.every((x) => x === 'ok'), 'no internship still leaves the sponsor offer');
});
