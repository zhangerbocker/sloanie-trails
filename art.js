// Pixel art in the Apple II hi-res palette, drawn as crisp SVG rectangles.
// Sprites are text grids: each character is one pixel, '.' is transparent.

export const PALETTE = {
  K: '#000000', W: '#FFFFFF', G: '#14F53C', V: '#FF44FD', O: '#FF6A3C', B: '#14CFFD',
  g: '#0B7A1E', o: '#9A3A1A', b: '#0A6A88', w: '#8A8A8A', v: '#8A2288',
};

export const SPRITES = {
  student: [
    '..OOO..',
    '..WWW..',
    '..WWW..',
    '...W...',
    '.BBBBB.',
    'W.BBB.W',
    '..BBB..',
    '..b.b..',
    '..b.b..',
    '.WW.WW.',
  ],
  student2: [
    '..KKK..',
    '..WWW..',
    '..WWW..',
    '...W...',
    '.VVVVV.',
    'W.VVV.W',
    '..VVV..',
    '..b.b..',
    '.b...b.',
    'WW...WW',
  ],
  pizza: [
    'OOOOOOO',
    '.OVOVO.',
    '.OOOOO.',
    '..OVO..',
    '..OOO..',
    '...O...',
  ],
  bagel: [
    '.OOOO.',
    'OOooOO',
    'Oo..oO',
    'OOooOO',
    '.OOOO.',
  ],
  donuts: [
    'WWWWWWWW',
    'WVVWWVVW',
    'WVWVVWVW',
    'WWWWWWWW',
  ],
  pamphlet: [
    'BBBBBB',
    'BWWWWB',
    'BBBBBB',
    'BWWWBB',
    'BBBBBB',
    'BWWWWB',
    'BBBBBB',
  ],
  mug: [
    'WWWW.',
    'WOOWW',
    'WOOW.W',
    'WOOWW',
    'WWWW.',
  ],
  cap: [
    '..KKKKK..',
    'KKKKKKKKK',
    '...KKK..O',
    '...KKK..O',
  ],
};

// Turn a grid into SVG rects, merging horizontal runs to keep the markup small.
export function sprite(name, x, y, px = 1, recolor = {}) {
  const rows = SPRITES[name];
  let out = '';
  rows.forEach((row, j) => {
    let i = 0;
    while (i < row.length) {
      const c = row[i];
      if (c === '.') { i++; continue; }
      let n = 1;
      while (row[i + n] === c) n++;
      const fill = recolor[c] || PALETTE[c];
      out += `<rect x="${x + i * px}" y="${y + j * px}" width="${n * px}" height="${px}" fill="${fill}"/>`;
      i += n;
    }
  });
  return out;
}

// The art is drawn on a 160-unit stage, framed with extra sky and ground on both sides so it
// fills the wide monitor without getting taller: the frame runs from L to R (FW units wide).
// On phones, CSS crops the frame back to the 160-unit stage (see .scene in style.css).
const L = -50;
const R = 210;
const FW = R - L;
const VIEWBOX = (h) => `viewBox="${L} 0 ${FW} ${h}" preserveAspectRatio="xMidYMid slice"`;

