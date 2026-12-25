// Pack "cosmos": space, science fiction, fantasy and adventure.
'use strict';
{
  // ---------- Small tools shared by the pack ----------
  const TAU = Math.PI * 2, GOLD = ['#FFF2B8', '#EDB23A', '#7E4A0C'];
  const stops = (g, list) => { list.forEach(([at, c]) => g.addColorStop(at, c)); return g; };
  const slope = (x, a, b, c, d, ...list) => stops(x.createLinearGradient(a, b, c, d), list);
  const orb = (x, cx, cy, r, ...list) => stops(x.createRadialGradient(cx - r * 0.35, cy - r * 0.45, r * 0.04, cx, cy, r * 1.04), list); // lit from the upper left
  const box = (x, a, b, w, h, r, fill) => { x.beginPath(); x.roundRect(a, b, w, h, r); x.fillStyle = fill; x.fill(); };
  const oval = (x, cx, cy, a, b, turn, fill) => { x.beginPath(); x.ellipse(cx, cy, a, b, turn, 0, TAU); x.fillStyle = fill; x.fill(); };
  const line = (x, pts, color, width) => { x.beginPath(); pts.forEach(p => x.lineTo(...p)); x.strokeStyle = color; x.lineWidth = width; x.stroke(); };
  const sky = (x, w, h, ...list) => { x.fillStyle = vertical(x, h, ...list); x.fillRect(0, 0, w, h); };
  const stars = (x, w, h, m, n, seed, low = 0.7, tint = '255 255 255') => { const rand = seeded(seed); for (let i = 0; i < n; i++) circle(x, rand() * w, rand() * h * low, (0.4 + rand() * 1.2) * m, `rgb(${tint} / ${0.25 + rand() * 0.65})`); };
  const band = (x, cells, s, a, b, R, fill, dy = 0) => { // the strip between two outlines of the piece
    const p = new Path2D(); p.addPath(outline(cells, s, a * s, R * s, dy)); p.addPath(outline(cells, s, b * s, Math.max(0.02, R - b + a) * s, dy)); x.fillStyle = fill; x.fill(p, 'evenodd');
  };
  const seams = (x, cells, s, color, width, dx = 0) => { // lines where two cells of a piece meet
    x.strokeStyle = color; x.lineWidth = Math.max(1, s * width); x.beginPath();
    for (const [r, c] of cells) {
      if (neighbour(cells, r, c + 1)) { x.moveTo((c + 1 + dx) * s, r * s); x.lineTo((c + 1 + dx) * s, (r + 1) * s); }
      if (neighbour(cells, r + 1, c)) { x.moveTo(c * s, (r + 1 + dx) * s); x.lineTo((c + 1) * s, (r + 1 + dx) * s); }
    }
    x.stroke();
  };
  const sparkle = (x, cx, cy, r, fill = '#FFFFFF') => poly(x, Array.from({ length: 8 }, (_, i) => { const d = i % 2 ? r * 0.2 : r, a = i * Math.PI / 4; return [cx + Math.sin(a) * d, cy - Math.cos(a) * d]; }), fill);

  // ---------- 1. Little planets, a different kind for each colour ----------

  function globe(x, cx, cy, R, [light, face, edge, kind], land = mix(light, '#FFFFFF', 0.2)) {
    const pale = mix(light, '#FFFFFF', 0.45), dim = mix(face, edge, 0.55), ringed = kind === 2 || kind === 5;
    x.save(); x.translate(cx, cy); x.scale(R, R);
    const hoop = (from, to) => {
      if (!ringed) return;
      x.save(); x.rotate(-0.34);
      for (const [k, color, width] of [[1.48, dim, 0.3], [1.52, pale, 0.15], [1.33, light, 0.09]]) { x.beginPath(); x.ellipse(0, 0, k, k * 0.3, 0, from, to); x.strokeStyle = color; x.lineWidth = width; x.stroke(); }
      x.restore();
    };
    hoop(Math.PI, TAU);
    x.save(); x.beginPath(); x.arc(0, 0, 1, 0, TAU); x.clip();
    x.fillStyle = face; x.fillRect(-1, -1, 2, 2);
    const stripes = list => { x.save(); x.rotate(-0.34); for (const [y, t, color] of list) oval(x, 0, y - 0.6, 1.5, 0.6 + t, 0, color); x.restore(); };
    if (kind === 1) { stripes([[0.95, 0.1, dim], [0.7, 0.1, light], [0.42, 0.1, dim], [0.2, 0.08, pale], [-0.05, 0.05, face], [-0.35, 0.06, light], [-0.6, 0.06, dim]]); oval(x, 0.3, 0.3, 0.27, 0.16, -0.34, '#FFFFFF'); oval(x, 0.3, 0.3, 0.19, 0.1, -0.34, dim); }
    else if (kind === 2) stripes([[0.8, 0.1, dim], [0.5, 0.1, face], [0.22, 0.06, light], [-0.1, 0.06, face], [-0.4, 0.06, light]]);
    else if (kind === 5) stripes([[0.85, 0.1, light], [0.55, 0.1, face], [0.3, 0.06, pale], [0.1, 0.06, face], [-0.35, 0.06, dim]]);
    else if (kind === 3) {
      for (const [a, b, c, d, t] of [[-0.45, -0.3, 0.5, 0.32, 0.5], [-0.15, 0.05, 0.3, 0.3, 0], [0.55, 0.3, 0.42, 0.26, -0.6], [-0.5, 0.7, 0.4, 0.2, 0.3], [0.45, -0.6, 0.35, 0.18, 0.3]]) oval(x, a, b, c, d, t, land);
      for (const [a, b, c] of [[0.35, -0.12, 0.5], [-0.4, 0.38, 0.42], [0.1, 0.78, 0.4]]) oval(x, a, b, c, 0.085, -0.25, 'rgb(255 255 255 / .92)');
    } else if (kind === 4) {
      oval(x, 0.05, -1, 0.75, 0.32, 0, '#FFFFFF'); oval(x, 0, 1.02, 0.6, 0.24, 0, '#FFFFFF');
      x.lineCap = 'round';
      for (const [y, a, b, wide] of [[-0.35, -0.7, 0.35, 0.13], [0.05, -0.2, 0.85, 0.16], [0.4, -0.75, 0.2, 0.12]]) { x.beginPath(); x.moveTo(a, y + 0.1); x.quadraticCurveTo((a + b) / 2, y - 0.16, b, y - 0.06); x.strokeStyle = pale; x.lineWidth = wide; x.stroke(); }
    } else if (kind === 6) {
      x.strokeStyle = pale; x.lineWidth = 0.15; x.lineCap = 'round'; x.beginPath();
      for (let i = 0; i < 30; i++) { const a = i * 0.33, d = 0.05 + i * 0.03; x.lineTo(0.12 + Math.cos(a) * d, 0.08 + Math.sin(a) * d * 0.8); } x.stroke();
    } else {
      for (const [a, b, r] of [[-0.32, 0.1, 0.27], [0.42, -0.35, 0.2], [0.34, 0.45, 0.24], [-0.2, -0.62, 0.15], [-0.35, 0.72, 0.15], [0.75, 0.08, 0.13]]) { circle(x, a, b + 0.045, r, light); circle(x, a, b, r, dim); circle(x, a + 0.03, b + 0.05, r * 0.72, mix(dim, face, 0.45)); }
    }
    x.fillStyle = orb(x, 0, 0, 1, [0, 'rgb(255 255 255 / .75)'], [0.22, 'rgb(255 255 255 / .22)'], [0.5, 'rgb(255 255 255 / 0)'], [0.72, `${edge}30`], [1, `${edge}F0`]);
    x.fillRect(-1, -1, 2, 2);
    x.beginPath(); x.arc(0, 0, 0.94, 0.1, 1.7); x.strokeStyle = `${pale}B0`; x.lineWidth = 0.07; x.stroke();
    oval(x, -0.42, -0.5, 0.2, 0.1, -0.75, 'rgb(255 255 255 / .9)');
    x.restore();
    hoop(0, Math.PI);
    x.restore();
  }

  function planet(x, cells, paint, s) {
    const [light, face, edge, kind] = paint, rand = seeded(kind * 37 + 11), specks = Array.from({ length: 7 }, () => [rand(), rand(), rand()]);
    solid(x, cells, [light, mix(face, '#120538', 0.62), mix(edge, '#120538', 0.4)], s, { inset: 0.03, R: 0.3, thick: 0.09, shine: 0.45 }, () => {
      for (const [r, c] of cells) {
        glow(x, (c + 0.5) * s, (r + 0.5) * s, s * 0.66, [0, '#FFFFFF'], [0.55, light], [0.68, `${face}E0`], [1, `${face}00`]);
        for (const [a, b, k] of specks) circle(x, (c + a) * s, (r + b) * s, s * (0.012 + k * 0.02), 'rgb(255 255 255 / .85)');
      }
    });
    for (const [r, c] of cells) globe(x, (c + 0.5) * s, (r + 0.47) * s, s * (kind === 2 || kind === 5 ? 0.3 : 0.36), paint);
  }

  function planetGarden(x, w, h, m) { // planets grow on stalks in an alien garden
    sky(x, w, h, [0, '#1A0B4A'], [0.35, '#4B1C96'], [0.62, '#B9389F'], [0.76, '#FF8F6E'], [1, '#FFC56E']);
    glow(x, w * 0.2, h * 0.02, w * 0.6, [0, 'rgb(40 120 255 / .55)'], [1, 'rgb(40 120 255 / 0)']);
    glow(x, w * 0.75, h * 0.2, w * 0.6, [0, 'rgb(255 70 200 / .4)'], [1, 'rgb(255 70 200 / 0)']);
    stars(x, w, h, m, 110, 5, 0.6);
    const [red, orange, gold, green, blue, violet, pink] = palette(['#FF3D55', '#FF8A2A', '#FFC72E', '#2FCB6A', '#2C97FF', '#9450FF', '#FF55B8'], '#1A0440');
    globe(x, w * 0.93, h * 0.055, 52 * m, violet); globe(x, w * 0.09, h * 0.165, 19 * m, orange); globe(x, w * 0.07, h * 0.045, 8 * m, blue);
    hills(x, w, h, h * 0.77, 2, '#A3328F', 2);
    const rand = seeded(9);
    for (let i = 0; i < 9; i++) { const px = w * (i / 8), t = (22 + rand() * 40) * m; poly(x, [[px - 20 * m, h * 0.8], [px - 5 * m, h * 0.785 - t], [px + 5 * m, h * 0.78 - t], [px + 18 * m, h * 0.8]], '#7A2487'); }
    hills(x, w, h, h * 0.81, 3, '#5A1A7C', 5);
    [[0.07, 0.735, 21, green, 1], [0.24, 0.715, 17, pink, -1], [0.4, 0.75, 14, blue, 1], [0.57, 0.712, 19, gold, -1], [0.75, 0.745, 17, red, 1], [0.92, 0.718, 23, blue, -1], [0.335, 0.945, 15, orange, 1], [0.655, 0.93, 16, violet, 1]].forEach(([a, b, R, paint, side]) => {
      const px = a * w, py = b * h, foot = py + 130 * m;
      for (const [color, wide] of [['#0B4A50', 7], ['#2CC48C', 4]]) { x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + side * 16 * m, py + 60 * m, px, foot); x.strokeStyle = color; x.lineWidth = wide * m; x.stroke(); }
      for (const k of [-1, 1]) { x.save(); x.translate(px + side * 7 * m, py + (46 + k * 6) * m); x.rotate(k * 0.95 - Math.PI / 2); x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(13 * m, -9 * m, 27 * m, 0); x.quadraticCurveTo(13 * m, 9 * m, 0, 0); x.fillStyle = k < 0 ? '#3FE0A0' : '#1C9E7C'; x.fill(); x.restore(); }
      glow(x, px, py, R * 2.4 * m, [0.3, `${paint[1]}90`], [1, `${paint[1]}00`]);
      globe(x, px, py, R * m, paint);
    });
    hills(x, w, h, h * 0.965, 3, '#2E0C56', 8);
  }

  // ---------- 2. Astronaut helmets: white shell, coloured mirror visor ----------

  function helmet(x, cells, paint, s) {
    const [light, face, edge] = paint;
    solid(x, cells, ['#FFFFFF', mix('#E4EAF6', face, 0.2), mix(mix('#6F7CA6', edge, 0.3), face, 0.5)], s, { inset: 0.025, R: 0.36, thick: 0.1, shine: 0.95 }, () => {
      for (const [r, c] of cells) glow(x, (c + 0.45) * s, (r + 0.3) * s, s * 0.7, [0, '#FFFFFF'], [0.45, 'rgb(255 255 255 / .45)'], [1, 'rgb(255 255 255 / 0)']);
      seams(x, cells, s, mix('#8E9ABF', face, 0.3), 0.035); seams(x, cells, s, '#FFFFFF', 0.02, 0.025);
    });
    for (const [r, c] of cells) {
      x.save(); x.translate(c * s, r * s - s * 0.03); x.scale(s, s);
      for (const a of [0.09, 0.91]) { box(x, a - 0.05, 0.27, 0.1, 0.32, 0.05, '#7D8AB4'); box(x, a - 0.04, 0.28, 0.08, 0.26, 0.04, face); } // ear pieces
      for (const a of [0.4, 0.5, 0.6]) box(x, a - 0.03, 0.835, 0.06, 0.055, 0.025, '#7D8AB4'); // air vents
      box(x, 0.115, 0.09, 0.77, 0.72, 0.31, mix('#98A4C6', face, 0.35));
      box(x, 0.13, 0.105, 0.74, 0.69, 0.3, edge);
      x.beginPath(); x.roundRect(0.155, 0.13, 0.69, 0.64, 0.275); x.clip();
      x.fillStyle = slope(x, 0.2, 0.1, 0.75, 0.85, [0, light], [0.3, face], [0.75, mix(face, edge, 0.3)], [1, mix(face, edge, 0.7)]); x.fillRect(0, 0, 1, 1);
      oval(x, 0.42, 0.93, 0.6, 0.34, 0.12, `${mix(light, '#FFFFFF', 0.4)}D0`); // the moon mirrored in the visor
      oval(x, 0.42, 0.99, 0.6, 0.34, 0.12, mix(face, '#FFFFFF', 0.12)); oval(x, 0.36, 0.7, 0.07, 0.02, 0.1, `${edge}90`); oval(x, 0.6, 0.725, 0.09, 0.025, 0.1, `${edge}90`);
      circle(x, 0.7, 0.31, 0.12, 'rgb(255 255 255 / .22)'); sparkle(x, 0.7, 0.31, 0.12);
      x.beginPath(); x.moveTo(0.2, 0.48); x.quadraticCurveTo(0.2, 0.19, 0.48, 0.175); x.quadraticCurveTo(0.3, 0.26, 0.28, 0.48); x.closePath(); x.fillStyle = 'rgb(255 255 255 / .88)'; x.fill();
      circle(x, 0.24, 0.56, 0.032, 'rgb(255 255 255 / .8)');
      x.restore();
    }
  }

  function moonBase(x, w, h, m) {
    sky(x, w, h, [0, '#040A26'], [0.5, '#0C2358'], [0.75, '#2C5BA0'], [1, '#6D93C6']);
    stars(x, w, h, m, 150, 19, 0.72);
    glow(x, w * 0.13, h * 0.095, 130 * m, [0.3, 'rgb(70 170 255 / .6)'], [1, 'rgb(70 170 255 / 0)']);
    globe(x, w * 0.1, h * 0.095, 60 * m, ['#A8E4FF', '#1C7FE8', '#04184E', 3], '#3FBF6B');
    glow(x, w * 0.93, h * 0.03, 90 * m, [0, '#FFFFFF'], [0.12, 'rgb(255 250 220 / .9)'], [0.3, 'rgb(255 230 160 / .35)'], [1, 'rgb(255 230 160 / 0)']); sparkle(x, w * 0.93, h * 0.03, 34 * m, 'rgb(255 255 255 / .8)');
    hills(x, w, h, h * 0.76, 2, '#7F93BE', 1);
    hills(x, w, h, h * 0.785, 3, '#A9B8D8', 4);
    const base = h * 0.785;
    const dome = (cx, R) => {
      x.save(); x.beginPath(); x.arc(cx, base, R, Math.PI, 0); x.closePath(); x.fillStyle = orb(x, cx, base, R, [0, '#FFFFFF'], [0.5, '#C9D7F2'], [1, '#5B6FA6']); x.fill(); x.clip();
      x.strokeStyle = 'rgb(70 90 150 / .55)'; x.lineWidth = 1.4 * m;
      for (const k of [0.35, 0.75]) { x.beginPath(); x.ellipse(cx, base, R * k, R, 0, Math.PI, 0); x.stroke(); }
      x.fillStyle = '#5B6FA6'; x.fillRect(cx - R, base - R * 0.36, R * 2, R * 0.3);
      for (let k = -3; k <= 3; k++) box(x, cx + k * R * 0.28 - R * 0.09, base - R * 0.31, R * 0.18, R * 0.2, R * 0.05, k % 2 ? '#FFB63B' : '#FFE27A');
      x.restore();
    };
    glow(x, w * 0.36, base, 110 * m, [0, 'rgb(255 200 90 / .5)'], [1, 'rgb(255 200 90 / 0)']);
    box(x, w * 0.16, base - 17 * m, w * 0.42, 17 * m, 6 * m, '#7C8FC2'); box(x, w * 0.16, base - 17 * m, w * 0.42, 6 * m, 3 * m, '#D5E0F6');
    dome(w * 0.16, 34 * m); dome(w * 0.38, 50 * m); dome(w * 0.59, 28 * m);
    line(x, [[w * 0.38, base - 50 * m], [w * 0.38, base - 68 * m]], '#D5E0F6', 2.5 * m); circle(x, w * 0.38, base - 70 * m, 4 * m, '#FF4B5C');
    x.save(); x.translate(w * 0.83, base); x.scale(m, m); // rocket on its pad
    x.fillStyle = '#4A5C94'; x.fillRect(-32, -5, 64, 9);
    for (const k of [-1, 1]) poly(x, [[k * 12, -34], [k * 30, -4], [k * 12, -10]], '#E2304A');
    x.beginPath(); x.moveTo(-15, -10); x.quadraticCurveTo(-19, -58, 0, -88); x.quadraticCurveTo(19, -58, 15, -10); x.closePath(); x.fillStyle = slope(x, -16, 0, 16, 0, [0, '#FFFFFF'], [0.45, '#E8EEFA'], [1, '#7F90BC']); x.fill();
    x.save(); x.clip(); x.fillStyle = '#FF4B5C'; x.fillRect(-20, -90, 40, 24); x.fillRect(-20, -22, 40, 6); x.restore();
    circle(x, 0, -48, 8, '#4A5C94'); circle(x, 0, -48, 5.5, '#7DE3FF'); x.restore();
    const crater = (px, py, a) => { oval(x, px, py, a, a * 0.3, 0, '#DCE5F6'); oval(x, px, py + a * 0.05, a * 0.88, a * 0.24, 0, '#7487B2'); oval(x, px + a * 0.1, py + a * 0.1, a * 0.7, a * 0.15, 0, '#8E9FC6'); };
    crater(w * 0.08, h * 0.83, 34 * m); crater(w * 0.6, h * 0.815, 26 * m); crater(w * 0.94, h * 0.86, 40 * m); crater(w * 0.34, h * 0.87, 30 * m); crater(w * 0.66, h * 0.93, 44 * m);
    hills(x, w, h, h * 0.965, 2, '#5B6FA6', 6); crater(w * 0.2, h * 0.985, 46 * m); crater(w * 0.8, h * 0.99, 38 * m);
  }

  // ---------- 3. Robots: painted metal heads with a screen for a face, one mood per colour ----------

  function robot(x, cells, paint, s) {
    const [light, face, edge, kind] = paint;
    solid(x, cells, paint, s, { inset: 0.03, R: 0.2, thick: 0.12, shine: 0.6 }, () => {
      for (const [r, c] of cells) { x.fillStyle = slope(x, 0, r * s, 0, (r + 1) * s, [0, mix(face, light, 0.8)], [0.3, face], [1, mix(face, edge, 0.3)]); x.fillRect(c * s, r * s, s, s); }
      seams(x, cells, s, edge, 0.045); seams(x, cells, s, `${light}C0`, 0.022, 0.034);
    });
    for (const [r, c] of cells) {
      x.save(); x.translate(c * s, r * s - s * 0.03); x.scale(s, s);
      for (const [a, b] of [[0.13, 0.13], [0.87, 0.13], [0.13, 0.87], [0.87, 0.87]]) { circle(x, a, b, 0.05, edge); circle(x, a - 0.008, b - 0.012, 0.038, mix(light, '#FFFFFF', 0.4)); }
      box(x, 0.14, 0.23, 0.72, 0.56, 0.2, edge); box(x, 0.145, 0.25, 0.71, 0.56, 0.2, light);
      x.beginPath(); x.roundRect(0.16, 0.245, 0.68, 0.535, 0.17); x.fillStyle = slope(x, 0, 0.24, 0, 0.8, [0, '#0B1236'], [1, mix('#1A2460', edge, 0.3)]); x.fill(); x.save(); x.clip();
      poly(x, [[0.5, 0.2], [0.74, 0.2], [0.42, 0.85], [0.18, 0.85]], 'rgb(255 255 255 / .1)'); x.restore();
      const lamp = mix(light, '#FFFFFF', 0.45), eye = (px, py) => { circle(x, px, py, 0.085, lamp); circle(x, px + 0.025, py - 0.03, 0.03, '#FFFFFF'); };
      x.shadowColor = face; x.shadowBlur = s * 0.12; x.lineCap = x.lineJoin = 'round';
      const arc = (px, py, k, up) => { x.beginPath(); up ? x.arc(px, py, k, Math.PI * 1.1, Math.PI * 1.9) : x.arc(px, py, k, Math.PI * 0.12, Math.PI * 0.88); x.strokeStyle = lamp; x.lineWidth = 0.06; x.stroke(); };
      const L = 0.345, R = 0.655, Y = 0.46;
      if (kind === 0) { line(x, [[L - 0.07, Y - 0.07], [L + 0.06, Y]], lamp, 0.06); line(x, [[R + 0.07, Y - 0.07], [R - 0.06, Y]], lamp, 0.06); arc(0.5, 0.58, 0.1); }
      else if (kind === 1) { eye(L, Y); eye(R, Y); circle(x, 0.5, 0.655, 0.05, lamp); }
      else if (kind === 2) { arc(L, Y + 0.04, 0.085, true); arc(R, Y + 0.04, 0.085, true); arc(0.5, 0.57, 0.11); }
      else if (kind === 3) { eye(L, Y); line(x, [[R - 0.07, Y], [R + 0.07, Y]], lamp, 0.06); arc(0.52, 0.56, 0.1); }
      else if (kind === 4) { eye(L, Y); eye(R, Y); arc(0.5, 0.56, 0.1); }
      else if (kind === 5) { arc(L, Y - 0.02, 0.08); arc(R, Y - 0.02, 0.08); line(x, [[0.44, 0.67], [0.56, 0.67]], lamp, 0.05); }
      else if (kind === 6) { for (const px of [L, R]) { circle(x, px - 0.042, Y - 0.025, 0.055, lamp); circle(x, px + 0.042, Y - 0.025, 0.055, lamp); poly(x, [[px - 0.092, Y], [px + 0.092, Y], [px, Y + 0.1]], lamp); } arc(0.5, 0.6, 0.075); }
      else { for (const px of [L, R]) { line(x, [[px - 0.06, Y - 0.06], [px + 0.06, Y + 0.06]], lamp, 0.05); line(x, [[px - 0.06, Y + 0.06], [px + 0.06, Y - 0.06]], lamp, 0.05); } line(x, [[0.42, 0.67], [0.58, 0.67]], lamp, 0.05); } // GREY: switched off
      x.restore();
    }
  }

  const wheel = (x, cx, cy, R, n, fill, turn = 0, bite = 0.17) => { // gear outline
    x.beginPath();
    for (let i = 0; i < n; i++) for (const [t, d] of [[-0.5, 1 - bite], [-0.27, 1 - bite], [-0.17, 1], [0.17, 1], [0.27, 1 - bite]]) { const a = turn + (i + t) / n * TAU; x.lineTo(cx + Math.cos(a) * R * d, cy + Math.sin(a) * R * d); }
    x.closePath(); x.fillStyle = fill; x.fill();
  };

  function robotPlant(x, w, h, m) {
    sky(x, w, h, [0, '#0B4F78'], [0.45, '#118C9E'], [0.78, '#45C9B4'], [1, '#0E5C78']);
    for (let i = 0; i < 7; i++) { x.fillStyle = 'rgb(255 255 255 / .05)'; x.fillRect(w * i / 7, 0, 2 * m, h * 0.78); }
    for (const [a, b, R, n, color] of [[0.02, 0.7, 62, 14, '#0F7F92'], [0.27, 0.735, 40, 10, '#17A0A4'], [0.98, 0.69, 74, 16, '#0F7F92'], [0.72, 0.74, 40, 10, '#17A0A4'], [0.5, 0.71, 46, 12, '#1290A0']]) { wheel(x, a * w, b * h, R * m, n, color); circle(x, a * w, b * h, R * 0.45 * m, '#2FB5AE'); circle(x, a * w, b * h, R * 0.2 * m, '#0B5E78'); }
    for (const px of [0.16, 0.84]) glow(x, px * w, h * 0.02, 130 * m, [0, 'rgb(200 255 240 / .5)'], [1, 'rgb(200 255 240 / 0)']);
    x.fillStyle = '#F2A21E'; x.fillRect(0, h * 0.012, w, 13 * m); x.save(); x.beginPath(); x.rect(0, h * 0.012, w, 13 * m); x.clip(); for (let i = -1; i < 24; i++) poly(x, [[i * 20 * m, h * 0.012 + 13 * m], [(i * 20 + 10) * m, h * 0.012 + 13 * m], [(i * 20 + 20) * m, h * 0.012], [(i * 20 + 10) * m, h * 0.012]], '#1E2A4A'); x.restore();
    const paints = palette(['#FF4757', '#FF9226', '#FFCB2B', '#3CC860', '#2E96FF', '#9A5BFF', '#FF62B4'], '#1A0A40');
    const claw = (px, long, color) => { // arm on the ceiling rail carrying a fresh head
      const top = h * 0.012 + 8 * m, y = top + long * m; x.lineCap = 'round';
      box(x, px - 17 * m, top - 4 * m, 34 * m, 15 * m, 5 * m, '#22345C'); line(x, [[px, top], [px, y]], '#22345C', 9 * m); line(x, [[px - 1.5 * m, top + 10 * m], [px - 1.5 * m, y]], '#7F9BC8', 3 * m);
      for (const k of [-1, 1]) line(x, [[px, y], [px + k * 21 * m, y + 9 * m], [px + k * 21 * m, y + 26 * m], [px + k * 15 * m, y + 33 * m]], '#22345C', 6 * m);
      circle(x, px, y, 8 * m, '#F2A21E'); circle(x, px - 2 * m, y - 2 * m, 3 * m, '#FFE7A0');
      x.save(); x.translate(px - 17 * m, y + 11 * m); robot(x, [[0, 0]], paints[color], 34 * m); x.restore();
    };
    claw(w * 0.1, 66, 3); claw(w * 0.9, 34, 6);
    const y = h * 0.782, u = 46 * m; // conveyor belt
    [[0.02, 0, 0], [0.18, 4, 9], [0.35, 2, 0], [0.52, 6, 5], [0.68, 1, 0], [0.85, 3, 8]].forEach(([a, i, up]) => {
      x.save(); x.translate(a * w, y - u - up * m); line(x, [[u / 2, 2 * m], [u / 2, -9 * m]], '#22345C', 3 * m); circle(x, u / 2, -11 * m, 4.5 * m, paints[(i + 3) % 7][0]);
      if (up) { x.fillStyle = '#22345C'; x.fillRect(u * 0.32, u - 3 * m, u * 0.36, (up + 4) * m); }
      robot(x, [[0, 0]], paints[i], u); x.restore();
    });
    box(x, -20 * m, y, w + 40 * m, 24 * m, 12 * m, '#1B2A4E'); x.fillStyle = '#5C76A8'; x.fillRect(0, y + 2 * m, w, 3 * m);
    for (let i = 0; i < 12; i++) { circle(x, (i + 0.5) * w / 12, y + 13 * m, 8 * m, '#8FA9D6'); circle(x, (i + 0.5) * w / 12, y + 13 * m, 3 * m, '#1B2A4E'); }
    x.fillStyle = vertical(x, h, [0.81, '#0D4C6C'], [1, '#062A48']); x.fillRect(0, y + 24 * m, w, h);
    for (let i = 0; i < 5; i++) { const px = w * (0.02 + i * 0.24); x.fillStyle = '#0A3C5C'; x.fillRect(px, y + 24 * m, 12 * m, h); x.fillStyle = '#1C6C8C'; x.fillRect(px, y + 24 * m, 3 * m, h); }
    x.fillStyle = '#F2A21E'; x.fillRect(0, h * 0.965, w, h * 0.012);
  }

  // ---------- 4. Potions: round flasks joined by glass necks, half full of glowing liquid ----------

  function flask(x, cells, paint, s) {
    const [light, face, edge] = paint, cy = 0.53, rand = seeded(paint[3] * 53 + 7);
    const glass = (R, half) => { // all bulbs and necks as one shape
      const p = new Path2D();
      for (const [r, c] of cells) {
        const px = (c + 0.5) * s, py = (r + cy) * s;
        p.moveTo(px + R * s, py); p.arc(px, py, R * s, 0, TAU); p.closePath();
        if (neighbour(cells, r, c + 1)) p.rect(px, py - half * s, s, half * 2 * s);
        if (neighbour(cells, r + 1, c)) p.rect(px - half * s, py, half * 2 * s, s);
      }
      return p;
    };
    for (const [r, c] of cells) if (!neighbour(cells, r - 1, c)) { // corks
      box(x, (c + 0.36) * s, (r + 0.09) * s, s * 0.28, s * 0.1, s * 0.03, mix(light, '#FFFFFF', 0.6));
      box(x, (c + 0.39) * s, (r - 0.01) * s, s * 0.22, s * 0.13, s * 0.04, '#7A431C'); box(x, (c + 0.39) * s, (r - 0.01) * s, s * 0.22, s * 0.09, s * 0.04, '#D9935A');
    }
    x.save(); x.shadowColor = face; x.shadowBlur = s * 0.2; x.fillStyle = face; x.fill(glass(0.43, 0.24)); x.restore();
    x.fillStyle = edge; x.save(); x.translate(0, s * 0.03); x.fill(glass(0.44, 0.25)); x.restore();
    x.fillStyle = mix(light, '#FFFFFF', 0.55); x.fill(glass(0.44, 0.25));
    x.fillStyle = mix(face, edge, 0.55); x.fill(glass(0.405, 0.215));
    x.save(); x.clip(glass(0.385, 0.195));
    x.fillStyle = mix(edge, '#06100E', 0.25); x.fill(everywhere(s));
    for (const [r, c] of cells) {
      const top = neighbour(cells, r - 1, c) ? 0 : 0.4, px = (c + 0.5) * s;
      x.fillStyle = slope(x, 0, (r + 0.25) * s, 0, (r + 0.95) * s, [0, mix(face, light, 0.55)], [0.5, face], [1, mix(face, edge, 0.35)]); x.fillRect(c * s, (r + top) * s, s, s * (1 - top) + 1);
      glow(x, px, (r + 0.62) * s, s * 0.42, [0, mix(light, '#FFFFFF', 0.45)], [0.35, `${light}90`], [1, `${light}00`]);
      if (top) oval(x, px, (r + top) * s, s * 0.5, s * 0.045, 0, mix(light, '#FFFFFF', 0.7));
      for (let i = 0; i < 6; i++) { const a = (c + 0.25 + rand() * 0.5) * s, b = (r + 0.45 + rand() * 0.38) * s, k = s * (0.018 + rand() * 0.032); circle(x, a, b, k, 'rgb(255 255 255 / .75)'); circle(x, a + k * 0.2, b + k * 0.25, k * 0.65, `${face}C0`); }
    }
    x.restore();
    x.lineCap = 'round';
    for (const [r, c] of cells) {
      const px = (c + 0.5) * s, py = (r + cy) * s;
      x.beginPath(); x.arc(px, py, s * 0.315, Math.PI * 1.03, Math.PI * 1.38); x.strokeStyle = 'rgb(255 255 255 / .95)'; x.lineWidth = s * 0.075; x.stroke();
      circle(x, px - s * 0.3, py + s * 0.115, s * 0.033, 'rgb(255 255 255 / .9)');
      x.beginPath(); x.arc(px, py, s * 0.345, Math.PI * 0.1, Math.PI * 0.42); x.strokeStyle = 'rgb(255 255 255 / .45)'; x.lineWidth = s * 0.035; x.stroke();
    }
  }

  function alchemist(x, w, h, m) {
    sky(x, w, h, [0, '#07281F'], [0.4, '#0E4A38'], [0.78, '#1C7A4C'], [1, '#0A2A20']);
    const rand = seeded(29);
    for (let r = 0; r < 26; r++) for (let c = -1; c < 8; c++) box(x, (c + (r % 2) / 2) * w / 7 + 1.5 * m, r * 26 * m + 1.5 * m, w / 7 - 3 * m, 23 * m, 4 * m, `rgb(${rand() < 0.5 ? '160 255 200' : '0 20 20'} / ${0.02 + rand() * 0.05})`); // stone wall
    x.save(); x.beginPath(); x.moveTo(w * 0.3, h * 0.22); x.lineTo(w * 0.3, h * 0.09); x.quadraticCurveTo(w * 0.32, h * 0.02, w * 0.5, 0); x.quadraticCurveTo(w * 0.68, h * 0.02, w * 0.7, h * 0.09); x.lineTo(w * 0.7, h * 0.22); x.closePath(); // night window
    x.strokeStyle = '#04150F'; x.lineWidth = 12 * m; x.stroke(); x.fillStyle = vertical(x, h, [0, '#0B2B5E'], [0.24, '#1F6A86']); x.fill(); x.clip();
    stars(x, w, h, m, 60, 33, 0.2); circle(x, w * 0.61, h * 0.055, 15 * m, '#F4FFD8'); circle(x, w * 0.585, h * 0.048, 13 * m, '#12406B');
    x.restore();
    const flat = (px, py, long) => { x.fillStyle = '#2A1408'; x.fillRect(px, py + 5 * m, long, 5 * m); x.fillStyle = '#9A5A2A'; x.fillRect(px, py, long, 6 * m); x.fillStyle = '#D48A4A'; x.fillRect(px, py, long, 1.6 * m); };
    const vial = (px, base, k, color, kind) => {
      const [pale, dark] = [mix(color, '#FFFFFF', 0.6), mix(color, '#04120E', 0.45)], u = k * m;
      glow(x, px, base - u * 0.45, u * 1.2, [0, `${color}80`], [1, `${color}00`]);
      x.save(); x.translate(px, base); x.scale(u, u); x.beginPath();
      if (kind === 0) x.arc(0, -0.37, 0.37, 0, TAU);
      else if (kind === 1) { x.moveTo(-0.36, 0); x.lineTo(-0.08, -0.66); x.lineTo(0.08, -0.66); x.lineTo(0.36, 0); x.closePath(); }
      else x.roundRect(-0.2, -0.75, 0.4, 0.75, 0.1);
      x.fillStyle = 'rgb(220 255 240 / .35)'; x.fill(); x.strokeStyle = 'rgb(235 255 245 / .75)'; x.lineWidth = 0.04; x.stroke();
      x.save(); x.clip(); x.fillStyle = slope(x, 0, -0.55, 0, 0, [0, pale], [0.3, color], [1, dark]); x.fillRect(-0.5, -0.48, 1, 0.5); x.restore();
      const neck = kind === 0 ? -0.72 : kind === 1 ? -0.66 : -0.75; x.fillStyle = 'rgb(225 255 240 / .7)'; x.fillRect(-0.09, neck - 0.1, 0.18, 0.12); box(x, -0.075, neck - 0.23, 0.15, 0.15, 0.03, '#C98448');
      oval(x, -0.13, -0.4, 0.04, 0.13, 0.25, 'rgb(255 255 255 / .85)');
      x.restore();
    };
    const hue = ['#FF4D6A', '#FFC42E', '#49E07A', '#38B6FF', '#B06BFF', '#FF8A2E', '#FF6BD0'];
    flat(0, h * 0.09, w * 0.23); flat(0, h * 0.19, w * 0.23); flat(w * 0.77, h * 0.09, w * 0.23); flat(w * 0.77, h * 0.19, w * 0.23);
    [[0.05, 0.09, 40, 0, 0], [0.16, 0.09, 36, 1, 1], [0.04, 0.19, 44, 3, 2], [0.115, 0.19, 34, 4, 0], [0.19, 0.19, 46, 5, 2], [0.83, 0.09, 44, 2, 2], [0.93, 0.09, 40, 6, 0], [0.82, 0.19, 40, 1, 0], [0.945, 0.19, 46, 0, 1]].forEach(([a, b, k, i, kind]) => vial(a * w, b * h, k, hue[i], kind));
    const y = h * 0.785, cx = w * 0.5; // work table with a bubbling cauldron
    glow(x, cx, y - 45 * m, w * 0.55, [0, 'rgb(160 255 90 / .75)'], [0.4, 'rgb(80 230 90 / .3)'], [1, 'rgb(80 230 90 / 0)']);
    for (const [a, b, r, o] of [[-0.1, -96, 22, 0.16], [0.06, -110, 28, 0.13], [-0.02, -80, 20, 0.2], [0.13, -88, 18, 0.14]]) circle(x, cx + a * w, y + b * m, r * m, `rgb(190 255 140 / ${o})`);
    x.fillStyle = vertical(x, h, [0.785, '#8A4E24'], [0.8, '#5A2E14'], [1, '#200E08']); x.fillRect(0, y, w, h - y); x.fillStyle = '#D48A4A'; x.fillRect(0, y, w, 3 * m);
    for (let i = 0; i < 12; i++) line(x, [[rand() * w - 60 * m, y + (12 + i * 14) * m], [rand() * w + 60 * m, y + (12 + i * 14) * m]], 'rgb(20 6 2 / .35)', 2 * m);
    x.beginPath(); x.ellipse(cx, y - 22 * m, 46 * m, 33 * m, 0, -0.35, Math.PI + 0.35); x.closePath(); x.fillStyle = orb(x, cx, y - 25 * m, 48 * m, [0, '#6E7E88'], [0.5, '#2A353E'], [1, '#0A1014']); x.fill();
    oval(x, cx, y - 36 * m, 48 * m, 10 * m, 0, '#4A5862'); oval(x, cx, y - 36 * m, 42 * m, 7.5 * m, 0, '#8CFF4A'); oval(x, cx, y - 35 * m, 30 * m, 4 * m, 0, '#E8FFB0');
    for (const [a, b, r] of [[-20, -40, 6], [2, -44, 8], [20, -39, 5], [12, -58, 4], [-10, -62, 3.5]]) { circle(x, cx + a * m, y + b * m, r * m, '#B6FF6A'); circle(x, cx + (a - r * 0.3) * m, y + (b - r * 0.35) * m, r * 0.3 * m, '#FFFFFF'); }
    [[0.06, 62, 0, 0], [0.18, 48, 3, 1], [0.29, 40, 1, 2], [0.72, 42, 4, 0], [0.83, 58, 5, 2], [0.94, 52, 6, 1]].forEach(([a, k, i, kind]) => vial(a * w, y + 4 * m, k, hue[i], kind));
  }

  WORLDS.push(
    { name: 'Vườn Hành Tinh', body: planet, paint: palette(['#FF3B52', '#FF8420', '#FFCB1F', '#27C65E', '#2090FF', '#9348FF', '#FF55BE'], '#16033C'), scene: planetGarden, deep: '#2A0B5E',
      tray: ['#A24BE0', '#1C0A48', '#0E0430', '#2A1163'], drop: 'ball', mote: 'spark', tone: ['sine', 349, MAJOR] },
    { name: 'Trạm Mặt Trăng', body: helmet, paint: palette(['#EE1230', '#FF6A00', '#FFDC1E', '#12B04C', '#1478FF', '#7E30F5', '#FF4FB4'], '#0A0A38'), scene: moonBase, deep: '#0C1E50',
      tray: ['#C6D4F0', '#152A60', '#0C1A44', '#22397A'], drop: 'ball', mote: 'snow', tone: ['sine', 262, MINOR] },
    { name: 'Xưởng Robot', body: robot, paint: palette(['#FF2F48', '#FF7410', '#FFD824', '#35C255', '#1F8DFF', '#8F4DFF', '#FF58B0'], '#120838'), scene: robotPlant, deep: '#083C5E',
      tray: ['#F2A21E', '#0A3450', '#06223A', '#10486A'], drop: 'cube', mote: 'pixel', moteColor: '#C8FFF0', tone: ['square', 294, MAJOR] },
    { name: 'Tháp Giả Kim', body: flask, paint: palette(['#FF2E4D', '#FF861A', '#FFD01F', '#2BD45E', '#22A2FF', '#A24DFF', '#FF52C4'], '#06100E'), scene: alchemist, deep: '#07301F',
      tray: ['#9A5A2A', '#0A2A20', '#051812', '#123C2E'], drop: 'shard', mote: 'bubble', tone: ['triangle', 311, MINOR] },
  );

  // ---------- 5. Stained glass: tinted panes in lead, lit from behind ----------

  function stained(x, cells, paint, s) {
    const [light, face, edge, kind] = paint, lead = '#17111F', warm = kind === GREY ? '#FFFFFF' : '#FFF3A8';
    const cousin = mix(face, ['#C40F4E', '#FF5A1F', '#FFF27A', '#19C7D8', '#19D3FF', '#5A5BFF', '#FFA0D8', '#8E8A96', '#9FB0BC'][kind], 0.62);
    solid(x, cells, [light, face, lead], s, { inset: 0.025, R: 0.13, thick: 0.08, shine: 0.3 }, () => {
      for (const [r, c] of cells) {
        x.save(); x.translate(c * s, r * s); x.scale(s, s);
        x.lineJoin = x.lineCap = 'round';
        const petal = p => { p.moveTo(0, 0); p.quadraticCurveTo(-0.29, -0.25, 0, -0.63); p.quadraticCurveTo(0.29, -0.25, 0, 0); p.closePath(); };
        const lit = (...list) => stops(x.createRadialGradient(0, 0, 0.08, 0, 0, 0.62), list), pale = mix(light, '#FFFFFF', 0.35);
        const inks = [lit([0, pale], [0.4, mix(face, light, 0.45)], [0.8, face], [1, mix(face, edge, 0.3)]), lit([0, pale], [0.5, face], [1, mix(face, edge, 0.35)])];
        const rims = [lit([0, mix(cousin, '#FFFFFF', 0.55)], [0.55, cousin], [1, mix(cousin, edge, 0.35)]), lit([0, light], [0.5, mix(face, edge, 0.12)], [1, mix(face, edge, 0.5)])];
        x.translate(0.5, 0.5);
        for (const [i, [a, b]] of [[0, -0.5], [0.5, 0], [0, 0.5], [-0.5, 0]].entries()) poly(x, [[0, 0], [a - b, b + a], [a + b, b - a]], rims[i % 2]); // panes between the petals
        for (let i = 0; i < 4; i++) { x.save(); x.rotate(i * Math.PI / 2 + Math.PI / 4); x.beginPath(); petal(x); x.restore(); x.fillStyle = inks[i % 2]; x.fill(); x.strokeStyle = lead; x.lineWidth = 0.048; x.stroke(); }
        for (const [a, b, u, v, o] of [[-0.27, -0.27, 0.09, 0.03, 0.95], [-0.07, -0.385, 0.055, 0.02, 0.85], [-0.385, -0.06, 0.055, 0.02, 0.85], [0.21, -0.27, 0.055, 0.022, 0.8], [-0.25, 0.2, 0.055, 0.022, 0.7], [0.36, -0.08, 0.04, 0.018, 0.6]]) oval(x, a, b, u, v, -0.65, `rgb(255 255 255 / ${o})`); // gloss
        poly(x, [[-0.5, 0.16], [-0.5, -0.1], [-0.1, -0.5], [0.16, -0.5]], 'rgb(255 255 255 / .14)');
        glow(x, 0, 0, 0.36, [0, 'rgb(255 255 230 / .7)'], [1, 'rgb(255 255 230 / 0)']);
        circle(x, 0, 0, 0.165, lead); circle(x, 0, 0, 0.13, orb(x, 0, 0, 0.13, [0, '#FFFFFF'], [0.5, warm], [1, mix(warm, face, 0.55)]));
        x.restore();
      }
      seams(x, cells, s, lead, 0.075); seams(x, cells, s, 'rgb(200 195 225 / .5)', 0.018, -0.012);
      band(x, cells, s, 0, 0.075, 0.13, lead); band(x, cells, s, 0.035, 0.05, 0.1, 'rgb(215 210 235 / .55)');
    });
  }

  function cathedral(x, w, h, m) {
    sky(x, w, h, [0, '#2A1238'], [0.3, '#5A2440'], [0.6, '#B25A35'], [0.775, '#F3A94A'], [0.776, '#5A2838'], [1, '#1E0C26']);
    glow(x, w * 0.5, h * 0.72, w * 0.85, [0, 'rgb(255 225 130 / .8)'], [1, 'rgb(255 190 80 / 0)']);
    const hue = ['#FF3E5C', '#FFB01F', '#2FC46B', '#2A9BFF', '#A24DFF', '#FF6BC0', '#FFE14A', '#1FCFD0'];
    const lancet = (cx, top, wide, base, seed, lit = 1) => { // pointed window full of coloured panes
      const rand = seeded(seed), p = new Path2D(), a = cx - wide / 2, b = cx + wide / 2, k = top + wide * 0.75;
      p.moveTo(a, base); p.lineTo(a, k); p.quadraticCurveTo(a, top + wide * 0.2, cx, top); p.quadraticCurveTo(b, top + wide * 0.2, b, k); p.lineTo(b, base); p.closePath();
      glow(x, cx, (top + base) / 2, wide * 1.5, [0, `rgb(255 220 140 / ${0.45 * lit})`], [1, 'rgb(255 220 140 / 0)']);
      x.save(); x.strokeStyle = '#1B0A20'; x.lineWidth = wide * 0.18; x.lineJoin = 'round'; x.stroke(p); x.strokeStyle = '#A8653E'; x.lineWidth = wide * 0.08; x.stroke(p); x.clip(p);
      const u = wide / 4, rows = Math.ceil((base - top) / u);
      for (let r = 0; r <= rows; r++) for (let c = 0; c < 4; c++) { const q = hue[Math.floor(rand() * 8)], px = a + c * u, py = top + r * u; poly(x, [[px, py], [px + u, py], [px, py + u]], q); poly(x, [[px + u, py], [px + u, py + u], [px, py + u]], mix(hue[Math.floor(rand() * 8)], '#FFFFFF', 0.25)); }
      const ry = k + wide * 0.18, R = wide * 0.36; circle(x, cx, ry, R * 1.1, '#1B0A20'); for (let i = 0; i < 8; i++) { x.beginPath(); x.moveTo(cx, ry); x.arc(cx, ry, R, i * Math.PI / 4, (i + 1) * Math.PI / 4); x.closePath(); x.fillStyle = hue[i]; x.fill(); } circle(x, cx, ry, R * 0.35, '#FFF6C8');
      x.strokeStyle = '#1B0A20'; x.lineWidth = Math.max(1, wide * 0.03); x.beginPath();
      for (let c = 0; c <= 4; c++) { x.moveTo(a + c * u, top); x.lineTo(a + c * u, base); } for (let r = 0; r <= rows; r++) { x.moveTo(a, top + r * u); x.lineTo(b, top + r * u); } x.stroke();
      x.fillStyle = slope(x, 0, top, 0, base, [0, 'rgb(255 255 255 / .3)'], [0.6, 'rgb(255 255 255 / 0)']); x.fillRect(a, top, wide, base - top); x.restore();
    };
    for (const [ax, bx, color] of [[0.11, 0.62, '255 120 150'], [0.11, 0.9, '255 210 110'], [0.89, 0.38, '110 190 255'], [0.89, 0.1, '190 130 255']]) poly(x, [[w * (ax - 0.05), h * 0.05], [w * (ax + 0.05), h * 0.05], [w * (bx + 0.13), h * 0.86], [w * (bx - 0.13), h * 0.86]], `rgb(${color} / .15)`); // shafts of light
    lancet(w * 0.11, h * 0.02, 58 * m, h * 0.215, 3); lancet(w * 0.89, h * 0.02, 58 * m, h * 0.215, 8);
    for (const k of [0.36, 0.43, 0.5]) { x.beginPath(); x.moveTo(w * (0.5 - k * 0.72), h * 0.24); x.quadraticCurveTo(w * (0.5 - k * 0.6), h * (0.12 - k * 0.2), w * 0.5, h * (0.03 - k * 0.08)); x.quadraticCurveTo(w * (0.5 + k * 0.6), h * (0.12 - k * 0.2), w * (0.5 + k * 0.72), h * 0.24); x.strokeStyle = 'rgb(255 190 130 / .16)'; x.lineWidth = 7 * m; x.stroke(); } // vault ribs
    const base = h * 0.775;
    for (let i = 0; i < 5; i++) lancet(w * (0.1 + i * 0.2), base - (i === 2 ? 92 : 78) * m, (i === 2 ? 46 : 38) * m, base - 8 * m, 20 + i * 7);
    for (let i = 0; i < 6; i++) { const px = w * i * 0.2; x.fillStyle = slope(x, px - 9 * m, 0, px + 9 * m, 0, [0, '#4A1E34'], [0.4, '#C9824E'], [1, '#2A1026']); x.fillRect(px - 8 * m, base - 100 * m, 16 * m, 100 * m); box(x, px - 13 * m, base - 9 * m, 26 * m, 10 * m, 3 * m, '#6A3040'); }
    for (let i = 0; i < 5; i++) { const px = w * (0.1 + i * 0.2), color = hue[(i * 3 + 1) % 8]; poly(x, [[px - 18 * m, base], [px + 18 * m, base], [px + (i - 2) * 60 * m + 44 * m, h], [px + (i - 2) * 60 * m - 44 * m, h]], `${color}4D`); } // colours on the floor
    x.strokeStyle = 'rgb(255 200 140 / .14)'; x.lineWidth = 1.5 * m; x.beginPath(); for (let i = -9; i <= 9; i++) { x.moveTo(w * 0.5 + i * 24 * m, base); x.lineTo(w * 0.5 + i * 92 * m, h); } for (let i = 1; i < 8; i++) { const y = base + (h - base) * (i / 8) ** 1.6; x.moveTo(0, y); x.lineTo(w, y); } x.stroke();
    for (const [px, tall] of [[0.02, 34], [0.075, 50], [0.13, 30], [0.87, 30], [0.925, 50], [0.98, 34]]) { const y = h * 0.985 - tall * m; box(x, w * px - 5 * m, y, 10 * m, 200 * m, 3 * m, slope(x, w * px - 5 * m, 0, w * px + 5 * m, 0, [0, '#FFF3D6'], [1, '#C98F6A'])); glow(x, w * px, y - 8 * m, 44 * m, [0, 'rgb(255 210 110 / .75)'], [1, 'rgb(255 210 110 / 0)']); oval(x, w * px, y - 8 * m, 3.5 * m, 8 * m, 0, '#FFB52E'); oval(x, w * px, y - 6 * m, 1.8 * m, 4.5 * m, 0, '#FFFFFF'); }
  }
  WORLDS.push({ name: 'Vòm Kính Màu', body: stained, paint: palette(['#EC1036', '#FF6C0A', '#FFDC26', '#1DB958', '#1E86FF', '#9038F5', '#FF4DB0'], '#170428'), scene: cathedral, deep: '#3A1434',
    tray: ['#C9824E', '#260E2C', '#170720', '#38183C'], drop: 'shard', mote: 'spark', tone: ['sine', 392, MINOR] });

  // ---------- 6. Spell books: tooled leather, gold corners, a glowing sign, paper edges ----------

  const signs = [
    x => { x.moveTo(0, -0.2); x.bezierCurveTo(0.03, -0.08, 0.16, -0.02, 0.13, 0.1); x.bezierCurveTo(0.1, 0.2, -0.1, 0.2, -0.13, 0.1); x.bezierCurveTo(-0.15, 0.02, -0.08, -0.02, -0.07, -0.09); x.bezierCurveTo(-0.03, -0.06, 0.01, -0.12, 0, -0.2); }, // flame
    x => { for (let i = 0; i < 16; i++) { const d = i % 2 ? 0.11 : 0.2, a = i * Math.PI / 8; x.lineTo(Math.sin(a) * d, -Math.cos(a) * d); } }, // sun
    x => { for (let i = 0; i < 10; i++) { const d = i % 2 ? 0.085 : 0.2, a = i * Math.PI / 5; x.lineTo(Math.sin(a) * d, -Math.cos(a) * d); } }, // star
    x => { x.moveTo(-0.14, 0.15); x.quadraticCurveTo(-0.17, -0.13, 0.16, -0.16); x.quadraticCurveTo(0.15, 0.16, -0.08, 0.1); x.lineTo(0.05, -0.05); x.lineTo(-0.11, 0.1); }, // leaf
    x => { x.moveTo(0, -0.2); x.bezierCurveTo(0.04, -0.09, 0.14, -0.01, 0.14, 0.07); x.bezierCurveTo(0.14, 0.23, -0.14, 0.23, -0.14, 0.07); x.bezierCurveTo(-0.14, -0.01, -0.04, -0.09, 0, -0.2); }, // drop
    x => { x.arc(0, 0, 0.18, -0.9, 3.6); x.bezierCurveTo(-0.04, 0.14, 0.16, 0.06, 0.112, -0.141); }, // moon
    x => { x.moveTo(0, 0.18); x.bezierCurveTo(-0.3, -0.04, -0.12, -0.25, 0, -0.09); x.bezierCurveTo(0.12, -0.25, 0.3, -0.04, 0, 0.18); }, // heart
  ];
  function grimoire(x, cells, paint, s) {
    const [light, face, edge, kind] = paint, up = -Math.round(s * 0.05), gold = kind === GREY ? ['#E4E9EE', '#AAB4BE', '#4B525B'] : GOLD;
    const shape = (inset, R, dy) => outline(cells, s, inset * s, R * s, up + dy * s);
    x.fillStyle = edge; x.fill(shape(0.03, 0.12, 0.13)); // back cover, then the pages
    for (let d = 0.1; d > 0.03; d -= 0.02) { x.fillStyle = Math.round(d * 50) % 2 ? '#FFF4D8' : '#D9BE92'; x.fill(shape(0.055, 0.12, d)); }
    x.fillStyle = edge; x.fill(shape(0.03, 0.12, 0.022));
    x.save(); x.clip(shape(0.03, 0.12, 0)); x.fillStyle = face; x.fill(everywhere(s)); x.translate(0, up);
    for (const [r, c] of cells) {
      glow(x, (c + 0.4) * s, (r + 0.35) * s, s * 0.75, [0, mix(face, light, 0.65)], [0.5, `${face}80`], [1, `${edge}60`]);
      const rand = seeded(r * 7 + c * 13 + 3); for (let i = 0; i < 16; i++) circle(x, (c + rand()) * s, (r + rand()) * s, s * (0.012 + rand() * 0.02), i % 2 ? `${edge}40` : `${light}40`); // grain
    }
    seams(x, cells, s, `${edge}E0`, 0.05); seams(x, cells, s, `${light}90`, 0.02, 0.032);
    x.translate(0, -up); x.restore();
    x.save(); x.translate(0, up);
    band(x, cells, s, 0.03, 0.055, 0.12, 'rgb(255 255 255 / .35)'); band(x, cells, s, 0.095, 0.135, 0.07, gold[2], s * 0.012); band(x, cells, s, 0.095, 0.13, 0.07, gold[1]);
    for (const [r, c] of cells) {
      x.save(); x.translate((c + 0.5) * s, (r + 0.5) * s); x.scale(s, s);
      for (const [dr, dc] of [[-1, -1], [-1, 1], [1, 1], [1, -1]]) if (!neighbour(cells, r + dr, c) && !neighbour(cells, r, c + dc)) { // metal corners
        x.save(); x.scale(dc, dr); x.beginPath(); x.moveTo(0.475, 0.16); x.lineTo(0.475, 0.38); x.quadraticCurveTo(0.475, 0.475, 0.38, 0.475); x.lineTo(0.16, 0.475); x.quadraticCurveTo(0.33, 0.33, 0.475, 0.16); x.closePath();
        x.fillStyle = slope(x, 0.2 * dc, 0.2 * dr, 0.5 * dc, 0.5 * dr, [0, gold[dr < 0 ? 0 : 1]], [1, dr < 0 ? gold[1] : mix(gold[1], gold[2], 0.5)]); x.fill(); circle(x, 0.4, 0.4, 0.032, gold[2]); circle(x, 0.395, 0.392, 0.022, '#FFFFFF'); x.restore();
      }
      circle(x, 0, 0.012, 0.292, gold[2]); circle(x, 0, 0, 0.29, slope(x, -0.2, -0.25, 0.2, 0.25, [0, gold[0]], [0.5, gold[1]], [1, mix(gold[1], gold[2], 0.6)]));
      circle(x, 0, 0, 0.245, mix(edge, '#0A0218', 0.45)); glow(x, 0, 0, 0.245, [0, face], [1, `${face}00`]);
      x.shadowColor = light; x.shadowBlur = s * 0.16; x.fillStyle = mix(light, '#FFFFFF', 0.72); x.beginPath(); (signs[kind] || signs[2])(x); x.closePath(); x.fill(); x.fill();
      x.restore();
    }
    x.restore();
  }

  function library(x, w, h, m) {
    sky(x, w, h, [0, '#1D0A14'], [0.4, '#4A1720'], [0.76, '#8A3420'], [1, '#1E0A10']);
    const rand = seeded(47), coats = ['#C4303F', '#D9772B', '#E0B23C', '#3E9B5A', '#2F7FC4', '#7E4BC0', '#C9508E', '#8A5A3A'];
    const row = (py, tall, a, b, dim) => { // one shelf of books
      x.fillStyle = '#16060C'; x.fillRect(a, py - tall - 6 * m, b - a, tall + 6 * m);
      for (let px = a + 2 * m; px < b - 6 * m;) {
        const wide = (8 + rand() * 11) * m, t = tall * (0.72 + rand() * 0.26), fill = mix(coats[Math.floor(rand() * 8)], '#1D0A14', dim), lean = rand() < 0.1 ? 0.13 : 0;
        x.save(); x.translate(px, py); x.rotate(lean);
        x.fillStyle = slope(x, 0, 0, wide, 0, [0, mix(fill, '#000000', 0.25)], [0.35, mix(fill, '#FFFFFF', 0.22)], [1, mix(fill, '#000000', 0.35)]); x.fillRect(0, -t, wide - m, t);
        x.fillStyle = mix('#FFD36B', '#1D0A14', dim); x.fillRect(0, -t * 0.86, wide - m, 2 * m); x.fillRect(0, -t * 0.2, wide - m, 2 * m); if (rand() < 0.5) circle(x, wide / 2, -t * 0.55, wide * 0.2, mix('#FFD36B', '#1D0A14', dim));
        x.restore(); px += wide + (lean ? 7 * m : 0);
      }
      x.fillStyle = mix('#B8683A', '#1D0A14', dim * 0.7); x.fillRect(a, py, b - a, 3 * m); x.fillStyle = mix('#6A3218', '#1D0A14', dim * 0.7); x.fillRect(a, py + 3 * m, b - a, 7 * m);
    };
    row(h * 0.07, 46 * m, 0, w, 0.62); row(h * 0.145, 48 * m, 0, w, 0.62); row(h * 0.22, 48 * m, 0, w, 0.58);
    glow(x, w * 0.5, h * 0.1, w * 0.5, [0, 'rgb(25 5 15 / .7)'], [1, 'rgb(25 5 15 / 0)']);
    const post = px => { x.fillStyle = slope(x, px - 9 * m, 0, px + 9 * m, 0, [0, '#5E2A16'], [0.35, '#C97A44'], [1, '#3A160C']); x.fillRect(px - 8 * m, 0, 16 * m, h * 0.79); };
    row(h * 0.775, 62 * m, 0, w, 0.12); post(0); post(w);
    x.fillStyle = vertical(x, h, [0.785, '#3E1512'], [1, '#14060A']); x.fillRect(0, h * 0.787, w, h);
    for (let i = 0; i < 6; i++) oval(x, w * 0.5, h * 0.93, w * (0.72 - i * 0.1), h * (0.105 - i * 0.015), 0, ['#6E1428', '#D9A23A', '#6E1428', '#8E1E38', '#D9A23A', '#6E1428'][i]); // round rug
    const taper = (px, py, k) => { // floating candle
      glow(x, px, py, 62 * k * m, [0, 'rgb(255 205 110 / .75)'], [0.35, 'rgb(255 160 60 / .28)'], [1, 'rgb(255 160 60 / 0)']);
      box(x, px - 4.5 * k * m, py + 7 * k * m, 9 * k * m, 30 * k * m, 3 * k * m, slope(x, px - 4 * k * m, 0, px + 4 * k * m, 0, [0, '#FFF6E0'], [1, '#D6A483'])); oval(x, px, py, 3.6 * k * m, 8 * k * m, 0, '#FFA62E'); oval(x, px, py + 2 * k * m, 1.9 * k * m, 4.5 * k * m, 0, '#FFFFFF');
    };
    [[0.07, 0.05, 1.1], [0.2, 0.025, 0.8], [0.13, 0.155, 0.85], [0.93, 0.07, 1.1], [0.81, 0.03, 0.8], [0.87, 0.17, 0.9], [0.05, 0.7, 0.9], [0.95, 0.695, 0.9]].forEach(([a, b, k]) => taper(a * w, b * h, k));
    x.save(); x.translate(w * 0.5, h * 0.765); x.scale(m, m); // open book pouring out light
    glow(x, 0, -30, 150, [0, 'rgb(150 225 255 / .9)'], [0.3, 'rgb(90 150 255 / .45)'], [1, 'rgb(90 90 255 / 0)']);
    poly(x, [[-46, 4], [46, 4], [92, -100], [-92, -100]], 'rgb(190 235 255 / .22)');
    for (const k of [-1, 1]) { x.save(); x.scale(k, 1); poly(x, [[0, 12], [64, 0], [64, 8], [0, 21]], '#7A1C30'); for (const [d, fill] of [[4, '#D9BE92'], [2, '#EAD6B0'], [0, '#FFF8E4']]) { x.beginPath(); x.moveTo(0, 8 + d); x.quadraticCurveTo(24, -14 + d, 60, -5 + d); x.lineTo(56, -22 + d); x.quadraticCurveTo(24, -30 + d, 0, -12 + d); x.closePath(); x.fillStyle = fill; x.fill(); } for (let i = 0; i < 3; i++) line(x, [[12, -13 + i * 5], [48, -15 + i * 4]], 'rgb(120 70 40 / .5)', 1.5); x.restore(); }
    for (let i = 0; i < 26; i++) { const a = i * 0.62, d = 6 + i * 2.6; sparkle(x, Math.cos(a) * d, -30 - i * 2.8, 2 + (i % 4) * 1.6, ['#FFFFFF', '#FFE680', '#9FE8FF', '#FFB0F0'][i % 4]); }
    x.restore();
    x.save(); x.translate(w * 0.09, h * 0.985); for (const [i, wide] of [[0, 92], [1, 78], [2, 84]]) { const y = -(i + 1) * 17 * m; box(x, -wide / 2 * m, y, wide * m, 16 * m, 4 * m, coats[i * 2]); box(x, (-wide / 2 + 6) * m, y + 4 * m, (wide - 3) * m, 8 * m, 2 * m, '#FFF1D0'); } x.restore();
    x.save(); x.translate(w * 0.93, h * 0.99); for (const [i, wide] of [[0, 88], [1, 76]]) { const y = -(i + 1) * 17 * m; box(x, -wide / 2 * m, y, wide * m, 16 * m, 4 * m, coats[i * 2 + 3]); box(x, (-wide / 2 - 3) * m, y + 4 * m, (wide - 3) * m, 8 * m, 2 * m, '#FFF1D0'); } x.restore();
  }
  WORLDS.push({ name: 'Thư Viện Bùa Chú', body: grimoire, paint: palette(['#C8082C', '#FF6A0A', '#FFD91E', '#149A48', '#1272EA', '#7430E4', '#F0489E'], '#12020C'), scene: library, deep: '#3E0F1C',
    tray: ['#C97A44', '#240A12', '#15050A', '#38131D'], drop: 'shard', mote: 'ember', tone: ['triangle', 247, MINOR] });

  // ---------- 7. Treasure chests: painted planks, gold straps, a lock on every cell ----------

  function chest(x, cells, paint, s) {
    const [light, face, edge, kind] = paint, gold = kind === GREY ? ['#EEF2F6', '#AAB4BE', '#4B525B'] : GOLD, metal = (a, b, c, d) => slope(x, a, b, c, d, [0, gold[0]], [0.45, gold[1]], [1, mix(gold[1], gold[2], 0.65)]);
    solid(x, cells, [light, face, mix(edge, '#1A0608', 0.3)], s, { inset: 0.03, R: 0.16, thick: 0.12, shine: 0.45 }, () => {
      for (const [r, c] of cells) {
        x.save(); x.translate(c * s, r * s); x.scale(s, s);
        x.fillStyle = slope(x, 0, 0, 0, 0.44, [0, mix(face, light, 0.35)], [0.3, mix(light, '#FFFFFF', 0.15)], [0.6, face], [1, mix(face, edge, 0.45)]); x.fillRect(0, 0, 1, 0.42); // rounded lid
        x.fillStyle = slope(x, 0, 0.42, 0, 1, [0, mix(face, light, 0.25)], [0.4, face], [1, mix(face, edge, 0.4)]); x.fillRect(0, 0.42, 1, 0.58);
        for (const y of [0.7]) { x.fillStyle = `${edge}B0`; x.fillRect(0, y, 1, 0.022); x.fillStyle = `${light}80`; x.fillRect(0, y + 0.022, 1, 0.014); }
        for (const [y, a, b] of [[0.2, 0.3, 0.62], [0.12, 0.45, 0.8], [0.57, 0.26, 0.42], [0.82, 0.3, 0.7], [0.88, 0.5, 0.78], [0.62, 0.62, 0.76]]) line(x, [[a, y], [(a + b) / 2, y - 0.015], [b, y]], `${edge}66`, 0.016); // wood grain
        for (const a of [0.115, 0.805]) { x.fillStyle = gold[2]; x.fillRect(a - 0.012, 0, 0.104, 1); x.fillStyle = slope(x, a, 0, a + 0.08, 0, [0, gold[0]], [0.5, gold[1]], [1, mix(gold[1], gold[2], 0.5)]); x.fillRect(a, 0, 0.08, 1); for (const y of [0.17, 0.62, 0.84]) { circle(x, a + 0.04, y + 0.008, 0.026, gold[2]); circle(x, a + 0.036, y - 0.002, 0.019, '#FFFFFF'); } }
        x.fillStyle = '#1A0608'; x.fillRect(0, 0.385, 1, 0.085); // treasure glinting under the lid
        for (let i = 0; i < 9; i++) { oval(x, 0.055 + i * 0.112, 0.435 + (i % 2) * 0.012, 0.062, 0.035, 0, gold[1]); oval(x, 0.05 + i * 0.112, 0.425 + (i % 2) * 0.012, 0.035, 0.014, 0, '#FFFBE0'); }
        x.restore();
      }
      seams(x, cells, s, `${edge}`, 0.04); seams(x, cells, s, `${light}80`, 0.016, 0.026);
    });
    for (const [r, c] of cells) {
      x.save(); x.translate(c * s, r * s - s * 0.045); x.scale(s, s);
      box(x, 0.345, 0.355, 0.31, 0.37, 0.09, gold[2]); box(x, 0.36, 0.355, 0.28, 0.34, 0.08, metal(0.36, 0.35, 0.62, 0.7)); box(x, 0.385, 0.375, 0.23, 0.04, 0.02, 'rgb(255 255 255 / .75)');
      circle(x, 0.5, 0.505, 0.055, '#241008'); poly(x, [[0.48, 0.52], [0.52, 0.52], [0.545, 0.635], [0.455, 0.635]], '#241008');
      x.restore();
    }
  }

  function pirates(x, w, h, m) {
    sky(x, w, h, [0, '#2E2A78'], [0.2, '#7A3A92'], [0.42, '#E2567A'], [0.62, '#FF9A4A'], [0.725, '#FFE08A'], [0.726, '#1E8FA6'], [0.8, '#0E6E93'], [1, '#0A3A66']);
    const rand = seeded(59), sea = h * 0.725;
    glow(x, w * 0.7, sea, w * 0.75, [0, 'rgb(255 245 180 / .95)'], [0.3, 'rgb(255 200 90 / .45)'], [1, 'rgb(255 150 80 / 0)']);
    x.save(); x.beginPath(); x.rect(0, 0, w, sea); x.clip(); circle(x, w * 0.7, sea - 8 * m, 42 * m, '#FFF9D0'); x.restore();
    for (const [a, b, k, o] of [[0.12, 0.2, 1.3, 0.35], [0.9, 0.15, 1.5, 0.3], [0.1, 0.05, 1, 0.25], [0.34, 0.69, 1, 0.5], [0.95, 0.685, 1.1, 0.5]]) for (const [i, j, r] of [[-30, 4, 13], [-12, -3, 19], [10, -6, 22], [30, 2, 15]]) oval(x, a * w + i * k * m, b * h + j * k * m, r * 1.5 * k * m, r * 0.7 * k * m, 0, `rgb(255 200 190 / ${o})`);
    for (let i = 0; i < 46; i++) { const y = sea + (i / 46) ** 1.3 * h * 0.18, near = 1 - Math.min(1, Math.abs((i % 7) - 3) / 4); box(x, w * 0.7 + (rand() - 0.5) * (70 + i * 5) * m, y, (10 + rand() * 34) * m, 2 * m, m, `rgb(255 236 160 / ${0.25 + near * 0.5})`); }
    x.save(); x.translate(w * 0.29, sea + 12 * m); x.scale(m * 0.78, m * 0.78); // galleon in the sunset
    for (const [px, tall, wide] of [[-38, 74, 30], [4, 92, 38], [42, 66, 26]]) {
      x.fillStyle = '#2C1220'; x.fillRect(px - 2, -tall - 16, 4, tall + 6);
      for (const [y, k] of [[0.98, 0.62], [0.66, 0.85], [0.3, 1]]) { const t = tall * 0.31, top = -18 - tall * y + 8, a = wide * k; x.beginPath(); x.moveTo(px - a * 0.8, top); x.lineTo(px + a * 0.8, top); x.quadraticCurveTo(px + a * 1.25, top + t * 0.6, px + a, top + t); x.quadraticCurveTo(px, top + t * 0.72, px - a, top + t); x.quadraticCurveTo(px - a * 0.55, top + t * 0.5, px - a * 0.8, top); x.closePath(); x.fillStyle = slope(x, px - a, 0, px + a, 0, [0, '#C2405E'], [0.55, '#FF8E6B'], [1, '#FFE0A8']); x.fill(); }
      poly(x, [[px, -tall - 18], [px + 18, -tall - 13], [px, -tall - 8]], '#1A0A18');
    }
    x.beginPath(); x.moveTo(-78, -30); x.quadraticCurveTo(-66, -12, -40, -14); x.lineTo(44, -14); x.quadraticCurveTo(66, -16, 84, -32); x.quadraticCurveTo(76, 6, 52, 10); x.lineTo(-52, 10); x.quadraticCurveTo(-74, 2, -78, -30); x.closePath(); x.fillStyle = slope(x, 0, -30, 0, 10, [0, '#8A4326'], [1, '#2C1220']); x.fill();
    x.fillStyle = '#FFC64A'; x.fillRect(-66, -12, 134, 2.5); for (let i = 0; i < 7; i++) box(x, -50 + i * 15, -5, 6, 6, 1, i % 2 ? '#FFD86B' : '#160810'); x.restore();
    for (let k = 0; k < 4; k++) { x.beginPath(); x.moveTo(0, h); for (let i = 0; i <= 40; i++) x.lineTo(w * i / 40, sea + (14 + k * 20) * m + Math.abs(Math.sin(i * 0.42 + k * 1.3)) * -7 * m); x.lineTo(w, h); x.closePath(); x.fillStyle = ['#1789A6', '#127796', '#0E6386', '#0B4F75'][k]; x.globalAlpha = 0.75; x.fill(); x.globalAlpha = 1; }
    const palm = (px, py, k, lean) => { x.save(); x.translate(px, py); x.scale(k * m, k * m); x.beginPath(); x.moveTo(-6, 0); x.quadraticCurveTo(lean * 4, -50, lean * 26, -92); x.lineTo(lean * 26 + 6, -90); x.quadraticCurveTo(lean * 8 + 6, -48, 8, 0); x.closePath(); x.fillStyle = '#3A1826'; x.fill(); for (let i = 0; i < 7; i++) { x.save(); x.translate(lean * 26 + 3, -92); x.rotate(-Math.PI + i * 0.52); x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(26, -17, 56, 9); x.quadraticCurveTo(26, -2, 0, 0); x.fillStyle = i % 2 ? '#145E4C' : '#1E8A5E'; x.fill(); x.restore(); } x.restore(); };
    x.beginPath(); x.moveTo(w * 0.66, h * 0.8); x.quadraticCurveTo(w * 0.86, h * 0.745, w * 1.1, h * 0.77); x.lineTo(w * 1.1, h * 0.82); x.closePath(); x.fillStyle = '#F2B25E'; x.fill(); palm(w * 0.9, h * 0.775, 0.85, 1); palm(w * 0.96, h * 0.78, 0.65, -1);
    hills(x, w, h, h * 0.955, 2, '#F0B45C', 2); hills(x, w, h, h * 0.965, 2, '#FFD285', 2.1);
    const hue = ['#FF2E4D', '#2BD45E', '#22A2FF', '#C04DFF'];
    for (const [cx, n, wide] of [[0.1, 26, 0.16], [0.88, 30, 0.2]]) for (let i = 0; i < n; i++) { const px = w * (cx + (rand() - 0.5) * wide * 1.4), y = h * (0.965 + rand() * 0.035) - (1 - Math.abs(px / w - cx) / wide) * 16 * m; if (i % 7 === 3) { const q = hue[i % 4]; poly(x, [[px - 8 * m, y], [px, y - 9 * m], [px + 8 * m, y], [px, y + 9 * m]], q); poly(x, [[px - 8 * m, y], [px, y - 9 * m], [px, y]], mix(q, '#FFFFFF', 0.55)); } else { oval(x, px, y + 2 * m, 9 * m, 5.5 * m, 0, '#A05E0C'); oval(x, px, y, 9 * m, 5.5 * m, 0, '#FFC933'); oval(x, px, y - 0.6 * m, 5.5 * m, 3 * m, 0, '#FFF0A0'); } }
    x.strokeStyle = '#1E1240'; x.lineCap = 'round'; // rigging in the top corners
    for (const k of [-1, 1]) { x.save(); if (k > 0) { x.translate(w, 0); x.scale(-1, 1); } x.lineWidth = 3 * m; for (const a of [0.04, 0.13, 0.22]) { x.beginPath(); x.moveTo(w * a, -4 * m); x.lineTo(w * (a * 0.25 - 0.07), h * 0.215); x.stroke(); } x.lineWidth = 2 * m; for (let i = 1; i < 9; i++) { const q = i / 9; x.beginPath(); x.moveTo(w * (0.04 - q * 0.1), h * 0.215 * q); x.quadraticCurveTo(w * 0.07 * (1 - q), h * (0.215 * q + 0.006), w * (0.22 - q * 0.235), h * 0.215 * q); x.stroke(); } x.restore(); }
  }
  WORLDS.push({ name: 'Kho Báu Hải Tặc', body: chest, paint: palette(['#DC1430', '#FB6A0C', '#FFD626', '#16A850', '#1680F0', '#8038EA', '#F750AA'], '#1E0610'), scene: pirates, deep: '#2C1A56',
    tray: ['#E0A03A', '#2A1238', '#1A0A26', '#3D1D4E'], drop: 'ball', mote: 'spark', tone: ['sawtooth', 262, BLUES] });

  // ---------- 8. Foil balloons: mirror-bright, puffed up, wrinkled along every welded seam ----------

  function foil(x, cells, paint, s) {
    const [light, face, edge] = paint, chrome = mix(light, '#FFFFFF', 0.6), deep = mix(face, edge, 0.62), rand = seeded(paint[3] * 41 + 5);
    solid(x, cells, [light, face, edge], s, { inset: 0.025, R: 0.38, thick: 0.1, shine: 0.75 }, () => {
      for (const [r, c] of cells) {
        x.save(); x.translate((c + 0.5) * s, (r + 0.5) * s); x.scale(s, s);
        x.fillStyle = slope(x, -0.1, -0.5, 0.1, 0.5, [0, mix(face, light, 0.3)], [0.14, light], [0.24, chrome], [0.33, light], [0.46, face], [0.66, deep], [0.76, mix(face, edge, 0.25)], [0.86, mix(light, face, 0.25)], [0.94, face], [1, deep]); x.fillRect(-0.5, -0.5, 1, 1); // sky, horizon and ground mirrored in the foil
        x.fillStyle = stops(x.createRadialGradient(0, -0.02, 0.22, 0, 0, 0.7), [[0, `${edge}00`], [0.55, `${edge}10`], [1, `${edge}B0`]]); x.fillRect(-0.5, -0.5, 1, 1);
        for (const [i, [dr, dc]] of [[-1, 0], [0, 1], [1, 0], [0, -1]].entries()) { // wrinkles run in from each seam
          const joined = neighbour(cells, r + dr, c + dc);
          x.save(); x.rotate(i * Math.PI / 2);
          for (let j = -2; j <= 2; j++) { const px = j * 0.165 + (rand() - 0.5) * 0.05, long = (joined ? 0.15 : 0.1) + rand() * 0.07; poly(x, [[px - 0.028, -0.5], [px + 0.028, -0.5], [px * 0.84, -0.5 + long]], j % 2 ? 'rgb(255 255 255 / .5)' : `${edge}78`); }
          x.restore();
        }
        x.beginPath(); x.moveTo(-0.34, -0.08); x.quadraticCurveTo(-0.35, -0.32, -0.08, -0.34); x.quadraticCurveTo(-0.22, -0.25, -0.25, -0.06); x.closePath(); x.fillStyle = 'rgb(255 255 255 / .95)'; x.fill();
        sparkle(x, 0.22, -0.2, 0.13); oval(x, 0.2, 0.31, 0.12, 0.026, -0.25, 'rgb(255 255 255 / .6)');
        x.restore();
      }
      seams(x, cells, s, `${edge}C0`, 0.04); seams(x, cells, s, 'rgb(255 255 255 / .7)', 0.018, 0.028);
    });
  }

  function balloonFair(x, w, h, m) {
    sky(x, w, h, [0, '#0B55B8'], [0.22, '#2C8CE6'], [0.5, '#6CC4F7'], [0.76, '#E2F7FF'], [1, '#BDEFA8']);
    glow(x, w * 0.5, h * 0.7, w * 0.8, [0, 'rgb(255 250 215 / .95)'], [1, 'rgb(255 250 215 / 0)']);
    const cloud = (px, y, k, o) => { for (const [a, b, r] of [[-40, 6, 15], [-20, -4, 21], [6, -9, 26], [32, 0, 19], [50, 8, 12]]) circle(x, px + a * k * m, y + b * k * m, r * k * m, `rgb(255 255 255 / ${o})`); box(x, px - 52 * k * m, y + 4 * k * m, 112 * k * m, 17 * k * m, 8 * k * m, `rgb(255 255 255 / ${o})`); };
    const veil = (...a) => { x.save(); x.globalAlpha = a.pop(); cloud(...a, 1); x.restore(); };
    veil(w * 0.02, h * 0.21, 1, 0.3); veil(w * 0.97, h * 0.215, 1.1, 0.3); veil(w * 0.48, h * 0.03, 0.8, 0.14); cloud(w * 0.3, h * 0.715, 0.75, 0.9); cloud(w * 0.72, h * 0.7, 0.6, 0.9);
    const balloon = (px, y, R, colors, lit = 0) => { // hot air balloon, y = middle of the envelope
      const u = R * m; x.save(); x.translate(px, y); x.scale(u, u);
      x.strokeStyle = '#6A3A1C'; x.lineWidth = 0.03; x.beginPath(); for (const a of [-0.22, -0.08, 0.08, 0.22]) { x.moveTo(a * 1.4, 1.1); x.lineTo(a * 0.9, 1.62); } x.stroke();
      if (lit) glow(x, 0, 1.18, 0.45, [0, 'rgb(255 220 90 / .95)'], [1, 'rgb(255 170 40 / 0)']);
      box(x, -0.23, 1.6, 0.46, 0.34, 0.09, slope(x, -0.2, 0, 0.23, 0, [0, '#E0A25C'], [1, '#7A431C'])); box(x, -0.26, 1.57, 0.52, 0.09, 0.045, '#FFD9A0');
      x.beginPath(); x.moveTo(-0.3, 1.16); x.bezierCurveTo(-0.55, 0.8, -1.02, 0.55, -1, -0.05); x.bezierCurveTo(-0.98, -0.68, -0.52, -1, 0, -1); x.bezierCurveTo(0.52, -1, 0.98, -0.68, 1, -0.05); x.bezierCurveTo(1.02, 0.55, 0.55, 0.8, 0.3, 1.16); x.quadraticCurveTo(0, 1.24, -0.3, 1.16); x.closePath(); x.save(); x.clip();
      const cut = [1.05, 0.78, 0.46, 0.16]; cut.forEach((k, i) => { x.fillStyle = colors[i % colors.length]; x.beginPath(); x.moveTo(0, -1.02); x.bezierCurveTo(-k * 1.25, -0.95, -k * 1.2, 0.5, -k * 0.3, 1.3); x.lineTo(k * 0.3, 1.3); x.bezierCurveTo(k * 1.2, 0.5, k * 1.25, -0.95, 0, -1.02); x.fill(); });
      x.fillStyle = '#FFFFFF'; x.globalAlpha = 0.9; x.beginPath(); for (let i = 0; i <= 12; i++) x.lineTo(-1.1 + i * 0.1834, 0.2 + (i % 2) * 0.17 + 0.1 * Math.cos((i / 6 - 1) * 1.5)); for (let i = 12; i >= 0; i--) x.lineTo(-1.1 + i * 0.1834, 0.36 + (i % 2) * 0.17 + 0.1 * Math.cos((i / 6 - 1) * 1.5)); x.closePath(); x.fill(); x.globalAlpha = 1;
      x.fillStyle = orb(x, 0, 0, 1.12, [0, 'rgb(255 255 255 / .75)'], [0.3, 'rgb(255 255 255 / .12)'], [0.6, 'rgb(30 10 80 / 0)'], [1, 'rgb(30 10 80 / .5)']); x.fillRect(-1.1, -1.1, 2.2, 2.4); x.restore(); oval(x, -0.45, -0.5, 0.2, 0.1, -0.8, 'rgb(255 255 255 / .85)');
      x.restore();
    };
    balloon(w * 0.115, h * 0.075, 40, ['#F0243E', '#FFD23B', '#FF7A1A', '#FFFFFF'], 1); balloon(w * 0.905, h * 0.1, 33, ['#7A3CF0', '#FF5CB8', '#FFC93B', '#FFFFFF'], 1); balloon(w * 0.76, h * 0.028, 13, ['#12A866', '#FFE14A']);
    balloon(w * 0.1, h * 0.7, 25, ['#FF8A14', '#FFFFFF', '#1E8CF5'], 1); balloon(w * 0.5, h * 0.707, 21, ['#F552AE', '#FFE14A', '#8A42E8'], 1); balloon(w * 0.9, h * 0.703, 25, ['#1FB45C', '#FFE14A', '#F0243E'], 1);
    hills(x, w, h, h * 0.775, 2, '#8EDB8A', 1); hills(x, w, h, h * 0.79, 3, '#4FBF62', 4);
    const base = h * 0.79, marquee = (px, k, color) => { const u = k * m; x.fillStyle = '#FFF6E2'; x.fillRect(px - 24 * u, base - 20 * u, 48 * u, 26 * u); x.fillStyle = color; for (const a of [-24, -5, 14]) x.fillRect(px + a * u, base - 20 * u, 10 * u, 26 * u); poly(x, [[px - 31 * u, base - 18 * u], [px, base - 46 * u], [px + 31 * u, base - 18 * u]], color); poly(x, [[px - 11 * u, base - 18 * u], [px, base - 46 * u], [px + 11 * u, base - 18 * u]], '#FFF6E2'); poly(x, [[px, base - 58 * u], [px + 13 * u, base - 53 * u], [px, base - 48 * u]], '#FFC83B'); x.fillStyle = '#6A3A1C'; x.fillRect(px - u, base - 58 * u, 2 * u, 14 * u); };
    marquee(w * 0.3, 0.95, '#F0243E'); marquee(w * 0.7, 0.95, '#1E8CF5');
    for (const [y0, sag, n] of [[0.755, 0.02, 15]]) for (let i = 0; i < n; i++) { const p = (i + 0.5) / n, px = w * p, y = h * (y0 + sag * 4 * p * (1 - p)), hue = ['#F0243E', '#FFC83B', '#1FB45C', '#1E8CF5', '#F552AE'][i % 5]; if (!i) { x.strokeStyle = '#FFFFFF'; x.lineWidth = 1.6 * m; x.beginPath(); for (let q = 0; q <= 20; q++) x.lineTo(w * q / 20, h * (y0 + sag * 4 * (q / 20) * (1 - q / 20))); x.stroke(); } poly(x, [[px - 8 * m, y], [px + 8 * m, y], [px, y + 14 * m]], hue); } // bunting
    x.fillStyle = vertical(x, h, [0.8, '#3DB257'], [1, '#0F6E4A']); x.beginPath(); x.moveTo(0, h * 0.815); x.quadraticCurveTo(w * 0.5, h * 0.79, w, h * 0.815); x.lineTo(w, h); x.lineTo(0, h); x.closePath(); x.fill();
    const rand = seeded(127); for (let i = 0; i < 90; i++) { const px = rand() * w, y = h * (0.82 + rand() * 0.18), r = (1.4 + rand() * 2) * m; circle(x, px, y, r * 1.5, ['#FFFFFF', '#FFE14A', '#FF9AD0', '#FFB04A'][i % 4]); circle(x, px, y, r * 0.55, i % 4 === 1 ? '#F08A14' : '#FFC83B'); }
    const bunch = (px, y, list) => { x.lineWidth = 1.4 * m; x.strokeStyle = 'rgb(255 255 255 / .85)'; for (const [a, b] of list) { x.beginPath(); x.moveTo(px + a * m, y + b * m); x.quadraticCurveTo(px + a * 0.2 * m, y + (b + 30) * m, px, y + 70 * m); x.stroke(); } for (const [a, b, color] of list) { const cx = px + a * m, cy = y + b * m; x.beginPath(); x.ellipse(cx, cy, 14 * m, 17 * m, 0, 0, TAU); x.fillStyle = orb(x, cx, cy, 17 * m, [0, '#FFFFFF'], [0.3, mix(color, '#FFFFFF', 0.4)], [0.6, color], [1, mix(color, '#200840', 0.45)]); x.fill(); poly(x, [[cx, cy + 15 * m], [cx - 3 * m, cy + 21 * m], [cx + 3 * m, cy + 21 * m]], color); oval(x, cx - 5 * m, cy - 8 * m, 3 * m, 5 * m, 0.5, 'rgb(255 255 255 / .9)'); } };
    bunch(w * 0.075, h * 0.955, [[-14, 4, '#1E8CF5'], [12, 0, '#FFC21A'], [-2, -16, '#F0243E']]); bunch(w * 0.925, h * 0.955, [[14, 3, '#1FB45C'], [-13, 0, '#F552AE'], [2, -17, '#8A42E8']]);
  }
  WORLDS.push({ name: 'Hội Bóng Bay', body: foil, paint: palette(['#F0182F', '#FF7A0A', '#FFC400', '#12AE4C', '#0F7EF5', '#8030F0', '#FF45AC'], '#1A0230'), scene: balloonFair, deep: '#0A3E86',
    tray: ['#FFFFFF', '#0E3F86', '#0A2F68', '#1A539E'], drop: 'ball', mote: 'sprinkle', tone: ['triangle', 523, MAJOR] });

  // ---------- 9. Toadstools: spotted domes over pale gills, glowing in the dark ----------

  function toadstool(x, cells, paint, s) {
    const [light, face, edge, kind] = paint, gill = mix('#FFF0D2', face, 0.22), drop = 0.1 * s, skirt = outline(cells, s, 0.05 * s, 0.4 * s, drop);
    x.save(); x.shadowColor = light; x.shadowBlur = s * 0.2; x.fillStyle = gill; x.fill(skirt); x.restore();
    for (let d = 0; d <= drop; d++) { x.fillStyle = mix(gill, edge, 0.35); x.fill(outline(cells, s, 0.05 * s, 0.4 * s, d)); }
    x.save(); x.clip(skirt); x.fillStyle = gill;
    for (let i = 0; i < 70; i++) x.fillRect(i * s / 14, 0, s * 0.036, s * 6); x.restore(); // gills
    x.save(); x.translate(0, -s * 0.055);
    solid(x, cells, [light, face, edge], s, { inset: 0.025, R: 0.44, thick: 0.03, shine: 0.6 }, () => {
      for (const [r, c] of cells) {
        const px = (c + 0.5) * s, py = (r + 0.5) * s, g = x.createRadialGradient(px - s * 0.12, py - s * 0.2, s * 0.02, px, py, s * 0.72);
        x.fillStyle = stops(g, [[0, mix(light, '#FFFFFF', 0.4)], [0.25, mix(face, light, 0.5)], [0.6, face], [1, mix(face, edge, 0.8)]]); x.fillRect(c * s, r * s, s, s);
        for (const [a, b, u, v, t] of [[0.02, 0.03, 0.17, 0.155, 0], [-0.31, -0.13, 0.075, 0.095, 0.3], [0.31, -0.2, 0.085, 0.1, -0.5], [-0.05, -0.36, 0.1, 0.06, 0], [-0.27, 0.28, 0.095, 0.075, 0.7], [0.25, 0.31, 0.1, 0.07, -0.6], [0.4, 0.09, 0.04, 0.07, 0], [-0.43, 0.09, 0.03, 0.05, 0], [0.02, 0.42, 0.06, 0.035, 0]]) {
          oval(x, px + a * s, py + (b + 0.03) * s, u * s, v * s, t, `${edge}99`); oval(x, px + a * s, py + b * s, u * s, v * s, t, mix('#FFFFFF', face, 0.1)); oval(x, px + (a - u * 0.15) * s, py + (b - v * 0.18) * s, u * 0.72 * s, v * 0.68 * s, t, '#FFFFFF');
        }
        oval(x, px - s * 0.2, py - s * 0.29, s * 0.1, s * 0.04, -0.5, 'rgb(255 255 255 / .75)');
      }
    });
    x.restore();
  }

  function fairyWood(x, w, h, m) {
    sky(x, w, h, [0, '#052038'], [0.3, '#07505E'], [0.62, '#12958A'], [0.78, '#5FD9A8'], [1, '#04323A']);
    glow(x, w * 0.5, h * 0.7, w * 0.8, [0, 'rgb(210 255 190 / .7)'], [1, 'rgb(120 255 200 / 0)']);
    for (const [a, b, o] of [[0.2, 0.1, 0.1], [0.5, 0.16, 0.1], [0.78, 0.09, 0.12]]) poly(x, [[w * a, 0], [w * (a + b), 0], [w * (a + b * 1.9 - 0.2), h * 0.8], [w * (a - 0.32), h * 0.8]], `rgb(200 255 225 / ${o})`);
    const rand = seeded(73), trunk = (px, wide, fill, rim) => { // twisted tree with roots
      const u = wide * m; x.beginPath(); x.moveTo(px - u * 0.7, -5); x.bezierCurveTo(px - u * 0.2, h * 0.25, px - u * 0.75, h * 0.5, px - u * 0.4, h * 0.7); x.quadraticCurveTo(px - u * 0.6, h * 0.79, px - u * 1.5, h * 0.83); x.lineTo(px + u * 1.5, h * 0.83); x.quadraticCurveTo(px + u * 0.6, h * 0.79, px + u * 0.45, h * 0.7); x.bezierCurveTo(px + u * 0.2, h * 0.5, px + u * 0.8, h * 0.25, px + u * 0.6, -5); x.closePath(); x.fillStyle = fill; x.fill();
      x.beginPath(); x.moveTo(px + u * 0.6, -5); x.bezierCurveTo(px + u * 0.8, h * 0.25, px + u * 0.2, h * 0.5, px + u * 0.45, h * 0.7); x.strokeStyle = rim; x.lineWidth = 2.5 * m; x.stroke();
    };
    for (const [a, k] of [[0.26, 20], [0.42, 14], [0.6, 16], [0.75, 22]]) trunk(w * a, k, '#0F7477', 'rgb(190 255 220 / .25)');
    trunk(w * 0.01, 52, '#06343F', 'rgb(140 255 210 / .5)'); trunk(w * 1.0, 48, '#06343F', 'rgb(140 255 210 / .2)');
    hills(x, w, h, h * 0.79, 3, '#0B5B56', 3);
    const hue = palette(['#FF4358', '#FF9430', '#FFD23B', '#4BE07A', '#36B4FF', '#A864FF', '#FF6CC4'], '#04202E');
    const cap = (px, base, tall, wide, i, home) => { // giant glowing toadstool
      const [light, face, edge] = hue[i], T = tall * m, W = wide * m, y = base - T;
      glow(x, px, y, W * 2, [0, `${face}99`], [1, `${face}00`]);
      x.beginPath(); x.moveTo(px - W * 0.24, y); x.quadraticCurveTo(px - W * 0.16, base - T * 0.4, px - W * 0.32, base + 3 * m); x.lineTo(px + W * 0.32, base + 3 * m); x.quadraticCurveTo(px + W * 0.16, base - T * 0.4, px + W * 0.24, y); x.closePath(); x.fillStyle = slope(x, px - W * 0.3, 0, px + W * 0.3, 0, [0, '#FFFBEA'], [0.5, '#F2DDB8'], [1, '#A98A72']); x.fill();
      if (home) { box(x, px - W * 0.12, base - T * 0.36, W * 0.24, T * 0.38, W * 0.12, '#6B3518'); circle(x, px + W * 0.06, base - T * 0.15, 1.4 * m, '#FFD84B'); glow(x, px, base - T * 0.56, W * 0.3, [0, 'rgb(255 220 90 / .9)'], [1, 'rgb(255 200 60 / 0)']); circle(x, px, base - T * 0.56, W * 0.085, '#6B3518'); circle(x, px, base - T * 0.56, W * 0.065, '#FFE98A'); }
      oval(x, px, y, W * 0.94, W * 0.2, 0, mix('#FFF0D2', face, 0.35)); x.strokeStyle = `${edge}66`; x.lineWidth = m; x.beginPath(); for (let k = -8; k <= 8; k++) { x.moveTo(px, y - W * 0.02); x.lineTo(px + k * W * 0.112, y + W * 0.2 * Math.sqrt(1 - (k / 8.6) ** 2)); } x.stroke();
      x.save(); x.beginPath(); x.moveTo(px - W, y); x.bezierCurveTo(px - W * 0.95, y - W * 1.05, px + W * 0.95, y - W * 1.05, px + W, y); x.quadraticCurveTo(px, y + W * 0.2, px - W, y); x.closePath(); x.fillStyle = orb(x, px, y - W * 0.3, W, [0, mix(light, '#FFFFFF', 0.5)], [0.35, face], [1, edge]); x.fill(); x.clip();
      for (const [a, b, r] of [[-0.1, -0.5, 0.17], [0.42, -0.38, 0.13], [-0.55, -0.3, 0.12], [0.1, -0.12, 0.11], [0.75, -0.12, 0.09], [-0.33, -0.05, 0.08], [-0.85, -0.05, 0.08], [0.45, 0, 0.07]]) oval(x, px + a * W, y + b * W, r * W * 1.1, r * W * 0.85, 0, '#FFFDF0');
      x.restore();
    };
    const base = h * 0.785;
    cap(w * 0.37, base, 40, 20, 4); cap(w * 0.66, base, 44, 22, 5); cap(w * 0.12, base + 2 * m, 52, 34, 0, true); cap(w * 0.52, base + 4 * m, 30, 26, 2); cap(w * 0.86, base + 3 * m, 48, 38, 6, true); cap(w * 0.25, base + 5 * m, 20, 14, 3); cap(w * 0.73, base + 6 * m, 18, 12, 1);
    hills(x, w, h, h * 0.815, 4, '#0A6A58', 6); hills(x, w, h, h * 0.965, 3, '#042A30', 2);
    for (let i = 0; i < 70; i++) { const px = rand() * w, y = h * (0.81 + rand() * 0.18), t = (8 + rand() * 14) * m; poly(x, [[px - 2 * m, y], [px + (rand() - 0.5) * 9 * m, y - t], [px + 2 * m, y]], i % 3 ? '#1C9A74' : '#4BD39A'); }
    for (const [a, i] of [[0.05, 5], [0.34, 1], [0.665, 4], [0.95, 2]]) cap(w * a, h * 0.99, 28, 17, i);
    for (let k = 0; k < 7; k++) { const px = w * [0.03, 0.1, 0.17, 0.24, 0.8, 0.88, 0.96][k], long = h * [0.17, 0.11, 0.15, 0.05, 0.06, 0.16, 0.1][k]; x.beginPath(); x.moveTo(px, 0); x.quadraticCurveTo(px + 9 * m, long * 0.5, px, long); x.strokeStyle = '#0C6B58'; x.lineWidth = 2.5 * m; x.stroke(); for (let y = 10 * m; y < long; y += 13 * m) for (const q of [-1, 1]) { x.save(); x.translate(px + Math.sin(y / long * Math.PI) * 4 * m, y); x.rotate(q * 0.6 + (q < 0 ? Math.PI : 0)); x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(6 * m, -6 * m, 13 * m, 0); x.quadraticCurveTo(6 * m, 5 * m, 0, 0); x.fillStyle = q < 0 ? '#1C9A74' : '#127A62'; x.fill(); x.restore(); } glow(x, px, long + 4 * m, 14 * m, [0, 'rgb(255 250 170 / .9)'], [1, 'rgb(255 250 170 / 0)']); circle(x, px, long + 4 * m, 3 * m, '#FFFBD0'); } // vines with light buds
    for (let i = 0; i < 34; i++) { const px = rand() * w, y = h * rand() * 0.98, r = (1 + rand() * 1.6) * m; glow(x, px, y, r * 5, [0, 'rgb(230 255 150 / .7)'], [1, 'rgb(230 255 150 / 0)']); circle(x, px, y, r, '#FBFFD8'); }
  }
  WORLDS.push({ name: 'Rừng Nấm Tiên', body: toadstool, paint: palette(['#F0243A', '#FF7D14', '#FFC40F', '#22B455', '#1C8CFF', '#8F40F2', '#FF52B2'], '#0A0828'), scene: fairyWood, deep: '#04343C',
    tray: ['#2FB58C', '#05303A', '#031E28', '#0A434C'], drop: 'ball', mote: 'spark', tone: ['sine', 330, SAKURA] });

  // ---------- 10. Clockwork: coloured steel gears running in a brass case ----------

  function clockwork(x, cells, paint, s) {
    const [light, face, edge, kind] = paint, brass = kind === GREY ? ['#EEF2F6', '#AAB4BE', '#4B525B'] : ['#FFE6A6', '#D99A3C', '#6E3C10'], sheen = (a, b, c) => slope(x, -0.35, -0.38, 0.35, 0.4, [0, a], [0.3, b], [0.48, a], [0.62, b], [1, c]);
    solid(x, cells, [brass[0], '#3A2114', brass[2]], s, { inset: 0.025, R: 0.2, thick: 0.11, shine: 0.5 }, () => {
      for (const [r, c] of cells) glow(x, (c + 0.5) * s, (r + 0.5) * s, s * 0.72, [0, mix(face, '#1A0C08', 0.35)], [1, mix(edge, '#1A0C08', 0.6)]);
    });
    x.save(); x.translate(0, -s * 0.05);
    band(x, cells, s, 0.025, 0.075, 0.2, slope(x, 0, 0, s * 2, s * 2, [0, brass[0]], [0.4, brass[1]], [0.7, brass[0]], [1, brass[1]])); band(x, cells, s, 0.07, 0.085, 0.16, `${brass[2]}`);
    for (const [r, c] of cells) {
      x.save(); x.translate((c + 0.5) * s, (r + 0.5) * s); x.scale(s, s);
      const turn = (r + c) % 2 ? Math.PI / 12 : 0;
      wheel(x, 0.012, 0.045, 0.44, 12, 'rgb(12 4 2 / .6)', turn); wheel(x, 0, 0.022, 0.44, 12, edge, turn); wheel(x, 0, 0, 0.44, 12, sheen(light, face, mix(face, edge, 0.45)), turn);
      x.beginPath(); x.arc(0, 0, 0.325, 0, TAU); x.strokeStyle = `${edge}B0`; x.lineWidth = 0.025; x.stroke(); x.beginPath(); x.arc(0, 0.014, 0.325, 0.2, 2.9); x.strokeStyle = 'rgb(255 255 255 / .6)'; x.lineWidth = 0.014; x.stroke();
      for (let i = 0; i < 6; i++) { const a = turn + i * Math.PI / 3 + 0.26, px = Math.cos(a) * 0.232, py = Math.sin(a) * 0.232; circle(x, px, py + 0.012, 0.062, light); circle(x, px, py, 0.06, mix(edge, '#0A0404', 0.5)); }
      circle(x, 0, 0.018, 0.135, brass[2]); circle(x, 0, 0, 0.13, orb(x, 0, 0, 0.13, [0, '#FFFFFF'], [0.3, brass[0]], [0.7, brass[1]], [1, brass[2]]));
      x.rotate(-0.7); box(x, -0.075, -0.018, 0.15, 0.036, 0.015, brass[2]);
      x.restore();
    }
    for (const [r, c] of cells) for (const [dr, dc] of [[0, 1], [1, 0]]) if (neighbour(cells, r + dr, c + dc)) { // a pinion links neighbours
      const px = (c + 0.5 + dc / 2) * s, py = (r + 0.5 + dr / 2) * s;
      wheel(x, px, py + s * 0.02, s * 0.125, 8, brass[2], 0.2, 0.24); wheel(x, px, py, s * 0.125, 8, slope(x, px - s * 0.1, py - s * 0.1, px + s * 0.1, py + s * 0.1, [0, brass[0]], [0.6, brass[1]], [1, mix(brass[1], brass[2], 0.4)]), 0.2, 0.24); circle(x, px, py, s * 0.035, brass[2]);
    }
    x.restore();
  }

  function steamCity(x, w, h, m) {
    sky(x, w, h, [0, '#3E2030'], [0.22, '#7E4338'], [0.5, '#D98A48'], [0.72, '#FFD890'], [1, '#6E3A22']);
    glow(x, w * 0.5, h * 0.7, w * 0.8, [0, 'rgb(255 246 200 / .85)'], [1, 'rgb(255 220 150 / 0)']);
    const rand = seeded(79), puff = (px, y, k, o, tint = '255 226 190') => { for (const [a, b, r] of [[-26, 5, 14], [-8, -5, 20], [14, -3, 17], [30, 6, 12]]) circle(x, px + a * k * m, y + b * k * m, r * k * m, `rgb(${tint} / ${o})`); };
    puff(w * 0.1, h * 0.2, 1.8, 0.13); puff(w * 0.75, h * 0.23, 2.2, 0.13); puff(w * 0.9, h * 0.025, 1.6, 0.1); puff(w * 0.42, h * 0.02, 1.4, 0.08);
    const ship = (px, y, k) => { // airship
      x.save(); x.translate(px, y); x.scale(k * m, k * m);
      for (const a of [-24, 24]) line(x, [[a, 10], [a * 0.6, 36]], '#2C1418', 1.5);
      poly(x, [[-62, -4], [-84, -22], [-78, 0], [-84, 20], [-60, 4]], '#8E2F2A'); oval(x, 0, 0, 68, 25, 0, slope(x, 0, -25, 0, 25, [0, '#FFDFA0'], [0.35, '#D98440'], [1, '#5E2418'])); x.save(); x.beginPath(); x.ellipse(0, 0, 68, 25, 0, 0, TAU); x.clip(); x.strokeStyle = 'rgb(70 24 16 / .55)'; x.lineWidth = 2; for (const a of [16, 34, 52]) { x.beginPath(); x.ellipse(0, 0, a, 25, 0, 0, TAU); x.stroke(); } x.fillStyle = '#C23A30'; x.fillRect(-70, -4, 140, 8); x.fillStyle = '#FFE9B0'; x.fillRect(-70, -4, 140, 1.5); x.restore();
      box(x, -24, 32, 48, 13, 5, '#4A2018'); for (let i = 0; i < 4; i++) box(x, -18 + i * 10, 35, 6, 5, 1.5, '#FFE27A'); x.restore();
    };
    ship(w * 0.14, h * 0.06, 0.62); ship(w * 0.92, h * 0.145, 0.42);
    const base = h * 0.79, tower = (px, wide, tall, fill, roof) => {
      x.fillStyle = slope(x, px, 0, px + wide * m, 0, [0, mix(fill, '#FFD890', 0.25)], [0.4, fill], [1, mix(fill, '#1A0A10', 0.4)]); x.fillRect(px, base - tall * m, wide * m, tall * m);
      if (roof === 1) poly(x, [[px - 4 * m, base - tall * m], [px + wide * m / 2, base - (tall + wide * 0.8) * m], [px + (wide + 4) * m, base - tall * m]], mix(fill, '#1F6A6A', 0.6)); else if (roof === 2) { x.beginPath(); x.arc(px + wide * m / 2, base - tall * m, wide * m / 2, Math.PI, 0); x.fillStyle = mix(fill, '#2A8C84', 0.7); x.fill(); }
      for (let r = 0; r < tall / 17 - 1; r++) for (let c = 0; c < wide / 11 - 1; c++) if (rand() < 0.62) { const a = px + (6 + c * 11) * m, b = base - (tall - 7 - r * 16) * m; box(x, a, b, 6 * m, 9 * m, 3 * m, rand() < 0.7 ? '#FFDC7A' : '#FF9E4A'); }
    };
    for (let i = 0; i < 11; i++) tower(w * (i / 10.5) - 12 * m, 24 + rand() * 18, 44 + rand() * 40, '#B8693E', i % 3);
    for (const [a, tall] of [[0.2, 92], [0.8, 96], [0.71, 78]]) { const px = w * a; x.fillStyle = slope(x, px - 7 * m, 0, px + 7 * m, 0, [0, '#C87A50'], [1, '#4A1E1C']); x.fillRect(px - 6 * m, base - tall * m, 12 * m, tall * m); box(x, px - 9 * m, base - tall * m, 18 * m, 6 * m, 2 * m, '#8E3F2C'); puff(px + 14 * m, base - (tall + 14) * m, 0.55, 0.6, '255 240 215'); puff(px + 34 * m, base - (tall + 32) * m, 0.8, 0.35, '255 240 215'); }
    for (const [a, wide, tall, roof] of [[-0.02, 46, 62, 2], [0.26, 40, 50, 1], [0.62, 44, 54, 2], [0.86, 60, 66, 1]]) tower(w * a, wide, tall, '#7A3A2C', roof);
    x.save(); x.translate(w * 0.485, base); x.scale(m, m); // clock tower
    x.fillStyle = slope(x, -22, 0, 22, 0, [0, '#D98A54'], [0.4, '#96492E'], [1, '#3E1A1C']); x.fillRect(-20, -86, 40, 86); poly(x, [[-26, -86], [0, -122], [26, -86]], '#1F6A66'); poly(x, [[0, -122], [26, -86], [6, -86]], '#134A4C'); x.fillStyle = '#FFC95A'; x.fillRect(-25, -88, 50, 4); x.fillRect(-22, -42, 44, 3);
    glow(x, 0, -64, 42, [0, 'rgb(255 240 170 / .8)'], [1, 'rgb(255 220 120 / 0)']); circle(x, 0, -64, 18, '#4A1E1C'); circle(x, 0, -64, 16, '#FFC95A'); circle(x, 0, -64, 13.5, '#FFF9E0'); for (let i = 0; i < 12; i++) circle(x, Math.sin(i * TAU / 12) * 11, -64 - Math.cos(i * TAU / 12) * 11, 1, '#4A1E1C'); x.lineCap = 'round'; line(x, [[0, -64], [0, -73]], '#4A1E1C', 2); line(x, [[0, -64], [6, -60]], '#4A1E1C', 2.4);
    for (const a of [-11, 0, 11]) box(x, a - 3, -34, 6, 14, 3, '#FFDC7A'); x.restore();
    x.fillStyle = vertical(x, h, [0.79, '#5E2C1E'], [1, '#24101A']); x.fillRect(0, base, w, h);
    const cog = (px, y, R, n, tone, turn) => { wheel(x, px, y + 4 * m, R * m, n, 'rgb(20 6 8 / .5)', turn); wheel(x, px, y, R * m, n, slope(x, px - R * m, y - R * m, px + R * m, y + R * m, [0, mix(tone, '#FFFFFF', 0.55)], [0.35, tone], [0.5, mix(tone, '#FFFFFF', 0.3)], [1, mix(tone, '#240A0A', 0.6)]), turn); for (let i = 0; i < 6; i++) { const a = turn + i * Math.PI / 3; circle(x, px + Math.cos(a) * R * 0.52 * m, y + Math.sin(a) * R * 0.52 * m, R * 0.17 * m, '#3A1818'); } circle(x, px, y, R * 0.22 * m, mix(tone, '#240A0A', 0.5)); circle(x, px, y - 1.5 * m, R * 0.16 * m, '#FFE6A6'); };
    cog(w * 0.335, h * 0.86, 34, 12, '#C9743A', 0.1); cog(w * 0.67, h * 0.84, 28, 10, '#E0A03C', 0.2); cog(w * 0.02, h * 0.965, 60, 16, '#D9983A', 0); cog(w * 0.27, h * 0.99, 40, 12, '#B4552E', 0.15); cog(w * 0.98, h * 0.955, 66, 18, '#C9743A', 0.1); cog(w * 0.7, h * 1.0, 46, 14, '#E0A03C', 0); cog(w * 0.49, h * 0.985, 30, 10, '#D9983A', 0.3);
    x.lineCap = 'butt'; for (const [color, wide] of [['#4A1E14', 13], ['#C9743A', 9], ['#FFC98A', 2.5]]) { x.strokeStyle = color; x.lineWidth = wide * m; x.beginPath(); const k = wide === 2.5 ? 2.5 * m : 0; x.moveTo(-5, base + 8 * m - k); x.lineTo(w + 5, base + 8 * m - k); x.stroke(); } for (let i = 0; i < 7; i++) box(x, w * (0.05 + i * 0.15), base + 0.5 * m, 8 * m, 15 * m, 2 * m, '#E0A03C');
  }
  WORLDS.push({ name: 'Bánh Răng Đồng', body: clockwork, paint: palette(['#E60A2C', '#FF6C08', '#FFE01E', '#14AC50', '#1486F8', '#8638F4', '#FF4CAC'], '#1A060C'), scene: steamCity, deep: '#4A1E1C',
    tray: ['#D99A3C', '#2C1218', '#1C0A10', '#421E22'], drop: 'cube', mote: 'ember', tone: ['square', 220, MINOR] });

  // ---------- 11. Circuit boards: lacquered board, bright tracks, one glowing chip per cell ----------

  function circuit(x, cells, paint, s) {
    const [light, face, edge, kind] = paint, track = mix(light, '#FFFFFF', 0.35), tin = kind === GREY ? '#D5DCE2' : '#FFD98A';
    solid(x, cells, [light, face, mix(edge, '#04101E', 0.3)], s, { inset: 0.03, R: 0.13, thick: 0.1, shine: 0.6 }, () => {
      for (const [r, c] of cells) {
        x.save(); x.translate((c + 0.5) * s, (r + 0.5) * s); x.scale(s, s);
        x.fillStyle = slope(x, -0.5, -0.5, 0.5, 0.5, [0, mix(face, light, 0.45)], [0.45, face], [1, mix(face, edge, 0.4)]); x.fillRect(-0.5, -0.5, 1, 1);
        x.lineCap = x.lineJoin = 'round';
        for (const [i, [dr, dc]] of [[-1, 0], [0, 1], [1, 0], [0, -1]].entries()) { // tracks run on into the next cell
          x.save(); x.rotate(i * Math.PI / 2); const on = neighbour(cells, r + dr, c + dc);
          for (const a of [-0.13, 0, 0.13]) { line(x, on ? [[a, -0.2], [a, -0.5]] : [[a, -0.2], [a, -0.31], [a * 2.1, -0.4]], `${edge}A0`, 0.062); line(x, on ? [[a, -0.2], [a, -0.5]] : [[a, -0.2], [a, -0.31], [a * 2.1, -0.4]], track, 0.034); if (!on) { circle(x, a * 2.1, -0.4, 0.042, tin); circle(x, a * 2.1, -0.4, 0.018, edge); } }
          x.restore();
        }
        for (const [a, b] of [[-0.39, -0.39], [0.39, 0.39]]) { circle(x, a, b, 0.045, tin); circle(x, a, b, 0.02, edge); }
        for (let i = 0; i < 4; i++) { x.save(); x.rotate(i * Math.PI / 2); for (const a of [-0.13, 0, 0.13]) box(x, a - 0.026, -0.275, 0.052, 0.08, 0.012, '#F2F6FA'); x.restore(); }
        box(x, -0.215, -0.19, 0.43, 0.43, 0.05, `${edge}C0`); box(x, -0.215, -0.215, 0.43, 0.43, 0.05, slope(x, -0.2, -0.2, 0.2, 0.2, [0, '#46506E'], [0.35, '#1C2238'], [1, '#0A0D1A']));
        glow(x, 0, 0, 0.21, [0, face], [1, `${face}00`]); x.shadowColor = face; x.shadowBlur = s * 0.12; box(x, -0.105, -0.105, 0.21, 0.21, 0.045, slope(x, -0.1, -0.1, 0.1, 0.1, [0, '#FFFFFF'], [0.5, mix(light, '#FFFFFF', 0.4)], [1, light])); x.shadowBlur = 0;
        circle(x, -0.165, -0.165, 0.018, 'rgb(255 255 255 / .8)');
        x.restore();
      }
      seams(x, cells, s, `${edge}88`, 0.03);
      for (const [r, c] of cells) poly(x, [[c * s, (r + 0.34) * s], [c * s, r * s], [(c + 0.34) * s, r * s]], 'rgb(255 255 255 / .16)');
    });
  }

  function chipCity(x, w, h, m) {
    sky(x, w, h, [0, '#030B24'], [0.35, '#062A5C'], [0.68, '#0C7FB0'], [0.78, '#5CF0E0'], [1, '#021A34']);
    const base = h * 0.785, rand = seeded(89), hue = ['#4DF5FF', '#B8FF5C', '#FFD84B', '#FF6BC8'];
    glow(x, w * 0.5, base, w * 0.75, [0, 'rgb(170 255 245 / .8)'], [1, 'rgb(60 220 255 / 0)']);
    x.lineCap = x.lineJoin = 'round';
    const wire = (pts, color, node = true) => { x.save(); x.shadowColor = color; x.shadowBlur = 7 * m; line(x, pts, color, 2.2 * m); if (node) { circle(x, ...pts[pts.length - 1], 5 * m, color); x.shadowBlur = 0; circle(x, ...pts[pts.length - 1], 2.2 * m, '#04102C'); } x.restore(); };
    for (const k of [0, 1]) for (let i = 0; i < 7; i++) { const f = a => k ? w - a * m : a * m, a = 8 + i * 13, y = (44 + (6 - i) * 21) * m; wire([[f(a), -5], [f(a), y], [f(a - 9), y + 10 * m], [f(a - 9), y + 26 * m]], mix(hue[(i + k) % 4], '#062A5C', 0.35)); }
    box(x, w * 0.31, -30 * m, w * 0.38, 62 * m, 9 * m, '#0A1A40'); for (let i = 0; i < 9; i++) box(x, w * (0.335 + i * 0.0385), 32 * m, 6 * m, 11 * m, 2 * m, '#7F9CC8'); // big processor on the ceiling
    for (const [low, tallest, fill, lit] of [[0, 62, '#0B5C8C', 0.35], [1, 80, '#083A68', 0.8]]) for (let px = -8 * m, i = 0; px < w; i++) { // skyline of chips
      const wide = (low ? 38 + rand() * 24 : 26 + rand() * 18) * m, tall = (tallest * (0.45 + rand() * 0.55)) * m, y = base - tall, color = hue[Math.floor(rand() * 4)];
      x.fillStyle = '#9FC4E0'; for (let k = 5 * m; k < tall - 4 * m; k += 9 * m) { x.globalAlpha = lit; x.fillRect(px - 3 * m, y + k, wide + 5 * m, 3.5 * m); x.globalAlpha = 1; }
      box(x, px, y, wide - m, tall + 10 * m, 4 * m, slope(x, px, 0, px + wide, 0, [0, mix(fill, '#FFFFFF', 0.22)], [0.25, fill], [1, mix(fill, '#020818', 0.5)])); x.fillStyle = `${color}CC`; x.fillRect(px + 4 * m, y + 4 * m, wide - 9 * m, 2.5 * m);
      if (low && i % 2) { glow(x, px + wide / 2, y + 21 * m, 24 * m, [0, `${color}90`], [1, `${color}00`]); box(x, px + wide / 2 - 9 * m, y + 12 * m, 18 * m, 18 * m, 4 * m, color); box(x, px + wide / 2 - 5.5 * m, y + 15 * m, 11 * m, 11 * m, 2 * m, '#FFFFFF'); }
      else for (let r = 0; r < (tall / m - 18) / 9; r++) for (let c = 0; c < wide / m / 9 - 1; c++) if (rand() < 0.5) { x.fillStyle = rand() < 0.75 ? '#C8FFF6' : color; x.globalAlpha = lit; x.fillRect(px + (5 + c * 8.5) * m, y + (13 + r * 9) * m, 4 * m, 4 * m); x.globalAlpha = 1; }
      px += wide + (low ? 5 * m : 2 * m);
    }
    x.fillStyle = vertical(x, h, [0.785, '#0A6E78'], [0.86, '#064858'], [1, '#02182C']); x.fillRect(0, base, w, h);
    for (let i = -7; i <= 7; i++) { const a = w * 0.5 + i * 21 * m, b = w * 0.5 + i * 44 * m, c = w * 0.5 + (i + (i < 0 ? -1 : 1) * 0.8) * 62 * m, y1 = base + (18 + Math.abs(i) * 5) * m; wire([[a, base], [a + (b - a) * 0.25, y1], [b, y1 + 28 * m], [b + (c - b) * 0.4, h * 0.94], [c, h * 1.01]], hue[(i + 8) % 4], false); circle(x, b, y1 + 28 * m, 4 * m, '#FFFFFF'); }
    for (let i = 0; i < 20; i++) sparkle(x, rand() * w, h * rand() * 0.24, (1.5 + rand() * 3) * m, 'rgb(170 240 255 / .55)');
  }
  WORLDS.push({ name: 'Siêu Máy Tính', body: circuit, paint: palette(['#EE1C38', '#FF780C', '#FFCE12', '#14B45A', '#1A84FA', '#8C40F5', '#FA4CB2'], '#040A24'), scene: chipCity, deep: '#04204A',
    tray: ['#4DE0E8', '#04183A', '#020E26', '#082650'], drop: 'cube', mote: 'pixel', moteColor: '#8CFFF0', tone: ['sawtooth', 196, MAJOR] });

  // ---------- 12. Dragon eggs: scaled shells in a nest, cracked by the light inside ----------

  function scales(x, x0, y0, x1, y1, u, light, face, edge, tip) { // rows of scales, one is u wide
    const cols = Math.ceil((x1 - x0) / u) + 1, rows = Math.ceil((y1 - y0) / u);
    for (let r = rows; r >= -1; r--) for (let c = -1; c <= cols; c++) {
      x.save(); x.translate(x0 + (c + (r & 1 ? 0.5 : 0)) * u, y0 + r * u); x.scale(u, u);
      const plate = () => { x.beginPath(); x.moveTo(-0.52, -0.3); x.lineTo(-0.52, 0.42); x.quadraticCurveTo(-0.5, 0.96, 0, 1.3); x.quadraticCurveTo(0.5, 0.96, 0.52, 0.42); x.lineTo(0.52, -0.3); x.closePath(); };
      x.translate(0, 0.11); plate(); x.fillStyle = `${edge}A0`; x.fill(); x.translate(0, -0.11); // shadow on the scale below
      plate(); x.fillStyle = slope(x, -0.3, 0.1, 0.3, 1.3, [0, mix(face, edge, 0.55)], [0.4, face], [0.75, mix(face, light, 0.55)], [1, light]); x.fill();
      x.beginPath(); x.moveTo(-0.47, 0.45); x.quadraticCurveTo(-0.45, 0.92, 0, 1.23); x.quadraticCurveTo(0.45, 0.92, 0.47, 0.45); x.strokeStyle = tip; x.lineWidth = 0.075; x.stroke();
      poly(x, [[0, 0.4], [0.05, 0.8], [0, 1.1], [-0.05, 0.8]], 'rgb(255 255 255 / .55)');
      x.restore();
    }
  }
  function dragonEgg(x, cells, paint, s) {
    const [light, face, edge, kind] = paint, dark = mix(edge, '#0A0618', 0.35), pale = mix(light, '#FFFFFF', 0.4), fire = kind === GREY ? ['#C9D2D8', '#FFFFFF'] : ['#FFC21A', '#FFFBD8'];
    solid(x, cells, [light, mix(face, edge, 0.72), dark], s, { inset: 0.03, R: 0.3, thick: 0.1, shine: 0.55 }, () => { // nest woven in the colour of the piece
      const rand = seeded(kind * 17 + 3); x.lineCap = 'round';
      for (const [r, c] of cells) {
        for (let i = 0; i < 18; i++) { const t = i / 18 * TAU, d = 0.45 + (i % 3) * 0.045, px = (c + 0.5 + Math.cos(t) * d) * s, py = (r + 0.5 + Math.sin(t) * d) * s, turn = t + Math.PI / 2 + (rand() - 0.5) * 0.7, long = 0.13 * s; line(x, [[px - Math.cos(turn) * long, py - Math.sin(turn) * long], [px + Math.cos(turn) * long, py + Math.sin(turn) * long]], [mix(face, edge, 0.15), dark, mix(face, light, 0.4)][i % 3], s * 0.05); }
        glow(x, (c + 0.5) * s, (r + 0.5) * s, s * 0.52, [0.55, dark], [0.8, `${dark}A0`], [1, `${dark}00`]);
      }
    });
    for (const [r, c] of cells) {
      x.save(); x.translate((c + 0.5) * s, (r + 0.47) * s); x.scale(s, s);
      x.beginPath(); x.moveTo(0, -0.47); x.bezierCurveTo(0.17, -0.47, 0.37, -0.14, 0.37, 0.1); x.bezierCurveTo(0.37, 0.56, -0.37, 0.56, -0.37, 0.1); x.bezierCurveTo(-0.37, -0.14, -0.17, -0.47, 0, -0.47); x.closePath();
      x.fillStyle = face; x.fill(); x.save(); x.clip();
      for (let row = 4; row >= -1; row--) for (let k = -2; k <= 2; k++) { // big soft scales pressed into the shell
        const px = (k + (row & 1 ? 0.5 : 0)) * 0.25, py = -0.42 + row * 0.19;
        x.beginPath(); x.moveTo(px - 0.13, py - 0.1); x.lineTo(px - 0.13, py + 0.06); x.quadraticCurveTo(px - 0.11, py + 0.19, px, py + 0.25); x.quadraticCurveTo(px + 0.11, py + 0.19, px + 0.13, py + 0.06); x.lineTo(px + 0.13, py - 0.1); x.closePath();
        x.fillStyle = slope(x, 0, py - 0.02, 0, py + 0.25, [0, mix(face, edge, 0.3)], [0.5, face], [1, mix(face, light, 0.75)]); x.fill(); x.strokeStyle = `${edge}70`; x.lineWidth = 0.014; x.stroke();
      }
      x.fillStyle = orb(x, 0, 0.02, 0.5, [0, 'rgb(255 255 255 / .85)'], [0.22, 'rgb(255 255 255 / .3)'], [0.5, 'rgb(255 255 255 / 0)'], [0.75, `${edge}38`], [1, `${edge}E8`]); x.fillRect(-0.5, -0.5, 1, 1);
      const crack = [[-0.4, 0.1], [-0.24, 0.04], [-0.15, 0.15], [-0.03, 0.01], [0.07, 0.13], [0.19, 0.0], [0.4, 0.07]];
      glow(x, 0, 0.08, 0.36, [0, `${fire[0]}E0`], [0.45, `${fire[0]}50`], [1, `${fire[0]}00`]); // something inside is awake
      x.lineCap = 'butt'; x.lineJoin = 'miter'; line(x, crack, mix(edge, '#0A0618', 0.2), 0.1); line(x, crack, fire[0], 0.065); line(x, crack, fire[1], 0.032);
      x.restore();
      x.beginPath(); x.ellipse(0, 0.07, 0.315, 0.335, 0, 0.25, 1.35); x.strokeStyle = `${pale}C0`; x.lineWidth = 0.03; x.lineCap = 'round'; x.stroke();
      oval(x, -0.13, -0.24, 0.085, 0.04, -0.9, 'rgb(255 255 255 / .95)');
      x.restore();
    }
  }

  function dragonNest(x, w, h, m) {
    sky(x, w, h, [0, '#12587A'], [0.25, '#2A8F92'], [0.5, '#7CC7A0'], [0.7, '#FFE6A0'], [1, '#FFC27A']);
    glow(x, w * 0.72, h * 0.66, w * 0.8, [0, 'rgb(255 250 210 / .95)'], [0.3, 'rgb(255 235 160 / .4)'], [1, 'rgb(255 235 160 / 0)']); circle(x, w * 0.72, h * 0.695, 30 * m, '#FFFCE6');
    const rand = seeded(101), pillar = (px, wide, top, fill, moss, foot = 0.86) => { // stone towers standing in mist
      const pts = foot < 0.8 ? [[px - wide * 0.1, h * foot], [px - wide * 0.3, h * (top + 0.16)], [px - wide * 0.5, h * (top + 0.04)], [px - wide * 0.16, h * top], [px + wide * 0.14, h * (top + 0.008)], [px + wide * 0.5, h * (top + 0.035)], [px + wide * 0.32, h * (top + 0.15)], [px + wide * 0.1, h * foot]] : [[px - wide * 0.62, h * 0.86], [px - wide * 0.5, h * (top + 0.12)], [px - wide * 0.42, h * (top + 0.03)], [px - wide * 0.16, h * top], [px + wide * 0.14, h * (top + 0.008)], [px + wide * 0.4, h * (top + 0.035)], [px + wide * 0.48, h * (top + 0.14)], [px + wide * 0.64, h * 0.86]];
      poly(x, pts, fill); poly(x, [pts[4], pts[5], pts[6], pts[7], [px + wide * (foot < 0.8 ? 0 : 0.2), h * foot], [px + wide * 0.06, h * (top + 0.1)]], mix(fill, '#062E3E', 0.28));
      for (let i = 0; i < 7; i++) circle(x, px + (i / 6 - 0.5) * wide * 0.86, h * (top + 0.012 + Math.abs(i - 3) * 0.007), wide * 0.13, moss);
    };
    pillar(w * 0.3, 60 * m, 0.655, '#7DB9A6', '#6CB58E'); pillar(w * 0.55, 46 * m, 0.7, '#7DB9A6', '#6CB58E');
    pillar(w * 0.05, 104 * m, 0.095, '#3A8F90', '#3DB27E', 0.4); pillar(w * 0.97, 92 * m, 0.125, '#3A8F90', '#3DB27E', 0.42); pillar(w * 0.14, 64 * m, 0.69, '#3E9088', '#43A878'); pillar(w * 0.9, 74 * m, 0.7, '#3E9088', '#43A878');
    for (const [a, b, k, o] of [[0.1, 0.2, 1.8, 0.2], [0.93, 0.215, 1.7, 0.2], [0.35, 0.745, 2, 0.55], [0.75, 0.755, 2.2, 0.6], [0.05, 0.76, 2, 0.55]]) for (const [i, j, r] of [[-34, 4, 13], [-12, -2, 18], [12, -4, 20], [34, 3, 14]]) oval(x, a * w + i * k * m, b * h + j * k * m, r * 1.7 * k * m, r * 0.6 * k * m, 0, `rgb(255 250 230 / ${o})`);
    const flier = (px, y, k, flip) => { // dragon gliding past
      x.save(); x.translate(px, y); x.scale(k * m * flip, k * m); x.fillStyle = '#062A3E';
      x.beginPath(); x.moveTo(-70, 22); x.quadraticCurveTo(-34, 20, -14, 4); x.quadraticCurveTo(4, -8, 24, -4); x.quadraticCurveTo(34, -18, 44, -16); x.lineTo(40, -23); x.lineTo(51, -17); x.lineTo(66, -8); x.lineTo(50, -7); x.quadraticCurveTo(42, 4, 26, 7); x.quadraticCurveTo(4, 14, -14, 12); x.quadraticCurveTo(-40, 26, -70, 22); x.closePath(); x.fill(); poly(x, [[-66, 22], [-84, 12], [-78, 24], [-84, 32]], '#062A3E');
      x.beginPath(); x.moveTo(18, -4); x.quadraticCurveTo(12, -34, -14, -56); x.quadraticCurveTo(-18, -44, -32, -42); x.quadraticCurveTo(-28, -32, -42, -26); x.quadraticCurveTo(-28, -20, -30, -8); x.quadraticCurveTo(-14, -8, -8, 6); x.closePath(); x.fillStyle = '#0E4256'; x.fill(); x.strokeStyle = '#062A3E'; x.lineWidth = 2; for (const [a, b] of [[-32, -42], [-42, -26], [-30, -8]]) { x.beginPath(); x.moveTo(-14, -56); x.moveTo(12, -8); x.lineTo(a, b); x.stroke(); }
      x.beginPath(); x.moveTo(22, -4); x.quadraticCurveTo(30, -34, 16, -60); x.quadraticCurveTo(40, -44, 40, -28); x.quadraticCurveTo(38, -14, 30, -4); x.closePath(); x.fillStyle = '#062A3E'; x.fill(); x.restore();
    };
    flier(w * 0.2, h * 0.062, 0.78, 1); flier(w * 0.85, h * 0.06, 0.5, -1);
    const base = h * 0.79; hills(x, w, h, base + 4 * m, 2, '#1E6E66', 2);
    const egg = (px, y, R, i, turn, crack) => { // y = foot of the egg
      const [light, face, edge] = palette(['#F0283C', '#FF8A1C', '#FFC61E', '#22B65C', '#2090F5', '#9048F2', '#FA50A8'], '#0A1030')[i], u = R * m;
      x.save(); x.translate(px, y - u * 1.2); x.rotate(turn); glow(x, 0, 0, u * 1.9, [0.3, `${light}80`], [1, `${light}00`]); x.beginPath(); x.moveTo(0, -u * 1.35); x.bezierCurveTo(u * 0.75, -u * 1.35, u * 1.02, -u * 0.1, u, u * 0.3); x.bezierCurveTo(u * 0.95, u * 1.5, -u * 0.95, u * 1.5, -u, u * 0.3); x.bezierCurveTo(-u * 1.02, -u * 0.1, -u * 0.75, -u * 1.35, 0, -u * 1.35); x.closePath(); x.save(); x.clip();
      x.fillStyle = face; x.fillRect(-u * 1.1, -u * 1.5, u * 2.2, u * 3); scales(x, -u, -u * 1.4, u, u * 1.4, u * 0.5, light, face, edge, mix(light, '#FFF3B0', 0.6));
      if (crack) { x.save(); x.shadowColor = '#FFF3A0'; x.shadowBlur = 14 * m; x.lineJoin = 'round'; for (const [color, wide] of [['#FFC83B', 0.13], ['#FFFFFF', 0.055]]) line(x, [[-u * 0.95, -u * 0.25], [-u * 0.55, -u * 0.5], [-u * 0.3, -u * 0.15], [u * 0.05, -u * 0.5], [u * 0.3, -u * 0.2], [u * 0.62, -u * 0.55], [u, -u * 0.3]], color, u * wide); x.restore(); }
      x.fillStyle = orb(x, 0, 0, u * 1.35, [0, 'rgb(255 255 255 / .7)'], [0.3, 'rgb(255 255 255 / .08)'], [0.6, `${edge}00`], [1, `${edge}F0`]); x.fillRect(-u * 1.1, -u * 1.5, u * 2.2, u * 3); x.restore(); oval(x, -u * 0.38, -u * 0.72, u * 0.2, u * 0.1, -0.8, 'rgb(255 255 255 / .9)'); x.restore();
    };
    const twigs = (cx, y, half, n, seed) => { const q = seeded(seed); x.lineCap = 'round'; for (let i = 0; i < n; i++) { const px = cx + (q() - 0.5) * half * 1.9, py = y + (q() - 0.35) * 22 * m, a = (q() - 0.5) * 0.9, long = (20 + q() * 32) * m; line(x, [[px - Math.cos(a) * long, py - Math.sin(a) * long], [px + Math.cos(a) * long, py + Math.sin(a) * long]], ['#5E3018', '#8E5226', '#C98A46', '#3E1E14'][i % 4], (3 + q() * 3) * m); } };
    egg(w * 0.09, base - 2 * m, 22, 4, -0.12); egg(w * 0.34, base - 4 * m, 24, 5, 0.1); egg(w * 0.21, base + 2 * m, 28, 0, 0.03, true); egg(w * 0.62, base - 4 * m, 21, 6, -0.1); egg(w * 0.88, base - 3 * m, 24, 2, 0.1); egg(w * 0.75, base + 2 * m, 27, 3, -0.04);
    twigs(w * 0.5, base + 6 * m, w * 0.56, 80, 5); x.fillStyle = vertical(x, h, [0.8, '#4A2618'], [0.86, '#1E4A48'], [1, '#062A34']); x.fillRect(0, base + 22 * m, w, h); twigs(w * 0.5, base + 18 * m, w * 0.56, 50, 8);
    egg(w * 0.345, h * 1.005, 15, 1, 0); egg(w * 0.655, h * 1.005, 15, 4, 0); twigs(w * 0.5, h * 0.995, w * 0.56, 40, 12);
  }
  WORLDS.push({ name: 'Ổ Trứng Rồng', body: dragonEgg, paint: palette(['#EE2238', '#FF7C14', '#FFC614', '#16B054', '#1C86F5', '#8A3CF0', '#FA48A8'], '#0A0A30'), scene: dragonNest, deep: '#073848',
    tray: ['#E0B25A', '#07303E', '#04202C', '#0D4454'], drop: 'shard', mote: 'petal', tone: ['triangle', 196, SAKURA] });
}
