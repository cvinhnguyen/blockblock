// Vietnam: crafts, food and places. Every block is something you could buy at a market or see in a museum.
'use strict';
{
  const TAU = Math.PI * 2;
  const BAC = [0, 2, 5, 7, 9], NAM = [0, 3, 5, 7, 10], OAN = [0, 4, 5, 7, 11]; // folk scales: bright, wistful, tender

  // ---------- Small tools ----------

  // Runs `draw` once per cell with the origin in its centre and one cell = 1 unit
  const each = (x, cells, s, draw) => cells.forEach(([r, c], i) => { x.save(); x.translate((c + 0.5) * s, (r + 0.5) * s); x.scale(s, s); draw(r, c, i); x.restore(); });
  // Gradient along a line, colours spread evenly unless given as [at, colour]
  const ramp = (x, ax, ay, bx, by, ...colors) => {
    const g = x.createLinearGradient(ax, ay, bx, by);
    colors.forEach((c, i) => (Array.isArray(c) ? g.addColorStop(...c) : g.addColorStop(i / (colors.length - 1), c)));
    return g;
  };
  const oval = (x, cx, cy, a, b, turn, fill) => { x.beginPath(); x.ellipse(cx, cy, a, b, turn, 0, 7); x.fillStyle = fill; x.fill(); };
  const line = (x, pts, color, width, closed) => { x.beginPath(); pts.forEach(p => x.lineTo(...p)); if (closed) x.closePath(); x.strokeStyle = color; x.lineWidth = width; x.stroke(); };
  const box = (x, a, b, w, h, r, fill) => { x.beginPath(); x.roundRect(a, b, w, h, r); x.fillStyle = fill; x.fill(); };
  // The strip between two insets of a piece, to fill with 'evenodd'
  const band = (cells, s, a, b, R) => { const p = outline(cells, s, a * s, R * s); p.addPath(outline(cells, s, b * s, Math.max(0.03, R - b + a) * s)); return p; };
  // Turns a colour around the colour wheel
  const hue = (hex, deg, lift = 0) => {
    const [r, g, b] = rgb(hex).map(v => v / 255), hi = Math.max(r, g, b), lo = Math.min(r, g, b), d = hi - lo, l = (hi + lo) / 2;
    const a = d ? (hi === r ? (g - b) / d + 6 : hi === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60 : 0, sat = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
    const L = Math.min(0.96, l + lift), k = n => (n + (a + deg + 720) / 30) % 12, q = sat * Math.min(L, 1 - L);
    return `#${[0, 8, 4].map(n => Math.round(255 * (L - q * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1)))).toString(16).padStart(2, '0')).join('')}`;
  };
  const GOLD = ['#FFF6C2', '#F4BE3E', '#9C5F0A', '#FFE48A'], SILVER = ['#E4E8EC', '#A3ABB4', '#565E68', '#CDD3DA'];
  const trim = kind => (kind === GREY ? SILVER : GOLD);
  // Soft groove wherever two cells of a piece touch
  const seams = (x, cells, s, dark, lit, width = 0.03) => {
    const t = Math.max(1, Math.round(s * width));
    for (const [r, c] of cells) {
      if (neighbour(cells, r, c + 1)) { x.fillStyle = dark; x.fillRect((c + 1) * s - t, r * s, t, s); x.fillStyle = lit; x.fillRect((c + 1) * s, r * s, t, s); }
      if (neighbour(cells, r + 1, c)) { x.fillStyle = dark; x.fillRect(c * s, (r + 1) * s - t, s, t); x.fillStyle = lit; x.fillRect(c * s, (r + 1) * s, s, t); }
    }
  };
  // Like solid(), for any silhouette: `shape` fills it in the current colour, `top` is painted on the face
  function mould(x, cells, s, shape, side, thick, shine, top) {
    const pad = Math.ceil(s * 0.3), wide = Math.ceil((Math.max(...cells.map(p => p[1])) + 1) * s) + pad * 2, tall = Math.ceil((Math.max(...cells.map(p => p[0])) + 1) * s) + pad * 2;
    const layer = draw => { const c = document.createElement('canvas'); c.width = wide; c.height = tall; const y = c.getContext('2d'); y.translate(pad, pad); draw(y); return c; };
    const flat = color => layer(y => { y.fillStyle = color; shape(y); });
    const depth = Math.max(2, Math.round(s * thick)), up = -Math.round(depth / 2), under = flat(side), mask = flat('#000');
    for (let d = up + depth; d > up; d--) x.drawImage(under, -pad, d - pad);
    const rim = (color, dy) => layer(y => { y.fillStyle = color; shape(y); y.globalCompositeOperation = 'destination-out'; y.drawImage(mask, -pad, dy - pad); });
    const face = layer(y => { y.drawImage(mask, -pad, -pad); y.globalCompositeOperation = 'source-atop'; top(y); });
    x.drawImage(face, -pad, up - pad);
    x.drawImage(rim(`rgb(255 255 255 / ${shine})`, Math.max(1, Math.round(s * 0.05))), -pad, up - pad);
    x.drawImage(rim(`${side}88`, -Math.max(1, Math.round(s * 0.06))), -pad, up - pad);
  }

  // ---------- Blocks ----------

  // Sơn mài: mirror-deep lacquer, an eggshell moon, gold-leaf clouds
  function lacquer(x, cells, paint, s) {
    const [light, face, edge, kind] = paint, rand = seeded(kind * 37 + cells.length * 11 + 5), deep = mix(edge, '#120003', 0.35), gold = trim(kind);
    solid(x, cells, [light, face, deep], s, { inset: 0.035, R: 0.2, thick: 0.1, shine: 0.4 }, () => {
      each(x, cells, s, () => {
        x.fillStyle = ramp(x, -0.4, -0.5, 0.45, 0.5, mix(face, light, 0.45), face, mix(face, deep, 0.6));
        x.fillRect(-0.5, -0.5, 1, 1);
        circle(x, 0.09, -0.02, 0.265, gold[1]);
        x.save(); // the moon is a mosaic of broken shell
        x.beginPath(); x.arc(0.09, -0.02, 0.245, 0, 7); x.clip();
        x.fillStyle = kind === GREY ? '#8A929B' : '#C79A5A'; x.fillRect(-0.5, -0.5, 1, 1);
        const n = 5, gap = Math.max(0.008, 0.28 / s), p = Array.from({ length: (n + 1) ** 2 }, (_, i) => [-0.18 + ((i % (n + 1)) + (rand() - 0.5) * 0.75) * 0.108, -0.29 + (Math.floor(i / (n + 1)) + (rand() - 0.5) * 0.75) * 0.108]);
        for (let i = 0; i < n * (n + 1); i++) if (i % (n + 1) < n) {
          const quad = [p[i], p[i + 1], p[i + n + 2], p[i + n + 1]], mid = [0, 1].map(k => quad.reduce((sum, q) => sum + q[k], 0) / 4);
          poly(x, quad.map(q => q.map((v, k) => v + (v < mid[k] ? gap : -gap))), kind === GREY ? '#E1E5E9' : ['#FFFFFF', '#FFF6DC', '#F8EAC6', '#FFFCF0'][Math.floor(rand() * 4)]);
        }
        x.restore();
        for (const [a, b, y] of [[-0.41, -0.02, 0.13], [-0.27, 0.27, 0.2], [-0.03, 0.41, 0.27]]) box(x, a, y, b - a, 0.075, 0.037, ramp(x, a, y, b, y + 0.07, gold[0], gold[1], gold[3], gold[1], gold[2])); // bands of gold cloud
        for (let i = 0; i < 7; i++) { const a = -0.4 + rand() * 0.8, b = -0.4 + rand() * 0.8, d = 0.01 + rand() * 0.018; poly(x, [[a, b - d], [a + d * 1.4, b], [a, b + d], [a - d, b]], gold[3]); }
        poly(x, [[-0.5, -0.12], [-0.12, -0.5], [0.08, -0.5], [-0.5, 0.08]], 'rgb(255 255 255 / .36)'); // a window mirrored in the varnish
        poly(x, [[-0.5, 0.14], [0.14, -0.5], [0.19, -0.5], [-0.5, 0.19]], 'rgb(255 255 255 / .28)');
      });
      seams(x, cells, s, `${deep}90`, `${light}50`, 0.022);
      x.fillStyle = gold[1];
      x.fill(band(cells, s, 0.075, 0.108, 0.17), 'evenodd');
    });
  }

  // Bát Tràng: a thick coloured glaze poured over white porcelain with a cobalt brush line, raw clay below
  function glaze(x, cells, paint, s) {
    const [light, face, edge, kind] = paint;
    solid(x, cells, ['#FFFFFF', '#F4F7FF', '#9A5A38'], s, { inset: 0.04, R: 0.22, thick: 0.13, shine: 0.9 }, () => {
      each(x, cells, s, (r, c) => {
        const rand = seeded(r * 13 + c * 7 + kind * 29 + 3), cobalt = kind === GREY ? '#59636E' : '#1B3FB0';
        x.fillStyle = ramp(x, 0, 0.05, 0, 0.5, '#FFFFFF', '#CBD8F4');
        x.fillRect(-0.5, -0.5, 1, 1);
        x.fillStyle = cobalt; x.fillRect(-0.5, 0.375, 1, 0.045);
        for (let i = 0; i < 4; i++) oval(x, -0.375 + i * 0.25, 0.3, 0.05, 0.032, -0.5, cobalt);
        const pour = () => {
          x.beginPath(); x.moveTo(-0.52, -0.52); x.lineTo(0.52, -0.52); x.lineTo(0.52, 0.08);
          for (const [cx, half] of [[0.31, 0.085], [0.01, 0.105], [-0.3, 0.09]]) {
            const low = 0.13 + drops[cx];
            x.lineTo(cx + half + 0.06, 0.08); x.quadraticCurveTo(cx + half, 0.08, cx + half, 0.14); x.lineTo(cx + half, low);
            x.arc(cx, low, half, 0, Math.PI); x.lineTo(cx - half, 0.14); x.quadraticCurveTo(cx - half, 0.08, cx - half - 0.06, 0.08);
          }
          x.lineTo(-0.52, 0.08); x.closePath();
        };
        const drops = { 0.31: rand() * 0.12, 0.01: 0.05 + rand() * 0.11, '-0.3': rand() * 0.13 };
        x.save(); x.translate(0.012, 0.04); pour(); x.fillStyle = 'rgb(24 22 80 / .38)'; x.fill(); x.restore();
        pour(); x.fillStyle = ramp(x, 0, -0.5, 0, 0.36, light, [0.28, face], [0.72, face], [1, mix(face, edge, 0.62)]); x.fill();
        for (const cx of [0.31, 0.01, -0.3]) oval(x, cx - 0.03, 0.12 + drops[cx], 0.022, 0.045, 0.2, 'rgb(255 255 255 / .8)');
        poly(x, [[-0.37, -0.35], [-0.2, -0.385], [-0.2, -0.245], [-0.37, -0.19]], 'rgb(255 255 255 / .85)');
        poly(x, [[-0.17, -0.39], [-0.04, -0.4], [-0.04, -0.28], [-0.17, -0.25]], 'rgb(255 255 255 / .85)');
      });
      seams(x, cells, s, `${edge}55`, 'rgb(255 255 255 / .55)');
    });
  }

  // Mooncake: scalloped rim, a flower pressed by the wooden mould, shiny egg wash
  function mooncake(x, cells, paint, s) {
    const [light, face, edge, kind] = paint, crust = kind === GREY ? '#5E5A57' : '#B0601E';
    const shape = y => {
      const p = outline(cells, s, s * 0.1, s * 0.16);
      for (const [r, c] of cells) for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) if (!neighbour(cells, r + dr, c + dc)) for (const k of [-0.33, -0.11, 0.11, 0.33]) {
        const px = (c + 0.5 + (dc ? dc * 0.355 : k)) * s, py = (r + 0.5 + (dr ? dr * 0.355 : k)) * s;
        p.moveTo(px + s * 0.12, py); p.arc(px, py, s * 0.12, 0, TAU);
      }
      y.fill(p);
    };
    mould(x, cells, s, shape, crust, 0.16, 0.6, y => {
      y.fillStyle = face; y.fillRect(-s, -s, s * 11, s * 11);
      each(y, cells, s, () => {
        glow(y, -0.1, -0.14, 0.62, [0, mix(face, light, 0.75)], [1, `${face}00`]);
        for (const [dx, dy, color] of [[0.022, 0.03, mix(face, edge, 0.75)], [-0.018, -0.024, mix(light, '#FFFFFF', 0.55)], [0, 0, mix(face, light, 0.42)]]) { // raised relief
          y.save(); y.translate(dx, dy); y.strokeStyle = color;
          y.lineWidth = 0.05; y.beginPath(); y.roundRect(-0.345, -0.345, 0.69, 0.69, 0.2); y.stroke();
          for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; oval(y, Math.cos(a) * 0.185, Math.sin(a) * 0.185, 0.085, 0.056, a, color); }
          circle(y, 0, 0, 0.068, color);
          y.restore();
        }
        circle(y, 0, 0, 0.04, mix(face, edge, 0.5));
        y.strokeStyle = 'rgb(255 255 255 / .85)'; y.lineCap = 'round'; y.lineWidth = 0.05; // egg wash
        y.beginPath(); y.arc(0, 0, 0.4, Math.PI * 1.08, Math.PI * 1.36); y.stroke();
        y.beginPath(); y.arc(0, 0, 0.4, Math.PI * 1.43, Math.PI * 1.47); y.stroke();
      });
      seams(y, cells, s, `${edge}AA`, `${light}AA`);
    });
  }

  // Bánh chưng: folded waxy leaves tied with split bamboo
  function parcel(x, cells, paint, s) {
    const [light, face, edge, kind] = paint, tie = kind === GREY ? ['#EEF0F2', '#B4BAC2', '#5E656E'] : ['#FFFFFF', '#FBE9B0', '#A87C2C'], wax = mix(light, '#FFFFFF', 0.3);
    solid(x, cells, paint, s, { inset: 0.04, R: 0.14, thick: 0.14, shine: 0.45 }, () => {
      each(x, cells, s, () => {
        const vein = Math.max(0.017, 0.6 / s), blade = (pts, turn, from, to) => { // one fold of leaf with its long ribs
          x.save(); x.beginPath(); pts.forEach(p => x.lineTo(...p)); x.closePath(); x.shadowColor = `${edge}`; x.shadowBlur = s * 0.09; x.fillStyle = ramp(x, ...from, ...to, mix(face, light, 0.6), face, mix(face, edge, 0.42)); x.fill(); x.shadowBlur = 0; x.shadowColor = 'transparent'; x.clip();
          x.rotate(turn);
          for (let i = -6; i <= 6; i++) for (const [d, color] of [[0, `${edge}85`], [vein * 1.3, `${wax}80`]]) { x.fillStyle = color; x.fillRect(-0.9, i * 0.098 + d, 1.8, vein); }
          x.restore();
        };
        blade([[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]], 0.42, [-0.4, -0.5], [0.3, 0.6]);
        blade([[-0.52, -0.52], [0.52, -0.52], [-0.52, 0.4]], -0.72, [-0.45, -0.5], [0.1, 0.1]); // the flap on top
        oval(x, -0.33, -0.35, 0.115, 0.05, -0.75, 'rgb(255 255 255 / .9)'); oval(x, 0, -0.35, 0.085, 0.03, -0.1, 'rgb(255 255 255 / .6)'); oval(x, -0.35, 0.02, 0.03, 0.085, 0.1, 'rgb(255 255 255 / .6)');
        const round = x.createRadialGradient(-0.08, -0.1, 0.3, 0, 0, 0.72); round.addColorStop(0, `${edge}00`); round.addColorStop(1, `${edge}A8`); x.fillStyle = round; x.fillRect(-0.5, -0.5, 1, 1); // plump in the middle
        for (const across of [true, false]) for (const k of [-0.15, 0.15]) {
          x.save(); if (across) x.rotate(Math.PI / 2);
          x.fillStyle = `${mix(edge, '#000000', 0.4)}A0`; x.fillRect(k - 0.012, -0.5, 0.066, 1);
          x.fillStyle = ramp(x, k - 0.03, 0, k + 0.03, 0, ...tie); x.fillRect(k - 0.03, -0.5, 0.06, 1);
          x.restore();
        }
      });
      seams(x, cells, s, mix(edge, '#000000', 0.25), `${light}90`, 0.04);
    });
  }

  // Xôi ngũ sắc: plump glossy grains of sticky rice, pressed into a cake
  function rice(x, cells, paint, s) {
    const [light, face, edge, kind] = paint;
    const grains = cells.map(([r, c], i) => {
      const rand = seeded(kind * 101 + i * 53 + 7), list = [];
      for (let a = 0; a < 6; a++) for (let b = 0; b < 5; b++) list.push([-0.36 + b * 0.18 + (a % 2) * 0.06 + (rand() - 0.5) * 0.06 - 0.03, -0.385 + a * 0.152 + (rand() - 0.5) * 0.045, (rand() - 0.5) * 2.6, rand()]);
      return { r, c, list };
    });
    const shape = y => {
      y.fill(outline(cells, s, s * 0.085, s * 0.24));
      for (const { r, c, list } of grains) for (const [a, b, turn] of list) { y.beginPath(); y.ellipse((c + 0.5 + a) * s, (r + 0.5 + b) * s, s * 0.1, s * 0.062, turn, 0, 7); y.fill(); }
    };
    mould(x, cells, s, shape, mix(edge, face, 0.2), 0.13, 0.35, y => {
      y.fillStyle = mix(face, edge, 0.42); y.fillRect(-s, -s, s * 11, s * 11);
      grains.forEach(({ r, c, list }) => {
        y.save(); y.translate((c + 0.5) * s, (r + 0.5) * s); y.scale(s, s);
        for (const [a, b, turn, q] of list) {
          const far = Math.max(Math.abs(a), Math.abs(b)) / 0.42, tint = mix(mix(face, light, 0.08 + q * 0.42), edge, Math.max(0, far - 0.78) * 1.3);
          y.save(); y.translate(a, b); y.rotate(turn);
          oval(y, 0.006, 0.014, 0.11, 0.066, 0, `${edge}90`); oval(y, 0, 0, 0.106, 0.061, 0, tint);
          y.restore();
          oval(y, a - 0.02, b - 0.022, 0.034, 0.016, turn, `rgb(255 255 255 / ${far > 0.75 ? 0.5 : 0.95})`);
        }
        { // a candied lotus seed on top
          const [a, b, R] = [0, 0, 0.115];
          oval(y, a + 0.02, b + 0.045, R * 1.12, R, 0, `${edge}CC`);
          circle(y, a, b, R, kind === GREY ? '#D5DADF' : ramp(y, a - R, b - R, a + R, b + R, '#FFFFFF', '#FFF2CF', '#E8B96A'));
          y.strokeStyle = kind === GREY ? '#8A929B' : '#C98A3A'; y.lineWidth = Math.max(0.016, 0.5 / s); y.lineCap = 'round'; y.beginPath(); y.moveTo(a + 0.02, b - 0.07); y.quadraticCurveTo(a + 0.06, b, a + 0.02, b + 0.08); y.stroke();
          oval(y, a - 0.05, b - 0.055, 0.035, 0.022, -0.6, '#FFFFFF');
        }
        y.restore();
      });
    });
  }

  // Khảm xà cừ: mother-of-pearl set in black rosewood, its colour drifting as if it were tilted
  function nacre(x, cells, paint, s) {
    const [, face, edge, kind] = paint, rand = seeded(kind * 41 + 9), drift = kind === GREY ? 0 : 1;
    solid(x, cells, ['#C08A6E', mix(face, '#5A1E16', 0.5), '#12040A'], s, { inset: 0.03, R: 0.2, thick: 0.1, shine: 0.7 }, () => { // the wood takes the piece's colour, so a piece reads as one
      each(x, cells, s, () => {
        const leaf = new Path2D(), k = 0.4, q = 0.085; // a plate with scooped corners
        leaf.moveTo(-k + q, -k); leaf.lineTo(k - q, -k); leaf.quadraticCurveTo(k - q, -k + q, k, -k + q); leaf.lineTo(k, k - q); leaf.quadraticCurveTo(k - q, k - q, k - q, k);
        leaf.lineTo(-k + q, k); leaf.quadraticCurveTo(-k + q, k - q, -k, k - q); leaf.lineTo(-k, -k + q); leaf.quadraticCurveTo(-k + q, -k + q, -k + q, -k);
        x.save(); x.clip(leaf);
        x.fillStyle = face; x.fillRect(-0.5, -0.5, 1, 1);
        const tones = [mix(face, '#FFFFFF', 0.72), hue(face, 11 * drift, 0.1), face, hue(face, -13 * drift, 0.12), mix(face, '#FFFFFF', 0.5), hue(face, 7 * drift, 0.02), mix(face, edge, 0.28), hue(face, -9 * drift, 0.2)];
        const sway = rand() * 6;
        for (let i = 0; i < 13; i++) { // flowing layers of shell
          const y = -0.62 + i * 0.095;
          x.beginPath(); x.moveTo(-0.5, 0.9);
          for (let t = 0; t <= 10; t++) { const a = -0.5 + t / 10; x.lineTo(a, y + a * 0.5 + Math.sin(a * 6 + i * 0.45 + sway) * 0.06 + Math.sin(a * 13 + i + sway) * 0.018); }
          x.lineTo(0.5, 0.9); x.closePath(); x.fillStyle = tones[i % 8]; x.fill();
        }
        x.strokeStyle = 'rgb(20 4 10 / .8)'; x.lineWidth = Math.max(0.024, 0.8 / s); // saw cuts between the pieces of shell
        x.beginPath(); x.moveTo(-0.5, 0.1); x.quadraticCurveTo(0, 0.16, 0.1, 0.5); x.moveTo(0.5, -0.1); x.quadraticCurveTo(0.02, -0.12, -0.1, -0.5); x.stroke();
        poly(x, [[-0.5, 0.02], [0.02, -0.5], [0.2, -0.5], [-0.5, 0.2]], 'rgb(255 255 255 / .42)');
        glow(x, 0.24, 0.26, 0.24, [0, 'rgb(255 255 255 / .5)'], [1, 'rgb(255 255 255 / 0)']);
        x.restore();
        x.strokeStyle = 'rgb(255 255 255 / .75)'; x.lineWidth = Math.max(0.02, 0.8 / s); x.stroke(leaf);
      });
    });
  }

  // Trống đồng: spun metal, engraved rings, a rising star
  function bronze(x, cells, paint, s) {
    const [light, face, edge, kind] = paint, dark = mix(edge, '#1A0A04', 0.35), gold = trim(kind);
    solid(x, cells, [light, face, dark], s, { inset: 0.03, R: 0.13, thick: 0.12, shine: 0.85 }, () => {
      each(x, cells, s, () => {
        const shiny = mix(light, '#FFFFFF', 0.7), dull = mix(face, dark, 0.5);
        x.fillStyle = ramp(x, -0.5, -0.5, 0.5, 0.5, shiny, [0.22, face], [0.5, dull], [0.72, face], [0.86, shiny], [1, face]); x.fillRect(-0.5, -0.5, 1, 1); // brushed plate
        for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { circle(x, a * 0.385, b * 0.385 + 0.018, 0.05, dark); circle(x, a * 0.385, b * 0.385, 0.042, ramp(x, a * 0.385 - 0.04, b * 0.385 - 0.04, a * 0.385 + 0.04, b * 0.385 + 0.04, gold[0], gold[1], gold[2])); }
        circle(x, 0.01, 0.028, 0.432, dark);
        const sweep = x.createConicGradient ? x.createConicGradient(-0.55, 0, 0) : x.createLinearGradient(-0.4, -0.4, 0.4, 0.4);
        [face, dull, face, shiny, face, dull, face, dull, face, shiny, face, dull, face].forEach((c, i) => sweep.addColorStop(i / 12, c));
        circle(x, 0, 0, 0.42, sweep); // spun disc
        const ring = (R, w) => { x.lineWidth = Math.max(w, 0.8 / s); x.strokeStyle = dark; x.beginPath(); x.arc(0, 0, R, 0, 7); x.stroke(); x.lineWidth *= 0.7; x.strokeStyle = 'rgb(255 255 255 / .75)'; x.beginPath(); x.arc(0, 0.006, R - w, 0.2, Math.PI - 0.2); x.stroke(); };
        ring(0.375, 0.024); ring(0.285, 0.024);
        for (let i = 0; i < 14; i++) circle(x, Math.cos(i / 14 * TAU) * 0.33, Math.sin(i / 14 * TAU) * 0.33, 0.021, i % 2 ? shiny : dark);
        const star = (R, r, fill) => poly(x, Array.from({ length: 20 }, (_, i) => { const a = i / 20 * TAU - Math.PI / 2, d = i % 2 ? r : R; return [Math.cos(a) * d, Math.sin(a) * d]; }), fill);
        x.save(); x.translate(0.012, 0.026); star(0.262, 0.115, `${dark}E0`); x.restore();
        star(0.258, 0.11, ramp(x, -0.2, -0.22, 0.2, 0.22, gold[0], gold[3], gold[1], gold[2])); // the sun, always gold
        circle(x, 0, 0, 0.07, ramp(x, -0.06, -0.06, 0.06, 0.06, '#FFFFFF', gold[1], gold[2]));
      });
    });
  }

  // Pháp lam: bright enamel poured between gold wires, a cloud in three shades per cell
  function enamel(x, cells, paint, s) {
    const [light, face, edge, kind] = paint, gold = trim(kind), wire = Math.max(0.028, 1 / s);
    solid(x, cells, [gold[0], gold[1], gold[2]], s, { inset: 0.03, R: 0.25, thick: 0.1, shine: 0.7 }, () => {
      const field = outline(cells, s, 0.085 * s, 0.2 * s);
      x.save(); x.clip(field); x.fillStyle = face; x.fill(field);
      each(x, cells, s, (r, c) => {
        const pool = x.createRadialGradient(0, 0, 0.1, 0, 0, 0.7);
        [[0, mix(face, light, 0.4)], [0.62, face], [1, mix(face, edge, 0.8)]].forEach(q => pool.addColorStop(...q));
        x.fillStyle = pool; x.fillRect(-0.5, -0.5, 1, 1);
        const side = (r + c) % 2 ? -1 : 1;
        x.save(); x.scale(side, 1); x.lineCap = x.lineJoin = 'round';
        for (const [a, b, R, from] of [[-0.33, -0.33, 0.1, 2.6], [0.36, 0.36, 0.1, 5.6]]) spiral(x, a, b, R, 1.2, from, gold[1], wire);
        const lobes = [[-0.21, 0.07, 0.125], [-0.03, -0.09, 0.175], [0.19, 0.03, 0.145]];
        for (const [grow, fill] of [[0.032, gold[1]], [0, mix(face, '#FFFFFF', 0.62)], [-0.045, '#FFFDF4']]) {
          x.beginPath(); for (const [a, b, R] of lobes) { x.moveTo(a + R + grow, b); x.arc(a, b, R + grow, 0, TAU); }
          x.roundRect(-0.36 - grow, 0.075 - grow, 0.72 + grow * 2, 0.12 + grow * 2, 0.06); x.fillStyle = fill; x.fill();
        }
        for (const [a, b, R] of lobes) spiral(x, a, b, R * 0.62, 1.1, 2.4, gold[1], wire);
        x.restore();
        x.beginPath(); x.ellipse(-0.02, -0.33, 0.3, 0.075, 0, 0, 7); x.fillStyle = ramp(x, 0, -0.41, 0, -0.25, 'rgb(255 255 255 / .75)', 'rgb(255 255 255 / .08)'); x.fill(); // glassy dome
      });
      x.restore();
      seams(x, cells, s, gold[2], gold[0], 0.028);
    });
  }

  // Water puppets: carved wooden scales, painted, varnished and edged with gold
  function scales(x, cells, paint, s) {
    const [light, face, edge, kind] = paint, gold = trim(kind);
    solid(x, cells, [light, mix(face, edge, 0.75), edge], s, { inset: 0.035, R: 0.24, thick: 0.12, shine: 0.3 }, () => {
      const tuck = Math.max(0.03, 0.9 / s);
      each(x, cells, s, () => { for (const side of [-0.5, 0.5]) for (const [R, fill] of [[0.27, gold[1]], [0.27 - tuck, mix(face, edge, 0.3)]]) circle(x, side, 0.19, R, fill); }); // the row underneath
      each(x, cells, s, () => {
        const plate = (R, drop) => { x.beginPath(); x.moveTo(-R, -0.56); x.lineTo(R, -0.56); x.lineTo(R, -0.04 + drop); x.bezierCurveTo(R, 0.24 + drop, R * 0.5, 0.36 + drop, 0, 0.44 + drop); x.bezierCurveTo(-R * 0.5, 0.36 + drop, -R, 0.24 + drop, -R, -0.04 + drop); x.closePath(); };
        x.save(); x.shadowColor = `${edge}`; x.shadowBlur = s * 0.1; x.shadowOffsetY = s * 0.03; plate(0.465, 0); x.fillStyle = ramp(x, -0.4, -0.4, 0.4, 0.4, gold[0], gold[1], gold[2], gold[3]); x.fill(); x.restore();
        plate(0.415, -0.055); x.fillStyle = ramp(x, 0, -0.5, 0, 0.42, mix(face, edge, 0.35), [0.25, face], [0.7, mix(face, light, 0.45)], [1, light]); x.fill();
        x.save(); x.clip();
        x.strokeStyle = `${edge}90`; x.lineWidth = Math.max(0.03, 0.9 / s); x.lineCap = 'round';
        x.beginPath(); for (const a of [-0.22, 0, 0.22]) { x.moveTo(a * 1.15, -0.5); x.quadraticCurveTo(a * 1.1, 0, a * 0.6, 0.2 - Math.abs(a) * 0.3); } x.stroke();
        x.beginPath(); x.moveTo(-0.34, -0.32); x.bezierCurveTo(-0.37, -0.02, -0.3, 0.1, -0.19, 0.19); x.strokeStyle = 'rgb(255 255 255 / .8)'; x.lineWidth = 0.075; x.stroke();
        oval(x, -0.08, 0.27, 0.035, 0.022, 0.5, 'rgb(255 255 255 / .85)');
        x.restore();
      });
    });
  }

  // Lụa: a padded silk cushion, pinched by a knotted gold button
  function silk(x, cells, paint, s) {
    const [light, face, edge, kind] = paint, gold = trim(kind);
    solid(x, cells, [light, face, edge], s, { inset: 0.035, R: 0.33, thick: 0.13, shine: 0.35 }, () => {
      each(x, cells, s, (r, c) => {
        for (const [dr, dc] of [[-1, 0], [0, -1], [0, 1], [1, 0]]) { // each side of the button is half of a plump diamond
          const far = neighbour(cells, r + dr, c + dc) ? 0.5 : 0.33, a = dc * far, b = dr * far;
          x.save(); x.beginPath(); x.moveTo(0, 0); x.lineTo((dc || -1) * 0.51, (dr || -1) * 0.51); x.lineTo((dc || 1) * 0.51, (dr || 1) * 0.51); x.closePath(); x.clip();
          const puff = x.createRadialGradient(a - 0.05, b - 0.08, 0.02, a, b, 0.52);
          [[0, mix(face, light, 0.75)], [0.3, mix(face, light, 0.25)], [0.62, face], [1, mix(face, edge, 0.85)]].forEach(q => puff.addColorStop(...q));
          x.fillStyle = puff; x.fillRect(-0.51, -0.51, 1.02, 1.02);
          x.translate(a - 0.07, b - 0.1); x.rotate(-0.6); x.scale(1, 0.42); // satin sheen
          const sheen = x.createRadialGradient(0, 0, 0, 0, 0, 0.21);
          [[0, 'rgb(255 255 255 / .95)'], [0.35, 'rgb(255 255 255 / .55)'], [1, 'rgb(255 255 255 / 0)']].forEach(q => sheen.addColorStop(...q));
          x.fillStyle = sheen; x.fillRect(-0.3, -0.3, 0.6, 0.6);
          x.restore();
        }
        x.lineCap = 'round'; // folds running into the button
        for (let i = 0; i < 4; i++) { const a = (i + 0.5) / 4 * TAU; for (const [d, color, width] of [[0, `${edge}A0`, 0.03], [0.026, `${light}90`, 0.014]]) { x.strokeStyle = color; x.lineWidth = Math.max(width, 0.5 / s); x.beginPath(); x.moveTo(Math.cos(a) * 0.09 - Math.sin(a) * d, Math.sin(a) * 0.09 + Math.cos(a) * d); x.lineTo(Math.cos(a) * 0.7 - Math.sin(a) * d, Math.sin(a) * 0.7 + Math.cos(a) * d); x.stroke(); } }
        circle(x, 0.012, 0.03, 0.135, `${edge}D0`);
        circle(x, 0, 0, 0.115, ramp(x, -0.09, -0.09, 0.09, 0.09, gold[0], gold[1], gold[2]));
        x.strokeStyle = gold[2]; x.lineWidth = Math.max(0.02, 0.5 / s); x.beginPath(); x.arc(-0.05, 0.05, 0.088, -1.5, 0.1); x.moveTo(0.07, -0.1); x.quadraticCurveTo(0, 0, 0.1, 0.06); x.stroke();
        circle(x, -0.04, -0.045, 0.028, '#FFFFFF');
      });
      x.fillStyle = `${mix(light, '#FFFFFF', 0.35)}D0`; x.fill(band(cells, s, 0.062, 0.088, 0.3), 'evenodd');
    });
  }

  // Làn nhựa: the shiny woven plastic of a market basket
  function basket(x, cells, paint, s) {
    const [light, face, edge, kind] = paint, white = kind === GREY ? '#CBD1D8' : '#FFFFFF';
    solid(x, cells, paint, s, { inset: 0.03, R: 0.2, thick: 0.12, shine: 0.4 }, () => {
      x.fillStyle = mix(edge, '#000000', 0.45); x.fillRect(-s, -s, s * 11, s * 11);
      each(x, cells, s, (r, c) => {
        const strip = (a, b, across, color, lit, dark) => { // one visible stretch of a strip, arching over its neighbour
          x.save(); x.translate(a, b); if (across) x.rotate(Math.PI / 2);
          x.beginPath(); x.roundRect(-0.142, -0.19, 0.284, 0.38, 0.045); x.fillStyle = ramp(x, -0.142, 0, 0.142, 0, lit, [0.3, color], [0.72, color], [1, dark]); x.fill();
          x.fillStyle = ramp(x, 0, -0.19, 0, 0.19, `${dark}D0`, [0.22, `${dark}00`], [0.78, `${dark}00`], [1, `${dark}D0`]); x.fill();
          x.beginPath(); x.roundRect(-0.095, -0.1, 0.05, 0.2, 0.025); x.fillStyle = 'rgb(255 255 255 / .8)'; x.fill();
          x.restore();
        };
        const plan = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) plan.push([i, j, (r * 3 + i + c * 3 + j) % 2 === 0]);
        for (const over of [true, false]) for (const [i, j, across] of plan) if (across === over) {
          const mid = across ? i === 1 : j === 1, base = mid ? mix(face, white, 0.8) : across ? face : mix(face, light, 0.35);
          strip((j - 1) / 3, (i - 1) / 3, across, base, mix(base, '#FFFFFF', 0.55), mid ? mix(face, white, 0.3) : mix(face, edge, 0.7));
        }
      });
      seams(x, cells, s, `${edge}E0`, `${edge}60`, 0.03);
    });
  }

  // Áo mưa: puffy wet vinyl, rain standing on it in beads
  function raincoat(x, cells, paint, s) {
    const [light, face, edge, kind] = paint;
    solid(x, cells, paint, s, { inset: 0.035, R: 0.26, thick: 0.1, shine: 0.6 }, () => {
      each(x, cells, s, () => {
        x.fillStyle = ramp(x, 0, -0.5, 0, 0.5, mix(face, light, 0.6), [0.38, face], [1, mix(face, edge, 0.6)]); x.fillRect(-0.5, -0.5, 1, 1);
        x.beginPath(); x.ellipse(0.12, 0.36, 0.3, 0.09, -0.1, 0, 7); x.fillStyle = `${light}55`; x.fill();
      });
      x.fillStyle = `${mix(light, '#FFFFFF', 0.25)}70`; x.fill(band(cells, s, 0.03, 0.135, 0.24), 'evenodd'); // welded hem
      x.fillStyle = `${edge}A0`; x.fill(band(cells, s, 0.135, 0.155, 0.16), 'evenodd');
      each(x, cells, s, (r, c, i) => {
        const rand = seeded(kind * 191 + i * 313 + cells.length * 71 + 3), pin = Math.max(0.022, 1 / s); rand();
        if (neighbour(cells, r, c + 1)) { x.fillStyle = `${edge}C0`; x.fillRect(0.5 - pin, -0.5, pin, 1); x.fillStyle = `${light}B0`; x.fillRect(0.5 - pin * 2, -0.36, pin, 0.72); }
        if (neighbour(cells, r + 1, c)) { x.fillStyle = `${edge}C0`; x.fillRect(-0.5, 0.5 - pin, 1, pin); x.fillStyle = `${light}B0`; x.fillRect(-0.36, 0.5 - pin * 2, 0.72, pin); }
        x.beginPath(); x.moveTo(-0.33, -0.1); x.bezierCurveTo(-0.34, -0.33, -0.16, -0.33, 0.33, -0.31); x.bezierCurveTo(0.08, -0.25, -0.22, -0.27, -0.27, -0.06); x.closePath(); x.fillStyle = 'rgb(255 255 255 / .92)'; x.fill(); // long glare of vinyl
        const bead = (a, b, R, long = 1.08) => {
          oval(x, a + R * 0.14, b + R * 0.3 * long, R * 1.04, R * long, 0, `${mix(edge, '#000000', 0.25)}A0`);
          oval(x, a, b, R, R * long, 0, ramp(x, a - R, b - R * long, a + R * 0.6, b + R * long, mix(face, edge, 0.7), face, mix(light, '#FFFFFF', 0.85)));
          oval(x, a - R * 0.32, b - R * 0.42 * long, R * 0.32, R * 0.26, -0.6, '#FFFFFF');
        };
        const flip = rand() < 0.5 ? -1 : 1, down = 0.06 + rand() * 0.1; // one fat drop, two or three small ones, sometimes a runner
        bead(flip * (0.03 + rand() * 0.1), down, 0.135 + rand() * 0.035);
        bead(-flip * (0.24 + rand() * 0.06), -0.06 + rand() * 0.12, 0.05 + rand() * 0.025); bead(-flip * (0.2 + rand() * 0.1), 0.27 + rand() * 0.06, 0.052 + rand() * 0.02);
        if (rand() < 0.5) bead(flip * 0.31, 0.24, 0.046, 1.9); else bead(flip * 0.3, -0.13 + rand() * 0.1, 0.04);
      });
    });
  }

  // ---------- Scenery parts ----------

  const fillAll = (x, w, h, ...stops) => { x.fillStyle = vertical(x, h, ...stops); x.fillRect(0, 0, w, h); };
  const stars = (x, w, to, m, n, seed) => { const rand = seeded(seed); for (let i = 0; i < n; i++) circle(x, rand() * w, rand() * to, (0.5 + rand() * 1.1) * m, `rgb(255 248 220 / ${0.25 + rand() * 0.6})`); };
  // Tiled roof with curling eaves; (cx, y) is the middle of its lower edge
  const roof = (x, cx, y, half, tall, fill, ridge) => {
    x.beginPath(); x.moveTo(cx - half * 1.12, y - tall * 0.42); x.quadraticCurveTo(cx - half * 0.98, y - tall * 0.06, cx - half * 0.8, y); x.lineTo(cx + half * 0.8, y); x.quadraticCurveTo(cx + half * 0.98, y - tall * 0.06, cx + half * 1.12, y - tall * 0.42);
    x.quadraticCurveTo(cx + half * 0.78, y - tall * 0.36, cx + half * 0.6, y - tall); x.lineTo(cx - half * 0.6, y - tall); x.quadraticCurveTo(cx - half * 0.78, y - tall * 0.36, cx - half * 1.12, y - tall * 0.42); x.closePath();
    x.fillStyle = fill; x.fill();
    if (ridge) { x.lineCap = 'round'; line(x, [[cx - half * 0.62, y - tall], [cx + half * 0.62, y - tall]], ridge, tall * 0.14); }
  };
  const palm = (x, px, py, tall, lean, color, m, fronds = 9) => { // coconut or areca palm
    const top = [px + lean, py - tall];
    x.lineCap = 'round'; x.strokeStyle = color; x.lineWidth = Math.max(1, tall * 0.035); x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + lean * 0.2, py - tall * 0.55, ...top); x.stroke();
    x.fillStyle = color;
    for (let i = 0; i < fronds; i++) {
      const a = Math.PI * (1.12 + (i / (fronds - 1)) * 0.76) + (i % 2 ? 0.14 : 0), L = tall * 0.42, tip = [top[0] + Math.cos(a) * L * 1.05, top[1] + Math.sin(a) * L * 0.45 + L * 0.3];
      const bend = [top[0] + Math.cos(a) * L * 0.6, top[1] + Math.sin(a) * L * 0.95 - L * 0.12];
      x.beginPath(); x.moveTo(...top); x.quadraticCurveTo(...bend, ...tip); x.quadraticCurveTo(bend[0], bend[1] + L * 0.3, ...top); x.fill();
    }
  };
  const lotus = (x, px, py, R, [out, inn, heart]) => {
    for (const [n, far, wide, tall, fill] of [[5, 0.95, 0.24, 0.62, out], [4, 0.6, 0.25, 0.66, inn], [1, 0, 0.27, 0.68, mix(inn, '#FFFFFF', 0.35)]]) for (let i = 0; i < n; i++) {
      const a = n > 1 ? (i / (n - 1) - 0.5) * 2 * far : 0;
      x.save(); x.translate(px, py); x.rotate(a);
      x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(-wide * R * 1.5, -tall * R * 0.55, -wide * R * 0.5, -tall * R * 1.25, 0, -tall * R * 1.6); x.bezierCurveTo(wide * R * 0.5, -tall * R * 1.25, wide * R * 1.5, -tall * R * 0.55, 0, 0);
      x.fillStyle = ramp(x, 0, 0, 0, -tall * R * 1.6, mix(fill, '#FFFFFF', 0.4), fill, mix(fill, heart, 0.35)); x.fill(); x.strokeStyle = `${heart}66`; x.lineWidth = Math.max(0.6, R * 0.03); x.stroke();
      x.restore();
    }
  };
  const lily = (x, px, py, a, b, fill, rim) => { x.beginPath(); x.moveTo(px, py); x.ellipse(px, py, a, b, 0, 0.35, TAU - 0.15); x.closePath(); x.fillStyle = fill; x.fill(); x.strokeStyle = rim; x.lineWidth = Math.max(0.8, b * 0.12); x.stroke(); };
  const blossom = (x, px, py, R, turn, petal, heart) => {
    for (let i = 0; i < 5; i++) { const a = turn + i / 5 * TAU; oval(x, px + Math.cos(a) * R * 0.55, py + Math.sin(a) * R * 0.55, R * 0.5, R * 0.42, a, i % 2 ? petal : mix(petal, '#FFFFFF', 0.25)); }
    circle(x, px, py, R * 0.22, heart);
  };
  const spiral = (x, cx, cy, R, turns, from, color, width) => { x.beginPath(); for (let i = 0; i <= 26; i++) { const t = i / 26, a = from + t * turns * TAU; x.lineTo(cx + Math.cos(a) * R * (1 - t * 0.85), cy + Math.sin(a) * R * (1 - t * 0.85)); } x.strokeStyle = color; x.lineWidth = width; x.lineCap = 'round'; x.stroke(); };
  // Curly cloud of temple carvings
  const cloud = (x, cx, cy, u, fill, wire, width) => {
    const lobes = [[-1.7, 0.1, 0.55], [-0.85, -0.3, 0.75], [0.2, -0.55, 0.95], [1.15, -0.15, 0.7], [1.9, 0.15, 0.45]];
    x.beginPath(); for (const [a, b, R] of lobes) { x.moveTo(cx + (a + R) * u, cy + b * u); x.arc(cx + a * u, cy + b * u, R * u, 0, TAU); } x.rect(cx - 1.7 * u, cy, 3.6 * u, 0.6 * u); x.fillStyle = fill; x.fill();
    if (wire) for (const [a, b, R] of lobes) spiral(x, cx + a * u, cy + b * u, R * u * 0.82, 1.4, Math.PI * 0.8, wire, width);
  };
  // Paddler with a conical hat, seen from the side
  const paddler = (x, px, py, u, coat, hat, side = 1) => {
    x.beginPath(); x.moveTo(px - u * 0.42, py); x.quadraticCurveTo(px - u * 0.45, py - u * 0.75, px, py - u * 0.85); x.quadraticCurveTo(px + u * 0.42, py - u * 0.7, px + u * 0.36, py); x.fillStyle = coat; x.fill();
    circle(x, px + u * 0.05 * side, py - u * 1.0, u * 0.2, '#8A5236');
    poly(x, [[px - u * 0.62, py - u * 0.98], [px + u * 0.05 * side, py - u * 1.5], [px + u * 0.7, py - u * 0.98]], hat);
    x.lineCap = 'round'; line(x, [[px + side * u * 0.1, py - u * 0.62], [px + side * u * 0.75, py - u * 0.42], [px + side * u * 1.25, py + u * 0.45]], '#5A3216', u * 0.09);
  };
  const sheen = (x, w, h, a, b, alpha) => poly(x, [[w * a, 0], [w * b, 0], [w * (b - 0.75), h], [w * (a - 0.75), h]], `rgb(255 255 255 / ${alpha})`);

  // ---------- Scenes ----------

  function lacquerPanel(x, w, h, m) { // a gold and eggshell painting under polished varnish
    fillAll(x, w, h, [0, '#3A0408'], [0.3, '#8C0D14'], [0.66, '#C8201C'], [0.85, '#5E070E'], [1, '#1C0206']);
    const rand = seeded(17), leaf = (cx, cy, R, seed) => { // disc of overlapping gold sheets
      const q = seeded(seed), u = R / 3.2;
      x.save(); x.beginPath(); x.arc(cx, cy, R, 0, 7); x.clip();
      for (let a = -4; a < 4; a++) for (let b = -4; b < 4; b++) { x.fillStyle = ['#F4BE3E', '#FFD766', '#E0A028', '#FFE99A'][Math.floor(q() * 4)]; x.fillRect(cx + a * u + q() * 2 * m, cy + b * u + q() * 2 * m, u * 1.02, u * 1.02); }
      x.restore();
    };
    glow(x, w * 0.13, h * 0.075, 130 * m, [0, 'rgb(255 170 60 / .55)'], [1, 'rgb(255 120 40 / 0)']);
    leaf(w * 0.13, h * 0.075, 37 * m, 5);
    for (let i = 0; i < 150; i++) { const a = rand() * w, b = rand() ** 1.8 * h * 0.6, d = (0.8 + rand() * 2.6) * m; poly(x, [[a, b - d], [a + d, b - d * 0.2], [a + d * 0.4, b + d], [a - d, b + d * 0.3]], `rgb(255 206 92 / ${0.25 + rand() * 0.6})`); }
    cloud(x, w * 0.86, h * 0.055, 17 * m, 'rgb(40 2 8 / .55)', '#F4BE3E', 1.5 * m); cloud(x, w * 0.99, h * 0.12, 13 * m, 'rgb(40 2 8 / .5)', '#E0A028', 1.3 * m); cloud(x, w * 0.02, h * 0.165, 13 * m, 'rgb(40 2 8 / .5)', '#E0A028', 1.3 * m);
    for (const [base, bumps, seed, top, low] of [[0.7, 2, 2, '#FFD766', '#8C0D14'], [0.745, 3, 5, '#F4A62E', '#6E0A12'], [0.79, 2, 8, '#FFE08A', '#3E050B']]) { // gilded ridges sinking into red
      x.save(); hills(x, w, h, h * base, bumps, vertical(x, h, [base - 0.06, top], [base + 0.03, mix(top, low, 0.72)], [base + 0.1, low]), seed); x.restore();
    }
    x.fillStyle = vertical(x, h, [0.8, '#2A0308'], [1, '#0C0103']); x.fillRect(0, h * 0.815, w, h);
    for (let i = 0; i < 40; i++) { const a = rand() * w, b = h * (0.825 + rand() * 0.17), L = (12 + rand() * 40) * m; line(x, [[a, b], [a + L * 0.5, b - 1.5 * m], [a + L, b]], `rgb(244 190 62 / ${0.25 + rand() * 0.45})`, 1.1 * m); }
    const shell = ['#FFFDF2', '#FFF3D2', '#E9A23A'];
    for (const [a, b, R] of [[0.07, 0.945, 26], [0.94, 0.955, 30], [0.35, 0.985, 22], [0.66, 0.99, 24]]) { lily(x, w * a + R * m * 0.9, h * b + 6 * m, R * 1.3 * m, R * 0.38 * m, '#7E5A12', '#F4BE3E'); lotus(x, w * a, h * b, R * m, shell); }
    const crane = (px, py, u, side) => { // egret laid in eggshell
      x.save(); x.translate(px, py); x.scale(side * u, u); x.lineCap = x.lineJoin = 'round';
      line(x, [[-0.05, 0], [-0.02, 1.15]], '#F4BE3E', 0.07); line(x, [[0.16, 0], [0.14, 0.6], [0.3, 0.72]], '#F4BE3E', 0.07);
      x.beginPath(); x.moveTo(-1, 0.32); x.quadraticCurveTo(-0.5, -0.55, 0.3, -0.42); x.quadraticCurveTo(0.62, -0.2, 0.3, 0.08); x.quadraticCurveTo(-0.2, 0.32, -1, 0.32); x.fillStyle = '#FFFBEA'; x.fill();
      x.strokeStyle = '#FFFBEA'; x.lineWidth = 0.17; x.beginPath(); x.moveTo(0.3, -0.25); x.bezierCurveTo(0.95, -0.5, 0.1, -0.95, 0.5, -1.3); x.stroke();
      circle(x, 0.52, -1.32, 0.13, '#FFFBEA'); poly(x, [[0.6, -1.4], [1.12, -1.26], [0.6, -1.24]], '#F4BE3E'); circle(x, 0.56, -1.35, 0.03, '#2A0308');
      for (const [a, b] of [[-0.6, 0.05], [-0.25, -0.12], [0.1, -0.2]]) line(x, [[a, b], [a + 0.3, b + 0.18]], 'rgb(150 90 30 / .55)', 0.03);
      x.restore();
    };
    crane(w * 0.09, h * 0.735, 27 * m, 1); crane(w * 0.9, h * 0.745, 23 * m, -1);
    sheen(x, w, h, 0.5, 0.72, 0.05); sheen(x, w, h, 0.78, 0.84, 0.05);
  }

  function porcelain(x, w, h, m) { // a landscape in cobalt on a glazed plate, finished pots in front
    fillAll(x, w, h, [0, '#0B2C86'], [0.22, '#1F55C4'], [0.45, '#7FA8EE'], [0.66, '#EAF2FF'], [1, '#C9DBF7']);
    const rand = seeded(29);
    for (const [a, b, u] of [[0.06, 0.05, 15], [0.95, 0.09, 17], [0.12, 0.18, 11], [0.85, 0.2, 10]]) cloud(x, w * a, h * b, u * m, 'rgb(255 255 255 / .16)', 'rgb(255 255 255 / .75)', 1.6 * m);
    for (const [base, alpha, seed, n] of [[0.67, 0.3, 3, 3], [0.7, 0.5, 6, 2], [0.735, 0.8, 9, 3]]) hills(x, w, h, h * base, n, vertical(x, h, [base - 0.07, `rgb(20 60 175 / ${alpha})`], [base + 0.06, 'rgb(130 170 240 / .12)']), seed);
    for (let i = 0; i < 5; i++) line(x, [[w * (0.06 + i * 0.2), h * (0.755 + (i % 2) * 0.012)], [w * (0.12 + i * 0.2), h * (0.752 + (i % 2) * 0.012)], [w * (0.2 + i * 0.2), h * (0.756 + (i % 2) * 0.012)]], 'rgb(20 60 175 / .5)', 1.6 * m);
    x.lineCap = 'round'; // willow
    for (let i = 0; i < 9; i++) { const px = w * (i < 5 ? 0.012 + i * 0.035 : 0.86 + (i - 5) * 0.04), L = h * (0.1 + rand() * 0.11); for (let k = 0; k < 12; k++) oval(x, px + Math.sin(k * 0.5 + i) * 4 * m, k / 12 * L, 1.7 * m, 5.5 * m, (k % 2 ? 0.5 : -0.5), `rgb(255 255 255 / ${0.5 - k * 0.025})`); }
    x.fillStyle = vertical(x, h, [0.79, '#B8743F'], [0.81, '#7C4526'], [1, '#3E1C0E']); x.fillRect(0, h * 0.792, w, h);
    x.fillStyle = 'rgb(255 226 190 / .6)'; x.fillRect(0, h * 0.792, w, 2 * m);
    const pot = (cx, base, u, prof, [lit, body, dark], paintOn, tall = 2) => { // prof: half widths from foot to lip
      const n = prof.length - 1, side = k => prof.map((p, i) => [cx + k * p * u, base - (i / n) * u * tall]);
      const draw = () => { const [a, b] = [side(-1), side(1).reverse()], pts = [...a, ...b]; x.beginPath(); x.moveTo(...a[0]); for (const pts of [a, b]) { if (pts === b) x.lineTo(...b[0]); for (let i = 1; i < pts.length; i++) { const [p, q] = [pts[i - 1], pts[i]]; x.quadraticCurveTo(p[0], (p[1] * 0.4 + q[1] * 0.6), ...(i === pts.length - 1 ? q : [(p[0] + q[0]) / 2, q[1] * 0.75 + p[1] * 0.25])); } } x.closePath(); return pts; };
      oval(x, cx, base, u * 0.8, u * 0.12, 0, 'rgb(20 5 20 / .4)');
      draw(); x.fillStyle = ramp(x, cx - u, 0, cx + u, 0, dark, body, [0.3, lit], [0.5, body], [1, dark]); x.fill();
      x.save(); x.clip(); paintOn?.(cx, base, u); x.restore();
      oval(x, cx - u * 0.36, base - u * tall * 0.58, u * 0.07, u * tall * 0.17, 0.1, 'rgb(255 255 255 / .85)');
      oval(x, cx, base - u * tall, prof[n] * u, u * 0.09, 0, dark);
    };
    const blue = '#1B3FB0', white = ['#FFFFFF', '#EEF4FF', '#9DB4DE'];
    const flowers = (cx, base, u) => { for (const y of [0.35, 1.62]) { x.fillStyle = blue; x.fillRect(cx - u, base - u * y, u * 2, u * 0.07); } for (const [a, b, R] of [[-0.05, 1, 0.3], [0.62, 0.8, 0.2], [-0.66, 0.75, 0.2]]) blossom(x, cx + a * u, base - b * u, R * u, a, '#3A63D8', blue); };
    const waves = (cx, base, u) => { for (let r = 0; r < 4; r++) for (let i = -4; i < 5; i++) { x.beginPath(); x.arc(cx + (i + (r % 2) * 0.5) * u * 0.3, base - u * (0.2 + r * 0.16), u * 0.15, Math.PI, 0); x.strokeStyle = blue; x.lineWidth = u * 0.035; x.stroke(); } };
    const jar = [0.42, 0.72, 0.86, 0.8, 0.42, 0.3, 0.42], bottle = [0.42, 0.78, 0.7, 0.3, 0.16, 0.15, 0.24], bowl = [0.3, 0.55, 0.78, 0.92, 1];
    pot(w * 0.285, h * 0.795, 30 * m, bottle, ['#FFC58A', '#D9661E', '#7A2C08']); pot(w * 0.7, h * 0.795, 31 * m, jar, ['#8AA8FF', '#2350D0', '#0B2270']);
    pot(w * 0.09, h * 0.805, 45 * m, jar, white, flowers); pot(w * 0.92, h * 0.805, 47 * m, bottle, ['#8FE0D0', '#1E9E8C', '#0A5148']); pot(w * 0.49, h * 0.803, 41 * m, bottle, white, flowers);
    for (const [a, u, colors, art] of [[0.17, 44, ['#FFC58A', '#D9661E', '#7A2C08']], [0.5, 46, white, waves], [0.83, 44, ['#8FE0D0', '#1E9E8C', '#0A5148']]]) pot(w * a, h * 0.992, u * m, bowl, colors, art, 1);
    sheen(x, w, h, 0.62, 0.85, 0.07);
  }

  // Star lantern: five points of cellophane on bamboo, in a hoop
  const starLamp = (x, cx, cy, R, [light, face, edge], m, string = 0) => {
    if (string) line(x, [[cx, cy - R - string], [cx, cy - R]], 'rgb(255 230 180 / .7)', 1.2 * m);
    glow(x, cx, cy, R * 2.3, [0, `${face}AA`], [1, `${face}00`]);
    const tip = (i, d) => { const a = i / 10 * TAU - Math.PI / 2; return [cx + Math.cos(a) * d, cy + Math.sin(a) * d]; };
    x.lineJoin = 'round';
    line(x, Array.from({ length: 24 }, (_, i) => { const a = i / 24 * TAU; return [cx + Math.cos(a) * R, cy + Math.sin(a) * R]; }), '#FFD98A', 1.8 * m, true);
    for (let i = 0; i < 20; i++) { const a = i / 20 * TAU; circle(x, cx + Math.cos(a) * R * 1.1, cy + Math.sin(a) * R * 1.1, R * 0.07, i % 2 ? '#FFFFFF' : light); }
    for (let i = 0; i < 10; i++) poly(x, [[cx, cy], tip(i, i % 2 ? R * 0.42 : R), tip(i + 1, i % 2 ? R : R * 0.42)], i % 2 ? mix(face, light, 0.5) : mix(face, edge, 0.12));
    glow(x, cx, cy, R * 0.6, [0, 'rgb(255 250 210 / .95)'], [1, 'rgb(255 240 170 / 0)']);
    line(x, Array.from({ length: 10 }, (_, i) => tip(i, i % 2 ? R * 0.42 : R)), '#FFE9B0', 1.3 * m, true);
  };
  const LAMPS = palette(['#F4263E', '#FFB400', '#17B06A', '#1E8FF0', '#F0409A']);

  function fullMoon(x, w, h, m) { // the mid-autumn moon behind the banyan tree, children parading with star lanterns
    fillAll(x, w, h, [0, '#071F45'], [0.35, '#0E4A72'], [0.62, '#1B8A94'], [0.8, '#F2B24E'], [1, '#6A2E3E']);
    stars(x, w, h * 0.5, m, 80, 19);
    const cx = w * 0.5, cy = h * 0.76, R = w * 0.47;
    glow(x, cx, cy, R * 1.9, [0, 'rgb(255 236 150 / .9)'], [0.5, 'rgb(255 214 110 / .45)'], [1, 'rgb(255 200 90 / 0)']);
    circle(x, cx, cy, R, ramp(x, cx - R, cy - R, cx + R, cy + R, '#FFFDE2', '#FFEFA0', '#FFD25E'));
    for (const [a, b, k] of [[0.5, -0.45, 0.13], [0.62, -0.2, 0.08], [-0.75, -0.25, 0.1], [0.2, -0.62, 0.07]]) circle(x, cx + a * R, cy + b * R, k * R, 'rgb(240 180 70 / .3)');
    for (const [a, b, u] of [[0.02, 0.05, 19], [0.99, 0.035, 17], [0.93, 0.19, 12], [0.06, 0.2, 11]]) cloud(x, w * a, h * b, u * m, 'rgb(120 214 226 / .22)', 'rgb(190 244 246 / .55)', 1.5 * m);
    for (const [a, b, r, i] of [[0.09, 0.095, 21, 0], [0.92, 0.12, 23, 1], [0.24, 0.03, 13, 3], [0.79, 0.035, 13, 4]]) starLamp(x, w * a, h * b, r * m, LAMPS[i], m, h * b);
    const ink = '#1E1030', tree = (px, side) => { // banyan with hanging roots
      x.save(); x.translate(px, h * 0.8); x.scale(side, 1); x.fillStyle = ink;
      x.beginPath(); x.moveTo(-34 * m, 12 * m); x.quadraticCurveTo(-8 * m, -40 * m, -12 * m, -104 * m); x.lineTo(12 * m, -104 * m); x.quadraticCurveTo(10 * m, -40 * m, 42 * m, 12 * m); x.fill();
      for (const [a, b, r] of [[-26, -130, 34], [14, -146, 40], [50, -122, 30], [-52, -106, 24], [78, -104, 20]]) circle(x, a * m, b * m, r * m, ink);
      for (let i = 0; i < 9; i++) line(x, [[(-50 + i * 14) * m, -100 * m], [(-48 + i * 14) * m, (-66 + (i * 7) % 30) * m]], ink, 1.8 * m);
      x.restore();
    };
    tree(w * 0.03, 1);
    hills(x, w, h, h * 0.805, 2, '#2A1540', 2);
    const child = (px, u, coat, lamp, side) => {
      const py = h * (0.783 + 0.008 * Math.sin(px / w * 9));
      x.fillStyle = ink; x.fillRect(px - u * 0.28, py - u * 0.5, u * 0.2, u * 0.7); x.fillRect(px + u * 0.08, py - u * 0.5, u * 0.2, u * 0.7);
      poly(x, [[px - u * 0.3, py - u * 1.25], [px + u * 0.3, py - u * 1.25], [px + u * 0.46, py - u * 0.3], [px - u * 0.46, py - u * 0.3]], coat);
      circle(x, px, py - u * 1.55, u * 0.36, '#3A1C2E'); circle(x, px - u * 0.3, py - u * 1.8, u * 0.13, '#3A1C2E'); circle(x, px + u * 0.3, py - u * 1.8, u * 0.13, '#3A1C2E');
      line(x, [[px + side * u * 0.2, py - u * 1.05], [px + side * u * 0.8, py - u * 1.25], [px + side * u * 0.95, py - u * 2.2]], '#5A2A1E', u * 0.12);
      starLamp(x, px + side * u * 0.95, py - u * 2.75, u * 0.66, lamp, m * 0.8);
    };
    child(w * 0.3, 19 * m, '#E8364E', LAMPS[0], 1); child(w * 0.49, 16 * m, '#1EB09A', LAMPS[2], 1); child(w * 0.67, 20 * m, '#FF8A2A', LAMPS[4], 1); child(w * 0.88, 16 * m, '#8A5AF0', LAMPS[3], -1);
    hills(x, w, h, h * 0.9, 3, '#180B2A', 5);
    for (const [a, i] of [[0.12, 1], [0.4, 0], [0.62, 3], [0.88, 2]]) starLamp(x, w * a, h * 0.965, 15 * m, LAMPS[i], m);
  }

  function newYearFire(x, w, h, m) { // the pot that simmers all night before Tết
    fillAll(x, w, h, [0, '#0A1A22'], [0.4, '#143A34'], [0.68, '#5A3A1E'], [0.82, '#B4501A'], [1, '#2A0E08']);
    stars(x, w, h * 0.3, m, 60, 43);
    glow(x, w * 0.46, h * 0.765, w * 0.95, [0, 'rgb(255 176 60 / 1)'], [0.4, 'rgb(255 110 30 / .5)'], [1, 'rgb(255 90 20 / 0)']);
    const rand = seeded(47);
    for (const [px, tall, lean] of [[0.06, 0.62, 14], [0.17, 0.5, -10], [0.95, 0.58, -18]]) palm(x, w * px, h * 0.84, h * tall, lean * m, '#0C2620', m, 11);
    x.fillStyle = '#1A0F0C'; x.fillRect(w * 0.7, h * 0.68, w * 0.4, h * 0.2); roof(x, w * 0.92, h * 0.695, w * 0.27, h * 0.05, '#2C140E', '#4A2416');
    box(x, w * 0.79, h * 0.72, w * 0.075, h * 0.07, 3 * m, '#FFC95A'); box(x, w * 0.91, h * 0.72, w * 0.075, h * 0.07, 3 * m, '#FFC95A'); x.fillStyle = '#1A0F0C'; x.fillRect(w * 0.824, h * 0.72, 2 * m, h * 0.07); x.fillRect(w * 0.944, h * 0.72, 2 * m, h * 0.07);
    hills(x, w, h, h * 0.795, 2, '#4A1C0C', 3);
    const px = w * 0.46, py = h * 0.782, M = m; m *= 0.68; // pot, logs, flames
    for (const [cx, cy, R, a] of [[0, -112, 26, 0.2], [18, -150, 34, 0.15], [-16, -190, 42, 0.11], [14, -240, 50, 0.08]]) glow(x, px + cx * m, py + cy * m, R * 1.8 * m, [0, `rgb(255 240 220 / ${a * 1.8})`], [1, 'rgb(255 240 220 / 0)']);
    const flame = (cx, tall, half, color) => { x.beginPath(); x.moveTo(cx - half, py + 8 * m); x.bezierCurveTo(cx - half * 1.2, py - tall * 0.5, cx - half * 0.1, py - tall * 0.5, cx + half * 0.15, py - tall); x.bezierCurveTo(cx + half * 0.3, py - tall * 0.5, cx + half * 1.3, py - tall * 0.45, cx + half, py + 8 * m); x.fillStyle = color; x.fill(); };
    for (let i = 0; i < 7; i++) flame(px + (i - 3) * 17 * m, (46 + (i * 37) % 30) * m, 15 * m, '#FF5A14');
    box(x, px - 52 * m, py - 96 * m, 104 * m, 78 * m, 12 * m, ramp(x, px - 52 * m, 0, px + 52 * m, 0, '#5A5F68', '#C9CED6', '#8A9099', '#F4F6FA', '#767C86', '#3E424A'));
    x.fillStyle = 'rgb(255 120 30 / .45)'; x.fillRect(px - 50 * m, py - 34 * m, 100 * m, 16 * m);
    box(x, px - 58 * m, py - 104 * m, 116 * m, 12 * m, 6 * m, '#E3E7ED'); oval(x, px, py - 105 * m, 50 * m, 7 * m, 0, '#A9AFB8'); box(x, px - 9 * m, py - 116 * m, 18 * m, 8 * m, 4 * m, '#3A2A22');
    for (let i = 0; i < 6; i++) flame(px + (i - 2.5) * 17 * m, (24 + (i * 23) % 20) * m, 11 * m, '#FFB21E');
    for (let i = 0; i < 4; i++) flame(px + (i - 1.5) * 18 * m, (13 + (i * 11) % 9) * m, 7 * m, '#FFF2A8');
    x.lineCap = 'round'; for (const [a, b, c, d] of [[-78, 14, 10, 2], [80, 15, -14, 1], [-40, 18, 44, 10]]) { line(x, [[px + a * m, py + b * m], [px + c * m, py + d * m]], '#2A120A', 13 * m); line(x, [[px + a * m, py + (b - 3) * m], [px + c * m, py + (d - 3) * m]], '#8A4420', 4 * m); }
    m = M;
    const LEAF = palette(['#2E9E3E']); // finished cakes in a stack
    for (const [a, b, u] of [[0.655, 0.8, 23], [0.715, 0.8, 23], [0.685, 0.777, 23], [0.02, 0.805, 26]]) { x.save(); x.translate(w * a, h * b - u * m * 0.8); parcel(x, [[0, 0]], LEAF[0], Math.round(u * m)); x.restore(); }
    const sit = (cx, cy, u, coat, side) => { x.beginPath(); x.moveTo(cx - u * 0.6, cy); x.quadraticCurveTo(cx - u * 0.62, cy - u * 1.05, cx, cy - u * 1.1); x.quadraticCurveTo(cx + u * 0.5, cy - u, cx + side * u * 0.7, cy); x.closePath(); x.fillStyle = coat; x.fill(); circle(x, cx + side * u * 0.08, cy - u * 1.36, u * 0.33, '#F0B080'); x.beginPath(); x.arc(cx - side * u * 0.02, cy - u * 1.42, u * 0.35, Math.PI * 0.85, Math.PI * 1.95); x.fillStyle = '#2A1410'; x.fill(); };
    sit(w * 0.16, h * 0.793, 27 * m, '#D8323E', 1); sit(w * 0.255, h * 0.797, 18 * m, '#2E9FC8', 1);
    for (const side of [0, 1]) { // apricot blossom from both top corners
      x.save(); if (side) { x.translate(w, 0); x.scale(-1, 1); }
      x.strokeStyle = '#3A2018'; x.lineWidth = 7 * m; x.beginPath(); x.moveTo(-8 * m, h * 0.15); x.quadraticCurveTo(w * 0.05, h * 0.06, w * 0.24, h * 0.022); x.stroke();
      x.lineWidth = 3.5 * m; x.beginPath(); x.moveTo(w * 0.03, h * 0.09); x.quadraticCurveTo(w * 0.12, h * 0.1, w * 0.17, h * 0.13); x.moveTo(w * 0.1, h * 0.052); x.quadraticCurveTo(w * 0.17, h * 0.07, w * 0.25, h * 0.065); x.stroke();
      const spots = [[0.02, 0.1], [0.05, 0.07], [0.09, 0.045], [0.14, 0.03], [0.2, 0.022], [0.24, 0.03], [0.09, 0.098], [0.13, 0.108], [0.17, 0.128], [0.18, 0.068], [0.24, 0.066], [0.03, 0.14], [0.06, 0.02]];
      for (const [a, b] of spots) blossom(x, w * (a + (rand() - 0.5) * 0.02), h * (b + (rand() - 0.5) * 0.012), (7 + rand() * 6) * m, rand() * 6, '#FFCB1F', '#D9480F');
      x.restore();
    }
    for (let i = 0; i < 40; i++) circle(x, px + (rand() - 0.5) * w * 0.8, py - rand() * h * 0.7, (0.8 + rand() * 1.6) * m, `rgb(255 ${150 + Math.floor(rand() * 90)} 60 / ${0.4 + rand() * 0.6})`);
  }

  function terraces(x, w, h, m) { // ripe rice stepping down the mountain in morning light
    fillAll(x, w, h, [0, '#1668B4'], [0.3, '#4FA9DC'], [0.55, '#FFE7A6'], [0.7, '#FFC04A'], [1, '#C46A12']);
    glow(x, w * 0.9, h * 0.06, w * 0.75, [0, 'rgb(255 250 200 / .95)'], [0.25, 'rgb(255 236 150 / .5)'], [1, 'rgb(255 230 140 / 0)']);
    circle(x, w * 0.9, h * 0.06, 24 * m, '#FFFBDD');
    for (const [base, n, seed, color] of [[0.13, 3, 9, '#3F8FD0'], [0.165, 2, 4, '#2A78BC'], [0.205, 3, 7, '#1E7E9A'], [0.6, 2, 2, '#3AA06A']]) { hills(x, w, h, h * base, n, vertical(x, h, [base - 0.06, mix(color, '#FFFFFF', 0.28)], [base + 0.06, color]), seed); for (let i = 0; i < 6; i++) glow(x, w * (i / 5), h * (base + 0.05), 60 * m, [0, 'rgb(255 255 255 / .22)'], [1, 'rgb(255 255 255 / 0)']); }
    for (const [a, b, L] of [[0.1, 0.17, 80], [0.75, 0.185, 110], [0.4, 0.215, 130]]) for (const k of [1, 0.6]) box(x, w * a - L * k * m / 2, h * b - 5 * k * m, L * k * m, 11 * m, 6 * m, 'rgb(255 255 255 / .5)');
    const n = 13, rim = (i, a) => h * (0.63 + (i / n) ** 1.25 * 0.4) + Math.sin(a * 5.2 + i * 0.5 + 1) * (13 + i * 2.6) * m + Math.sin(a * 11 + i * 1.3) * (3 + i * 0.6) * m;
    for (let i = 0; i < n; i++) {
      const pts = Array.from({ length: 41 }, (_, k) => [w * k / 40, rim(i, k / 40)]), [top, low] = [['#FFE45A', '#F2A818'], ['#FFD23A', '#E08A10'], ['#C9E34A', '#6FB02A']][i % 3];
      poly(x, [...pts, [w, h], [0, h]], '#7A3E10'); // earth wall
      poly(x, [...pts.map(([a, b]) => [a, b + 2.4 * m]), [w, h], [0, h]], ramp(x, 0, rim(i, 0.5) - 14 * m, 0, rim(i, 0.5) + 42 * m, top, low));
      line(x, pts, 'rgb(255 250 200 / .85)', 1.6 * m);
      if (i > 3) for (let k = 0; k < 46; k++) { const a = (k + 0.5) / 46, y = rim(i, a) + (5 + (k * 7) % 5) * m; line(x, [[w * a, y + 7 * m], [w * a + 1.5 * m, y], [w * a + 4 * m, y + 2.5 * m]], i % 3 === 2 ? 'rgb(60 120 20 / .5)' : 'rgb(160 84 6 / .5)', 1.1 * m); }
    }
    const house = (px, py, u) => { // house on stilts
      for (const k of [-0.8, -0.3, 0.3, 0.8]) { x.fillStyle = '#4A2612'; x.fillRect(px + k * u - u * 0.05, py - u * 0.6, u * 0.1, u * 0.7); }
      x.fillStyle = '#8A4E22'; x.fillRect(px - u * 0.95, py - u * 1.15, u * 1.9, u * 0.6); x.fillStyle = '#FFD98A'; x.fillRect(px - u * 0.5, py - u * 1.02, u * 0.3, u * 0.32); x.fillRect(px + u * 0.2, py - u * 1.02, u * 0.3, u * 0.32);
      poly(x, [[px - u * 1.3, py - u * 1.02], [px - u * 0.75, py - u * 1.95], [px + u * 0.75, py - u * 1.95], [px + u * 1.3, py - u * 1.02]], ramp(x, 0, py - u * 2, 0, py - u, '#C98A3E', '#6E3E16'));
    };
    house(w * 0.13, h * 0.7, 23 * m); house(w * 0.84, h * 0.715, 27 * m); house(w * 0.95, h * 0.68, 16 * m);
    for (const [a, b, k] of [[0.42, 0.7, 17], [0.55, 0.69, 13]]) { palm(x, w * a, h * b + 4 * m, k * 3 * m, 4 * m, '#1E6A2E', m); }
    const bx = w * 0.62, by = h * 0.755, u = 15 * m; // buffalo and rider
    oval(x, bx, by, u * 1.15, u * 0.62, 0, '#3A2A34'); for (const k of [-0.8, -0.4, 0.4, 0.8]) { x.fillStyle = '#3A2A34'; x.fillRect(bx + k * u - u * 0.12, by, u * 0.24, u * 1.05); }
    oval(x, bx + u * 1.35, by - u * 0.1, u * 0.45, u * 0.32, 0.5, '#3A2A34'); x.strokeStyle = '#F2E2C0'; x.lineWidth = u * 0.14; x.beginPath(); x.arc(bx + u * 1.2, by - u * 0.72, u * 0.42, 0.2, Math.PI - 0.1); x.stroke();
    paddler(x, bx - u * 0.1, by - u * 0.45, u * 0.95, '#D93A4E', '#FFE9B0', 1);
  }

  const PEARL = ['#FFD0EC', '#A8FFE6', '#FFFFFF', '#B8C6FF', '#FFF0B0', '#8CF0FF', '#FFB0D8'];
  function inlaid(x, w, h, m) { // a black rosewood panel, the picture cut from shell
    fillAll(x, w, h, [0, '#1C0C1E'], [0.4, '#2C1018'], [0.75, '#160A18'], [1, '#0A0408']);
    const rand = seeded(59);
    for (let i = 0; i < 40; i++) { const y = rand() * h, k = rand() * 6; x.beginPath(); for (let t = 0; t <= 9; t++) x.lineTo(w * t / 9, y + Math.sin(t * 0.9 + k) * 7 * m); x.strokeStyle = `rgb(150 70 60 / ${0.08 + rand() * 0.16})`; x.lineWidth = (0.8 + rand() * 2.4) * m; x.stroke(); }
    glow(x, w * 0.2, h * 0.05, w * 0.7, [0, 'rgb(120 90 220 / .4)'], [1, 'rgb(120 90 220 / 0)']); glow(x, w * 0.9, h * 0.78, w * 0.8, [0, 'rgb(20 170 170 / .35)'], [1, 'rgb(20 170 170 / 0)']);
    const shell = (a, b, c, d, k = 0) => ramp(x, a, b, c, d, ...Array.from({ length: 6 }, (_, i) => PEARL[(i * 3 + k) % 7]));
    const cut = (pts, k) => { const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]); poly(x, pts, shell(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys), k)); x.strokeStyle = 'rgb(20 6 14 / .85)'; x.lineWidth = 1.2 * m; x.stroke(); };
    const mx = w * 0.85, my = h * 0.075, R = 34 * m; // moon of shell wedges
    glow(x, mx, my, R * 2.4, [0, 'rgb(200 220 255 / .5)'], [1, 'rgb(200 220 255 / 0)']);
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, b = (i + 1) / 9 * TAU; cut([[mx, my], ...[0, 0.33, 0.67, 1].map(t => [mx + Math.cos(a + (b - a) * t) * R, my + Math.sin(a + (b - a) * t) * R])], i); }
    x.lineCap = x.lineJoin = 'round'; // pine
    line(x, [[-6 * m, h * 0.2], [w * 0.05, h * 0.15], [w * 0.08, h * 0.09], [w * 0.17, h * 0.055], [w * 0.27, h * 0.045]], shell(0, h * 0.2, w * 0.27, h * 0.04), 6 * m); line(x, [[w * 0.075, h * 0.11], [w * 0.14, h * 0.13], [w * 0.2, h * 0.128]], shell(0, h * 0.13, w * 0.2, h * 0.11), 4 * m);
    for (const [a, b, r] of [[0.09, 0.05, 24], [0.2, 0.03, 26], [0.27, 0.05, 18], [0.05, 0.1, 18], [0.2, 0.118, 21], [0.12, 0.155, 17]]) for (let i = 0; i < 9; i++) { const t = Math.PI * (1.04 + i * 0.115), px = w * a, py = h * b, q = r * m; cut([[px, py], [px + Math.cos(t - 0.13) * q * 0.75, py + Math.sin(t - 0.13) * q * 0.75], [px + Math.cos(t) * q, py + Math.sin(t) * q], [px + Math.cos(t + 0.13) * q * 0.75, py + Math.sin(t + 0.13) * q * 0.75]], i + r); }
    const peak = (cx, base, half, tall, k) => { // sheer limestone, split from the summit down into slivers of shell
      const foot = [-1, -0.62, -0.2, 0.24, 0.66, 1], brow = [[-0.78, 0.42], [-0.42, 0.86], [-0.08, 1], [0.2, 0.93], [0.55, 0.66], [0.84, 0.3]];
      const at = ([a, b]) => [cx + a * half, base - b * tall];
      for (let n = 0; n < 5; n++) cut([at([foot[n], 0]), at(brow[n]), at(brow[n + 1]), at([foot[n + 1], 0])], n * 2 + k);
    };
    x.globalAlpha = 0.3; for (const [a, half, tall, k] of [[0.2, 40, 84, 1], [0.42, 34, 62, 4], [0.62, 38, 78, 2], [0.8, 36, 66, 5]]) peak(w * a, h * 0.75, half * m, tall * m, k);
    x.globalAlpha = 0.95; for (const [a, half, tall, k] of [[0.02, 44, 84, 2], [0.23, 30, 52, 5], [0.98, 46, 92, 1], [0.78, 32, 48, 3]]) peak(w * a, h * 0.777, half * m, tall * m, k);
    x.globalAlpha = 1;
    for (let r = 0; r < 9; r++) for (let i = 0; i < 9; i++) if (rand() < 0.8) { const cx = w * (i + (r % 2) * 0.5) / 8, cy = h * (0.8 + r * 0.024); x.strokeStyle = PEARL[(i + r * 2) % 7]; x.globalAlpha = 0.35 + rand() * 0.6; x.lineWidth = 2 * m; x.beginPath(); x.arc(cx, cy + 12 * m, 20 * m, Math.PI * 1.22, Math.PI * 1.78); x.stroke(); x.beginPath(); x.arc(cx, cy + 14 * m, 13 * m, Math.PI * 1.25, Math.PI * 1.75); x.stroke(); }
    x.globalAlpha = 1;
    const bird = (px, py, u, side, k) => { const p = pts => pts.map(([a, b]) => [px + a * u * side, py + b * u]); cut(p([[-1.5, 0.1], [-0.2, -0.16], [0.5, -0.1], [1.2, -0.42], [1.75, -0.4], [1.3, -0.25], [0.55, 0.12], [-0.2, 0.14]]), k); cut(p([[-0.1, -0.1], [-0.9, -1.15], [0.15, -0.8], [0.42, -0.1]]), k + 2); cut(p([[0.1, 0.05], [0.0, 0.95], [0.6, 0.6], [0.45, 0.05]]), k + 4); };
    bird(w * 0.9, h * 0.165, 17 * m, -1, 1); bird(w * 0.73, h * 0.2, 13 * m, -1, 4);
    const bx = w * 0.5, by = h * 0.773, u = 24 * m; // junk
    for (const [a, b, c, k] of [[-0.75, 0.05, 1.5, 0], [0.15, 0.95, 2.1, 2]]) for (let j = 0; j < 4; j++) { const y = j / 4 * c, y2 = (j + 1) / 4 * c; cut([[bx + a * u, by - (0.35 + y) * u], [bx + (b + 0.12 * Math.sin(j)) * u, by - (0.35 + y) * u], [bx + (b + 0.12 * Math.sin(j + 1)) * u, by - (0.35 + y2) * u], [bx + a * u, by - (0.35 + y2) * u]], j + k); }
    cut([[bx - 1.5 * u, by - 0.35 * u], [bx + 1.6 * u, by - 0.35 * u], [bx + 1.15 * u, by + 0.2 * u], [bx - 1.05 * u, by + 0.2 * u]], 3);
    sheen(x, w, h, 0.55, 0.8, 0.045); sheen(x, w, h, 0.86, 0.92, 0.06);
  }

  // Sacred bird of the bronze drums
  const lac = (x, px, py, u, turn, color, side = 1) => { x.save(); x.translate(px, py); x.rotate(turn); x.scale(u * side, u); poly(x, [[1.7, 0], [0.7, -0.17], [0.15, -0.48], [0.35, -0.16], [0.05, -0.2], [-0.2, -1.05], [-0.62, -0.95], [-0.5, -0.18], [-1.7, -0.34], [-1.5, 0.02], [-1.7, 0.3], [-0.5, 0.16], [-0.42, 0.75], [-0.08, 0.7], [0.12, 0.16], [0.7, 0.12]], color); x.restore(); };
  function drumSun(x, w, h, m) { // the drum face rises like a sun over a festival of boats
    fillAll(x, w, h, [0, '#3A1208'], [0.3, '#8E3410'], [0.6, '#F08A24'], [0.71, '#FFD966'], [0.7201, '#9A4A14'], [1, '#1E0A06']);
    const cx = w * 0.5, cy = h * 0.125, R = w * 0.66;
    glow(x, cx, cy, R * 1.45, [0.6, 'rgb(255 170 60 / .75)'], [1, 'rgb(255 150 40 / 0)']);
    circle(x, cx, cy, R, ramp(x, cx - R, cy - R, cx + R, cy + R, '#D98A3A', '#8A4312', '#A85A1C', '#6A2C0A'));
    x.lineJoin = 'round';
    const ring = (k, width, color = '#4E1E08') => { x.strokeStyle = color; x.lineWidth = width * m; x.beginPath(); x.arc(cx, cy, R * k, 0, 7); x.stroke(); x.strokeStyle = 'rgb(255 214 140 / .5)'; x.lineWidth = 1 * m; x.beginPath(); x.arc(cx, cy + 1.6 * m, R * k, 0, 7); x.stroke(); };
    for (const [k, width] of [[0.99, 6], [0.93, 2.5], [0.84, 2.5], [0.62, 2.5], [0.55, 2.5], [0.36, 2]]) ring(k, width);
    for (let i = 0; i < 64; i++) { const a = i / 64 * TAU, p = (k, d) => [cx + Math.cos(a + d) * R * k, cy + Math.sin(a + d) * R * k]; poly(x, [p(0.92, 0), p(0.855, -0.035), p(0.855, 0.035)], '#F2A848'); circle(x, ...p(0.585, 0), 2.6 * m, '#E09438'); }
    for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + 0.12; lac(x, cx + Math.cos(a) * R * 0.73, cy + Math.sin(a) * R * 0.73, R * 0.072, a - Math.PI / 2, '#F7B95A'); }
    poly(x, Array.from({ length: 28 }, (_, i) => { const a = i / 28 * TAU - Math.PI / 2, d = R * (i % 2 ? 0.11 : 0.34); return [cx + Math.cos(a) * d, cy + Math.sin(a) * d]; }), '#B96A22');
    const sea = h * 0.72;
    glow(x, cx, sea, w * 0.7, [0, 'rgb(255 244 170 / .9)'], [1, 'rgb(255 200 80 / 0)']);
    hills(x, w, sea, h * 0.69, 3, '#A8481A', 4);
    x.fillStyle = vertical(x, h, [0.72, '#F7A63A'], [0.78, '#A8481A'], [1, '#2A0E08']); x.fillRect(0, sea, w, h - sea);
    const rand = seeded(67);
    for (let i = 0; i < 70; i++) { const d = rand(), L = (10 + d * 46) * m; oval(x, w * rand(), sea + d * (h - sea), L, (0.8 + d * 1.6) * m, 0, rand() < 0.55 ? 'rgb(255 220 120 / .5)' : 'rgb(60 16 6 / .35)'); }
    const boat = (px, py, u, ink) => { // long boat with bird-headed ends and plumed rowers
      x.save(); x.translate(px, py); x.scale(u, u); x.fillStyle = ink;
      x.beginPath(); x.moveTo(-3.7, -1.3); x.quadraticCurveTo(-2.9, 0.05, -1.6, 0.02); x.lineTo(1.6, 0.02); x.quadraticCurveTo(2.9, 0.05, 3.6, -1.45); x.quadraticCurveTo(3.1, -1.1, 3.3, -0.4); x.quadraticCurveTo(2.7, 0.62, 1.5, 0.62); x.lineTo(-1.6, 0.62); x.quadraticCurveTo(-3, 0.6, -3.7, -1.3); x.fill();
      poly(x, [[3.35, -1.2], [4.5, -1.62], [3.6, -1.75], [3.2, -1.5]], ink); poly(x, [[-3.55, -1.0], [-4.3, -1.9], [-3.6, -1.75], [-3.3, -1.1]], ink);
      for (let i = 0; i < 6; i++) { const a = -2 + i * 0.78; poly(x, [[a - 0.2, 0.1], [a - 0.12, -0.75], [a + 0.18, -0.75], [a + 0.24, 0.1]], ink); circle(x, a + 0.05, -0.92, 0.16, ink); for (const t of [-0.55, -0.2, 0.15]) poly(x, [[a, -1], [a + Math.sin(t) * 1.05 - 0.1, -1 - Math.cos(t) * 1.05], [a + Math.sin(t) * 1.05 + 0.08, -1 - Math.cos(t) * 1.0]], ink); line(x, [[a + 0.1, -0.5], [a + 0.75, 0.95]], ink, 0.07); }
      for (let i = 0; i < 7; i++) circle(x, -1.8 + i * 0.6, 0.3, 0.09, '#F7B95A');
      x.restore();
    };
    boat(w * 0.24, h * 0.745, 11 * m, '#5E220C'); boat(w * 0.7, h * 0.765, 17 * m, '#30100A'); boat(w * 0.3, h * 0.97, 24 * m, '#1A0806');
    for (const [a, b, u] of [[0.1, 0.69, 9], [0.42, 0.685, 7], [0.9, 0.695, 8]]) lac(x, w * a, h * b, u * m, -0.12, '#5E220C');
  }

  function citadel(x, w, h, m) { // the palace gate at dusk, lotus on the moat, glazed yellow eaves overhead
    fillAll(x, w, h, [0, '#2B1260'], [0.3, '#7A2A8E'], [0.52, '#E0567A'], [0.68, '#FFB04E'], [0.76, '#FFDE8A'], [0.761, '#8A3A6E'], [1, '#1E0C3E']);
    stars(x, w, h * 0.22, m, 46, 71);
    glow(x, w * 0.5, h * 0.72, w * 0.8, [0, 'rgb(255 240 170 / .9)'], [0.4, 'rgb(255 180 90 / .4)'], [1, 'rgb(255 160 90 / 0)']);
    for (const [a, b, u] of [[0.05, 0.13, 15], [0.95, 0.165, 17], [0.83, 0.075, 9]]) cloud(x, w * a, h * b, u * m, 'rgb(255 190 150 / .3)', 'rgb(255 226 170 / .6)', 1.5 * m);
    const tile = w / 13; // round tile ends of an eave
    x.fillStyle = vertical(x, h, [0, '#8A3E0A'], [0.03, '#FFC93A']); x.fillRect(0, 0, w, h * 0.03);
    for (let i = 0; i < 14; i++) { x.fillStyle = ramp(x, (i - 0.5) * tile, 0, (i + 0.5) * tile, 0, '#A85A08', '#FFE27A', '#F2A91E', '#8A4206'); x.fillRect((i - 0.42) * tile, 0, tile * 0.84, h * 0.03); circle(x, i * tile, h * 0.032, tile * 0.44, '#8A4206'); circle(x, i * tile, h * 0.031, tile * 0.38, '#FFCB3A'); circle(x, i * tile, h * 0.031, tile * 0.2, '#E08A14'); circle(x, (i - 0.12) * tile, h * 0.028, tile * 0.08, '#FFFFFF'); }
    hills(x, w, h * 0.765, h * 0.715, 3, '#B0487E', 6);
    const base = h * 0.765, tiles = (cx, y, half, tall) => { roof(x, cx, y, half, tall, ramp(x, 0, y - tall, 0, y, '#FFE58A', '#F2A91E', '#9A4C08'), '#FFF0B0'); x.strokeStyle = 'rgb(130 60 0 / .5)'; x.lineWidth = 1 * m; for (let i = -6; i <= 6; i++) { x.beginPath(); x.moveTo(cx + i * half * 0.095, y - tall * 0.94); x.quadraticCurveTo(cx + i * half * 0.11, y - tall * 0.4, cx + i * half * 0.135, y); x.stroke(); } for (const side of [-1, 1]) spiral(x, cx + side * half * 0.6, y - tall * 1.18, tall * 0.2, 1, side > 0 ? 2 : 1, '#FFE58A', 2 * m); };
    x.fillStyle = vertical(x, h, [0.71, '#C8643E'], [0.765, '#6E2A3E']); x.fillRect(w * 0.08, h * 0.722, w * 0.84, base - h * 0.722); // stone base with arches
    x.fillStyle = '#FFE0A0'; x.fillRect(w * 0.08, h * 0.72, w * 0.84, 2.4 * m);
    for (const [a, k] of [[0.5, 1.25], [0.36, 1], [0.64, 1], [0.2, 0.8], [0.8, 0.8]]) { x.beginPath(); x.moveTo(w * a - 11 * k * m, base); x.lineTo(w * a - 11 * k * m, base - 16 * k * m); x.arc(w * a, base - 16 * k * m, 11 * k * m, Math.PI, 0); x.lineTo(w * a + 11 * k * m, base); x.fillStyle = '#3A1230'; x.fill(); }
    for (const [cx, half, y] of [[0.5, 0.25, 0.7], [0.17, 0.115, 0.706], [0.83, 0.115, 0.706]]) { for (let i = 0; i < 7; i++) { x.fillStyle = i % 2 ? '#C8222E' : '#8E1220'; x.fillRect(w * (cx - half * 0.75 + i * half * 0.225), h * y, w * half * 0.15, h * 0.722 - h * y); } tiles(w * cx, h * y, w * half, h * 0.03); }
    tiles(w * 0.5, h * 0.672, w * 0.16, h * 0.028);
    const rand = seeded(73);
    x.fillStyle = vertical(x, h, [0.765, '#F0927A'], [0.82, '#9A3E86'], [1, '#241048']); x.fillRect(0, base, w, h - base);
    for (let i = 0; i < 60; i++) { const d = rand(); oval(x, w * rand(), base + 3 * m + d * (h - base), (8 + d * 34) * m, (0.8 + d * 1.4) * m, 0, rand() < 0.6 ? 'rgb(255 214 140 / .5)' : 'rgb(60 16 80 / .4)'); }
    for (const [a, b, R] of [[0.03, 0.8, 17], [0.96, 0.795, 16], [0.34, 0.795, 11], [0.67, 0.8, 12], [0.07, 0.975, 32], [0.93, 0.98, 34], [0.36, 0.99, 26], [0.65, 0.99, 27]]) { lily(x, w * a + R * 1.1 * m, h * b + 5 * m, R * 1.35 * m, R * 0.36 * m, '#1E8A6A', '#7AE0B0'); lily(x, w * a - R * 1.2 * m, h * b + 8 * m, R * 1.1 * m, R * 0.3 * m, '#166E5C', '#5AC89A'); lotus(x, w * a, h * b + 2 * m, R * m, ['#F2408E', '#FF8ABC', '#B0186A']); }
  }

  function puppetPond(x, w, h, m) { // the water stage: red pavilion, bamboo screen, a dragon breaking the surface
    fillAll(x, w, h, [0, '#5A0A16'], [0.2, '#A81420'], [0.62, '#D8301E'], [0.7, '#7A0E1A'], [1, '#04323A']);
    const pond = h * 0.715, rand = seeded(79);
    for (let i = 0; i < 40; i++) { const px = w * i / 39; x.fillStyle = i % 2 ? 'rgb(255 190 90 / .16)' : 'rgb(60 0 10 / .22)'; x.fillRect(px, h * 0.12, w / 80, pond - h * 0.12); } // bamboo screen
    for (let r = 0; r < 14; r++) { x.fillStyle = 'rgb(60 0 10 / .28)'; x.fillRect(0, h * (0.15 + r * 0.043), w, 2 * m); }
    x.fillStyle = vertical(x, h, [0, '#2A060C'], [0.12, '#7E1018']); x.fillRect(0, 0, w, h * 0.115);
    const drape = w / 7; // gold-fringed valance
    for (let i = 0; i < 7; i++) { const fill = ['#0E8A6A', '#F2A91E'][i % 2]; x.beginPath(); x.ellipse((i + 0.5) * drape, h * 0.17, drape * 0.52, h * 0.032, 0, 0, Math.PI); x.fillStyle = mix(fill, '#30000A', 0.2); x.fill(); x.strokeStyle = '#FFD75A'; x.lineWidth = 2.4 * m; x.stroke(); for (let k = 1; k < 9; k++) { const a = Math.PI * k / 9; line(x, [[(i + 0.5) * drape + Math.cos(a) * drape * 0.52, h * 0.17 + Math.sin(a) * h * 0.032], [(i + 0.5) * drape + Math.cos(a) * drape * 0.52, h * 0.17 + Math.sin(a) * h * 0.032 + 6 * m]], '#FFD75A', 1.4 * m); } }
    x.fillStyle = ramp(x, 0, h * 0.158, 0, h * 0.176, '#FFE58A', '#C8781A'); x.fillRect(0, h * 0.158, w, h * 0.013);
    roof(x, w * 0.5, h * 0.028, w * 0.56, h * 0.05, ramp(x, 0, 0, 0, h * 0.03, '#F0702A', '#9A2410'), '#FFD75A');
    for (const a of [0.045, 0.955]) { x.fillStyle = ramp(x, w * a - 9 * m, 0, w * a + 9 * m, 0, '#6E0A14', '#F04A3A', '#C81E26', '#5A0810'); x.fillRect(w * a - 9 * m, h * 0.03, 18 * m, pond); for (const b of [0.05, 0.12, 0.69]) { x.fillStyle = '#FFD75A'; x.fillRect(w * a - 11 * m, h * b, 22 * m, 5 * m); } }
    x.fillStyle = vertical(x, h, [0.715, '#5FE0B8'], [0.74, '#12A08E'], [0.86, '#0A6470'], [1, '#042E3E']); x.fillRect(0, pond, w, h - pond);
    for (let i = 0; i < 60; i++) { const d = rand() ** 1.3; oval(x, w * rand(), pond + 4 * m + d * (h - pond), (8 + d * 30) * m, (0.9 + d * 1.8) * m, 0, ['rgb(200 255 230 / .45)', 'rgb(255 110 80 / .35)', 'rgb(2 50 60 / .4)'][i % 3]); }
    const ring = (px, py, R) => { for (const k of [1, 0.66, 0.36]) { x.strokeStyle = `rgb(230 255 245 / ${0.9 - k * 0.5})`; x.lineWidth = 2 * m; x.beginPath(); x.ellipse(px, py, R * k, R * k * 0.2, 0, 0, 7); x.stroke(); } };
    const dragon = (px, py, u, side, body, belly) => { // lacquered puppet: a loop of body and a raised head spouting water
      x.save(); x.translate(px, py); x.scale(side * u, u); x.lineCap = 'round';
      const arch = (cx, R, t) => { for (const [color, width, off] of [['#FFD75A', t * 1.24, 0], [body, t, 0], [belly, t * 0.42, -t * 0.26]]) { x.strokeStyle = color; x.lineWidth = width; x.lineCap = 'butt'; x.beginPath(); x.arc(cx, 0, R + off, Math.PI, 0); x.stroke(); } for (let i = 1; i < 9; i++) { const a = Math.PI * (1 + i / 9); circle(x, cx + Math.cos(a) * (R + t * 0.18), Math.sin(a) * (R + t * 0.18), t * 0.13, '#FFD75A'); poly(x, [[cx + Math.cos(a - 0.12) * (R + t * 0.5), Math.sin(a - 0.12) * (R + t * 0.5)], [cx + Math.cos(a) * (R + t * 0.98), Math.sin(a) * (R + t * 0.98)], [cx + Math.cos(a + 0.12) * (R + t * 0.5), Math.sin(a + 0.12) * (R + t * 0.5)]], '#FF7A1E'); } };
      arch(-2.9, 0.62, 0.5); arch(-1.15, 0.8, 0.62);
      for (const [color, width] of [['#FFD75A', 0.86], [body, 0.7]]) { x.strokeStyle = color; x.lineWidth = width; x.lineCap = 'butt'; x.beginPath(); x.moveTo(0.55, 0.1); x.quadraticCurveTo(0.42, -0.9, 0.85, -1.5); x.stroke(); }
      for (let i = 0; i < 4; i++) poly(x, [[0.2 + i * 0.05, -0.35 - i * 0.32], [-0.28 + i * 0.08, -0.72 - i * 0.34], [0.26 + i * 0.09, -0.68 - i * 0.34]], '#FF7A1E');
      x.lineCap = 'round'; x.strokeStyle = 'rgb(210 250 255 / .85)'; for (const [a, b] of [[2.9, -0.6], [3.4, -1.0], [3.1, 0.0]]) { x.lineWidth = 0.09; x.beginPath(); x.moveTo(1.95, -1.55); x.quadraticCurveTo(2.7, -2.1, a, b); x.stroke(); circle(x, a, b, 0.09, '#FFFFFF'); }
      poly(x, [[0.5, -1.35], [0.75, -2.15], [1.25, -2.3], [2.05, -1.95], [2.15, -1.68], [1.55, -1.55], [2.0, -1.36], [1.7, -1.2], [1.0, -1.15]], '#FFD75A');
      poly(x, [[0.58, -1.4], [0.8, -2.06], [1.24, -2.2], [1.95, -1.9], [2.02, -1.73], [1.45, -1.62], [1.0, -1.25]], body); poly(x, [[1.4, -1.58], [1.98, -1.7], [1.7, -1.5]], '#FFFFFF');
      circle(x, 1.24, -1.92, 0.17, '#FFFFFF'); circle(x, 1.29, -1.9, 0.09, '#1A0608');
      for (const [a, b, c, d] of [[0.95, -2.15, 0.35, -2.75], [1.2, -2.2, 0.85, -2.95]]) { x.strokeStyle = '#FFF3C8'; x.lineWidth = 0.15; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a - 0.15, d + 0.3, c, d); x.stroke(); }
      x.restore();
      ring(px - 1.15 * u * side, py, u * 1.5); ring(px + 0.55 * u * side, py, u * 0.8); ring(px - 2.9 * u * side, py, u);
    };
    for (const [a, b, r] of [[0.5, 0.7, 60], [0.1, 0.71, 44], [0.86, 0.705, 50]]) glow(x, w * a, h * b, r * m, [0, 'rgb(255 236 210 / .4)'], [1, 'rgb(255 236 210 / 0)']); // smoke
    dragon(w * 0.36, h * 0.765, 23 * m, 1, '#12A05A', '#FFE07A'); dragon(w * 0.93, h * 0.752, 15 * m, -1, '#E8322A', '#FFE07A');
    for (const [a, b, R] of [[0.1, 0.985, 26], [0.5, 0.99, 24], [0.9, 0.985, 28]]) { lily(x, w * a + R * m, h * b, R * 1.4 * m, R * 0.4 * m, '#1E9A5A', '#8CF0A8'); lily(x, w * a - R * m, h * b + 5 * m, R * 1.2 * m, R * 0.34 * m, '#12804E', '#6ADC90'); lotus(x, w * a, h * b, R * m, ['#F2559F', '#FFB0D4', '#B81E6E']); }
  }

  function silkYard(x, w, h, m) { // dyed silk drying on bamboo, rippling in the wind above the river
    fillAll(x, w, h, [0, '#0A5CA8'], [0.4, '#2EA0DC'], [0.66, '#BDEBF5'], [0.78, '#FFF0C0'], [1, '#3E9A5A']);
    glow(x, w * 0.5, h * 0.7, w * 0.8, [0, 'rgb(255 250 214 / .85)'], [1, 'rgb(255 250 214 / 0)']);
    hills(x, w, h, h * 0.69, 3, '#6FC0C8', 3); hills(x, w, h, h * 0.72, 2, '#3E9E86', 7);
    x.fillStyle = vertical(x, h, [0.74, '#CFF3EE'], [0.8, '#3FA8C4'], [1, '#1A6A94']); x.fillRect(0, h * 0.745, w, h);
    for (const [a, k] of [[0.08, 70], [0.2, 52], [0.93, 64]]) palm(x, w * a, h * 0.75, k * m, (a > 0.5 ? -7 : 8) * m, '#1E6E4E', m);
    const satin = (px, wide, top, long, color, seed, sway) => { // a length of silk: folds are bright and dark stripes
      const [light, face, edge] = color, q = seeded(seed), n = 5;
      const edgeAt = (k, t) => px + k * wide + Math.sin(t * 3.4 + seed) * sway * t + (k - 0.5) * wide * 0.12 * t;
      for (let i = 0; i < n; i++) {
        const a = i / n, b = (i + 1) / n + 0.004, low = u => top + long * (1 + Math.sin(u * 7 + seed) * 0.05);
        x.beginPath(); for (let t = 0; t <= 8; t++) x.lineTo(edgeAt(a, t / 8), top + (low(a) - top) * t / 8); for (let t = 8; t >= 0; t--) x.lineTo(edgeAt(b, t / 8), top + (low(b) - top) * t / 8); x.closePath();
        const L = edgeAt(a, 0.5), R = edgeAt(b, 0.5), k = 0.3 + q() * 0.3; x.fillStyle = ramp(x, L, top, R, top, [0, mix(face, edge, 0.6)], [k, face], [k + 0.14, mix(light, '#FFFFFF', 0.5)], [k + 0.3, face], [1, mix(face, edge, 0.45)]); x.fill();
      }
      x.fillStyle = 'rgb(255 214 90 / .95)'; for (const t of [0.86, 0.9]) { x.beginPath(); for (let i = 0; i <= 10; i++) { const u = i / 10; x.lineTo(edgeAt(u, t), top + long * t * (1 + Math.sin(u * 7 + seed) * 0.05)); } x.strokeStyle = '#FFD75A'; x.lineWidth = 2.2 * m; x.stroke(); }
    };
    const dye = palette(['#E8243E', '#FF8A1E', '#FFC81E', '#18A868', '#1E6EE0', '#7E3ED8', '#F2509E'], '#1A0420');
    const pole = (y, tilt) => { x.lineCap = 'round'; for (const [color, width, d] of [['#5A3A0E', 9, 1], ['#C9A24A', 7, 0], ['#FFF0B0', 2, -2]]) line(x, [[-10, h * y + d * m], [w + 10, h * (y + tilt) + d * m]], color, width * m); for (let i = 1; i < 8; i++) line(x, [[w * i / 8, h * (y + tilt * i / 8) - 4 * m], [w * i / 8, h * (y + tilt * i / 8) + 4 * m]], '#6E4A14', 2 * m); };
    for (const [a, wide, long, i, sway] of [[-0.03, 0.16, 0.235, 5, 14], [0.14, 0.13, 0.09, 1, 8], [0.28, 0.15, 0.045, 3, 5], [0.44, 0.13, 0.038, 0, 4], [0.58, 0.14, 0.046, 2, 5], [0.73, 0.13, 0.092, 4, 8], [0.87, 0.17, 0.235, 6, 14]]) satin(w * a, w * wide, h * 0.014, h * long, dye[i], i + 2, sway * m);
    pole(0.014, 0.004);
    const wave = (y, tall, color, phase) => { // silk blowing along the ground, painted in thin satin stripes
      const [light, face, edge] = color, n = 9;
      for (let i = 0; i < n; i++) { const f = t => h * y + tall * m * i / n + Math.sin(t * 5.5 + phase + i * 0.1) * (17 - i * 0.6) * m + Math.sin(t * 11 + phase * 2 + i * 0.22) * 5 * m; x.beginPath(); for (let t = 0; t <= 30; t++) x.lineTo(w * t / 30, f(t / 30)); x.lineTo(w, f(1) + tall * m / n * 2 + 60 * m); x.lineTo(0, f(0) + tall * m / n * 2 + 60 * m); x.closePath(); const s = Math.sin(i / n * Math.PI * 1.9 + 0.4); x.fillStyle = ramp(x, 0, 0, w, 0, ...[0, 1, 2, 3, 4, 5, 6].map(j => { const v = s * 0.6 + Math.sin(j * 2.1 + phase + i * 0.25) * 0.5; return v > 0 ? mix(face, mix(light, '#FFFFFF', 0.5), Math.min(0.95, v)) : mix(face, edge, Math.min(0.85, -v)); })); x.fill(); }
      x.beginPath(); for (let t = 0; t <= 30; t++) x.lineTo(w * t / 30, h * y + 5 * m + Math.sin(t / 30 * 5.5 + phase) * 17 * m + Math.sin(t / 30 * 11 + phase * 2) * 5 * m); x.strokeStyle = '#FFE08A'; x.lineWidth = 2 * m; x.stroke();
    };
    wave(0.755, 70, dye[4], 0.6); wave(0.825, 80, dye[0], 2.6); wave(0.9, 80, dye[2], 4.4); wave(0.965, 80, dye[5], 0.2);
  }

  function floatingMarket(x, w, h, m) { // dawn on the river, boats heaped with fruit, samples hung from poles
    fillAll(x, w, h, [0, '#2B3F96'], [0.2, '#8A5AB4'], [0.42, '#F2788A'], [0.62, '#FFC06A'], [0.71, '#FFEDA8'], [0.711, '#F79A5E'], [1, '#2E2A6E']);
    const river = h * 0.71, rand = seeded(83);
    glow(x, w * 0.62, river, w * 0.75, [0, 'rgb(255 250 200 / 1)'], [0.3, 'rgb(255 220 130 / .6)'], [1, 'rgb(255 190 110 / 0)']); circle(x, w * 0.62, river - 14 * m, 26 * m, '#FFFBE0');
    for (const [a, b, L] of [[0.1, 0.05, 120], [0.85, 0.035, 150], [0.75, 0.17, 170], [0.15, 0.19, 140], [0.5, 0.215, 120]]) for (const [k, d] of [[1, 0], [0.62, -7], [0.4, 6]]) box(x, w * a - L * k * m / 2, h * b + d * m, L * k * m, 9 * m, 5 * m, `rgb(255 ${170 + d * 3} 170 / .4)`);
    for (let i = 0; i < 7; i++) { const px = w * (0.02 + i * 0.16), tall = (46 + rand() * 40) * m; palm(x, px, river + 2 * m, tall, (rand() - 0.5) * 24 * m, '#7A3A6E', m); }
    for (const [a, wide] of [[0.02, 60], [0.3, 46], [0.8, 64], [0.97, 40]]) { x.fillStyle = '#6A2E62'; x.fillRect(w * a - wide * m / 2, river - 20 * m, wide * m, 20 * m); poly(x, [[w * a - wide * 0.62 * m, river - 18 * m], [w * a - wide * 0.4 * m, river - 34 * m], [w * a + wide * 0.4 * m, river - 34 * m], [w * a + wide * 0.62 * m, river - 18 * m]], '#4E2050'); x.fillStyle = '#FFD98A'; x.fillRect(w * a - 5 * m, river - 14 * m, 9 * m, 8 * m); }
    for (const [ox, oy, side] of [[-0.04, -0.01, 1], [1.05, 0.015, -1]]) for (let i = 0; i < 5; i++) { // coconut leaves lean in from the bank
      const a = 0.12 + i * 0.34, L = (150 - i * 14) * m, tip = [w * ox + side * Math.cos(a) * L, h * oy + Math.sin(a) * L], mid = [w * ox + side * Math.cos(a - 0.28) * L * 0.55, h * oy + Math.sin(a - 0.28) * L * 0.55];
      x.strokeStyle = '#2A2258'; x.lineCap = 'round'; x.lineWidth = 2.6 * m; x.beginPath(); x.moveTo(w * ox, h * oy); x.quadraticCurveTo(...mid, ...tip); x.stroke();
      for (let k = 2; k < 15; k++) { const q = k / 15, px = (1 - q) ** 2 * w * ox + 2 * q * (1 - q) * mid[0] + q * q * tip[0], py = (1 - q) ** 2 * h * oy + 2 * q * (1 - q) * mid[1] + q * q * tip[1], long = 26 * m * Math.sin(q * 2.6 + 0.35); poly(x, [[px - 2 * m, py], [px + side * long * 0.35, py + long], [px + 2.4 * m, py]], '#2A2258'); }
    }
    x.fillStyle = vertical(x, h, [0.71, '#FFD488'], [0.76, '#EE8468'], [0.88, '#7A4A9A'], [1, '#2A2460']); x.fillRect(0, river, w, h - river);
    for (let i = 0; i < 90; i++) { const d = rand() ** 1.2, near = Math.exp(-(((rand() - 0.5) * 2) ** 2)); oval(x, i % 3 ? w * rand() : w * (0.62 + (rand() - 0.5) * 0.3), river + d * (h - river), (7 + d * 34) * m * near, (0.9 + d * 1.8) * m, 0, i % 3 ? (i % 2 ? 'rgb(255 180 150 / .4)' : 'rgb(80 40 130 / .35)') : 'rgb(255 250 200 / .75)'); }
    const fruits = [['#FF4B4B', '#FFB020', '#FFE03B', '#6CCB3F'], ['#FF9A2E', '#FFD83B', '#F0409A', '#FF5A3A'], ['#7ACB3F', '#3EA84A', '#FFE03B', '#FF6A3A']];
    const boat = (px, py, u, hull, pile, coat, side, pole) => {
      x.save(); x.translate(px, py); x.scale(side * u, u);
      oval(x, 0, 0.62, 3.5, 0.22, 0, 'rgb(40 10 60 / .4)');
      if (pole) { line(x, [[-1.6, 0], [-1.6, -4.4]], '#8A5A24', 0.13); for (let i = 0; i < 4; i++) { const b = -4.2 + i * 0.62; line(x, [[-1.6, b], [-1.15, b + 0.12]], '#8A5A24', 0.06); circle(x, -1.1, b + 0.36, 0.24, pile[i % 4]); circle(x, -1.17, b + 0.28, 0.07, 'rgb(255 255 255 / .8)'); poly(x, [[-1.28, b + 0.14], [-1.1, b - 0.12], [-0.92, b + 0.14]], '#3EA84A'); } }
      const q = seeded(Math.round(px + py)); for (let i = 0; i < 26; i++) { const a = -1.5 + q() * 2.5, b = -0.05 - q() * (0.95 - Math.abs(a + 0.25) * 0.5), R = 0.24 + q() * 0.08; circle(x, a, b, R, pile[i % 4]); circle(x, a - R * 0.3, b - R * 0.35, R * 0.25, 'rgb(255 255 255 / .75)'); }
      paddler(x, 1.95, 0.0, 1.15, coat, '#FFE9B0', 1);
      x.beginPath(); x.moveTo(-3.3, -0.62); x.quadraticCurveTo(-2.3, 0.02, 0, 0.02); x.quadraticCurveTo(2.3, 0.02, 3.4, -0.78); x.quadraticCurveTo(2.95, 0.68, 1.9, 0.68); x.lineTo(-1.9, 0.68); x.quadraticCurveTo(-2.9, 0.66, -3.3, -0.62); x.fillStyle = ramp(x, 0, -0.4, 0, 0.7, mix(hull, '#FFFFFF', 0.4), hull, mix(hull, '#1A0420', 0.5)); x.fill();
      x.beginPath(); x.moveTo(-3.22, -0.44); x.quadraticCurveTo(-2.3, 0.2, 0, 0.2); x.quadraticCurveTo(2.3, 0.2, 3.3, -0.56); x.strokeStyle = '#FFE9B0'; x.lineWidth = 0.1; x.stroke();
      oval(x, 2.45, 0.12, 0.3, 0.19, -0.35, '#FFFFFF'); circle(x, 2.5, 0.1, 0.12, '#14060E'); // the painted eye
      x.restore();
    };
    boat(w * 0.27, h * 0.745, 14 * m, '#D8322E', fruits[0], '#8A3AC8', 1, true); boat(w * 0.8, h * 0.76, 18 * m, '#1E8AB8', fruits[1], '#F0409A', -1, true); boat(w * 0.44, h * 0.985, 28 * m, '#D8322E', fruits[2], '#1E9E8C', 1, false);
  }

  function rainyStreet(x, w, h, m) { // Saigon at night: wet asphalt, ponchos, a sky full of cables
    fillAll(x, w, h, [0, '#0A1238'], [0.3, '#1E2A72'], [0.6, '#5A3AA0'], [0.72, '#C85A9A'], [0.721, '#1A1848'], [1, '#080A24']);
    const rand = seeded(89), road = h * 0.72;
    const lights = ['#FFD75A', '#FF5A8A', '#5AE0FF', '#FFA04A', '#9AFF9A'];
    for (let i = 0; i < 15; i++) { // towers, some windows awake
      const wide = (26 + rand() * 30) * m, px = w * (i / 14) - wide / 2, edge = Math.abs(i / 14 - 0.5) * 2, top = h * (0.34 - edge * 0.24 + rand() * 0.1), tone = ['#1A2260', '#232A74', '#141A4E'][i % 3];
      x.fillStyle = ramp(x, 0, top, 0, road, tone, mix(tone, '#8A4AA8', 0.45)); x.fillRect(px, top, wide, road - top);
      for (let r = 0; r < 26; r++) for (let c = 0; c < 4; c++) if (rand() < 0.34 && top + (r * 13 + 8) * m < road - 10 * m) { x.fillStyle = rand() < 0.8 ? 'rgb(255 222 140 / .75)' : 'rgb(140 230 255 / .7)'; x.fillRect(px + wide * (0.14 + c * 0.2), top + (r * 13 + 6) * m, wide * 0.11, 6 * m); }
    }
    for (let i = 0; i < 34; i++) { const R = (7 + rand() * 17) * m, py = i % 3 ? h * (0.6 + rand() * 0.13) : h * rand() * 0.22, px = i % 3 ? w * rand() : w * (rand() < 0.5 ? rand() * 0.24 : 0.76 + rand() * 0.24), c = lights[i % 5]; circle(x, px, py, R, `${c}3A`); x.strokeStyle = `${c}66`; x.lineWidth = 1.2 * m; x.beginPath(); x.arc(px, py, R, 0, 7); x.stroke(); } // out-of-focus lamps
    x.strokeStyle = 'rgb(6 8 30 / .85)'; for (let i = 0; i < 9; i++) { x.lineWidth = (1 + (i % 3) * 0.6) * m; x.beginPath(); x.moveTo(0, h * (0.018 + i * 0.008)); x.quadraticCurveTo(w * (0.4 + i * 0.03), h * (0.05 + i * 0.011), w, h * (0.008 + i * 0.009)); x.stroke(); }
    x.fillStyle = '#080A26'; x.fillRect(w * 0.055, 0, 9 * m, h * 0.24); x.fillRect(w * 0.02, h * 0.03, 40 * m, 6 * m); x.fillRect(w * 0.02, h * 0.06, 40 * m, 6 * m); box(x, w * 0.03, h * 0.1, 26 * m, 34 * m, 4 * m, '#0C0F32');
    for (let i = 0; i < 9; i++) { const c = lights[i % 5], px = w * (i + 0.5) / 9; x.fillStyle = ramp(x, 0, road, 0, h, `${c}B0`, `${c}18`, `${c}00`); x.fillRect(px - (6 + (i * 5) % 9) * m, road, (12 + (i * 7) % 14) * m, h - road); } // reflections
    for (let i = 0; i < 80; i++) { const d = rand(); oval(x, w * rand(), road + d * (h - road), (6 + d * 26) * m, (0.8 + d * 1.2) * m, 0, i % 2 ? 'rgb(10 10 40 / .5)' : 'rgb(200 220 255 / .28)'); }
    const rider = (px, py, u, coat, side) => {
      x.save(); x.translate(px, py);
      const flip = pts => pts.map(([a, b]) => [a * side * u, b * u]);
      x.globalAlpha = 0.35; poly(x, flip([[-1.0, 0.1], [0.75, 0.1], [0.5, 1.7], [-0.7, 1.7]]), coat); x.globalAlpha = 1;
      for (const a of [-0.95, 1.0]) { circle(x, a * side * u, 0, 0.44 * u, '#0A0A20'); circle(x, a * side * u, 0, 0.2 * u, '#8A92B8'); }
      poly(x, flip([[-1.35, -0.55], [-0.2, -0.6], [0.55, -0.3], [0.85, -1.15], [1.05, -1.1], [1.1, -0.1], [0.4, 0.12], [-0.9, 0.1]]), '#E8ECF8');
      poly(x, flip([[-1.45, -0.35], [-0.72, -1.7], [-0.25, -2.1], [0.2, -1.75], [1.15, -1.0], [0.95, -0.55], [0.3, -0.5], [0.15, 0.0]]), ramp(x, -u, -2 * u, u, 0, mix(coat, '#FFFFFF', 0.6), coat, mix(coat, '#10103A', 0.45)));
      circle(x, -0.12 * side * u, -2.25 * u, 0.38 * u, mix(coat, '#FFFFFF', 0.25)); poly(x, flip([[0.05, -2.45], [0.3, -2.25], [0.16, -2.0], [-0.02, -2.05]]), '#F4C49A'); oval(x, -0.25 * side * u, -2.42 * u, 0.12 * u, 0.06 * u, -0.5, 'rgb(255 255 255 / .85)');
      line(x, flip([[-0.65, -1.5], [-0.95, -0.6]]), 'rgb(255 255 255 / .7)', u * 0.09);
      glow(x, 1.12 * side * u, -0.95 * u, 1.7 * u, [0, 'rgb(255 248 200 / .95)'], [0.18, 'rgb(255 236 150 / .55)'], [1, 'rgb(255 230 140 / 0)']); circle(x, 1.12 * side * u, -0.95 * u, 0.16 * u, '#FFFFFF');
      x.restore();
    };
    rider(w * 0.62, h * 0.738, 13 * m, '#9A5AE8', -1); rider(w * 0.18, h * 0.752, 18 * m, '#F2338A', 1); rider(w * 0.42, h * 0.76, 20 * m, '#1EC8B0', 1); rider(w * 0.86, h * 0.757, 21 * m, '#FFB81E', -1);
    x.lineCap = 'round'; for (let i = 0; i < 190; i++) { const a = rand() * w * 1.1, b = rand() * h, L = (10 + rand() * 24) * m; line(x, [[a, b], [a - L * 0.22, b + L]], `rgb(210 228 255 / ${0.12 + rand() * 0.3})`, (0.8 + rand() * 0.8) * m); }
    for (let i = 0; i < 16; i++) { const px = w * rand(), py = h * (0.79 + rand() * 0.2); x.strokeStyle = 'rgb(220 235 255 / .6)'; x.lineWidth = 1.3 * m; x.beginPath(); x.ellipse(px, py, 9 * m, 2.6 * m, 0, 0, 7); x.stroke(); line(x, [[px, py], [px, py - 7 * m]], 'rgb(240 248 255 / .8)', 1.6 * m); }
  }

  // ---------- Worlds ----------

  WORLDS.push(
    { name: 'Sơn Mài Vàng Son', body: lacquer, paint: palette(['#DE1626', '#F77A0C', '#FFC400', '#0E9F56', '#1565DE', '#7C2BD6', '#F2559F'], '#160004'), scene: lacquerPanel, deep: '#3E050B',
      tray: ['#E0A52E', '#1A0305', '#0A0102', '#33080C'], drop: 'shard', mote: 'spark', tone: ['triangle', 311, NAM] },
    { name: 'Gốm Bát Tràng', body: glaze, paint: palette(['#D8262E', '#EE7A1C', '#F6BE16', '#1FA468', '#1C5BE0', '#7A3FD0', '#EE5C9C'], '#0A0A3A'), scene: porcelain, deep: '#0B2468',
      tray: ['#F2F6FF', '#143A9C', '#0C2876', '#23509F'], drop: 'shard', mote: 'petal', tone: ['sine', 494, BAC] },
    { name: 'Rằm Tháng Tám', body: mooncake, paint: palette(['#E03A3A', '#F78A1E', '#FFC928', '#58B63A', '#2F9BEA', '#9058DC', '#F56FA6'], '#3A1004'), scene: fullMoon, deep: '#0C2A4C',
      tray: ['#E8A24A', '#12304E', '#0B2038', '#1F4668'], drop: 'cube', mote: 'ember', tone: ['triangle', 415, BAC] },
    { name: 'Đêm Bánh Chưng', body: parcel, paint: palette(['#EC2A36', '#FA8416', '#FFCB18', '#2CA63A', '#1E8CEA', '#8E48DE', '#F85EA4'], '#0A1206'), scene: newYearFire, deep: '#3A170C',
      tray: ['#A8683A', '#23140E', '#160B07', '#3A241A'], drop: 'shard', mote: 'ember', tone: ['triangle', 247, BAC] },
    { name: 'Mùa Lúa Chín', body: rice, paint: palette(['#F0203C', '#FF8614', '#FFCC14', '#2EB040', '#2484F4', '#8238D0', '#F265AC'], '#2A0A14', 0.36), scene: terraces, deep: '#5A2E0A',
      tray: ['#FFD25A', '#1B2050', '#11143A', '#272D62'], drop: 'ball', mote: 'spark', tone: ['sine', 370, BAC] },
    { name: 'Khảm Xà Cừ', body: nacre, paint: palette(['#EE1F48', '#FF6E12', '#FFDC2E', '#1EBE72', '#2A7DF8', '#8E44EE', '#FF62B8'], '#14020C'), scene: inlaid, deep: '#2A0F1E',
      tray: ['#C9B8E8', '#150910', '#080306', '#2A1620'], drop: 'shard', mote: 'spark', tone: ['sine', 659, OAN] },
    { name: 'Tiếng Trống Đồng', body: bronze, paint: palette(['#D8362A', '#EC8322', '#F2C230', '#2FA070', '#3A7FD0', '#8A56C8', '#E8709A'], '#200A04'), scene: drumSun, deep: '#4A1A08',
      tray: ['#D98A3A', '#2E1008', '#1C0804', '#4A2010'], drop: 'cube', mote: 'ember', tone: ['square', 147, NAM] },
    { name: 'Hoàng Hôn Cố Đô', body: enamel, paint: palette(['#E0243A', '#F97F16', '#FFC514', '#10A66C', '#1A62E6', '#7E36DE', '#F2569E'], '#120226'), scene: citadel, deep: '#33125A',
      tray: ['#FFC93A', '#2A0E4A', '#1C0834', '#421A68'], drop: 'shard', mote: 'spark', tone: ['sine', 392, NAM] },
    { name: 'Rối Nước Ao Làng', body: scales, paint: palette(['#E4202C', '#FA8412', '#FFC81A', '#14A558', '#1B78E8', '#8A3EE0', '#F4529C'], '#12040C'), scene: puppetPond, deep: '#04343C',
      tray: ['#E8A62E', '#0A4650', '#053038', '#125E68'], drop: 'ball', mote: 'bubble', tone: ['triangle', 330, BAC] },
    { name: 'Lụa Phơi Nắng', body: silk, paint: palette(['#E61E40', '#FF861C', '#FFC91C', '#16A864', '#1E74F0', '#8238E0', '#F85AAA'], '#1A0420'), scene: silkYard, deep: '#0C3E78',
      tray: ['#E8C878', '#10437E', '#0A3060', '#1C589A'], drop: 'flake', mote: 'petal', tone: ['sine', 554, OAN] },
    { name: 'Chợ Nổi Ban Mai', body: basket, paint: palette(['#E42436', '#FB8214', '#FFC614', '#1FA84E', '#1A7AEC', '#8A40DC', '#F6509C'], '#16041C'), scene: floatingMarket, deep: '#3E1F66',
      tray: ['#FFD9A0', '#3A2060', '#281446', '#50307E'], drop: 'cube', mote: 'sprinkle', tone: ['triangle', 349, BAC] },
    { name: 'Mưa Sài Gòn', body: raincoat, paint: palette(['#F0283E', '#FF8418', '#FFCE1E', '#1CB866', '#1E8AFA', '#8C46F0', '#FF56A8'], '#080626'), scene: rainyStreet, deep: '#121448',
      tray: ['#7A8AE0', '#10123E', '#080A2A', '#1E2258'], drop: 'ball', mote: 'bubble', tone: ['sine', 277, OAN] },
  );
}
