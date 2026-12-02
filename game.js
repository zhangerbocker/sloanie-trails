// Sloanie Trail's screens. Every screen is a function that returns { html, keys }, where
// keys maps a key ("1", "Enter") to an action. Buttons carry the same key, so mouse,
// touch and keyboard all go through one path, like typing your choice on an Apple II.
import * as E from './engine.js';
import {
  PROFESSIONS, STARTS, ITEMS, PACES, SLEEPS, LANDMARKS, TREKS, DECISIONS, DEFAULT_TEAM, TOTAL_UNITS,
  LOANS, LIVING_COST, COMMENCEMENT_WEEK, RETURN_ODDS,
} from './data.js';
import { scene, trailStrip, tombstone } from './art.js';
import { playFoodRush } from './minigame.js';
import { loadScores, postScore, latestScores, scoreRows, countStart, startsLine } from './board.js';

const SAVE_KEY = 'sloanie-trail:save';
const HALL_KEY = 'sloanie-trail:hall';
const root = document.getElementById('screen');

let s = null;        // engine state
let screen = null;   // current screen function
let queue = [];      // cards to show after an action, before returning to the trail
let setup = {};      // choices made before the trip starts
let cart = {};       // store quantities
let keys = {};
let traveling = false; // weeks are ticking by on their own
let ticker = '';       // the latest bit of passing news, shown under the status
const WEEK_MS = 380;

// ---- Storage, always optional ----

function store(key, value) {
  try { value == null ? localStorage.removeItem(key) : localStorage.setItem(key, JSON.stringify(value)); } catch {}
}
function load(key) {
  try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
}
function saveGame() { store(SAVE_KEY, s && !s.over ? s : null); }
function savedGame() {
  const g = load(SAVE_KEY);
  return g && g.v === E.SAVE_VERSION && !g.over ? g : null;
}
function hall() { return (load(HALL_KEY) || []).slice(0, 10); }

// ---- Rendering ----

const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const money = (n) => `$${Math.round(n).toLocaleString()}`;
const pct = (n) => `${Math.round(n * 100)}%`;

function opt(key, label, { disabled = false, note = '' } = {}) {
  const shown = /^\d$/.test(key) ? `<span class="k">${key}.</span> ` : '';
  return `<button class="opt" type="button" data-key="${key}" ${disabled ? 'disabled' : ''}>${shown}${label}${note ? ` <span class="dim">${note}</span>` : ''}</button>`;
}
const cont = (label = 'Press ENTER to continue') => `<p class="cont">${opt('Enter', label)}</p>`;
const prompt = () => '<p class="ask">What is your choice?</p>';

function show(fn) {
  const prev = screen;
  screen = fn;
  const { html, keys: k = {}, after } = fn();
  keys = k;
  root.innerHTML = html;
  const focus = root.querySelector('[autofocus]') || root.querySelector('h2');
  focus?.focus({ preventScroll: true });
  // The monitor fills the window and scrolls on its own; each new screen starts at the top.
  if (fn !== prev) root.scrollTop = 0;
  after?.();
}

root.addEventListener('click', (e) => {
  const b = e.target.closest('button[data-key]');
  if (b && !b.disabled) keys[b.dataset.key]?.();
});

document.addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const typing = e.target.matches?.('input, textarea');
  const k = e.key === ' ' && !typing ? 'Enter' : e.key;
  if (typing && k !== 'Enter') return;
  if (!keys[k]) return;
  const b = root.querySelector(`button[data-key="${CSS.escape(k)}"]`);
  if (b?.disabled) return;
  e.preventDefault();
  keys[k]();
});

// ---- Title, learn, hall of fame ----

function title() {
  const saved = savedGame();
  // a returning player most likely wants to pick up where they left off, so that comes first
  const items = [
    ...(saved ? [['Continue your saved trip', `(${esc(saved.team[0].name)}, week ${saved.week})`, () => { s = saved; toTrail(); }]] : []),
    [saved ? 'Start a new trip' : 'Travel the trail', '', () => { setup = {}; show(chooseProfession); }],
    ['Learn about the trail', '', () => show(learn(0))],
    ['See the Sloanie Hall of Fame', '', () => show(hallOfFame)],
  ];
  return {
    html: `${scene('dome', 'The MIT Great Dome at night')}
      <h2 tabindex="-1" class="title">The Sloanie Trail</h2>
      <p class="center dim">Two years. One core team. ${TOTAL_UNITS} units by Commencement.</p>
      <p class="center starts-line title-count"${startsLine() ? '' : ' hidden'}>${esc(startsLine())}</p>
      <div class="menu">${items.map(([label, note], i) => opt(String(i + 1), label, { note })).join('')}</div>${prompt()}`,
    keys: Object.fromEntries(items.map(([, , go], i) => [String(i + 1), go])),
  };
}

