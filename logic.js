// Game rules only, no DOM. Classic script (not a module) so index.html also runs
// from file:// and inside a WKWebView. Node loads it through module.exports for tests.
'use strict';

const N = 8;

// Tuning knobs
const SHIFT_COST = 8;  // lines to clear before a shift is ready
const START_CHARGE = 3; // a run starts with the meter partly full, so the first shift comes early
const COMBO_GRACE = 3; // placements in a row without a clear that a combo survives
const COLORS = 7;
const RUBBLE = 7; // colour number of rubble, after the seven piece colours
const SWEEP_BONUS = 300; // for a clear that empties the board
const worldGoal = world => 8 + 2 * Math.min(world, 8); // lines to travel onward: 8, 10, 12, ...
const CRUMB = 2;         // reaching a world washes away groups of this many tiles or fewer
const SPECIAL_RATE = 0.2;
const EASY_MOVES = 30;   // early placements deal mostly small pieces
const GIFT_TILES = 12;   // on a board this empty, a trio that can sweep it is dealt with chance GIFT_RATE
const GIFT_RATE = 0.75;
const LATE = 6;          // after this many worlds more rubble is allowed on the board
const FROZEN_WORLD = 4;  // from here on some rubble is frozen: the first clear only cracks it
const FROZEN_SHARE = 0.35;
const FUSE_WORLD = 6;    // from here on one or more pieces of rubble carry a burning fuse
const FUSE_MOVES = 12;   // moves until it goes off and throws rubble around itself
const FUSE_POINTS = 50;  // for clearing it in time
// Rubber band: a crowded board is dealt kinder pieces, so runs rarely end by bad luck alone.
const LUCKY_MOVES = 30;  // see canBreak
const CALM_TILES = 18;   // no help up to this many tiles
const PANIC_TILES = 42;  // full help from here on
const HELP_FADE = 0.5;  // per world, help shrinks by this much
const RUBBLE_WORLD = 2;  // from this many worlds on, arriving drops grey rubble on the board
const RUBBLE_STEP = 4;   // more tiles of rubble with every further world
const RUBBLE_FILL = 38;  // rubble stops once this many of the 64 cells are taken, so arriving never ends a run. Rises after LATE worlds
const FADE = 0.5;       // per world, gifts and the search for playable trios shrink by this much

// Special tiles. Each one is also a perk, and shows up only once that perk is owned.
const KINDS = ['bomb', 'rocket', 'prism', 'bolt'];

// One perk is picked on arriving in each world. The number is how many times it can be taken in a run.
const PERKS = {
  bomb: 2,   // bomb tiles; level 2 blasts two tiles far
  rocket: 1, prism: 1, bolt: 1,
  quick: 3,  // shift needs one line fewer
  steady: 2, // combo survives one more empty move
  nimble: 2, // fewer big pieces
  lucky: 2,  // more special tiles, offered once one kind is owned
  twin: 2,   // clearing 2 or more lines at once scores more
  reroll: 2, // swap the pieces in hand, once per level and run
  pocket: 1, // a fourth slot that stores one piece
  broom: 2,  // arriving washes away bigger crumbs
  after: 1,  // lines cleared by a shift refill the meter
  wind: 1,   // second wind: once per run, clears the three fullest rows when nothing else helps
};
const POCKET = 3; // slot number of the pocket, after the three pieces in hand

const DIRS = { up: [-1, 0], down: [1, 0], left: [0, -1], right: [0, 1] };

const SHAPES = [
  '1', '11', '111', '1111', '11111',
  '11/11', '111/111', '111/111/111',
  '11/10', '111/100/100', '111/100', '111/001', '111/010', '110/011', '011/110',
].map(s => s.split('/').flatMap((row, r) => [...row].flatMap((x, c) => (x === '1' ? [[r, c]] : []))));

function rotate(cells) {
  const h = Math.max(...cells.map(([r]) => r));
  return cells.map(([r, c]) => [c, h - r]);
}

const TURNED = [...new Map(SHAPES.flatMap(shape => {
  const all = [shape];
  for (let i = 0; i < 3; i++) all.push(rotate(all.at(-1)));
  return all.map(cells => [JSON.stringify([...cells].sort()), cells]);
})).values()];

