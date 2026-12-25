// Drawing, input, effects and sound. Rules live in logic.js.
'use strict';
const $ = id => document.getElementById(id);
const boardEl = $('board'), handEl = $('hand'), cv = $('cv'), ctx = cv.getContext('2d');

// Feel knobs
const FLOAT = 0.9;      // cells between a finger and the lowest edge of the piece it drags
const GAIN = 1.3;       // on touch the piece climbs this much faster than the finger, so thumbs stay low. Sideways it stays right above the finger
const STICK = 0.22;     // cells another spot must be closer before the piece lets go of its spot, so a trembling thumb changes nothing
const SNUG = 0.8;       // share of a piece's outline that must touch something to earn praise
const SNAP = 0.95;      // cells a piece may be from a legal spot and still snap to it
const HAND_SCALE = 0.52;

// Address flags for testing: ?tour changes world on every line, ?world=7 starts in the 7th,
// ?full ignores the system's reduced motion setting
const flags = new URLSearchParams(location.search);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches && !flags.has('full');
document.body.classList.toggle('calm', calm);

const wait = ms => new Promise(done => setTimeout(done, ms));
const num = v => v.toLocaleString('vi-VN');
const DIR_TEXT = { up: 'lên', down: 'xuống', left: 'sang trái', right: 'sang phải' };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const vec = dir => (dir ? DIRS[dir] : [0, 0]);

// ---------- Game state and views ----------

let g, busy = false, over = 0;
let shown = [];           // groups on screen, see toGroups
let preview = null;       // groups while a dragged piece hovers over a legal spot
let drag = null, swipe = null, cursor = null;
let hand = [];            // where each hand piece is drawn: { x, y, k, tx, ty, tk }
const views = new Map();  // tile -> { fr, fc, r, c, t0, dur, land } for sliding and landing
let pops = [], beams = [], drops = [], waves = [], links = [], shake = null, lean = [0, 0];
let look = 0;             // world on screen
let morph = null;         // { to, t0 } while the next world spreads out from the board
let shownScore = 0, scoreGoal = 0, flying = 0; // the counter chases the goal, which waits for flying points to land
let sweeps = 0, praised = 0;

const load = key => { try { return localStorage.getItem(key); } catch { return null; } };
const save = (key, v) => { try { localStorage.setItem(key, v); } catch { /* private mode: just forget it */ } };
let best = Number(load('best')) || 0, muted = load('muted') === '1', bestAtStart = 0;
const seen = new Set((load('seen') || '').split(',').filter(name => WORLDS.some(w => w.name === name))); // worlds found so far

// ---------- Layout ----------

let dpr = 1, S = 40, OX = 0, OY = 0, trays = [];
const sprites = new Map(); // least recently used first
const MAX_SPRITES = 110;   // iOS Safari drops canvases once they use too much memory

function cached(key, make) {
  const hit = sprites.get(key) || make();
  sprites.delete(key);
  sprites.set(key, hit);
  if (sprites.size > MAX_SPRITES) {
    const [oldest, { img }] = sprites.entries().next().value;
    sprites.delete(oldest);
    img.width = 0; // frees the pixels right away
  }
  return hit;
}

function layout() {
  dpr = Math.min(3, devicePixelRatio || 1);
  cv.width = Math.round(innerWidth * dpr);
  cv.height = Math.round(innerHeight * dpr);
  const b = boardEl.getBoundingClientRect();
  S = Math.round((b.width / N) * dpr);
  OX = Math.round(b.x * dpr);
  OY = Math.round(b.y * dpr);
  sprites.clear();
  trays = [];
  paintScene($('scene'), look);
  placeHand();
  wake();
}

function placeHand(enter) {
  [...handEl.children].forEach((slot, i) => {
    const b = slot.getBoundingClientRect(), p = slotPiece(g, i);
    const x = (b.x + b.width / 2) * dpr, y = (b.y + b.height / 2) * dpr;
    const k = p ? Math.min(HAND_SCALE, (b.width * dpr * 0.86) / (size(p.cells)[1] * S)) : HAND_SCALE;
    if (enter || !hand[i]) hand[i] = { x, y: y + 90 * dpr, k: 0.1, delay: performance.now() + i * 70 };
    Object.assign(hand[i], { tx: x, ty: y, tk: k });
  });
}

const size = cells => [Math.max(...cells.map(([r]) => r)) + 1, Math.max(...cells.map(([, c]) => c)) + 1];

// ---------- Sprites ----------

const sprite = (cells, color, world) => cached(`${world}|${color}|${cells.join(';')}`, () => {
  const [h, w] = size(cells), pad = Math.ceil(S * 0.3), out = document.createElement('canvas');
  out.width = w * S + pad * 2;
  out.height = h * S + pad * 2;
  const x = out.getContext('2d');
  x.translate(pad, pad);
  WORLDS[world].body(x, cells, WORLDS[world].paint[color], S);
  for (const [r, c, kind] of cells) if (kind) badge(x, kind, (c + 0.5) * S, (r + 0.49) * S, S);
  return { img: out, w: w * S, h: h * S, pad };
});

// Cells of a hand piece, with the special tile marked the same way as on the board
const marked = p => p.cells.map((cell, i) => (p.special?.at === i ? [...cell, p.special.kind] : cell));

// Same sprite with a baked shadow for the piece in hand. Live shadowBlur every frame is slow on phones.
const lifted = (cells, color, world) => cached(`lifted|${world}|${color}|${cells.join(';')}`, () => {
  const sp = sprite(cells, color, world), pad = sp.pad + Math.ceil(S * 0.5), out = document.createElement('canvas');
  out.width = sp.w + pad * 2;
  out.height = sp.h + pad * 2;
  const x = out.getContext('2d');
  x.shadowColor = 'rgb(2 8 24 / .55)';
  x.shadowBlur = S * 0.3;
  x.shadowOffsetY = S * 0.28;
  x.drawImage(sp.img, pad - sp.pad, pad - sp.pad);
  return { ...sp, img: out, pad };
});

// A slab of ice over a frozen tile
const frost = () => cached('frost', () => {
  const out = document.createElement('canvas'), x = out.getContext('2d');
  out.width = out.height = S;
  const a = S * 0.04, w = S * 0.92;
  x.beginPath(); x.roundRect(a, a, w, w, S * 0.16);
  const fill = x.createLinearGradient(0, 0, S, S);
  fill.addColorStop(0, 'rgb(225 248 255 / .92)'); fill.addColorStop(0.5, 'rgb(130 210 255 / .55)'); fill.addColorStop(1, 'rgb(190 238 255 / .85)');
  x.fillStyle = fill; x.fill();
  x.lineWidth = S * 0.06; x.strokeStyle = '#FFFFFF'; x.stroke();
  x.save(); x.clip();
  poly(x, [[S * 0.1, S * 0.62], [S * 0.62, S * 0.1], [S * 0.76, S * 0.1], [S * 0.1, S * 0.76]], 'rgb(255 255 255 / .65)');
  x.restore();
  x.translate(S * 0.56, S * 0.56); x.lineWidth = S * 0.05; x.lineCap = 'round'; x.strokeStyle = '#2C86D6';
  x.beginPath();
  for (let i = 0; i < 6; i++) { x.moveTo(0, 0); x.lineTo(0, -S * 0.23); x.moveTo(-S * 0.06, -S * 0.2); x.lineTo(0, -S * 0.13); x.lineTo(S * 0.06, -S * 0.2); x.rotate(Math.PI / 3); }
  x.stroke();
  return { img: out };
});

// Countdown on a tile with a burning fuse
const fuseBadge = left => cached(`fuse|${left}`, () => {
  const out = document.createElement('canvas'), x = out.getContext('2d'), m = S / 2, hot = left < 4;
  out.width = out.height = S;
  circle(x, m, m + S * 0.03, S * 0.42, 'rgb(0 0 0 / .4)');
  circle(x, m, m, S * 0.42, '#FFFFFF');
  circle(x, m, m, S * 0.36, hot ? '#E8122E' : '#2A1530');
  x.beginPath(); x.arc(m, m, S * 0.39, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * left) / FUSE_MOVES);
  x.strokeStyle = hot ? '#FFE03B' : '#FF7A1F'; x.lineWidth = S * 0.075; x.stroke();
  x.fillStyle = '#FFFFFF'; x.font = `900 ${S * 0.44}px ui-rounded, "Segoe UI", system-ui`; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(left, m, m + S * 0.03);
  return { img: out };
});