const LEARN = [
  `Try taking a journey by MBA program from Orientation in Cambridge to Commencement at Killian Court: ${COMMENCEMENT_WEEK - 1} weeks, from August 2026 to May 2028. You need ${TOTAL_UNITS} course units by Commencement to graduate.`,
  "Weeks pass on their own. Press ENTER at any time to stop and size up the situation: change your course load, your sleep, or take a mental health week.",
  `Cambridge costs about ${'$'}${LIVING_COST} a week to live in. At the start of each term you can take out a student loan. Every $1,000 you borrow costs ${LOANS.pointsPer1k} points at graduation; emergency loans, if you run dry mid-term, cost ${LOANS.emergencyPointsPer1k}.`,
  "Before leaving, you'll stock up at The COOP. Your team eats more when it sleeps less, recruiting needs business-casual outfits, and laptops always die the night before a deliverable.",
  'Along the way you will face core exams, exploding offers, snowstorms on Mass Ave, and the Sloan flu. A lighter course load is easier on your team, but you might come up short on units. Free food is out there if you are fast.',
  `Recruiting is the big one. Accepting a solid internship is safe, but a great one turns into a full-time return offer ${pct(RETURN_ODDS.great)} of the time (a solid one, ${pct(RETURN_ODDS.ok)}). Great internships go to people who network hard: Pre-F(x), treks, coffee chats, late nights.`,
  'Your score depends on who makes it to graduation, your grades, your network, your offers, and what is left in your pockets. The less you start with, the more points you earn: ex-nonprofit folks earn triple. Graduate, and your score goes on the public leaderboard under the name you start with.',
];
const learn = (i) => () => ({
  html: `<h2 tabindex="-1">Learn about the trail <span class="dim">(${i + 1}/${LEARN.length})</span></h2><p>${LEARN[i]}</p>${cont()}`,
  keys: { Enter: () => show(i + 1 < LEARN.length ? learn(i + 1) : title) },
});

function hallOfFame() {
  const rows = hall();
  const local = rows.length
    ? `<table class="hall"><thead><tr><th>Name</th><th>Points</th><th>Rating</th></tr></thead><tbody>
        ${rows.slice(0, 5).map((r) => `<tr><td>${esc(r.name)}</td><td>${r.points.toLocaleString()}</td><td>${esc(r.title)}</td></tr>`).join('')}
      </tbody></table>`
    : '<p class="dim">No one has graduated yet on this computer.</p>';
  return {
    html: `<h2 tabindex="-1">The Sloanie Hall of Fame</h2>
      <div class="hall-cols">
        <section><h3>Everyone</h3><table class="hall board-table"><tbody id="hall-everyone"></tbody></table>
          <p class="dim small" id="hall-status">Loading…</p></section>
        <section><h3>This computer</h3>${local}</section>
      </div>
      ${cont()}`,
    keys: { Enter: () => show(title) },
    async after() {
      const { scores, ok } = await loadScores();
      if (screen !== hallOfFame) return;
      root.querySelector('#hall-everyone').innerHTML = scoreRows(scores);
      root.querySelector('#hall-status').textContent = !ok ? 'The leaderboard is offline right now.' : scores.length ? '' : 'No one has graduated yet. Be the first.';
    },
  };
}

// ---- Setup ----

function chooseProfession() {
  return {
    html: `<h2 tabindex="-1">Many kinds of people make the trip to Sloan.</h2><p>You may:</p>
      <div class="menu">${PROFESSIONS.map((p, i) => opt(String(i + 1), `Be an ${p.label}`, { note: `(${money(p.cash)} · ${p.multiplier}× points)` })).join('')}
      ${opt('4', 'Find out the differences')}</div>${prompt()}`,
    keys: {
      ...Object.fromEntries(PROFESSIONS.map((p, i) => [String(i + 1), () => { setup.profession = p.id; show(chooseNames); }])),
      4: () => show(professionInfo),
    },
  };
}

function professionInfo() {
  return {
    html: `<h2 tabindex="-1">The differences</h2>
      <table class="hall"><thead><tr><th></th><th>Savings</th><th>Points</th></tr></thead><tbody>
        ${PROFESSIONS.map((p) => `<tr><td>${p.label}</td><td>${money(p.cash)}</td><td>${p.multiplier}×</td></tr>`).join('')}
      </tbody></table>
      ${PROFESSIONS.map((p) => `<p><span class="hi">${p.label}:</span> ${p.perk} <span class="bad">${p.tradeoff}</span> <span class="dim">${p.note}</span></p>`).join('')}
      <p class="dim small">Everyone can take out student loans each term, but every $1,000 borrowed costs ${LOANS.pointsPer1k} points at graduation.</p>
      ${cont()}`,
    keys: { Enter: () => show(chooseProfession) },
  };
}

