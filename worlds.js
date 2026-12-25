// How each world looks and sounds. Rules never depend on this file.
//
// A world has:
//   paint   seven block colours, then stone for rubble and grey for a finished game
//   body    (x, cells, paint, s) draws one piece at the origin, one cell = s pixels
//   scene   (x, w, h, m) paints the backdrop, m = pixels per point on a 390pt wide phone
//   tray    [frame, inside, hole shade, hole]
//   drop    shape of the particles, mote = what drifts in the background, in moteColor
//   tone    oscillator, root note and scale for its sounds
'use strict';

const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const mix = (a, b, t) => {
  const [p, q] = [rgb(a), rgb(b)];
  return `#${p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join('')}`;
};
const STONE = 7, GREY = 8; // after the seven piece colours: rubble, then the look of a finished game
// Colours as [light, face, edge, index]
const palette = (faces, dark = '#10001C', lighten = 0.45) => [...faces, '#8E8A96', '#7C8794'].map((f, i) => [mix(f, '#FFFFFF', lighten), f, mix(f, dark, 0.5), i]);

const circle = (x, cx, cy, r, fill) => { x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fillStyle = fill; x.fill(); };
const poly = (x, pts, fill) => { x.beginPath(); pts.forEach(p => x.lineTo(...p)); x.closePath(); x.fillStyle = fill; x.fill(); };
const vertical = (x, h, ...stops) => { const g = x.createLinearGradient(0, 0, 0, h); stops.forEach(([at, c]) => g.addColorStop(at, c)); return g; };
const glow = (x, cx, cy, r, ...stops) => {
  const g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
  stops.forEach(([at, c]) => g.addColorStop(at, c));
  x.fillStyle = g;
  x.fillRect(cx - r, cy - r, r * 2, r * 2);
};
// Same scenery every time a world is painted
const seeded = seed => () => ((seed = (seed * 48271) % 2147483647) / 2147483647);

// ---------- Piece shapes ----------

// Outline of touching cells as one shape: round outer corners, small fillet in inner corners.
function outline(cells, s, inset, R, dy = 0) {
  const path = new Path2D(), has = new Set(cells.map(([r, c]) => `${r},${c}`));
  const at = (r, c) => has.has(`${r},${c}`);
  for (const [r, c] of cells) {
    [[-1, -1], [-1, 1], [1, 1], [1, -1]].forEach(([dr, dc], i) => {
      const v = at(r + dr, c), h = at(r, c + dc), d = at(r + dr, c + dc);
      const cx = (c + (dc > 0 ? 1 : 0)) * s, cy = (r + (dr > 0 ? 1 : 0)) * s + dy;
      const ix = cx - dc * inset, iy = cy - dr * inset;
      let pts;
      if (!v && !h) pts = [[ix, iy - dr * R], [ix - dc * R, iy]];
      else if (v && h) pts = d ? [[cx, cy]] : [[cx, iy], [ix, cy]];
      else pts = v ? [[ix, cy]] : [[cx, iy]];
      if (i % 2) pts.reverse();
      path[i ? 'lineTo' : 'moveTo'](...pts[0]);
      if (pts[1]) path.quadraticCurveTo(ix, iy, ...pts[1]);
    });
    path.closePath();
  }
  return path;
}

const everywhere = s => { const p = new Path2D(); p.rect(-s, -s, s * 11, s * 11); return p; };
const neighbour = (cells, r, c) => cells.some(([a, b]) => a === r && b === c);

// A solid with a thick front edge, then `inside` drawn on its clipped top face.
function solid(x, cells, [, face, edge], s, { inset = 0.04, R = 0.27, thick = 0.085, shine = 0.55 }, inside) {
  const depth = Math.max(2, Math.round(s * thick)), up = -Math.round(depth / 2);
  x.fillStyle = edge;
  for (let d = up + 1; d <= up + depth; d++) x.fill(outline(cells, s, inset * s, R * s, d));
  const rim = dy => { const p = everywhere(s); p.addPath(outline(cells, s, inset * s, R * s, dy)); return p; };
  x.save();
  x.clip(outline(cells, s, inset * s, R * s, up));
  x.fillStyle = face;
  x.fill(everywhere(s));
  x.translate(0, up);
  inside();
  x.translate(0, -up);
  x.fillStyle = `rgb(255 255 255 / ${shine})`;
  x.fill(rim(up + Math.max(1, Math.round(s * 0.05))), 'evenodd');
  x.fillStyle = `${edge}88`;
  x.fill(rim(up - Math.max(1, Math.round(s * 0.07))), 'evenodd');
  x.restore();
}

function jelly(x, cells, paint, s) {
  const [light, face] = paint;
  solid(x, cells, paint, s, {}, () => {
    for (const [r, c] of cells) { // one soft pillow per cell keeps cells countable
      const px = (c + 0.5) * s, py = (r + 0.5) * s, g = x.createRadialGradient(px, py - s * 0.16, s * 0.05, px, py, s * 0.6);
      g.addColorStop(0, light);
      g.addColorStop(1, `${face}00`);
      x.fillStyle = g;
      x.fillRect(c * s, r * s, s, s);
    }
    x.fillStyle = 'rgb(255 255 255 / .7)';
    for (const [r, c] of cells) { x.beginPath(); x.ellipse((c + 0.3) * s, (r + 0.25) * s, s * 0.12, s * 0.055, -0.45, 0, 7); x.fill(); }
  });
}

// Cut stones held together by one gold setting
function gem(x, cells, paint, s) {
  const [light, face, edge] = paint, gold = paint === WORLDS[1].paint[GREY] ? ['#B9C0C8', '#8A939E', '#4B525B'] : ['#FFE9A3', '#E0A52E', '#7A4A08'];
  solid(x, cells, gold, s, { inset: 0.03, R: 0.2, thick: 0.07, shine: 0.7 }, () => {});
  const ring = k => [[-1, -0.45], [-0.45, -1], [0.45, -1], [1, -0.45], [1, 0.45], [0.45, 1], [-0.45, 1], [-1, 0.45]].map(([a, b]) => [a * k, b * k]);
  for (const [r, c] of cells) {
    x.save();
    x.translate((c + 0.5) * s, (r + 0.5) * s - s * 0.03);
    const outer = ring(s * 0.4), table = ring(s * 0.22);
    poly(x, ring(s * 0.425), edge);
    outer.forEach((p, i) => {
      const q = outer[(i + 1) % 8], n = [(p[0] + q[0]) / s / 0.8, (p[1] + q[1]) / s / 0.8];
      const lit = -n[0] * 0.55 - n[1] * 0.85; // light from the upper left
      poly(x, [p, q, table[(i + 1) % 8], table[i]], lit > 0 ? mix(face, '#FFFFFF', lit * 0.6) : mix(face, edge, -lit * 0.85));
    });
    const g = x.createLinearGradient(-s * 0.2, -s * 0.2, s * 0.2, s * 0.2);
    g.addColorStop(0, light); g.addColorStop(0.5, face); g.addColorStop(1, mix(face, light, 0.55));
    poly(x, table, g);
    poly(x, [[-0.17, -0.05], [-0.05, -0.17], [0.06, -0.17], [-0.17, 0.06]].map(([a, b]) => [a * s, b * s]), 'rgb(255 255 255 / .75)');
    x.restore();
  }
}

function brick(x, cells, paint, s) {
  const [light, face, edge] = paint;
  solid(x, cells, paint, s, { inset: 0.025, R: 0.09, thick: 0.12, shine: 0.4 }, () => {
    for (const [r, c] of cells) {
      const px = (c + 0.5) * s, py = (r + 0.5) * s, R = s * 0.27;
      x.beginPath(); x.ellipse(px + s * 0.03, py + s * 0.09, R * 1.04, R, 0, 0, 7); x.fillStyle = `${edge}99`; x.fill();
      circle(x, px, py + s * 0.035, R, edge);
      const g = x.createLinearGradient(px, py - R, px, py + R);
      g.addColorStop(0, mix(face, light, 0.75)); g.addColorStop(1, face);
      circle(x, px, py - s * 0.02, R, g);
      x.beginPath(); x.arc(px, py - s * 0.02, R * 0.84, Math.PI * 1.05, Math.PI * 1.7);
      x.strokeStyle = 'rgb(255 255 255 / .75)'; x.lineWidth = s * 0.045; x.lineCap = 'round'; x.stroke();
    }
  });
}

