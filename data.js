// Content for Sloanie Trail: who you can be, what you can buy, where the trail goes,
// and everything that can go wrong along the way. engine.js does the math; this file is the words.

// You need 144 course units by Commencement to graduate.
export const TOTAL_UNITS = 144;

// Pre-MBA backgrounds play the role of banker / carpenter / farmer in the original:
// the easier your start, the fewer points you earn. `perk` and `tradeoff` are shown on the setup screens.
export const PROFESSIONS = [
  { id: 'banker', label: 'Ex-investment banker', cash: 26000, multiplier: 1.5,
    perk: 'The most savings.', tradeoff: 'Recruits from scratch like everyone else.',
    note: 'Healthy savings, shallow sleep reserves.' },
  { id: 'consultant', label: 'Ex-management consultant (sponsored)', cash: 20000, multiplier: 1, sponsored: true,
    perk: 'Your sponsoring firm guarantees you a solid full-time return offer from day one.',
    tradeoff: 'The lowest point multiplier. You can still chase a great offer, but your job is never in doubt.',
    note: 'Has opinions about your slide titles.' },
  { id: 'nonprofit', label: 'Ex-nonprofit / teacher', cash: 10000, multiplier: 3,
    perk: 'Triple points for doing it on a budget.', tradeoff: 'The least savings: expect to borrow.',
    note: 'Will win at life; may lose at rent.' },
];

export const DEFAULT_TEAM = ['Priya', 'Mateo', 'Jun', 'Olu'];

// Ways to start the program, like choosing a departure month.
export const STARTS = [
  { id: 'orientation', label: 'Arrive in August for Orientation', cash: 0,
    note: 'Fresh, rested, slightly overdressed.' },
  { id: 'prefx', label: 'Attend a Pre-F(x) before arriving on campus', cash: -1200, network: 12,
    note: "Costs about a month's rent, but you'll arrive already knowing half your class." },
];

// Store items. `unit` is what one purchase gives you; `price` is per purchase at Orientation.
export const ITEMS = [
  { id: 'food', label: 'Groceries', unit: 10, unitLabel: 'meals', price: 60,
    note: 'Your team eats 1 to 3 meals each per week. Less sleep, more stress snacking.' },
  { id: 'outfits', label: 'Business-casual outfits', unit: 1, unitLabel: 'outfit', price: 150,
    note: 'Recruiting events and the Fall Ball need at least one. Spills happen.' },
  { id: 'chargers', label: 'Laptop chargers', unit: 1, unitLabel: 'charger', price: 79,
    note: 'Spare parts. Laptops die the night before deliverables.' },
  { id: 'fares', label: 'Charlie Card fares', unit: 5, unitLabel: 'fares', price: 15,
    note: 'Needed for free-food runs and coffee chats around Cambridge.' },
  { id: 'ski', label: 'Ski Trip deposit', unit: 1, unitLabel: 'deposit', price: 600, max: 1,
    note: 'Pay now, thank yourself in second-year winter.' },
];

// Per class week. A normal load earns 156 units over the 60 class weeks: room for about four sick weeks.
export const PACES = [
  { id: 'audit', label: 'Light (audit a class)', units: 2, health: 0.8, grades: -0.8 },
  { id: 'normal', label: 'Normal course load', units: 2.6, health: -1.0, grades: 0 },
  { id: 'overload', label: 'Overload (cross-register at Harvard)', units: 3.5, health: -2, grades: 0.8 },
];

// Per week, all year round. Late nights go to coffee chats and club events, so less sleep builds network.
export const SLEEPS = [
  { id: 'full', label: '8 hours: well rested, slightly behind', food: 1, health: 0.7, grades: -0.4, network: 0 },
  { id: 'meager', label: '6 hours: typical Sloanie', food: 2, health: -0.4, grades: 0, network: 0.3 },
  { id: 'bare', label: '4 hours: running on cold brew', food: 3, health: -2, grades: 0.6, network: 0.4 },
];

export const LIVING_COST = 550; // Cambridge rent, utilities, laundry, the occasional Flour pastry, per week

// Student loans pay out at the start of each term. Borrowing is shown as a point cost on the score sheet.
export const LOANS = {
  max: 15000, step: 1000,
  pointsPer1k: 40,           // per $1,000 borrowed, subtracted after the background bonus
  emergency: 5000,           // automatic if cash runs out mid-term
  emergencyPointsPer1k: 80,
  limit: 150000,             // past this, the game ends
};