// world counts from 0. A piece may carry one special tile: { at: index into cells, kind, big }.
// Difficulty is never shown to the player, it only creeps up: chance to put a piece back and draw again,
// first for small pieces, later for four-tile ones too.
const tooSmall = (size, world) => (size < 4 ? Math.min(0.85, 0.2 * world) : size === 4 ? Math.min(0.7, Math.max(0, 0.09 * (world - 2))) : 0);
// Lines are worth more in later worlds, equally unannounced.
const worldValue = world => 1 + 0.25 * world;

function randomPiece({ rand, world, perks }, easy = false, help = 0) {
  let cells = SHAPES[Math.floor(rand() * SHAPES.length)];
  while (easy && cells.length > 4 && rand() < 0.9) cells = SHAPES[Math.floor(rand() * SHAPES.length)];
  while (!easy && rand() < tooSmall(cells.length, world) * (1 - help)) cells = SHAPES[Math.floor(rand() * SHAPES.length)];
  while (cells.length > 4 && rand() < help) cells = SHAPES[Math.floor(rand() * SHAPES.length)];
  while (perks.nimble && cells.length > 4 && rand() < 0.35 * perks.nimble) cells = SHAPES[Math.floor(rand() * SHAPES.length)];
  for (let k = Math.floor(rand() * 4); k > 0; k--) cells = rotate(cells);
  const piece = { cells, color: Math.floor(rand() * COLORS) };
  const kinds = KINDS.filter(k => perks[k]);
  if (kinds.length && rand() < SPECIAL_RATE * (0.75 + 0.25 * kinds.length) * 1.6 ** (perks.lucky || 0)) {
    addSpecial(piece, kinds[Math.floor(rand() * kinds.length)], perks, rand);
  }
  return piece;
}

function addSpecial(piece, kind, perks, rand) {
  piece.special = { at: Math.floor(rand() * piece.cells.length), kind, big: kind === 'bomb' && perks.bomb > 1 };
}

// board: 64 entries, each null or a tile { id, color, kind?, big?, frozen?, fuse? }. Tiles placed together share an id.

function fits(board, cells, r, c) {
  return cells.every(([dr, dc]) => {
    const y = r + dr, x = c + dc;
    return y >= 0 && x >= 0 && y < N && x < N && !board[y * N + x];
  });
}

function positions(board, cells) {
  const out = [];
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (fits(board, cells, r, c)) out.push([r, c]);
  return out;
}

// Tiles a special tile takes with it when it is cleared.
function blastArea(board, k) {
  const r = Math.floor(k / N), c = k % N, { kind, color, big } = board[k], far = big ? 2 : 1;
  const near = { bomb: (y, x) => Math.abs(y - r) <= far && Math.abs(x - c) <= far,
    rocket: (y, x) => y === r || x === c,
    prism: (y, x, tile) => tile.color === color,
    bolt: () => false }[kind];
  return [...board.keys()].filter(j => board[j] && j !== k && near(Math.floor(j / N), j % N, board[j]));
}

// Empties every full row and column of `board` in place. Rows and columns count together.
// Special tiles caught in a clear go off, and can set off others.
function clearLines(board) {
  const hit = new Set(), full = [];
  for (let i = 0; i < N; i++) {
    const row = [], col = [];
    for (let j = 0; j < N; j++) { row.push(i * N + j); col.push(j * N + i); }
    if (row.every(k => board[k])) full.push({ row: true, at: i, line: row });
    if (col.every(k => board[k])) full.push({ row: false, at: i, line: col });
  }
  full.forEach(f => f.line.forEach(k => hit.add(k)));
  const inLines = hit.size, blasts = [];
  for (const k of hit) { // a Set also visits what is added while looping, so blasts chain
    if (!board[k].kind) continue;
    const cells = blastArea(board, k);
    blasts.push({ kind: board[k].kind, big: board[k].big, at: k, cells });
    cells.forEach(j => hit.add(j));
  }
  const cleared = [...hit].filter(k => !board[k].frozen).map(k => board[k]);
  const cracked = [...hit].filter(k => board[k].frozen);
  hit.forEach(k => { board[k] = board[k].frozen ? { ...board[k], frozen: false } : null; });
  return {
    lines: full.length, full, blasts, cleared, cracked, hit,
    extra: hit.size - inLines, bolt: blasts.some(b => b.kind === 'bolt'),
    sweep: full.length > 0 && board.every(t => !t),
  };
}

