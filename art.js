// Drawn art that is not a world: stickers (perk icons and special tiles), Nudge, and the logo.
// OWNER: designer. Uses helpers from worlds.js. Nothing here needs a font or an image file.
//
//   perkIcon(x, id, s)            perk `id` in an s by s square at the origin
//   drawLogo(x, w, h, found)      the logo in a w by h area. In a tall area a pile of twelve blocks stands on the
//                                 bottom edge, one per world in `found` (a Set of names), the rest a mystery
//   nudge(x, s, world, mood)      the cheerleader in an s by s square. Moods: happy, wow, push, oops
'use strict';

// The name on the logo, one word per line, letters a to z. Change it here and nowhere else.
const LOGO_TEXT = ['Block', 'Block'];

// Everything else stays private, so names here can never clash with game.js or logic.js
const { sticker, perkIcon, nudge, drawLogo } = (() => {

const INK = '#2B0F45';
const blank = (w, h = w) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; };

// ---------- Stickers ----------

// Colours as [light, face, edge]
const RED = ['#FFA193', '#FF3347', '#8A0A2C'], ORANGE = ['#FFCF70', '#FF7A14', '#933000'], GOLD = ['#FFF59E', '#FFBE0B', '#8F4A00'],
  GREEN = ['#CBFF78', '#2FC43A', '#075A2A'], BLUE = ['#9CF0FF', '#1C93FF', '#0B3A98'], PURPLE = ['#E3C2FF', '#8D42F5', '#3F108A'],
  PINK = ['#FFC9EA', '#FF4AA5', '#8F0F5C'], CREAM = ['#FFFFFF', '#D9E6FF', '#4F5FA6'], WOOD = ['#F2B87A', '#B0672F', '#592A0C'];

// Closed polygon with rounded corners
function soft(pts, r) {
  const path = new Path2D(), n = pts.length, half = i => [0, 1].map(k => (pts[i % n][k] + pts[(i + 1) % n][k]) / 2);
  path.moveTo(...half(n - 1));
  pts.forEach((p, i) => path.arcTo(...p, ...half(i), r));
  path.closePath();
  return path;
}
const turned = (deg, cx = 50, cy = 50) => new DOMMatrix().translate(cx, cy).rotate(deg).translate(-cx, -cy);
const moved = (path, m) => { const p = new Path2D(); p.addPath(path, m); return p; };
const shine = (x, cx, cy, a, b, turn = -0.6, alpha = 0.85) => { x.beginPath(); x.ellipse(cx, cy, a, b, turn, 0, 7); x.fillStyle = `rgb(255 255 255 / ${alpha})`; x.fill(); };

// One glossy part of an icon, in a 100 by 100 box: dark edge, light from above, shade below
function part(x, path, [light, face, edge], { line = 7, top = 10, low = 90, rim = 5 } = {}) {
  x.lineJoin = x.lineCap = 'round';
  x.strokeStyle = edge; x.lineWidth = line; x.stroke(path);
  const g = x.createLinearGradient(0, top, 0, low);
  g.addColorStop(0, light); g.addColorStop(0.55, face); g.addColorStop(1, mix(face, edge, 0.28));
  const beyond = dy => { const p = new Path2D(); p.rect(-200, -200, 500, 500); p.addPath(path, new DOMMatrix().translate(0, dy)); return p; };
  x.save();
  x.clip(path);
  x.fillStyle = g; x.fill(path);
  x.fillStyle = `${edge}66`; x.fill(beyond(-rim), 'evenodd');
  x.fillStyle = 'rgb(255 255 255 / .6)'; x.fill(beyond(rim * 0.8), 'evenodd');
  x.restore();
}

const star = (cx, cy, R, turn = 0, points = 5, dip = 0.52, r = 5) =>
  soft(Array.from({ length: points * 2 }, (_, i) => { const a = turn + i * Math.PI / points, d = i % 2 ? R * dip : R; return [cx + Math.sin(a) * d, cy - Math.cos(a) * d]; }), r);
const tileShape = (cx, cy, w, h = w, r = 8) => { const p = new Path2D(); p.roundRect(cx - w / 2, cy - h / 2, w, h, r); return p; };

const ICONS = {
  bomb(x) {
    x.strokeStyle = WOOD[2]; x.lineWidth = 11; x.lineCap = 'round';
    const fuse = new Path2D('M64 32Q70 16 84 20');
    x.stroke(fuse); x.strokeStyle = '#FFE2B0'; x.lineWidth = 5; x.stroke(fuse);
    part(x, moved(tileShape(63, 33, 24, 16, 5), turned(38, 63, 33)), PURPLE, { top: 22, low: 46 });
    const body = new Path2D(); body.arc(43, 58, 33, 0, 7);
    part(x, body, RED, { top: 24, low: 92 });
    shine(x, 30, 44, 11, 6.5); shine(x, 20, 58, 3.4, 3);
    part(x, star(85, 18, 15, 0.2, 6, 0.5, 2), GOLD, { line: 5, top: 4, low: 30, rim: 2 });
    circle(x, 85, 18, 4.5, '#FFFFFF');
  },
  rocket(x) {
    x.save(); x.translate(50, 50); x.rotate(Math.PI / 4); x.translate(-50, -52);
    part(x, new Path2D('M36 72Q34 90 50 104Q66 90 64 72Z'), ORANGE, { top: 66, low: 104 });
    part(x, new Path2D('M43 74Q42 84 50 92Q58 84 57 74Z'), GOLD, { line: 0.1, top: 70, low: 90, rim: 2 });
    for (const flip of [1, -1]) part(x, moved(new Path2D('M32 44Q12 56 14 80Q24 74 36 74Z'), new DOMMatrix([flip, 0, 0, 1, flip < 0 ? 100 : 0, 0])), PINK, { top: 44, low: 80 });
    const hull = new Path2D('M50-2C70 14 74 44 66 74H34C26 44 30 14 50-2Z');
    part(x, hull, BLUE, { top: 0, low: 84 });
    x.save(); x.clip(hull); x.fillStyle = PINK[1]; x.fillRect(20, -6, 60, 24); x.fillStyle = PINK[2]; x.fillRect(20, 17, 60, 3); shine(x, 43, 12, 3, 8, 0.4); x.restore();
    circle(x, 50, 40, 13.5, BLUE[2]); circle(x, 50, 40, 9.5, '#FFFFFF'); circle(x, 51, 42, 7.5, '#BFEFFF');
    shine(x, 35.500, 50, 2.6, 13, 0.04, 0.7);
    x.restore();
  },
  prism(x) {
    const six = R => Array.from({ length: 6 }, (_, i) => [50 + Math.sin(i * Math.PI / 3) * R, 50 - Math.cos(i * Math.PI / 3) * R]);
    const outer = six(46), table = six(23), body = soft(outer, 7);
    x.lineJoin = 'round'; x.strokeStyle = PURPLE[2]; x.lineWidth = 7; x.stroke(body);
    x.save(); x.clip(body);
    ['#FF3F62', '#FF9320', '#FFE02E', '#3BD651', '#2BA8FF', '#A85BFF'].forEach((color, i) => {
      const j = (i + 1) % 6;
      poly(x, [outer[i], outer[j], table[j], table[i]], mix(color, i < 1 || i > 3 ? '#FFFFFF' : '#3F108A', i < 1 || i > 3 ? 0.18 : 0.1));
      poly(x, [table[i], table[j], [50, 50]], mix(color, '#FFFFFF', 0.45));
    });
    x.strokeStyle = 'rgb(255 255 255 / .75)'; x.lineWidth = 2.2;
    x.beginPath(); table.forEach((p, i) => { x.moveTo(...p); x.lineTo(...outer[i]); }); x.stroke();
    x.stroke(soft(table, 1));
    x.restore();
    poly(x, [[50, 30], [55, 45], [70, 50], [55, 55], [50, 70], [45, 55], [30, 50], [45, 45]], '#FFFFFF');
    shine(x, 30, 26, 9, 4, -0.55);
  },
  bolt(x) {
    part(x, soft([[60, 2], [16, 56], [43, 58], [32, 98], [84, 40], [57, 38], [74, 2]], 5), GOLD, { top: 4, low: 100 });
    shine(x, 47, 28, 3.6, 14, 0.68);
  },
  quick(x) {
    const chevron = dx => soft([[8, 16], [32, 16], [58, 50], [32, 84], [8, 84], [32, 50]].map(([a, b]) => [a + dx, b]), 6);
    part(x, chevron(0), ['#8FE86A', '#1C9A3A', GREEN[2]], { top: 14, low: 88 });
    part(x, chevron(36), GREEN, { top: 14, low: 88 });
    shine(x, 60, 26, 9, 3.6, 0.15); shine(x, 24, 26, 8, 3.4, 0.15, 0.6);
  },
  steady(x) {
    part(x, new Path2D('M50 4Q68 16 88 16Q92 74 50 97Q8 74 12 16Q32 16 50 4Z'), BLUE, { top: 4, low: 100 });
    part(x, new Path2D('M53 20C56 34 73 42 73 61C73 75 63 83 50 83C37 83 27 75 27 61C27 50 34 45 36 35C42 38 45 42 45 47C51 41 54 31 53 20Z'), ORANGE, { line: 5, top: 20, low: 88, rim: 3 });
    x.beginPath(); x.moveTo(52, 47); x.bezierCurveTo(54, 56, 61, 59, 61, 67); x.bezierCurveTo(61, 74, 56, 78, 50, 78); x.bezierCurveTo(44, 78, 39, 74, 39, 67); x.bezierCurveTo(39, 59, 49, 58, 52, 47);
    x.fillStyle = '#FFF08A'; x.fill();
    shine(x, 26, 27, 7, 3.6, -0.1);
  },
  nimble(x) {
    part(x, moved(tileShape(33, 52, 40, 78, 11), turned(-9, 33, 52)), BLUE, { top: 10, low: 94 });
    x.strokeStyle = `${BLUE[2]}88`; x.lineWidth = 4; x.beginPath(); x.moveTo(17, 55); x.lineTo(50, 50); x.stroke();
    part(x, moved(tileShape(76, 30, 36, 36, 11), turned(13, 76, 30)), GOLD, { top: 10, low: 52 });
    part(x, moved(tileShape(76, 76, 32, 32, 10), turned(-6, 76, 76)), PINK, { top: 58, low: 96 });
    shine(x, 21, 24, 7, 4, -0.5); shine(x, 23, 65, 6, 3.4, -0.5); shine(x, 68, 20, 6, 3.4, -0.4); shine(x, 68, 68, 5, 3, -0.6);
  },
  lucky(x) {
    x.lineCap = 'round';
    for (const [color, width] of [[GREEN[2], 14], ['#4BD04A', 7]]) { x.strokeStyle = color; x.lineWidth = width; x.beginPath(); x.moveTo(50, 50); x.quadraticCurveTo(58, 78, 74, 94); x.stroke(); }
    const leaf = new Path2D('M50 48C28 38 22 22 30 11C38 2 49 7 50 15C51 7 62 2 70 11C78 22 72 38 50 48Z');
    for (const turn of [135, 225, 45, -45]) {
      const m = turned(turn, 50, 47);
      part(x, moved(leaf, m), GREEN, { top: 0, low: 96, rim: 3.5 });
      x.strokeStyle = 'rgb(230 255 190 / .7)'; x.lineWidth = 3; x.stroke(moved(new Path2D('M50 40V24'), m));
    }
    shine(x, 19, 22, 7, 4); shine(x, 68, 17, 6, 3.4);
  },
  twin(x) {
    part(x, star(34, 36, 35, -0.25, 5, 0.56, 7), ORANGE, { top: 2, low: 74 });
    part(x, star(61, 60, 40, 0.12, 5, 0.56, 8), GOLD, { top: 20, low: 98 });
    shine(x, 56, 41, 4, 9, 0.35); shine(x, 25, 24, 3, 7, 0.1, 0.65);
  },
  reroll(x) {
    const die = moved(tileShape(50, 46, 76, 76, 20), turned(-12)), base = moved(tileShape(51, 56, 76, 76, 20), turned(-12));
    x.lineJoin = 'round'; x.strokeStyle = BLUE[2]; x.lineWidth = 7; x.stroke(base); x.fillStyle = '#0F55C4'; x.fill(base);
    part(x, die, BLUE, { top: 6, low: 96 });
    for (const [a, b] of [[-20, -24], [20, -24], [0, -4], [-20, 16], [20, 16]]) {
      const p = new DOMPoint(50 + a, 50 + b).matrixTransform(turned(-12));
      circle(x, p.x, p.y + 1.500, 8.6, '#0B3A98'); circle(x, p.x, p.y, 8, '#FFFFFF');
    }
  },
  pocket(x) {
    const peek = moved(tileShape(50, 30, 46, 48, 12), turned(-7, 50, 30));
    part(x, peek, GOLD, { top: 6, low: 60 });
    for (const dx of [-10, 9]) { circle(x, 49 + dx, 25 - dx * 0.12, 5.4, INK); circle(x, 47.500 + dx, 23 - dx * 0.12, 1.9, '#FFFFFF'); }
    part(x, new Path2D('M12 42H88V66Q86 90 50 97Q14 90 12 66Z'), BLUE, { top: 36, low: 100 });
    part(x, tileShape(50, 43, 84, 17, 7), BLUE, { top: 34, low: 54, rim: 3 });
    x.setLineDash([6, 5.500]); x.strokeStyle = '#FFE27A'; x.lineWidth = 3.2; x.stroke(new Path2D('M21 60V66Q23 83 50 88Q77 83 79 66V60')); x.setLineDash([]);
    part(x, star(50, 71, 11, 0, 5, 0.5, 2), GOLD, { line: 4, top: 58, low: 84, rim: 2 });
  },
  broom(x) {
    x.save(); x.translate(50, 50); x.rotate(0.66); x.translate(-50, -50);
    part(x, tileShape(50, 20, 11, 60, 5), PURPLE, { top: -12, low: 50, rim: 2 });
    part(x, soft([[36, 52], [64, 52], [84, 102], [16, 102]], 7), GOLD, { top: 46, low: 108 });
    x.strokeStyle = `${GOLD[2]}99`; x.lineWidth = 3;
    for (const k of [-1, 0, 1]) { x.beginPath(); x.moveTo(50 + k * 9, 68); x.lineTo(50 + k * 17, 96); x.stroke(); }
    part(x, tileShape(50, 53, 38, 16, 6), PINK, { top: 44, low: 62, rim: 3 });
    x.restore();
    for (const [cx, cy, R] of [[20, 26, 13], [38, 10, 8]]) part(x, star(cx, cy, R, 0, 4, 0.38, 1.500), ['#FFFFFF', '#C9F3FF', '#0B3A98'], { line: 4, rim: 1 });
  },
  after(x) { // energy that comes back around
    const ring = new Path2D(); ring.arc(50, 52, 33, -0.35, Math.PI * 1.52);
    const head = soft([[52, -4], [88, 20], [50, 42]], 5);
    x.lineCap = 'round'; x.lineJoin = 'round';
    x.strokeStyle = GREEN[2]; x.lineWidth = 25; x.stroke(ring); x.lineWidth = 7; x.stroke(head);
    const g = x.createLinearGradient(0, 8, 0, 96); g.addColorStop(0, GREEN[0]); g.addColorStop(0.5, GREEN[1]); g.addColorStop(1, mix(GREEN[1], GREEN[2], 0.3));
    x.strokeStyle = g; x.lineWidth = 18; x.stroke(ring);
    part(x, head, GREEN, { line: 0.1, top: -6, low: 60, rim: 3 });
    x.strokeStyle = 'rgb(255 255 255 / .75)'; x.lineWidth = 4.500; x.beginPath(); x.arc(50, 52, 37, Math.PI * 1.02, Math.PI * 1.3); x.stroke();
    part(x, soft([[53, 32], [35, 55], [47, 56], [44, 73], [66, 48], [54, 47]], 2.500), GOLD, { line: 5, top: 30, low: 74, rim: 2 });
  },
  wind(x) {
    for (const flip of [1, -1]) {
      const m = new DOMMatrix([flip, 0, 0, 1, flip < 0 ? 100 : 0, 0]);
      part(x, moved(new Path2D('M38 40Q22 14 1 16Q0 30 9 37Q1 39 3 48Q8 58 18 59Q15 66 23 70Q34 73 42 64Z'), m), CREAM, { top: 14, low: 80, rim: 4 });
      x.strokeStyle = '#7F93D6'; x.lineWidth = 3; x.lineCap = 'round'; x.stroke(moved(new Path2D('M12 37Q20 40 27 39M20 58Q26 59 31 56'), m));
    }
    part(x, new Path2D('M50 90C10 64 20 26 40 27C47 28 50 34 50 38C50 34 53 28 60 27C80 26 90 64 50 90Z'), PINK, { top: 24, low: 94 });
    shine(x, 35, 41, 7.500, 4.600, -0.7);
  },
};

// The icon with its white die-cut edge and a soft shadow. Cached: badge() asks for the same few again and again.
const stickers = new Map();
function sticker(id, s) {
  s = Math.max(8, Math.round(s));
  const key = `${id}|${s}`;
  if (stickers.has(key)) return stickers.get(key);
  const out = blank(s), x = out.getContext('2d'), art = blank(s), a = art.getContext('2d');
  a.translate(s * 0.115, s * 0.105); a.scale(s * 0.0077, s * 0.0077);
  ICONS[id](a);
  peel(x, art, s * 0.05);
  stickers.set(key, out);
  if (stickers.size > 40) { const [old, img] = stickers.entries().next().value; stickers.delete(old); img.width = 0; }
  return out;
}

// Draws `art` with a white edge `edge` px wide around its silhouette
function peel(x, art, edge, color = '#FFFFFF') {
  const { width: w, height: h } = art, flat = blank(w, h), f = flat.getContext('2d'), rim = blank(w, h), r = rim.getContext('2d');
  f.drawImage(art, 0, 0); f.globalCompositeOperation = 'source-in'; f.fillStyle = color; f.fillRect(0, 0, w, h);
  for (let i = 0; i < 28; i++) r.drawImage(flat, Math.cos(i * Math.PI / 14) * edge, Math.sin(i * Math.PI / 14) * edge);
  x.save(); x.shadowColor = 'rgb(20 4 48 / .55)'; x.shadowBlur = edge * 0.9; x.shadowOffsetY = edge * 0.55; x.drawImage(rim, 0, 0); x.restore();
  x.drawImage(art, 0, 0);
  flat.width = rim.width = art.width = 0;
}

function perkIcon(x, id, s) {
  if (ICONS[id]) x.drawImage(sticker(id, s), 0, 0, s, s);
}

// ---------- Nudge ----------

const block = (world, color, s) => { // one block of a world, with room for its glow
  const pad = Math.ceil(s * 0.3), img = blank(s + pad * 2), x = img.getContext('2d');
  x.translate(pad, pad);
  WORLDS[world].body(x, [[0, 0]], WORLDS[world].paint[color], s);
  return { img, pad };
};

function nudge(x, s, world = 0, mood = 'happy', color = 4) {
  const [light, face, edge] = WORLDS[world].paint[color], b = Math.round(s * 0.7), left = (s - b) / 2, top = s * 0.12, u = b / 100;
  const { img, pad } = block(world, color, b), push = mood === 'push';
  const limb = (a, c, d, e, width) => { for (const [k, fill] of [[1.500, INK], [1, mix(face, light, 0.25)]]) { x.strokeStyle = fill; x.lineWidth = width * k * u; x.beginPath(); x.moveTo(a * u, c * u); x.lineTo(d * u, e * u); x.stroke(); } };
  x.save();
  x.translate(left, top);
  if (push) { x.translate(50 * u, 100 * u); x.transform(1, 0, -0.14, 1, 0, 0); x.translate(-50 * u, -100 * u); }
  x.lineCap = x.lineJoin = 'round';
  if (push) { limb(24, 96, 8, 112, 15); limb(70, 96, 74, 112, 15); } else { limb(30, 94, 28, 111, 15); limb(70, 94, 72, 111, 15); }
  if (push) limb(94, 50, 116, 40, 13);
  else { const up = mood === 'wow' ? 26 : mood === 'oops' ? 74 : 40; limb(6, 56, -11, up, 12); limb(94, 56, 111, up, 12); }
  x.drawImage(img, -pad, -pad);
  if (push) limb(80, 62, 114, 60, 13);
  glow(x, 50 * u, 45 * u, 46 * u, [0, `${mix(light, '#FFFFFF', 0.55)}F2`], [0.62, `${mix(light, '#FFFFFF', 0.4)}C0`], [1, `${light}00`]); // calm patch, so the face reads on any material
  const look = push ? 7 : 0;
  for (const side of [-1, 1]) {
    const ex = 50 + side * 18 + look, ey = 38;
    circle(x, (50 + side * 32 + look * 0.6) * u, 53 * u, 7.500 * u, 'rgb(255 92 140 / .8)');
    x.strokeStyle = x.fillStyle = INK; x.lineWidth = 6.500 * u;
    if (mood === 'happy') { x.beginPath(); x.arc(ex * u, (ey + 3) * u, 8.500 * u, Math.PI * 1.08, Math.PI * 1.92); x.stroke(); continue; }
    const R = mood === 'wow' ? 12.500 : 10.500;
    circle(x, ex * u, ey * u, R * u, INK); circle(x, (ex - 3.500 + look * 0.5) * u, (ey - 4) * u, R * 0.38 * u, '#FFFFFF'); circle(x, (ex + 3) * u, (ey + 5) * u, R * 0.18 * u, '#FFFFFF');
    if (mood !== 'wow') { x.beginPath(); const tilt = push ? -3 * side : 5 * side; x.moveTo((ex - 9) * u, (ey - 16 - tilt) * u); x.lineTo((ex + 9) * u, (ey - 16 + tilt) * u); x.lineWidth = 5 * u; x.stroke(); }
  }
  const mx = (50 + look) * u;
  x.fillStyle = INK; x.beginPath();
  if (mood === 'oops') { x.lineWidth = 5.500 * u; x.arc(mx, 66 * u, 7 * u, Math.PI * 1.15, Math.PI * 1.85); x.stroke(); }
  else if (push) { x.moveTo(mx - 12 * u, 52 * u); x.quadraticCurveTo(mx, 55 * u, mx + 12 * u, 50 * u); x.quadraticCurveTo(mx + 8 * u, 65 * u, mx, 65 * u); x.quadraticCurveTo(mx - 10 * u, 65 * u, mx - 12 * u, 52 * u); x.lineWidth = 3 * u; x.stroke(); x.fill(); x.save(); x.clip(); x.fillStyle = '#FFFFFF'; x.fillRect(mx - 14 * u, 48 * u, 28 * u, 9.500 * u); x.restore(); }
  else {
    const R = mood === 'wow' ? 12 : 10; x.arc(mx, 52 * u, R * u, 0, Math.PI); x.closePath(); x.lineWidth = 3 * u; x.stroke(); x.fill();
    x.save(); x.clip(); circle(x, mx, (52 + R) * u, R * 0.62 * u, '#FF5C7A'); x.restore();
  }
  // The gold travel scarf is the same in every world
  x.save(); x.scale(u, u);
  const cloth = { line: 6, top: 66, low: 100, rim: 2.500 };
  for (const [d, turn] of [['M12 80Q-14 78-22 94Q-10 92-12 100Q4 98 18 88Z', 0], ['M12 80Q-8 68-24 74Q-14 78-18 86Q2 90 18 86Z', 0]]) part(x, moved(new Path2D(d), turned(turn)), GOLD, cloth);
  part(x, new Path2D('M4 70Q50 88 96 70Q99 77 96 85Q50 103 4 85Q1 77 4 70Z'), GOLD, cloth);
  x.strokeStyle = '#FF4A5E'; x.lineWidth = 4; x.stroke(new Path2D('M30 79.500L28 92M50 82V95M70 79.500L72 92'));
  part(x, tileShape(14, 81, 17, 20, 7), GOLD, cloth);
  x.restore();
  x.restore();
}

// ---------- Logo ----------

// Our own chunky alphabet: centre lines, drawn with a fat round stroke. Baseline 0, small letters reach -100.
const BOWL = 'M0-50a45 50 0 1 0 90 0a45 50 0 1 0-90 0', HUMP = 'M0-55Q0-100 43-100Q86-100 86-55V0';
const LETTERS = { // [width, path]
  a: [90, `${BOWL}M90-100V0`], b: [90, `M0-165V-50${BOWL}`], c: [80, 'M80-82A45 50 0 1 0 80-18'], d: [90, `M90-165V-50${BOWL}`],
  e: [88, 'M6-60H86A45 50 0 1 0 68-5'], f: [54, 'M60-160Q20-172 20-125V0M-6-100H52'], g: [90, `${BOWL}M90-100V10Q90 62 45 62Q20 62 6 50`],
  h: [86, `M0-165V0${HUMP}`], i: [0, 'M0-100V0M0-156V-155'], j: [20, 'M20-100V20Q20 60-10 58M20-156V-155'], k: [74, 'M0-165V0M70-100L4-44M30-60L74 0'],
  l: [22, 'M0-165V-32Q0 0 24 0'], m: [140, 'M0-100V0M0-58Q0-100 35-100Q70-100 70-58V0M70-58Q70-100 105-100Q140-100 140-58V0'], n: [86, `M0-100V0${HUMP}`],
  o: [90, BOWL], p: [90, `M0-50V60${BOWL}`], q: [90, `M90-50V60${BOWL}`], r: [50, 'M0-100V0M0-50Q4-100 50-98'],
  s: [74, 'M70-86Q56-100 37-100Q2-100 2-74Q2-54 37-50Q74-46 74-26Q74 0 37 0Q14 0 0-16'], t: [54, 'M22-150V-35Q22 0 56-2M-6-100H54'],
  u: [86, 'M0-100V-45Q0 0 43 0Q86 0 86-45V-100M86-45V0'], v: [84, 'M0-100L42 0L84-100'], w: [136, 'M0-100L34 0L68-90L102 0L136-100'],
  x: [76, 'M0-100L76 0M76-100L0 0'], y: [86, 'M0-100L43-8M86-100L30 56'], z: [76, 'M2-100H74L2 0H76'],
};
const FAT = 46;

const spell = word => { // the word as one path, starting at x = 0
  const path = new Path2D(), holes = new Path2D(); // holes: the inside of round letters, too small to see through
  let w = 0;
  for (const ch of word.toLowerCase()) {
    const [wide, d] = LETTERS[ch] || [30, ''];
    path.addPath(new Path2D(d), new DOMMatrix().translate(w, 0));
    if (d.includes(BOWL) || ch === 'e') holes.addPath(new Path2D(ch === 'e' ? 'M6-60Q46-140 86-60Z' : BOWL), new DOMMatrix().translate(w, 0));
    w += wide + FAT + 7;
  }
  return { path, holes, w: w - FAT - 7 };
};

// One glossy word at the origin of x, in alphabet units
function candy(x, { path, holes }, [light, face, edge]) {
  x.lineCap = x.lineJoin = 'round';
  x.fillStyle = INK; x.fill(holes);
  const pass = (dx, dy, width, fill) => { x.save(); x.translate(dx, dy); x.lineWidth = width; x.strokeStyle = fill; x.stroke(path); x.restore(); };
  for (let d = 26; d >= 0; d -= 2) pass(0, d, FAT + 26, INK);
  for (let d = 18; d >= 0; d -= 1.500) pass(0, d, FAT + 2, d > 16 ? mix(edge, INK, 0.4) : edge);
  const { a, b, c, d, e, f } = x.getTransform(), top = blank(x.canvas.width, x.canvas.height), y = top.getContext('2d');
  y.setTransform(a, b, c, d, e, f);
  y.lineCap = y.lineJoin = 'round';
  const lay = (dx, dy, width, fill) => { y.save(); y.translate(dx, dy); y.lineWidth = width; y.strokeStyle = fill; y.stroke(path); y.restore(); };
  const wash = y.createLinearGradient(0, -190, 0, 24);
  wash.addColorStop(0, mix(light, '#FFFFFF', 0.25)); wash.addColorStop(0.55, face); wash.addColorStop(1, mix(face, edge, 0.16));
  lay(0, 0, FAT, mix(face, edge, 0.3)); // lower rim stays darker
  y.globalCompositeOperation = 'source-atop';
  lay(0, -5, FAT, '#FFFFFF');           // light catches the upper rim
  lay(0, -1, FAT - 9, wash);
  y.setLineDash([34, 19, 0.1, 400]);    // wet highlight: a dash and a dot
  lay(-10, -10, 8, 'rgb(255 255 255 / .92)');
  x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(top, 0, 0); x.restore();
  top.width = 0;
}

function drawLogo(x, w, h, found) {
  const [one, two] = LOGO_TEXT.map(spell), PUSH = 176, LINE = 196; // the second word has been shoved PUSH to the right
  const wide = Math.max(one.w + 30, two.w + PUSH) + FAT + 60, high = 165 + LINE + FAT + 90 + (/[gjpqy]/i.test(LOGO_TEXT[1]) ? 62 : 0);
  const tall = h > w * 0.95, room = tall ? Math.min(h * 0.55, w * 0.62) : h, k = Math.min((w * 0.97) / wide, room / high);
  const art = blank(wide * k, high * k), a = art.getContext('2d');
  a.scale(k, k); a.translate(FAT / 2 + 30, 165 + FAT / 2 + 26);
  const at = (dx, dy, turn, draw) => { a.save(); a.translate(dx, dy); a.rotate(turn); draw(); a.restore(); };
  at(6, 8, -0.035, () => candy(a, one, PINK));
  at(PUSH, LINE, 0, () => candy(a, two, GOLD));
  at(-30, LINE - 160, 0, () => nudge(a, 188, 0, 'push'));
  const x0 = (w - art.width) / 2, y0 = tall ? (h * 0.5 - art.height) * 0.45 : (h - art.height) / 2;
  x.save(); x.translate(x0, Math.max(0, y0)); peel(x, art, 7 * k); x.restore();
  if (tall) pile(x, w, h, Math.max(0, y0) + room, found);
}

// Twelve blocks standing on the bottom edge, each from another world. Which found worlds show changes with every visit
function pile(x, w, h, from, found) {
  const b = Math.min(w * 0.16, (h - from) / 3.35), rand = seeded(7), first = [4, 9, 0, 6, 11, 2, 7, 5, 8, 10, 1, 3], color = [0, 4, 2, 5, 6, 3, 1, 2, 0, 1, 4, 6];
  const mixed = list => list.map(v => [Math.random(), v]).sort((p, q) => p[0] - q[0]).map(p => p[1]);
  const known = found && mixed(WORLDS.map((_, n) => n).filter(n => found.has(WORLDS[n].name))).slice(0, 12);
  const order = !found ? first : known.length < 12 ? mixed([...known, ...Array(12 - known.length).fill(-1)]) : known; // -1 is still a mystery
  let i = 0;
  glow(x, w / 2, h - b * 1.4, b * 4, [0, 'rgb(255 246 200 / .42)'], [1, 'rgb(255 246 200 / 0)']);
  [5, 4, 3].forEach((count, row) => {
    for (let c = 0; c < count; c++, i++) {
      const world = order[i], cx = w / 2 + (c - (count - 1) / 2) * b * 1.03, cy = h - (row + 0.5) * b * 0.985 - 2;
      x.save(); x.translate(cx, cy); x.rotate((rand() - 0.5) * 0.09);
      if (world >= 0) {
        const { img, pad } = block(world, color[world] ?? (world * 5 + 2) % 7, Math.round(b));
        x.shadowColor = 'rgb(10 4 40 / .4)'; x.shadowBlur = b * 0.1; x.shadowOffsetY = b * 0.04;
        x.drawImage(img, -b / 2 - pad, -b / 2 - pad);
      } else mystery(x, b);
      x.restore();
    }
  });
}

function mystery(x, b) {
  const box = tileShape(0, 0, b * 0.92, b * 0.92, b * 0.24);
  x.fillStyle = 'rgb(28 14 60 / .82)'; x.fill(box);
  x.strokeStyle = 'rgb(255 255 255 / .38)'; x.lineWidth = Math.max(1, b * 0.035); x.setLineDash([b * 0.12, b * 0.09]); x.stroke(tileShape(0, 0, b * 0.8, b * 0.8, b * 0.18)); x.setLineDash([]);
  x.save(); x.scale(b / 100, b / 100); x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = 'rgb(255 255 255 / .8)'; x.lineWidth = 11;
  x.stroke(new Path2D('M-14-12Q-14-26 0-26Q15-26 15-12Q15-3 6 2Q0 6 0 12M0 27V27.100')); x.restore();
}

return { sticker, perkIcon, nudge, drawLogo };
})();