// The calendar. Week 1 is Orientation, the last week of August 2026.
export const START_DATE = [2026, 7, 24]; // year, month (0-based), day
export const COMMENCEMENT_WEEK = 88;
export const TERMS = [
  { id: 'fall1', from: 1, label: 'Fall, Year 1', season: 'fall', classes: true, loan: true },
  { id: 'winter1', from: 16, label: 'Winter break', season: 'winter', classes: false },
  { id: 'iap1', from: 19, label: 'IAP, Year 1', season: 'winter', classes: false },
  { id: 'spring1', from: 23, label: 'Spring, Year 1', season: 'spring', classes: true, loan: true },
  { id: 'summer', from: 38, label: 'Summer', season: 'summer', classes: false },
  { id: 'fall2', from: 50, label: 'Fall, Year 2', season: 'fall', classes: true, loan: true },
  { id: 'winter2', from: 65, label: 'Winter break', season: 'winter', classes: false },
  { id: 'iap2', from: 68, label: 'IAP, Year 2', season: 'winter', classes: false },
  { id: 'spring2', from: 72, label: 'Spring, Year 2', season: 'spring', classes: true, loan: true },
  { id: 'grad', from: 87, label: 'Commencement week', season: 'spring', classes: false },
];
export const BREAK_HEALTH = 1.2; // weekly recovery when there are no classes

// Landmarks in calendar order. `week` is when you reach them.
// kind: info | shop | decision | trek | end. `effect` runs on arrival (see engine.js LANDMARK_EFFECTS).
export const LANDMARKS = [
  { id: 'orientation', week: 1, name: 'Orientation & Core Team Reveal', scene: 'dome', kind: 'info',
    text: 'Seventy name tags, one icebreaker, and the moment you meet your core team. You will spend the next semester in a windowless room with these people. Choose snacks wisely.' },
  { id: 'muddy', week: 5, name: 'The Muddy Charles Pub', scene: 'pub', kind: 'shop', priceRise: 1.1,
    text: "MIT's grad-student pub. Cheap pitchers, sticky tables, and a surprisingly well-stocked supply closet if you ask nicely." },
  { id: 'midterms', week: 8, name: 'Core Midterms', scene: 'exam', kind: 'decision', decision: 'midterms',
    text: 'Data, Models & Decisions. Financial Accounting. Economic Analysis for Business Decisions. Three exams, one week, zero mercy.' },
  { id: 'ball', week: 12, name: 'Sloan Fall Ball', scene: 'ball', kind: 'info', effect: 'ball',
    text: 'Black tie optional. Dancing mandatory. Someone from your core team will be photographed mid-Macarena.' },
  { id: 'winter', week: 16, name: 'Winter Break', scene: 'dome', kind: 'shop', priceRise: 1.1,
    text: 'Classes are over. Half the team flies home; the other half discovers how quiet Cambridge gets in December. Stores are open for restocking.' },
  { id: 'trek', week: 19, name: 'IAP Trek', scene: 'plane', kind: 'trek',
    text: "January's Independent Activities Period. Half your class is boarding a plane to somewhere with better weather than Cambridge." },
  { id: 'recruiting', week: 26, name: 'Internship Recruiting', scene: 'office', kind: 'decision', decision: 'internship',
    text: 'Coffee chats, closed lists, and a calendar that looks like Tetris. A solid offer has landed in your inbox, and it explodes Friday. The great ones go to Sloanies who networked hard.' },
  { id: 'summer', week: 38, name: 'Summer Internship', scene: 'office', kind: 'shop', effect: 'summer', priceRise: 1.2,
    text: "Ten weeks of pretending you already know how this company works. Impress them, and they'll ask you back full time. Kendall Square's CVS is open for restocking." },
  { id: 'returnday', week: 49, name: 'End of Summer', scene: 'office', kind: 'info', effect: 'returnOffer',
    text: 'Final presentation done. Your manager books a "quick coffee" for your last day.' },
  { id: 'fulltime', week: 58, name: 'Full-Time Offer Deadline', scene: 'office', kind: 'decision', decision: 'fulltime',
    text: 'Offers are due before Thanksgiving. Your classmates are comparing packages in the E62 lobby. So is your mother.' },
  { id: 'ski', week: 66, name: 'Sloan Ski Trip', scene: 'mountain', kind: 'info', effect: 'ski',
    text: 'Three hundred MBA students descend on a ski resort, some of them on skis.' },
  { id: 'glab', week: 69, name: 'G-Lab: Global Entrepreneurship Lab', scene: 'globe', kind: 'info', effect: 'glab',
    text: 'Your team flies across the world to help a startup with a real problem. The startup has a new real problem: your team.' },
  { id: 'follies', week: 76, name: 'Sloan Follies', scene: 'stage', kind: 'shop', effect: 'follies', priceRise: 1.3,
    text: 'The annual student comedy show roasts every professor you have. The COOP is selling merch in the lobby.' },
  { id: 'commencement', week: 88, name: 'Commencement at Killian Court', scene: 'grad', kind: 'end',
    text: 'Under the Great Dome, in a rented gown, you walk.' },
];