function chooseNames() {
  const labels = ['What is your first name?', 'Core teammate 2', 'Core teammate 3', 'Core teammate 4', 'Core teammate 5'];
  const done = () => {
    const vals = [...root.querySelectorAll('.names input')].map((i, n) => i.value.trim() || (n ? DEFAULT_TEAM[n - 1] : 'You'));
    setup.names = vals;
    show(chooseStart);
  };
  return {
    html: `<h2 tabindex="-1">Name your core team</h2>
      <form class="names" onsubmit="return false">
        ${labels.map((l, i) => `<label><span>${l}</span><input maxlength="14" autocomplete="off" spellcheck="false"
          ${i === 0 ? 'autofocus' : ''} placeholder="${i ? DEFAULT_TEAM[i - 1] : 'You'}" value="${esc(setup.names?.[i] || '')}"></label>`).join('')}
      </form>
      <p class="dim small">If you graduate, <span class="hi">your</span> name (the first one) goes on the public leaderboard with your score, so pick one you're happy to share. Leave a name blank to use the placeholder.</p>
      ${cont('Done: press ENTER')}`,
    keys: { Enter: done },
    after() {
      // Enter in a name field moves to the next one; on the last field it finishes.
      const inputs = [...root.querySelectorAll('.names input')];
      inputs.forEach((inp, i) => inp.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter') return;
        e.preventDefault(); e.stopPropagation();
        if (inputs[i + 1]) inputs[i + 1].focus(); else done();
      }));
    },
  };
}

function chooseStart() {
  return {
    html: `<h2 tabindex="-1">When will you arrive in Cambridge?</h2>
      <div class="menu">${STARTS.map((st, i) => opt(String(i + 1), st.label, { note: st.note })).join('')}</div>${prompt()}`,
    keys: Object.fromEntries(STARTS.map((st, i) => [String(i + 1), () => {
      s = E.newGame({ ...setup, start: st.id, seed: (Math.random() * 2 ** 32) >>> 0 });
      countStart();
      cart = {};
      loanAmount = null;
      show(loan);
    }])),
  };
}

// ---- Student loans, at the start of each term ----

let loanAmount = null;

function loan() {
  const t = E.loanTerm(s);
  const weeks = E.termWeeks(t.id);
  const rent = weeks * LIVING_COST;
  // Suggest enough to cover rent through next term's loan, plus a small cushion.
  if (loanAmount == null) loanAmount = Math.max(0, Math.min(LOANS.max, Math.ceil((rent + 1500 - s.cash) / LOANS.step) * LOANS.step));
  const setupStage = s.week === 1;
  const step = (d) => () => { loanAmount = Math.max(0, Math.min(LOANS.max, loanAmount + d)); show(loan); };
  const accept = () => {
    s = E.takeLoan(s, loanAmount).state;
    loanAmount = null;
    saveGame();
    setupStage ? show(storeIntro) : toTrail();
  };
  const cost = (loanAmount / 1000) * LOANS.pointsPer1k;
  return {
    html: `<h2 tabindex="-1">${t.label}: student loan</h2>
      <p>Your loan for this term is ready. How much will you borrow?</p>
      <dl class="status">
        <div><dt>Cash on hand</dt><dd>${money(s.cash)}</dd></div>
        <div><dt>Rent until next loan</dt><dd>~${money(rent)} (${weeks} weeks)</dd></div>
        <div><dt>Borrowed so far</dt><dd>${money(s.debt + s.emergencyDebt)}</dd></div>
      </dl>
      <p class="loan-amt"><button class="pm" type="button" data-key="-" aria-label="Borrow $1,000 less">−</button>
        <span class="hi">${money(loanAmount)}</span>
        <button class="pm" type="button" data-key="+" aria-label="Borrow $1,000 more">+</button></p>
      <p class="warn">Costs <span class="hi">${cost.toLocaleString()} points</span> at graduation (${LOANS.pointsPer1k} per $1,000). If you run out mid-term, emergency loans cost ${LOANS.emergencyPointsPer1k} per $1,000.</p>
      <p class="dim small">Press + or − to change it by $1,000, up to ${money(LOANS.max)}. Press 0 to borrow nothing.</p>
      <p class="cont">${opt('Enter', `Borrow ${money(loanAmount)} (ENTER)`)}</p>`,
    keys: { '+': step(LOANS.step), '=': step(LOANS.step), '-': step(-LOANS.step), 0: () => { loanAmount = 0; show(loan); }, Enter: accept },
  };
}

function storeIntro() {
  return {
    html: `${trailStrip(0)}
      <h2 tabindex="-1">The COOP</h2>
      <p>Before you start, you should buy supplies. You have <span class="hi">${money(s.cash)}</span> in your account. I can sell you:</p>
      <ul class="list">${ITEMS.map((it) => `<li><span class="hi">${it.label}</span>: ${it.note}</li>`).join('')}</ul>
      <p class="dim">A tip from Pat at the register: about 25 rounds of groceries and a couple of outfits should get a team through Year 1.</p>
      ${cont()}`,
    keys: { Enter: () => show(shop) },
  };
}