// Silk lanterns: lit from inside, bamboo ribs, gold caps
function lantern(x, cells, paint, s) {
  const [light, face, edge] = paint;
  x.save();
  x.shadowColor = face;
  x.shadowBlur = s * 0.2;
  x.fillStyle = face;
  x.fill(outline(cells, s, s * 0.07, s * 0.3));
  x.restore();
  solid(x, cells, paint, s, { inset: 0.05, R: 0.3, thick: 0.05, shine: 0.25 }, () => {
    for (const [r, c] of cells) {
      const px = (c + 0.5) * s, py = (r + 0.5) * s, g = x.createRadialGradient(px, py + s * 0.04, 0, px, py, s * 0.62);
      g.addColorStop(0, '#FFFBE0'); g.addColorStop(0.28, mix(light, '#FFE9A0', 0.45)); g.addColorStop(0.75, `${face}CC`); g.addColorStop(1, `${edge}55`);
      x.fillStyle = g;
      x.fillRect(c * s, r * s, s, s);
      x.strokeStyle = `${edge}70`;
      x.lineWidth = Math.max(1, s * 0.022);
      for (const k of [-0.9, -0.45, 0, 0.45, 0.9]) {
        x.beginPath(); x.moveTo(px + k * s * 0.22, r * s); x.quadraticCurveTo(px + k * s * 0.6, py, px + k * s * 0.22, (r + 1) * s); x.stroke();
      }
    }
  });
  for (const [r, c] of cells) {
    for (const [on, y] of [[!neighbour(cells, r - 1, c), r + 0.045], [!neighbour(cells, r + 1, c), r + 0.885]]) {
      if (!on) continue;
      x.beginPath(); x.roundRect((c + 0.3) * s, y * s, s * 0.4, s * 0.075, s * 0.03);
      x.fillStyle = '#F7C948'; x.fill();
      x.fillStyle = 'rgb(255 255 255 / .55)'; x.fillRect((c + 0.33) * s, y * s, s * 0.34, s * 0.02);
    }
  }
}

function neon(x, cells, paint, s) {
  const [light, face] = paint, all = document.createElement('canvas'), pad = Math.ceil(s * 0.3);
  all.width = x.canvas.width; all.height = x.canvas.height;
  const y = all.getContext('2d');
  const tube = (a, b, color) => { // only the band between two outlines
    y.globalCompositeOperation = 'source-over';
    y.clearRect(0, 0, all.width, all.height);
    y.save(); y.translate(pad, pad);
    y.fillStyle = color; y.fill(outline(cells, s, s * a, s * 0.24));
    y.globalCompositeOperation = 'destination-out'; y.fill(outline(cells, s, s * b, s * 0.18));
    y.restore();
  };
  const [ox, oy] = [-pad, -pad];
  x.fillStyle = mix(face, '#0A0420', 0.72);
  x.fill(outline(cells, s, s * 0.06, s * 0.24));
  for (const [r, c] of cells) glow(x, (c + 0.5) * s, (r + 0.5) * s, s * 0.42, [0, `${face}B0`], [1, `${face}00`]);
  tube(0.05, 0.15, face);
  x.save(); x.shadowColor = face; x.shadowBlur = s * 0.24; x.drawImage(all, ox, oy); x.drawImage(all, ox, oy); x.restore();
  tube(0.082, 0.118, mix(light, '#FFFFFF', 0.6));
  x.drawImage(all, ox, oy);
  for (const [r, c] of cells) {
    x.beginPath(); x.roundRect((c + 0.4) * s, (r + 0.4) * s, s * 0.2, s * 0.2, s * 0.05); x.fillStyle = light; x.fill();
  }
}

function ice(x, cells, paint, s) {
  const [light, face, edge] = paint, rand = seeded(cells.length * 97 + 5);
  solid(x, cells, paint, s, { inset: 0.035, R: 0.17, thick: 0.1, shine: 0.85 }, () => {
    for (const [r, c] of cells) {
      const g = x.createLinearGradient(c * s, r * s, (c + 1) * s, (r + 1) * s);
      g.addColorStop(0, `${mix(light, '#FFFFFF', 0.35)}E0`); g.addColorStop(0.42, `${light}30`); g.addColorStop(0.7, `${edge}28`); g.addColorStop(1, `${light}B0`);
      x.fillStyle = g;
      x.fillRect(c * s, r * s, s, s);
      poly(x, [[0.12, 0.98], [0.62, 0.3], [0.78, 0.3], [0.28, 0.98]].map(([a, b]) => [(c + a) * s, (r + b) * s]), 'rgb(255 255 255 / .3)');
      x.strokeStyle = 'rgb(255 255 255 / .6)'; x.lineWidth = Math.max(1, s * 0.025);
      const a = (c + 0.55 + rand() * 0.3) * s, b = (r + 0.55 + rand() * 0.2) * s;
      x.beginPath(); x.moveTo(a, b); x.lineTo(a + s * 0.12, b + s * 0.13); x.lineTo(a + s * 0.07, b + s * 0.26); x.moveTo(a + s * 0.12, b + s * 0.13); x.lineTo(a + s * 0.24, b + s * 0.1); x.stroke();
    }
  });
  for (const [r, c] of cells) { // snow settles on every open top
    if (neighbour(cells, r - 1, c)) continue;
    const l = neighbour(cells, r, c - 1) ? 0 : 0.05, e = neighbour(cells, r, c + 1) ? 1 : 0.95, w = e - l;
    x.beginPath();
    x.moveTo((c + l) * s, (r + 0.13) * s);
    x.quadraticCurveTo((c + l) * s, (r - 0.04) * s, (c + l + w * 0.25) * s, (r - 0.03) * s);
    x.lineTo((c + e - w * 0.25) * s, (r - 0.03) * s);
    x.quadraticCurveTo((c + e) * s, (r - 0.04) * s, (c + e) * s, (r + 0.13) * s);
    x.quadraticCurveTo((c + e - w * 0.14) * s, (r + 0.3) * s, (c + e - w * 0.3) * s, (r + 0.16) * s);
    x.quadraticCurveTo((c + l + w * 0.5) * s, (r + 0.36) * s, (c + l + w * 0.36) * s, (r + 0.17) * s);
    x.quadraticCurveTo((c + l + w * 0.18) * s, (r + 0.28) * s, (c + l) * s, (r + 0.13) * s);
    x.fillStyle = '#FFFFFF'; x.fill();
  }
}

// Iced sponge: sprinkles, and one cream swirl per cell
function cake(x, cells, paint, s) {
  const [light, face] = paint, rand = seeded(cells.length * 131 + 17);
  const sprinkles = ['#FFFFFF', '#FFE03B', '#5BE0FF', '#FF5C9A', '#7BE05B'];
  solid(x, cells, [light, face, '#7A3F1C'], s, { inset: 0.04, R: 0.3, thick: 0.17, shine: 0.6 }, () => {
    x.lineCap = 'round';
    for (const [r, c] of cells) {
      for (let i = 0; i < 9; i++) {
        const a = i * 0.7 + rand() * 0.5, d = (0.33 + rand() * 0.1) * s, t = rand() * 3, px = (c + 0.5) * s + Math.cos(a) * d, py = (r + 0.5) * s + Math.sin(a) * d;
        x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(t) * s * 0.07, py + Math.sin(t) * s * 0.07);
        x.strokeStyle = sprinkles[i % 5]; x.lineWidth = s * 0.05; x.stroke();
      }
      const px = (c + 0.5) * s, py = (r + 0.5) * s;
      for (const [k, lobe, fill] of [[0.16, 0.115, '#E9C9A6'], [0.145, 0.105, '#FFF8EC']]) {
        for (let i = 0; i < 7; i++) circle(x, px + Math.cos(i * 0.9) * k * s, py + (k === 0.16 ? s * 0.035 : 0) + Math.sin(i * 0.9) * k * s, lobe * s, fill);
        circle(x, px, py, k * s, fill);
      }
      circle(x, px, py, s * 0.095, mix(face, '#000000', 0.12));
      circle(x, px - s * 0.03, py - s * 0.035, s * 0.03, '#FFFFFF');
    }
  });
}