// IAP Trek destinations, picked when you reach the trek landmark.
export const TREKS = [
  { id: 'japan', label: 'Japan Trek', cost: 3000, health: 10, network: 8,
    text: 'Ramen, robots, and a 6 a.m. fish market visit. Everyone comes home with a new favorite convenience store.' },
  { id: 'valley', label: 'Silicon Valley Tech Trek', cost: 1800, health: 0, network: 14,
    text: 'Twelve company visits in four days. You pitched your startup idea to a VC in a Patagonia vest. He said "interesting."' },
  { id: 'colombia', label: 'Colombia Trek', cost: 2000, health: 12, network: 6,
    text: 'Medellín in January is 75 degrees. Cambridge is 9. Nobody wants to fly back.' },
  { id: 'home', label: 'Stay in Cambridge for IAP classes (+6 units)', cost: 0, health: 4, network: 2, grades: 4, units: 6,
    text: 'You took a week-long course on negotiation. You negotiated your way out of shoveling the driveway.' },
];

// Decision points are the trail's river crossings: four choices, each a different gamble.
// Outcomes are computed in engine.resolveDecision; these are the labels and words.
export const DECISIONS = {
  midterms: {
    title: 'Core Midterms',
    prompt: 'Three exams are a week away. How will your core team prepare?',
    options: [
      { id: 'wing', label: 'Wing it (free, risky)' },
      { id: 'allnighter', label: 'Pull all-nighters (costs health and meals)' },
      { id: 'tutor', label: 'Hire a second-year tutor ($500)', cost: 500 },
      { id: 'wait', label: 'Study one more week (lose a week)' },
    ],
  },
  internship: {
    title: 'Internship Recruiting',
    prompt: 'A solid internship offer is in your inbox, and it explodes Friday. What do you do?',
    options: [
      { id: 'accept', label: 'Accept the solid offer now' },
      { id: 'negotiate', label: 'Turn it down and recruit hard for a great one' },
      { id: 'coach', label: 'Pay a career coach to land a great one ($1,000)', cost: 1000 },
      { id: 'wait', label: 'Ask for another week (more coffee chats)' },
    ],
  },
  fulltime: {
    title: 'Full-Time Offer Deadline',
    // Labels change depending on whether your internship turned into a return offer.
    prompt: 'Full-time offers are due. What do you do?',
    options: [
      { id: 'accept', label: 'Sign your return offer', labelNoReturn: 'Take the first offer you can find' },
      { id: 'negotiate', label: 'Turn it down and hold out for a great offer', labelNoReturn: 'Hold out for a great offer' },
      { id: 'coach', label: 'Pay a career coach ($1,000)', cost: 1000 },
      { id: 'wait', label: 'Ask for one more week (more coffee chats)' },
    ],
  },
};

// How often an internship turns into a full-time return offer at the end of summer.
export const RETURN_ODDS = { great: 0.9, ok: 0.5 };

// Ailments replace dysentery, cholera, and the rest.
export const AILMENTS = [
  'burnout', 'imposter syndrome', 'recruiting fatigue', 'the Sloan flu',
  'case-interview elbow', 'a group-chat migraine', 'Excel wrist', 'FOMO',
];

// Why someone left the trail. Used on the tombstone.
export const DROPOUT_REASONS = [
  'left to found a crypto startup',
  'took a Bain offer and never returned',
  'joined a stealth AI company with no website',
  'transferred to the Harvard Kennedy School',
  'moved to Austin to "build in public"',
  'became a full-time angel investor (with their savings)',
  'went to Burning Man and stayed',
  'is "taking some time to think about what\'s next"',
];