// ---- Store (setup and shop landmarks) ----

function shop() {
  const lm = E.currentLandmark(s);
  const bill = ITEMS.reduce((n, it) => n + (cart[it.id] || 0) * E.priceOf(s, it), 0);
  const setupStore = s.week === 1 && s.units === 0;
  const where = setupStore ? 'The COOP' : lm.name;
  const step = (id, d) => () => {
    const it = ITEMS.find((x) => x.id === id);
    const max = it.max ? Math.max(0, it.max - s[id]) : 99;
    cart[id] = Math.max(0, Math.min(max, (cart[id] || 0) + d));
    show(shop);
  };
  const checkout = () => {
    const r = E.buy(s, cart);
    if (!r.ok) return;
    s = r.state; cart = {};
    if (!setupStore) s = E.leaveShop(s).state;
    saveGame();
    setupStore ? show(departure) : toTrail();
  };
  return {
    html: `<h2 tabindex="-1">${esc(where)}</h2>
      <p class="dim small">Cash: <span class="hi">${money(s.cash)}</span>${lm.priceRise ? ` · Prices are ${Math.round((lm.priceRise - 1) * 100)}% higher out here.` : ''}</p>
      <table class="store"><tbody>
        ${ITEMS.map((it, i) => {
          const q = cart[it.id] || 0;
          return `<tr><td><span class="k">${i + 1}.</span> ${it.label}<br><span class="dim small">${money(E.priceOf(s, it))} per ${it.unit > 1 ? `${it.unit} ${it.unitLabel}` : it.unitLabel} · have ${s[it.id]}</span></td>
            <td class="qty"><button class="pm" type="button" data-key="-${i}" aria-label="One less ${it.label}">−</button>
            <span class="n" aria-label="${it.label} quantity">${q}</span>
            <button class="pm" type="button" data-key="+${i}" aria-label="One more ${it.label}">+</button></td>
            <td class="sum">${money(q * E.priceOf(s, it))}</td></tr>`;
        }).join('')}
      </tbody></table>
      <p class="bill">Total bill: <span class="${bill > s.cash ? 'bad' : 'hi'}">${money(bill)}</span> · Left after: ${money(s.cash - bill)}</p>
      <p class="dim small">Number keys add one; Shift+number removes one.</p>
      <p class="cont">${opt('Enter', bill ? 'Pay and leave (ENTER)' : 'Leave the store (ENTER)', { disabled: bill > s.cash })}</p>`,
    keys: {
      Enter: checkout,
      ...Object.fromEntries(ITEMS.flatMap((it, i) => [
        [`+${i}`, step(it.id, 1)], [`-${i}`, step(it.id, -1)],
        [String(i + 1), step(it.id, 1)], [['!', '@', '#', '$', '%'][i], step(it.id, -1)],
      ])),
    },
  };
}

function departure() {
  return {
    html: `${trailStrip(0)}
      <h2 tabindex="-1">${esc(LANDMARKS[0].name)}</h2>
      <p>${LANDMARKS[0].text}</p>
      <p class="dim">Your core team: ${s.team.map((m) => esc(m.name)).join(', ')}.</p>
      ${cont()}`,
    keys: { Enter: toTrail },
  };
}

// ---- The trail ----

function statusBlock() {
  const next = E.nextLandmark(s);
  const short = E.unitsShort(s);
  const weeksTo = next ? next.week - s.week : 0;
  return `<dl class="status">
    <div><dt>Date</dt><dd>${E.dateLabel(s)}</dd></div>
    <div><dt>Term</dt><dd>${E.term(s).label}</dd></div>
    <div><dt>Weather</dt><dd>${E.weather(s)}</dd></div>
    <div><dt>Health</dt><dd>${E.healthLabel(E.teamHealth(s))}</dd></div>
    <div><dt>Food</dt><dd>${s.food} meals</dd></div>
    <div><dt>Cash</dt><dd>${money(s.cash)}</dd></div>
    <div><dt>Units</dt><dd>${Math.floor(s.units)} / ${TOTAL_UNITS} ${short ? `<span class="bad">(${short} short at this load)</span>` : '<span class="dim">(on track)</span>'}</dd></div>
    <div><dt>Next stop</dt><dd>${next ? `${esc(next.name)} <span class="dim">(${weeksTo} wk${weeksTo === 1 ? '' : 's'})</span>` : '—'}</dd></div>
  </dl>`;
}

function toTrail() {
  saveGame();
  if (queue.length) return show(queue.shift());
  if (s.over) { traveling = false; return show(s.over.won ? commencement : gameOver); }
  const p = s.pending;
  if (p) traveling = false;
  if (p?.type === 'shop') { cart = {}; return show(shop); }
  if (p?.type === 'decision') return show(decision);
  if (p?.type === 'trek') return show(trek);
  if (p?.type === 'loan') { loanAmount = null; return show(loan); }
  if (traveling) return travelOn();
  show(trail);
}