function stamp(sp, cx, cy, kx = 1, ky = kx, alpha = 1) {
  ctx.globalAlpha = alpha;
  const w = sp.img.width * kx, h = sp.img.height * ky;
  ctx.drawImage(sp.img, cx - w / 2, cy - h / 2, w, h);
  ctx.globalAlpha = 1;
}

function trayOf(world) {
  return (trays[world] ??= drawTray(WORLDS[world].tray));
}

function drawTray([frame, inside, shade, hole]) {
  const pad = Math.round(S * 0.18), out = document.createElement('canvas');
  out.width = out.height = N * S + pad * 2;
  const x = out.getContext('2d');
  const box = (a, b, w, h, r, fill) => { x.beginPath(); x.roundRect(a, b, w, h, r); x.fillStyle = fill; x.fill(); };
  box(0, 0, out.width, out.height, S * 0.42, frame);
  box(pad * 0.4, pad * 0.4, out.width - pad * 0.8, out.height - pad * 0.8, S * 0.34, inside);
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    const a = pad + c * S + S * 0.045, b = pad + r * S + S * 0.045, w = S * 0.91;
    box(a, b, w, w, S * 0.24, shade);
    box(a, b + S * 0.04, w, w - S * 0.04, S * 0.24, hole);
  }
  return { img: out, pad };
}

// Board -> drawable groups. Each keeps its shape, colour and one tile to look up its view.
function toGroups(board) {
  return groups(board).map(list => {
    const r0 = Math.min(...list.map(t => t.r)), c0 = Math.min(...list.map(t => t.c));
    const cells = list.map(t => [t.r - r0, t.c - c0, ...(t.tile.kind ? [t.tile.kind] : [])]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    return { r0, c0, cells, tile: list[0].tile };
  }).sort((a, b) => a.r0 - b.r0);
}

// ---------- Worlds ----------

function paintScene(canvas, world) {
  const k = Math.min(2, dpr);
  canvas.width = Math.round(innerWidth * k);
  canvas.height = Math.round(innerHeight * k);
  const m = Math.min(canvas.width / 390, canvas.height / 760);
  WORLDS[world].scene(canvas.getContext('2d'), canvas.width, canvas.height, m);
}

function dress(world) { // everything outside the canvases
  document.body.style.setProperty('--deep', WORLDS[world].deep);
  document.body.style.setProperty('--mote', WORLDS[world].moteColor || '#22E6FF');
  $('motes').className = calm ? '' : WORLDS[world].mote;
}

// Which world comes next is a surprise: a shuffled deck, so none repeats until all have come up
let route = [];
function worldAt(n) {
  while (route.length <= n) {
    const deck = WORLDS.map((_, i) => i);
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    if (deck[0] === (route.at(-1) ?? look)) deck.push(deck.shift());
    route.push(...deck);
  }
  return route[n];
}

const foundText = () => `Đã tìm thấy ${seen.size}/${WORLDS.length} thế giới`;

function discover(world) { // true the first time a world is seen
  const { name } = WORLDS[world], isNew = !seen.has(name);
  seen.add(name);
  if (isNew) save('seen', [...seen].join(','));
  if (flags.has('tour')) g.worldLines = worldGoal(g.world) - 1;
  return isNew;
}

// How far the new world has spread from the middle of the board, in canvas pixels
const spread = t => (Math.max(0, t - morph.t0) / 850) ** 1.7 * Math.hypot(cv.width, cv.height) * 0.75;
const middle = () => [OX + (N * S) / 2, OY + (N * S) / 2];
function lookAt(t, x, y) {
  if (!morph) return look;
  const [mx, my] = middle();
  return Math.hypot(x - mx, y - my) < spread(t) ? morph.to : look;
}

async function arrive({ step, bonus, offers }) {
  busy = true;
  drawHud();
  await wait(party > performance.now() ? 1150 : 430); // let the clear, or the party, finish first
  const to = worldAt(g.world), isNew = discover(to);
  paintScene($('nextScene'), to);
  morph = { to, t0: performance.now() };
  wake(1700);
  sound.travel(to);
  burst(step, [N / 2, N / 2]);
  const tip = dropRubble(step.board);
  shown = toGroups(g.board);
  if (!calm) shake = { dir: [1, 0], amp: 0.14, t0: performance.now() };
  banner(WORLDS[to].name, isNew ? 'Thế giới mới!' : `+${bonus}`, tip || foundText());
  await wait(420);
  dress(to);
  $('worldName').textContent = WORLDS[to].name;
  await wait(700);
  look = to;
  morph = null;
  paintScene($('scene'), look);
  $('nextScene').width = 0;
  await wait(500);
  if (offers.length) {
    const had = Boolean(g.perks.pocket);
    takePerk(g, await choosePerk(offers));
    drawOwned();
    if (Boolean(g.perks.pocket) !== had) newHand(false);
  }
  busy = false;
}

// Fuses that ran out: a blast, and rubble flies into the cells around them
function explode(blown, before) {
  const t0 = performance.now() + 200;
  for (const k of blown) {
    const r = Math.floor(k / N), c = k % N;
    waves.push({ r, c, reach: 2.4, color: '#FF4B2E', t0 });
    g.board.forEach((tile, j) => {
      if (tile?.color === RUBBLE && !before.includes(tile)) views.set(tile, { fr: r, fc: c, r: Math.floor(j / N), c: j % N, t0, dur: 170, land: 0.14 });
    });
  }
  setTimeout(sound.bomb, 200);
  if (!calm) shake = { dir: [1, 0.5], amp: 0.2, t0 };
  drawHud('Bom nổ! Đá văng khắp nơi');
}

// Explains each kind of rubble the first time it turns up in a run
let told = new Set();
function rubbleTip() {
  const news = [['fuse', 'Có bom hẹn giờ! Xóa nó trước khi về 0'], ['frozen', 'Ô băng phải xóa hai lần mới vỡ'], ['', 'Đá vụn rơi xuống. Dọn sạch bảng lúc sang thì không bị']];
  const [kind, tip] = news.find(([key]) => !told.has(key) && (!key || g.board.some(t => t?.[key]))) || [];
  if (tip) told.add(kind);
  return tip;
}

// New grey tiles fall in from above. Returns what to tell the player about them, if anything.
function dropRubble(before) {
  let count = 0;
  g.board.forEach((tile, k) => {
    if (!tile || tile.color !== RUBBLE || before.includes(tile)) return;
    const r = Math.floor(k / N), c = k % N;
    views.set(tile, { fr: r - 9, fc: c, r, c, t0: performance.now() + 250 + count * 28, dur: 420, land: 0.12 });
    count++;
  });
  if (count) setTimeout(sound.land, 640);
  return count && rubbleTip();
}

function banner(title, sub, tip) {
  const el = $('banner');
  document.querySelectorAll('.pop').forEach(p => p.remove());
  $('bannerTitle').textContent = title;
  $('bannerSub').textContent = sub;
  $('bannerTip').textContent = tip;
  el.classList.remove('show');
  void el.offsetWidth; // restart the animation
  el.classList.add('show');
}

// ---------- Frame loop: sleeps when nothing moves ----------

let awake = 0, running = false, last = 0;
function wake(ms = 700) {
  awake = Math.max(awake, performance.now() + ms);
  if (running) return;
  running = true;
  last = performance.now();
  requestAnimationFrame(frame);
}

function groupAt(t, grp) {
  const v = views.get(grp.tile);
  let dr = 0, dc = 0, kx = 1, ky = 1;
  if (v) {
    const p = clamp((t - v.t0) / v.dur, 0, 1);
    dr = (v.fr - v.r) * (1 - p * p);
    dc = (v.fc - v.c) * (1 - p * p);
    const since = t - v.t0 - v.dur;
    if (v.land && since > 0 && since < 260) {
      const wob = Math.exp(-since / 80) * Math.cos(since / 32) * v.land;
      const side = Math.abs(v.fc - v.c) > Math.abs(v.fr - v.r);
      kx = 1 + (side ? -wob : wob);
      ky = 1 + (side ? wob : -wob);
    }
  }
  return { dr, dc, kx, ky };
}

function frame(t) {
  const dt = Math.min(50, t - last);
  last = t;
  const ease = rate => 1 - Math.exp(-dt / rate);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, cv.width, cv.height);
  ctx.imageSmoothingQuality = 'high';

  // Tray follows the finger during a swipe and kicks when jelly lands
  const [ly, lx] = vec(swipe?.dir).map(d => d * (swipe?.amount || 0) * S * 0.22);
  lean = [lean[0] + (ly - lean[0]) * ease(45), lean[1] + (lx - lean[1]) * ease(45)];
  let sx = lean[1], sy = lean[0];
  if (shake) {
    const age = t - shake.t0, a = shake.amp * S * Math.exp(-age / 90) * Math.cos(age / 24);
    sx += shake.dir[1] * a;
    sy += shake.dir[0] * a;
    if (age > 500) shake = null;
  }
  ctx.translate(OX + sx, OY + sy);
  const tray = trayOf(look);
  ctx.drawImage(tray.img, -tray.pad, -tray.pad);
  if (morph) {
    const [mx, my] = middle(), radius = spread(t), next = trayOf(morph.to);
    $('nextScene').style.clipPath = `circle(${radius / dpr}px at ${mx / dpr}px ${my / dpr}px)`;
    ctx.save();
    ctx.beginPath(); ctx.arc((N * S) / 2, (N * S) / 2, radius, 0, 7); ctx.clip();
    ctx.drawImage(next.img, -next.pad, -next.pad);
    ctx.restore();
  }

  for (const grp of preview?.groups || shown) {
    const grey = over && t > over + (N - grp.r0) * 55;
    const [h, w] = size(grp.cells), { dr, dc, kx, ky } = groupAt(t, grp);
    const x = (grp.c0 + dc + w / 2) * S, y = (grp.r0 + dr + h / 2) * S;
    const sp = sprite(grp.cells, grey ? GREY : grp.tile.color, lookAt(t, OX + x, OY + y));
    stamp(sp, x, y, kx, ky);
    if (grp.tile.frozen) stamp(frost(), x, y, kx, ky);
    if (grp.tile.fuse) stamp(fuseBadge(grp.tile.fuse), x, y, kx * (grp.tile.fuse < 4 && !calm ? 1.06 + 0.06 * Math.sin(t / 70) : 1));
    if (grp.tile.hit) { // these lines will clear
      ctx.globalCompositeOperation = 'lighter';
      stamp(sp, x, y, 1, 1, 0.22 + 0.16 * Math.sin(t / 90));
      ctx.globalCompositeOperation = 'source-over';
    }
  }
  if (preview?.ghost) {
    const { cells, color, at, ok } = preview.ghost, sp = sprite(cells, ok ? color : GREY, look);
    stamp(sp, at[1] * S + sp.w / 2, at[0] * S + sp.h / 2, 1, 1, ok ? 0.5 : 0.65);
  }

  if (preview?.hit) {
    drawNeon(t, preview.edges);
    if (Math.random() < dt / (calm ? 160 : 45)) glint(preview.hit[Math.floor(Math.random() * preview.hit.length)]);
  }
  if (t < party) drawNeon(t, BOARD_EDGES, Math.min(1, (party - t) / 400));
  drawBeams(t);
  drawPops(t);
  drawBlasts(t);

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  drawHandPieces(t, ease);
  drawDrops(dt);

  if (shownScore !== scoreGoal) {
    shownScore += (scoreGoal - shownScore) * ease(90);
    if (Math.abs(scoreGoal - shownScore) < 0.6) shownScore = scoreGoal;
    $('score').textContent = num(Math.round(shownScore));
    $('best').textContent = num(Math.max(bestAtStart, Math.round(shownScore)));
    awake = Math.max(awake, t + 100);
  }
  if (t < awake || drag || swipe || preview || morph || t < party || drops.length || pops.length || waves.length || links.length) requestAnimationFrame(frame);
  else running = false;
}