function pixels(x, cells, paint, s) {
  const [light, face, edge] = paint, at = i => Math.round((i * s) / 8), rand = seeded(paint[3] * 77 + 13);
  const dot = (r, c, py, px, h, w, fill) => { x.fillStyle = fill; x.fillRect(c * s + at(px), r * s + at(py), at(px + w) - at(px), at(py + h) - at(py)); };
  const speck = Array.from({ length: 13 }, () => [1 + Math.floor(rand() * 6), 1 + Math.floor(rand() * 6), rand() < 0.5]);
  for (const [r, c] of cells) {
    dot(r, c, 0, 0, 8, 8, face);
    speck.forEach(([a, b, up]) => dot(r, c, a, b, 1, 1, up ? mix(face, light, 0.45) : mix(face, edge, 0.35)));
    for (const [a, b, h, w] of [[2, 3, 1, 2], [3, 2, 2, 4], [5, 3, 1, 2]]) dot(r, c, a, b, h, w, light); // ore
    dot(r, c, 3, 3, 1, 1, '#FFFFFF'); dot(r, c, 5, 4, 1, 1, edge); dot(r, c, 4, 5, 1, 1, edge);
    const n = [neighbour(cells, r - 1, c), neighbour(cells, r + 1, c), neighbour(cells, r, c - 1), neighbour(cells, r, c + 1)];
    if (!n[1]) { dot(r, c, 6, 0, 1, 8, mix(face, edge, 0.5)); dot(r, c, 7, 0, 1, 8, edge); }
    if (!n[3]) dot(r, c, 0, 7, 8, 1, edge);
    if (!n[2]) dot(r, c, 0, 0, 7, 1, mix(face, light, 0.8));
    if (!n[0]) dot(r, c, 0, 0, 1, n[3] ? 8 : 7, mix(light, '#FFFFFF', 0.4));
  }
}

// One slice per cell: watermelon, orange, lemon, kiwi, blueberry, plum, dragon fruit
function fruit(x, cells, paint, s) {
  const [light, face, edge, kind] = paint;
  solid(x, cells, paint, s, { inset: 0.04, R: 0.34, thick: 0.09, shine: 0.5 }, () => {
    for (const [r, c] of cells) {
      x.save();
      x.translate((c + 0.5) * s, (r + 0.5) * s);
      const seeds = (n, d, size, color) => { for (let i = 0; i < n; i++) { x.save(); x.rotate((i / n) * Math.PI * 2 + 0.2); x.beginPath(); x.ellipse(0, -d * s, size * s * 0.6, size * s, 0, 0, 7); x.fillStyle = color; x.fill(); x.restore(); } };
      const R = s * 0.39;
      if (kind === 1 || kind === 2 || kind === GREY) {
        circle(x, 0, 0, R, '#FFF9E4');
        for (let i = 0; i < 8; i++) {
          x.save(); x.rotate((i / 8) * Math.PI * 2);
          x.beginPath(); x.moveTo(0, -R * 0.12); x.lineTo(R * 0.3, -R * 0.82); x.quadraticCurveTo(0, -R * 1.02, -R * 0.3, -R * 0.82); x.closePath();
          x.fillStyle = i % 2 ? face : mix(face, light, 0.45); x.fill(); x.restore();
        }
      } else if (kind === 0) {
        circle(x, 0, 0, R, '#2E9E4B'); circle(x, 0, 0, R * 0.87, '#E9FFD9'); circle(x, 0, 0, R * 0.77, face);
        seeds(6, 0.17, 0.045, '#3A0A12');
      } else if (kind === 3) {
        circle(x, 0, 0, R, '#7A5230'); circle(x, 0, 0, R * 0.9, mix(face, '#D8F56A', 0.45)); circle(x, 0, 0, R * 0.34, '#F6FFD9');
        seeds(11, 0.2, 0.034, '#1E2A10');
      } else if (kind === 4) {
        const g = x.createRadialGradient(-R * 0.3, -R * 0.4, 0, 0, 0, R);
        g.addColorStop(0, light); g.addColorStop(1, mix(face, edge, 0.45));
        circle(x, 0, 0, R, g);
        poly(x, Array.from({ length: 10 }, (_, i) => { const d = (i % 2 ? 0.085 : 0.19) * s, a = i * Math.PI / 5; return [Math.sin(a) * d, -Math.cos(a) * d]; }), edge);
        circle(x, 0, 0, s * 0.05, light);
      } else if (kind === 5) {
        circle(x, 0, 0, R, edge); circle(x, 0, 0, R * 0.88, mix(face, '#FFD9F2', 0.55)); circle(x, 0, 0, R * 0.6, mix(face, '#FFFFFF', 0.12));
        x.beginPath(); x.ellipse(0, 0, s * 0.09, s * 0.14, 0.5, 0, 7); x.fillStyle = '#6B3A1A'; x.fill();
      } else {
        circle(x, 0, 0, R, mix(face, edge, 0.25)); circle(x, 0, 0, R * 0.84, '#FFFDF8');
        seeds(5, 0.09, 0.02, '#2A2030'); seeds(9, 0.18, 0.02, '#2A2030'); seeds(12, 0.26, 0.02, '#2A2030');
      }
      x.beginPath(); x.ellipse(-R * 0.42, -R * 0.55, R * 0.26, R * 0.11, -0.7, 0, 7); x.fillStyle = 'rgb(255 255 255 / .6)'; x.fill();
      x.restore();
    }
  });
}

// Cooling rock with colour still molten underneath
function magma(x, cells, paint, s) {
  const [light, face, edge] = paint;
  x.save(); x.shadowColor = face; x.shadowBlur = s * 0.22; x.fillStyle = face; x.fill(outline(cells, s, s * 0.06, s * 0.16)); x.restore();
  solid(x, cells, [light, face, edge], s, { inset: 0.035, R: 0.16, thick: 0.09, shine: 0.35 }, () => {
    const plates = [[[0.1, 0.1], [0.47, 0.08], [0.42, 0.33], [0.29, 0.43], [0.09, 0.4]], [[0.55, 0.08], [0.91, 0.1], [0.9, 0.47], [0.68, 0.42], [0.51, 0.31]],
      [[0.09, 0.49], [0.3, 0.53], [0.4, 0.68], [0.35, 0.91], [0.1, 0.9]], [[0.69, 0.51], [0.91, 0.56], [0.9, 0.9], [0.44, 0.92], [0.49, 0.7]]];
    for (const [r, c] of cells) {
      glow(x, (c + 0.5) * s, (r + 0.5) * s, s * 0.5, [0, '#FFFFFF'], [0.3, light], [1, `${face}00`]);
      for (const plate of plates) {
        const pts = plate.map(([a, b]) => [(c + a) * s, (r + b) * s]), top = Math.min(...pts.map(p => p[1])), low = Math.max(...pts.map(p => p[1]));
        const g = x.createLinearGradient(0, top, 0, low);
        g.addColorStop(0, mix('#6A4A55', face, 0.55)); g.addColorStop(1, mix('#2A1722', face, 0.3));
        poly(x, pts, g);
        x.strokeStyle = 'rgb(255 235 220 / .28)'; x.lineWidth = Math.max(1, s * 0.022);
        x.beginPath(); x.moveTo(...pts[0]); x.lineTo(...pts[1]); x.stroke();
      }
    }
  });
}

function knit(x, cells, paint, s) {
  const [light, face, edge] = paint, step = s / 4;
  solid(x, cells, [light, mix(face, edge, 0.5), edge], s, { inset: 0.03, R: 0.32, thick: 0.1, shine: 0.3 }, () => {
    for (const [r, c] of cells) for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) {
      const px = c * s + (b + 0.5) * step, py = r * s + (a + 0.5) * step, motif = (a === 1 || a === 2) && (b === 1 || b === 2);
      for (const side of [-1, 1]) { // each stitch is a small V of plump yarn
        x.save(); x.translate(px + side * step * 0.23, py); x.rotate(side * -0.5);
        x.beginPath(); x.ellipse(0, 0, step * 0.25, step * 0.62, 0, 0, 7);
        x.fillStyle = motif ? mix(light, '#FFFFFF', 0.7) : side < 0 ? mix(face, light, 0.32) : face; x.fill();
        x.strokeStyle = motif ? `${face}AA` : `${edge}70`; x.lineWidth = Math.max(0.6, s * 0.014); x.stroke();
        x.beginPath(); x.ellipse(-step * 0.07, -step * 0.12, step * 0.06, step * 0.3, 0, 0, 7); x.fillStyle = 'rgb(255 255 255 / .38)'; x.fill();
        x.restore();
      }
    }
  });
}

// Folded paper: four flaps per cell, lit from the upper left
function origami(x, cells, paint, s) {
  const [light, face, edge] = paint;
  solid(x, cells, paint, s, { inset: 0.035, R: 0.07, thick: 0.05, shine: 0.5 }, () => {
    for (const [r, c] of cells) {
      const p = (a, b) => [(c + a) * s, (r + b) * s];
      poly(x, [p(0, 0), p(1, 0), p(0.5, 0.5)], mix(face, '#FFFFFF', 0.42));
      poly(x, [p(0, 0), p(0.5, 0.5), p(0, 1)], mix(face, '#FFFFFF', 0.2));
      poly(x, [p(1, 0), p(1, 1), p(0.5, 0.5)], mix(face, edge, 0.12));
      poly(x, [p(0, 1), p(0.5, 0.5), p(1, 1)], mix(face, edge, 0.34));
      poly(x, [p(0.5, 0.2), p(0.8, 0.5), p(0.5, 0.8), p(0.2, 0.5)], 'rgb(20 10 40 / .16)');
      poly(x, [p(0.5, 0.17), p(0.79, 0.47), p(0.5, 0.47)], mix(face, '#FFFFFF', 0.72));
      poly(x, [p(0.5, 0.17), p(0.5, 0.47), p(0.21, 0.47)], '#FFFFFF');
      poly(x, [p(0.21, 0.47), p(0.5, 0.47), p(0.5, 0.77)], mix(face, '#FFFFFF', 0.55));
      poly(x, [p(0.5, 0.47), p(0.79, 0.47), p(0.5, 0.77)], mix(face, '#FFFFFF', 0.3));
    }
  });
}