function trail() {
  return {
    html: `${trailStrip((s.week - 1) / (COMMENCEMENT_WEEK - 1), E.alive(s).length)}${statusBlock()}
      <div class="menu cols">
        ${opt('1', 'Continue on the trail')}
        ${opt('2', 'Check supplies & team')}
        ${opt('3', 'Look at the map')}
        ${opt('4', 'Change course load', { note: `(${PACES.find((p) => p.id === s.pace).label.split(' (')[0]})` })}
        ${opt('5', 'Change sleep', { note: `(${s.sleep === 'full' ? '8h' : s.sleep === 'meager' ? '6h' : '4h'})` })}
        ${opt('6', 'Take a mental health week', { note: E.term(s).classes ? '(no units)' : '' })}
        ${opt('7', 'Spend the week on coffee chats', { disabled: s.fares < 1, note: '(1 fare)' })}
        ${opt('8', 'Free Food Rush', { disabled: s.fares < 1, note: '(1 fare)' })}
      </div>${prompt()}`,
    keys: {
      1: () => { traveling = true; ticker = ''; travelOn(); },
      2: () => show(supplies),
      3: () => show(map),
      4: () => show(choosePace),
      5: () => show(chooseSleep),
      6: () => afterAction(E.rest(s)),
      7: () => coffee(),
      8: () => show(rushIntro),
    },
  };
}

// The weeks roll by on their own until something happens or you press ENTER.
let tickTimer = 0;
function travelView() {
  return {
    html: `${trailStrip((s.week - 1) / (COMMENCEMENT_WEEK - 1), E.alive(s).length)}${statusBlock()}
      <p class="ticker dim" aria-live="off">${esc(ticker)}</p>
      <p class="cont">${opt('Enter', 'Press ENTER to size up the situation')}</p>`,
    keys: { Enter: stopTravel, Escape: stopTravel },
  };
}

function travelOn() {
  clearTimeout(tickTimer);
  show(travelView);
  root.querySelector('.strip')?.classList.add('walking');
  tickTimer = setTimeout(tick, WEEK_MS);
}

function tick() {
  if (!traveling || screen !== travelView) return;
  const r = E.travel(s);
  if (r.notes.length) ticker = r.notes[r.notes.length - 1];
  if (r.log.length || r.dropped.length || r.arrived || r.state.pending || r.state.over) {
    // Landmarks are a natural place to stop and look around.
    if (r.arrived) traveling = false;
    return afterAction(r);
  }
  s = r.state;
  saveGame();
  travelOn();
}

function stopTravel() {
  traveling = false;
  clearTimeout(tickTimer);
  show(trail);
}

// Turn an engine result into a queue of cards, then head back to the trail.
function afterAction(r) {
  s = r.state;
  if (r.notes?.length) ticker = r.notes[r.notes.length - 1];
  const reachedAt = r.log.findIndex((l) => l.startsWith('You have reached'));
  const weekLines = reachedAt >= 0 ? r.log.slice(0, reachedAt) : r.log;
  const landmarkLines = reachedAt >= 0 ? r.log.slice(reachedAt + 1) : [];
  const dropNames = new Set(r.dropped.map((d) => d.name));
  const quiet = (l) => ![...dropNames].some((n) => l.startsWith(`${n} has left`));

  queue = [];
  if (weekLines.filter(quiet).length) queue.push(messages(weekLines.filter(quiet)));
  r.dropped.forEach((d) => queue.push(tomb(d)));
  if (r.arrived) queue.push(landmarkCard(r.arrived, landmarkLines.filter(quiet)));
  toTrail();
}

function messages(lines) {
  return () => ({
    html: `${statusBlock()}<div class="log" role="status">${lines.map((l) => `<p>${esc(l)}</p>`).join('')}</div>${cont()}`,
    keys: { Enter: toTrail },
  });
}

function tomb(d) {
  return () => ({
    html: `${tombstone(d.name)}
      <h2 tabindex="-1" class="center">Here lies ${esc(d.name)}</h2>
      <p class="center">${esc(d.reason[0].toUpperCase() + d.reason.slice(1))}.</p>
      <p class="center dim">“${esc(d.epitaph)}”</p>${cont()}`,
    keys: { Enter: toTrail },
  });
}

function landmarkCard(lm, lines) {
  return () => ({
    html: `${scene(lm.scene, lm.name)}<h2 tabindex="-1">${esc(lm.name)}</h2><p>${lm.text}</p>
      ${lines.length ? `<div class="log" role="status">${lines.map((l) => `<p>${esc(l)}</p>`).join('')}</div>` : ''}${cont()}`,
    keys: { Enter: toTrail },
  });
}