function drawHandPieces(t, ease) {
  const order = [0, 1, 2, POCKET].filter(i => i !== drag?.i);
  if (drag) order.push(drag.i);
  for (const i of order) {
    const p = slotPiece(g, i), v = hand[i];
    if (!p || !v || t < v.delay) continue;
    const held = drag?.i === i;
    if (held) { // glides out of its slot, then stays exactly with the finger
      drag.up = drag.up > 0.99 ? 1 : drag.up + (1 - drag.up) * ease(32);
      v.x = drag.from[0] + (drag.x - drag.from[0]) * drag.up;
      v.y = drag.from[1] + (drag.y - drag.from[1]) * drag.up;
    } else { v.x += (v.tx - v.x) * ease(60); v.y += (v.ty - v.y) * ease(60); }
    v.k += ((held ? 1 : v.tk) - v.k) * ease(held ? 35 : 70);
    const cells = marked(p), world = lookAt(t, v.x, v.y);
    if (held) stamp(lifted(cells, p.color, world), v.x, v.y, v.k);
    else stamp(sprite(cells, over ? GREY : p.color, world), v.x, v.y, v.k * (cursor?.i === i ? 1.18 : 1), undefined, p.dead && !over ? 0.4 : 1);
  }
}

// ---------- Effects ----------

let party = 0; // the board frame glows until this time

// Border lines of a set of board cells, as one path
function edgesOf(keys) {
  const has = new Set(keys), path = new Path2D();
  for (const k of has) {
    const r = Math.floor(k / N), c = k % N;
    if (r === 0 || !has.has(k - N)) { path.moveTo(c, r); path.lineTo(c + 1, r); }
    if (r === N - 1 || !has.has(k + N)) { path.moveTo(c, r + 1); path.lineTo(c + 1, r + 1); }
    if (c === 0 || !has.has(k - 1)) { path.moveTo(c, r); path.lineTo(c, r + 1); }
    if (c === N - 1 || !has.has(k + 1)) { path.moveTo(c + 1, r); path.lineTo(c + 1, r + 1); }
  }
  return path;
}
const BOARD_EDGES = edgesOf(Array.from({ length: N * N }, (_, k) => k));

function rainbow(x0, y0, x1, y1, shift = 0) {
  const g2 = ctx.createLinearGradient(x0, y0, x1, y1);
  for (let i = 0; i <= 6; i++) g2.addColorStop(i / 6, `hsl(${(shift + i * 60) % 360} 100% 62%)`);
  return g2;
}

// Running rainbow light around whatever is about to clear. Wide faint strokes stand in for blur, which is slow on phones.
function drawNeon(t, edges, strength = 1) {
  ctx.save();
  ctx.scale(S, S);
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  ctx.strokeStyle = rainbow(0, 0, N, N, t / 5);
  for (const [width, alpha] of [[0.62, 0.13], [0.36, 0.24], [0.17, 0.75]]) {
    ctx.lineWidth = width;
    ctx.globalAlpha = alpha * strength;
    ctx.stroke(edges);
  }
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 0.055;
  ctx.globalAlpha = strength;
  ctx.stroke(edges);
  ctx.restore();
}

function shard(k) { // splinter of ice
  const a = Math.random() * 6.28, v = (2 + Math.random() * 5) * S;
  drops.push({ x: OX + ((k % N) + 0.5) * S, y: OY + (Math.floor(k / N) + 0.5) * S, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 3 * S, r: S * (0.05 + Math.random() * 0.08), life: 0.9, spin: a, color: '#8FD8FF', light: '#FFFFFF', shape: 'shard' });
}

function glint(k) { // a spark drifting up from a board cell
  const r = Math.floor(k / N) + Math.random(), c = (k % N) + Math.random();
  drops.push({ x: OX + c * S, y: OY + r * S, vx: (Math.random() - 0.5) * S, vy: -S * (0.6 + Math.random()), r: S * (0.04 + Math.random() * 0.05), life: 0.8, spin: 0, color: '#FFFFFF', light: '#FFFFFF', shape: 'glint' });
}

function confetti(count = calm ? 24 : 90) {
  for (let i = 0; i < count; i++) {
    const left = i % 2, paint = WORLDS[look].paint[i % 7];
    drops.push({
      x: OX + (left ? -0.3 : N + 0.3) * S, y: OY + S * 2, vx: (left ? 1 : -1) * S * (3 + Math.random() * 13), vy: -S * (5 + Math.random() * 11),
      r: S * (0.07 + Math.random() * 0.12), life: 1.7, spin: Math.random() * 6, color: paint[1], light: paint[0], shape: i % 3 ? 'cube' : 'shard',
    });
  }
}

// Points travel to the score, and only then does it count up
function flyPoints(r, c, points) {
  const el = document.createElement('div'), b = boardEl.getBoundingClientRect(), u = b.width / N, goal = $('score').getBoundingClientRect();
  const x = clamp(b.x + c * u, b.x + u, b.x + u * 7), y = clamp(b.y + r * u + 34, b.y + u, b.y + u * 7.4);
  el.className = 'fly';
  el.textContent = `+${points}`;
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  document.body.append(el);
  flying++;
  const way = `translate(${goal.x + goal.width / 2 - x}px, ${goal.y + goal.height / 2 - y}px)`;
  el.animate([
    { opacity: 0, transform: 'scale(.4)' }, { opacity: 1, transform: 'scale(1.25)', offset: 0.14 }, { transform: 'scale(1)', offset: 0.22 },
    { opacity: 1, transform: 'scale(1)', offset: 0.55, easing: 'cubic-bezier(.6, 0, .9, .5)' }, { opacity: 0.9, transform: `${way} scale(.6)` },
  ], { duration: 950, fill: 'forwards' }).finished.catch(() => {}).then(() => {
    el.remove();
    flying = Math.max(0, flying - 1);
    if (flying) return;
    scoreGoal = g.score;
    $('score').animate([{ scale: 1 }, { scale: 1.18 }, { scale: 1 }], { duration: 260 });
    sound.count();
    wake();
  });
}

