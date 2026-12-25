// World pack: nature, seasons and animals. Format: worlds/README.md
'use strict';
{
  // ---------- Small tools ----------

  const TAU = Math.PI * 2;
  const white = a => `rgb(255 255 255 / ${a})`;
  // Draw in local units: origin at (px, py), turned, one unit = k pixels
  const put = (x, px, py, turn, k, draw) => { x.save(); x.translate(px, py); x.rotate(turn); x.scale(k, k); draw(); x.restore(); };
  const oval = (x, cx, cy, a, b, turn, fill) => { x.beginPath(); x.ellipse(cx, cy, a, b, turn, 0, TAU); x.fillStyle = fill; x.fill(); };
  const line = (x, color, width, ...pts) => { x.beginPath(); pts.forEach(p => x.lineTo(...p)); x.strokeStyle = color; x.lineWidth = width; x.stroke(); };
  const shape = (x, d, fill) => { x.fillStyle = fill; x.fill(new Path2D(d)); };
  // Light falls on a ball from (fx, fy)
  const ball = (x, fx, fy, cx, cy, r, ...stops) => { const g = x.createRadialGradient(fx, fy, 0, cx, cy, r); stops.forEach(([at, c]) => g.addColorStop(at, c)); return g; };
  const slope = (x, ax, ay, bx, by, ...stops) => { const g = x.createLinearGradient(ax, ay, bx, by); stops.forEach(([at, c]) => g.addColorStop(at, c)); return g; };
  // Calls draw() once per cell in units of one cell, origin at its centre
  const each = (x, cells, s, draw) => cells.forEach(([r, c], i) => put(x, (c + 0.5) * s, (r + 0.5) * s, 0, s, () => draw(r, c, i)));

  // Tables below are read by colour index: seven colours, a gap for rubble (drawn by worlds.js), then GREY.
  // The colour an iridescent surface turns to
  const SHIFT = ['#FF6FC0', '#FF5A4A', '#C8F53A', '#2FF0D0', '#8C6BFF', '#FF62D8', '#9C8CFF', '', '#A9B8C4'];

  // ---------- Bodies ----------

  // Little things that got stuck in tree resin
  const CAUGHT = [
    (x, ink) => { // ant
      x.strokeStyle = ink; x.lineWidth = 0.028; x.lineCap = 'round';
      for (const k of [-1, 1]) for (const [a, b] of [[-0.1, -0.2], [0, -0.01], [0.08, 0.2]]) { x.beginPath(); x.moveTo(0, a * 0.5); x.lineTo(k * 0.13, b * 0.7); x.lineTo(k * 0.2, b * 1.3 + 0.02); x.stroke(); }
      for (const k of [-1, 1]) { x.beginPath(); x.moveTo(0, -0.18); x.quadraticCurveTo(k * 0.05, -0.29, k * 0.13, -0.29); x.stroke(); }
      oval(x, 0, -0.16, 0.065, 0.07, 0, ink); oval(x, 0, -0.03, 0.045, 0.08, 0, ink); oval(x, 0, 0.15, 0.085, 0.12, 0, ink);
    },
    (x, ink) => { // fern
      x.strokeStyle = ink; x.lineWidth = 0.026; x.lineCap = 'round'; x.beginPath(); x.moveTo(0, 0.28); x.quadraticCurveTo(0.03, 0, 0, -0.28); x.stroke();
      for (let i = 0; i < 6; i++) for (const k of [-1, 1]) { const y = 0.18 - i * 0.08, l = 0.17 - i * 0.022; put(x, 0.01, y, k * 1.05, 1, () => oval(x, 0, -l * 0.55, 0.027, l * 0.55, 0, ink)); }
    },
    (x, ink) => { // fly
      for (const k of [-1, 1]) { oval(x, k * 0.14, 0.05, 0.07, 0.19, k * -0.75, white(0.5)); x.strokeStyle = ink; x.lineWidth = 0.02; x.beginPath(); x.moveTo(0, -0.04); x.lineTo(k * 0.23, 0.17); x.moveTo(0, 0); x.lineTo(k * 0.2, -0.12); x.stroke(); }
      oval(x, 0, 0.09, 0.06, 0.15, 0, ink); oval(x, 0, -0.08, 0.065, 0.07, 0, ink); circle(x, -0.045, -0.17, 0.045, ink); circle(x, 0.045, -0.17, 0.045, ink);
    },
  ];
  function amber(x, cells, paint, s) {
    const [light, face, edge] = paint, warm = mix(light, '#FFE27A', 0.55), ink = mix(edge, '#1A0500', 0.72);
    solid(x, cells, [light, mix(face, edge, 0.5), edge], s, { inset: 0.035, R: 0.22, thick: 0.1, shine: 0.75 }, () => {
      each(x, cells, s, (r, c) => {
        // light enters at the top left and gathers at the bottom right
        x.fillStyle = ball(x, 0.17, 0.2, 0.05, 0.06, 0.62, [0, mix(warm, '#FFFFFF', 0.45)], [0.3, warm], [0.62, face], [1, `${face}00`]);
        x.fillRect(-0.5, -0.5, 1, 1);
        x.strokeStyle = white(0.2); x.lineWidth = 0.02;
        for (const d of [0, 0.07, 0.17]) { x.beginPath(); x.moveTo(-0.5, 0.12 + d); x.bezierCurveTo(-0.15, -0.2 + d, 0.1, 0.42 + d, 0.5, 0.05 + d); x.stroke(); }
        put(x, 0.02, 0.05, ((r * 5 + c * 3) % 7) - 3, 1.05, () => CAUGHT[(r + c * 2) % 3](x, ink));
        for (const [a, b, d] of [[-0.29, 0.3, 0.035], [0.32, -0.2, 0.028], [0.26, 0.34, 0.02]]) { circle(x, a, b, d, `${edge}55`); circle(x, a - d * 0.25, b - d * 0.3, d * 0.55, white(0.9)); }
        x.beginPath(); x.moveTo(-0.38, -0.02); x.quadraticCurveTo(-0.4, -0.37, -0.06, -0.38); x.lineTo(0.16, -0.38); x.quadraticCurveTo(-0.18, -0.26, -0.25, -0.02); x.closePath();
        x.fillStyle = slope(x, -0.3, -0.4, -0.1, 0, [0, white(0.85)], [1, white(0.12)]); x.fill();
      });
    });
  }

  // One polished ladybird per cell on a dark tinted plate
  function ladybird(x, cells, paint, s) {
    const [light, face, edge] = paint, ink = '#16091C';
    solid(x, cells, [light, mix(face, ink, 0.72), mix(edge, ink, 0.75)], s, { inset: 0.03, R: 0.36, thick: 0.08, shine: 0.3 }, () => each(x, cells, s, () => {
      x.lineCap = 'round';
      for (const k of [-1, 1]) for (const [a, b] of [[-0.2, -0.24], [0.08, 0.08], [0.3, 0.4]]) line(x, ink, 0.05, [k * 0.3, a], [k * 0.46, b]);
      oval(x, 0, -0.31, 0.23, 0.15, 0, ink);
      for (const k of [-1, 1]) oval(x, k * 0.145, -0.345, 0.055, 0.05, k * 0.5, '#FFFFFF');
      x.save();
      x.beginPath(); x.moveTo(0, -0.27); x.bezierCurveTo(0.27, -0.3, 0.43, -0.13, 0.43, 0.08); x.bezierCurveTo(0.43, 0.31, 0.23, 0.44, 0, 0.44); x.bezierCurveTo(-0.23, 0.44, -0.43, 0.31, -0.43, 0.08); x.bezierCurveTo(-0.43, -0.13, -0.27, -0.3, 0, -0.27); x.closePath();
      x.fillStyle = ball(x, -0.14, -0.1, 0, 0.06, 0.5, [0, mix(face, light, 0.8)], [0.4, face], [0.75, mix(face, edge, 0.22)], [1, mix(face, edge, 0.85)]); x.fill();
      x.clip();
      line(x, ink, 0.034, [0, -0.3], [0, 0.46]);
      line(x, `${light}AA`, 0.014, [0.026, -0.3], [0.026, 0.46]);
      for (const [a, b, d] of [[0.21, -0.07, 0.08], [0.26, 0.17, 0.068], [0.115, 0.29, 0.058]]) for (const k of [-1, 1]) circle(x, k * a, b, d, ink);
      oval(x, 0, -0.24, 0.1, 0.09, 0, ink);
      x.beginPath(); x.ellipse(0, 0.06, 0.37, 0.33, 0, 0.35, 1.25); x.strokeStyle = white(0.5); x.lineWidth = 0.04; x.stroke();
      x.restore();
      oval(x, -0.19, -0.1, 0.13, 0.065, -0.62, white(0.92));
      circle(x, -0.32, 0.06, 0.028, white(0.75));
    }));
  }

  // Butterfly wings: shimmering panes between black veins
  const WINGS = [
    ['M.02-.04C.08-.3.26-.47.42-.45C.5-.44.46-.12.36-.02C.26.05.1.05.02.02Z', [[0.2, -0.36], [0.36, -0.36], [0.4, -0.2], [0.36, -0.06]]],
    ['M.02.03C.14.02.32.02.39.1C.45.2.4.38.28.43C.16.47.05.32.02.14Z', [[0.36, 0.14], [0.36, 0.3], [0.24, 0.39], [0.1, 0.3]]],
  ].map(([d, veins]) => [new Path2D(d), veins]);
  const WING_DOTS = [[0.31, -0.415], [0.39, -0.4], [0.425, -0.32], [0.42, -0.22], [0.39, -0.12], [0.395, 0.18], [0.375, 0.29], [0.31, 0.38], [0.21, 0.4]];
  function flutter(x, [light, face, edge, kind]) { // one butterfly, wings open, one unit wide
    const ink = mix(edge, '#120A24', 0.7), glint = mix(face, SHIFT[kind], 0.8);
    x.lineJoin = x.lineCap = 'round';
    for (const k of [-1, 1]) {
      x.save(); x.scale(k, 1);
      x.save(); x.translate(0.015 * k, 0.045); x.fillStyle = `${mix(edge, '#000000', 0.3)}80`; for (const [wing] of WINGS) x.fill(wing); x.restore();
      WINGS.forEach(([wing, veins], low) => {
        x.fillStyle = low ? ball(x, 0.05, 0.05, 0.12, 0.14, 0.36, [0, '#FFFFFF'], [0.35, light], [0.8, glint], [1, glint]) : ball(x, 0.05, -0.04, 0.12, -0.12, 0.46, [0, '#FFFFFF'], [0.35, mix(light, '#FFFFFF', 0.45)], [0.75, light], [1, glint]);
        x.fill(wing);
        x.strokeStyle = ink; x.lineWidth = 0.018;
        for (const v of veins) { x.beginPath(); x.moveTo(0.03, low ? 0.05 : -0.02); x.quadraticCurveTo(v[0] * 0.6, v[1] * (low ? 0.4 : 0.7), ...v); x.stroke(); }
        x.save(); x.clip(wing); x.lineWidth = 0.085; x.stroke(wing); x.restore();
      });
      for (const [a, b] of WING_DOTS) circle(x, a * 0.99, b * 0.99, 0.014, '#FFFFFF');
      x.restore();
    }
    x.save(); x.scale(-1, 1); x.clip(WINGS[0][0]); poly(x, [[0.3, -0.5], [0.44, -0.5], [0.2, 0.1], [0.06, 0.1]], white(0.34)); x.restore(); // light sweeps over one wing
    oval(x, 0, 0.03, 0.035, 0.24, 0, ink); circle(x, 0, -0.21, 0.042, ink);
    x.strokeStyle = ink; x.lineWidth = 0.018;
    for (const k of [-1, 1]) { x.beginPath(); x.moveTo(0, -0.23); x.quadraticCurveTo(k * 0.03, -0.36, k * 0.1, -0.41); x.stroke(); }
    line(x, white(0.6), 0.014, [-0.012, -0.1], [-0.012, 0.14]);
  }
  function butterfly(x, cells, paint, s) {
    const [light, face, edge] = paint;
    solid(x, cells, [light, mix(face, edge, 0.35), edge], s, { inset: 0.03, R: 0.26, thick: 0.08, shine: 0.6 }, () => each(x, cells, s, () => {
      x.fillStyle = ball(x, 0, 0, 0, 0, 0.68, [0, face], [0.6, face], [1, `${edge}90`]); x.fillRect(-0.5, -0.5, 1, 1);
      flutter(x, paint);
    }));
  }

  // Scallop shells on mother-of-pearl, each keeping its pearl
  function scallop(x, cells, paint, s) {
    const [light, face, edge] = paint, W = Math.max(...cells.map(p => p[1])) + 1, H = Math.max(...cells.map(p => p[0])) + 1;
    const rim = Array.from({ length: 8 }, (_, i) => { const t = Math.PI * (0.88 + i * 1.24 / 7); return [Math.cos(t) * 0.43, 0.02 + Math.sin(t) * 0.41]; }), hinge = [0, 0.4];
    solid(x, cells, [light, face, mix(face, edge, 0.8)], s, { inset: 0.035, R: 0.3, thick: 0.09, shine: 0.8 }, () => {
      x.fillStyle = slope(x, 0, 0, W * s, H * s, ...['#FFD6EA', '#FFF6D8', '#C9FFF0', '#D9D0FF', '#FFE0E8', '#D0F4FF'].map((c, i) => [i / 5, mix(c, face, 0.55)]));
      x.fillRect(-s, -s, s * 8, s * 8);
      each(x, cells, s, () => {
        x.lineJoin = x.lineCap = 'round';
        const fan = new Path2D();
        fan.moveTo(-0.1, 0.42); fan.lineTo(...rim[0]);
        for (let i = 1; i < 8; i++) { const [a, b] = rim[i - 1], [p, q] = rim[i], u = (a + p) / 2, v = (b + q) / 2; fan.quadraticCurveTo(u * 1.28, 0.02 + (v - 0.02) * 1.28, p, q); }
        fan.lineTo(0.1, 0.42); fan.closePath();
        x.save(); x.translate(0.015, 0.045); x.fillStyle = `${mix(edge, '#000000', 0.25)}90`; x.fill(fan); x.restore();
        x.save(); x.clip(fan);
        x.fillStyle = ball(x, 0, 0.42, 0, 0.42, 0.9, [0, light], [0.3, mix(face, light, 0.35)], [0.62, face], [0.95, mix(face, edge, 0.28)]); x.fillRect(-0.5, -0.5, 1, 1);
        for (let i = 0; i < 7; i++) { // round ribs: bright on the left flank, dark in the groove
          const a = rim[i], b = rim[i + 1], at = t => [(a[0] + (b[0] - a[0]) * t) * 1.3, 0.02 + ((a[1] + (b[1] - a[1]) * t) - 0.02) * 1.3];
          poly(x, [hinge, at(0.16), at(0.5)], white(0.42)); poly(x, [hinge, at(0.72), at(1)], `${edge}75`);
        }
        for (const [k, color, width] of [[0.46, white(0.45), 0.03], [0.66, `${edge}55`, 0.03], [0.76, white(0.5), 0.04]]) { x.beginPath(); x.ellipse(0, 0.42, 0.52 * k * 1.15, 0.86 * k, 0, 0, TAU); x.strokeStyle = color; x.lineWidth = width; x.stroke(); }
        x.restore();
        x.strokeStyle = `${mix(edge, '#000000', 0.2)}80`; x.lineWidth = 0.018; x.stroke(fan);
        oval(x, -0.17, -0.2, 0.13, 0.06, -0.75, white(0.72));
        circle(x, 0.01, 0.3, 0.125, `${mix(edge, '#000000', 0.4)}80`);
        circle(x, 0, 0.27, 0.12, ball(x, -0.04, 0.23, 0, 0.27, 0.13, [0, '#FFFFFF'], [0.45, '#FFF3F6'], [0.75, '#E9D6F2'], [1, '#A9A4D6']));
        circle(x, -0.04, 0.225, 0.03, '#FFFFFF');
      });
    });
  }

  // Dew on a waxy lotus leaf
  function dew(x, cells, paint, s) {
    const [light, face, edge] = paint, rand = seeded(cells.length * 37 + 19);
    solid(x, cells, [light, mix(face, edge, 0.12), edge], s, { inset: 0.035, R: 0.38, thick: 0.07, shine: 0.45 }, () => {
      each(x, cells, s, () => { // forked veins fan out from the middle of every cell
        x.fillStyle = ball(x, 0, 0, 0, 0, 0.72, [0, light], [0.5, face], [0.78, mix(face, edge, 0.3)], [1, mix(face, edge, 0.75)]); x.fillRect(-0.5, -0.5, 1, 1);
        x.save(); x.beginPath(); x.rect(-0.5, -0.5, 1, 1); x.clip(); x.lineCap = 'round';
        for (let i = 0; i < 8; i++) put(x, 0, 0, i * TAU / 8 + 0.39, 1, () => {
          poly(x, [[0, 0], [0.8, 0], [0.8, 0.3]], `${edge}30`); // each fold has a shaded side
          line(x, mix(light, '#FFFFFF', 0.25), 0.026, [0, 0], [0.4, 0]); for (const k of [-1, 1]) line(x, light, 0.018, [0.4, 0], [0.8, k * 0.13]);
        });
        x.restore();
      });
      const drop = (cx, cy, R) => {
        oval(x, cx + R * 0.14, cy + R * 0.24, R * 1.06, R, 0, `${mix(edge, '#000000', 0.45)}90`);
        circle(x, cx, cy, R, slope(x, cx - R * 0.6, cy - R * 0.8, cx + R * 0.5, cy + R * 0.9, [0, mix(face, edge, 0.75)], [0.45, face], [0.8, light], [1, '#FFFFFF']));
        x.lineCap = 'round';
        x.beginPath(); x.arc(cx, cy, R * 0.8, 0.35, 1.45); x.strokeStyle = white(0.9); x.lineWidth = R * 0.14; x.stroke();
        x.beginPath(); x.arc(cx, cy, R * 0.97, 0, TAU); x.strokeStyle = white(0.4); x.lineWidth = R * 0.06; x.stroke();
        oval(x, cx - R * 0.33, cy - R * 0.42, R * 0.34, R * 0.2, -0.65, '#FFFFFF');
        circle(x, cx + R * 0.12, cy - R * 0.6, R * 0.08, white(0.9));
      };
      each(x, cells, s, () => {
        drop((rand() - 0.5) * 0.05, (rand() - 0.5) * 0.05, 0.285 + rand() * 0.025);
        const [a, b] = [[0.33, -0.31], [-0.33, 0.31], [0.32, 0.33], [-0.32, -0.32]][Math.floor(rand() * 4)];
        drop(a, b, 0.07 + rand() * 0.02); drop(-a * 0.95, b * 1.08, 0.04);
      });
    });
  }

  // Flower heads packed side by side, seeds in a golden spiral
  function sunflower(x, cells, paint, s) {
    const [light, face, edge, kind] = paint, leafy = kind === GREY ? edge : mix(edge, '#0C5A20', 0.4), dark = mix(edge, '#1A0608', 0.45);
    solid(x, cells, [light, mix(leafy, '#000000', 0.12), mix(leafy, '#000000', 0.3)], s, { inset: 0.03, R: 0.3, thick: 0.09, shine: 0.3 }, () => each(x, cells, s, () => {
      const petal = (a, long, wide, fill) => put(x, 0, 0, a, 1, () => {
        x.beginPath(); x.moveTo(-wide * 0.45, -0.1); x.bezierCurveTo(-wide * 1.35, -long * 0.5, -wide * 0.95, -long * 0.8, 0, -long); x.bezierCurveTo(wide * 0.95, -long * 0.8, wide * 1.35, -long * 0.5, wide * 0.45, -0.1); x.closePath();
        x.fillStyle = fill; x.fill(); x.strokeStyle = dark; x.lineWidth = 0.02; x.stroke();
        line(x, `${edge}70`, 0.016, [0, -0.18], [0, -long * 0.75]);
        line(x, white(0.5), 0.022, [-wide * 0.5, -long * 0.5], [-wide * 0.42, -long * 0.72]);
      });
      const square = a => 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))) ** 0.8; // petals reach into the corners
      const under = slope(x, 0, -0.15, 0, -0.55, [0, edge], [1, mix(face, edge, 0.35)]), over = slope(x, 0, -0.14, 0, -0.48, [0, mix(face, edge, 0.3)], [0.35, face], [1, mix(light, face, 0.15)]);
      for (let i = 0; i < 8; i++) { const a = (i + 0.5) * TAU / 8; petal(a, 0.45 * square(a), 0.12, under); }
      for (let i = 0; i < 8; i++) { const a = i * TAU / 8; petal(a, 0.45 * square(a), 0.125, over); }
      circle(x, 0.01, 0.025, 0.182, `${dark}B0`);
      circle(x, 0, 0, 0.172, ball(x, -0.04, -0.06, 0, 0, 0.18, [0, '#9A6426'], [0.6, '#5E3012'], [1, '#2A1206']));
      for (let i = 1; i < 46; i++) { const a = i * 2.39996, d = Math.sqrt(i / 46) * 0.162; circle(x, Math.cos(a) * d, Math.sin(a) * d, 0.0125, i < 16 ? '#FFF09A' : i % 3 ? '#F0A040' : '#FFD95A'); }
      oval(x, -0.065, -0.09, 0.06, 0.028, -0.6, white(0.7));
    }));
  }

  // Brushed coats by colour: tiger, giraffe, leopard, serval, zebra, fawn, wild dog. Grey stays plain.
  const COATS = [
    (x, face, ink) => { for (const k of [-1, 1]) for (const [y, l, w] of [[-0.36, 0.36, 0.05], [-0.14, 0.42, 0.06], [0.1, 0.34, 0.06], [0.33, 0.4, 0.05]]) { const d = k * 0.05; x.beginPath(); x.moveTo(k * 0.52, y + d - w); x.quadraticCurveTo(k * (0.5 - l * 0.6), y + d - w * 0.4, k * (0.5 - l), y + d + 0.05); x.quadraticCurveTo(k * (0.5 - l * 0.5), y + d + w * 1.4, k * 0.52, y + d + w); x.closePath(); x.fillStyle = ink; x.fill(); } },
    (x, face, ink) => { x.fillStyle = mix(face, '#FFE0C0', 0.62); x.fillRect(-0.5, -0.5, 1, 1); x.lineJoin = 'round'; for (const pts of [[[-0.46, -0.46], [-0.05, -0.46], [-0.02, -0.16], [-0.24, -0.04], [-0.46, -0.12]], [[0.06, -0.46], [0.46, -0.46], [0.46, -0.05], [0.2, 0.03], [0.07, -0.15]], [[-0.46, -0.02], [-0.2, 0.06], [-0.12, 0.3], [-0.24, 0.46], [-0.46, 0.46]], [[-0.1, 0.0], [0.03, -0.07], [0.16, 0.1], [0.06, 0.27], [-0.05, 0.24]], [[0.25, 0.12], [0.46, 0.05], [0.46, 0.46], [-0.12, 0.46], [0, 0.34], [0.14, 0.32]]]) { poly(x, pts, mix(face, ink, 0.2)); x.strokeStyle = mix(face, ink, 0.2); x.lineWidth = 0.04; x.stroke(); } },
    (x, face, ink) => { for (const [a, b, d, t] of [[-0.25, -0.26, 0.135, 0.3], [0.2, -0.29, 0.12, 2], [0.0, 0.02, 0.14, 4], [0.36, 0.06, 0.1, 1], [-0.34, 0.12, 0.1, 3], [-0.18, 0.34, 0.12, 5], [0.22, 0.33, 0.13, 0.8]]) { circle(x, a, b, d * 0.75, mix(face, '#F0A000', 0.4)); x.strokeStyle = ink; x.lineWidth = 0.05; x.lineCap = 'round'; for (const q of [0, 2.1, 4.2]) { x.beginPath(); x.arc(a, b, d * 0.85, t + q, t + q + 1.35); x.stroke(); } } },
    (x, face, ink) => { for (const [a, b, p, q, t] of [[-0.3, -0.3, 0.085, 0.06, 0.4], [0, -0.36, 0.06, 0.08, 0], [0.3, -0.27, 0.09, 0.06, -0.5], [-0.12, -0.12, 0.08, 0.06, 0.2], [0.16, -0.06, 0.07, 0.085, 0.3], [-0.36, 0.04, 0.06, 0.08, 0.1], [0.39, 0.08, 0.06, 0.075, 0], [-0.13, 0.17, 0.09, 0.065, -0.4], [0.15, 0.22, 0.075, 0.06, 0.4], [-0.32, 0.32, 0.08, 0.06, 0.3], [0, 0.39, 0.065, 0.055, 0], [0.34, 0.34, 0.08, 0.06, -0.4]]) oval(x, a, b, p, q, t, ink); },
    x => { for (const [y, w] of [[-0.3, 0.036], [-0.08, 0.042], [0.14, 0.042], [0.37, 0.036]]) for (const k of [-1, 1]) { x.beginPath(); x.moveTo(0, y - 0.17); x.quadraticCurveTo(k * 0.2, y - 0.13 - w, k * 0.47, y + 0.08); x.quadraticCurveTo(k * 0.24, y - 0.05 + w, 0, y - 0.05); x.closePath(); x.fillStyle = '#FFFFFF'; x.fill(); } },
    x => { for (const [a, b, d] of [[-0.29, -0.28, 0.075], [0.04, -0.33, 0.06], [0.32, -0.22, 0.075], [-0.1, -0.08, 0.07], [0.19, 0.03, 0.075], [-0.34, 0.08, 0.06], [0.38, 0.22, 0.055], [-0.16, 0.25, 0.075], [0.1, 0.33, 0.06], [-0.37, 0.38, 0.055], [0.32, 0.4, 0.05]]) circle(x, a, b, d, '#FFFFFF'); },
    (x, face, ink) => { shape(x, 'M-.3-.36C-.16-.42-.06-.32-.1-.2C-.14-.08-.32-.1-.36-.2C-.38-.28-.36-.34-.3-.36ZM.12.1C.24.0.4.08.38.22C.36.36.2.38.12.3C.04.24.04.16.12.1Z', ink); shape(x, 'M.2-.38C.32-.42.42-.32.36-.2C.3-.08.16-.14.14-.24C.13-.32.14-.36.2-.38ZM-.3.12C-.18.04-.06.14-.1.26C-.14.38-.3.38-.34.28C-.37.2-.36.16-.3.12Z', '#FFFFFF'); for (const [a, b, d] of [[0.02, -0.05, 0.045], [-0.02, 0.4, 0.04], [0.42, -0.02, 0.035], [-0.42, 0.0, 0.04]]) circle(x, a, b, d, ink); },
  ];
  function fur(x, cells, paint, s) {
    const [light, face, edge, kind] = paint, rand = seeded(cells.length * 53 + 29), ink = mix(edge, '#140408', 0.72);
    x.lineCap = 'round';
    for (const [r, c] of cells) for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { // tufts along the open sides
      if (neighbour(cells, r + dr, c + dc)) continue;
      for (let i = 0; i < 15; i++) {
        const t = -0.4 + 0.8 * i / 14, a = c + 0.5 + dc * 0.4 + (dr ? t : 0), b = r + 0.5 + dr * 0.4 + (dc ? t : 0), l = 0.13 + rand() * 0.05, lean = (rand() - 0.3) * 0.09, w = 0.036;
        const p = (u, v) => [(a + dc * v + (dr ? u : 0)) * s, (b + dr * v + (dc ? u : 0)) * s]; // u runs along the side, v outwards
        poly(x, [p(-w, 0), p(w, 0), p(lean, l)], dr > 0 ? mix(face, edge, 0.75) : i % 3 ? face : mix(face, light, 0.6));
      }
    }
    solid(x, cells, [light, face, mix(face, edge, 0.75)], s, { inset: 0.05, R: 0.32, thick: 0.05, shine: 0.3 }, () => {
      each(x, cells, s, () => {
        x.save(); x.beginPath(); x.rect(-0.5, -0.5, 1, 1); x.clip();
        COATS[kind]?.(x, face, ink);
        x.restore();
      });
      each(x, cells, s, () => {
        for (let i = 0; i < 90; i++) { // brushed hairs over the pattern
          const a = rand() - 0.5, b = rand() - 0.5, l = 0.07 + rand() * 0.07;
          line(x, i % 3 ? white(0.17) : `${edge}38`, 0.013, [a, b], [a + a * 0.1 + 0.015, b + l]);
        }
        x.fillStyle = ball(x, -0.14, -0.2, 0, -0.04, 0.62, [0, white(0.5)], [0.35, white(0.12)], [0.55, `${edge}00`], [0.8, `${mix(edge, '#000000', 0.2)}90`], [1, `${mix(edge, '#000000', 0.2)}E0`]); x.fillRect(-0.5, -0.5, 1, 1);
      });
    });
  }

  // Peacock feathers: one eye per cell in a sea of shimmering barbs
  const EYES = ['#FFC93B', '#2BE0CC', '#2BA8F5', '#FFE14A', '#3BF5C0', '#FFB83B', '#7BEFFF', '', '#D9E2E8'];
  const TEAR = [['M0-.45C.2-.4.35-.16.33.08C.31.28.16.38 0 .38C-.16.38-.31.28-.33.08C-.35-.16-.2-.4 0-.45Z'], ['M0-.34C.15-.28.27-.1.25.09C.23.24.12.31 0 .31C-.12.31-.23.24-.25.09C-.27-.1-.15-.28 0-.34Z'],
    ['M0-.2C.11-.16.19-.03.17.1C.16.2.08.25 0 .25C-.08.25-.16.2-.17.1C-.19-.03-.11-.16 0-.2Z'], ['M0-.05C.05-.14.16-.12.155.02C.15.14.07.2 0 .22C-.07.2-.15.14-.155.02C-.16-.12-.05-.14 0-.05Z']].map(([d]) => new Path2D(d)); // the last one is the dark heart
  function plume(x, cells, paint, s) {
    const [light, face, edge, kind] = paint, eye = EYES[kind];
    solid(x, cells, [light, mix(face, edge, 0.6), edge], s, { inset: 0.03, R: 0.3, thick: 0.08, shine: 0.55 }, () => each(x, cells, s, () => {
      x.lineCap = 'round';
      x.save(); x.beginPath(); x.rect(-0.5, -0.5, 1, 1); x.clip();
      for (let i = 0; i < 56; i++) { // barbs sweep up and out from the shaft
        const a = Math.PI / 2 + (i + 0.5) / 56 * TAU, dx = Math.cos(a), dy = Math.sin(a), long = i % 2 ? 0.72 : 0.6;
        x.beginPath(); x.moveTo(0, 0.2 + dy * 0.1); x.quadraticCurveTo(dx * 0.42, 0.2 + dy * 0.3, dx * long, dy * long - 0.04);
        x.strokeStyle = [face, light, face, mix(face, edge, 0.35)][i % 4]; x.lineWidth = 0.03; x.stroke();
      }
      line(x, light, 0.03, [0, 0.3], [0, 0.5]);
      x.restore();
      const fills = [
        slope(x, -0.3, -0.4, 0.3, 0.4, [0, mix(light, '#FFE27A', 0.7)], [0.4, mix(face, '#FFC23A', 0.55)], [1, mix(face, edge, 0.35)]),
        slope(x, -0.2, -0.3, 0.2, 0.3, [0, light], [0.4, face], [1, mix(face, edge, 0.5)]),
        slope(x, -0.15, -0.2, 0.15, 0.25, [0, mix(eye, '#FFFFFF', 0.65)], [0.45, eye], [1, mix(eye, face, 0.65)]),
        slope(x, 0, -0.08, 0, 0.2, [0, '#4A2FD0'], [0.5, '#1E1270'], [1, '#0A0630']),
      ];
      TEAR.forEach((path, i) => { x.fillStyle = fills[i]; x.fill(path); });
      x.save(); x.clip(TEAR[0]); // barbs run through the eye as well
      for (let i = 0; i < 48; i++) { const a = Math.PI / 2 + i / 48 * TAU; line(x, i % 2 ? white(0.3) : `${edge}48`, 0.01, [Math.cos(a) * 0.1, 0.1 + Math.sin(a) * 0.1], [Math.cos(a) * 0.5, 0.05 + Math.sin(a) * 0.55]); }
      x.beginPath(); x.moveTo(-0.4, -0.02); x.lineTo(0.12, -0.5); x.lineTo(0.3, -0.5); x.lineTo(-0.4, 0.16); x.closePath(); x.fillStyle = white(0.42); x.fill(); // silk sheen
      x.restore();
    }));
  }

  // Koi: overlapping metal scales, the brightest one in the middle of every cell
  function koi(x, cells, paint, s) {
    const [light, face, edge] = paint, W = Math.max(...cells.map(p => p[1])) + 1, H = Math.max(...cells.map(p => p[0])) + 1, deep = mix(edge, '#000000', 0.25);
    solid(x, cells, [light, face, edge], s, { inset: 0.035, R: 0.34, thick: 0.08, shine: 0.6 }, () => {
      put(x, 0, 0, 0, s, () => {
        for (let row = H * 4 + 1; row >= -1; row--) for (let col = -1; col <= W * 2; col++) { // upper rows lie over lower ones
          const cx = (col + (row & 1 ? 0.5 : 0)) / 2 + 0.25, cy = row / 4 - 0.1, R = 0.27, main = ((row % 4) + 4) % 4 === 2 && !(col & 1);
          circle(x, cx, cy + 0.022, R, deep);
          const hot = main ? '#FFFFFF' : light;
          circle(x, cx, cy, R, slope(x, cx - 0.06, cy - 0.02, cx + 0.04, cy + R, [0, mix(face, edge, 0.85)], [0.4, face], [0.85, mix(face, hot, main ? 0.75 : 0.5)], [1, hot]));
          x.beginPath(); x.arc(cx, cy, R - 0.012, 0.3, Math.PI - 0.3); x.strokeStyle = main ? '#FFFFFF' : white(0.75); x.lineWidth = 0.02; x.stroke();
          for (const k of [-0.09, 0, 0.09]) line(x, `${edge}50`, 0.01, [cx + k * 0.7, cy + 0.03], [cx + k, cy + 0.21]); // growth rays
        }
      });
      each(x, cells, s, () => {
        x.fillStyle = ball(x, -0.1, -0.16, 0, 0, 0.7, [0, white(0.35)], [0.35, white(0)], [0.6, `${deep}00`], [0.82, `${deep}80`], [1, `${deep}F0`]); x.fillRect(-0.5, -0.5, 1, 1);
        oval(x, -0.14, -0.3, 0.17, 0.045, -0.2, white(0.75));
      });
    });
  }

  // Cactus: deep ribs, starry spines, a flower on some of the tops
  const BLOOM = [['#FFD3EA', '#FFFFFF'], ['#FFE95A', '#FFFBD0'], ['#FF4F7B', '#FFC9D6'], ['#FF5FB4', '#FFD6EE'], ['#FFD23B', '#FFF6C0'], ['#FFE04A', '#FFF8CC'], ['#FFF3E0', '#FFFFFF'], [], ['#A9B8C4', '#E0E8EC']];
  function cactus(x, cells, paint, s) {
    const [light, face, edge, kind] = paint, bloom = BLOOM[kind], dark = mix(edge, '#000000', 0.2);
    const rib = (a, b, fill) => { // a strip between two meridians of the barrel, a and b from -1 to 1
      const at = (k, i) => [k * (0.33 + 0.17 * Math.cos(i * 0.314)), i / 10], ys = [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5];
      poly(x, [...ys.map(i => at(a, i)), ...ys.map(i => at(b, -i))], fill);
    };
    solid(x, cells, [light, mix(face, edge, 0.75), dark], s, { inset: 0.04, R: 0.4, thick: 0.08, shine: 0.45 }, () => each(x, cells, s, () => {
      for (let i = 0; i < 5; i++) { // every rib: dark groove, face, bright ridge
        const a = -1 + i * 0.4, lit = 1 - i * 0.16;
        rib(a, a + 0.4, dark); rib(a + 0.035, a + 0.375, mix(face, edge, 0.25 + i * 0.07)); rib(a + 0.05, a + 0.3, mix(face, light, 0.15 * lit)); rib(a + 0.09, a + 0.2, mix(face, light, 0.95 * lit)); rib(a + 0.115, a + 0.15, mix(light, '#FFFFFF', 0.65 * lit));
      }
      x.fillStyle = slope(x, 0, -0.5, 0, 0.5, [0, `${dark}D8`], [0.17, `${dark}00`], [0.72, `${dark}00`], [1, `${dark}E8`]); x.fillRect(-0.5, -0.5, 1, 1); // pinched between barrels
      x.lineCap = 'round';
      for (const [k, b] of [[-0.8, 0.02], [-0.42, -0.24], [-0.42, 0.2], [0, 0], [0, 0.35], [0.4, -0.22], [0.4, 0.2], [0.8, 0]]) { // spines
        const a = k * (0.33 + 0.17 * Math.cos(b * 3.14));
        for (const [dy, color] of [[0.012, `${dark}A0`], [0, '#FFFFFF']]) for (let i = 0; i < 6; i++) { const q = i * TAU / 6 + 0.5; line(x, color, 0.019, [a, b + dy], [a + Math.cos(q) * 0.088, b + dy + Math.sin(q) * 0.088]); }
        circle(x, a, b, 0.027, '#FFE9A8');
      }
      oval(x, -0.24, -0.17, 0.04, 0.12, 0.22, white(0.8));
    }));
    each(x, cells, s, (r, c) => {
      if (neighbour(cells, r - 1, c) || (r + c) % 2) return;
      const cy = -0.31;
      circle(x, 0.01, cy + 0.035, 0.21, `${dark}90`);
      for (const [turn, R, w, fill] of [[0, 0.25, 0.075, mix(bloom[0], '#C01050', 0.12)], [0.5, 0.225, 0.07, bloom[0]], [0, 0.16, 0.055, bloom[1]]]) for (let i = 0; i < 8; i++) put(x, 0, cy, (i + turn) * TAU / 8, 1, () => oval(x, 0, -R * 0.55, w, R * 0.48, 0, fill));
      circle(x, 0, cy, 0.06, '#FFB01F'); circle(x, -0.012, cy - 0.015, 0.032, '#FFF0A0');
    });
  }

  // Wet frog skin. Every piece is one frog: the eyes sit on its first cell.
  const BLOTCH = 'M-.3-.08C-.34-.26-.1-.36.02-.25C.1-.18.26-.28.32-.12C.37.03.18.05.17.14C.16.27-.02.3-.1.2C-.16.12-.27.07-.3-.08Z';
  function frog(x, cells, paint, s) {
    const [light, face, edge, kind] = paint, ink = mix(edge, '#0A0618', 0.82), top = Math.min(...cells.map(p => p[0])), first = cells.filter(p => p[0] === top).sort((a, b) => a[1] - b[1])[0];
    solid(x, cells, [light, face, edge], s, { inset: 0.035, R: 0.4, thick: 0.09, shine: 0.7 }, () => each(x, cells, s, (r, c) => {
      x.fillStyle = ball(x, -0.12, -0.18, 0, 0, 0.7, [0, light], [0.38, face], [0.7, face], [1, mix(face, edge, 0.75)]); x.fillRect(-0.5, -0.5, 1, 1);
      if (r === first[0] && c === first[1]) return;
      x.save(); x.scale((r + c) % 2 ? -1 : 1, 1);
      put(x, 0, 0.02, 0, 1, () => shape(x, BLOTCH, light)); shape(x, BLOTCH, ink);
      for (const [a, b, d] of [[0.34, 0.26, 0.06], [-0.33, 0.27, 0.075], [0.1, 0.38, 0.04], [0.33, -0.34, 0.045], [-0.38, -0.34, 0.035]]) circle(x, a, b, d, ink);
      x.restore();
      oval(x, -0.13, -0.19, 0.15, 0.06, -0.4, white(0.85)); circle(x, 0.05, -0.26, 0.03, white(0.85));
      x.lineCap = 'round'; x.beginPath(); x.arc(0, -0.02, 0.4, 0.55, 1.2); x.strokeStyle = white(0.4); x.lineWidth = 0.035; x.stroke();
    }));
    put(x, (first[1] + 0.5) * s, (first[0] + 0.5) * s, 0, s, () => {
      const iris = kind === GREY ? '#D9D5E0' : [0, 1, 6].includes(kind) ? '#FFE23B' : '#FF4A2E';
      x.lineCap = 'round';
      x.beginPath(); x.arc(0, 0.02, 0.27, 0.45, Math.PI - 0.45); x.strokeStyle = ink; x.lineWidth = 0.045; x.stroke();
      oval(x, 0, 0.34, 0.16, 0.035, 0, white(0.28));
      for (const k of [-1, 1]) {
        circle(x, k * 0.22, -0.2, 0.215, mix(face, edge, 0.6)); circle(x, k * 0.22, -0.22, 0.205, ball(x, k * 0.22 - 0.06, -0.34, k * 0.22, -0.22, 0.22, [0, light], [1, face]));
        circle(x, k * 0.22, -0.2, 0.15, ink); circle(x, k * 0.22, -0.2, 0.128, iris);
        oval(x, k * 0.22, -0.2, 0.045, 0.108, 0, '#0A0612'); circle(x, k * 0.22 - 0.05, -0.25, 0.042, '#FFFFFF');
        oval(x, k * 0.3, 0.06, 0.05, 0.03, 0, white(0.35));
      }
    });
  }

  // Lacquered bamboo: one segment per cell, cut open wherever nothing stands on top
  function bamboo(x, cells, paint, s) {
    const [light, face, edge, kind] = paint, dark = mix(edge, '#000000', 0.35), rand = seeded(cells.length * 43 + 3), leaf = kind === GREY ? '#C9D2D8' : kind === 3 ? '#D8F56A' : '#4FD15A';
    solid(x, cells, [light, dark, dark], s, { inset: 0.03, R: 0.2, thick: 0.08, shine: 0.2 }, () => each(x, cells, s, (r, c) => {
      const open = !neighbour(cells, r - 1, c), top = open ? -0.37 : -0.5;
      const tube = (a, y, tall) => { x.beginPath(); x.roundRect(-a, y, a * 2, tall, 0.05); x.fillStyle = slope(x, -a, 0, a, 0, [0, dark], [0.1, mix(face, edge, 0.4)], [0.26, face], [0.36, light], [0.42, '#FFFFFF'], [0.48, light], [0.6, face], [0.82, mix(face, edge, 0.35)], [0.94, edge], [1, mix(edge, face, 0.45)]); x.fill(); };
      tube(0.43, top, 0.5 - top);
      for (let i = 0; i < 9; i++) { const a = -0.36 + rand() * 0.72, b = top + 0.12 + rand() * 0.3; line(x, i % 2 ? white(0.22) : `${edge}48`, 0.012, [a, b], [a, b + 0.2 + rand() * 0.2]); } // fibres
      for (const y of open ? [0.36] : [-0.5, 0.36]) { // the swollen joint
        x.fillStyle = `${dark}B0`; x.fillRect(-0.43, y - 0.045, 0.86, 0.05);
        tube(0.47, y, 0.1);
        x.fillStyle = `${dark}90`; x.fillRect(-0.45, y + 0.095, 0.9, 0.035);
      }
      if (open) {
        oval(x, 0, -0.36, 0.43, 0.115, 0, mix(face, edge, 0.35)); oval(x, 0, -0.368, 0.42, 0.105, 0, mix(light, '#FFF3CF', 0.75)); oval(x, 0, -0.362, 0.27, 0.06, 0, dark);
        x.beginPath(); x.ellipse(0, -0.35, 0.25, 0.042, 0, 0.2, Math.PI - 0.2); x.strokeStyle = face; x.lineWidth = 0.02; x.stroke();
      }
      if ((r + c) % 2 === 0) for (const [turn, long] of [[0.95, 0.34], [1.75, 0.27]]) put(x, 0.02, 0.3, turn, 1, () => { // a sprig on every other joint
        x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(-0.085, -long * 0.45, 0, -long); x.quadraticCurveTo(0.085, -long * 0.45, 0, 0); x.fillStyle = slope(x, -0.06, 0, 0.06, 0, [0, mix(leaf, '#FFFFFF', 0.45)], [0.5, leaf], [1, mix(leaf, '#0A4A2A', 0.5)]); x.fill();
      });
    }));
  }

  // ---------- Scenery parts ----------

  const wash = (x, w, h, ...stops) => { x.fillStyle = vertical(x, h, ...stops); x.fillRect(0, 0, w, h); };
  const curve = (x, color, width, d) => { x.strokeStyle = color; x.lineWidth = width; x.stroke(new Path2D(d)); };
  const mist = (x, w, y, tall, color, a) => { x.fillStyle = slope(x, 0, y - tall, 0, y + tall, [0, `rgb(${color} / 0)`], [0.5, `rgb(${color} / ${a})`], [1, `rgb(${color} / 0)`]); x.fillRect(0, y - tall, w, tall * 2); };
  const shade = (x, w, h, color, a) => { x.fillStyle = slope(x, 0, 0, 0, h * 0.28, [0, `rgb(${color} / ${a})`], [0.6, `rgb(${color} / ${a * 0.7})`], [1, `rgb(${color} / 0)`]); x.fillRect(0, 0, w, h * 0.28); }; // calm behind the score
  // A leaf that points up from its stalk, one half in the light, one in the shade
  const leaf = (x, px, py, long, wide, turn, a, b, rib) => put(x, px, py, turn, long, () => {
    const k = wide / long;
    for (const [side, fill] of [[-1, a], [1, b]]) { x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(side * k * 0.75, -0.2, side * k * 0.6, -0.75, 0, -1); x.closePath(); x.fillStyle = fill; x.fill(); }
    if (!rib) return;
    x.lineCap = 'round'; line(x, rib, 0.018, [0, 0], [0, -0.94]);
    for (let i = 1; i < 7; i++) for (const side of [-1, 1]) { const y = -i * 0.13; line(x, rib, 0.009, [0, y], [side * k * 0.42 * Math.sin(Math.PI * (0.12 + i * 0.125)), y - 0.1]); }
  });
  const blade = (x, px, py, tall, wide, bend, fill) => { x.beginPath(); x.moveTo(px - wide / 2, py); x.quadraticCurveTo(px - wide / 2 + bend * 0.2, py - tall * 0.62, px + bend, py - tall); x.quadraticCurveTo(px + wide / 2 + bend * 0.3, py - tall * 0.55, px + wide / 2, py); x.closePath(); x.fillStyle = fill; x.fill(); };
  // Palm or fern frond: a bent rib with leaflets
  const frond = (x, px, py, long, turn, bend, a, b, n = 15) => put(x, px, py, turn, long, () => {
    for (let i = 1; i <= n; i++) {
      const t = i / n, cx = bend * t * t, cy = -t + Math.abs(bend) * 0.2 * t * t, l = 0.34 * Math.sin(Math.PI * (0.16 + t * 0.78)) + 0.05, tilt = 2 * bend * t;
      for (const side of [-1, 1]) leaf(x, cx, cy, l, 0.075, tilt * 0.5 + side * (1.25 - t * 0.6), a, b);
    }
    x.lineCap = 'round'; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(0, -0.55, bend, -1 + Math.abs(bend) * 0.2); x.strokeStyle = a; x.lineWidth = 0.022; x.stroke();
  });
  const cloud = (x, cx, cy, k, top, low) => {
    x.save(); x.beginPath(); x.rect(cx - k * 2, cy - k * 2, k * 4, k * 2.12); x.clip();
    for (const [a, b, r] of [[-0.95, 0, 0.34], [0.95, 0.02, 0.32], [-0.5, -0.2, 0.5], [0.45, -0.18, 0.46], [0, -0.42, 0.56]]) circle(x, cx + a * k, cy + b * k + k * 0.05, r * k, low);
    for (const [a, b, r] of [[-0.98, -0.05, 0.3], [0.9, -0.05, 0.27], [-0.54, -0.27, 0.45], [0.4, -0.26, 0.41], [-0.04, -0.5, 0.51]]) circle(x, cx + a * k, cy + b * k + k * 0.05, r * k, top);
    x.restore();
  };
  const dropOn = (x, cx, cy, R, dark) => { // a bead of water
    circle(x, cx + R * 0.1, cy + R * 0.2, R, `rgb(${dark} / .4)`);
    circle(x, cx, cy, R, slope(x, cx - R * 0.5, cy - R, cx + R * 0.5, cy + R, [0, `rgb(${dark} / .55)`], [0.55, white(0.25)], [1, white(0.95)]));
    oval(x, cx - R * 0.35, cy - R * 0.4, R * 0.3, R * 0.2, -0.6, '#FFFFFF');
  };

  // ---------- Scenes ----------

  const SCENERY = {
    grove(x, w, h, m) {
      wash(x, w, h, [0, '#0B4031'], [0.24, '#2C8A4E'], [0.52, '#A5DC72'], [0.7, '#F1FBB4'], [0.76, '#7CC45C'], [1, '#0F4A2A']);
      glow(x, w * 0.6, h * 0.62, w * 0.95, [0, 'rgb(255 255 214 / .85)'], [1, 'rgb(255 255 214 / 0)']);
      const rand = seeded(127);
      const culm = (px, wide, a, b, c, lean) => put(x, px, h * 0.78, lean, 1, () => {
        x.fillStyle = slope(x, -wide / 2, 0, wide / 2, 0, [0, c], [0.28, a], [0.6, b], [1, c]); x.fillRect(-wide / 2, -h * 0.85, wide, h * 1.1);
        for (let y = -h * 0.82 + rand() * wide * 4; y < h * 0.25; y += wide * (4 + rand())) { x.fillStyle = c; x.fillRect(-wide * 0.54, y, wide * 1.08, wide * 0.1); x.fillStyle = a; x.fillRect(-wide * 0.54, y + wide * 0.1, wide * 1.08, wide * 0.08); }
      });
      for (let i = 0; i < 22; i++) culm(w * (i + rand()) / 22, (4 + rand() * 4) * m, '#CDEB8E', '#A9D877', '#84BF62', (rand() - 0.5) * 0.06);
      mist(x, w, h * 0.7, h * 0.12, '244 255 200', 0.6);
      for (let i = 0; i < 9; i++) culm(w * (i + 0.2 + rand() * 0.6) / 9, (10 + rand() * 5) * m, '#A9DC5E', '#57AE48', '#2E7C3C', (rand() - 0.5) * 0.07);
      for (const [a, b, o] of [[0.12, 0.1, 0.24], [0.42, 0.16, 0.2], [0.78, 0.1, 0.22]]) poly(x, [[w * (a + 0.3), 0], [w * (a + 0.3 + b), 0], [w * (a + b * 1.7 - 0.2), h * 0.78], [w * (a - 0.2), h * 0.78]], `rgb(255 255 205 / ${o})`);
      hills(x, w, h, h * 0.765, 2, '#5CAE46', 3); hills(x, w, h, h * 0.79, 3, '#3B8A3C', 6);
      shape(x, `M${w * 0.6} ${h * 0.752}C${w * 0.75} ${h * 0.8} ${w * 0.3} ${h * 0.86} ${w * 0.42} ${h}L${w * 0.86} ${h}C${w * 0.6} ${h * 0.87} ${w * 0.88} ${h * 0.8} ${w * 0.64} ${h * 0.752}Z`, '#E8D59A');
      for (const [px, wide] of [[0.015, 34], [0.115, 24], [0.905, 27], [0.995, 36]]) culm(w * px, wide * m, '#8BD255', '#2F9440', '#0E4B28', (0.5 - px) * -0.05);
      put(x, w * 0.29, h * 0.772, 0, 74 * m, () => { // panda at breakfast
        const black = '#1D1B28', fur = slope(x, -0.2, -0.9, 0.2, 0, [0, '#FFFFFF'], [0.6, '#F4F2E6'], [1, '#BFCDB6']);
        oval(x, 0, -0.02, 0.5, 0.07, 0, 'rgb(8 48 22 / .45)');
        oval(x, 0, -0.32, 0.36, 0.34, 0, fur);
        for (const k of [-1, 1]) { oval(x, k * 0.31, -0.1, 0.17, 0.12, k * 0.3, black); oval(x, k * 0.37, -0.1, 0.075, 0.08, 0, '#5A5468'); circle(x, k * 0.24, -0.95, 0.105, black); }
        oval(x, 0, -0.74, 0.33, 0.27, 0, fur);
        for (const k of [-1, 1]) { oval(x, k * 0.135, -0.73, 0.075, 0.1, k * 0.55, black); circle(x, k * 0.12, -0.745, 0.034, '#FFFFFF'); circle(x, k * 0.115, -0.742, 0.02, '#000000'); oval(x, k * 0.27, -0.43, 0.11, 0.2, k * -0.75, black); }
        oval(x, 0, -0.63, 0.05, 0.034, 0, black); x.lineCap = 'round'; curve(x, black, 0.018, 'M-.06-.565Q-.02-.54 0-.575Q.02-.54 .06-.565');
        line(x, '#2E8A3A', 0.075, [-0.02, -0.18], [0.24, -0.62]); line(x, '#A6E066', 0.03, [-0.035, -0.19], [0.22, -0.62]);
        leaf(x, 0.24, -0.6, 0.24, 0.1, 0.2, '#8BE05A', '#3FA548'); leaf(x, 0.23, -0.58, 0.22, 0.1, 1.2, '#8BE05A', '#3FA548');
        circle(x, 0.13, -0.42, 0.08, black);
      });
      shade(x, w, h, '6 44 34', 0.72);
      for (let i = 0; i < 26; i++) { const right = i % 2, px = right ? w * (0.8 + rand() * 0.24) : w * (rand() * 0.24 - 0.04), py = h * (rand() * 0.17 - 0.01); leaf(x, px, py, (34 + rand() * 30) * m, (9 + rand() * 4) * m, Math.PI + (right ? 0.7 : -0.7) + (rand() - 0.5) * 1.1, ['#7BD257', '#4DB04A', '#2C8A41'][i % 3], ['#4DAE48', '#2A8840', '#175E30'][i % 3]); }
      for (let i = 0; i < 30; i++) blade(x, w * rand(), h * (1.01 - (i % 3) * 0.004), (22 + rand() * 38) * m, 7 * m, (rand() - 0.5) * 30 * m, ['#1E6B34', '#2F8A3E', '#124E28'][i % 3]);
    },

    resin(x, w, h, m) {
      wash(x, w, h, [0, '#2B0D06'], [0.28, '#7A2C08'], [0.6, '#F08A1A'], [0.72, '#FFD35A'], [0.78, '#9A3E0A'], [1, '#2A0C04']);
      glow(x, w * 0.5, h * 0.68, w * 0.85, [0, 'rgb(255 240 160 / .95)'], [0.4, 'rgb(255 190 70 / .5)'], [1, 'rgb(255 150 40 / 0)']);
      const rand = seeded(131);
      for (const [a, b, o] of [[0.33, 0.05, 0.12], [0.5, 0.08, 0.14], [0.64, 0.05, 0.12]]) poly(x, [[w * a, 0], [w * (a + b), 0], [w * (a + (a - 0.45) * 1.5 + b * 2.4), h * 0.78], [w * (a + (a - 0.5) * 1.5), h * 0.78]], `rgb(255 214 120 / ${o})`);
      for (let i = 0; i < 13; i++) { const px = w * (i + 0.5) / 13 + (rand() - 0.5) * 14 * m, k = (5 + rand() * 7) * m; poly(x, [[px - k * 0.6, 0], [px + k * 0.6, 0], [px + k, h * 0.77], [px - k, h * 0.77]], i % 2 ? '#A24A10' : '#B85C14'); }
      for (const [px, wide] of [[0.25, 17], [0.72, 21]]) poly(x, [[w * px - wide * m, 0], [w * px + wide * m, 0], [w * px + wide * 1.5 * m, h * 0.79], [w * px - wide * 1.5 * m, h * 0.79]], '#6B2A0A');
      hills(x, w, h, h * 0.765, 2, '#5A2208', 5);
      const trunk = (side) => { // two old giants frame the view, bark in deep folds
        x.save(); if (side) { x.translate(w, 0); x.scale(-1, 1); }
        shape(x, `M0 0L${w * 0.16} 0C${w * 0.11} ${h * 0.3} ${w * 0.1} ${h * 0.6} ${w * 0.17} ${h * 0.72}C${w * 0.22} ${h * 0.78} ${w * 0.33} ${h * 0.79} ${w * 0.4} ${h * 0.81}L0 ${h * 0.9}Z`, slope(x, 0, 0, w * 0.2, 0, [0, '#1C0703'], [0.55, '#4A1A08'], [0.85, '#8A3A0E'], [1, '#E07A1A']));
        x.lineCap = 'round';
        for (let i = 0; i < 9; i++) { const a = w * (0.012 + i * 0.0155); curve(x, i % 2 ? '#1A0602' : '#7A3310', (2 + rand() * 2) * m, `M${a} 0C${a - w * 0.02} ${h * 0.3} ${a + w * 0.01} ${h * 0.55} ${a * 1.25} ${h * 0.72}`); }
        x.restore();
      };
      trunk(0); trunk(1);
      const sap = (px, y0, long, R) => { // a thread of resin with a fat drop
        const wide = R * 0.42;
        x.beginPath(); x.moveTo(px - wide * 1.6, y0); x.quadraticCurveTo(px - wide * 0.5, y0 + long * 0.3, px - wide * 0.5, y0 + long * 0.6); x.quadraticCurveTo(px - R, y0 + long * 0.82, px - R, y0 + long); x.arc(px, y0 + long, R, Math.PI, 0, true); x.quadraticCurveTo(px + R, y0 + long * 0.82, px + wide * 0.5, y0 + long * 0.6); x.quadraticCurveTo(px + wide * 0.5, y0 + long * 0.3, px + wide * 1.6, y0); x.closePath();
        x.fillStyle = slope(x, px - R, y0 + long - R, px + R * 0.6, y0 + long + R, [0, '#E8780A'], [0.45, '#FFA51F'], [1, '#FFF0A0']); x.fill();
        x.strokeStyle = 'rgb(255 240 180 / .55)'; x.lineWidth = 1.2 * m; x.stroke();
        oval(x, px - R * 0.36, y0 + long - R * 0.2, R * 0.17, R * 0.42, 0.25, white(0.9));
      };
      for (const [px, y0, long, R] of [[0.05, 0, 0.13, 13], [0.115, 0, 0.075, 8], [0.17, 0, 0.17, 10], [0.86, 0, 0.1, 9], [0.93, 0, 0.185, 14], [0.985, 0, 0.09, 9]]) { glow(x, w * px, h * long, R * 3.4 * m, [0, 'rgb(255 180 50 / .6)'], [1, 'rgb(255 150 30 / 0)']); sap(w * px, h * y0, h * long, R * m); }
      const lump = (px, py, R, turn, kind) => { // finds on the forest floor
        glow(x, px, py, R * 1.9, [0, 'rgb(255 190 60 / .75)'], [1, 'rgb(255 160 40 / 0)']);
        put(x, px, py, turn, R, () => {
          const stone = new Path2D('M-1 .1C-1-.5-.55-.86 0-.82C.6-.8 1.02-.45 1 .1C.98.6.5.78 0 .78C-.55.8-1 .62-1 .1Z');
          x.fillStyle = ball(x, 0.25, 0.3, 0, 0, 1.1, [0, '#FFF6B8'], [0.35, '#FFC63B'], [0.75, '#F0860F'], [1, '#A84604']); x.fill(stone);
          if (kind >= 0) put(x, 0.05, 0.02, 0.6, 1.9, () => CAUGHT[kind](x, '#4A1802'));
          x.strokeStyle = 'rgb(255 236 170 / .8)'; x.lineWidth = 0.05; x.stroke(stone);
        });
        oval(x, px - R * 0.4, py - R * 0.42, R * 0.34, R * 0.13, -0.5, white(0.92));
      };
      lump(w * 0.31, h * 0.745, 25 * m, 0.1, 0); lump(w * 0.67, h * 0.742, 29 * m, -0.15, 2); lump(w * 0.475, h * 0.764, 15 * m, 0, -1); lump(w * 0.83, h * 0.767, 14 * m, 0, -1);
      for (const [px, py, l, t, b] of [[0.02, 0.8, 92, 0.35, 0.35], [0.1, 0.81, 74, 0.8, 0.4], [0.98, 0.8, 96, -0.4, -0.35], [0.9, 0.81, 70, -0.85, -0.4]]) frond(x, w * px, h * py, l * m, t, b, '#3A1405', '#240A03', 13);
      hills(x, w, h, h * 0.955, 3, '#1C0703', 2);
      lump(w * 0.1, h * 0.985, 24 * m, 0, 1); lump(w * 0.36, h * 0.995, 19 * m, 0, -1); lump(w * 0.66, h * 0.99, 21 * m, 0, 0); lump(w * 0.92, h * 0.98, 26 * m, 0, -1);
      for (let i = 0; i < 34; i++) circle(x, rand() * w, h * (0.1 + rand() * 0.7), (0.8 + rand() * 1.6) * m, `rgb(255 226 130 / ${0.35 + rand() * 0.5})`);
    },

    meadow(x, w, h, m) { // as tall as a ladybird
      wash(x, w, h, [0, '#0A4630'], [0.25, '#1F8A3C'], [0.55, '#9BD63E'], [0.72, '#E6F57A'], [1, '#1B7A32']);
      const rand = seeded(137);
      for (let i = 0; i < 30; i++) { const R = (12 + rand() * 34) * m, px = rand() * w, py = h * (0.02 + rand() * 0.75); circle(x, px, py, R, ['rgb(255 255 170 / .13)', 'rgb(190 255 120 / .12)', 'rgb(255 210 90 / .12)'][i % 3]); x.strokeStyle = 'rgb(255 255 210 / .1)'; x.lineWidth = 1.5 * m; x.stroke(); }
      glow(x, w * 0.72, h * 0.66, w * 0.7, [0, 'rgb(255 255 190 / .8)'], [1, 'rgb(255 255 190 / 0)']);
      for (let i = 0; i < 26; i++) blade(x, w * (i + rand()) / 26, h, h * (0.26 + rand() * 0.16), (14 + rand() * 10) * m, (rand() - 0.5) * 70 * m, i % 2 ? '#8FD040' : '#75C03A');
      const mushroom = (px, py, k) => put(x, px, py, 0, k * m, () => {
        shape(x, 'M-.13 0C-.1-.3-.1-.45-.11-.62L.11-.62C.1-.45.1-.3.15 0Z', slope(x, -0.13, 0, 0.13, 0, [0, '#FFFBE8'], [0.6, '#F0E2C2'], [1, '#BFA988']));
        shape(x, 'M-.16-.42C-.08-.36.08-.36.17-.42L.13-.5L-.12-.5Z', '#E6D6B4');
        shape(x, 'M-.52-.55C-.5-.95-.22-1.12 0-1.12C.24-1.12.5-.95.52-.55C.36-.46-.36-.46-.52-.55Z', ball(x, -0.18, -0.95, 0, -0.75, 0.62, [0, '#FF8A6E'], [0.4, '#F0322E'], [1, '#9E0E22']));
        for (const [a, b, p, q] of [[-0.3, -0.72, 0.07, 0.06], [-0.05, -0.95, 0.075, 0.055], [0.06, -0.67, 0.09, 0.07], [0.31, -0.8, 0.065, 0.06], [-0.42, -0.57, 0.045, 0.03], [0.38, -0.58, 0.055, 0.032]]) oval(x, a, b, p, q, 0, '#FFF8EA');
        oval(x, -0.23, -0.96, 0.12, 0.05, -0.6, white(0.7));
      });
      const daisy = (px, py, R, turn) => { // stem down to the ground, white petals
        x.strokeStyle = '#2E8A34'; x.lineWidth = R * 0.14; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + R * 0.3, py + R * 1.5, px, h); x.stroke();
        put(x, px, py, turn, R, () => {
          for (const [n, l, fill] of [[14, 1, '#D5DCF0'], [14, 0.94, '#FFFFFF']]) for (let i = 0; i < n; i++) put(x, 0, 0, (i + (l === 1 ? 0.5 : 0)) * TAU / n, 1, () => oval(x, 0, -l * 0.62, 0.135, l * 0.4, 0, fill));
          circle(x, 0.02, 0.04, 0.32, 'rgb(120 70 0 / .4)'); circle(x, 0, 0, 0.31, ball(x, -0.1, -0.12, 0, 0, 0.32, [0, '#FFF07A'], [0.55, '#FFC21F'], [1, '#D97F06']));
          for (let i = 0; i < 26; i++) { const a = i * 2.4, d = Math.sqrt(i / 26) * 0.26; circle(x, Math.cos(a) * d, Math.sin(a) * d, 0.018, '#E8930F'); }
        });
      };
      for (let i = 0; i < 18; i++) blade(x, w * (i + rand()) / 18, h, h * (0.2 + rand() * 0.12), (18 + rand() * 12) * m, (rand() - 0.5) * 80 * m, i % 2 ? '#4FAE34' : '#3C9A34');
      daisy(w * 0.1, h * 0.722, 40 * m, 0.1); daisy(w * 0.93, h * 0.705, 33 * m, 0.3); mushroom(w * 0.4, h * 0.785, 76); mushroom(w * 0.555, h * 0.79, 52);
      blade(x, w * 0.66, h * 0.83, h * 0.125, 20 * m, 52 * m, '#2A8C36');
      put(x, w * 0.745, h * 0.728, 0.75, 1, () => { x.translate(-21 * m, -21 * m); ladybird(x, [[0, 0]], palette(['#F5273F'])[0], 42 * m); });
      for (let i = 0; i < 24; i++) blade(x, w * (i + rand()) / 24, h * 1.01, h * (0.06 + rand() * 0.16), (20 + rand() * 14) * m, (rand() - 0.5) * 70 * m, ['#1F7A30', '#156428', '#2A8C36'][i % 3]);
      for (const [px, py, l, a, t] of [[-0.03, 0.0, 178, 78, 2.35], [1.03, 0.0, 190, 84, -2.3], [0.16, -0.03, 110, 52, 2.9], [0.86, -0.03, 104, 50, -2.8]]) leaf(x, w * px, h * py, l * m, a * m, t, '#4DB848', '#207C38', 'rgb(200 255 150 / .45)'); // leaves overhead
      for (const [px, py, R] of [[0.13, 0.085, 7], [0.2, 0.125, 4.5], [0.9, 0.09, 8], [0.82, 0.13, 5]]) dropOn(x, w * px, h * py, R * m, '6 60 26');
      for (const [px, py, R] of [[0.05, 0.965, 9], [0.33, 0.975, 7], [0.64, 0.968, 8], [0.97, 0.975, 8]]) dropOn(x, w * px, h * py, R * m, '6 50 22');
    },

    valley(x, w, h, m) {
      wash(x, w, h, [0, '#4B2FA8'], [0.2, '#8A4BC8'], [0.45, '#E97FC0'], [0.66, '#FFD0A8'], [1, '#6A2A8A']);
      glow(x, w * 0.5, h * 0.66, w * 0.8, [0, 'rgb(255 244 190 / .95)'], [1, 'rgb(255 214 180 / 0)']);
      const rand = seeded(139);
      const ridge = (base, peaks, color, dark) => peaks.forEach(([cx, top, wide]) => { const T = h * top, B = h * base; poly(x, [[w * (cx - wide), B], [w * (cx - wide * 0.45), T + (B - T) * 0.42], [w * cx, T], [w * (cx + wide * 0.5), T + (B - T) * 0.5], [w * (cx + wide), B]], color); poly(x, [[w * cx, T], [w * (cx + wide * 0.5), T + (B - T) * 0.5], [w * (cx + wide), B], [w * (cx + wide * 0.12), B]], dark); });
      ridge(0.74, [[0.14, 0.62, 0.3], [0.86, 0.6, 0.34], [0.5, 0.67, 0.3]], '#B48AE0', '#A077D4');
      ridge(0.75, [[-0.02, 0.655, 0.28], [1.02, 0.65, 0.3]], '#8A62CC', '#7850BC');
      mist(x, w, h * 0.725, h * 0.03, '255 226 220', 0.7);
      hills(x, w, h, h * 0.745, 2, '#5FB56A', 4); hills(x, w, h, h * 0.765, 3, '#3F9A5E', 1);
      const bloom = (px, py, R, color, dark, eye = '#FFE27A') => { // cosmos seen slightly from the side
        put(x, px, py, rand() * 1.2 - 0.6, R, () => { x.scale(1, 0.82); for (let i = 0; i < 8; i++) put(x, 0, 0, i * TAU / 8, 1, () => { x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(-0.36, -0.45, -0.32, -0.95, -0.1, -0.98); x.lineTo(0, -0.9); x.lineTo(0.1, -0.98); x.bezierCurveTo(0.32, -0.95, 0.36, -0.45, 0, 0); x.fillStyle = i % 2 ? color : dark; x.fill(); }); circle(x, 0, 0, 0.24, '#D9820F'); circle(x, -0.03, -0.04, 0.19, eye); });
      };
      const hues = [['#FF5FA8', '#F03A8C'], ['#FFFFFF', '#F2D9F5'], ['#B06BFF', '#8E46EE'], ['#FFC93B', '#FFA51F'], ['#FF7A6E', '#F0503F']];
      for (let row = 0; row < 12; row++) { // the carpet of flowers comes closer
        const t = row / 11, y = h * (0.75 + 0.25 * t ** 1.35), R = (2 + 15 * t ** 1.3) * m, n = Math.ceil(w / (R * 2.1));
        x.fillStyle = `rgb(24 96 64 / ${0.1 + t * 0.12})`; x.fillRect(0, y, w, h - y);
        for (let i = 0; i < n; i++) { const hue = hues[(Math.floor(rand() * 2) + row * 2 + (i % 5 === 0)) % 5], px = w * (i + rand()) / n, py = y + (rand() - 0.5) * R; if (R < 4 * m) { circle(x, px, py, R, hue[0]); circle(x, px, py, R * 0.35, '#FFE27A'); } else bloom(px, py, R * (0.8 + rand() * 0.4), ...hue); }
      }
      shade(x, w, h, '52 26 130', 0.55);
      const wings = (px, py, k, turn, color, tilt = 0.8) => { const p = palette(['#F5273F', '#FF8A14', '#FFC914', '#3DBB3A', '#1E8CF5', '#8E46EE', '#FF58B4'])[color]; put(x, px, py, turn, k * m, () => { x.scale(tilt, 1); flutter(x, p); }); };
      wings(w * 0.13, h * 0.075, 86, -0.35, 4); wings(w * 0.885, h * 0.06, 70, 0.4, 1, 0.7); wings(w * 0.8, h * 0.17, 38, -0.3, 6); wings(w * 0.26, h * 0.18, 32, 0.5, 2, 0.6);
      wings(w * 0.2, h * 0.715, 50, 0.5, 6, 0.65); wings(w * 0.8, h * 0.72, 58, -0.4, 4, 0.75); wings(w * 0.52, h * 0.705, 28, 0.2, 2, 0.7);
      for (let i = 0; i < 30; i++) circle(x, rand() * w, rand() * h * 0.74, (0.7 + rand() * 1.5) * m, `rgb(255 250 220 / ${0.3 + rand() * 0.5})`);
    },

    bay(x, w, h, m) {
      const sea = h * 0.688;
      wash(x, w, h, [0, '#0A5CB4'], [0.3, '#2F9BE4'], [0.6, '#A5E2F8'], [0.688, '#E9FBFF'], [0.6881, '#1391C4'], [0.74, '#1FC6CE'], [0.79, '#7DEBDC'], [0.8, '#FFE9C0'], [1, '#EFC588']);
      const rand = seeded(149);
      shade(x, w, h, '4 60 130', 0.3);
      glow(x, w * 0.5, 0, w * 0.75, [0, 'rgb(150 235 255 / .55)'], [1, 'rgb(150 235 255 / 0)']);
      cloud(x, w * 0.1, h * 0.215, 40 * m, '#FFFFFF', '#C4E6FA'); cloud(x, w * 0.93, h * 0.2, 32 * m, '#FFFFFF', '#C4E6FA'); cloud(x, w * 0.35, sea - 2 * m, 30 * m, '#FFFFFF', '#D4F0FB'); cloud(x, w * 0.64, sea - 2 * m, 24 * m, '#FFFFFF', '#D4F0FB');
      const isle = (cx, wide, tall, a, b) => { x.save(); x.beginPath(); x.rect(0, 0, w, sea + m); x.clip(); shape(x, `M${cx - wide} ${sea + 2 * m}C${cx - wide * 0.9} ${sea - tall * 0.7} ${cx - wide * 0.5} ${sea - tall} ${cx - wide * 0.1} ${sea - tall}C${cx + wide * 0.3} ${sea - tall} ${cx + wide * 0.5} ${sea - tall * 0.5} ${cx + wide} ${sea + 2 * m}Z`, a); shape(x, `M${cx - wide * 0.1} ${sea - tall}C${cx + wide * 0.3} ${sea - tall} ${cx + wide * 0.5} ${sea - tall * 0.5} ${cx + wide} ${sea + 2 * m}L${cx + wide * 0.1} ${sea + 2 * m}C${cx + wide * 0.2} ${sea - tall * 0.4} ${cx} ${sea - tall * 0.6} ${cx - wide * 0.1} ${sea - tall}Z`, b); x.restore(); };
      isle(w * 0.9, 60 * m, 46 * m, '#3FAE78', '#1F8468'); isle(w * 0.76, 30 * m, 24 * m, '#5CC08A', '#349A78'); isle(w * 0.08, 44 * m, 30 * m, '#49B47E', '#2A8E70');
      for (let i = 0; i < 70; i++) { const t = rand(), y = sea + (h * 0.785 - sea) * t; oval(x, rand() * w, y, (3 + t * 15) * m, (0.6 + t * 1.2) * m, 0, i % 3 ? white(0.5) : 'rgb(4 100 150 / .25)'); }
      put(x, w * 0.33, h * 0.715, 0, 44 * m, () => { oval(x, 0, 0.13, 0.62, 0.05, 0, 'rgb(4 90 130 / .35)'); shape(x, 'M-.55-.02L.6-.06C.52.12.4.16.3.16L-.3.16C-.42.14-.5.08-.55-.02Z', '#E8423F'); shape(x, 'M-.55-.02L.6-.06L.57 0L-.52.04Z', '#FFFFFF'); line(x, '#7A3F1C', 0.04, [0.02, 0], [0.02, -1.05]); shape(x, 'M.06-1.02C.5-.7.56-.4.5-.14L.06-.12Z', '#FFFFFF'); shape(x, 'M-.02-.92C-.3-.6-.38-.35-.36-.14L-.02-.12Z', '#FFD75A'); });
      const shore = (dy, fill) => { x.beginPath(); x.moveTo(0, h); for (let i = 0; i <= 40; i++) { const p = i / 40; x.lineTo(w * p, h * 0.792 + dy * m + Math.sin(p * 7 + 0.6) * 6 * m + Math.sin(p * 17) * 2.5 * m); } x.lineTo(w, h); x.closePath(); x.fillStyle = fill; x.fill(); };
      shore(-9, white(0.55)); shore(-3, '#FFFFFF'); shore(3, '#E2C08C'); shore(7, vertical(x, h, [0.79, '#FFE7BC'], [1, '#F0C486']));
      for (let i = 0; i < 90; i++) circle(x, rand() * w, h * (0.82 + rand() * 0.18), (0.6 + rand()) * m, i % 2 ? 'rgb(190 130 70 / .45)' : white(0.7));
      const clam = (px, py, k, a, b) => put(x, px, py, 0, k * m, () => { // open shell with its treasure
        oval(x, 0, 0.34, 0.78, 0.12, 0, 'rgb(120 70 30 / .35)');
        const fan = up => { x.beginPath(); for (let i = 0; i <= 8; i++) { const t = Math.PI * (1.02 + i * 0.12), p = [Math.cos(t) * 0.72, Math.sin(t) * up]; if (i) { const u = Math.PI * (1.02 + (i - 0.5) * 0.12); x.quadraticCurveTo(Math.cos(u) * 0.86, Math.sin(u) * up * 1.2, ...p); } else x.moveTo(...p); } x.lineTo(0.2, 0.22); x.lineTo(-0.2, 0.22); x.closePath(); };
        fan(0.85); x.fillStyle = ball(x, 0, 0.1, 0, 0.1, 1, [0, '#FFF6F0'], [0.5, '#FFD9E4'], [0.8, '#C9D8FF'], [1, '#FFFFFF']); x.fill(); x.strokeStyle = b; x.lineWidth = 0.045; x.stroke();
        for (let i = 0; i <= 8; i++) { const t = Math.PI * (1.02 + i * 0.12); line(x, 'rgb(214 140 180 / .45)', 0.02, [0, 0.18], [Math.cos(t) * 0.7, Math.sin(t) * 0.83]); }
        shape(x, 'M-.74.06C-.6.02.6.02.74.06C.72.3.36.4 0 .4C-.36.4-.72.3-.74.06Z', slope(x, 0, 0, 0, 0.4, [0, a], [1, b]));
        for (const k2 of [-0.5, -0.28, 0, 0.28, 0.5]) line(x, white(0.4), 0.025, [k2 * 1.2, 0.08], [k2 * 0.7, 0.36]);
        glow(x, 0, -0.1, 0.5, [0, white(0.9)], [1, white(0)]);
        circle(x, 0, -0.08, 0.24, ball(x, -0.08, -0.17, 0, -0.08, 0.26, [0, '#FFFFFF'], [0.45, '#FFF0F6'], [0.75, '#DCCBF2'], [1, '#9FA0DA'])); circle(x, -0.08, -0.17, 0.055, '#FFFFFF');
      });
      const star = (px, py, R, turn, a, b) => put(x, px, py, turn, R * m, () => { x.lineJoin = 'round'; const pts = Array.from({ length: 10 }, (_, i) => { const d = i % 2 ? 0.42 : 1; return [Math.sin(i * Math.PI / 5) * d, -Math.cos(i * Math.PI / 5) * d]; }); poly(x, pts, b); x.strokeStyle = b; x.lineWidth = 0.34; x.stroke(); poly(x, pts, a); x.strokeStyle = a; x.lineWidth = 0.2; x.stroke(); for (let i = 0; i < 5; i++) for (const d of [0.3, 0.55, 0.8]) circle(x, Math.sin(i * TAU / 5) * d, -Math.cos(i * TAU / 5) * d, 0.055, '#FFE9C9'); });
      clam(w * 0.72, h * 0.757, 38, '#FF9AB8', '#D94A84');
      star(w * 0.06, h * 0.975, 17, 0.2, '#FF6B8E', '#BF2A5E'); star(w * 0.945, h * 0.972, 15, 0.5, '#FF9A3B', '#C95A12'); clam(w * 0.35, h * 0.975, 20, '#9ADCF5', '#2E8AC4'); clam(w * 0.655, h * 0.978, 18, '#D9B8FF', '#8A52D9');
      for (const [px, py, l, t, b] of [[-0.03, 0.01, 150, 2.5, -0.35], [-0.03, 0.0, 140, 1.85, 0.3], [-0.05, 0.03, 130, 3.0, -0.3], [1.03, 0.0, 150, -2.45, 0.35], [1.03, 0.0, 128, -1.8, -0.3]]) frond(x, w * px, h * py, l * m, t, b, '#2FA34E', '#14703C', 17);
    },

    lotus(x, w, h, m) {
      const water = h * 0.694;
      wash(x, w, h, [0, '#1B3470'], [0.2, '#5A66AE'], [0.45, '#D68FB4'], [0.62, '#FFC59A'], [0.694, '#FFF0C0'], [0.6941, '#F6B79C'], [0.74, '#7FA6A8'], [0.82, '#1F6A74'], [1, '#0A3A46']);
      const rand = seeded(151);
      for (let i = 0; i < 24; i++) circle(x, rand() * w, rand() * h * 0.2, (0.5 + rand()) * m, `rgb(255 250 230 / ${0.25 + rand() * 0.5})`);
      glow(x, w * 0.5, water - 6 * m, w * 0.62, [0, 'rgb(255 250 200 / 1)'], [0.3, 'rgb(255 220 150 / .6)'], [1, 'rgb(255 190 150 / 0)']);
      circle(x, w * 0.5, water - 10 * m, 30 * m, '#FFFBE0');
      const far = (base, amp, phase, color) => { x.beginPath(); x.moveTo(0, water); for (let i = 0; i <= 60; i++) { const p = i / 60; x.lineTo(w * p, base - (Math.sin(p * 5 + phase) + Math.sin(p * 11 + phase * 2) * 0.45) * amp); } x.lineTo(w, water); x.closePath(); x.fillStyle = color; x.fill(); };
      x.save(); x.beginPath(); x.rect(0, 0, w, water); x.clip(); far(h * 0.655, 20 * m, 1.9, 'rgb(172 122 178 / .55)'); far(h * 0.675, 14 * m, 4.2, 'rgb(122 96 164 / .6)'); far(h * 0.688, 6 * m, 0.5, '#5A5C92'); x.restore();
      poly(x, [[w * 0.42, water], [w * 0.58, water], [w * 0.7, h * 0.79], [w * 0.3, h * 0.79]], 'rgb(255 240 190 / .35)');
      for (let i = 0; i < 46; i++) { const t = rand(), k = 1 - Math.abs(rand() - rand()); oval(x, w * (0.5 + (rand() - 0.5) * (0.3 + t)), water + h * 0.1 * t, (4 + t * 16) * m, (0.6 + t) * m, 0, `rgb(255 244 200 / ${0.55 * k})`); }
      mist(x, w, water + 2 * m, h * 0.022, '255 236 214', 0.75);
      const pad = (px, py, R, flat, a, b) => put(x, px, py, 0, R * m, () => { // floating leaf with its notch
        x.scale(1, flat); circle(x, 0.03, 0.12, 1, 'rgb(4 40 50 / .45)');
        x.beginPath(); x.arc(0, 0, 1, -1.2, TAU - 1.55); x.lineTo(0, 0); x.closePath(); x.fillStyle = slope(x, -0.6, -0.8, 0.5, 0.9, [0, a], [1, b]); x.fill();
        for (let i = 0; i < 11; i++) { const t = -1.1 + i * 0.55; line(x, 'rgb(220 255 200 / .4)', 0.025, [0, 0], [Math.cos(t) * 0.92, Math.sin(t) * 0.92]); }
        x.beginPath(); x.arc(0, 0, 0.97, 2.8, 4.6); x.strokeStyle = 'rgb(235 255 210 / .75)'; x.lineWidth = 0.05; x.stroke();
      });
      const flower = (px, py, R, a = '#FF6FA8', b = '#FFE3EE') => put(x, px, py, 0, R * m, () => { // open lotus
        const petal = (turn, l, wd, k) => put(x, 0, 0.1, turn, 1, () => { x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(-wd, -l * 0.3, -wd * 0.85, -l * 0.8, 0, -l); x.bezierCurveTo(wd * 0.85, -l * 0.8, wd, -l * 0.3, 0, 0); x.fillStyle = slope(x, 0, 0, 0, -l, [0, b], [0.45, mix(b, a, 0.35 + k)], [1, mix(a, '#C81E6A', Math.max(0, k))]); x.fill(); x.strokeStyle = 'rgb(190 40 110 / .35)'; x.lineWidth = 0.018; x.stroke(); });
        for (const t of [-1.32, 1.32, -0.95, 0.95, -0.55, 0.55, -0.18, 0.18]) petal(t, 1.02, 0.27, 0.25);
        for (const t of [-1.12, 1.12, -0.74, 0.74, -0.36, 0.36, 0]) petal(t, 0.9, 0.27, 0.05);
        shape(x, 'M-.2-.02C-.2-.22.2-.22.2-.02C.16.12-.16.12-.2-.02Z', '#FFD23B'); for (let i = 0; i < 7; i++) circle(x, -0.13 + i * 0.043, -0.1 + (i % 2) * 0.05, 0.022, '#C97F0A');
        for (const t of [-1.45, 1.45, -0.86, 0.86, -0.3, 0.3]) petal(t, 0.62, 0.24, -0.2);
      });
      const stalk = (px, y0, y1) => { x.lineCap = 'round'; line(x, '#1E6A4A', 5 * m, [px, y0], [px + 3 * m, y1]); line(x, '#6FC27A', 1.6 * m, [px - m, y0], [px + 2 * m, y1]); };
      pad(w * 0.2, h * 0.742, 26, 0.26, '#8FD88A', '#2F8A66'); pad(w * 0.62, h * 0.735, 19, 0.24, '#9BDC92', '#3A9670'); pad(w * 0.92, h * 0.752, 33, 0.28, '#7FD07E', '#257C5E'); pad(w * 0.4, h * 0.768, 34, 0.3, '#74C878', '#1F7458');
      stalk(w * 0.13, h * 0.72, h * 0.8); stalk(w * 0.83, h * 0.715, h * 0.8); stalk(w * 0.97, h * 0.7, h * 0.8);
      flower(w * 0.13, h * 0.723, 42); flower(w * 0.83, h * 0.722, 37, '#FF5F9C'); put(x, w * 0.97, h * 0.7, 0.1, 26 * m, () => { shape(x, 'M0 .1C-.34-.05-.32-.6 0-.95C.32-.6.34-.05 0 .1Z', slope(x, 0, 0, 0, -0.95, [0, '#FFD6E6'], [1, '#F0437F'])); curve(x, 'rgb(190 30 100 / .5)', 0.03, 'M0 .06C-.12-.2-.1-.6 0-.9'); });
      flower(w * 0.52, h * 0.768, 24, '#FFC0D8', '#FFFFFF');
      for (const [px, py, R] of [[0.02, 0.955, 60], [0.3, 0.985, 54], [0.68, 0.975, 58], [0.99, 0.96, 56]]) pad(w * px, h * py, R, 0.34, '#4FAE72', '#125A4C');
      flower(w * 0.49, h * 0.985, 30); flower(w * 0.9, h * 0.99, 24, '#FFB0CE', '#FFFFFF');
      shade(x, w, h, '20 38 92', 0.35);
      const dragonfly = (px, py, k, turn, color) => put(x, px, py, turn, k * m, () => {
        for (const [t, l] of [[-1.35, 0.95], [1.35, 0.95], [-1.85, 0.8], [1.85, 0.8]]) put(x, 0, t * t > 3 ? 0.06 : -0.05, t, 1, () => { x.beginPath(); x.ellipse(0, -l / 2, 0.11, l / 2, 0, 0, TAU); x.fillStyle = slope(x, 0, 0, 0, -l, [0, 'rgb(190 240 255 / .35)'], [0.6, 'rgb(235 250 255 / .75)'], [1, 'rgb(255 200 240 / .85)']); x.fill(); x.strokeStyle = white(0.85); x.lineWidth = 0.014; x.stroke(); line(x, white(0.7), 0.012, [0, 0], [0, -l * 0.95]); oval(x, 0.05, -l * 0.86, 0.03, 0.05, 0, color[1]); });
        x.lineCap = 'round'; line(x, color[1], 0.075, [0, 0.1], [0, 1.0]); line(x, color[0], 0.035, [-0.012, 0.1], [-0.012, 0.98]);
        oval(x, 0, 0, 0.09, 0.18, 0, color[1]); oval(x, -0.02, -0.04, 0.045, 0.11, 0, color[0]); circle(x, -0.065, -0.22, 0.075, color[1]); circle(x, 0.065, -0.22, 0.075, color[1]); circle(x, -0.085, -0.245, 0.028, white(0.9)); circle(x, 0.045, -0.245, 0.028, white(0.9));
      });
      dragonfly(w * 0.15, h * 0.075, 48, 0.85, ['#7BEFFF', '#0E8AB8']); dragonfly(w * 0.88, h * 0.12, 36, -0.7, ['#FFB0C8', '#D9305E']);
    },

    field(x, w, h, m) {
      wash(x, w, h, [0, '#1254B8'], [0.3, '#3E9DEE'], [0.6, '#A9E0FA'], [0.7, '#FFF3C4'], [1, '#2E7A2A']);
      const rand = seeded(157);
      shade(x, w, h, '8 52 130', 0.38);
      put(x, w * 0.86, h * 0.075, 0, 1, () => { for (let i = 0; i < 16; i++) { const a = i * TAU / 16; poly(x, [[0, 0], [Math.cos(a) * h * 0.5, Math.sin(a) * h * 0.5], [Math.cos(a + 0.18) * h * 0.5, Math.sin(a + 0.18) * h * 0.5]], 'rgb(255 246 180 / .13)'); } });
      glow(x, w * 0.86, h * 0.075, 120 * m, [0, 'rgb(255 250 200 / .95)'], [0.35, 'rgb(255 232 120 / .5)'], [1, 'rgb(255 232 120 / 0)']);
      circle(x, w * 0.86, h * 0.075, 27 * m, ball(x, w * 0.85, h * 0.07, w * 0.86, h * 0.075, 27 * m, [0, '#FFFFFF'], [1, '#FFE24A']));
      cloud(x, w * 0.1, h * 0.09, 48 * m, '#FFFFFF', '#BFE2FA'); cloud(x, w * 0.02, h * 0.21, 36 * m, '#FFFFFF', '#C9E8FB'); cloud(x, w * 0.97, h * 0.215, 38 * m, '#FFFFFF', '#C9E8FB'); cloud(x, w * 0.3, h * 0.703, 32 * m, '#FFFFFF', '#E3F2F6'); cloud(x, w * 0.72, h * 0.702, 26 * m, '#FFFFFF', '#E3F2F6');
      hills(x, w, h, h * 0.722, 2, '#7CC46A', 2); hills(x, w, h, h * 0.732, 3, '#52A84C', 5);
      const head = (px, py, R, turn, to = x) => put(to, px, py, turn, R, () => {
        const x = to;
        for (const [n, l, wd, fill] of [[13, 1, 0.17, '#E88A06'], [13, 0.95, 0.15, '#FFC91F']]) for (let i = 0; i < n; i++) put(x, 0, 0, (i + (l === 1 ? 0.5 : 0)) * TAU / n, 1, () => { x.beginPath(); x.moveTo(-wd * 0.6, -0.3); x.quadraticCurveTo(-wd * 1.5, -l * 0.75, 0, -l); x.quadraticCurveTo(wd * 1.5, -l * 0.75, wd * 0.6, -0.3); x.closePath(); x.fillStyle = fill; x.fill(); if (l < 1 && R > 14 * m) { line(x, '#FFE98A', 0.035, [-0.03, -0.55], [-0.02, -0.82]); line(x, 'rgb(190 100 0 / .5)', 0.02, [0.02, -0.45], [0.01, -0.8]); } });
        circle(x, 0.02, 0.04, 0.47, 'rgb(90 40 0 / .5)'); circle(x, 0, 0, 0.45, ball(x, -0.1, -0.14, 0, 0, 0.46, [0, '#8F5A20'], [0.55, '#5A2E10'], [1, '#2C1406']));
        if (R > 9 * m) for (let i = 2; i < 50; i++) { const a = i * 2.39996, d = Math.sqrt(i / 50) * 0.42; circle(x, Math.cos(a) * d, Math.sin(a) * d, 0.028, i < 15 ? '#C9D94A' : i % 3 ? '#C77A24' : '#FFC24A'); }
      });
      const plant = (px, py, R, tall, turn = 0) => {
        x.lineCap = 'round'; line(x, '#2C7A2A', R * 0.2, [px, py], [px + R * 0.1, py + tall]); line(x, '#6CC04A', R * 0.07, [px - R * 0.04, py], [px + R * 0.05, py + tall]);
        for (const side of [-1, 1]) leaf(x, px + R * 0.03, py + tall * (side < 0 ? 0.62 : 0.75), R * 1.25, R * 0.75, side * 1.15, '#6CC04A', '#2E8A32', R > 14 * m && 'rgb(220 255 160 / .5)');
        head(px, py, R, turn);
      };
      for (let row = 0; row < 11; row++) { // rows run up to the hills
        const t = row / 10, y = h * (0.738 + 0.235 * t ** 1.5), R = (2.2 + 19 * t ** 1.35) * m, n = Math.max(6, Math.ceil(w / (R * 2.3)));
        x.fillStyle = row % 2 ? '#3E9238' : '#33842F'; x.fillRect(0, y + R * 0.4, w, h);
        const one = document.createElement('canvas'), half = Math.ceil(R * 1.05); one.width = one.height = half * 2; // one flower per row, stamped many times
        if (R >= 5 * m) head(half, half, R, 0, one.getContext('2d'));
        for (let i = 0; i <= n; i++) { const px = w * (i + (row % 2) * 0.5) / n + (rand() - 0.5) * R * 0.5, py = y + (rand() - 0.5) * R * 0.5; if (R < 5 * m) { circle(x, px, py, R, '#FFC91F'); circle(x, px, py, R * 0.45, '#6B3A14'); } else { leaf(x, px, py + R * 0.9, R * 1.2, R * 0.8, rand() > 0.5 ? 1.1 : -1.1, '#5CB445', '#2A7E2E'); put(x, px, py, rand() * TAU, 1, () => x.drawImage(one, -half, -half)); } }
      }
      plant(w * 0.1, h * 0.722, 38 * m, h * 0.2, 0.15); plant(w * 0.925, h * 0.728, 33 * m, h * 0.2, -0.2); plant(w * 0.44, h * 0.752, 17 * m, h * 0.08, 0.1);
      for (const [px, py, k, t] of [[0.27, 0.712, 13, 0.3], [0.79, 0.708, 11, -0.3], [0.2, 0.15, 13, 0.2]]) put(x, w * px, h * py, t, k * m, () => { // bees
        for (const k2 of [-0.25, 0.2]) oval(x, k2, -0.6, 0.28, 0.5, k2 * 1.6, 'rgb(255 255 255 / .85)');
        oval(x, 0, 0, 0.75, 0.5, 0, '#3A2008'); oval(x, 0, 0, 0.68, 0.43, 0, '#FFC91F'); for (const a of [-0.22, 0.14]) x.fillStyle = '#3A2008', x.fillRect(a, -0.4, 0.17, 0.8); circle(x, 0.62, -0.05, 0.3, '#3A2008'); circle(x, 0.7, -0.12, 0.08, '#FFFFFF');
      });
    },

    savanna(x, w, h, m) {
      const ground = h * 0.762;
      wash(x, w, h, [0, '#4A0E34'], [0.18, '#A82432'], [0.42, '#F0592A'], [0.62, '#FFA52E'], [0.76, '#FFE27A'], [0.761, '#A8481A'], [1, '#3A0E12']);
      const rand = seeded(163);
      glow(x, w * 0.5, h * 0.705, w * 0.75, [0, 'rgb(255 248 180 / .95)'], [0.35, 'rgb(255 210 80 / .6)'], [1, 'rgb(255 140 40 / 0)']);
      circle(x, w * 0.5, h * 0.712, 66 * m, ball(x, w * 0.5, h * 0.7, w * 0.5, h * 0.712, 66 * m, [0, '#FFFFFF'], [0.7, '#FFF6B0'], [1, '#FFE05A']));
      for (const [a, b, l, o] of [[0.1, 0.225, 0.5, 0.5], [0.86, 0.2, 0.46, 0.45], [0.2, 0.17, 0.3, 0.35], [0.76, 0.245, 0.4, 0.4], [0.3, 0.695, 0.4, 0.5], [0.75, 0.705, 0.36, 0.5]]) { oval(x, w * a, h * b, w * l * 0.5, 4 * m, 0, `rgb(255 190 110 / ${o})`); oval(x, w * (a + 0.05), h * b + 5 * m, w * l * 0.3, 2.5 * m, 0, `rgb(255 220 150 / ${o})`); }
      poly(x, [[w * 0.02, ground], [w * 0.09, h * 0.727], [w * 0.27, h * 0.725], [w * 0.36, ground]], '#C9562A'); poly(x, [[w * 0.66, ground], [w * 0.73, h * 0.735], [w * 0.9, h * 0.733], [w * 0.99, ground]], '#C9562A');
      const ink = '#3A0C16';
      const acacia = (px, k, flip = 1) => put(x, px, ground + 2 * m, 0, k * m, () => { x.scale(flip, 1); x.lineCap = 'round'; curve(x, ink, 0.07, 'M0 0C-.02-.25.03-.35.0-.5'); for (const d of ['M0-.42C-.1-.6-.25-.66-.42-.74', 'M0-.45C.02-.62-.02-.7-.08-.84', 'M0-.42C.12-.58.25-.64.44-.72', 'M.12-.56C.18-.7.2-.76.24-.84']) curve(x, ink, 0.035, d); for (const [a, b, p, q] of [[-0.42, -0.78, 0.36, 0.075], [-0.08, -0.9, 0.42, 0.085], [0.42, -0.77, 0.38, 0.075], [0.24, -0.88, 0.3, 0.07], [-0.3, -0.85, 0.3, 0.06]]) { oval(x, a, b, p, q, 0, ink); oval(x, a - 0.03, b - 0.035, p * 0.85, q * 0.45, 0, '#7A2418'); } });
      acacia(w * 0.88, 76); acacia(w * 0.045, 58, -1); acacia(w * 0.62, 26);
      const giraffe = (px, k, flip) => put(x, px, ground + 5 * m, 0, k * m / 100, () => { x.scale(flip, 1); shape(x, 'M-19 0L-17-36C-22-42-22-50-15-54C-6-58 4-57 12-60C17-68 20-80 23-93L21-99L24-98L25-104L27.5-98C33-96 38-92 40-89C39-86 34-86 30-87C29-76 25-60 21-48L20-36L20 0L16 0L14-34C6-32-4-32-9-35L-12-24L-13 0L-17 0L-16-26Z', ink); x.lineCap = 'round'; curve(x, ink, 3, 'M9-34L10 0M-9-34L-7 0'); curve(x, ink, 1.6, 'M-20-48C-26-40-24-32-26-24'); for (const [a, b, r] of [[-10, -48, 3], [-1, -46, 3.2], [8, -50, 3], [17, -60, 2.2], [21, -72, 2], [24, -83, 1.7], [-3, -53, 2], [14, -42, 2.5]]) circle(x, a, b, r, '#A83C1C'); });
      giraffe(w * 0.215, 74, 1); giraffe(w * 0.32, 54, -1);
      const elephant = (px, k, flip) => put(x, px, ground + 6 * m, 0, k * m / 100, () => { x.scale(flip, 1); shape(x, 'M-58-2L-56-40C-62-62-52-86-26-88C-8-90 4-86 14-90C28-94 44-86 47-70C49-60 50-48 51-36C52-24 53-14 60-14C64-14 64-18 63-22L69-22C71-10 66-4 58-4C46-4 43-18 42-34L38-44C34-38 28-34 24-34L25-2L10-2L8-28C-4-24-18-24-30-28L-33-2L-48-2L-49-26L-46-2Z', ink); shape(x, 'M6-84C-6-78-6-50 4-40C14-40 22-52 23-64C24-76 16-86 6-84Z', '#6B1E1E'); shape(x, 'M40-44C46-36 54-34 60-37C54-31 44-30 37-38Z', '#FFE6B0'); circle(x, 35, -66, 2.2, '#FFD27A'); x.lineCap = 'round'; curve(x, ink, 3, 'M-57-66C-64-56-62-46-65-38'); });
      elephant(w * 0.715, 56, -1); elephant(w * 0.815, 33, -1);
      const grass = (y, n, tall, color) => { for (let i = 0; i < n; i++) blade(x, w * (i + rand()) / n, y, (tall * (0.5 + rand())) * m, 4 * m, (rand() - 0.5) * 16 * m, color); };
      grass(ground + 4 * m, 70, 7, ink); hills(x, w, h, h * 0.795, 2, '#7A2616', 2); grass(h * 0.782, 60, 14, '#7A2616'); hills(x, w, h, h * 0.93, 3, '#4A1212', 4);
      oval(x, w * 0.52, h * 0.972, w * 0.42, 15 * m, 0, '#FFB23B'); oval(x, w * 0.52, h * 0.975, w * 0.4, 13 * m, 0, '#F0702A'); for (let i = 0; i < 9; i++) oval(x, w * (0.25 + rand() * 0.54), h * (0.965 + rand() * 0.018), (10 + rand() * 18) * m, 1.1 * m, 0, 'rgb(255 240 170 / .8)');
      for (const side of [0, 1]) { // a crown of acacia leaves above
        x.save(); if (side) { x.translate(w, 0); x.scale(-1, 1); }
        x.lineCap = 'round'; curve(x, '#24060F', 9 * m, `M${-10 * m} ${h * 0.13}C${w * 0.08} ${h * 0.1} ${w * 0.12} ${h * 0.07} ${w * (side ? 0.2 : 0.26)} ${h * 0.05}`); curve(x, '#24060F', 5 * m, `M${w * 0.07} ${h * 0.105}C${w * 0.12} ${h * 0.12} ${w * 0.16} ${h * 0.12} ${w * 0.2} ${h * 0.115}`);
        for (const [a, b, p, q] of [[0.02, 0.02, 90, 20], [0.14, 0.035, 66, 13], [0.22, 0.055, 44, 9], [0.05, 0.075, 48, 11], [0.17, 0.11, 34, 8], [0.0, 0.125, 34, 9]]) { oval(x, w * a, h * b, p * m, q * m, -0.03, '#24060F'); oval(x, w * a - 4 * m, h * b - q * 0.42 * m, p * 0.8 * m, q * 0.42 * m, -0.03, '#5E1524'); }
        x.restore();
      }
      x.lineCap = 'round'; for (const [px, py, k] of [[0.33, 0.215, 9], [0.4, 0.195, 7], [0.46, 0.222, 6], [0.64, 0.7, 6], [0.4, 0.69, 7]]) curve(x, ink, 1.8 * m, `M${w * px - k * m} ${h * py - k * 0.35 * m}Q${w * px - k * 0.4 * m} ${h * py - k * 0.6 * m} ${w * px} ${h * py}Q${w * px + k * 0.4 * m} ${h * py - k * 0.6 * m} ${w * px + k * m} ${h * py - k * 0.35 * m}`);
      grass(h * 1.005, 46, 34, '#24060F');
    },

    plumage(x, w, h, m) {
      wash(x, w, h, [0, '#0A1246'], [0.3, '#143A80'], [0.6, '#1A7A92'], [0.76, '#5CC4A0'], [1, '#062238']);
      const rand = seeded(167);
      shade(x, w, h, '8 14 66', 0.35);
      for (let i = 0; i < 80; i++) circle(x, rand() * w, rand() * h * 0.4, (0.4 + rand() * 1.2) * m, `rgb(235 245 255 / ${0.25 + rand() * 0.65})`);
      glow(x, w * 0.17, h * 0.07, 130 * m, [0, 'rgb(255 246 210 / .75)'], [0.3, 'rgb(190 220 255 / .35)'], [1, 'rgb(150 200 255 / 0)']);
      circle(x, w * 0.17, h * 0.07, 30 * m, ball(x, w * 0.15, h * 0.062, w * 0.17, h * 0.07, 32 * m, [0, '#FFFFFF'], [0.7, '#FFF3CC'], [1, '#F2D48A'])); for (const [a, b, r] of [[-0.02, 0.006, 5], [0.028, -0.008, 4], [0.012, 0.014, 6]]) circle(x, w * (0.17 + a), h * (0.07 + b), r * m, 'rgb(220 180 110 / .4)');
      hills(x, w, h, h * 0.71, 3, '#2A8E92', 3); hills(x, w, h, h * 0.735, 2, '#17687A', 6);
      for (let i = 0; i < 12; i++) { const px = w * (i + 0.5) / 12 + (rand() - 0.5) * 12 * m, t = (24 + rand() * 26) * m; oval(x, px, h * 0.745 - t * 0.5, t * 0.36, t * 0.72, 0, i % 2 ? '#0E4E62' : '#125A6C'); }
      hills(x, w, h, h * 0.77, 2, '#0A3A4E', 1);
      const cx = w * 0.5, cy = h * 0.925, reach = Math.min(h * 0.235, w * 0.56); // the open fan
      glow(x, cx, cy - reach * 0.4, reach * 1.35, [0, 'rgb(60 240 200 / .5)'], [1, 'rgb(40 200 200 / 0)']);
      const eye = (a, d, R) => put(x, cx + Math.sin(a) * d * 1.12, cy - Math.cos(a) * d, a, R, () => {
        for (let i = 0; i < 15; i++) { const t = -1.25 + i * 0.18; x.beginPath(); x.moveTo(0, 0.9); x.quadraticCurveTo(Math.sin(t) * 0.7, 0.4, Math.sin(t) * 1.25, -Math.cos(t) * 1.25); x.strokeStyle = i % 2 ? '#2FD08A' : '#C9D94A'; x.lineWidth = 0.09; x.stroke(); }
        [['#D99A2B', 0.98], ['#1FC48A', 0.8], ['#2BE0EE', 0.58], ['#2B2BB0', 0.38]].forEach(([fill, k], i) => oval(x, 0, i * 0.06, k * 0.82, k, 0, fill)); oval(x, -0.25, -0.35, 0.18, 0.3, 0.5, white(0.5));
      });
      x.lineCap = 'round';
      for (let i = 0; i <= 74; i++) { const a = -1.5 + i * 3 / 74; line(x, ['#0F6A5A', '#1C9A72', '#0B4E56'][i % 3], 4.5 * m, [cx, cy], [cx + Math.sin(a) * reach * 1.1, cy - Math.cos(a) * reach * 0.98]); }
      for (const [n, k, R, off] of [[15, 1, 15, 0], [14, 0.79, 13, 0], [12, 0.6, 11, 0], [9, 0.43, 9, 0]]) for (let i = 0; i < n; i++) eye(-1.42 + (i + 0.5) * 2.84 / n, reach * k, R * m);
      put(x, cx, h * 0.985, 0, 1.46 * m, () => { // the proud owner
        shape(x, 'M-34 40C-44 0-26-34-16-70C-10-96-16-116-6-134C2-148 22-146 24-130C25-116 14-108 14-86C14-50 44-14 34 40Z', slope(x, -30, 0, 34, 0, [0, '#0A3AB0'], [0.35, '#2F8CFF'], [0.55, '#1C5CE0'], [1, '#0A1E78']));
        x.strokeStyle = 'rgb(130 230 255 / .55)'; x.lineWidth = 1.6; for (let r = 0; r < 9; r++) for (let c = -2; c <= 2; c++) { const y = -84 + r * 13, k = 4 + r * 0.7; x.beginPath(); x.arc(c * k * 1.5 + (r % 2 ? k * 0.7 : 0) - 1, y, k * 0.75, 0.4, 2.7); x.stroke(); }
        shape(x, 'M23-136L40-127L23-124Z', '#F2C26A'); oval(x, 12, -132, 8, 4, 0, '#FFFFFF'); circle(x, 13, -132, 3.2, '#0A0A20'); circle(x, 12, -133.5, 1.1, '#FFFFFF');
        for (const t of [-0.55, -0.28, 0, 0.28, 0.55]) { line(x, '#7BEFE0', 1.4, [6, -144], [6 + Math.sin(t) * 24, -144 - Math.cos(t) * 20]); circle(x, 6 + Math.sin(t) * 25, -145 - Math.cos(t) * 21, 3.4, '#2BC4F5'); circle(x, 6 + Math.sin(t) * 25, -145 - Math.cos(t) * 21, 1.5, '#FFE27A'); }
      });
      for (const [px, long, n] of [[0.02, 0.2, 9], [0.09, 0.135, 7], [0.3, 0.045, 3], [0.7, 0.05, 3], [0.82, 0.12, 7], [0.9, 0.19, 9], [0.98, 0.15, 8]]) for (let i = 0; i < n * 5; i++) { // wisteria
        const t = i / (n * 5), wide = (1 - t) * 13 * m; oval(x, w * px + (rand() - 0.5) * wide * 1.7, h * long * t, (6.5 - t * 3) * m, (5 - t * 2) * m, rand() * 3, ['#8E5BF0', '#B98CFF', '#6E3BD0', '#D9BCFF'][i % 4]);
      }
      for (let i = 0; i < 20; i++) leaf(x, w * rand(), -4 * m, (22 + rand() * 20) * m, 12 * m, Math.PI + (rand() - 0.5) * 2, '#1E7A6E', '#0E4E56');
      for (let i = 0; i < 26; i++) { const px = rand() * w, py = h * (0.66 + rand() * 0.34); glow(x, px, py, 9 * m, [0, 'rgb(255 236 130 / .8)'], [1, 'rgb(255 220 90 / 0)']); circle(x, px, py, 1.5 * m, '#FFFBD0'); }
    },

    pond(x, w, h, m) { // seen from the bridge
      wash(x, w, h, [0, '#06403F'], [0.3, '#0E7A70'], [0.6, '#1AA08A'], [0.8, '#0C6A66'], [1, '#053A3C']);
      const rand = seeded(173);
      for (let i = 0; i < 70; i++) { const R = (8 + rand() * 20) * m; oval(x, rand() * w, rand() * h, R, R * 0.7, rand() * 3, ['rgb(4 56 58 / .3)', 'rgb(60 170 140 / .16)', 'rgb(120 200 160 / .1)'][i % 3]); } // stones on the bed
      glow(x, w * 0.5, h * 0.7, w * 0.8, [0, 'rgb(190 255 220 / .4)'], [1, 'rgb(190 255 220 / 0)']);
      x.lineJoin = 'round'; // light net on the bed
      for (let i = 0; i < 60; i++) { const px = rand() * w, py = rand() * h, R = (16 + rand() * 22) * m, n = 6, at = k => { const a = k * TAU / n + i, d = R * (0.7 + ((i * 7 + (k % n) * 13) % 10) / 16); return [px + Math.cos(a) * d, py + Math.sin(a) * d * 0.8]; }; x.beginPath(); for (let k = 0; k <= n; k++) { const p = at(k), q = at(k + 1), mid = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; if (k) x.quadraticCurveTo(...p, ...mid); else x.moveTo(...mid); } x.strokeStyle = 'rgb(200 255 230 / .12)'; x.lineWidth = 2.4 * m; x.stroke(); }
      const carp = (px, py, k, turn, base, patch, bend = 0.12) => { // head up, tail follows the bend
        const body = () => { x.beginPath(); x.moveTo(0, -0.5); x.bezierCurveTo(0.17, -0.47, 0.17, -0.1, 0.1 + bend * 0.4, 0.14); x.quadraticCurveTo(0.05 + bend, 0.32, bend * 1.6 + 0.02, 0.4); x.lineTo(bend * 1.6 - 0.02, 0.4); x.quadraticCurveTo(-0.05 + bend * 0.8, 0.3, -0.1 + bend * 0.3, 0.12); x.bezierCurveTo(-0.17, -0.1, -0.17, -0.47, 0, -0.5); x.closePath(); };
        const fins = fill => { x.fillStyle = fill; for (const side of [-1, 1]) { x.beginPath(); x.moveTo(side * 0.11, -0.22); x.quadraticCurveTo(side * 0.36, -0.22, side * 0.33, -0.02); x.quadraticCurveTo(side * 0.2, -0.08, side * 0.1, -0.12); x.closePath(); x.fill(); x.beginPath(); x.moveTo(side * 0.08 + bend * 0.4, 0.12); x.quadraticCurveTo(side * 0.22 + bend * 0.4, 0.14, side * 0.2 + bend * 0.5, 0.26); x.closePath(); x.fill(); } const t = bend * 1.6; x.beginPath(); x.moveTo(t, 0.36); x.bezierCurveTo(t + 0.06, 0.5, t + 0.26 + bend, 0.6, t + 0.2 + bend, 0.8); x.quadraticCurveTo(t + 0.08 + bend, 0.64, t + bend * 0.5, 0.58); x.quadraticCurveTo(t - 0.04, 0.7, t - 0.12, 0.82); x.bezierCurveTo(t - 0.2, 0.62, t - 0.05, 0.5, t, 0.36); x.fill(); };
        put(x, px + 9 * m, py + 15 * m, turn, k * m, () => { fins('rgb(2 40 44 / .3)'); body(); x.fillStyle = 'rgb(2 40 44 / .42)'; x.fill(); });
        put(x, px, py, turn, k * m, () => {
          fins(`${mix(base, '#FFFFFF', 0.4)}C8`); body(); x.fillStyle = slope(x, -0.17, 0, 0.17, 0, [0, mix(base, '#0A3040', 0.25)], [0.3, base], [0.5, mix(base, '#FFFFFF', 0.7)], [0.75, base], [1, mix(base, '#0A3040', 0.35)]); x.fill();
          x.save(); body(); x.clip();
          for (const [a, b, p, q] of patch[1]) oval(x, a, b, p, q, 0.3, patch[0]);
          x.strokeStyle = 'rgb(90 30 20 / .2)'; x.lineWidth = 0.008; for (let r = 0; r < 13; r++) for (let c = -3; c <= 3; c++) { x.beginPath(); x.arc(c * 0.05 + (r % 2) * 0.025 + bend * Math.max(0, r - 5) * 0.07, -0.26 + r * 0.048, 0.027, 0.3, 2.84); x.stroke(); }
          x.restore();
          for (const side of [-1, 1]) { circle(x, side * 0.095, -0.38, 0.02, '#14141E'); x.lineCap = 'round'; x.beginPath(); x.moveTo(side * 0.05, -0.47); x.quadraticCurveTo(side * 0.12, -0.52, side * 0.13, -0.57); x.strokeStyle = base; x.lineWidth = 0.014; x.stroke(); }
          x.beginPath(); x.moveTo(-0.02, -0.42); x.quadraticCurveTo(-0.07, -0.1, bend * 0.5 - 0.02, 0.2); x.strokeStyle = white(0.75); x.lineWidth = 0.03; x.stroke();
        });
      };
      const RED = ['#F0321E', [[0, -0.34, 0.1, 0.085], [0.05, -0.06, 0.12, 0.1], [0.03, 0.2, 0.1, 0.08]]], INK = ['#1E1A2E', [[0.07, -0.24, 0.07, 0.07], [-0.07, 0.0, 0.08, 0.06], [0.09, 0.14, 0.07, 0.07]]], SUN = ['#FFB01F', [[0, -0.3, 0.12, 0.12], [-0.03, 0.06, 0.1, 0.12]]], NONE = ['#FFFFFF', []];
      const ring = (px, py, R) => { for (const [k, o] of [[1, 0.35], [0.68, 0.5], [0.36, 0.65]]) { x.beginPath(); x.ellipse(px, py, R * k * m, R * k * 0.86 * m, 0, 0, TAU); x.strokeStyle = white(o); x.lineWidth = 1.5 * m; x.stroke(); } };
      carp(w * 0.15, h * 0.12, 104, 2.5, '#FFFFFF', RED, 0.16); carp(w * 0.87, h * 0.105, 96, -2.6, '#FF9A1F', NONE, -0.14);
      carp(w * 0.2, h * 0.722, 92, 1.25, '#FFB31F', SUN, 0.14); carp(w * 0.55, h * 0.735, 84, -1.35, '#FFFFFF', RED, -0.13); carp(w * 0.88, h * 0.71, 82, -0.95, '#F2442E', INK, 0.15);
      carp(w * 0.34, h * 0.955, 84, 1.8, '#FFFFFF', INK, 0.12); carp(w * 0.83, h * 0.965, 80, -1.7, '#FFFFFF', RED, -0.12);
      ring(w * 0.37, h * 0.7, 26); ring(w * 0.72, h * 0.762, 22); ring(w * 0.3, h * 0.2, 20);
      const pad = (px, py, R, turn, a, b) => put(x, px, py, 0, R * m, () => {
        circle(x, 0.12, 0.2, 1, 'rgb(2 36 40 / .45)'); x.rotate(turn);
        x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, 1, 0.16, TAU - 0.16); x.closePath(); x.fillStyle = ball(x, -0.2, -0.2, 0, 0, 1.05, [0, a], [1, b]); x.fill();
        for (let i = 1; i < 12; i++) { const t = 0.16 + i * 0.5; line(x, 'rgb(225 255 180 / .38)', 0.022, [0, 0], [Math.cos(t) * 0.88, Math.sin(t) * 0.88]); }
        x.beginPath(); x.arc(0, 0, 0.955, 0.2, TAU - 0.2); x.strokeStyle = 'rgb(225 255 170 / .55)'; x.lineWidth = 0.05; x.stroke();
      });
      const lily = (px, py, R) => put(x, px, py, 0, R * m, () => { circle(x, 0.1, 0.16, 0.85, 'rgb(2 36 40 / .4)'); for (const [n, l, a, b] of [[9, 1, '#FFB3D4', '#FF7FB4'], [8, 0.78, '#FFD9EA', '#FFA6CC'], [6, 0.5, '#FFFFFF', '#FFD9EA']]) for (let i = 0; i < n; i++) leaf(x, 0, 0, l, l * 0.6, (i + l * 0.5) * TAU / n, a, b); circle(x, 0, 0, 0.2, '#FFD23B'); circle(x, -0.04, -0.05, 0.1, '#FFF3A6'); });
      pad(w * -0.01, h * 0.012, 50, 0.9, '#6CC95A', '#1F8248'); pad(w * 0.99, h * 0.01, 56, 2.4, '#7DD260', '#24884A'); pad(w * 0.03, h * 0.2, 25, -0.6, '#8AD968', '#2F9650'); pad(w * 0.985, h * 0.205, 29, 3.4, '#6CC95A', '#1F8248'); pad(w * 0.37, h * -0.012, 24, 1.4, '#7DD260', '#24884A');
      pad(w * 0.02, h * 0.78, 34, -0.3, '#7DD260', '#24884A'); pad(w * 0.995, h * 0.785, 30, 2.7, '#8AD968', '#2F9650'); pad(w * 0.4, h * 0.772, 17, 0.5, '#6CC95A', '#1F8248'); pad(w * 0.03, h * 0.995, 44, -0.9, '#6CC95A', '#1F8248'); pad(w * 0.58, h * 1.005, 38, -1.8, '#7DD260', '#24884A'); pad(w * 1.0, h * 1.0, 36, 3.9, '#6CC95A', '#1F8248');
      lily(w * 0.92, h * 0.03, 23); lily(w * 0.05, h * 0.782, 19); lily(w * 0.1, h * 0.985, 20); 
      shade(x, w, h, '3 48 48', 0.28);
    },

    desert(x, w, h, m) {
      const ground = h * 0.755;
      wash(x, w, h, [0, '#1E0E5A'], [0.2, '#5A1F8E'], [0.42, '#C4358E'], [0.6, '#FF6B6E'], [0.72, '#FFC46A'], [0.755, '#FFE6A0'], [1, '#6A1E4A']);
      const rand = seeded(179);
      for (let i = 0; i < 90; i++) { const o = rand(); circle(x, rand() * w, o * h * 0.42, (0.4 + rand() * 1.3) * m, `rgb(255 245 235 / ${(1 - o) * (0.4 + rand() * 0.6)})`); }
      glow(x, w * 0.88, h * 0.066, 120 * m, [0, 'rgb(255 214 236 / .7)'], [1, 'rgb(255 160 220 / 0)']);
      circle(x, w * 0.88, h * 0.066, 31 * m, ball(x, w * 0.86, h * 0.057, w * 0.88, h * 0.066, 33 * m, [0, '#FFFFFF'], [0.7, '#FFEBDD'], [1, '#F5B8C4'])); for (const [a, b, r] of [[-0.03, 0.006, 7], [0.03, -0.012, 5], [0.02, 0.018, 8], [-0.012, -0.02, 4]]) circle(x, w * (0.88 + a), h * (0.066 + b), r * m, 'rgb(226 150 170 / .38)');
      glow(x, w * 0.36, h * 0.74, w * 0.6, [0, 'rgb(255 250 200 / .95)'], [1, 'rgb(255 200 120 / 0)']);
      const mesa = (cx, wide, top, a, b, stripe) => { const T = h * top, L = w * (cx - wide), R = w * (cx + wide), k = w * wide; x.save(); x.beginPath(); for (const p of [[L - k * 0.4, ground], [L - k * 0.08, T + (ground - T) * 0.45], [L, T + 3 * m], [L + k * 0.15, T], [R - k * 0.2, T + m], [R, T + 4 * m], [R + k * 0.1, T + (ground - T) * 0.5], [R + k * 0.45, ground]]) x.lineTo(...p); x.closePath(); x.fillStyle = a; x.fill(); x.clip(); poly(x, [[w * cx + k * 0.2, T - 2 * m], [R + k, T - 2 * m], [R + k, ground], [w * cx + k * 0.45, ground]], b); for (let i = 1; i < 5; i++) { x.fillStyle = stripe; x.fillRect(L - k, T + (ground - T) * i * 0.19, k * 4, 2.4 * m); } x.restore(); };
      mesa(0.68, 0.075, 0.69, '#E8607A', '#C2406E', 'rgb(255 190 150 / .35)'); mesa(0.12, 0.16, 0.672, '#C93E68', '#9A2560', 'rgb(255 170 140 / .35)'); mesa(0.93, 0.13, 0.678, '#B8326A', '#8A1E5A', 'rgb(255 160 140 / .32)');
      const dune = (base, amp, phase, a, b) => { x.beginPath(); x.moveTo(0, h); for (let i = 0; i <= 60; i++) { const p = i / 60; x.lineTo(w * p, h * base - (Math.sin(p * 4.5 + phase) + 0.4 * Math.sin(p * 9 + phase * 1.7)) * amp * m); } x.lineTo(w, h); x.closePath(); x.fillStyle = slope(x, 0, h * base - amp * 1.5 * m, 0, h * base + 60 * m, [0, a], [1, b]); x.fill(); };
      dune(0.762, 5, 1, '#FFB36A', '#D9566A'); dune(0.785, 8, 3.5, '#F5806A', '#A8356E');
      const saguaro = (px, py, tall, flowers) => put(x, px, py, 0, tall * m, () => { // lit from the low sun on the left
        x.lineCap = x.lineJoin = 'round';
        const arms = new Path2D('M0 0L0-.9M0-.32C-.24-.32-.26-.36-.26-.62M0-.22C.24-.22.25-.28.25-.74');
        for (const [dx, color, width] of [[0.012, '#2A0E3E', 0.2], [0, '#1F7A5A', 0.17], [-0.028, '#4FC07A', 0.09], [-0.05, '#C9F29A', 0.022]]) { x.save(); x.translate(dx, 0); x.strokeStyle = color; x.lineWidth = width; x.stroke(arms); x.restore(); }
        x.setLineDash([0.012, 0.06]); for (const dx of [-0.02, 0.035]) { x.save(); x.translate(dx, 0); x.strokeStyle = '#FFF6D0'; x.lineWidth = 0.026; x.stroke(arms); x.restore(); } x.setLineDash([]);
        if (flowers) for (const [a, b] of [[0, -0.99], [-0.26, -0.71], [0.25, -0.83]]) for (let i = 0; i < 6; i++) { if (!i) circle(x, a, b, 0.045, '#FFE24A'); else oval(x, a + Math.cos(i * 1.257) * 0.045, b + Math.sin(i * 1.257) * 0.035, 0.036, 0.03, 0, i % 2 ? '#FF5FA8' : '#FFA0CC'); }
      });
      saguaro(w * 0.24, h * 0.783, 88, true); saguaro(w * 0.89, h * 0.79, 98, true); saguaro(w * 0.52, h * 0.772, 38); saguaro(w * 0.05, h * 0.776, 46); saguaro(w * 0.7, h * 0.774, 30);
      dune(0.955, 9, 0.8, '#C2407A', '#5A1650');
      const pear = (px, py, R, turn, n) => { // prickly pear in bloom
        const paddle = (a, b, k, t) => put(x, a, b, t, k, () => { x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(-0.7, -0.25, -0.62, -1.25, 0, -1.25); x.bezierCurveTo(0.62, -1.25, 0.7, -0.25, 0, 0); x.closePath(); x.fillStyle = ball(x, -0.2, -0.85, 0, -0.65, 0.85, [0, '#8BE08A'], [0.45, '#33A56E'], [1, '#0E5A56']); x.fill(); x.strokeStyle = 'rgb(210 255 190 / .45)'; x.lineWidth = 0.05; x.stroke(); for (const [c, d] of [[0, -0.3], [-0.2, -0.55], [0.2, -0.55], [0, -0.75], [-0.22, -0.95], [0.22, -0.95]]) for (let i = 0; i < 4; i++) line(x, '#FFF6D0', 0.03, [c, d], [c + Math.cos(i * 1.6 + 0.7) * 0.09, d + Math.sin(i * 1.6 + 0.7) * 0.09]); for (const q of n > 1 ? [-0.35, 0.3] : [0]) for (let i = 0; i < 6; i++) oval(x, q + Math.cos(i * 1.05) * 0.11, -1.24 + Math.abs(q) * 0.3 + Math.sin(i * 1.05) * 0.09, 0.09, 0.08, 0, i % 2 ? '#FF4F9A' : '#FF9ACB'); });
        paddle(px - R * 0.4, py - R * 0.85, R * 0.72, turn - 0.6); paddle(px + R * 0.42, py - R * 0.8, R * 0.66, turn + 0.65); paddle(px, py, R, turn);
      };
      pear(w * 0.03, h * 1.0, 33 * m, 0.1, 2); pear(w * 0.345, h * 1.012, 21 * m, 0, 1); pear(w * 0.66, h * 1.012, 23 * m, 0.1, 1); pear(w * 0.98, h * 1.0, 35 * m, -0.1, 2);
      for (const [a, b, l] of [[0.1, 0.19, 90], [0.24, 0.215, 60], [0.92, 0.2, 80]]) { oval(x, w * a, h * b, l * m, 3.5 * m, 0, 'rgb(255 130 190 / .4)'); oval(x, w * a + 14 * m, h * b + 5 * m, l * 0.6 * m, 2 * m, 0, 'rgb(255 180 200 / .4)'); }
      x.lineCap = 'round'; line(x, white(0.7), 1.5 * m, [w * 0.1, h * 0.055], [w * 0.2, h * 0.03]); line(x, white(0.25), 1.2 * m, [w * 0.2, h * 0.03], [w * 0.28, h * 0.01]); circle(x, w * 0.1, h * 0.055, 2.2 * m, '#FFFFFF');
    },

    rain(x, w, h, m) {
      wash(x, w, h, [0, '#06382E'], [0.25, '#0E6A4A'], [0.5, '#3FB070'], [0.7, '#C2F0B0'], [0.78, '#2F9A62'], [1, '#04302A']);
      const rand = seeded(181);
      glow(x, w * 0.5, h * 0.67, w * 0.8, [0, 'rgb(240 255 214 / .85)'], [1, 'rgb(220 255 210 / 0)']);
      for (let i = 0; i < 9; i++) { const px = w * (i + rand()) / 9, k = (6 + rand() * 9) * m; poly(x, [[px - k * 0.6, 0], [px + k * 0.6, 0], [px + k * 0.7, h * 0.7], [px + k * 1.8, h * 0.77], [px - k * 1.8, h * 0.77], [px - k * 0.7, h * 0.7]], i % 2 ? '#5CB886' : '#4AA678'); }
      mist(x, w, h * 0.7, h * 0.08, '225 255 220', 0.65);
      for (const [px, k] of [[0.3, 13], [0.8, 17]]) poly(x, [[w * px - k * m, 0], [w * px + k * m, 0], [w * px + k * 1.1 * m, h * 0.71], [w * px + k * 3 * m, h * 0.78], [w * px - k * 3 * m, h * 0.78], [w * px - k * 1.1 * m, h * 0.71]], '#1C6A50');
      hills(x, w, h, h * 0.768, 3, '#2C8E5A', 3);
      for (let i = 0; i < 12; i++) frond(x, w * (i + rand()) / 12, h * 0.79, (44 + rand() * 30) * m, (rand() - 0.5) * 1.3, (rand() - 0.5) * 0.8, i % 2 ? '#1F8A54' : '#2FA562', i % 2 ? '#14683F' : '#1E7E4C', 10);
      x.fillStyle = vertical(x, h, [0.785, '#7ADCA8'], [0.82, '#1E8A72'], [1, '#063C3C']); x.fillRect(0, h * 0.786, w, h);
      for (let i = 0; i < 18; i++) { const t = rand(), R = (8 + t * 20) * m; for (const k of [1, 0.55]) { x.beginPath(); x.ellipse(rand() * w, h * (0.795 + t * 0.2), R * k, R * k * 0.24, 0, 0, TAU); x.strokeStyle = white(0.4); x.lineWidth = 1.2 * m; x.stroke(); } }
      const bird = (px, py, k, flip) => put(x, px, py, 0, k * m / 100, () => { // toucan
        x.scale(flip, 1); shape(x, 'M-34 66L-50 118L-34 122L-18 74Z', '#14121F');
        shape(x, 'M-6-40C-34-34-48 6-40 44C-34 74-10 82 8 66C30 46 32 10 26-14C22-34 10-44-6-40Z', slope(x, -40, 0, 30, 0, [0, '#3A3A5E'], [0.4, '#1A1828'], [1, '#0C0A16']));
        shape(x, 'M6-26C26-28 34-10 30 10C26 28 12 32 4 22C-6 8-6-20 6-26Z', '#FFF9E0'); shape(x, 'M4 22C12 32 26 28 30 10C31 26 24 40 10 38C4 36 2 28 4 22Z', '#F0402E');
        shape(x, 'M16-38C40-54 74-46 84-18C86-10 82-8 80-14C66-24 40-18 20-16Z', slope(x, 16, -40, 84, -14, [0, '#FFD23B'], [0.5, '#FF8A14'], [0.85, '#F03A2E'], [1, '#1A1020'])); curve(x, 'rgb(120 40 0 / .5)', 1.6, 'M20-26C44-32 66-28 80-16'); curve(x, white(0.7), 3, 'M28-40C46-46 62-40 70-30');
        circle(x, 10, -28, 8.5, '#2BB5F5'); circle(x, 11, -28, 5, '#0C0A16'); circle(x, 9, -30, 1.8, '#FFFFFF'); curve(x, '#7A7AA8', 2.4, 'M-34 6C-30 30-20 46-6 54M-30-6C-26 14-16 30-4 38');
      });
      const wide = (px, py, l, a, t) => leaf(x, px, py, l * m, a * m, t, '#3FBE62', '#157A46', 'rgb(205 255 170 / .5)');
      const slit = (px, py, l, t, a = '#2FAE5C', b = '#0F6A40') => put(x, px, py, t, l * m, () => { // monstera
        for (const [side, fill] of [[-1, a], [1, b]]) { const p = new Path2D(); p.moveTo(0, 0); p.bezierCurveTo(side * 0.3, 0.12, side * 0.55, -0.02, side * 0.52, -0.22); p.lineTo(side * 0.2, -0.26); p.lineTo(side * 0.55, -0.32); p.quadraticCurveTo(side * 0.58, -0.42, side * 0.52, -0.52); p.lineTo(side * 0.17, -0.46); p.lineTo(side * 0.49, -0.6); p.quadraticCurveTo(side * 0.46, -0.7, side * 0.37, -0.78); p.lineTo(side * 0.13, -0.64); p.lineTo(side * 0.31, -0.84); p.quadraticCurveTo(side * 0.16, -0.98, 0, -1.04); p.closePath(); x.fillStyle = fill; x.fill(p); }
        x.lineCap = 'round'; line(x, 'rgb(205 255 170 / .6)', 0.02, [0, 0], [0, -0.98]); for (const y of [-0.12, -0.36, -0.55, -0.72]) for (const side of [-1, 1]) line(x, 'rgb(205 255 170 / .4)', 0.012, [0, y], [side * 0.36 * (1 + y * 0.4), y - 0.06]);
      });
      put(x, w * 0.72, h * 0.765, 0, 1, () => { wide(-10 * m, 8 * m, 124, 66, 1.42); wide(-14 * m, 10 * m, 104, 54, -1.35); }); // the lookout
      put(x, w * 0.75, h * 0.716, 0, 52 * m, () => { x.lineCap = 'round'; for (const k of [-1, 1]) { for (const [color, width] of [['#0B4A2A', 0.27], ['#4FD860', 0.19]]) curve(x, color, width, `M${k * 0.36} .42C${k * 0.76} .1 ${k * 0.8} .5 ${k * 0.52} .56`); for (const a of [-0.13, 0, 0.13]) circle(x, k * 0.52 + a, 0.62, 0.07, '#FF8A14'); } });
      put(x, w * 0.75 - 29 * m, h * 0.716 - 29 * m, 0, 1, () => frog(x, [[0, 0]], palette(['#35C24A'])[0], 58 * m));
      slit(w * 0.02, h * 0.8, 96, 0.55); slit(w * 0.15, h * 0.805, 74, 0.25, '#4CC66C', '#1B7E4A'); slit(w * 1.0, h * 0.82, 72, -0.45);
      const helic = (px, py, k, flip) => put(x, px, py, flip * 0.12, k * m, () => { x.lineCap = 'round'; line(x, '#1B7E4A', 0.06, [0, 0.4], [0, -0.9]); for (let i = 0; i < 5; i++) { const y = 0.05 - i * 0.2, side = i % 2 ? 1 : -1, l = 0.52 - i * 0.05; shape(x, `M0 ${y + 0.07}C${side * l * 0.5} ${y + 0.08} ${side * l * 0.8} ${y - 0.12} ${side * l} ${y - 0.3}C${side * l * 0.5} ${y - 0.2} ${side * l * 0.2} ${y - 0.12} 0 ${y - 0.1}Z`, i % 2 ? '#F0322E' : '#FF5A3B'); curve(x, '#FFD23B', 0.035, `M${side * 0.05} ${y - 0.09}C${side * l * 0.25} ${y - 0.12} ${side * l * 0.6} ${y - 0.2} ${side * l} ${y - 0.3}`); } });
      helic(w * 0.4, h * 0.765, 62, 1); helic(w * 0.33, h * 0.775, 42, -1);
      shade(x, w, h, '3 44 36', 0.45);
      x.lineCap = 'round'; curve(x, '#3A2A1C', 9 * m, `M${-6 * m} ${h * 0.175}C${w * 0.1} ${h * 0.15} ${w * 0.16} ${h * 0.168} ${w * 0.29} ${h * 0.15}`); curve(x, '#7A5A34', 3 * m, `M${-6 * m} ${h * 0.172}C${w * 0.1} ${h * 0.147} ${w * 0.16} ${h * 0.165} ${w * 0.28} ${h * 0.148}`);
      bird(w * 0.12, h * 0.108, 74, 1);
      for (const [px, py, l, t] of [[-0.02, -0.02, 118, 2.5], [0.2, -0.04, 82, 3.0], [1.03, -0.02, 146, -2.35], [0.83, -0.05, 100, -2.9], [1.04, 0.12, 104, -1.75]]) slit(w * px, h * py, l, t);
      for (const [px, l] of [[0.36, 0.07], [0.7, 0.1], [0.62, 0.045]]) { curve(x, '#1B7E4A', 2.4 * m, `M${w * px} 0Q${w * (px + 0.02)} ${h * l * 0.5} ${w * px} ${h * l}`); for (let i = 1; i < 5; i++) leaf(x, w * px + 2 * m, h * l * i / 4, 15 * m, 11 * m, i % 2 ? 2 : -2, '#4CC66C', '#1B7E4A'); }
      for (const [px, l, a, t] of [[0.02, 120, 60, 0.75], [0.3, 78, 42, -0.5], [0.42, 70, 40, 0.6], [0.66, 80, 44, -0.4], [0.98, 124, 62, -0.7]]) wide(w * px, h * 1.02, l * 0.75, a * 0.8, t);
      x.lineCap = 'round'; for (let i = 0; i < 90; i++) { const px = rand() * w * 1.1, py = rand() * h, l = (10 + rand() * 22) * m; line(x, `rgb(225 255 245 / ${0.12 + rand() * 0.25})`, 1.1 * m, [px, py], [px - l * 0.16, py + l]); }
      for (const [px, py, R] of [[0.9, 0.06, 6], [0.95, 0.1, 4.5], [0.04, 0.045, 5]]) dropOn(x, w * px, h * py, R * m, '4 50 30');
    },
  };

  // ---------- Worlds ----------

  const VIVID = ['#EC1440', '#FF6E0C', '#FFDC1E', '#35BC3C', '#1E8CF5', '#8640EE', '#FF58BE']; // orange leans to red and yellow to lemon, so they stay apart
  WORLDS.push(
    { name: 'Rừng Trúc Xanh', body: bamboo, paint: palette(VIVID), scene: SCENERY.grove, deep: '#0E3E22',
      tray: ['#D8B65C', '#10361F', '#0A2515', '#1B4C2C'], drop: 'shard', mote: 'petal', tone: ['triangle', 330, SAKURA] },
    { name: 'Rừng Hổ Phách', body: amber, paint: palette(['#E8182E', '#FF700C', '#FFD61A', '#45B52E', '#1E88EE', '#8A44E6', '#FF56A6'], '#2A0800'), scene: SCENERY.resin, deep: '#3E1606',
      tray: ['#E08A2A', '#3A1408', '#280C04', '#55220F'], drop: 'shard', mote: 'ember', tone: ['triangle', 262, MINOR] },
    { name: 'Vườn Bọ Rùa', body: ladybird, paint: palette(VIVID), scene: SCENERY.meadow, deep: '#0F4420',
      tray: ['#A6D94A', '#12401E', '#0A2C14', '#1E5A2C'], drop: 'ball', mote: 'spark', tone: ['triangle', 523, MAJOR] },
    { name: 'Thung Lũng Bướm', body: butterfly, paint: palette(VIVID, '#1A0636'), scene: SCENERY.valley, deep: '#3A1A66',
      tray: ['#F2B8E6', '#3A1A66', '#2A114E', '#532A86'], drop: 'flake', mote: 'petal', tone: ['sine', 587, MAJOR] },
    { name: 'Vịnh Ngọc Trai', body: scallop, paint: palette(['#F52C50', '#FF741A', '#FFDA2A', '#2FBF6E', '#1E94F5', '#9450F0', '#FF62C4'], '#1A0A3A'), scene: SCENERY.bay, deep: '#0A4A72',
      tray: ['#FFE9D6', '#0C4470', '#083254', '#165C92'], drop: 'ball', mote: 'bubble', tone: ['sine', 494, MAJOR] },
    { name: 'Đầm Sen Sớm', body: dew, paint: palette(VIVID, '#06202E'), scene: SCENERY.lotus, deep: '#163A56',
      tray: ['#F7B7B0', '#1A3A5C', '#112844', '#2A5278'], drop: 'ball', mote: 'petal', tone: ['sine', 349, SAKURA] },
    { name: 'Đồng Hướng Dương', body: sunflower, paint: palette(VIVID), scene: SCENERY.field, deep: '#12386E',
      tray: ['#FFC93B', '#143C74', '#0D2B58', '#20539A'], drop: 'flake', mote: 'spark', tone: ['triangle', 440, MAJOR] },
    { name: 'Thảo Nguyên Nắng', body: fur, paint: palette(['#E81E38', '#FF6A10', '#FFDC1E', '#46B83C', '#2189F0', '#8C48E8', '#FF5CB6'], '#200810'), scene: SCENERY.savanna, deep: '#5A1A10',
      tray: ['#FFB03B', '#4A1414', '#340B0D', '#662220'], drop: 'ball', mote: 'ember', tone: ['triangle', 196, BLUES] },
    { name: 'Vườn Chim Công', body: plume, paint: palette(['#EA1640', '#FF6C10', '#FFDA1C', '#2FB84A', '#1E86F5', '#8C42EE', '#FF52B8'], '#060A30'), scene: SCENERY.plumage, deep: '#0A2A4E',
      tray: ['#D9A93B', '#0B2350', '#07173A', '#163670'], drop: 'shard', mote: 'spark', tone: ['sine', 330, MINOR] },
    { name: 'Hồ Cá Koi', body: koi, paint: palette(['#EE1E32', '#FF7010', '#FFD81E', '#3CBB4A', '#1E8CF0', '#8E48EA', '#FF5CAE'], '#061A24'), scene: SCENERY.pond, deep: '#06352F',
      tray: ['#9FD8C0', '#07352F', '#042521', '#0E4C43'], drop: 'ball', mote: 'bubble', tone: ['triangle', 370, SAKURA] },
    { name: 'Sa Mạc Nở Hoa', body: cactus, paint: palette(['#E8123E', '#FF6E0A', '#FFDC1A', '#34B04A', '#1E86F0', '#8640EE', '#FF56BA'], '#160430'), scene: SCENERY.desert, deep: '#4A124E',
      tray: ['#FF9A7A', '#3C1250', '#2A0A3A', '#571F70'], drop: 'shard', mote: 'spark', tone: ['triangle', 220, BLUES] },
    { name: 'Rừng Mưa Ếch Ộp', body: frog, paint: palette(['#F81C3A', '#FF780A', '#FFD814', '#3CC43A', '#1890FF', '#9448F5', '#FF55B4'], '#04141E'), scene: SCENERY.rain, deep: '#063A2A',
      tray: ['#5BC98A', '#08382A', '#05271D', '#10503C'], drop: 'ball', mote: 'bubble', tone: ['square', 247, MAJOR] },
  );
}