function supplies() {
  const it = (id) => ITEMS.find((x) => x.id === id).label;
  const offer = { great: 'great', ok: 'solid', none: 'none yet' };
  return {
    html: `<h2 tabindex="-1">Your supplies</h2>
      <dl class="status">
        <div><dt>Cash</dt><dd>${money(s.cash)}</dd></div>
        <div><dt>Student loans</dt><dd>${money(s.debt + s.emergencyDebt)} <span class="dim">(−${E.scoreBreakdown(s).loanCost.toLocaleString()} pts)</span></dd></div>
        <div><dt>Units</dt><dd>${Math.floor(s.units)} / ${TOTAL_UNITS}</dd></div>
        <div><dt>${it('food')}</dt><dd>${s.food} meals</dd></div>
        <div><dt>${it('outfits')}</dt><dd>${s.outfits}</dd></div>
        <div><dt>${it('chargers')}</dt><dd>${s.chargers}</dd></div>
        <div><dt>${it('fares')}</dt><dd>${s.fares}</dd></div>
        <div><dt>Ski Trip deposit</dt><dd>${s.ski ? 'paid' : 'no'}</dd></div>
        <div><dt>Grades</dt><dd>${s.grades}/100</dd></div>
        <div><dt>Network</dt><dd>${Math.round(s.network)}/100</dd></div>
        <div><dt>Internship</dt><dd>${s.internship ? offer[s.internship] : 'not yet'}</dd></div>
        <div><dt>Return offer</dt><dd>${s.returnOffer ? offer[s.returnOffer] : s.week > 49 ? 'none' : 'not yet'}</dd></div>
        <div><dt>Full-time offer</dt><dd>${s.offer ? offer[s.offer] : 'not yet'}</dd></div>
      </dl>
      <h3>Core team</h3>
      <ul class="team">${s.team.map((m) => `<li class="${m.alive ? '' : 'gone'}"><span>${esc(m.name)}${m.player ? ' (you)' : ''}</span>
        <span>${m.alive ? `${E.healthLabel(m.health)}${m.ailment ? `, has ${esc(m.ailment)}` : ''}` : 'left the trail'}</span></li>`).join('')}</ul>
      ${cont()}`,
    keys: { Enter: () => show(trail) },
  };
}

function map() {
  return {
    html: `<h2 tabindex="-1">The Sloanie Trail</h2>
      <ol class="map">${LANDMARKS.map((lm, i) => {
        const state = i <= s.landmark ? 'done' : i === s.landmark + 1 ? 'next' : '';
        return `<li class="${state}"><span class="dot" aria-hidden="true"></span><span>${esc(lm.name)}</span><span class="dim">${E.dateLabel({ week: lm.week }).replace(/ \d+,/, '')}</span></li>`;
      }).join('')}</ol>
      <p class="dim small">It is ${E.dateLabel(s)}. You have ${Math.floor(s.units)} of ${TOTAL_UNITS} units and ${E.classWeeksLeft(s)} class weeks left.</p>${cont()}`,
    keys: { Enter: () => show(trail) },
  };
}

function choosePace() {
  return {
    html: `<h2 tabindex="-1">Change course load</h2>
      <p class="dim">You need ${TOTAL_UNITS} units by Commencement. You have ${Math.floor(s.units)}, with ${E.classWeeksLeft(s)} class weeks left. Heavier loads earn more units and better grades, at a cost to your team's health.</p>
      <div class="menu">${PACES.map((p, i) => {
        const finish = Math.floor(E.projectedUnits(E.setPace(s, p.id)));
        return opt(String(i + 1), p.label, { note: `finish with ~${finish}${finish < TOTAL_UNITS ? ' (short!)' : ''}${p.id === s.pace ? ' · current' : ''}` });
      }).join('')}</div>${prompt()}`,
    keys: Object.fromEntries(PACES.map((p, i) => [String(i + 1), () => { s = E.setPace(s, p.id); saveGame(); show(trail); }])),
  };
}

function chooseSleep() {
  return {
    html: `<h2 tabindex="-1">Change sleep</h2>
      <p class="dim">Less sleep means more studying and more late-night networking, but also more stress snacking and worse health.</p>
      <div class="menu">${SLEEPS.map((p, i) => opt(String(i + 1), p.label, { note: `${p.food} meal${p.food > 1 ? 's' : ''}/person/week${p.network ? ' · network grows' : ''}${p.id === s.sleep ? ' · current' : ''}` })).join('')}</div>${prompt()}`,
    keys: Object.fromEntries(SLEEPS.map((p, i) => [String(i + 1), () => { s = E.setSleep(s, p.id); saveGame(); show(trail); }])),
  };
}

// ---- Coffee chats (trading) ----