// Hích, the cheerleader: a leftover block of the current world. Moods: happy, wow, push, oops
function showHich(canvas, mood) {
  canvas.width = canvas.width; // clears it
  if (mood) nudge(canvas.getContext('2d'), canvas.width, look, mood);
  return canvas;
}
function buddy(mood) {
  const pic = document.createElement('canvas');
  pic.width = pic.height = 264;
  pic.className = 'buddy';
  return showHich(pic, mood);
}

// Share of a placed piece's outline that touches a wall or another piece
function snugness(board, cells, [r0, c0]) {
  const own = new Set(cells.map(([r, c]) => (r + r0) * N + c + c0));
  let sides = 0, touch = 0;
  for (const [r, c] of cells) for (const [dr, dc] of Object.values(DIRS)) {
    const y = r + r0 + dr, x = c + c0 + dc, k = y * N + x, wall = y < 0 || x < 0 || y >= N || x >= N;
    if (!wall && own.has(k)) continue;
    sides++;
    if (wall || board[k]) touch++;
  }
  return touch / sides;
}

function drawBeams(t) {
  beams = beams.filter(b => t < b.t0 + 420);
  if (!beams.length) return;
  ctx.globalCompositeOperation = 'lighter';
  for (const b of beams) {
    const p = clamp((t - b.t0) / 420, 0, 1), grow = 1 - (1 - Math.min(1, p * 2.4)) ** 3;
    const long = N * S, from = b.from * S * (1 - grow), len = long * grow, thick = S * (1.25 - 0.95 * p);
    const mid = (b.at + 0.5) * S;
    const wash = b.rainbow ? (b.row ? rainbow(0, 0, long, 0, t / 3) : rainbow(0, 0, 0, long, t / 3)) : b.color;
    for (const [color, w, a] of [[wash, thick, 0.8], ['#FFFFFF', thick * 0.34, 0.9]]) {
      ctx.globalAlpha = a * (1 - p);
      ctx.fillStyle = color;
      ctx.beginPath();
      if (b.row) ctx.roundRect(from, mid - w / 2, len, w, w / 2);
      else ctx.roundRect(mid - w / 2, from, w, len, w / 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
}

function drawPops(t) {
  pops = pops.filter(p => t < p.t0 + p.dur);
  for (const p of pops) {
    const k = clamp((t - p.t0) / p.dur, 0, 1), sp = sprite([[0, 0]], p.color, p.world);
    if (k > 0 && !p.burst) { p.burst = true; splash(p); }
    const scale = k < 0.3 ? 1 + k * 0.7 : 1.21 * (1 - (k - 0.3) / 0.7);
    stamp(sp, (p.c + 0.5) * S, (p.r + 0.5) * S, scale);
  }
}

// Shockwaves for bombs and bolts, light threads for prisms
function drawBlasts(t) {
  waves = waves.filter(w => t < w.t0 + 460);
  links = links.filter(l => t < l.t0 + 460);
  if (!waves.length && !links.length) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  for (const w of waves) {
    const p = clamp((t - w.t0) / 460, 0, 1), out = 1 - (1 - p) ** 3, x = (w.c + 0.5) * S, y = (w.r + 0.5) * S;
    if (t < w.t0) continue;
    const flash = ctx.createRadialGradient(x, y, 0, x, y, w.reach * S * out + 1);
    flash.addColorStop(0, `rgb(255 255 255 / ${0.8 * (1 - p)})`);
    flash.addColorStop(1, `${w.color}00`);
    ctx.fillStyle = flash;
    ctx.beginPath(); ctx.arc(x, y, w.reach * S * out, 0, 7); ctx.fill();
    ctx.globalAlpha = 1 - p;
    ctx.strokeStyle = w.color;
    ctx.lineWidth = S * 0.3 * (1 - p) + 1;
    ctx.beginPath(); ctx.arc(x, y, w.reach * S * out, 0, 7); ctx.stroke();
    ctx.globalAlpha = 1;
  }
  for (const l of links) {
    const p = clamp((t - l.t0) / 460, 0, 1), k = Math.min(1, p * 2.6);
    ctx.globalAlpha = 1 - p;
    for (const [color, width] of [[l.color, 0.2], ['#FFFFFF', 0.07]]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = S * width;
      ctx.beginPath();
      ctx.moveTo((l.from[1] + 0.5) * S, (l.from[0] + 0.5) * S);
      ctx.lineTo((l.from[1] + 0.5 + (l.to[1] - l.from[1]) * k) * S, (l.from[0] + 0.5 + (l.to[0] - l.from[0]) * k) * S);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function splash({ r, c, color, world, soft }, count = calm || soft ? 3 : 7) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2, v = (2 + Math.random() * 7) * S * (soft ? 0.4 : 1);
    drops.push({
      soft,
      x: OX + (c + 0.5) * S, y: OY + (r + 0.5) * S,
      vx: Math.cos(a) * v, vy: Math.sin(a) * v - 4 * S,
      r: S * (0.05 + Math.random() * 0.11), life: 1, spin: Math.random() * 6,
      color: WORLDS[world].paint[color][1], light: WORLDS[world].paint[color][0], shape: WORLDS[world].drop,
    });
  }
}

function drawDrops(dt) {
  const sec = dt / 1000;
  drops = drops.filter(d => d.life > 0 && d.y < cv.height + S);
  for (const d of drops) {
    if (d.shape !== 'glint') d.vy += (d.soft ? 9 : 26) * S * sec;
    d.x += d.vx * sec;
    d.y += d.vy * sec;
    d.life -= sec * 1.25;
    const r = d.r * Math.min(1, d.life * 2.5);
    if (r <= 0) continue;
    if (d.shape === 'glint') { circle(ctx, d.x, d.y, r * 2.2, 'rgb(255 255 255 / .25)'); circle(ctx, d.x, d.y, r, '#FFFFFF'); continue; }
    if (d.shape === 'ball') {
      circle(ctx, d.x, d.y, r, d.color);
      circle(ctx, d.x - r * 0.3, d.y - r * 0.35, r * 0.32, 'rgb(255 255 255 / .75)');
      continue;
    }
    ctx.save();
    ctx.translate(d.x, d.y);
    ctx.rotate(d.spin += sec * 7);
    if (d.shape === 'shard') {
      poly(ctx, [[0, -r * 1.6], [r, 0], [0, r * 1.6], [-r, 0]], d.color);
      poly(ctx, [[0, -r * 1.6], [0, r * 1.6], [-r, 0]], d.light);
    } else if (d.shape === 'cube') {
      ctx.fillStyle = d.color; ctx.fillRect(-r, -r, r * 2, r * 2);
      ctx.fillStyle = d.light; ctx.fillRect(-r, -r, r * 2, r * 0.6);
    } else { // flake
      ctx.strokeStyle = d.light; ctx.lineWidth = r * 0.4; ctx.beginPath();
      for (let i = 0; i < 3; i++) { ctx.rotate(Math.PI / 3); ctx.moveTo(-r * 1.4, 0); ctx.lineTo(r * 1.4, 0); }
      ctx.stroke();
    }
    ctx.restore();
  }
}

// Clears spread outward from `from` ([row, col], in cells). `color` overrides each tile's own colour.
function burst(step, from, color) {
  const t = performance.now(), gone = new Set(step.cleared), soft = WORLDS[look].calm;
  step.board.forEach((tile, k) => {
    if (!gone.has(tile)) return;
    const r = Math.floor(k / N), c = k % N;
    pops.push({ r, c, color: color ?? tile.color, world: look, t0: t + Math.hypot(r + 0.5 - from[0], c + 0.5 - from[1]) * (soft ? 62 : 30), dur: soft ? 360 : 210, soft });
    views.delete(tile);
  });
  for (const k of step.cracked) for (let i = 0; i < (calm ? 4 : 10); i++) shard(k);
  if (step.cracked.length) sound.crack();
  for (const f of step.full) beams.push({ row: f.row, at: f.at, from: from[f.row ? 1 : 0], color: color == null ? '#FFD75A' : WORLDS[look].paint[color][1], rainbow: true, t0: t });
  step.blasts.forEach((b, i) => {
    const r = Math.floor(b.at / N), c = b.at % N, t0 = t + 90 + i * 130;
    if (b.kind === 'bomb') waves.push({ r, c, reach: b.big ? 3.2 : 2.1, color: '#FF7A3B', t0 });
    if (b.kind === 'bolt') waves.push({ r, c, reach: 1.5, color: '#FFE03B', t0 });
    if (b.kind === 'rocket') for (const row of [true, false]) beams.push({ row, at: row ? r : c, from: (row ? c : r) + 0.5, color: '#3BE0FF', t0 });
    if (b.kind === 'prism') b.cells.forEach((k, j) => links.push({ from: [r, c], to: [Math.floor(k / N), k % N], color: ['#FF4B6E', '#FFE03B', '#4BDB5A', '#3BB4FF', '#B06BFF'][j % 5], t0 }));
    setTimeout(() => sound[b.kind](), t0 - t);
    if (b.kind !== 'bolt' && !calm) shake = { dir: [1, 0.4], amp: 0.16, t0: t };
  });
}

function popup(r, c, parts, mood) {
  const el = document.createElement('div');
  el.className = 'pop';
  if (mood) el.append(buddy(mood));
  for (const [cls, text] of parts) {
    const line = document.createElement('div');
    line.className = cls;
    line.textContent = text;
    el.append(line);
  }
  const b = boardEl.getBoundingClientRect(), u = b.width / N;
  el.style.left = `${clamp(b.x + c * u, b.x + u * 2.2, b.x + u * 5.8)}px`;
  el.style.top = `${clamp(b.y + r * u, b.y + u * 1.4, b.y + u * 6.6)}px`;
  document.body.append(el);
  setTimeout(() => el.remove(), 1150);
}

const pickOne = list => list[Math.floor(Math.random() * list.length)];
const praise = lines => (lines >= 4 ? 'Không tưởng!' : lines === 3 ? 'Quá đỉnh!' : lines === 2 ? 'Đã quá!' : '');

// ---------- Sound: small synth, no files ----------

let audio = null;
function unlock() {
  audio ??= new (window.AudioContext || window.webkitAudioContext)();
  if (audio.state !== 'running') audio.resume();
}
function tone(freq, { at = 0, len = 0.16, type = 'sine', vol = 0.16, to = freq } = {}) {
  if (muted || !audio) return;
  const t = audio.currentTime + at, osc = audio.createOscillator(), amp = audio.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  osc.frequency.exponentialRampToValueAtTime(to, t + len);
  amp.gain.setValueAtTime(0.0001, t);
  amp.gain.exponentialRampToValueAtTime(vol, t + 0.008);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + len);
  osc.connect(amp).connect(audio.destination);
  osc.start(t);
  osc.stop(t + len + 0.02);
}
// ASMR worlds have no melody. They are built from filtered noise: grains, swishes and taps.
let hiss = null;
function noise({ at = 0, len = 0.1, freq = 2000, to = freq, q = 1, type = 'bandpass', vol = 0.3, attack = 0.004 }) {
  if (muted || !audio) return;
  if (!hiss) {
    hiss = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
    const data = hiss.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  const t = audio.currentTime + at, src = audio.createBufferSource(), filter = audio.createBiquadFilter(), amp = audio.createGain();
  src.buffer = hiss;
  src.loop = true;
  filter.type = type;
  filter.Q.value = q;
  filter.frequency.setValueAtTime(freq, t);
  filter.frequency.exponentialRampToValueAtTime(to, t + len);
  amp.gain.setValueAtTime(0.0001, t);
  amp.gain.exponentialRampToValueAtTime(vol, t + attack);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + len);
  src.connect(filter).connect(amp).connect(audio.destination);
  src.start(t, Math.random() * 0.9);
  src.stop(t + len + 0.02);
}
const any = (a, b) => a + Math.random() * (b - a);
const grains = (count, spread, make) => { for (let i = 0; i < count; i++) make(any(0, spread)); };
// `big` is 1 for placing a piece and grows with the number of lines cleared
const TEXTURES = {
  tap: big => { for (let i = 0; i < 1 + big * 3; i++) { const at = i * any(0.05, 0.085), f = any(170, 260); tone(f, { at, len: 0.07, to: f * 0.6, vol: 0.2 }); noise({ at, len: 0.03, freq: any(1500, 2400), q: 2, vol: 0.35 }); } },
  click: big => { for (let i = 0; i < 1 + big * 4; i++) { const at = i * any(0.045, 0.075); noise({ at, len: 0.012, freq: 4200, type: 'highpass', vol: 0.45 }); noise({ at: at + 0.035, len: 0.012, freq: 2600, q: 3, vol: 0.3 }); } },
  squish: big => { for (let i = 0; i < big; i++) { const at = i * 0.14; noise({ at, len: 0.3, freq: any(260, 340), to: any(800, 1200), q: 7, vol: 0.5, attack: 0.05 }); tone(95, { at, len: 0.24, to: 48, vol: 0.22 }); } },
  pop: big => grains(big === 1 ? 2 : 6 + big * 5, big * 0.16, at => { const f = any(330, 620); tone(f, { at, len: 0.045, to: f * 2.1, vol: 0.2 }); noise({ at, len: 0.018, freq: 1400, vol: 0.25 }); }),
  crunch: big => grains(6 + big * 9, 0.1 + big * 0.14, at => noise({ at, len: any(0.015, 0.045), freq: any(1300, 5200), q: any(1, 4), vol: any(0.15, 0.5) })),
  slice: big => { for (let i = 0; i < big; i++) { const at = i * 0.2; noise({ at, len: 0.3, freq: 5600, to: 2300, q: 1.1, vol: 0.3, attack: 0.09 }); tone(150, { at: at + 0.28, len: 0.06, to: 90, vol: 0.18 }); } },
  sand: big => { noise({ len: 0.35 + big * 0.22, freq: 5200, to: 3600, type: 'highpass', vol: 0.13, attack: 0.08 }); grains(14 + big * 16, 0.25 + big * 0.2, at => noise({ at, len: 0.012, freq: any(3000, 7000), q: 5, vol: any(0.05, 0.2) })); },
  crackle: big => grains(8 + big * 13, 0.15 + big * 0.22, at => noise({ at, len: 0.007, freq: any(2200, 6500), q: 2, vol: any(0.15, 0.55) })),
  glass: big => grains(1 + big * 3, 0.05 + big * 0.16, at => { const f = any(1900, 2700); [1, 1.52, 2.31].forEach((k, i) => tone(f * k, { at, len: 0.5 - i * 0.12, vol: 0.05 })); noise({ at, len: 0.008, freq: 6000, type: 'highpass', vol: 0.12 }); }),
  foam: big => { noise({ len: 0.4 + big * 0.25, freq: 7200, to: 5000, q: 0.6, vol: 0.12, attack: 0.1 }); grains(10 + big * 14, 0.3 + big * 0.22, at => noise({ at, len: 0.01, freq: any(4000, 9000), q: 4, vol: any(0.03, 0.14) })); },
};
const textured = (part, big, otherwise) => {
  const make = TEXTURES[WORLDS[look].sound?.[part]];
  if (make) make(big); else otherwise();
};

// Every world plays the same phrases in its own voice, key and scale
const voice = (world = look) => {
  const [type, root, scale] = WORLDS[world].tone;
  return { type, vol: type === 'square' || type === 'sawtooth' ? 0.055 : 0.15, note: i => root * 2 ** ((scale[clamp(i, 0, 12) % 5] + 12 * Math.floor(clamp(i, 0, 12) / 5)) / 12) };
};
const play = (steps, gap, len, { at = 0, world, octave = 1 } = {}) => {
  const { type, vol, note } = voice(world);
  steps.forEach((n, i) => tone(note(n) * octave, { at: at + i * gap, len, type, vol }));
};
const sound = {
  lift: () => tone(330, { len: 0.07, to: 520, vol: 0.07 }),
  count: () => play([5, 7], 0.05, 0.12),
  snug: () => play([4, 6], 0.06, 0.16),
  party: () => { play([0, 2, 4, 5, 7, 9, 10, 12], 0.06, 0.5); play([0, 2, 4], 0.001, 0.9, { at: 0.5 }); },
  crack: () => TEXTURES.crackle(1),
  drop: () => textured('place', 1, () => tone(210, { len: 0.12, to: 90, vol: 0.28 })),
  back: () => tone(260, { len: 0.1, to: 170, vol: 0.06 }),
  // Each combo step starts one note higher
  clear: (lines, combo) => textured('clear', Math.min(4, 1 + lines), () => play(Array.from({ length: 3 + lines }, (_, i) => Math.min(6, Math.floor(combo / 2)) + i), 0.055, 0.3)),
  ready: () => play([4, 6, 8], 0.09, 0.35, { at: 0.25 }),
  perk: () => play([2, 4, 7, 9], 0.05, 0.35),
  travel: world => play([0, 2, 4, 5, 7, 9, 10], 0.085, 0.55, { world }),
  bomb: () => { tone(120, { len: 0.45, to: 32, type: 'sawtooth', vol: 0.3 }); tone(70, { len: 0.5, to: 28, vol: 0.45 }); },
  rocket: () => tone(240, { len: 0.35, to: 1500, type: 'triangle', vol: 0.14 }),
  prism: () => play([5, 6, 7, 8, 9, 10], 0.04, 0.3),
  bolt: () => tone(1400, { len: 0.22, to: 180, type: 'square', vol: 0.07 }),
  slide: () => tone(520, { len: 0.28, to: 110, type: 'triangle', vol: 0.12 }),
  land: () => tone(140, { len: 0.18, to: 50, vol: 0.4 }),
  over: () => play([5, 3, 1, 0], 0.16, 0.4, { octave: 0.5 }),
};

// ---------- HUD ----------

function drawHud(text) {
  const left = shiftCost(g) - g.charge, full = left === 0, stuck = !pieceFits(g);
  if (g.score > best) { best = g.score; save('best', best); }
  if (!flying) scoreGoal = g.score;
  [...g.hand, g.pocket].forEach(p => { if (p) p.dead = !positions(g.board, p.cells).length; });
  $('fill').style.width = `${(g.charge / shiftCost(g)) * 100}%`;
  const toGo = worldGoal(g.world) - g.worldLines;
  $('worldFill').style.width = `${(g.worldLines / worldGoal(g.world)) * 100}%`;
  $('worldName').textContent = WORLDS[look].name;
  $('worldNext').textContent = `Còn ${toGo} hàng`;
  document.body.classList.toggle('ready', full);
  $('status').textContent = text || (hint ? 'Kéo khối vào chỗ trống'
    : stuck && canShift(g) ? 'Hết chỗ đặt. Vuốt bảng để dồn khối'
    : stuck && g.rerolls ? 'Hết chỗ đặt. Bấm Đổi khối'
    : full ? 'Vuốt bảng để dồn khối'
    : `Xóa thêm ${left} hàng để dồn bảng`);
  $('reroll').hidden = !g.perks.reroll;
  $('reroll').disabled = !g.rerolls;
  $('reroll').classList.toggle('needed', stuck && !canShift(g) && g.rerolls > 0);
  const hot = g.combo > 1;
  $('combo').classList.toggle('on', hot);
  if (hot) $('comboText').textContent = `Combo ${g.combo}`;
  const grace = comboGrace(g);
  $('pips').replaceChildren(...Array.from({ length: grace }, (_, i) => {
    const pip = document.createElement('i');
    pip.classList.toggle('off', i >= grace - g.misses);
    return pip;
  }));
  $('combo').classList.toggle('last', hot && g.misses === grace);
  document.body.style.setProperty('--heat', clamp((g.combo - 1) / 12, 0, 1));
}

// Rebuilds the slots. `enter` makes the pieces fly in, otherwise they stay where they are.
function newHand(enter = true) {
  document.body.classList.toggle('hasPocket', Boolean(g.perks.pocket));
  handEl.replaceChildren(...Array.from({ length: g.perks.pocket ? 4 : 3 }, (_, i) => {
    const slot = document.createElement('button');
    slot.className = i === POCKET ? 'slot pocket' : 'slot';
    slot.addEventListener('pointerdown', e => startDrag(e, i));
    slot.addEventListener('click', e => { if (e.detail === 0) pick(i); }); // keyboard and VoiceOver
    return slot;
  }));
  labelSlots();
  placeHand(enter);
}

function labelSlots() {
  [...handEl.children].forEach((slot, i) => {
    const p = slotPiece(g, i), where = i === POCKET ? 'Túi' : `Khối ${i + 1}`;
    slot.disabled = !p;
    slot.setAttribute('aria-label', p ? `${where}, ${p.cells.length} ô` : `${where}, trống`);
  });
}

async function afterMove(arrival) {
  if (arrival) await arrive(arrival);
  drawHud();
  wake();
  if (isStuck(g) && !isOver(g)) return rescue();
  if (!isOver(g)) return;
  busy = true;
  over = performance.now() + 500;
  wake(1800);
  setTimeout(sound.over, 500);
  setTimeout(() => {
    const record = g.score > bestAtStart;
    const toGo = worldGoal(g.world) - g.worldLines;
    ask(record ? 'Kỷ lục mới!' : 'Hết chỗ đặt rồi', `${num(g.score)} điểm`,
      `Bạn tới thế giới thứ ${g.world + 1}, ${toGo < 6 ? 'chỉ còn' : 'còn'} ${toGo} hàng nữa là sang thế giới mới.`, 'Chơi lại', false, record ? 'wow' : 'oops');
  }, 1500);
}

// ---------- Perks ----------

// [name, what it does, what the next level does]
const PERK_TEXT = {
  bomb: ['Ô bom', 'Xóa hàng có bom để nổ các ô xung quanh', 'Bom nổ rộng thêm một vòng'],
  rocket: ['Ô tên lửa', 'Xóa hàng có tên lửa để quét cả hàng lẫn cột'],
  prism: ['Ô cầu vồng', 'Xóa hàng có ô này để quét sạch mọi ô cùng màu'],
  bolt: ['Ô tia sét', 'Xóa hàng có tia sét để nạp nửa thanh dồn bảng'],
  quick: ['Dồn nhanh', 'Dồn bảng cần ít hơn 1 hàng', 'Bớt thêm 1 hàng nữa'],
  steady: ['Giữ combo', 'Combo chịu được thêm 1 lượt không xóa hàng', 'Thêm 1 lượt nữa'],
  nimble: ['Khối nhỏ', 'Khối to xuất hiện ít hơn', 'Khối to còn ít hơn nữa'],
  lucky: ['May mắn', 'Ô đặc biệt xuất hiện nhiều hơn', 'Ô đặc biệt còn nhiều hơn nữa'],
  twin: ['Xóa đôi', 'Xóa từ 2 hàng cùng lúc được nhân đôi điểm', 'Được nhân ba điểm'],
  reroll: ['Đổi khối', 'Đổi các khối đang có lấy khối mới, dùng 1 lần', 'Thêm 1 lần đổi'],
  pocket: ['Túi', 'Kéo một khối vào túi để dành dùng sau'],
  broom: ['Chổi quét', 'Sang thế giới mới sẽ cuốn đi mảnh vụn to hơn', 'Cuốn đi mảnh to hơn nữa'],
  after: ['Dư chấn', 'Hàng xóa được khi dồn sẽ nạp lại thanh dồn'],
  wind: ['Hồi sinh', 'Khi hết chỗ đặt, 3 hàng đầy nhất biến mất. Dùng 1 lần'],
};

function iconFor(id, px) {
  const pic = document.createElement('canvas');
  pic.width = pic.height = px;
  perkIcon(pic.getContext('2d'), id, px);
  return pic;
}

function choosePerk(offers) {
  $('ptitle').textContent = 'Chọn một kỹ năng';
  $('psub').textContent = 'Có tác dụng đến hết ván';
  showHich($('pbuddy'), 'wow');
  return new Promise(done => {
    $('offers').replaceChildren(...offers.map(id => {
      const level = (g.perks[id] || 0) + 1, [name, text, more] = PERK_TEXT[id], card = document.createElement('button');
      card.className = 'perk';
      card.dataset.perk = id;
      const icon = iconFor(id, 160);
      icon.className = 'perkIcon';
      card.append(icon, ...[['perkName', name], ['perkText', level > 1 ? more : text], ['perkLevel', level > 1 ? `Cấp ${level}` : '']].map(([cls, words]) => {
        const line = document.createElement('span');
        line.className = cls;
        line.textContent = words;
        return line;
      }));
      card.onclick = async () => {
        if ($('offers').querySelector('.picked')) return;
        for (const other of $('offers').children) other.classList.add(other === card ? 'picked' : 'passed');
        sound.perk();
        await wait(450);
        $('perks').close();
        done(id);
      };
      return card;
    }));
    $('perks').showModal();
  });
}
$('perks').addEventListener('cancel', e => e.preventDefault());

function drawOwned() {
  $('owned').replaceChildren(...Object.entries(g.perks).map(([id, level]) => {
    const own = document.createElement('span');
    own.className = 'own';
    own.title = PERK_TEXT[id][0];
    own.append(iconFor(id, 64));
    if (level > 1) { const n = document.createElement('b'); n.textContent = level; own.append(n); }
    return own;
  }));
}

function swapPieces() {
  if (busy || drag || !reroll(g)) return;
  dropCursor();
  sound.slide();
  newHand();
  afterMove();
}
$('reroll').onclick = swapPieces;

// Second wind: nothing else can save the run, so the three fullest rows go
async function rescue() {
  const res = secondWind(g);
  if (!res) return;
  busy = true;
  drawHud('Hết chỗ đặt');
  await wait(650);
  popup(N / 2, N / 2, [['word', res.lucky ? 'Gặp may!' : 'Hồi sinh!']], 'wow');
  sound.party();
  burst(res.steps[0], [N / 2, N / 2]);
  shown = toGroups(g.board);
  if (!calm) shake = { dir: [0, 1], amp: 0.16, t0: performance.now() };
  wake(1200);
  await wait(700);
  busy = false;
  afterMove();
}

// ---------- Moves ----------

function drop(i, at, from = at) { // from: where the piece was let go, in cells
  const piece = slotPiece(g, i), charge = g.charge, res = place(g, i, ...at);
  if (!res) return;
  const step = res.steps[0], [h, w] = size(piece.cells), mid = [at[0] + h / 2, at[1] + w / 2], t = performance.now();
  for (const [r, c] of piece.cells) {
    const y = r + at[0], x = c + at[1];
    views.set(step.board[y * N + x], { fr: y + from[0] - at[0], fc: x + from[1] - at[1], r: y, c: x, t0: t, dur: from === at ? 1 : 70, land: 0.09 });
  }
  labelSlots();
  preview = null;
  // On arrival the crumbs are still on screen until the wave takes them
  shown = toGroups(res.arrival ? res.arrival.step.board : g.board);
  sound.drop();
  if (res.lines) {
    burst(step, mid, piece.color);
    sound.clear(res.lines, g.combo);
    flyPoints(res.sweep ? N - 1.6 : mid[0], mid[1], res.points);
    if (res.sweep) celebrate();
    else popup(...mid, [['word', praise(res.lines)], ['combo', g.combo > 1 ? `Combo ${g.combo}` : '']].filter(([, s]) => s), res.lines > 2 ? 'wow' : '');
    if (res.lines > 2 && !calm) shake = { dir: [0.5, 1], amp: 0.12, t0: t };
    if (g.charge === shiftCost(g) && charge < g.charge) sound.ready();
  }
  else if (piece.cells.length > 2 && g.placed - praised > 3 && snugness(step.board, piece.cells, at) >= SNUG) {
    praised = g.placed;
    popup(...mid, [['fit', pickOne(['Vừa khít!', 'Mượt!', 'Chuẩn!'])]], 'happy');
    piece.cells.forEach(([r, c]) => glint((r + at[0]) * N + c + at[1]));
    sound.snug();
  }
  if (res.blown.length) explode(res.blown, step.board);
  if (g.hand.every(Boolean)) newHand();
  afterMove(res.arrival);
}

function celebrate() {
  sweeps++;
  party = performance.now() + 1500;
  confetti();
  sound.party();
  popup(N / 2, N / 2, [['word', 'Sạch bóng!'], ['combo', `Lần thứ ${sweeps}`]], 'wow');
  wake(1700);
}

async function runShift(dir) {
  if (busy) return;
  let from = g.board;
  const res = shift(g, dir);
  if (!res) return drawHud();
  busy = true;
  $('fill').style.width = '0';
  document.body.classList.remove('ready');
  sound.slide();
  const [dr, dc] = DIRS[dir];
  for (const step of res.steps) {
    const was = new Map(from.map((tile, k) => [tile, k]));
    const t = performance.now();
    let slowest = 0;
    step.board.forEach((tile, k) => {
      if (!tile) return;
      const old = was.get(tile), r = Math.floor(k / N), c = k % N, fr = Math.floor(old / N), fc = old % N;
      const far = Math.abs(r - fr) + Math.abs(c - fc), dur = 95 * Math.sqrt(far) + 1;
      if (far) slowest = Math.max(slowest, dur);
      views.set(tile, { fr, fc, r, c, t0: t, dur, land: far ? 0.1 : 0 });
    });
    shown = toGroups(step.board);
    wake(slowest + 500);
    if (slowest) {
      await wait(slowest);
      sound.land();
      if (!calm) shake = { dir: [dr, dc], amp: 0.16, t0: performance.now() };
      await wait(110);
    }
    if (step.cleared.length) {
      const line = step.full[0], mid = line.row ? [line.at + 0.5, N / 2] : [N / 2, line.at + 0.5];
      burst(step, mid);
      sound.clear(step.full.length, res.steps.indexOf(step) + 1);
      from = step.after;
      shown = toGroups(from);
      await wait(330);
    }
  }
  if (res.lines) {
    flyPoints(res.sweep ? N - 1.6 : N / 2 + 1, N / 2, res.points);
    if (res.sweep) celebrate();
    else popup(N / 2, N / 2, [['word', praise(res.lines)], ['combo', res.steps.length > 2 ? `Liên hoàn ${res.steps.length - 1}` : '']].filter(([, s]) => s));
  }
  if (!res.arrival) shown = toGroups(g.board);
  busy = false;
  afterMove(res.arrival);
}

// ---------- Input ----------

function setPreview(piece, at, ok = true) {
  if (!at) { preview = null; return wake(); }
  let hits = null, board = g.board, ghost = { cells: marked(piece), color: piece.color, at, ok };
  if (ok) {
    const next = withPiece(g.board, piece, ...at, 'new'), { lines, hit } = clearLines(next.slice());
    if (lines) { // everything about to clear, blasts included, takes the piece's colour
      board = next.map((tile, k) => (hit.has(k) ? { id: 'hit', color: piece.color, kind: tile.kind, hit: true } : tile));
      ghost = null;
      hits = [...hit];
    }
  }
  preview = { ghost, groups: toGroups(board), hit: hits, edges: hits && edgesOf(hits) };
  wake();
}

function startDrag(e, i) {
  unlock();
  if (busy || drag || swipe || !e.isPrimary || e.button || !slotPiece(g, i)) return;
  dropCursor();
  hideHint();
  drag = { i, id: e.pointerId, piece: slotPiece(g, i), touch: e.pointerType !== 'mouse', at: null, y0: e.clientY, from: [hand[i].x, hand[i].y], up: 0 };
  hand[i].delay = 0;
  sound.lift();
  moveDrag(e);
  wake();
}

function moveDrag(e) {
  const [h, w] = size(drag.piece.cells);
  drag.x = e.clientX * dpr;
  drag.y = drag.touch ? (drag.y0 + (e.clientY - drag.y0) * GAIN) * dpr - (FLOAT + h / 2) * S : e.clientY * dpr;
  drag.stash = drag.i !== POCKET && canStash(g, drag.i) && inside(handEl.children[POCKET], e);
  handEl.children[POCKET]?.classList.toggle('over', drag.stash);
  const fr = (drag.y - OY) / S - h / 2, fc = (drag.x - OX) / S - w / 2;
  let at = null, near = SNAP;
  for (const p of positions(g.board, drag.piece.cells)) {
    const far = Math.hypot(p[0] - fr, p[1] - fc) - (String(p) === String(drag.at) ? STICK : 0);
    if (far < near) { near = far; at = p; }
  }
  if (drag.stash) at = null;
  if (String(at) === String(drag.at)) return;
  drag.at = at;
  setPreview(drag.piece, at);
}

const inside = (el, e) => {
  const b = el.getBoundingClientRect();
  return e.clientX > b.x && e.clientX < b.right && e.clientY > b.y && e.clientY < b.bottom;
};

function putInPocket(i) {
  if (!stash(g, i)) return;
  [hand[i], hand[POCKET]] = [hand[POCKET], hand[i]]; // both pieces glide to their new slots
  labelSlots();
  placeHand();
  sound.snug();
  afterMove();
}

function endDrag(ok) {
  const { i, at, stash: toPocket, piece } = drag, v = hand[i], [h, w] = size(piece.cells);
  drag = null;
  handEl.children[POCKET]?.classList.remove('over');
  setPreview();
  if (ok && toPocket) return putInPocket(i);
  if (ok && at) return drop(i, at, [(v.y - OY) / S - h / 2, (v.x - OX) / S - w / 2]);
  sound.back();
}

boardEl.addEventListener('pointerdown', e => {
  unlock();
  if (busy || drag || swipe || !e.isPrimary || e.button || !canShift(g)) return;
  dropCursor();
  swipe = { id: e.pointerId, x: e.clientX, y: e.clientY, dir: null, amount: 0 };
  wake();
});

function moveSwipe(e) {
  const dx = e.clientX - swipe.x, dy = e.clientY - swipe.y, u = S / dpr;
  const far = Math.max(Math.abs(dx), Math.abs(dy));
  const dir = far < u * 0.3 ? null : Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
  swipe.go = far > u;
  swipe.amount = Math.min(1, far / (u * 2));
  if (dir === swipe.dir) return;
  swipe.dir = dir;
  if (!dir) return drawHud();
  const { lines, moved } = shiftBoard(g.board, dir);
  drawHud(!moved ? `Không khối nào dồn ${DIR_TEXT[dir]} được`
    : `Dồn ${DIR_TEXT[dir]}: ${lines ? `xóa ${lines} hàng` : 'không xóa hàng nào'}`);
}

function endSwipe(ok) {
  const { dir, go } = swipe;
  swipe = null;
  wake();
  if (ok && dir && go) return runShift(dir);
  drawHud();
}

addEventListener('pointermove', e => {
  if (drag?.id === e.pointerId) moveDrag(e);
  else if (swipe?.id === e.pointerId) moveSwipe(e);
});
for (const [type, ok] of [['pointerup', true], ['pointercancel', false]]) {
  addEventListener(type, e => {
    if (drag?.id === e.pointerId) endDrag(ok);
    else if (swipe?.id === e.pointerId) endSwipe(ok);
  });
}

// Keyboard play
function drawCursor() {
  const p = slotPiece(g, cursor.i), [h, w] = size(p.cells);
  cursor.r = clamp(cursor.r, 0, N - h);
  cursor.c = clamp(cursor.c, 0, N - w);
  setPreview(p, [cursor.r, cursor.c], fits(g.board, p.cells, cursor.r, cursor.c));
}
function dropCursor() {
  if (!cursor) return;
  cursor = null;
  setPreview();
}
function pick(i) {
  if (!slotPiece(g, i) || busy || drag) return;
  cursor = { r: 3, c: 3, ...cursor, i };
  boardEl.focus();
  drawCursor();
}
addEventListener('keydown', e => {
  if ($('dialog').open || $('perks').open || !$('home').hidden || busy || drag || swipe) return;
  unlock();
  const dir = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' }[e.key];
  if (dir && e.shiftKey) { e.preventDefault(); dropCursor(); runShift(dir); }
  else if ('1234'.includes(e.key)) pick(Number(e.key) - 1);
  else if (e.key === 's' && !$('reroll').hidden) swapPieces();
  else if (!cursor) return;
  else if (e.key === 'p') { const { i } = cursor; dropCursor(); if (i !== POCKET) putInPocket(i); }
  else if (dir) { e.preventDefault(); cursor.r += DIRS[dir][0]; cursor.c += DIRS[dir][1]; drawCursor(); }
  else if (e.key === 'Escape') dropCursor();
  else if (e.key === 'Enter' && e.target === boardEl) {
    const { i, r, c } = cursor;
    if (!fits(g.board, slotPiece(g, i).cells, r, c)) return;
    dropCursor();
    drop(i, [r, c]);
  }
});

// ---------- Menus ----------

function ask(title, big, text, yes, canCancel, mood) {
  showHich($('dbuddy'), mood);
  $('dtitle').textContent = title;
  $('dbig').textContent = big;
  $('dbig').hidden = !big;
  $('dtext').textContent = text;
  $('yes').textContent = yes;
  $('no').textContent = canCancel ? 'Chơi tiếp' : 'Màn hình chính';
  $('album').hidden = canCancel;
  if (!canCancel) drawAlbum();
  if (!$('dialog').open) $('dialog').showModal();
}
$('restart').onclick = () => { if (!busy) ask('Chơi ván mới?', '', 'Ván đang chơi sẽ mất. Kỷ lục vẫn được giữ.', 'Ván mới', true); };
$('yes').onclick = () => { unlock(); $('dialog').close(); start(); };
$('no').onclick = () => { $('dialog').close(); if (over) { start(); showHome(); } };
$('dialog').addEventListener('cancel', e => { if (over) e.preventDefault(); });
$('toHome').onclick = () => { if (!busy && !drag) showHome(); }; // the run waits

function drawSound() {
  $('sound').setAttribute('aria-pressed', String(!muted));
  $('sound').classList.toggle('muted', muted);
}
// Stamps of the worlds visited, shown when a game ends
const thumbs = [];
function thumb(i) {
  if (thumbs[i]) return thumbs[i];
  const pic = document.createElement('canvas'), x = pic.getContext('2d'), s = 58;
  pic.width = pic.height = 100;
  x.save();
  x.translate(-22, -190);
  WORLDS[i].scene(x, 144, 300, 0.4);
  x.restore();
  x.translate(21, 21);
  WORLDS[i].body(x, [[0, 0]], WORLDS[i].paint[i % 7], s);
  pic.setAttribute('role', 'img');
  pic.setAttribute('aria-label', WORLDS[i].name);
  return (thumbs[i] = pic);
}
function drawAlbum() { // the last worlds of this run, and one still to come
  $('found').textContent = foundText();
  const next = document.createElement('span');
  next.textContent = '?';
  next.setAttribute('aria-label', 'Thế giới tiếp theo');
  $('stamps').replaceChildren(...route.slice(0, g.world + 1).slice(-11).map(thumb), next);
}

$('sound').onclick = () => { muted = !muted; save('muted', muted ? '1' : '0'); drawSound(); unlock(); sound.lift(); };

// First launch: a hand shows the one drop that clears three lines and empties the board
let hint = null;
function showHint() {
  hint = $('hint');
  hint.removeAttribute('hidden');
  const slot = handEl.children[1].getBoundingClientRect(), b = boardEl.getBoundingClientRect();
  hint.style.left = `${slot.x + slot.width / 2}px`;
  hint.style.top = `${slot.y + slot.height / 2}px`;
  const up = b.y + b.height * 0.5625 - slot.y - slot.height / 2; // way of the piece; a finger stays below it, see moveDrag
  hint.style.setProperty('--dy', `${matchMedia('(pointer: coarse)').matches ? (up + (FLOAT + 1.5) * b.height / N) / GAIN : up}px`);
}
function hideHint() {
  if (!hint) return;
  hint.setAttribute('hidden', '');
  hint = null;
  save('played', '1');
  drawHud();
}

// Start screen, over the first world
function showHome() {
  $('home').hidden = false;
  $('homeBest').textContent = num(best);
  $('homeFound').textContent = foundText();
  $('play').textContent = g.score ? 'Chơi tiếp' : 'Chơi';
  const art = $('homeArt'), b = art.getBoundingClientRect(), k = Math.min(3, devicePixelRatio || 1);
  art.width = b.width * k;
  art.height = b.height * k;
  drawLogo(art.getContext('2d'), art.width, art.height, seen);
}
$('play').onclick = () => { unlock(); $('home').hidden = true; sound.perk(); newHand(); wake(); }; // the game is already waiting

function start() {
  const first = !load('played') && !flags.has('tour') && !flags.has('world');
  g = first || flags.has('first') ? firstGame() : newGame();
  flying = sweeps = praised = party = 0;
  told = new Set();
  route = flags.has('world') && !route.length ? [clamp(flags.get('world') - 1 || 0, 0, WORLDS.length - 1)] : [];
  look = worldAt(0);
  discover(look);
  morph = null;
  dress(look);
  paintScene($('scene'), look);
  busy = false;
  over = 0;
  shownScore = scoreGoal = 0;
  bestAtStart = best;
  $('best').textContent = num(best);
  $('score').textContent = '0';
  views.clear();
  pops = []; beams = []; drops = []; waves = []; links = [];
  shown = toGroups(g.board);
  dropCursor();
  drawOwned();
  newHand();
  if (g.hand.includes(null)) showHint();
  drawHud();
  wake();
}

$('motes').replaceChildren(...Array.from({ length: 16 }, (_, i) => {
  const el = document.createElement('i'), set = (k, v) => el.style.setProperty(k, v);
  set('--x', `${(i * 61) % 100}%`); set('--y', `${(i * 37) % 96}%`); set('--z', `${7 + (i * 5) % 13}px`);
  set('--d', `${7 + (i * 3) % 8}s`); set('--w', `${-((i * 17) % 23)}s`);
  return el;
}));
drawSound();
start();
if (!flags.has('world') && !flags.has('tour')) showHome();
layout();
addEventListener('resize', layout);