function withPiece(board, piece, r, c, id) {
  const next = board.slice();
  piece.cells.forEach(([dr, dc], i) => {
    const tile = next[(r + dr) * N + c + dc] = { id, color: piece.color };
    if (piece.special?.at === i) { tile.kind = piece.special.kind; tile.big = piece.special.big; }
  });
  return next;
}

// Grows fast on purpose: more lines at once and a longer combo multiply each other.
const linePoints = (res, times, twin = 0) => 10 * res.lines * res.lines * times * (res.lines > 1 ? 1 + twin : 1) + 5 * res.extra + (res.sweep ? SWEEP_BONUS : 0);

// True if the pieces can all be placed in some order, counting lines cleared on the way.
function solvable(board, pieces) {
  if (!pieces.length) return true;
  return pieces.some((p, i) => positions(board, p.cells).some(([r, c]) => {
    const next = withPiece(board, p, r, c, -1);
    clearLines(next);
    return solvable(next, pieces.filter((_, j) => j !== i));
  }));
}

// Up to three shapes that exactly fill `gaps`, or null.
function cover(gaps, rand, left = 3) {
  if (!gaps.size) return [];
  if (!left) return null;
  const first = Math.min(...gaps), start = Math.floor(rand() * TURNED.length);
  for (let i = 0; i < TURNED.length; i++) {
    const cells = TURNED[(start + i) % TURNED.length];
    for (const [r0, c0] of cells) {
      const r = Math.floor(first / N) - r0, c = (first % N) - c0;
      if (!cells.every(([y, x]) => c + x >= 0 && c + x < N && gaps.has((r + y) * N + c + x))) continue;
      const rest = new Set(gaps);
      cells.forEach(([y, x]) => rest.delete((r + y) * N + c + x));
      const more = cover(rest, rand, left - 1);
      if (more) return [cells, ...more];
    }
  }
  return null;
}

// A trio that can empty a nearly empty board: it completes one or two neighbouring lines holding every tile.
function gift(g) {
  const { board, rand } = g;
  const tiles = [...board.keys()].filter(k => board[k]), bands = [];
  if (tiles.length > GIFT_TILES) return null;
  for (const line of [k => Math.floor(k / N), k => k % N]) {
    for (const wide of [1, 2]) for (let at = 0; at + wide <= N; at++) {
      const inside = k => line(k) >= at && line(k) < at + wide;
      if (tiles.every(inside)) bands.push([...board.keys()].filter(k => inside(k) && !board[k]));
    }
  }
  while (bands.length) {
    const [gaps] = bands.splice(Math.floor(rand() * bands.length), 1), found = cover(new Set(gaps), rand);
    if (!found) continue;
    const hand = [0, 1, 2].map(i => ({ ...randomPiece(g, true), ...(found[i] && { cells: found[i] }) }));
    hand.forEach(p => { if (p.special?.at >= p.cells.length) delete p.special; });
    return hand.sort(() => rand() - 0.5);
  }
  return null;
}

const helpFor = g => {
  const tiles = g.board.filter(Boolean).length;
  return Math.max(0, Math.min(1, (tiles - CALM_TILES) / (PANIC_TILES - CALM_TILES))) * HELP_FADE ** g.world;
};
const clearsNow = (board, p) => positions(board, p.cells).some(([r, c]) => clearLines(withPiece(board, p, r, c, -1)).lines);

// `slots` says which of the three places get a piece. The others stay empty.
function deal(g, slots = [true, true, true]) {
  const full = slots.every(Boolean), easy = g.placed < EASY_MOVES, help = helpFor(g);
  const wantsClear = g.rand() < help; // hold out for a trio with a piece that clears something at once
  let hand = full && g.rand() < GIFT_RATE * FADE ** g.world ? gift(g) : null;
  if (hand) return hand;
  // ponytail: rejection sampling. On a nearly dead board no trio may work, then the last draw stands.
  for (let tries = 0; tries < Math.max(2, 40 * FADE ** (2 * g.world), 40 * help); tries++) {
    hand = slots.map(on => (on ? randomPiece(g, easy, help) : null));
    const pieces = hand.filter(Boolean);
    if ((!wantsClear || pieces.some(p => clearsNow(g.board, p))) && solvable(g.board, pieces)) break;
  }
  return hand;
}