// Rubble looks the same in every world, so it always reads as "not my piece": a rough cracked rock,
// matte and angular where every piece is glossy and square.
function rubble(x, cells, paint, s) {
  const at = (c, r) => list => list.map(([a, b]) => [(c + a / 100) * s, (r + b / 100) * s]);
  for (const [r, c] of cells) {
    const p = at(c, r), rock = [[27, 9], [60, 6], [84, 21], [94, 50], [87, 77], [64, 91], [30, 92], [9, 74], [6, 40]], top = [[36, 26], [60, 23], [70, 42], [57, 57], [33, 51]];
    poly(x, p(rock.map(([a, b]) => [a, b + 5])), '#262130');
    poly(x, p(rock), '#7F7A88');
    for (const [i, j, k, l, fill] of [[0, 1, 1, 0, '#D5D1D8'], [1, 2, 2, 1, '#BDB8C2'], [2, 3, 2, 2, '#96919F'], [3, 4, 3, 2, '#77717F'], [4, 5, 3, 3, '#5C5665'], [5, 6, 4, 3, '#524C5B'], [6, 7, 4, 4, '#625C6B'], [7, 8, 4, 4, '#918C99'], [8, 0, 0, 4, '#C4BFC9']]) poly(x, p([rock[i], rock[j], top[k], top[l]]), fill);
    poly(x, p(top), '#A9A4B0');
    x.lineJoin = x.lineCap = 'round';
    for (const [dy, color, width] of [[1.500, 'rgb(255 255 255 / .5)', 0.045], [0, '#2F2938', 0.05]]) { // cracks with a lit lower lip
      x.strokeStyle = color; x.lineWidth = Math.max(1, s * width);
      for (const line of [[[60, 7], [53, 27], [61, 42], [47, 58], [52, 74], [43, 91]], [[61, 42], [78, 51], [92, 47]], [[47, 58], [27, 62], [20, 78]]]) {
        x.beginPath(); p(line.map(([a, b]) => [a, b + dy])).forEach(q => x.lineTo(...q)); x.stroke();
      }
    }
  }
}

// ---------- Special tile badges: the same in every world, so they are learned once ----------

function badge(x, kind, cx, cy, s) { // the perk sticker of the same name, see art.js
  const size = Math.round(s * 0.8);
  x.drawImage(sticker(kind, size), Math.round(cx - size / 2), Math.round(cy - size / 2));
}

// ---------- Scenes ----------

function hills(x, w, h, base, bumps, fill, seed) {
  const rand = seeded(seed);
  x.beginPath(); x.moveTo(0, h);
  for (let i = 0; i <= bumps * 8; i++) {
    const p = i / (bumps * 8);
    x.lineTo(p * w, base - Math.sin(p * Math.PI * bumps + seed) * h * 0.035 - Math.sin(p * 9 + seed * 2) * h * 0.02 - rand() * h * 0.002);
  }
  x.lineTo(w, h); x.closePath(); x.fillStyle = fill; x.fill();
}