// Classmates who show up to trade at coffee chats.
export const CLASSMATES = ['Aisha', 'Ben', 'Chloe', 'Dev', 'Elena', 'Femi', 'Gabe', 'Hana', 'Ilya', 'Kofi', 'Lucia', 'Noor'];

export const EPITAPHS = [
  'Ctrl+S was never pressed.',
  'Here lies a deck with forty-two appendix slides.',
  'Died as they lived: in a breakout room.',
  'Never found the 4th floor of E62.',
  'Synergized one too many times.',
  'Their slide titles were full sentences.',
  'Gone to that great C-Function in the sky.',
  'Out of office, permanently.',
];

export const WEATHER = {
  fall: ['crisp', 'sunny', 'drizzly', 'windy off the Charles'],
  winter: ['freezing', 'snowing', 'icy on Mass Ave', 'grey and grim'],
  spring: ['muddy', 'mild', 'pollen-heavy', 'surprisingly nice'],
  summer: ['humid', 'hot', 'thundery', 'perfect sailing weather'],
};

// End-of-game titles, by score.
export const TITLES = [
  { min: 0, label: 'Greenhorn' },
  { min: 5000, label: 'Core Team Survivor' },
  { min: 10000, label: 'Certified Sloanie' },
  { min: 16000, label: 'Sloan Senate Legend' },
  { min: 24000, label: 'Trail Guide' },
];