function newGame(rand = Math.random, world = 0) {
  const g = {
    board: Array(N * N).fill(null), hand: [], pocket: null, perks: {}, rerolls: 0, windUsed: false, breakUsed: false,
    score: 0, combo: 0, misses: 0, charge: START_CHARGE, placed: 0, world, worldLines: 0, nextId: 1, rand,
  };
  g.hand = deal(g);
  return g;
}

// ---------- Perks ----------

const shiftCost = g => SHIFT_COST - (g.perks.quick || 0);
const boltCharge = g => Math.ceil(shiftCost(g) / 2); // a full refill made endless shifts
const comboGrace = g => COMBO_GRACE + (g.perks.steady || 0);

// Three different perks to choose from. The first choice of a run always includes a special tile.
function offerPerks(g) {
  const special = KINDS.some(k => g.perks[k]);
  const pool = Object.keys(PERKS).filter(id => (g.perks[id] || 0) < PERKS[id] && (id !== 'lucky' || special));
  const picks = [];
  if (!special) picks.push(...pool.splice(Math.floor(g.rand() * KINDS.length), 1));
  while (pool.length && picks.length < 3) picks.push(...pool.splice(Math.floor(g.rand() * pool.length), 1));
  return picks.sort(() => g.rand() - 0.5);
}

function takePerk(g, id) {
  if (!((g.perks[id] || 0) < PERKS[id])) return false;
  g.perks[id] = (g.perks[id] || 0) + 1;
  if (id === 'reroll') g.rerolls++;
  if (id === 'quick') g.charge = Math.min(g.charge, shiftCost(g));
  const piece = KINDS.includes(id) && g.hand.find(p => p && !p.special);
  if (piece) addSpecial(piece, id, g.perks, g.rand); // the new tile is in your hand right away
  return true;
}

// Swaps the pieces still in hand for new ones.
function reroll(g) {
  if (!g.rerolls) return false;
  g.rerolls--;
  g.hand = deal(g, g.hand.map(Boolean));
  return true;
}

const slotPiece = (g, i) => (i === POCKET ? g.pocket : g.hand[i]);

// Moves hand piece i into the pocket, swapping with what is there. The last piece in hand cannot be
// stored in an empty pocket: that would bring a new hand for free, and simulated runs never ended.
const canStash = (g, i) => Boolean(g.perks.pocket && g.hand[i] && (g.pocket || g.hand.filter(Boolean).length > 1));
function stash(g, i) {
  if (!canStash(g, i)) return false;
  [g.pocket, g.hand[i]] = [g.hand[i], g.pocket];
  return true;
}

// Getting stuck this early is bad luck, so every run forgives it once, without any perk.
const canBreak = g => !g.breakUsed && g.placed < LUCKY_MOVES;
const canRescue = g => canBreak(g) || Boolean(g.perks.wind && !g.windUsed);

// Empties the three fullest rows. Returns { steps, lucky } for the animation, or null.
function secondWind(g) {
  if (!canRescue(g)) return null;
  const lucky = canBreak(g);
  if (lucky) g.breakUsed = true; else g.windUsed = true;
  const count = r => g.board.slice(r * N, r * N + N).filter(Boolean).length;
  const rows = [...Array(N).keys()].sort((a, b) => count(b) - count(a)).slice(0, 3);
  const board = g.board.slice(), full = rows.map(at => ({ row: true, at }));
  const keys = rows.flatMap(r => [...Array(N).keys()].map(c => r * N + c)).filter(k => board[k]);
  g.board = g.board.map((tile, k) => (keys.includes(k) ? null : tile));
  return { steps: [{ board, cleared: keys.map(k => board[k]), full, blasts: [], cracked: [] }], lucky };
}

// The very first game opens one drop away from a triple clear on an emptied board.
function firstGame(rand = Math.random) {
  const g = newGame(rand);
  for (let r = 3; r < 6; r++) for (let c = 0; c < N; c++) {
    if (c < 2) g.board[r * N + c] = { id: 'left', color: 0 };
    if (c === 2 || c === 6) g.board[r * N + c] = { id: c, color: 2 };
    if (c === 7) g.board[r * N + c] = { id: 'right', color: 0 };
  }
  g.hand = [null, { cells: SHAPES.find(s => s.length === 9), color: 4 }, null];
  return g;
}