function coffee() {
  const r = E.network(s);
  if (!r.ok) return;
  const o = r.offer;
  const NOUNS = { food: 'meals', outfits: 'business-casual outfit', chargers: 'laptop chargers', fares: 'Charlie Card fares' };
  const label = (x) => `${x.qty} ${NOUNS[x.id]}`;
  // Show the week's news first, then the trade.
  afterAction(r);
  if (s.over) return;
  queue.push(() => ({
    html: `<h2 tabindex="-1">Coffee chat</h2>
      <div class="log"><p>${esc(o.from)} offers you <span class="hi">${label(o.get)}</span> for <span class="hi">${label(o.give)}</span>.</p>
      <p class="dim small">You have ${s[o.give.id]} ${NOUNS[o.give.id].replace(/^business-casual outfit$/, 'outfits')}.</p></div>
      <div class="menu">${opt('1', 'Take the trade', { disabled: s[o.give.id] < o.give.qty })}${opt('2', 'Politely decline')}</div>${prompt()}`,
    keys: {
      1: () => { s = E.acceptTrade(s, o).state; toTrail(); },
      2: toTrail,
    },
  }));
  if (screen === trail) toTrail();
}

// ---- Free Food Rush ----

function rushIntro() {
  return {
    html: `${scene('pub', 'Catering tables')}<h2 tabindex="-1">Free Food Rush</h2>
      <p>A club event in the E62 atrium just ended, and the catering is up for grabs. Catch pizza, bagels and donuts. Dodge the recruiting pamphlets; they stun you.</p>
      <p class="dim small">Move with ← → or A / D, or drag on the screen. 25 seconds. Costs 1 fare; the week goes on as usual. You can carry back 100 meals.</p>
      <div class="menu">${opt('1', 'Start')}${opt('2', 'Just grab what you can', { note: '(skip the game)' })}${opt('3', 'Never mind')}</div>${prompt()}`,
    keys: {
      1: () => show(rush),
      2: () => afterAction(E.forage(s, 20 + Math.floor(Math.random() * 30))),
      3: () => show(trail),
    },
  };
}

function rush() {
  return {
    html: `<div class="rush-hud" aria-live="off"><span>Meals: <b id="rush-meals">0</b></span><span id="rush-stun" class="bad" hidden>Pamphlet!</span><span>Time: <b id="rush-time">25</b></span></div>
      <canvas id="rush" class="rush" aria-label="Free Food Rush game. Use left and right arrows to move."></canvas>
      <p class="cont">${opt('Escape', 'Stop early (Esc)')}</p>`,
    keys: { Escape: () => root.querySelector('#rush')?.stopRush?.() },
    after() {
      const c = root.querySelector('#rush');
      const m = root.querySelector('#rush-meals'), t = root.querySelector('#rush-time'), st = root.querySelector('#rush-stun');
      playFoodRush(c, { onTick: ({ meals, left, stunned }) => { m.textContent = meals; t.textContent = left; st.hidden = !stunned; } })
        .then((meals) => afterAction(E.forage(s, meals)));
    },
  };
}

// ---- Decisions and treks ----

const RETURN_LINE = `A great internship turns into a full-time return offer ${pct(RETURN_ODDS.great)} of the time; a solid one, ${pct(RETURN_ODDS.ok)}.`;

// Spell out what each recruiting choice can lead to, e.g. "great 35% · none 65%".
function oddsNote(o) {
  const parts = [['great', o.great], ['solid', o.ok], ['nothing', o.none]].filter(([, p]) => p > 0.005);
  return parts.length === 1 ? `(${parts[0][0]}, guaranteed)` : `(${parts.map(([k, p]) => `${k} ${pct(p)}`).join(' · ')})`;
}

function decision() {
  const id = s.pending.id;
  const d = DECISIONS[id];
  const lm = E.currentLandmark(s);
  const odds = id === 'midterms' ? null : E.recruitOdds(s, id);
  const noReturn = id === 'fulltime' && !s.returnOffer;
  const stakes = id === 'internship'
    ? `<p class="warn">${RETURN_LINE} Great internships go to Sloanies who networked hard: yours is ${Math.round(s.network)}.</p>`
    : id === 'fulltime'
      ? `<p class="warn">${s.returnOffer ? `You have a ${s.returnOffer === 'great' ? 'great' : 'solid'} return offer from your ${s.sponsored && s.returnOffer === 'ok' ? 'sponsoring' : 'summer'} firm.` : "You don't have a return offer, so you're recruiting from scratch."}</p>`
      : '';
  const options = d.options.map((o) => ({ ...o, label: noReturn && o.labelNoReturn ? o.labelNoReturn : o.label }));
  return {
    html: `${scene(lm.scene, lm.name)}<h2 tabindex="-1">${d.title}</h2>
      <p class="dim small">Grades ${s.grades} · Network ${Math.round(s.network)} · Outfits ${s.outfits} · Cash ${money(s.cash)}</p>
      ${stakes}<p>${d.prompt}</p>
      <div class="menu">${options.map((o, i) => opt(String(i + 1), o.label, {
        disabled: (o.cost || 0) > s.cash,
        note: odds?.[o.id] ? oddsNote(odds[o.id]) : o.id === 'wait' && id !== 'midterms' ? `(+3 network; ${2 - (s.waits[id] || 0)} left)` : '',
      })).join('')}</div>${prompt()}`,
    keys: Object.fromEntries(options.map((o, i) => [String(i + 1), () => {
      const r = E.resolveDecision(s, o.id);
      if (r.ok) afterAction(r);
    }])),
  };
}