// Random events. `weight(s)` says how likely the event is given the state (0 = impossible);
// `run(s, h)` changes the state and returns the line shown to the player. `h` holds helpers from engine.js.
export const EVENTS = [
  { id: 'coldcall', weight: () => 3,
    run: (s, h) => { const m = h.pick(h.alive(s)); h.health(m, -8); s.grades = h.clamp(s.grades - 3);
      return `${m.name} was cold-called in Finance with the reading unopened. Silence. Long silence.`; } },
  { id: 'laptop', weight: () => 3,
    run: (s, h) => {
      if (s.chargers > 0) { s.chargers--; return 'A laptop died the night before the deliverable. You used a spare charger.'; }
      s.grades = h.clamp(s.grades - 6); h.all(s, -4);
      return 'A laptop died the night before the deliverable, and you have no spare charger. The team rebuilt the deck from memory.'; } },
  { id: 'snow', weight: (s) => (seasonOf(s) === 'winter' ? 6 : 0),
    run: (s, h) => { h.all(s, -5); return 'A snowstorm buried Mass Ave. Class went on Zoom; your will to live did not.'; } },
  { id: 'charlie', weight: (s) => (s.fares > 0 ? 2 : 0),
    run: (s) => { const lost = Math.min(s.fares, 5); s.fares -= lost; return `Someone lost their Charlie Card on the Red Line. You lost ${lost} fares.`; } },
  { id: 'flu', weight: () => 2,
    run: (s, h) => { const m = h.pick(h.alive(s)); h.sicken(m, 'the Sloan flu'); return `${m.name} has the Sloan flu. Half the class has it. The other half is lying.`; } },
  { id: 'pizza', weight: () => 3,
    run: (s) => { s.food += 15; return 'Leftover pizza from a club event! You grabbed 15 meals worth of slices.'; } },
  { id: 'fomo', weight: () => 2,
    run: (s, h) => { h.all(s, -3); return "A classmate's startup just raised a $4M seed round. Your team is fine. Your team is totally fine."; } },
  { id: 'groupchat', weight: () => 2,
    run: (s, h) => { const m = h.pick(h.alive(s)); h.health(m, -6); return `The cohort group chat hit 400 unread messages about a ski-trip bus. ${m.name} muted it too late.`; } },
  { id: 'cfunction', weight: () => 3,
    run: (s, h) => { s.network = h.clamp(s.network + 5); h.all(s, 2); return 'Thursday C-Function! Free drinks, new friends, mild regret on Friday.'; } },
  { id: 'spill', weight: (s) => (s.outfits > 0 ? 2 : 0),
    run: (s) => { s.outfits--; return 'Cold brew, white shirt, crowded elevator. You lost an outfit.'; } },
  { id: 'freeloader', weight: (s) => (aliveCount(s) > 2 ? 2 : 0),
    run: (s, h) => { const m = h.pick(h.alive(s).filter((x) => !x.player)) || h.pick(h.alive(s)); h.health(m, -10);
      return `${m.name} did the whole team project alone while someone "handled the formatting."`; } },
  { id: 'prof', weight: () => 2,
    run: (s, h) => { s.grades = h.clamp(s.grades + 5); return 'A professor said your comment in class was "a really interesting point." You will be dining out on this for weeks.'; } },
  { id: 'alumni', weight: () => 2,
    run: (s, h) => { s.network = h.clamp(s.network + 6); return 'An alum replied to your cold LinkedIn message. They want to "hop on a quick call."'; } },
  { id: 'rent', weight: () => 2,
    run: (s) => { s.cash -= 600; return 'Your landlord "discovered" a broker fee. You paid $600.'; } },
  { id: 'reimburse', weight: () => 2,
    run: (s) => { s.cash += 400; return 'A club finally reimbursed you for last semester\'s event. +$400.'; } },
  { id: 'mice', weight: (s) => (s.food > 20 ? 2 : 0),
    run: (s) => { const lost = Math.min(s.food, 12); s.food -= lost; return `A mouse got into the team pantry. You lost ${lost} meals.`; } },
  { id: 'gym', weight: () => 2,
    run: (s, h) => { const m = h.pick(h.alive(s)); h.health(m, 10); h.cure(m); return `${m.name} went to the Z Center gym. Twice! They feel incredible.`; } },
  { id: 'sailing', weight: (s) => (seasonOf(s) === 'summer' || seasonOf(s) === 'fall' ? 2 : 0),
    run: (s, h) => { h.all(s, 6); return 'The team went sailing on the Charles. Nobody capsized. Morale is up.'; } },
  { id: 'imposter', weight: () => 2,
    run: (s, h) => { const m = h.pick(h.alive(s)); h.sicken(m, 'imposter syndrome'); return `${m.name} sat next to a Fulbright scholar and an Olympic rower. Imposter syndrome has set in.`; } },
  { id: 'harvard', weight: () => 1,
    run: (s, h) => { s.network = h.clamp(s.network + 3); return 'You went to a party at HBS. You can confirm it was a party at HBS.'; } },
  { id: 'wrongroom', weight: () => 1,
    run: (s, h) => { h.all(s, -1); return 'Your team spent twenty minutes looking for room E62-276. It does not exist. It never existed.'; } },
  { id: 'coop', weight: () => 1,
    run: (s) => { s.cash -= 120; return 'You "just stopped by" The COOP and left with $120 of MIT merch.'; } },
  { id: 'dunkin', weight: () => 2,
    run: (s) => { s.food += 8; return 'A recruiter brought two boxes of Dunkin\' to a coffee chat. You took 8 meals worth. They noticed.'; } },
  { id: 'heater', weight: (s) => (seasonOf(s) === 'winter' ? 3 : 0),
    run: (s, h) => { const m = h.pick(h.alive(s)); h.health(m, -9); return `${m.name}'s radiator broke during a cold snap. The landlord said "spring."`; } },
  { id: 'case', weight: (s) => (s.week >= 23 && s.week < 30 ? 4 : 1),
    run: (s, h) => { const m = h.pick(h.alive(s)); h.sicken(m, 'case-interview elbow'); return `${m.name} did 40 practice case interviews this week. They now size every market they see.`; } },
  { id: 'eclub', weight: () => 1,
    run: (s, h) => { s.network = h.clamp(s.network + 4); s.cash -= 100; return 'You joined the E-Club, the AI Club, the Tech Club, and the Wine Club. Dues: $100.'; } },
  { id: 'cram', weight: () => 2,
    run: (s, h) => { s.grades = h.clamp(s.grades + 3); h.all(s, -2); return 'Your core team formed a 2 a.m. study group in the Sloan library. Grades up, eyelids down.'; } },
  { id: 'wedding', weight: () => 1,
    run: (s, h) => { const m = h.pick(h.alive(s)); s.cash -= 450; h.health(m, 8);
      return `${m.name} flew to a classmate's wedding. Beautiful ceremony; $450 flight.`; } },
];

// weight() runs before an event is chosen, so it uses these small helpers instead of engine.js's.
export function termOf(week) { return [...TERMS].reverse().find((t) => week >= t.from) || TERMS[0]; }
export function seasonOf(s) { return termOf(s.week).season; }
function aliveCount(s) { return s.team.filter((m) => m.alive).length; }