// Counts lines toward the next world. An emptied board travels at once.
// Returns null, or { step, bonus, offers } where step holds the crumbs washed away on arrival.
function travel(g, lines, sweep) {
  g.worldLines += lines;
  if (!sweep && g.worldLines < worldGoal(g.world)) return null;
  g.world++;
  g.worldLines = 0;
  const before = g.board.slice(), crumbs = groups(g.board).filter(list => list.length <= CRUMB + 2 * (g.perks.broom || 0)).flat();
  crumbs.forEach(t => { g.board[t.r * N + t.c] = null; });
  const landed = [];
  let rubble = sweep || g.world < RUBBLE_WORLD ? 0 : // a clean sweep earns a clean arrival
    Math.max(0, Math.min(RUBBLE_FILL + 3 * Math.max(0, g.world - LATE) - g.board.filter(Boolean).length, 2 + Math.round(RUBBLE_STEP * (g.world - RUBBLE_WORLD))));
  const free = [...g.board.keys()].filter(k => !g.board[k]);
  while (rubble > 0 && free.length) {
    const [k] = free.splice(Math.floor(g.rand() * free.length), 1);
    g.board[k] = { id: `rubble${g.nextId++}`, color: RUBBLE };
    if (clearLines(g.board.slice()).lines) { g.board[k] = null; continue; } // never fills a line by itself
    landed.push(g.board[k]);
    rubble--;
  }
  const fuses = g.world < FUSE_WORLD ? 0 : Math.min(3, 1 + Math.floor((g.world - FUSE_WORLD) / 3));
  const frozen = g.world < FROZEN_WORLD ? 0 : Math.ceil(landed.length * FROZEN_SHARE);
  landed.slice(0, fuses).forEach(tile => { tile.fuse = FUSE_MOVES; });
  landed.slice(fuses, fuses + frozen).forEach(tile => { tile.frozen = true; });
  const bonus = 100 * g.world;
  g.score += bonus;
  return { offers: offerPerks(g), step: { board: before, cleared: crumbs.map(t => t.tile), full: [], blasts: [], cracked: [] }, bonus };
}

// Burns every fuse one move down. One that runs out throws rubble into the empty cells around it.
// Returns the cells that went off.
function burnFuses(g) {
  const blown = [];
  g.board.forEach((tile, k) => {
    if (!tile?.fuse || --tile.fuse) return;
    blown.push(k);
    const r = Math.floor(k / N), c = k % N;
    for (let y = Math.max(0, r - 1); y <= Math.min(N - 1, r + 1); y++) for (let x = Math.max(0, c - 1); x <= Math.min(N - 1, c + 1); x++) {
      const at = y * N + x;
      if (g.board[at]) continue;
      g.board[at] = { id: `rubble${g.nextId++}`, color: RUBBLE };
      if (clearLines(g.board.slice()).lines) g.board[at] = null;
    }
  });
  return blown;
}

// Returns { steps, lines, points, sweep, blown, arrival } or null if the piece does not fit there.
// A step is { board, cleared, full, blasts }: the board before its cleared tiles disappear, for animation.
function place(g, i, r, c) {
  const piece = slotPiece(g, i);
  if (!piece || !fits(g.board, piece.cells, r, c)) return null;
  g.board = withPiece(g.board, piece, r, c, g.nextId++);
  if (i === POCKET) g.pocket = null; else g.hand[i] = null;
  const before = g.board.slice();
  const res = clearLines(g.board), { lines, sweep } = res;
  g.placed++;
  const times = 1 + g.combo;
  if (lines) {
    g.combo += lines; // a double feeds the combo twice
    g.misses = 0;
    g.charge = Math.min(shiftCost(g), g.charge + lines + (res.bolt ? boltCharge(g) : 0));
  } else if (++g.misses > comboGrace(g)) {
    g.combo = 0;
  }
  const points = piece.cells.length + FUSE_POINTS * res.cleared.filter(t => t.fuse).length
    + (lines ? Math.round(linePoints(res, times, g.perks.twin) * worldValue(g.world)) : 0);
  g.score += points;
  const blown = burnFuses(g);
  const arrival = travel(g, lines, sweep);
  if (g.hand.every(p => !p)) g.hand = deal(g);
  return { steps: [{ board: before, ...res }], lines, points, sweep, blown, arrival };
}