function trek() {
  return {
    html: `${scene('plane', 'A plane in flight')}<h2 tabindex="-1">Where will you go for IAP?</h2>
      <p class="dim small">Cash ${money(s.cash)}</p>
      <div class="menu">${TREKS.map((t, i) => opt(String(i + 1), t.label, { disabled: t.cost > s.cash, note: t.cost ? `(${money(t.cost)})` : '(free)' })).join('')}</div>${prompt()}`,
    keys: Object.fromEntries(TREKS.map((t, i) => [String(i + 1), () => {
      const r = E.chooseTrek(s, t.id);
      if (r.ok) afterAction(r);
    }])),
  };
}

// ---- Endings ----

function gameOver() {
  store(SAVE_KEY, null);
  return {
    html: `${tombstone(s.team[0].name)}
      <h2 tabindex="-1" class="center">${s.over.walked ? 'So close' : 'You did not reach Commencement'}</h2>
      <p class="center">${esc(s.over.reason)}</p>
      <p class="center dim">You made it to ${E.dateLabel(s)} with ${Math.floor(s.units)} of ${TOTAL_UNITS} units. Last stop: ${esc(E.currentLandmark(s).name)}.</p>
      <div class="menu">${opt('1', 'Try again')}${opt('2', 'Back to the title screen')}</div>${prompt()}`,
    keys: { 1: () => { setup = {}; show(chooseProfession); }, 2: () => show(title) },
  };
}

function commencement() {
  store(SAVE_KEY, null);
  const b = E.scoreBreakdown(s);
  const rank = E.titleFor(b.total);
  const name = s.team[0].name;
  const record = () => {
    const rows = [...hall(), { name, points: b.total, title: rank }].sort((a, c) => c.points - a.points).slice(0, 10);
    store(HALL_KEY, rows);
  };
  if (!s.recorded) { s.recorded = true; record(); }
  const shareText = `I graduated from the Sloanie Trail as a "${rank}" with ${b.total.toLocaleString()} points and ${E.alive(s).length}/5 of my core team. ${location.origin}${location.pathname}`;
  return {
    html: `${scene('grad', 'Commencement under the Great Dome', E.alive(s).length)}
      <h2 tabindex="-1" class="center">Congratulations, ${esc(name)}!</h2>
      <p class="center">${esc(E.dateLabel(s))}: you graduated from Killian Court with ${Math.floor(s.units)} units.</p>
      <table class="score"><tbody>
        ${b.rows.map(([k, v]) => `<tr><td>${k}</td><td>${v.toLocaleString()}</td></tr>`).join('')}
        <tr class="sub"><td>Subtotal</td><td>${b.subtotal.toLocaleString()}</td></tr>
        <tr><td>Background bonus</td><td>×${b.multiplier}</td></tr>
        ${b.loanCost ? `<tr><td>Student loans (${money(s.debt + s.emergencyDebt)})</td><td class="bad">−${b.loanCost.toLocaleString()}</td></tr>` : ''}
        <tr class="total"><td>Total</td><td>${b.total.toLocaleString()}</td></tr>
      </tbody></table>
      <p class="center">Your rating: <span class="hi">${rank}</span></p>
      <div class="menu">${opt('1', 'Copy your result to share')}${opt('2', 'See the Hall of Fame')}${opt('3', 'Travel the trail again')}</div>
      <p class="dim small center" id="posted" role="status">${s.posted || 'Posting your score to the leaderboard…'}</p>
      <p class="dim small center" id="copied" role="status"></p>`,
    async after() {
      if (s.posted) return;
      s.posted = 'Posting…';
      const r = await postScore({
        name: name === 'You' ? '' : name, points: b.total, title: rank,
        survivors: E.alive(s).length, background: s.profession,
      });
      s.posted = !r.ok ? `Couldn't post to the leaderboard: ${r.error}.`
        : r.rank ? `You're #${r.rank} on the leaderboard!` : 'Posted to the leaderboard (not in the top 100 yet).';
      const line = root.querySelector('#posted');
      if (line) line.textContent = s.posted;
    },
    keys: {
      1: async () => {
        const note = root.querySelector('#copied');
        try { await navigator.clipboard.writeText(shareText); note.textContent = 'Copied!'; } catch { note.textContent = shareText; }
      },
      2: () => show(hallOfFame),
      3: () => { setup = {}; show(chooseProfession); },
    },
  };
}

show(title);