const SCENES = {
  lagoon(x, w, h, m) {
    x.fillStyle = vertical(x, h, [0, '#3AD0B8'], [0.45, '#1297AA'], [1, '#07507C']);
    x.fillRect(0, 0, w, h);
    glow(x, w * 0.5, h * 0.06, w * 0.8, [0, 'rgb(214 255 236 / .4)'], [1, 'rgb(214 255 236 / 0)']);
    for (const [a, b, o] of [[0.12, 0.16, 0.13], [0.42, 0.1, 0.1], [0.68, 0.2, 0.12]]) {
      poly(x, [[w * a, 0], [w * (a + b), 0], [w * (a + b * 2.4 - 0.25), h * 0.85], [w * (a - 0.4), h * 0.85]], `rgb(220 255 246 / ${o})`);
    }
    hills(x, w, h, h * 0.9, 2, '#0B6A8C', 1);
    hills(x, w, h, h * 0.95, 3, '#063F63', 4);
    const rand = seeded(11);
    for (let i = 0; i < 9; i++) { // seaweed
      const px = w * (i / 8) + (rand() - 0.5) * 20 * m, tall = (60 + rand() * 90) * m;
      x.beginPath(); x.moveTo(px, h); x.bezierCurveTo(px + 22 * m, h - tall * 0.4, px - 22 * m, h - tall * 0.7, px + 8 * m, h - tall);
      x.strokeStyle = i % 2 ? '#0E8A86' : '#0A6F7A'; x.lineWidth = (7 + rand() * 5) * m; x.lineCap = 'round'; x.stroke();
    }
  },
  cave(x, w, h, m) {
    x.fillStyle = vertical(x, h, [0, '#2A0F52'], [0.5, '#5A1F86'], [1, '#1B0736']);
    x.fillRect(0, 0, w, h);
    glow(x, w * 0.5, h * 0.12, w * 0.75, [0, 'rgb(255 120 230 / .6)'], [1, 'rgb(255 120 230 / 0)']);
    const rand = seeded(23);
    const crystal = (px, py, tall, wide, tilt, hue) => {
      x.save(); x.translate(px, py); x.rotate(tilt);
      const [a, b, c] = hue;
      poly(x, [[-wide, 0], [-wide, -tall * 0.72], [0, -tall], [0, 0]], a);
      poly(x, [[0, 0], [0, -tall], [wide, -tall * 0.72], [wide, 0]], b);
      poly(x, [[-wide, -tall * 0.72], [0, -tall], [wide, -tall * 0.72], [0, -tall * 0.6]], c);
      x.restore();
    };
    const hues = [['#8A3BE0', '#5B1FA8', '#D9A6FF'], ['#E04BC4', '#9A1F8C', '#FFB8F2'], ['#3F6BF0', '#233FB0', '#B0C8FF']];
    for (let i = 0; i < 15; i++) crystal(w * (i / 14), h + 10 * m, (70 + rand() * 120) * m, (12 + rand() * 13) * m, (rand() - 0.5) * 0.7, hues[i % 3]);
    for (let i = 0; i < 12; i++) crystal(w * (i / 11), -8 * m, (26 + rand() * 60) * m, (8 + rand() * 10) * m, Math.PI + (rand() - 0.5) * 0.6, hues[(i + 1) % 3]);
    for (let i = 0; i < 50; i++) circle(x, rand() * w, rand() * h, (0.6 + rand() * 1.4) * m, `rgb(255 235 255 / ${0.25 + rand() * 0.5})`);
  },
  toybox(x, w, h, m) {
    x.fillStyle = vertical(x, h, [0, '#FF9D4D'], [0.5, '#FF6F5E'], [1, '#D93A6A']);
    x.fillRect(0, 0, w, h);
    x.save(); x.translate(w / 2, h * 0.16); // sunburst
    for (let i = 0; i < 18; i += 2) poly(x, [[0, 0], [Math.cos(i * Math.PI / 9) * h, Math.sin(i * Math.PI / 9) * h], [Math.cos((i + 1) * Math.PI / 9) * h, Math.sin((i + 1) * Math.PI / 9) * h]], 'rgb(255 232 160 / .16)');
    x.restore();
    const rand = seeded(31), u = 34 * m, colors = palette(['#FFC928', '#2F9BFF', '#3CC45A', '#FF4F58', '#9C5BFF']);
    for (let row = 0; row < 4; row++) for (let px = -u * (row % 2); px < w;) { // heap of bricks
      const long = 2 + Math.floor(rand() * 3), keep = row < 2 || rand() < 0.62 - (row - 2) * 0.25;
      if (keep) {
        x.save(); x.translate(px, h - (row + 1) * u); x.globalAlpha = 0.92;
        brick(x, Array.from({ length: long }, (_, i) => [0, i]), colors[Math.floor(rand() * 5)], u);
        x.restore();
      }
      px += long * u;
    }
  },
  lanterns(x, w, h, m) {
    x.fillStyle = vertical(x, h, [0, '#0B1240'], [0.45, '#2A2470'], [0.74, '#8A3B6E'], [0.8, '#E2784F'], [0.801, '#3B2A5E'], [1, '#0C0E30']);
    x.fillRect(0, 0, w, h);
    const rand = seeded(41);
    for (let i = 0; i < 70; i++) circle(x, rand() * w, rand() * h * 0.55, (0.5 + rand() * 1.1) * m, `rgb(255 250 220 / ${0.3 + rand() * 0.6})`);
    glow(x, w * 0.82, h * 0.13, 95 * m, [0, 'rgb(255 244 200 / .6)'], [1, 'rgb(255 244 200 / 0)']);
    circle(x, w * 0.82, h * 0.13, 25 * m, '#FFF3C9');
    const water = h * 0.8; // old town by the river
    for (let i = 0, px = -10 * m; px < w; i++) {
      const wide = (52 + rand() * 34) * m, tall = (38 + rand() * 42) * m;
      x.fillStyle = '#1A1540'; x.fillRect(px, water - tall, wide, tall);
      x.beginPath(); x.moveTo(px - 9 * m, water - tall); x.quadraticCurveTo(px + wide * 0.25, water - tall - 6 * m, px + wide / 2, water - tall - 24 * m);
      x.quadraticCurveTo(px + wide * 0.75, water - tall - 6 * m, px + wide + 9 * m, water - tall); x.closePath(); x.fillStyle = '#120E33'; x.fill();
      for (let k = 0; k < 3; k++) if (rand() < 0.75) {
        x.fillStyle = '#FFC45A'; x.fillRect(px + wide * (0.16 + k * 0.27), water - tall * 0.62, wide * 0.14, tall * 0.3);
        x.fillStyle = 'rgb(255 180 80 / .28)'; x.fillRect(px + wide * (0.14 + k * 0.27), water + 4 * m, wide * 0.18, (30 + rand() * 60) * m);
      }
      px += wide;
    }
    const lamps = ['#FF4B4B', '#FFB02E', '#FF6FA8', '#5BD0FF', '#8BE05B'];
    for (const [y0, sag, count] of [[0.0, 0.055, 7], [0.025, 0.085, 6]]) { // strings of lanterns
      const yAt = p => h * (y0 + sag * 4 * p * (1 - p));
      x.beginPath(); for (let i = 0; i <= 30; i++) x.lineTo(w * i / 30, yAt(i / 30));
      x.strokeStyle = '#0A0B28'; x.lineWidth = 1.5 * m; x.stroke();
      for (let i = 0; i < count; i++) {
        const p = (i + 0.5) / count, px = w * p, py = yAt(p) + 11 * m, color = lamps[(i + count) % 5];
        glow(x, px, py, 34 * m, [0, `${color}99`], [1, `${color}00`]);
        x.beginPath(); x.ellipse(px, py, 9 * m, 10.5 * m, 0, 0, 7); x.fillStyle = color; x.fill();
        x.beginPath(); x.ellipse(px, py, 4 * m, 10 * m, 0, 0, 7); x.fillStyle = 'rgb(255 245 200 / .6)'; x.fill();
      }
    }
  },
  arcade(x, w, h, m) {
    x.fillStyle = vertical(x, h, [0, '#0A0324'], [0.5, '#2B0A5C'], [0.72, '#8A1A8F'], [0.721, '#0E0430'], [1, '#05010F']);
    x.fillRect(0, 0, w, h);
    const rand = seeded(53), horizon = h * 0.72, R = w * 0.33;
    for (let i = 0; i < 70; i++) circle(x, rand() * w, rand() * h * 0.5, (0.5 + rand()) * m, `rgb(200 240 255 / ${0.3 + rand() * 0.6})`);
    glow(x, w / 2, horizon - R * 0.4, R * 2, [0, 'rgb(255 60 180 / .55)'], [1, 'rgb(255 60 180 / 0)']);
    x.save(); x.beginPath(); x.rect(0, 0, w, horizon); x.clip();
    circle(x, w / 2, horizon - R * 0.4, R, vertical(x, h, [0.42, '#FFE45C'], [0.72, '#FF2E9A']));
    x.fillStyle = '#5A1378';
    for (let i = 0; i < 6; i++) x.fillRect(0, horizon - R * (0.08 + i * 0.17), w, R * (0.085 - i * 0.011));
    x.restore();
    x.strokeStyle = '#22E6FF'; x.lineWidth = 1.4 * m; x.shadowColor = '#22E6FF'; x.shadowBlur = 8 * m;
    x.beginPath();
    for (let i = -14; i <= 14; i++) { x.moveTo(w / 2 + i * 13 * m, horizon); x.lineTo(w / 2 + i * 85 * m, h); }
    for (let i = 0; i < 12; i++) { const y = horizon + (h - horizon) * (i / 11) ** 2; x.moveTo(0, y); x.lineTo(w, y); }
    x.globalAlpha = 0.75; x.stroke(); x.globalAlpha = 1; x.shadowBlur = 0;
  },
  peak(x, w, h, m) {
    x.fillStyle = vertical(x, h, [0, '#2E6BC6'], [0.5, '#6DB6EC'], [0.85, '#CDEBFA'], [1, '#FFFFFF']);
    x.fillRect(0, 0, w, h);
    for (const [y, color] of [[0.05, '#7CFFD0'], [0.09, '#9FB8FF'], [0.13, '#D9A6FF']]) { // aurora
      x.beginPath(); x.moveTo(0, h * y);
      x.bezierCurveTo(w * 0.3, h * (y - 0.07), w * 0.6, h * (y + 0.1), w, h * (y - 0.02));
      x.lineTo(w, h * (y + 0.06)); x.bezierCurveTo(w * 0.6, h * (y + 0.18), w * 0.3, h * (y + 0.02), 0, h * (y + 0.08));
      x.closePath(); x.globalAlpha = 0.28; x.fillStyle = color; x.fill(); x.globalAlpha = 1;
    }
    const mountain = (cx, top, wide, body, shade) => {
      const base = h * 0.93, T = h * top;
      poly(x, [[cx - wide, base], [cx, T], [cx + wide, base]], body);
      poly(x, [[cx, T], [cx + wide, base], [cx + wide * 0.15, base]], shade);
      const k = 0.3, y = T + (base - T) * k;
      poly(x, [[cx, T], [cx + wide * k, y], [cx + wide * k * 0.45, y - 9 * m], [cx + wide * k * 0.1, y + 10 * m], [cx - wide * k * 0.4, y - 7 * m], [cx - wide * k, y]], '#FFFFFF');
    };
    mountain(w * 0.16, 0.52, w * 0.5, '#5C8FCC', '#4A78B8');
    mountain(w * 0.86, 0.48, w * 0.55, '#5587C8', '#416FB2');
    mountain(w * 0.5, 0.6, w * 0.5, '#457ABF', '#3462A6');
    const rand = seeded(61);
    hills(x, w, h, h * 0.92, 2, '#E4F4FD', 2);
    for (let i = 0; i < 13; i++) {
      const px = w * (i / 12), py = h * (0.94 + rand() * 0.05), t = (34 + rand() * 34) * m;
      for (let k = 0; k < 3; k++) {
        const y = py - t * k * 0.27, half = t * (0.34 - k * 0.08);
        poly(x, [[px - half, y], [px, y - t * 0.45], [px + half, y]], '#1F5F7A');
        poly(x, [[px - half * 0.5, y - t * 0.225], [px, y - t * 0.45], [px + half * 0.5, y - t * 0.225], [px, y - t * 0.17]], '#FFFFFF');
      }
    }
    hills(x, w, h, h * 0.985, 3, '#FFFFFF', 5);
  },
  bakery(x, w, h, m) {
    x.fillStyle = vertical(x, h, [0, '#E85C9C'], [0.5, '#F58FB8'], [1, '#B8427F']);
    x.fillRect(0, 0, w, h);
    const rand = seeded(71);
    for (let i = 0; i < 46; i++) circle(x, rand() * w, rand() * h, (3 + rand() * 6) * m, 'rgb(255 255 255 / .13)');
    const drip = (color, base, seed) => { // chocolate running down from the top
      const q = seeded(seed), step = w / 11;
      x.beginPath(); x.moveTo(0, 0);
      for (let i = 0; i < 11; i++) {
        const long = base + q() * 46 * m;
        x.lineTo(i * step, base * 0.6); x.lineTo(i * step, long); x.arc((i + 0.36) * step, long, step * 0.36, Math.PI, 0, true); x.lineTo((i + 0.72) * step, base * 0.75);
        x.quadraticCurveTo((i + 0.86) * step, base * 0.5, (i + 1) * step, base * 0.6);
      }
      x.lineTo(w, 0); x.closePath(); x.fillStyle = color; x.fill();
    };
    drip('#8A4524', 34 * m, 3); drip('#5E2A14', 18 * m, 8);
    hills(x, w, h, h * 0.89, 2, '#FFD7E8', 3);
    for (let i = 0; i < 6; i++) { // lollipops
      const px = w * (0.06 + i * 0.176), top = h * (0.8 + (i % 3) * 0.035), R = (19 + (i % 2) * 7) * m, color = ['#FF4F7B', '#7A5BFF', '#28C4C9', '#FF9A2E'][i % 4];
      x.fillStyle = '#FFFFFF'; x.fillRect(px - 2.5 * m, top, 5 * m, h - top);
      circle(x, px, top, R, color);
      x.strokeStyle = 'rgb(255 255 255 / .85)'; x.lineWidth = 4 * m; x.beginPath();
      for (let k = 0; k < 40; k++) x.lineTo(px + Math.cos(k * 0.4) * R * k / 44, top + Math.sin(k * 0.4) * R * k / 44);
      x.stroke();
    }
    hills(x, w, h, h * 0.95, 3, '#FFF3E2', 6);
  },
  mine(x, w, h, m) {
    const u = Math.max(4, Math.round(13 * m)), cols = Math.ceil(w / u), rows = Math.ceil(h / u), rand = seeded(83), put = (c, r, fill, cw = 1, ch = 1) => { x.fillStyle = fill; x.fillRect(c * u, r * u, cw * u, ch * u); };
    for (let r = 0; r < rows; r++) put(0, r, mix('#2F73D6', '#A8E0FF', Math.min(1, Math.floor(r / 3) * 3 / rows * 1.35)), cols);
    put(cols - 7, 3, '#FFE36B', 4, 4); put(cols - 6, 4, '#FFF6BF', 2, 2);
    for (const [c, r, k] of [[1, 7, 7], [cols - 11, 12, 8], [3, 20, 6], [cols - 8, 27, 6]]) { put(c, r, 'rgb(255 255 255 / .75)', k); put(c + 1, r - 1, 'rgb(255 255 255 / .75)', k - 3); put(c + 1, r + 1, 'rgb(220 240 255 / .6)', k - 1); }
    for (let c = 0; c < cols; c++) {
      const top = Math.round(rows * 0.76 + Math.sin(c * 0.35) * 2 + Math.sin(c * 0.13 + 2) * 2);
      for (let r = top; r < rows; r++) {
        const d = r - top, q = rand();
        let fill = d === 0 ? '#7BE04B' : d === 1 ? '#4CB52E' : d < 5 ? (q < 0.3 ? '#7A4A26' : '#8F5A30') : (q < 0.3 ? '#5B6170' : '#6B7283');
        if (d > 5 && q > 0.93) fill = ['#FFCE3B', '#3BE0FF', '#FF4F6E', '#5BE06B'][Math.floor(rand() * 4)];
        put(c, r, fill);
      }
      if (c % 9 === 4) { for (let k = 1; k < 5; k++) put(c, top - k, '#6B3F1E'); put(c - 2, top - 7, '#3C9E2E', 5, 3); put(c - 1, top - 8, '#5BC94A', 3, 1); put(c - 1, top - 6, '#5BC94A', 1, 1); }
    }
  },
  orchard(x, w, h, m) {
    x.fillStyle = vertical(x, h, [0, '#3FB56A'], [0.5, '#8FD65B'], [1, '#2C8A4A']);
    x.fillRect(0, 0, w, h);
    glow(x, w * 0.5, h * 0.3, w * 0.9, [0, 'rgb(255 250 170 / .34)'], [1, 'rgb(255 250 170 / 0)']);
    const leaf = (px, py, long, turn, color) => {
      x.save(); x.translate(px, py); x.rotate(turn);
      x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(long * 0.4, -long * 0.34, long, 0); x.quadraticCurveTo(long * 0.4, long * 0.34, 0, 0); x.fillStyle = color; x.fill();
      x.strokeStyle = 'rgb(255 255 255 / .28)'; x.lineWidth = 1.6 * m; x.beginPath(); x.moveTo(0, 0); x.lineTo(long * 0.92, 0); x.stroke();
      x.restore();
    };
    const rand = seeded(97);
    for (let i = 0; i < 26; i++) leaf(i % 2 ? w * (0.9 + rand() * 0.15) : w * (rand() * 0.15 - 0.05), h * (0.1 + (i / 26) * 0.72), (46 + rand() * 40) * m, (i % 2 ? Math.PI : 0) + (rand() - 0.5) * 1.5, ['#2E9E4B', '#1E7A3E', '#56BF4A'][i % 3]);
    const flap = w / 9; // market awning
    for (let i = 0; i < 9; i++) {
      x.fillStyle = i % 2 ? '#F2663B' : '#D93A3F'; x.fillRect(i * flap, 0, flap + 1, 40 * m);
      circle(x, (i + 0.5) * flap, 40 * m, flap / 2, i % 2 ? '#F2663B' : '#D93A3F');
    }
    x.fillStyle = 'rgb(60 10 20 / .22)'; x.fillRect(0, 0, w, 9 * m);
    const y = h * 0.86; // crates of fruit
    for (let i = 0; i < 34; i++) { const R = (12 + rand() * 6) * m, px = rand() * w, py = y - rand() * 15 * m, color = ['#FF4B4B', '#FF9A2E', '#FFD83B', '#8E4BE0', '#5BC94A'][i % 5]; circle(x, px, py, R, color); circle(x, px - R * 0.3, py - R * 0.35, R * 0.22, 'rgb(255 255 255 / .6)'); }
    for (let i = 0; i < 5; i++) { x.fillStyle = i % 2 ? '#A8682F' : '#BD7A3A'; x.fillRect(0, y + i * h * 0.03, w, h * 0.028); }
    for (const px of [0.02, 0.34, 0.64, 0.94]) { x.fillStyle = '#8A5224'; x.fillRect(w * px, y - 4 * m, 13 * m, h); }
  },
  forge(x, w, h, m) {
    x.fillStyle = vertical(x, h, [0, '#1C0A18'], [0.45, '#5A1420'], [0.8, '#C23A1A'], [1, '#FF8A1F']);
    x.fillRect(0, 0, w, h);
    glow(x, w * 0.5, h * 0.62, w * 0.9, [0, 'rgb(255 150 40 / .75)'], [1, 'rgb(255 90 20 / 0)']);
    for (let i = 0; i < 7; i++) circle(x, w * (0.5 + Math.sin(i * 1.7) * 0.16), h * (0.5 - i * 0.055), (34 + i * 13) * m, `rgb(40 14 26 / ${0.5 - i * 0.05})`); // smoke
    poly(x, [[-w * 0.1, h * 0.96], [w * 0.36, h * 0.58], [w * 0.64, h * 0.58], [w * 1.1, h * 0.96]], '#2A0F1C');
    poly(x, [[w * 0.36, h * 0.58], [w * 0.64, h * 0.58], [w * 0.58, h * 0.6], [w * 0.42, h * 0.6]], '#FFD23B');
    x.lineCap = x.lineJoin = 'round'; x.shadowColor = '#FF7A1F'; x.shadowBlur = 16 * m;
    for (const [color, width] of [['#FF6A1A', 11], ['#FFD84B', 4]]) for (const pts of [[[0.46, 0.59], [0.42, 0.68], [0.47, 0.75], [0.36, 0.86], [0.4, 0.95]], [[0.55, 0.59], [0.6, 0.7], [0.56, 0.78], [0.68, 0.88], [0.66, 0.96]]]) {
      x.beginPath(); pts.forEach(([a, b]) => x.lineTo(a * w, b * h)); x.strokeStyle = color; x.lineWidth = width * m; x.stroke();
    }
    x.shadowBlur = 0;
    const rand = seeded(103);
    for (let i = 0; i < 12; i++) { const px = w * (i / 11), t = (50 + rand() * 110) * m, k = (17 + rand() * 20) * m; poly(x, [[px - k, h], [px - k * 0.2, h - t], [px + k * 0.35, h - t * 0.8], [px + k, h]], i % 2 ? '#170811' : '#220C17'); }
    x.fillStyle = vertical(x, h, [0.9, '#FFE05A'], [0.93, '#FF8A1F'], [1, '#D9310F']); x.fillRect(0, h * 0.915, w, h); // lava lake
    for (let i = 0; i < 26; i++) { x.beginPath(); x.ellipse(rand() * w, h * (0.925 + rand() * 0.07), (10 + rand() * 26) * m, 2.2 * m, 0, 0, 7); x.fillStyle = i % 2 ? 'rgb(255 244 170 / .75)' : 'rgb(150 24 10 / .5)'; x.fill(); }
    const hump = (cx, R, thick) => { // the back of the dragon, rising and diving
      const cy = h * 0.93;
      for (let a = 0.2; a < 0.85; a += 0.15) { // fins lean back like a sail
        const t = Math.PI * (1 + a), q = R + thick * 0.42, tall = thick * (0.45 + Math.sin(a * Math.PI) * 0.75), p = (turn, d) => [cx + Math.cos(t + turn) * d, cy + Math.sin(t + turn) * d];
        poly(x, [p(-0.02, q - 2), p(-0.3, q + tall), p(0.4, q - 2)], '#FF8A1F'); poly(x, [p(0.05, q - 2), p(-0.24, q + tall * 0.72), p(0.3, q - 2)], '#FFD24A');
      }
      for (const [color, width, off] of [['#FF9A2E', 1.1, 0], ['#8E1230', 0.94, 0], ['#C4203A', 0.5, 0.18]]) { x.strokeStyle = color; x.lineWidth = thick * width; x.lineCap = 'butt'; x.beginPath(); x.arc(cx, cy, R + thick * off, Math.PI, 0); x.stroke(); }
      x.strokeStyle = 'rgb(255 200 90 / .55)'; x.lineWidth = 2 * m; for (let a = 0.12; a < 0.95; a += 0.11) { x.beginPath(); x.arc(cx + Math.cos(Math.PI * (1 + a)) * R, cy + Math.sin(Math.PI * (1 + a)) * R, thick * 0.26, Math.PI * (1 + a) - 1.4, Math.PI * (1 + a) + 1.4); x.stroke(); }
      for (const side of [-1, 1]) { x.beginPath(); x.ellipse(cx + side * R, cy, thick * 0.95, 5 * m, 0, 0, 7); x.fillStyle = '#FFE05A'; x.fill(); }
    };
    hump(w * 0.2, 46 * m, 32 * m); hump(w * 0.55, 34 * m, 25 * m); hump(w * 0.82, 23 * m, 17 * m);
    for (let i = 0; i < 9; i++) { const px = w * (i / 8), t = (24 + rand() * 46) * m; poly(x, [[px - 20 * m, 0], [px + 20 * m, 0], [px + 3 * m, t]], '#12060E'); }
  },
  sweater(x, w, h, m) { // a landscape knitted stitch by stitch
    const u = 7.5 * m, cols = Math.ceil(w / u), rows = Math.ceil(h / u) + 1, rand = seeded(107);
    const sky = ['#FFAE14', '#FFBB22', '#FFC733', '#FFD248', '#FFDC62', '#FFE680', '#FFEFA6'], cream = '#FFF8E4';
    const clouds = [[0.1, 0.235, 7], [0.93, 0.2, 8], [0.72, 0.045, 6]].map(([a, b, k]) => [a * cols, b * rows, k]);
    const ridge = (c, base, size, phase) => base * rows + Math.sin(c / cols * 7 + phase) * size + Math.sin(c / cols * 15 + phase * 2) * size * 0.35;
    const hill = [[0.735, 5, 0.4, '#FF6B8E', '#F2527A'], [0.8, 4.500, 2.6, '#E0336E', '#C9235F'], [0.875, 3.500, 5, '#8A2C9C', '#74208A'], [0.945, 2.500, 1.2, '#19A38F', '#128A7C']];
    const colorAt = (c, r) => {
      for (let i = hill.length - 1; i >= 0; i--) {
        const [base, size, phase, a, b] = hill[i], top = ridge(c, base, size, phase), d = r - top;
        if (d < 0) continue;
        if (d < 1.300) return cream;                                            // snow along every ridge
        if (Math.floor(d) === 4 && c % 4 < 2) return cream;                     // a dotted band, like a jumper
        return (Math.floor(d) + c) % 6 === 0 && Math.floor(d) % 3 === 0 ? mix(a, '#FFFFFF', 0.35) : Math.floor(d / 2) % 2 ? b : a;
      }
      for (const [cx, cy, k] of clouds) if (((c - cx) / k) ** 2 + ((r - cy) / (k * 0.36)) ** 2 < 1 || ((c - cx + k * 0.2) / (k * 0.5)) ** 2 + ((r - cy + k * 0.3) / (k * 0.4)) ** 2 < 1) return cream;
      return sky[Math.max(0, Math.min(6, Math.floor(r / rows * 9.5)))];
    };
    x.fillStyle = '#D9680F'; x.fillRect(0, 0, w, h);
    for (let r = -1; r < rows; r++) for (let c = 0; c < cols; c++) {
      const color = colorAt(c, r), px = c * u, py = r * u;
      for (const [a, b, fill] of [[0, 0.5, mix(color, '#FFFFFF', 0.2)], [1, 0.5, mix(color, '#E0350F', 0.1)]]) poly(x, [[px + a * u, py], [px + b * u, py + u * 0.42], [px + b * u, py + u * 1.18], [px + a * u, py + u * 0.76]], fill);
      x.fillStyle = 'rgb(120 30 20 / .13)'; x.fillRect(px - 0.4 * m, py, 0.8 * m, u);
    }
    const yarn = (cx, cy, R, light, face, edge) => { // a ball of wool
      x.save(); x.shadowColor = 'rgb(60 5 40 / .45)'; x.shadowBlur = 10 * m; x.shadowOffsetY = 4 * m; circle(x, cx, cy, R, face); x.restore();
      x.save(); x.beginPath(); x.arc(cx, cy, R, 0, 7); x.clip();
      x.lineWidth = R * 0.1;
      for (const [turn, from, to] of [[0.7, -1.2, 1.2], [-0.75, -0.95, 0.35], [2.1, -0.95, -0.15]]) {
        x.save(); x.translate(cx, cy); x.rotate(turn);
        for (let k = from; k <= to; k += 0.17) { x.beginPath(); x.ellipse(0, k * R * 1.1, R * 1.05, R * 0.42, 0, 0.15, Math.PI - 0.15); x.strokeStyle = mix(face, edge, 0.35); x.stroke(); x.translate(0, -R * 0.055); x.strokeStyle = mix(face, light, 0.55); x.stroke(); x.translate(0, R * 0.055); }
        x.restore();
      }
      glow(x, cx - R * 0.35, cy - R * 0.45, R * 1.1, [0, 'rgb(255 255 255 / .5)'], [1, 'rgb(255 255 255 / 0)']);
      glow(x, cx + R * 0.5, cy + R * 0.7, R * 1.1, [0, `${edge}90`], [1, `${edge}00`]);
      x.restore();
    };
    const needle = (ax, ay, bx, by) => { x.lineCap = 'round'; for (const [color, width] of [['#5E1534', 8], ['#FFE2B0', 5]]) { x.strokeStyle = color; x.lineWidth = width * m; x.beginPath(); x.moveTo(ax, ay); x.lineTo(bx, by); x.stroke(); } circle(x, bx, by, 8 * m, '#5E1534'); circle(x, bx, by, 6 * m, '#FF5FA6'); circle(x, bx - 2 * m, by - 2 * m, 2 * m, '#FFFFFF'); };
    needle(w * 0.12, h * 0.97, w * 0.33, h * 0.795); needle(w * 0.2, h * 0.98, w * 0.045, h * 0.8);
    yarn(w * 0.15, h * 0.955, 46 * m, '#FFC1C9', '#F2384C', '#7E0B2A'); yarn(w * 0.5, h * 0.99, 36 * m, '#FFF0A8', '#FFBE1A', '#A85A00'); yarn(w * 0.86, h * 0.945, 52 * m, '#A9F0FF', '#2AA6E8', '#0B4C94');
    for (let i = 0; i < 26; i++) circle(x, rand() * w, rand() * h * 0.7, (1 + rand() * 1.6) * m, 'rgb(255 255 255 / .85)');
  },
  sakura(x, w, h, m) {
    x.fillStyle = vertical(x, h, [0, '#5E6FC4'], [0.4, '#B788CF'], [0.72, '#F7A6B5'], [1, '#F7C4B0']);
    x.fillRect(0, 0, w, h);
    const cut = (draw, blur = 12) => { x.save(); x.shadowColor = 'rgb(50 20 80 / .45)'; x.shadowBlur = blur * m; x.shadowOffsetY = 4 * m; draw(); x.restore(); };
    cut(() => circle(x, w * 0.5, h * 0.6, w * 0.33, '#F0524F'));
    cut(() => { poly(x, [[w * -0.1, h * 0.86], [w * 0.4, h * 0.6], [w * 0.5, h * 0.6], [w * 1.1, h * 0.86]], '#7A6BC2'); });
    poly(x, [[w * 0.4, h * 0.6], [w * 0.5, h * 0.6], [w * 0.68, h * 0.678], [w * 0.58, h * 0.665], [w * 0.5, h * 0.69], [w * 0.4, h * 0.663], [w * 0.29, h * 0.657]], '#FFFFFF');
    [['#9A7FD1', 0.83, 2, 1], ['#D987B5', 0.875, 3, 4], ['#F2A0B0', 0.92, 2, 7], ['#FFD5CC', 0.965, 3, 2]].forEach(([color, base, bumps, seed]) => cut(() => hills(x, w, h, h * base, bumps, color, seed)));
    const flower = (px, py, R, turn) => {
      x.save(); x.translate(px, py); x.rotate(turn);
      for (let i = 0; i < 5; i++) { x.rotate(Math.PI * 0.4); x.beginPath(); x.ellipse(0, -R * 0.62, R * 0.36, R * 0.52, 0, 0, 7); x.fillStyle = i % 2 ? '#FFC9DB' : '#FFDDE8'; x.fill(); }
      circle(x, 0, 0, R * 0.2, '#E2487A'); x.restore();
    };
    const rand = seeded(113);
    x.lineCap = 'round'; x.strokeStyle = '#4A2A4E';
    for (const side of [0, 1]) { // branches from both top corners
      x.save(); if (side) { x.translate(w, h * 0.05); x.scale(-1, 1); }
      x.lineWidth = 8 * m; x.beginPath(); x.moveTo(-10 * m, h * 0.1); x.quadraticCurveTo(w * 0.12, h * 0.1, w * 0.27, h * 0.02); x.stroke();
      x.lineWidth = 4 * m; x.beginPath(); x.moveTo(w * 0.09, h * 0.094); x.quadraticCurveTo(w * 0.14, h * 0.13, w * 0.2, h * 0.14); x.stroke();
      for (let i = 0; i < 13; i++) flower(w * rand() * 0.27, h * (0.015 + rand() * 0.125), (8 + rand() * 8) * m, rand() * 6);
      x.restore();
    }
  },
};