// Groups of touching tiles that share an id. A piece cut in two by a clear becomes two groups.
function groups(board) {
  const seen = new Set(), out = [];
  for (let k = 0; k < N * N; k++) {
    if (!board[k] || seen.has(k)) continue;
    const group = [], todo = [k];
    seen.add(k);
    while (todo.length) {
      const at = todo.pop(), r = Math.floor(at / N), c = at % N;
      group.push({ r, c, tile: board[at] });
      for (const [dr, dc] of Object.values(DIRS)) {
        const y = r + dr, x = c + dc, to = y * N + x;
        if (y < 0 || x < 0 || y >= N || x >= N || seen.has(to)) continue;
        if (board[to] && board[to].id === board[at].id) { seen.add(to); todo.push(to); }
      }
    }
    out.push(group);
  }
  return out;
}

// Slides every group as one rigid block until a wall or another block stops it.
function slide(board, [dr, dc]) {
  const all = groups(board);
  for (;;) {
    const owner = new Map();
    all.forEach(g => g.forEach(t => owner.set(t.r * N + t.c, g)));
    const stuck = new Set();
    for (let grew = true; grew;) {
      grew = false;
      for (const g of all) {
        if (stuck.has(g)) continue;
        const blocked = g.some(t => {
          const y = t.r + dr, x = t.c + dc;
          return y < 0 || x < 0 || y >= N || x >= N || stuck.has(owner.get(y * N + x));
        });
        if (blocked) { stuck.add(g); grew = true; }
      }
    }
    if (stuck.size === all.length) break;
    for (const g of all) if (!stuck.has(g)) g.forEach(t => { t.r += dr; t.c += dc; });
  }
  const next = Array(N * N).fill(null);
  all.forEach(g => g.forEach(t => { next[t.r * N + t.c] = t.tile; }));
  return next;
}

// Pure, so the UI can preview it. Slides, clears, and slides again while lines keep clearing.
function shiftBoard(board, dir, twin = 0) {
  const steps = [];
  let lines = 0, points = 0, now = board, moved = false, sweep = false, bolt = false;
  for (let chain = 1; ; chain++) {
    const next = slide(now, DIRS[dir]);
    if (chain === 1) moved = next.some((t, k) => t !== board[k]);
    const before = next.slice();
    const res = clearLines(next);
    steps.push({ board: before, after: next, ...res });
    now = next;
    if (!res.lines) break;
    lines += res.lines;
    points += linePoints(res, chain, twin);
    sweep = res.sweep;
    bolt ||= res.bolt;
  }
  return { steps, lines, points, moved, sweep, bolt, board: now };
}

// Spends the full meter. Lines cleared by a shift score but do not refill the meter,
// otherwise one shift could pay for the next. A bolt tile still adds to it.
function shift(g, dir) {
  if (g.charge < shiftCost(g)) return null;
  const res = shiftBoard(g.board, dir, g.perks.twin);
  if (!res.moved) return null;
  g.board = res.board;
  res.points = Math.round(res.points * worldValue(g.world));
  g.score += res.points;
  g.charge = Math.min(shiftCost(g), (res.bolt ? boltCharge(g) : 0) + (g.perks.after ? res.lines : 0));
  res.arrival = travel(g, res.lines, res.sweep);
  return res;
}

const pieceFits = g => [...g.hand, g.pocket].some(p => p && positions(g.board, p.cells).length);
const canShift = g => g.charge >= shiftCost(g) && Object.keys(DIRS).some(d => shiftBoard(g.board, d).moved);
// Nothing the player can do. A second wind may still save the run.
const isStuck = g => !pieceFits(g) && !canShift(g) && !g.rerolls;
const isOver = g => isStuck(g) && !canRescue(g);

if (typeof module !== 'undefined') {
  module.exports = {
    N, SHIFT_COST, COMBO_GRACE, SWEEP_BONUS, FUSE_MOVES, FUSE_POINTS, worldGoal, worldValue, KINDS, PERKS, POCKET, DIRS, randomPiece, gift, firstGame,
    shiftCost, comboGrace, offerPerks, takePerk, reroll, stash, secondWind, canStash, isStuck, fits, positions, clearLines, solvable, slide, shiftBoard,
    newGame, place, shift, pieceFits, canShift, isOver,
  };
}