const rect = (x, y, w, h, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${PALETTE[c] || c}"/>`;

// A pixelated half-disc (domes) or full disc (globes, disco balls).
function disc(cx, cy, r, c, half = false, step = 2) {
  let out = '';
  for (let y = -r; y <= (half ? 0 : r); y += step) {
    const w = Math.round(Math.sqrt(Math.max(0, r * r - y * y)) / step) * step;
    out += rect(cx - w, cy + y, w * 2, step, c);
  }
  return out;
}

function stars(seed, n, w = FW, h = 34) {
  let out = '';
  let t = seed;
  n = Math.round((n * w) / 160); // same density as on the 160-unit stage
  for (let i = 0; i < n; i++) {
    t = (t * 9301 + 49297) % 233280;
    const x = L + Math.floor((t / 233280) * w);
    t = (t * 9301 + 49297) % 233280;
    out += rect(x, Math.floor((t / 233280) * h), 1, 1, 'W');
  }
  return out;
}

const full = (y, h, c) => rect(L, y, FW, h, c);
const ground = (c = 'g') => full(56, 8, c) + full(56, 1, 'G');

function greatDome(x, y) {
  return disc(x, y, 18, 'w', true) + disc(x, y - 2, 14, 'W', true) +
    rect(x - 26, y, 52, 4, 'W') + rect(x - 24, y + 4, 48, 18, 'w') +
    [0, 1, 2, 3, 4, 5].map((i) => rect(x - 22 + i * 8, y + 5, 3, 16, 'W')).join('') +
    rect(x - 28, y + 21, 56, 3, 'W');
}

function building(x, y, w, h, c, win = 'O') {
  let out = rect(x, y, w, h, c);
  for (let j = y + 3; j < y + h - 4; j += 6)
    for (let i = x + 3; i < x + w - 3; i += 6) out += rect(i, j, 3, 3, win);
  return out;
}

function team(x, y, n = 5) {
  let out = '';
  for (let i = 0; i < n; i++) out += sprite(i % 2 ? 'student2' : 'student', x + i * 9, y);
  return out;
}

const SCENES = {
  dome: () => stars(3, 14) + greatDome(100, 32) + ground() + team(10, 46),
  pub: () => stars(5, 10) + building(40, 22, 80, 34, 'o', 'O') +
    rect(56, 14, 48, 9, 'K') + rect(56, 14, 48, 1, 'O') + rect(56, 22, 48, 1, 'O') +
    `<text x="80" y="21" text-anchor="middle" font-size="7" fill="${PALETTE.O}" font-family="monospace">MUDDY</text>` +
    rect(74, 42, 12, 14, 'K') + ground() + sprite('mug', 128, 44, 2),
  exam: () => full(0, 56, 'b') + disc(130, 16, 9, 'W') + rect(130, 9, 1, 7, 'K') + rect(130, 16, 5, 1, 'K') +
    rect(30, 36, 90, 4, 'O') + rect(34, 40, 3, 16, 'o') + rect(113, 40, 3, 16, 'o') +
    rect(50, 30, 16, 6, 'W') + rect(80, 30, 16, 6, 'W') + rect(52, 32, 10, 1, 'K') + rect(82, 32, 8, 1, 'K') +
    `<text x="72" y="22" text-anchor="middle" font-size="9" fill="${PALETTE.W}" font-family="monospace">15.401</text>` + ground('K'),
  ball: () => full(0, 56, 'K') + rect(80, 0, 1, 10, 'w') + disc(80, 15, 6, 'W') +
    [[40, 20, 'V'], [120, 18, 'B'], [60, 30, 'G'], [100, 28, 'O']].map(([x, y, c]) => rect(x, y, 2, 2, c)).join('') +
    sprite('student', 54, 44) + sprite('student2', 64, 44) + sprite('student', 90, 44) + sprite('student2', 100, 44) + ground('v'),
  plane: () => full(0, 56, 'b') + disc(30, 14, 6, 'O') +
    rect(60, 22, 50, 6, 'W') + rect(104, 16, 6, 8, 'W') + rect(78, 14, 10, 8, 'w') + rect(78, 28, 10, 8, 'w') +
    [64, 70, 76, 82, 88, 94].map((x) => rect(x, 23, 3, 2, 'B')).join('') + ground(),
  office: () => stars(8, 12) + building(20, 10, 34, 46, 'b', 'B') + building(62, 20, 36, 36, 'w', 'O') +
    building(106, 4, 32, 52, 'v', 'W') + ground('K') + sprite('student', 72, 46),
  globe: () => stars(11, 24, FW, 56) + disc(80, 30, 22, 'B') +
    rect(66, 18, 14, 8, 'G') + rect(70, 26, 8, 12, 'G') + rect(86, 30, 12, 8, 'G') + rect(90, 22, 6, 6, 'G'),
  stage: () => full(0, 56, 'K') + rect(L, 0, 30 - L, 56, 'v') + rect(130, 0, R - 130, 56, 'v') + full(0, 6, 'V') +
    `<polygon points="70,0 90,0 110,56 50,56" fill="${PALETTE.W}" opacity=".18"/>` +
    sprite('student2', 76, 44) + full(54, 2, 'O') + full(56, 8, 'o'),
  mountain: () => full(0, 56, 'b') +
    `<polygon points="10,56 60,10 110,56" fill="${PALETTE.w}"/><polygon points="44,25 60,10 76,25 68,22 60,27 52,22" fill="${PALETTE.W}"/>` +
    `<polygon points="70,56 115,18 160,56" fill="${PALETTE.W}"/>` +
    `<polygon points="-56,56 -28,34 0,56" fill="${PALETTE.w}"/><polygon points="150,56 184,28 218,56" fill="${PALETTE.w}"/>` +
    full(56, 8, 'W') + sprite('student', 120, 46),
  grad: (n) => stars(17, 10) + greatDome(80, 30) + full(54, 10, 'g') + full(54, 1, 'G') +
    sprite('cap', 16, 8, 2, { K: PALETTE.B }) + sprite('cap', 124, 14, 2, { K: PALETTE.V }) + team(80 - n * 4.5, 44, n),
};

export function scene(id, label = '', members = 5) {
  const draw = SCENES[id] || SCENES.dome;
  return `<svg class="scene" ${VIEWBOX(64)} shape-rendering="crispEdges" role="img" aria-label="${label}">${full(0, 64, 'K')}${draw(members)}</svg>`;
}

// The travel strip: the team walking along Mass Ave toward the dome, `progress` 0..1 along the trail.
export function trailStrip(progress, members = 5) {
  const x = 6 + Math.round(progress * 100);
  return `<svg class="scene strip" ${VIEWBOX(40)} shape-rendering="crispEdges" role="img" aria-label="Your team walking along Mass Ave">
    ${full(0, 40, 'K')}${stars(29, 8, FW, 18)}
    ${building(118, 8, 16, 24, 'w', 'O')}${building(136, 14, 18, 18, 'b', 'B')}${building(4, 16, 14, 16, 'o', 'O')}
    ${building(-44, 12, 18, 20, 'v', 'W')}${building(-20, 20, 14, 12, 'w', 'O')}${building(166, 4, 16, 28, 'o', 'O')}${building(188, 16, 18, 16, 'v', 'W')}
    ${full(32, 8, 'w')}${full(35, 1, 'O')}
    <g class="walkers">${team(x, 22, Math.max(1, members))}</g>
  </svg>`;
}

export function tombstone(name) {
  return `<svg class="scene" ${VIEWBOX(64)} shape-rendering="crispEdges" role="img" aria-label="A tombstone for ${name}">
    ${full(0, 64, 'K')}${stars(41, 16, FW, 40)}${disc(80, 22, 18, 'w', true)}${rect(62, 22, 36, 34, 'w')}
    ${rect(78, 12, 4, 16, 'W')}${rect(72, 17, 16, 4, 'W')}${ground()}
  </svg>`;
}