const JELLY = [
  ['#FF8E9B', '#F8354F', '#A30D31'], ['#FFBE5C', '#FF8412', '#B54A00'], ['#FFF08A', '#FFCB05', '#BC7F00'],
  ['#B6F56A', '#52CC2E', '#1D7A1A'], ['#8BEBFF', '#1FB4FA', '#0464B0'], ['#D3AEFF', '#9350F5', '#5220A9'],
  ['#FFB0E4', '#F552BB', '#A01674'], ['#C9C5CF', '#8E8A96', '#46414F'], ['#8FB0BA', '#5F8490', '#37545F'],
];

const MAJOR = [0, 2, 4, 7, 9], MINOR = [0, 3, 5, 7, 10], SAKURA = [0, 1, 5, 7, 8], BLUES = [0, 3, 5, 6, 10];
const WORLDS = [
  { name: 'Vịnh Rau Câu', body: jelly, paint: JELLY, scene: SCENES.lagoon, deep: '#062C3D',
    tray: ['#0B6279', '#062C3D', '#04222F', '#0A3A4E'], drop: 'ball', mote: 'bubble', tone: ['triangle', 392, MAJOR] },
  { name: 'Hang Đá Quý', body: gem, paint: palette(['#F5204E', '#FF7A14', '#FFC814', '#12B85C', '#2478FF', '#9A3DFF', '#FF4FC4']), scene: SCENES.cave, deep: '#1E0838',
    tray: ['#7A3FB0', '#1E0A3A', '#12042A', '#32165A'], drop: 'shard', mote: 'spark', tone: ['sine', 523, MAJOR] },
  { name: 'Hộp Đồ Chơi', body: brick, paint: palette(['#EF2B3A', '#FF8A00', '#FFCE00', '#2DB34A', '#1787F0', '#8B4DF0', '#FF6BB5'], '#200010'), scene: SCENES.toybox, deep: '#5A1230',
    tray: ['#B02A50', '#5E1534', '#430B24', '#782044'], drop: 'cube', mote: 'spark', tone: ['square', 330, MAJOR] },
  { name: 'Đêm Đèn Lồng', body: lantern, paint: palette(['#EE2F2F', '#FF7F11', '#F5B400', '#3FAE4A', '#1E9BD8', '#8D4BE0', '#F0509A'], '#2A0820'), scene: SCENES.lanterns, deep: '#120E33',
    tray: ['#8A5A24', '#15123A', '#0B0926', '#231E54'], drop: 'ball', mote: 'ember', tone: ['triangle', 294, MINOR] },
  { name: 'Phố Neon', body: neon, paint: palette(['#FF2E63', '#FF8A1F', '#FFE81F', '#2BFF88', '#22D8FF', '#A05BFF', '#FF3BE0'], '#0A0420'), scene: SCENES.arcade, deep: '#12032E',
    tray: ['#22D8FF', '#0A0420', '#050112', '#170A38'], drop: 'cube', mote: 'pixel', tone: ['sawtooth', 220, MINOR] },
  { name: 'Đỉnh Tuyết', body: ice, paint: palette(['#FF2F55', '#FF7F1A', '#FFC30F', '#0FBF76', '#1786FF', '#7A45FF', '#FF4DB4'], '#0A2A5A'), scene: SCENES.peak, deep: '#123C74',
    tray: ['#DDF2FF', '#1C4C86', '#153B6C', '#2A62A2'], drop: 'flake', mote: 'snow', tone: ['sine', 440, MINOR] },
  { name: 'Tiệm Bánh Ngọt', body: cake, paint: palette(['#F23D6E', '#FF9A4A', '#FFD04A', '#5CC96B', '#4AB4F2', '#A066E8', '#FF7DBB'], '#3A1408'), scene: SCENES.bakery, deep: '#6A1D48',
    tray: ['#FFE3C2', '#5E2A14', '#451C0B', '#7A3D20'], drop: 'ball', mote: 'sprinkle', tone: ['triangle', 466, MAJOR] },
  { name: 'Mỏ Pixel', body: pixels, paint: palette(['#E23B3B', '#F0862B', '#F5CB2E', '#48B84A', '#3286E8', '#8A52D9', '#F06FB4'], '#0A0A20'), scene: SCENES.mine, deep: '#1E2A52',
    tray: ['#4A5164', '#232838', '#181C29', '#343B4F'], drop: 'cube', mote: 'pixel', moteColor: '#FFFFFF', tone: ['square', 262, MAJOR] },
  { name: 'Sạp Trái Cây', body: fruit, paint: palette(['#F23F4E', '#FF8C1F', '#FFD229', '#63BF3A', '#3F6FE0', '#8E44C9', '#F0439A'], '#1E0A10'), scene: SCENES.orchard, deep: '#0F4A2C',
    tray: ['#C98A4A', '#1B4A2E', '#123822', '#286040'], drop: 'ball', mote: 'spark', tone: ['sine', 587, MAJOR] },
  { name: 'Lò Rèn Rồng', body: magma, paint: palette(['#FF3B2E', '#FF8C14', '#FFD51F', '#3FE06B', '#2EA8FF', '#A64DFF', '#FF4DB8'], '#14040C'), scene: SCENES.forge, deep: '#2E0A16',
    tray: ['#8A3A1C', '#1A0A12', '#0F050A', '#301520'], drop: 'shard', mote: 'ember', tone: ['sawtooth', 165, BLUES] },
  { name: 'Xứ Len Ấm', body: knit, paint: palette(['#F02B3C', '#FF7A1A', '#FFC118', '#2DB04E', '#1F8CF0', '#8A48EA', '#FF5FA6'], '#2A0A28'), scene: SCENES.sweater, deep: '#561639',
    tray: ['#FFF0CC', '#561639', '#400D29', '#6E2149'], drop: 'ball', mote: 'snow', tone: ['triangle', 349, MAJOR] },
  { name: 'Anh Đào Giấy', body: origami, paint: palette(['#E8434F', '#F58A3C', '#F7C437', '#4DB583', '#4A90E2', '#8C6BE0', '#F07AAE'], '#201040'), scene: SCENES.sakura, deep: '#3E2A6E',
    tray: ['#FFE9E4', '#43306E', '#33235A', '#554189'], drop: 'shard', mote: 'petal', tone: ['triangle', 440, SAKURA] },
];
// Colour number STONE is the same rock in every world, also in the packs that are pushed later
const withRubble = world => {
  const { body } = world;
  world.body = (x, cells, paint, s) => (paint === world.paint[STONE] ? rubble(x, cells, paint, s) : body.call(world, x, cells, paint, s));
  return world;
};
WORLDS.forEach(withRubble);
WORLDS.push = (...more) => Array.prototype.push.apply(WORLDS, more.map(withRubble));
