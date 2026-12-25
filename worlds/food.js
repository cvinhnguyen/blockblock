// Food and drink. Every block is something you could bite, sip or lick.
'use strict';
{
  const TAU = Math.PI * 2;
  const W = a => `rgb(255 255 255 / ${a})`;
  // The food brings its own colours (dough, wax, chocolate). In a finished game those turn grey too.
  const own = paint => (paint[3] !== GREY ? hex => hex : hex => {
    const [a, b, c] = rgb(hex), v = Math.round(a * 0.3 + b * 0.55 + c * 0.15).toString(16).padStart(2, '0');
    return mix(`#${v}${v}${v}`, '#7C8794', 0.35);
  });
  const box = (x, a, b, w, h, r, fill) => { x.beginPath(); x.roundRect(a, b, w, h, r); x.fillStyle = fill; x.fill(); };
  const oval = (x, cx, cy, rx, ry, turn, fill) => { x.beginPath(); x.ellipse(cx, cy, rx, ry, turn, 0, 7); x.fillStyle = fill; x.fill(); };
  const ramp = (x, a, b, c, d, ...stops) => { const g = x.createLinearGradient(a, b, c, d); stops.forEach(([at, color]) => g.addColorStop(at, color)); return g; };
  const ball = (x, cx, cy, r, ...stops) => { // a round thing lit from the upper left
    const g = x.createRadialGradient(cx - r * 0.35, cy - r * 0.42, r * 0.04, cx, cy, r * 1.02);
    stops.forEach(([at, color]) => g.addColorStop(at, color));
    circle(x, cx, cy, r, g);
  };
  const line = (x, color, width, draw) => { x.strokeStyle = color; x.lineWidth = width; x.lineCap = x.lineJoin = 'round'; x.beginPath(); draw(x); x.stroke(); };
  const puffs = (x, cx, cy, q, fill) => { // one cloud
    x.beginPath(); for (const [a, b, r] of [[-1.25, 0.22, 0.5], [-0.5, -0.2, 0.78], [0.4, -0.32, 0.88], [1.2, 0.16, 0.56]]) { x.moveTo(cx + (a + r) * q, cy + b * q); x.arc(cx + a * q, cy + b * q, r * q, 0, 7); }
    x.roundRect(cx - q * 1.72, cy + q * 0.1, q * 3.45, q * 0.62, q * 0.3); x.fillStyle = fill; x.fill();
  };
  const swatch = (hex, dark = '#2A0A10') => [mix(hex, '#FFFFFF', 0.45), hex, mix(hex, dark, 0.5), 0];

  // ---------- Bodies ----------

  // A moulded chocolate bar, broken open: glossy filling in every square, chocolate threads on top
  function choco(x, cells, paint, s) {
    const [light, face, edge] = paint, k = own(paint), hi = k('#CB8450'), mid = k('#7E4220'), low = k('#2E1208');
    solid(x, cells, [hi, mid, low], s, { inset: 0.025, R: 0.15, thick: 0.13, shine: 0.35 }, () => {
      for (const [r, c] of cells) {
        const p = (a, b) => [(c + a) * s, (r + b) * s], e = 0.028, b = 0.112, f = 1 - e, d = 1 - b;
        x.fillStyle = low; x.fillRect(c * s, r * s, s, s);
        poly(x, [p(e, e), p(f, e), p(d, b), p(b, b)], mix(mid, hi, 0.95));
        poly(x, [p(e, e), p(b, b), p(b, d), p(e, f)], mix(mid, hi, 0.45));
        poly(x, [p(f, e), p(f, f), p(d, d), p(d, b)], mix(mid, low, 0.25));
        poly(x, [p(e, f), p(b, d), p(d, d), p(f, f)], mix(mid, low, 0.55));
        const q = 1 - 2 * b;
        box(x, ...p(b, b), q * s, q * s, s * 0.1, mix(edge, low, 0.45));
        x.save();
        x.beginPath(); x.roundRect(...p(b + 0.02, b + 0.045), (q - 0.04) * s, (q - 0.055) * s, s * 0.1); x.clip();
        x.fillStyle = ramp(x, 0, (r + b) * s, 0, (r + d) * s, [0, mix(face, edge, 0.2)], [0.35, face], [1, mix(face, light, 0.75)]);
        x.fillRect(c * s, r * s, s, s);
        const zig = dy => line(x, dy ? hi : mid, s * (dy ? 0.02 : 0.062), y => [[0.06, 0.7], [0.5, 0.18], [0.36, 0.76], [0.8, 0.24], [0.64, 0.88], [0.98, 0.5]].forEach(([a, q2]) => y.lineTo((c + a) * s, (r + q2) * s - dy)));
        zig(0); zig(s * 0.012);
        x.restore();
        oval(x, (c + 0.3) * s, (r + 0.285) * s, s * 0.1, s * 0.045, -0.5, W(0.92));
        oval(x, (c + 0.735) * s, (r + 0.74) * s, s * 0.05, s * 0.022, -0.6, W(0.55));
      }
    });
  }

  // Frozen fruit juice on a stick: two pressed grooves, rime on the rim, and one bite already taken
  function lolly(x, cells, paint, s) {
    const [light, face, edge] = paint, k = own(paint), rand = seeded(cells.length * 61 + 19), wood = k('#F0C583'), woodDark = k('#9A6128');
    solid(x, cells, [light, face, edge], s, { inset: 0.045, R: 0.36, thick: 0.1, shine: 0.8 }, () => {
      for (const [r, c] of cells) {
        x.fillStyle = ramp(x, 0, r * s, 0, (r + 1) * s, [0, mix(light, '#FFFFFF', 0.45)], [0.3, mix(light, face, 0.45)], [0.62, face], [1, mix(face, edge, 0.4)]);
        x.fillRect(c * s, r * s, s, s + 1);
        if (!neighbour(cells, r + 1, c)) box(x, (c + 0.41) * s, (r + 0.42) * s, s * 0.18, s * 0.7, s * 0.08, ramp(x, 0, (r + 0.42) * s, 0, (r + 1) * s, [0, `${wood}30`], [1, `${wood}D0`]));
        for (const g of [0.3, 0.7]) { // pressed grooves
          box(x, (c + g - 0.075) * s, (r + 0.2) * s, s * 0.15, s * 0.6, s * 0.075, `${edge}66`);
          box(x, (c + g - 0.045) * s, (r + 0.235) * s, s * 0.12, s * 0.565, s * 0.06, mix(face, light, 0.35));
          line(x, W(0.6), s * 0.03, y => { y.moveTo((c + g + 0.045) * s, (r + 0.3) * s); y.lineTo((c + g + 0.045) * s, (r + 0.7) * s); });
        }
        x.fillStyle = ramp(x, c * s, 0, (c + 1) * s, 0, [0, `${edge}90`], [0.13, `${edge}00`], [0.84, `${edge}00`], [1, `${edge}A0`]); x.fillRect(c * s, r * s, s, s + 1);
        if (neighbour(cells, r, c - 1)) line(x, W(0.65), s * 0.03, y => { y.moveTo((c + 0.045) * s, (r + 0.14) * s); y.lineTo((c + 0.045) * s, (r + 0.84) * s); });
        oval(x, (c + 0.5) * s, (r + 0.13) * s, s * 0.17, s * 0.045, 0, W(0.8));
        for (let i = 0; i < 16; i++) circle(x, (c + rand()) * s, (r + rand()) * s, s * (0.008 + rand() * 0.014), W(0.3 + rand() * 0.5));
      }
    });
    for (const [r, c] of cells) { // rime on every open edge
      for (const [on, a, b, dx, dy] of [[!neighbour(cells, r - 1, c), 0.2, 0.06, 1, 0], [!neighbour(cells, r, c - 1), 0.07, 0.22, 0, 1], [!neighbour(cells, r, c + 1), 0.93, 0.22, 0, 1]]) {
        if (!on) continue;
        for (let i = 0; i < 9; i++) circle(x, (c + a + dx * i * 0.075 + (rand() - 0.5) * 0.03) * s, (r + b + dy * i * 0.075 + (rand() - 0.5) * 0.03) * s, s * (0.016 + rand() * 0.024), W(0.55 + rand() * 0.4));
      }
      if (!neighbour(cells, r + 1, c)) { // the stick comes out below
        box(x, (c + 0.41) * s, (r + 0.89) * s, s * 0.18, s * 0.17, [0, 0, s * 0.07, s * 0.07], woodDark);
        box(x, (c + 0.41) * s, (r + 0.89) * s, s * 0.18, s * 0.135, [0, 0, s * 0.07, s * 0.07], wood);
        x.fillStyle = W(0.6); x.fillRect((c + 0.435) * s, (r + 0.9) * s, s * 0.035, s * 0.1);
      }
    }
    const bitten = [...cells].reverse().find(([r, c]) => !neighbour(cells, r - 1, c) && !neighbour(cells, r, c + 1));
    if (bitten) {
      const bite = grow => { x.beginPath(); for (const [a, b, q] of [[1.02, -0.02, 0.2], [0.79, 0.0, 0.115], [0.87, 0.16, 0.12], [1.0, 0.23, 0.115]]) { x.moveTo((bitten[1] + a) * s, (bitten[0] + b) * s); x.arc((bitten[1] + a) * s, (bitten[0] + b) * s, (q + grow) * s, 0, 7); } };
      x.save();
      x.globalCompositeOperation = 'source-atop'; bite(0.05); x.fillStyle = mix(light, '#FFFFFF', 0.72); x.fill(); bite(0.022); x.fillStyle = mix(light, face, 0.35); x.fill();
      x.globalCompositeOperation = 'destination-out'; bite(0); x.fillStyle = '#000'; x.fill();
      x.restore();
    }
  }

  // Gunkan sushi: a dark seaweed wall, a ring of rice, a glistening heap of roe
  function roe(x, cells, paint, s) {
    const [light, face, edge] = paint, k = own(paint), rand = seeded(cells.length * 53 + 3);
    solid(x, cells, [k('#6E9A78'), k('#1D3A2B'), k('#040D09')], s, { inset: 0.025, R: 0.24, thick: 0.16, shine: 0.3 }, () => {
      for (const [r, c] of cells) {
        const cx = (c + 0.5) * s, cy = (r + 0.5) * s;
        box(x, (c + 0.075) * s, (r + 0.075) * s, s * 0.85, s * 0.85, s * 0.27, k('#CFC6AE'));
        for (let i = 0; i < 20; i++) { // grains
          const a = (i / 20) * TAU, q = 0.405 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))) ** 0.55;
          oval(x, cx + Math.cos(a) * q * s, cy + Math.sin(a) * q * s, s * 0.075, s * 0.046, a + 1.2 + rand() * 0.9, k(i % 3 ? '#FFFFFF' : '#F4EEDD'));
        }
        circle(x, cx, cy + s * 0.02, s * 0.385, mix(edge, '#000000', 0.25));
        const egg = (px, py) => {
          const q = s * 0.115;
          ball(x, px, py, q, [0, mix(light, '#FFFFFF', 0.35)], [0.4, mix(face, light, 0.35)], [0.78, face], [1, mix(face, edge, 0.75)]);
          x.beginPath(); x.arc(px, py, q * 0.66, 0.5, 2.1); x.strokeStyle = mix(light, '#FFFFFF', 0.25); x.lineWidth = q * 0.3; x.lineCap = 'round'; x.stroke();
          circle(x, px - q * 0.34, py - q * 0.4, q * 0.27, '#FFFFFF');
        };
        for (let i = 0; i < 10; i++) egg(cx + Math.cos(i * TAU / 10) * s * 0.29, cy + Math.sin(i * TAU / 10) * s * 0.29);
        for (let i = 0; i < 6; i++) egg(cx + Math.cos(i * TAU / 6 + 0.3) * s * 0.15, cy - s * 0.01 + Math.sin(i * TAU / 6 + 0.3) * s * 0.15);
        egg(cx, cy - s * 0.02);
      }
    });
  }

  // Gummy bears: clear inside, a crust of sour sugar outside
  function gummy(x, cells, paint, s) {
    const [light, face, edge] = paint, rand = seeded(cells.length * 89 + 29);
    solid(x, cells, [light, face, edge], s, { inset: 0.05, R: 0.34, thick: 0.1, shine: 0.25 }, () => {
      for (const [r, c] of cells) {
        const cx = (c + 0.5) * s, cy = (r + 0.52) * s;
        x.fillStyle = mix(face, edge, 0.18); x.fillRect(c * s, r * s, s, s);
        glow(x, cx, cy, s * 0.5, [0, light], [1, `${face}00`]);
        for (let i = 0; i < 60; i++) { // crystals, thick at the rim of each cell
          const a = rand() * TAU, q = 0.6 - rand() ** 1.7 * 0.3, z = s * (0.014 + rand() * 0.022);
          x.save(); x.translate(cx + Math.cos(a) * q * s, cy + Math.sin(a) * q * s); x.rotate(rand() * 3); x.fillStyle = W(0.35 + rand() * 0.6); x.fillRect(-z, -z, z * 2, z * 1.7); x.restore();
        }
        const bear = (dx, dy, grow, fill) => { for (const [a, b, q] of [[-0.2, -0.2, 0.105], [0.2, -0.2, 0.105], [0, 0.03, 0.285]]) circle(x, cx + (a + dx) * s, cy + (b + dy) * s, (q + grow) * s, fill); };
        bear(0.015, 0.045, 0.02, `${edge}C0`); bear(-0.012, -0.018, 0.012, mix(light, '#FFFFFF', 0.6));
        bear(0, 0, 0, ramp(x, 0, cy - s * 0.3, 0, cy + s * 0.32, [0, mix(face, light, 0.55)], [0.55, face], [1, mix(face, light, 0.65)]));
        for (const d of [-0.2, 0.2]) circle(x, cx + d * s, cy - s * 0.2, s * 0.05, `${edge}70`);
        oval(x, cx, cy + s * 0.12, s * 0.125, s * 0.095, 0, mix(light, '#FFFFFF', 0.35)); oval(x, cx, cy + s * 0.075, s * 0.048, s * 0.034, 0, edge);
        for (const d of [-0.115, 0.115]) circle(x, cx + d * s, cy - s * 0.025, s * 0.036, edge);
        oval(x, cx - s * 0.1, cy - s * 0.155, s * 0.075, s * 0.034, -0.4, W(0.95));
      }
    });
    for (const [r, c] of cells) for (const [on, a, b, dx, dy] of [[!neighbour(cells, r - 1, c), 0.26, 0.035, 1, 0], [!neighbour(cells, r + 1, c), 0.26, 0.945, 1, 0], [!neighbour(cells, r, c - 1), 0.05, 0.26, 0, 1], [!neighbour(cells, r, c + 1), 0.95, 0.26, 0, 1]]) {
      if (on) for (let i = 0; i < 9; i++) { // sugar breaks the outline, so the rim looks rough
        const z = s * (0.018 + rand() * 0.02);
        x.save(); x.translate((c + a + dx * i * 0.06) * s, (r + b + dy * i * 0.06) * s); x.rotate(rand() * 3); x.fillStyle = mix(light, '#FFFFFF', 0.4 + rand() * 0.6); x.fillRect(-z, -z, z * 2, z * 2); x.restore();
      }
    }
  }

  // Milk tea in a clear cup: cream sinking through it, chewy black pearls at the bottom
  function boba(x, cells, paint, s) {
    const [light, face, edge] = paint, k = own(paint), milk = k('#FFF8EC'), rand = seeded(cells.length * 41 + 7);
    solid(x, cells, [light, face, mix(edge, '#FFFFFF', 0.12)], s, { inset: 0.035, R: 0.22, thick: 0.08, shine: 0.9 }, () => {
      for (const [r, c] of cells) {
        const at = (a, b) => [(c + a) * s, (r + b) * s];
        x.save(); x.beginPath(); x.rect(c * s, r * s, s, s); x.clip();
        x.fillStyle = ramp(x, 0, r * s, 0, (r + 1) * s, [0, mix(face, milk, 0.62)], [0.3, mix(face, milk, 0.2)], [0.65, face], [1, mix(face, edge, 0.35)]);
        x.fillRect(c * s, r * s, s, s);
        x.beginPath(); x.moveTo(...at(0, 0)); x.lineTo(...at(0, 0.1)); x.bezierCurveTo(...at(0.12, 0.22), ...at(0.2, 0.06), ...at(0.34, 0.13)); x.bezierCurveTo(...at(0.48, 0.22), ...at(0.58, 0.06), ...at(0.72, 0.14)); x.bezierCurveTo(...at(0.84, 0.2), ...at(0.92, 0.06), ...at(1, 0.1)); x.lineTo(...at(1, 0)); x.closePath(); x.fillStyle = milk; x.fill();
        for (const [a, d, q, color] of [[0.28, 0.1, 0.1, 'B0'], [0.7, -0.12, 0.085, 'A0'], [0.5, 0.05, 0.05, '80']]) { // cream sinking in lazy curls
          const j = (rand() - 0.5) * 0.08, long = 0.4 + rand() * 0.1; line(x, `${milk}${color}`, s * q, y => { y.moveTo(...at(a + j, 0.08)); y.bezierCurveTo(...at(a + j - d, 0.2), ...at(a + j + d * 1.6, 0.28), ...at(a + j + d * 0.3, long)); });
        }
        for (const [a, b] of [[0.36, 0.66], [0.64, 0.64], [0.2, 0.83], [0.5, 0.83], [0.8, 0.82]]) {
          const q = s * 0.128;
          circle(x, (c + a) * s, (r + b) * s + q * 0.16, q * 1.08, `${edge}90`);
          ball(x, (c + a) * s, (r + b) * s, q, [0, k('#9A5A3C')], [0.35, k('#4A2014')], [1, k('#160504')]);
          circle(x, (c + a) * s - q * 0.34, (r + b) * s - q * 0.4, q * 0.26, W(0.95));
          x.beginPath(); x.arc((c + a) * s, (r + b) * s, q * 0.74, 0.5, 1.7); x.strokeStyle = `${light}B0`; x.lineWidth = q * 0.16; x.stroke();
        }
        x.restore();
        line(x, W(0.5), s * 0.022, y => { y.moveTo(...at(0.04, 0.985)); y.lineTo(...at(0.96, 0.985)); });
        box(x, (c + 0.105) * s, (r + 0.13) * s, s * 0.06, s * 0.42, s * 0.03, W(0.85)); // the plastic wall
        box(x, (c + 0.2) * s, (r + 0.13) * s, s * 0.025, s * 0.2, s * 0.0125, W(0.6));
      }
    });
  }

  // Macarons seen from the side: smooth shells, ruffled feet, cream between
  function macaron(x, cells, paint, s) {
    const [light, face, edge] = paint, k = own(paint), cream = mix(k('#FFF6E6'), light, 0.18), rand = seeded(cells.length * 37 + 11);
    solid(x, cells, [light, mix(face, edge, 0.8), mix(edge, '#000000', 0.25)], s, { inset: 0.02, R: 0.3, thick: 0.09, shine: 0.2 }, () => {
      for (const [r, c] of cells) {
        const at = (a, b) => [(c + a) * s, (r + b) * s];
        const shell = (top, y0, y1) => { // y1 is the flat side
          x.beginPath(); x.moveTo(...at(0.045, y1)); x.bezierCurveTo(...at(0.045, y0 + (y1 - y0) * 0.25), ...at(0.17, y0), ...at(0.36, y0)); x.lineTo(...at(0.64, y0));
          x.bezierCurveTo(...at(0.83, y0), ...at(0.955, y0 + (y1 - y0) * 0.25), ...at(0.955, y1)); x.closePath();
          x.fillStyle = top ? ramp(x, 0, (r + y0) * s, 0, (r + y1) * s, [0, mix(face, '#FFFFFF', 0.38)], [0.45, mix(face, light, 0.15)], [1, face]) : ramp(x, 0, (r + y1) * s, 0, (r + y0) * s, [0, mix(face, edge, 0.12)], [0.6, face], [1, mix(face, edge, 0.35)]);
          x.fill();
        };
        const feet = (y, fill, dark) => { for (let i = 0; i < 11; i++) circle(x, (c + 0.075 + i * 0.085) * s, (r + y + (rand() - 0.5) * 0.018) * s, s * 0.052, dark); for (let i = 0; i < 11; i++) circle(x, (c + 0.075 + i * 0.085) * s, (r + y - 0.012 + (rand() - 0.5) * 0.018) * s, s * 0.042, fill); };
        box(x, (c + 0.06) * s, (r + 0.44) * s, s * 0.88, s * 0.16, s * 0.07, ramp(x, 0, (r + 0.42) * s, 0, (r + 0.6) * s, [0, mix(cream, edge, 0.35)], [0.4, cream], [1, mix(cream, edge, 0.2)]));
        for (let i = 0; i < 5; i++) circle(x, (c + 0.16 + i * 0.17) * s, (r + 0.52) * s, s * 0.075, cream);
        shell(false, 0.965, 0.66); feet(0.63, mix(face, light, 0.4), mix(face, edge, 0.45));
        shell(true, 0.035, 0.37); feet(0.4, mix(face, light, 0.55), mix(face, edge, 0.4));
        x.beginPath(); x.moveTo(...at(0.13, 0.25)); x.quadraticCurveTo(...at(0.17, 0.085), ...at(0.4, 0.085)); x.lineTo(...at(0.58, 0.085)); x.quadraticCurveTo(...at(0.25, 0.13), ...at(0.13, 0.25)); x.fillStyle = W(0.85); x.fill();
        oval(x, ...at(0.68, 0.1), s * 0.05, s * 0.022, 0.15, W(0.7)); line(x, W(0.28), s * 0.025, y => { y.moveTo(...at(0.2, 0.77)); y.lineTo(...at(0.62, 0.77)); });
      }
    });
  }

  // Crisp golden waffle, syrup poured on until the pockets are full
  function waffle(x, cells, paint, s) {
    const [light, face, edge] = paint, k = own(paint), gold = k('#EFA63C'), crust = k('#8A4710'), pale = k('#FFE3A0'), brown = k('#C4761E');
    solid(x, cells, [pale, gold, crust], s, { inset: 0.02, R: 0.17, thick: 0.15, shine: 0.6 }, () => {
      for (const [r, c] of cells) {
        const at = (a, b) => [(c + a) * s, (r + b) * s], q = 0.335;
        x.fillStyle = ramp(x, 0, r * s, 0, (r + 1) * s, [0, mix(gold, pale, 0.55)], [1, mix(gold, crust, 0.1)]); x.fillRect(c * s, r * s, s, s);
        line(x, brown, s * 0.035, y => { if (neighbour(cells, r, c + 1)) { y.moveTo(...at(1, 0)); y.lineTo(...at(1, 1)); } if (neighbour(cells, r + 1, c)) { y.moveTo(...at(0, 1)); y.lineTo(...at(1, 1)); } });
        for (const a of [0.115, 0.55]) for (const b of [0.115, 0.55]) { // four pockets, brim full
          box(x, ...at(a - 0.018, b + 0.012), (q + 0.036) * s, (q + 0.018) * s, s * 0.08, pale); // lit lower lip
          box(x, ...at(a - 0.012, b - 0.018), (q + 0.024) * s, (q + 0.024) * s, s * 0.075, crust);
          box(x, ...at(a, b + 0.008), q * s, (q - 0.008) * s, s * 0.065, ramp(x, 0, (r + b) * s, 0, (r + b + q) * s, [0, mix(face, edge, 0.5)], [0.3, face], [1, mix(face, light, 0.55)]));
        }
        x.save(); x.shadowColor = crust; x.shadowBlur = s * 0.05; x.shadowOffsetY = s * 0.025; // and running over the ridges
        x.beginPath(); x.moveTo(...at(0.5, 0.23)); x.bezierCurveTo(...at(0.6, 0.2), ...at(0.6, 0.33), ...at(0.7, 0.35)); x.bezierCurveTo(...at(0.84, 0.36), ...at(0.8, 0.54), ...at(0.68, 0.55)); x.bezierCurveTo(...at(0.58, 0.58), ...at(0.64, 0.78), ...at(0.5, 0.77));
        x.bezierCurveTo(...at(0.37, 0.76), ...at(0.44, 0.6), ...at(0.32, 0.59)); x.bezierCurveTo(...at(0.17, 0.58), ...at(0.2, 0.42), ...at(0.31, 0.4)); x.bezierCurveTo(...at(0.42, 0.38), ...at(0.38, 0.24), ...at(0.5, 0.23)); x.closePath();
        x.fillStyle = ramp(x, 0, (r + 0.2) * s, 0, (r + 0.8) * s, [0, mix(face, light, 0.3)], [0.5, face], [1, mix(face, edge, 0.12)]); x.fill(); x.restore();
        for (const [a, b] of [[0.2, 0.2], [0.64, 0.195], [0.2, 0.68], [0.66, 0.68]]) oval(x, ...at(a, b), s * 0.055, s * 0.026, -0.4, W(0.92));
        oval(x, ...at(0.47, 0.345), s * 0.075, s * 0.032, -0.3, W(0.95)); line(x, W(0.55), s * 0.025, y => { y.moveTo(...at(0.53, 0.71)); y.quadraticCurveTo(...at(0.57, 0.68), ...at(0.57, 0.62)); });
      }
    });
    for (const [r, c] of cells) { // one slow drip down the front
      if (neighbour(cells, r + 1, c)) continue;
      const a = (c % 2 ? 0.7 : 0.3) + c, w = 0.075;
      x.beginPath(); x.moveTo((a - w * 1.9) * s, (r + 0.84) * s); x.quadraticCurveTo((a - w) * s, (r + 0.86) * s, (a - w) * s, (r + 0.93) * s); x.arc(a * s, (r + 0.955) * s, w * s, Math.PI, 0, true); x.quadraticCurveTo((a + w) * s, (r + 0.86) * s, (a + w * 1.9) * s, (r + 0.84) * s); x.closePath();
      x.fillStyle = ramp(x, 0, (r + 0.84) * s, 0, (r + 1.03) * s, [0, mix(face, light, 0.4)], [0.5, face], [1, mix(face, edge, 0.25)]); x.fill(); oval(x, (a - 0.03) * s, (r + 0.94) * s, s * 0.017, s * 0.045, 0, W(0.9));
    }
  }

  // A cinema carton: one box per piece, folded once per cell, popcorn spilling over the top
  function popcorn(x, cells, paint, s) {
    const [light, face, edge] = paint, k = own(paint), rand = seeded(cells.length * 73 + 31), butter = k('#FFD25E'), puff = k('#FFFBEF'), toast = k('#D98A1E');
    solid(x, cells, paint, s, { inset: 0.045, R: 0.12, thick: 0.1, shine: 0.45 }, () => {
      for (const [r, c] of cells) {
        x.fillStyle = face; x.fillRect(c * s, r * s, s, s);
        for (const a of [0.24, 0.62]) { x.fillStyle = k('#FFF6EA'); x.fillRect((c + a) * s, r * s, s * 0.14, s); }
        x.fillStyle = ramp(x, 0, r * s, 0, (r + 1) * s, [0, W(0.28)], [0.35, W(0)], [0.8, `${edge}00`], [1, `${edge}88`]); x.fillRect(c * s, r * s, s, s);
        if (neighbour(cells, r - 1, c)) { x.fillStyle = `${edge}B0`; x.fillRect(c * s, r * s - s * 0.02, s, s * 0.035); x.fillStyle = W(0.8); x.fillRect(c * s, r * s + s * 0.015, s, s * 0.03); }
        if (neighbour(cells, r, c - 1)) { x.fillStyle = `${edge}90`; x.fillRect(c * s - s * 0.015, r * s, s * 0.03, s); }
        const cy = r + (neighbour(cells, r - 1, c) ? 0.53 : 0.65), star = q => Array.from({ length: 10 }, (_, i) => { const d = (i % 2 ? 0.45 : 1) * q, a = i * Math.PI / 5; return [(c + 0.5 + Math.sin(a) * d) * s, (cy - Math.cos(a) * d) * s]; });
        circle(x, (c + 0.5) * s, (cy + 0.02) * s, s * 0.235, `${edge}80`); circle(x, (c + 0.5) * s, cy * s, s * 0.225, k('#FFF6EA')); circle(x, (c + 0.5) * s, cy * s, s * 0.19, mix(face, edge, 0.12)); poly(x, star(0.15), k('#FFE27A'));
        poly(x, [[0.08, 0.2], [0.16, 0.2], [0.12, 0.95], [0.08, 0.95]].map(([a, b]) => [(c + a) * s, (r + b) * s]), W(0.35));
      }
    });
    const kernel = (px, py, q) => { // one popped kernel: four lobes round a toasted heart
      const turn = rand() * 6;
      for (const [dy, grow, fill] of [[0.18, 1.12, mix(toast, puff, 0.25)], [0, 1, puff]]) for (let i = 0; i < 4; i++) { const a = turn + i * 1.57, z = q * (0.5 + ((i * 7) % 3) * 0.06) * grow; circle(x, px + Math.cos(a) * q * 0.48, py + Math.sin(a) * q * 0.42 + dy * q, z, fill); }
      oval(x, px + q * 0.1, py + q * 0.18, q * 0.42, q * 0.26, turn, butter); oval(x, px + q * 0.1, py + q * 0.24, q * 0.2, q * 0.11, turn, toast);
      circle(x, px - q * 0.32, py - q * 0.38, q * 0.2, '#FFFFFF');
    };
    for (const [r, c] of cells) {
      if (neighbour(cells, r - 1, c)) continue;
      for (const [a, b, q] of [[0.2, 0.17, 0.15], [0.5, 0.12, 0.165], [0.81, 0.18, 0.15], [0.35, 0.28, 0.15], [0.66, 0.28, 0.155]]) kernel((c + a) * s, (r + b) * s, q * s);
      if (neighbour(cells, r, c + 1) && !neighbour(cells, r - 1, c + 1)) kernel((c + 1) * s, (r + 0.24) * s, s * 0.15);
    }
  }

  // Ring doughnuts baked together, dipped in mirror glaze
  function donut(x, cells, paint, s) {
    const [light, face, edge] = paint, k = own(paint), dough = k('#F0AE5A'), crust = k('#96531A'), pale = k('#FFE6B8'), dark = k('#5E2E0C');
    solid(x, cells, [pale, k('#CF8232'), dark], s, { inset: 0.02, R: 0.45, thick: 0.15, shine: 0.5 }, () => {});
    x.save(); x.translate(0, -s * 0.05);
    for (const [r, c] of cells) {
      const cx = (c + 0.5) * s, cy = (r + 0.5) * s;
      const d = x.createRadialGradient(cx, cy, s * 0.3, cx, cy, s * 0.49); d.addColorStop(0, dough); d.addColorStop(0.72, pale); d.addColorStop(1, mix(dough, crust, 0.4)); circle(x, cx, cy, s * 0.478, d);
      x.save(); x.shadowColor = crust; x.shadowBlur = s * 0.05; x.shadowOffsetY = s * 0.025; x.beginPath(); // glaze with a wavy hem
      for (let i = 0; i <= 60; i++) { const a = i / 60 * TAU, q = (0.436 + Math.sin(a * 6 + c + r * 2) * 0.018 + Math.sin(a * 9 + r) * 0.01) * s; x.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); }
      const g = x.createRadialGradient(cx, cy, s * 0.13, cx, cy, s * 0.45);
      g.addColorStop(0, mix(face, edge, 0.6)); g.addColorStop(0.22, face); g.addColorStop(0.48, mix(face, light, 0.6)); g.addColorStop(0.72, face); g.addColorStop(1, mix(face, edge, 0.3));
      x.fillStyle = g; x.fill(); x.restore();
      x.save(); x.beginPath(); x.arc(cx, cy, s * 0.4, 0, 7); x.clip(); // icing piped across
      const zig = (dy, color, width) => line(x, color, width, y => { for (let i = 0; i < 7; i++) y.lineTo(cx + (i % 2 ? 0.46 : -0.46) * s, cy + (i * 0.135 - 0.42 + dy) * s); });
      zig(0.022, `${edge}70`, s * 0.045); zig(0, k('#FFFDF6'), s * 0.034); x.restore();
      circle(x, cx, cy, s * 0.165, dough); circle(x, cx, cy + s * 0.008, s * 0.145, crust); circle(x, cx, cy + s * 0.026, s * 0.115, dark);
      line(x, W(0.96), s * 0.06, y => y.arc(cx, cy, s * 0.31, Math.PI * 1.1, Math.PI * 1.4)); line(x, W(0.96), s * 0.055, y => y.arc(cx, cy, s * 0.31, Math.PI * 1.52, Math.PI * 1.55)); line(x, W(0.45), s * 0.03, y => y.arc(cx, cy, s * 0.33, Math.PI * 0.2, Math.PI * 0.42));
    }
    x.restore();
  }

  // Peppermints with a swirl through them, in crackling cellophane
  function mint(x, cells, paint, s) {
    const [light, face, edge] = paint, k = own(paint);
    solid(x, cells, [light, mix(face, edge, 0.3), edge], s, { inset: 0.03, R: 0.2, thick: 0.08, shine: 0.85 }, () => {
      for (const [r, c] of cells) {
        const cx = (c + 0.5) * s, cy = (r + 0.5) * s, R = s * 0.425;
        for (let i = 0; i < 4; i++) for (const d of [-0.26, 0, 0.26]) { // creases in the wrapper
          const a = Math.PI / 4 + i * Math.PI / 2 + d; line(x, d ? W(0.45) : W(0.85), s * (d ? 0.018 : 0.032), y => { y.moveTo(cx + Math.cos(a) * s * 0.42, cy + Math.sin(a) * s * 0.42); y.lineTo(cx + Math.cos(a - d * 0.5) * s * 0.68, cy + Math.sin(a - d * 0.5) * s * 0.68); });
        }
        circle(x, cx, cy + s * 0.04, R * 1.03, mix(edge, '#000000', 0.25));
        circle(x, cx, cy, R, k('#FFFAF5'));
        for (let i = 0; i < 6; i++) { // broad ribbons of colour turning into the middle
          const a = i * TAU / 6, b = a + TAU / 6 * 0.58, p = (t, q) => [cx + Math.cos(t) * q * R, cy + Math.sin(t) * q * R];
          x.beginPath(); x.moveTo(cx, cy); x.bezierCurveTo(...p(a - 0.95, 0.38), ...p(a - 0.5, 0.72), ...p(a, 1)); x.arc(cx, cy, R, a, b); x.bezierCurveTo(...p(b - 0.5, 0.72), ...p(b - 0.95, 0.38), cx, cy); x.fillStyle = face; x.fill();
        }
        const g = x.createRadialGradient(cx, cy - R * 0.1, R * 0.45, cx, cy, R); g.addColorStop(0, `${edge}00`); g.addColorStop(0.75, `${edge}28`); g.addColorStop(1, `${edge}B0`); circle(x, cx, cy, R, g);
        x.beginPath(); x.moveTo(cx - R * 0.82, cy - R * 0.2); x.quadraticCurveTo(cx - R * 0.68, cy - R * 0.84, cx - R * 0.02, cy - R * 0.86); x.quadraticCurveTo(cx - R * 0.52, cy - R * 0.66, cx - R * 0.82, cy - R * 0.2); x.fillStyle = W(0.96); x.fill();
        line(x, W(0.75), s * 0.032, y => y.arc(cx, cy, R * 0.82, 0.5, 1.05));
      }
    });
  }

  // Soup dumplings on bamboo: coloured dough gathered into pleats, twisted shut on top, wet with steam
  function bao(x, cells, paint, s) {
    const [light, face, edge] = paint, k = own(paint), tan = k('#E0AC66'), dark = k('#6B3E16'), N = 8;
    solid(x, cells, [k('#FFE9BC'), tan, dark], s, { inset: 0.025, R: 0.24, thick: 0.12, shine: 0.6 }, () => {
      for (const [r, c] of cells) {
        const at = (a, b) => [(c + a) * s, (r + b) * s];
        x.fillStyle = mix(tan, dark, 0.5); x.fillRect(c * s, r * s, s, s);
        for (let i = 0; i < 5; i++) { x.fillStyle = ramp(x, 0, (r + i * 0.2) * s, 0, (r + i * 0.2 + 0.18) * s, [0, k('#F5CE8C')], [1, tan]); x.fillRect(c * s, (r + i * 0.2) * s, s, s * 0.17); } // bamboo slats
        const bun = dy => { x.beginPath(); x.moveTo(...at(0.5, 0.1 + dy)); x.bezierCurveTo(...at(0.68, 0.1 + dy), ...at(0.96, 0.32 + dy), ...at(0.965, 0.63 + dy)); x.bezierCurveTo(...at(0.97, 0.9 + dy), ...at(0.76, 0.95 + dy), ...at(0.5, 0.95 + dy)); x.bezierCurveTo(...at(0.24, 0.95 + dy), ...at(0.03, 0.9 + dy), ...at(0.035, 0.63 + dy)); x.bezierCurveTo(...at(0.04, 0.32 + dy), ...at(0.32, 0.1 + dy), ...at(0.5, 0.1 + dy)); x.closePath(); };
        bun(0.03); x.fillStyle = `${dark}C8`; x.fill();
        bun(0); const [gx, gy] = at(0.4, 0.5), g = x.createRadialGradient(gx, gy, s * 0.05, ...at(0.5, 0.55), s * 0.5); g.addColorStop(0, mix(light, face, 0.15)); g.addColorStop(0.55, face); g.addColorStop(1, mix(face, edge, 0.5)); x.fillStyle = g; x.fill();
        x.save(); x.clip();
        const fold = i => { const a = (i / N - 0.5) * 2; return [0.5 + a * 0.5, 0.62 - Math.abs(a) ** 2 * 0.12, 0.6 + a * 0.3, 0.3 - a * 0.05]; }; // where a crease ends, and how it bends
        for (let i = 0; i < N; i++) {
          const [ax, ay, bx, by] = fold(i), [cx, cy, dx, dy] = fold(i + 1), mx = (ax + cx) / 2, my = Math.max(ay, cy) + 0.055;
          x.beginPath(); x.moveTo(...at(0.5, 0.2)); x.quadraticCurveTo(...at(bx, by), ...at(ax, ay)); x.quadraticCurveTo(...at(mx, my + 0.03), ...at(cx, cy)); x.quadraticCurveTo(...at(dx, dy), ...at(0.5, 0.2)); x.closePath();
          x.fillStyle = ramp(x, ...at(ax, 0), ...at(cx, 0), [0, mix(light, '#FFFFFF', 0.25)], [0.4, mix(face, light, 0.5)], [1, mix(face, edge, 0.25)]); x.fill();
          line(x, `${edge}A0`, s * 0.026, y => { y.moveTo(...at(cx, cy)); y.quadraticCurveTo(...at(dx, dy), ...at(0.5, 0.2)); });
        }
        x.restore();
        circle(x, ...at(0.5, 0.2), s * 0.115, mix(face, edge, 0.6)); ball(x, ...at(0.5, 0.18), s * 0.1, [0, mix(light, '#FFFFFF', 0.6)], [0.6, mix(face, light, 0.3)], [1, mix(face, edge, 0.3)]); // the twist
        line(x, `${edge}C0`, s * 0.024, y => { for (let i = 0; i < 11; i++) y.lineTo(...at(0.5 + Math.cos(i * 0.7 + 2) * i * 0.0068, 0.18 + Math.sin(i * 0.7 + 2) * i * 0.0068)); });
        oval(x, ...at(0.27, 0.76), s * 0.13, s * 0.05, 0.42, W(0.92)); circle(x, ...at(0.42, 0.845), s * 0.024, W(0.85)); line(x, W(0.45), s * 0.03, y => { y.moveTo(...at(0.66, 0.89)); y.quadraticCurveTo(...at(0.83, 0.86), ...at(0.89, 0.72)); });
      }
    });
  }

  // Ice cream cones side by side: a cold ball with a ragged skirt, melting down the wafer
  function scoop(x, cells, paint, s) {
    const [light, face, edge] = paint, k = own(paint), gold = k('#F2AE4E'), crust = k('#A85E1A'), pale = k('#FFE2A2'), rand = seeded(cells.length * 47 + 23);
    solid(x, cells, [light, mix(face, edge, 0.5), mix(edge, '#000000', 0.2)], s, { inset: 0.03, R: 0.24, thick: 0.1, shine: 0.5 }, () => {
      for (const [r, c] of cells) {
        const at = (a, b) => [(c + a) * s, (r + b) * s], cx = (c + 0.5) * s, cy = (r + 0.4) * s, R = s * 0.355;
        glow(x, cx, cy, s * 0.62, [0, face], [0.62, `${face}70`], [1, `${face}00`]); circle(x, cx, cy + s * 0.03, R * 1.09, mix(face, edge, 0.7));
        const cup = [at(0.13, 0.62), at(0.87, 0.62), at(0.77, 0.99), at(0.23, 0.99)];
        x.save(); poly(x, cup, ramp(x, ...at(0.13, 0), ...at(0.87, 0), [0, gold], [0.3, pale], [0.65, gold], [1, crust])); x.clip();
        line(x, crust, s * 0.024, y => { for (let i = -3; i < 8; i++) { y.moveTo(...at(0.1 + i * 0.15, 0.6)); y.lineTo(...at(0.3 + i * 0.15, 1)); y.moveTo(...at(0.3 + i * 0.15, 0.6)); y.lineTo(...at(0.1 + i * 0.15, 1)); } });
        x.fillStyle = ramp(x, 0, (r + 0.62) * s, 0, (r + 0.78) * s, [0, `${crust}D0`], [1, `${crust}00`]); x.fillRect(c * s, r * s, s, s); x.restore();
        const bumps = Array.from({ length: 8 }, (_, i) => [-1.02 + i * 0.291, 0.55 + rand() * 0.14, 0.2 + rand() * 0.07]);
        const low = (dy, fill) => { for (const [a, b, q] of bumps) circle(x, cx + a * R, cy + b * R + dy, q * R, fill); for (const [a, long] of [[-0.46, 0.42], [0.5, 0.6]]) { box(x, cx + (a - 0.13) * R, cy + 0.5 * R + dy, R * 0.26, R * long, R * 0.13, fill); } };
        low(s * 0.022, mix(face, edge, 0.6)); low(0, mix(face, light, 0.12));
        const g = x.createRadialGradient(cx - R * 0.35, cy - R * 0.45, R * 0.05, cx, cy, R * 1.05); g.addColorStop(0, mix(light, '#FFFFFF', 0.65)); g.addColorStop(0.42, mix(face, light, 0.45)); g.addColorStop(0.8, face); g.addColorStop(1, mix(face, edge, 0.3)); circle(x, cx, cy, R, g);
        for (const [a, b, q] of bumps) circle(x, cx + a * R, cy + b * R - s * 0.008, q * R * 0.72, mix(face, light, 0.5));
        for (const [q, a, b] of [[0.8, -0.55, 0.5], [0.56, -0.1, 0.95], [0.78, 2.45, 3.15]]) for (const [d, color] of [[0, `${edge}66`], [0.07, W(0.5)]]) line(x, color, s * 0.026, y => y.arc(cx, cy, R * (q + d), a, b)); // furrows of the spoon
        oval(x, cx - R * 0.4, cy - R * 0.52, R * 0.28, R * 0.14, -0.6, W(0.96)); circle(x, cx - R * 0.7, cy - R * 0.1, R * 0.07, W(0.85)); oval(x, cx + R * 0.45, cy + R * 0.92, R * 0.04, R * 0.12, 0, W(0.8));
      }
    });
  }

  // ---------- Scenes ----------

  const BRIGHT = ['#F4305A', '#FF8C1C', '#FFD02B', '#62C53C', '#2FA8F5', '#8B4BEB', '#FF7DBE'].map(f => swatch(f));
  const steam = (x, cx, y0, y1, wide, alpha, seed) => { // soft column rising
    const rand = seeded(seed);
    for (let i = 0; i < 13; i++) { const t = i / 12, R = wide * (0.45 + t * 0.9); glow(x, cx + Math.sin(t * 5 + seed) * wide * 0.5 + (rand() - 0.5) * wide * 0.4, y0 + (y1 - y0) * t, R, [0, W(alpha * (1 - t * 0.8))], [1, W(0)]); }
  };
  const piece = (x, px, py, u, body, cells, paint, turn = 0) => { x.save(); x.translate(px, py); x.rotate(turn); body(x, cells, paint, u); x.restore(); };

  const SCENE = {
    chocolate(x, w, h, m) { // the hall where chocolate falls into a lake
      x.fillStyle = vertical(x, h, [0, '#2B0B1E'], [0.3, '#6A2130'], [0.6, '#C2552E'], [0.8, '#F2A14A'], [1, '#6A2A14']); x.fillRect(0, 0, w, h);
      glow(x, w * 0.5, h * 0.7, w * 0.85, [0, 'rgb(255 214 130 / .8)'], [1, 'rgb(255 180 90 / 0)']);
      for (const px of [0.27, 0.5, 0.73]) { // tall arched windows
        const a = w * px, q = w * 0.085, top = h * 0.045;
        x.beginPath(); x.moveTo(a - q, h * 0.78); x.lineTo(a - q, top + q); x.arc(a, top + q, q, Math.PI, 0); x.lineTo(a + q, h * 0.78); x.closePath(); x.fillStyle = vertical(x, h, [0, 'rgb(255 160 110 / .3)'], [0.8, 'rgb(255 226 150 / .6)']); x.fill();
        x.fillStyle = 'rgb(60 14 24 / .4)'; x.fillRect(a - 1.5 * m, top, 3 * m, h * 0.74);
      }
      const fall = (px, wide, seed) => { // a curtain of melted chocolate
        const rand = seeded(seed);
        x.fillStyle = ramp(x, px - wide / 2, 0, px + wide / 2, 0, [0, '#3A160C'], [0.3, '#9A5228'], [0.5, '#6E3416'], [0.75, '#A85C2E'], [1, '#2E1008']); x.fillRect(px - wide / 2, h * 0.075, wide, h * 0.67);
        for (let i = 0; i < 9; i++) { const a = px + (rand() - 0.5) * wide * 0.8; line(x, i % 2 ? 'rgb(255 214 160 / .5)' : 'rgb(40 12 6 / .4)', (1.5 + rand() * 3) * m, y => { const t = h * (0.1 + rand() * 0.4); y.moveTo(a, t); y.lineTo(a, t + h * (0.1 + rand() * 0.25)); }); }
      };
      fall(w * 0.06, 52 * m, 5); fall(w * 0.95, 60 * m, 9);
      for (const [px, side] of [[0.06, 1], [0.95, -1]]) { // copper pipes
        const pipe = (a, b, c, d, horizontal) => { x.fillStyle = horizontal ? ramp(x, 0, b, 0, b + d, [0, '#7A3214'], [0.25, '#FFC490'], [0.5, '#D97A3E'], [1, '#5A1E0E']) : ramp(x, a, 0, a + c, 0, [0, '#7A3214'], [0.25, '#FFC490'], [0.5, '#D97A3E'], [1, '#5A1E0E']); x.beginPath(); x.roundRect(a, b, c, d, 4 * m); x.fill(); };
        const cx = w * px; pipe(cx - 26 * m, -10 * m, 52 * m, h * 0.075, false); pipe(cx - 34 * m, h * 0.055, 68 * m, 16 * m, true); pipe(side > 0 ? cx + 26 * m : cx - 26 * m - w * 0.16, 9 * m, w * 0.16, 20 * m, true);
      }
      const lake = h * 0.735;
      x.fillStyle = vertical(x, h, [0.73, '#C27440'], [0.78, '#8A4420'], [1, '#4A1C0E']); x.beginPath(); x.moveTo(0, lake); for (let i = 0; i <= 24; i++) x.lineTo(w * i / 24, lake + Math.sin(i * 1.1) * 3 * m); x.lineTo(w, h); x.lineTo(0, h); x.fill();
      const rand = seeded(17);
      for (let i = 0; i < 9; i++) { // sheen on the surface
        const t = rand(), a = rand() * w, y = lake + (20 + t * 190) * m; oval(x, a, y, (30 + t * 60) * m, (3 + t * 7) * m, 0, 'rgb(255 196 140 / .16)'); oval(x, a - 8 * m, y - m, (18 + t * 34) * m, (1.2 + t * 2.2) * m, 0, 'rgb(255 226 190 / .4)');
      }
      const ripple = (px, y, q) => { for (const [k, o] of [[1, 0.5], [1.35, 0.3], [1.75, 0.16]]) line(x, `rgb(255 206 156 / ${o})`, 2 * m, c => c.ellipse(w * px, h * y, q * k * m, q * k * 0.2 * m, 0, 0, 7)); };
      ripple(0.24, 0.775, 46); ripple(0.77, 0.772, 46); ripple(0.1, 0.99, 40); ripple(0.48, 0.995, 66); ripple(0.87, 0.99, 42); ripple(0.5, 0.79, 84);
      const tier = (y, q, next, drop) => { // one bowl of the fountain and the curtain falling from it
        const cx = w * 0.5, top = h * y; x.beginPath(); x.moveTo(cx - q * m, top); x.bezierCurveTo(cx - q * 1.08 * m, top + drop * 0.3 * m, cx - next * m, top + drop * 0.5 * m, cx - next * m, top + drop * m); x.ellipse(cx, top + drop * m, next * m, next * 0.2 * m, 0, Math.PI, 0, true); x.bezierCurveTo(cx + next * m, top + drop * 0.5 * m, cx + q * 1.08 * m, top + drop * 0.3 * m, cx + q * m, top); x.closePath();
        x.fillStyle = ramp(x, cx - q * m, 0, cx + q * m, 0, [0, '#3A160A'], [0.2, '#9A5228'], [0.38, '#C98A58'], [0.5, '#7A3C1A'], [0.78, '#8E4A22'], [1, '#2E1006']); x.fill();
        for (let i = -3; i < 4; i++) line(x, i % 2 ? 'rgb(255 220 180 / .4)' : 'rgb(40 12 4 / .3)', 2 * m, c => { c.moveTo(cx + i * q * 0.24 * m, top + 7 * m); c.lineTo(cx + i * next * 0.24 * m, top + drop * m); });
        oval(x, cx, top, q * m, q * 0.2 * m, 0, '#E8B07C'); oval(x, cx, top + 1.5 * m, q * 0.94 * m, q * 0.17 * m, 0, '#8A4420'); oval(x, cx - q * 0.3 * m, top, q * 0.4 * m, q * 0.05 * m, 0, 'rgb(255 226 190 / .75)');
      };
      tier(0.733, 74, 66, 46); tier(0.693, 48, 40, 34); tier(0.655, 26, 20, 32);
      for (const px of [0.06, 0.95]) for (let i = 0; i < 9; i++) ball(x, w * px + (i - 4) * 9 * m, lake + (4 + (i % 3) * 4) * m, (9 + (i * 5) % 7) * m, [0, '#E8A878'], [0.5, '#9A5228'], [1, '#5A2410']);
      piece(x, w * 0.14, h * 0.742, 36 * m, choco, [[0, 0], [0, 1]], BRIGHT[0], -0.1); piece(x, w * 0.68, h * 0.737, 36 * m, choco, [[0, 0], [0, 1]], BRIGHT[4], 0.1);
      piece(x, w * 0.8, h * 0.945, 50 * m, choco, [[0, 0]], BRIGHT[6], 0.16); piece(x, w * 0.04, h * 0.95, 46 * m, choco, [[0, 0]], BRIGHT[3], 0.1); piece(x, w * 0.36, h * 0.962, 48 * m, choco, [[0, 0], [0, 1]], BRIGHT[1], -0.06);
    },
    beach(x, w, h, m) { // lollies big as surfboards, planted in the sand
      x.fillStyle = vertical(x, h, [0, '#0E5CC0'], [0.35, '#2FA0EC'], [0.68, '#B9F0FF']); x.fillRect(0, 0, w, h);
      glow(x, w * 0.84, h * 0.07, 130 * m, [0, 'rgb(255 250 210 / .95)'], [0.18, 'rgb(255 236 140 / .85)'], [0.24, 'rgb(255 236 140 / .3)'], [1, 'rgb(255 236 140 / 0)']);
      puffs(x, w * 0.1, h * 0.2, 20 * m, W(0.88)); puffs(x, w * 0.95, h * 0.22, 26 * m, W(0.88));
      x.fillStyle = vertical(x, h, [0.64, '#0A7FC4'], [0.71, '#18B8D0'], [0.78, '#7FF0E0']); x.fillRect(0, h * 0.64, w, h * 0.2);
      const rand = seeded(43);
      for (let i = 0; i < 40; i++) { const t = rand(); box(x, rand() * w, h * (0.645 + t * 0.1), (8 + t * 34) * m, (1 + t * 1.6) * m, m, W(0.25 + rand() * 0.45)); }
      for (const [a, c1, q] of [[0.27, '#FF4F6E', 1], [0.78, '#FF8C1C', 0.8]]) { // sails
        const y = h * 0.7, z = 30 * m * q; poly(x, [[w * a, y - z * 1.5], [w * a, y - 4 * m], [w * a + z * 0.8, y - 4 * m]], c1); poly(x, [[w * a - 2 * m, y - z * 1.2], [w * a - 2 * m, y - 4 * m], [w * a - z * 0.5, y - 4 * m]], '#FFFFFF'); poly(x, [[w * a - z * 0.6, y - 2 * m], [w * a + z * 0.8, y - 2 * m], [w * a + z * 0.5, y + 6 * m], [w * a - z * 0.4, y + 6 * m]], '#8A3A1E');
      }
      const shore = (y, amp, fill) => { x.beginPath(); x.moveTo(0, h); for (let i = 0; i <= 40; i++) x.lineTo(w * i / 40, h * y + Math.sin(i * 0.33 + 1) * amp * m + Math.sin(i * 0.9) * amp * 0.3 * m); x.lineTo(w, h); x.fillStyle = fill; x.fill(); };
      shore(0.755, 9, W(0.95)); shore(0.767, 9, '#D9A05A'); shore(0.774, 9, vertical(x, h, [0.76, '#FFE9B0'], [1, '#F0AE5C']));
      for (let i = 0; i < 90; i++) circle(x, rand() * w, h * (0.86 + rand() * 0.14), (0.7 + rand()) * m, i % 2 ? 'rgb(150 80 30 / .35)' : W(0.7));
      const pop = (px, y, q, paint, turn) => {
        x.save(); x.translate(w * px, h * y); x.rotate(turn);
        oval(x, q * 0.25, 2 * m, q * 0.75, q * 0.12, 0, 'rgb(120 60 20 / .35)');
        box(x, -q * 0.09, -q * 0.5, q * 0.18, q * 0.56, q * 0.05, '#E9BE80'); x.fillStyle = 'rgb(120 70 30 / .4)'; x.fillRect(q * 0.03, -q * 0.5, q * 0.06, q * 0.52);
        const [l, f, e] = paint; box(x, -q * 0.42, -q * 1.72, q * 0.84, q * 1.3, [q * 0.4, q * 0.4, q * 0.12, q * 0.12], e); box(x, -q * 0.42, -q * 1.74, q * 0.8, q * 1.27, [q * 0.4, q * 0.4, q * 0.12, q * 0.12], ramp(x, 0, -q * 1.7, 0, -q * 0.45, [0, mix(l, '#FFFFFF', 0.5)], [0.4, f], [1, mix(f, e, 0.25)]));
        for (const a of [-0.2, 0.16]) { box(x, (a - 0.07) * q, -q * 1.42, q * 0.15, q * 0.8, q * 0.07, `${e}66`); box(x, (a - 0.04) * q, -q * 1.38, q * 0.12, q * 0.76, q * 0.06, mix(f, l, 0.35)); }
        oval(x, -q * 0.17, -q * 1.58, q * 0.14, q * 0.05, -0.4, W(0.9)); circle(x, -q * 0.3, -q * 0.42, q * 0.07, f); circle(x, q * 0.26, -q * 0.38, q * 0.09, f); x.restore();
      };
      pop(0.33, 0.845, 70 * m, BRIGHT[2], -0.08); pop(0.67, 0.85, 72 * m, BRIGHT[5], 0.1); pop(0.09, 0.9, 98 * m, BRIGHT[0], -0.1); pop(0.5, 0.9, 92 * m, BRIGHT[3], 0.03); pop(0.92, 0.9, 100 * m, BRIGHT[6], 0.1);
      const shell = (px, y, q, a, b) => { x.save(); x.translate(w * px, h * y); x.rotate(px * 4 - 2); poly(x, [[-q * 0.3, q * 0.1], [q * 0.3, q * 0.1], [q * 0.18, q * 0.4], [-q * 0.18, q * 0.4]], b); x.beginPath(); x.moveTo(0, q * 0.3); for (let i = 0; i < 6; i++) { const t = -2.75 + i * 0.47; x.quadraticCurveTo(Math.cos(t + 0.23) * q * 1.18, Math.sin(t + 0.23) * q * 1.18, Math.cos(t + 0.47) * q, Math.sin(t + 0.47) * q); } x.closePath(); x.fillStyle = a; x.fill(); for (let i = 0; i < 5; i++) line(x, b, q * 0.07, y2 => { y2.moveTo(0, q * 0.2); y2.lineTo(Math.cos(-2.4 + i * 0.42) * q * 0.86, Math.sin(-2.4 + i * 0.42) * q * 0.86); }); x.restore(); };
      shell(0.3, 0.975, 15 * m, '#FFB7C8', '#E8648A'); shell(0.71, 0.97, 13 * m, '#FFF2E0', '#D9A05A');
      const palm = (px, flip) => { x.save(); x.translate(px, -4 * m); x.scale(flip, 1); for (let i = 0; i < 6; i++) { x.save(); x.rotate(0.05 + i * 0.27); const long = (120 - i * 7) * m; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(long * 0.5, -26 * m, long, 14 * m); for (let k = 6; k > 0; k--) { x.lineTo(long * (k / 7), (10 + 6 * Math.sin(k)) * m); x.lineTo(long * (k / 7) - 4 * m, -4 * m); } x.closePath(); x.fillStyle = i % 2 ? '#0B6B4A' : '#0E8A56'; x.fill(); x.restore(); } x.restore(); };
      palm(-6 * m, 1);
    },
    sushibar(x, w, h, m) { // evening at the counter, indigo curtain above
      x.fillStyle = vertical(x, h, [0, '#1A0E22'], [0.5, '#5A2622'], [0.82, '#B4582E']); x.fillRect(0, 0, w, h);
      for (let i = 0; i < 9; i++) { x.fillStyle = i % 2 ? 'rgb(255 190 120 / .05)' : 'rgb(20 4 10 / .16)'; x.fillRect(i * w / 9, 0, w / 9, h * 0.8); }
      glow(x, w * 0.5, h * 0.62, w * 0.8, [0, 'rgb(255 190 100 / .7)'], [1, 'rgb(255 170 80 / 0)']);
      for (const y of [0.69]) { // a shelf of bottles
        x.fillStyle = '#3A1614'; x.fillRect(0, h * y, w, 7 * m);
        const rand = seeded(Math.round(y * 100));
        for (let px = 4 * m; px < w; px += (13 + rand() * 12) * m) { const t = (26 + rand() * 24) * m, q = (9 + rand() * 6) * m, color = ['#2E7D6A', '#C23A3A', '#E8C890', '#2C4C9A', '#7A3A20'][Math.floor(rand() * 5)]; box(x, px, h * y - t * 0.7, q, t * 0.7, 3 * m, color); box(x, px + q * 0.3, h * y - t, q * 0.4, t * 0.4, 2 * m, color); x.fillStyle = W(0.35); x.fillRect(px + q * 0.18, h * y - t * 0.6, q * 0.16, t * 0.42); }
      }
      const cloth = h * 0.185, q = w / 4; // the curtain
      x.fillStyle = '#C98A4A'; x.fillRect(0, h * 0.008, w, 7 * m);
      for (let i = 0; i < 4; i++) {
        const a = i * q + 2 * m, z = q - 4 * m;
        x.beginPath(); x.moveTo(a, h * 0.012); x.lineTo(a + z, h * 0.012); x.lineTo(a + z + 2 * m, cloth); x.quadraticCurveTo(a + z * 0.5, cloth + 9 * m, a - 2 * m, cloth); x.closePath(); x.fillStyle = ramp(x, a, 0, a + z, 0, [0, '#16205E'], [0.3, '#2B3C9C'], [0.6, '#1E2C7C'], [1, '#141B52']); x.fill();
        x.save(); x.clip(); x.globalAlpha = 0.34; // waves printed on it
        for (let r = 0; r < 4; r++) for (let c = -1; c < 5; c++) for (const d of [1, 0.66, 0.33]) line(x, '#9CC4FF', 1.4 * m, y => y.arc(a + (c + (r % 2) / 2) * z / 3.5, cloth - r * 9 * m + 9 * m, z / 7 * d, Math.PI, 0));
        x.restore();
      }
      for (const px of [0.1, 0.9]) { const cx = w * px, cy = h * 0.235; line(x, '#1A0A10', 2 * m, y => { y.moveTo(cx, h * 0.18); y.lineTo(cx, cy - 26 * m); }); glow(x, cx, cy, 74 * m, [0, 'rgb(255 120 70 / .75)'], [1, 'rgb(255 120 70 / 0)']); oval(x, cx, cy, 24 * m, 28 * m, 0, '#E8322A'); oval(x, cx, cy, 12 * m, 27 * m, 0, 'rgb(255 190 110 / .75)'); for (let i = -2; i < 3; i++) line(x, 'rgb(110 10 20 / .5)', m, y => y.ellipse(cx, cy + i * 9 * m, 23 * m * Math.cos(i * 0.36), 3 * m, 0, 0, Math.PI)); box(x, cx - 10 * m, cy - 31 * m, 20 * m, 6 * m, 2 * m, '#1A0A10'); box(x, cx - 10 * m, cy + 25 * m, 20 * m, 6 * m, 2 * m, '#1A0A10'); }
      x.fillStyle = vertical(x, h, [0.725, '#F2BE80'], [0.82, '#D98E4C'], [1, '#8A4A22']); x.fillRect(0, h * 0.725, w, h); x.fillStyle = W(0.4); x.fillRect(0, h * 0.725, w, 2.5 * m);
      const rand = seeded(67);
      for (let i = 0; i < 20; i++) { const y = h * (0.74 + rand() * 0.26), a = rand() * w; line(x, 'rgb(130 66 24 / .3)', (0.8 + rand() * 1.2) * m, c => { c.moveTo(a, y); c.bezierCurveTo(a + 50 * m, y - 4 * m, a + 90 * m, y + 5 * m, a + (120 + rand() * 90) * m, y); }); }
      const nigiri = (px, y, z, a, b, strap) => { // rice under a slice of fish
        x.save(); x.translate(w * px, h * y); oval(x, 0, z * 0.42, z * 1.08, z * 0.16, 0, 'rgb(70 24 10 / .45)'); box(x, -z * 0.92, -z * 0.12, z * 1.84, z * 0.54, z * 0.25, '#FFFDF4'); for (let i = 0; i < 12; i++) oval(x, -z * 0.8 + i * z * 0.145, z * (0.16 + (i % 3) * 0.08), z * 0.08, z * 0.045, i, '#E8E0CC');
        x.beginPath(); x.moveTo(-z * 1.04, z * 0.14); x.bezierCurveTo(-z, -z * 0.48, -z * 0.4, -z * 0.58, 0, -z * 0.54); x.bezierCurveTo(z * 0.5, -z * 0.56, z, -z * 0.4, z * 1.06, z * 0.16); x.bezierCurveTo(z * 0.6, z * 0.02, -z * 0.5, -z * 0.02, -z * 1.04, z * 0.14); x.fillStyle = ramp(x, 0, -z * 0.55, 0, z * 0.15, [0, mix(a, '#FFFFFF', 0.35)], [1, a]); x.fill();
        x.save(); x.clip(); for (let i = -3; i < 5; i++) line(x, b, z * 0.055, c => { c.moveTo(i * z * 0.28, -z * 0.6); c.quadraticCurveTo(i * z * 0.28 - z * 0.16, -z * 0.2, i * z * 0.28 - z * 0.05, z * 0.2); }); x.restore();
        oval(x, -z * 0.42, -z * 0.38, z * 0.24, z * 0.06, -0.18, W(0.8)); if (strap) { x.fillStyle = '#12261C'; x.beginPath(); x.moveTo(-z * 0.14, -z * 0.55); x.lineTo(z * 0.14, -z * 0.55); x.lineTo(z * 0.14, z * 0.4); x.lineTo(-z * 0.14, z * 0.4); x.fill(); } x.restore();
      };
      box(x, w * 0.02, h * 0.757, w * 0.96, h * 0.032, 5 * m, '#7A3A1C'); box(x, w * 0.02, h * 0.75, w * 0.96, h * 0.03, 5 * m, '#B4642E'); x.fillStyle = '#5A2614'; for (const px of [0.1, 0.8]) x.fillRect(w * px, h * 0.787, w * 0.1, h * 0.022);
      nigiri(0.15, 0.744, 36 * m, '#FF7A3C', W(0.65), false); nigiri(0.37, 0.744, 36 * m, '#E0283C', 'rgb(255 170 170 / .5)', false); nigiri(0.59, 0.744, 36 * m, '#FFCB2E', 'rgb(255 240 160 / .5)', true);
      piece(x, w * 0.73, h * 0.711, 40 * m, roe, [[0, 0], [0, 1]], swatch('#FF6A12'));
      oval(x, w * 0.87, h * 0.978, 40 * m, 11 * m, 0, 'rgb(70 24 10 / .45)'); oval(x, w * 0.87, h * 0.97, 38 * m, 12 * m, 0, '#1E3C8C'); oval(x, w * 0.87, h * 0.967, 31 * m, 8.5 * m, 0, '#3A1408'); oval(x, w * 0.85, h * 0.965, 13 * m, 2 * m, -0.1, 'rgb(255 200 150 / .6)');
      for (const dy of [0, 9]) for (const [color, width, up] of [['rgb(70 24 10 / .4)', 6, -3], ['#C8202E', 5.5, 0], ['rgb(255 170 150 / .7)', 1.5, 1.5]]) line(x, color, width * m, c => { c.moveTo(w * 0.06, h * 0.965 + (dy - up) * m); c.lineTo(w * 0.62, h * 0.972 + (dy * 1.5 - up) * m); });
    },
    gummyhills(x, w, h, m) { // clear hills dusted with sugar, bears out for a walk
      x.fillStyle = vertical(x, h, [0, '#0E6A36'], [0.3, '#4BAF2A'], [0.6, '#B4DF3C'], [0.78, '#FBF58A']); x.fillRect(0, 0, w, h);
      glow(x, w * 0.5, h * 0.7, w * 0.75, [0, 'rgb(255 255 210 / .95)'], [0.25, 'rgb(255 250 160 / .55)'], [1, 'rgb(255 250 160 / 0)']);
      const rand = seeded(79);
      for (const [cx, cy, q] of [[0.07, 0.06, 24], [0.93, 0.15, 28], [0.13, 0.205, 16], [0.84, 0.025, 17]]) puffs(x, w * cx, h * cy, q * m, 'rgb(240 255 170 / .3)');
      const dome = (cx, base, rx, ry, color) => { // one gumdrop hill
        const px = w * cx, y = h * base, [l, f, e] = swatch(color, '#0A2030');
        x.save(); x.beginPath(); x.moveTo(px - rx, y); x.bezierCurveTo(px - rx, y - ry * 1.25, px + rx, y - ry * 1.25, px + rx, y); x.lineTo(px + rx, h); x.lineTo(px - rx, h); x.closePath(); x.fillStyle = ramp(x, 0, y - ry, 0, y + ry * 0.5, [0, l], [0.45, f], [1, mix(f, e, 0.55)]); x.fill(); x.clip();
        glow(x, px + rx * 0.35, y + ry * 0.1, rx * 0.8, [0, `${l}D0`], [1, `${l}00`]); oval(x, px - rx * 0.36, y - ry * 0.55, rx * 0.2, ry * 0.12, -0.6, W(0.75));
        for (let i = 0; i < 130; i++) { const a = rand() * 2 - 1, t = rand() ** 1.8, z = (0.9 + rand() * 1.5) * m; x.fillStyle = W(0.45 + rand() * 0.55); x.fillRect(px + a * rx, y - ry * 0.94 * (1 - a * a) ** 0.6 + t * ry * 0.9, z, z); }
        x.restore();
      };
      dome(0.2, 0.82, 92 * m, 108 * m, '#FF8C1C'); dome(0.82, 0.82, 100 * m, 122 * m, '#F4305A'); dome(0.5, 0.84, 84 * m, 74 * m, '#8B4BEB');
      dome(0.02, 0.93, 96 * m, 96 * m, '#62C53C'); dome(0.98, 0.94, 104 * m, 88 * m, '#2FA8F5');
      const bear = (px, y, z, color) => {
        const [l, f, e] = swatch(color, '#2A0A20'), body = [[-0.26, -1.52, 0.13], [0.26, -1.52, 0.13], [0, -1.24, 0.36], [0, -0.58, 0.46], [-0.42, -0.74, 0.17], [0.42, -0.74, 0.17], [-0.27, -0.14, 0.22], [0.27, -0.14, 0.22]];
        x.save(); x.translate(w * px, h * y); oval(x, z * 0.1, z * 0.06, z * 0.62, z * 0.1, 0, 'rgb(20 40 50 / .35)');
        for (const [dy, grow, fill] of [[0.035, 0.03, e], [0, 0, ramp(x, 0, -z * 1.6, 0, 0, [0, mix(f, l, 0.7)], [0.45, f], [1, mix(f, l, 0.45)])]]) for (const [a, b, q] of body) circle(x, a * z, (b + dy) * z, (q + grow) * z, fill);
        for (const [a, b, q] of body.slice(3)) { glow(x, a * z, (b + 0.05) * z, q * z, [0, `${l}C0`], [1, `${l}00`]); oval(x, (a - q * 0.4) * z, (b - q * 0.5) * z, q * 0.25 * z, q * 0.13 * z, -0.6, W(0.85)); }
        oval(x, 0, -1.13 * z, 0.15 * z, 0.11 * z, 0, l); oval(x, 0, -1.18 * z, 0.05 * z, 0.035 * z, 0, e); circle(x, -0.13 * z, -1.3 * z, 0.035 * z, e); circle(x, 0.13 * z, -1.3 * z, 0.035 * z, e); oval(x, -0.15 * z, -1.43 * z, 0.09 * z, 0.04 * z, -0.4, W(0.95)); x.restore();
      };
      bear(0.5, 0.768, 36 * m, '#22B4E8'); bear(0.33, 0.775, 26 * m, '#FF5FA6'); bear(0.655, 0.778, 28 * m, '#FFC21A');
      hills(x, w, h, h * 0.945, 2, '#FFFDF2', 3); for (let i = 0; i < 150; i++) { x.fillStyle = i % 3 ? 'rgb(190 210 220 / .7)' : '#FFFFFF'; x.fillRect(rand() * w, h * (0.94 + rand() * 0.06), 2 * m, 2 * m); }
      bear(0.07, 0.978, 50 * m, '#F4305A'); bear(0.345, 0.985, 44 * m, '#FFC21A'); bear(0.655, 0.982, 48 * m, '#2FC25A'); bear(0.94, 0.985, 56 * m, '#FF7A12');
    },
    pearls(x, w, h, m) { // inside a giant cup of taro milk tea
      x.fillStyle = vertical(x, h, [0, '#4B2A92'], [0.3, '#7E52C8'], [0.65, '#C39AF0'], [1, '#F0D2F5']); x.fillRect(0, 0, w, h);
      const rand = seeded(91);
      for (let i = 0; i < 9; i++) { // milk curling through the tea
        const a = w * (i / 8) + (rand() - 0.5) * 30 * m, y0 = h * (0.26 + rand() * 0.16), k = (rand() - 0.5) * 120 * m; line(x, `rgb(255 246 255 / ${0.12 + rand() * 0.16})`, (14 + rand() * 26) * m, y => { y.moveTo(a, y0); y.bezierCurveTo(a + k, y0 + h * 0.16, a - k, y0 + h * 0.3, a + k * 0.6, h * 0.82); });
      }
      glow(x, w * 0.5, -h * 0.02, w * 0.8, [0, 'rgb(236 200 255 / .5)'], [1, 'rgb(236 200 255 / 0)']);
      const straw = (x0, y0, x1, y1, q, color) => { // seen through the tea, pearls riding up inside
        x.save(); x.translate(x0, y0); x.rotate(Math.atan2(y1 - y0, x1 - x0)); const long = Math.hypot(x1 - x0, y1 - y0);
        x.beginPath(); x.rect(0, -q, long, q * 2); x.clip(); x.fillStyle = '#FFF6FF'; x.fillRect(0, -q, long, q * 2); for (let i = -1; i < long / q / 2; i++) poly(x, [[i * q * 2.4, -q], [i * q * 2.4 + q * 1.2, -q], [i * q * 2.4 + q * 2.2, q], [i * q * 2.4 + q, q]], color);
        x.fillStyle = ramp(x, 0, -q, 0, q, [0, 'rgb(60 10 80 / .35)'], [0.3, W(0.45)], [0.5, W(0)], [1, 'rgb(60 10 80 / .5)']); x.fillRect(0, -q, long, q * 2); x.restore();
      };
      straw(w * 0.02, -20 * m, w * 0.16, h * 0.96, 17 * m, '#FF5FA6'); straw(w * 1.02, -20 * m, w * 0.86, h * 0.94, 17 * m, '#2CC9B4');
      const pearl = (px, py, q) => { circle(x, px, py + q * 0.12, q * 1.06, 'rgb(50 14 80 / .35)'); ball(x, px, py, q, [0, '#8A5470'], [0.3, '#4A1E36'], [0.75, '#210A1C'], [1, '#12040F']); x.beginPath(); x.arc(px, py, q * 0.82, 0.4, 1.9); x.strokeStyle = 'rgb(214 160 255 / .6)'; x.lineWidth = q * 0.1; x.lineCap = 'round'; x.stroke(); oval(x, px - q * 0.36, py - q * 0.42, q * 0.26, q * 0.15, -0.7, W(0.95)); circle(x, px - q * 0.62, py - q * 0.08, q * 0.06, W(0.8)); };
      for (let row = 0; row < 5; row++) for (let i = 0; i < 9 - (row % 2); i++) { const q = (19 + row * 3.4) * m, pile = Math.cos((i / 8 - 0.5) * 2.4) * -16 * m; pearl(w * ((i + (row % 2) * 0.5) / 8) + (rand() - 0.5) * 10 * m, h * (0.825 + row * 0.042) - pile * 0.6 + (rand() - 0.5) * 8 * m, q); }
      for (const [a, b, q] of [[0.05, 0.63, 13], [0.95, 0.55, 15], [0.9, 0.72, 12], [0.07, 0.4, 11], [0.94, 0.24, 12], [0.22, 0.79, 14], [0.7, 0.775, 13]]) pearl(w * a, h * b, q * m);
      for (let i = 0; i < 26; i++) { const q = (2 + rand() * 5) * m, a = rand() * w, b = h * rand() * 0.8; circle(x, a, b, q, W(0.16)); circle(x, a - q * 0.3, b - q * 0.3, q * 0.25, W(0.7)); }
    },
    boulevard(x, w, h, m) { // patisseries at dusk, macarons for balloons
      x.fillStyle = vertical(x, h, [0, '#8C2A5C'], [0.25, '#D9536C'], [0.55, '#FF9E78'], [0.78, '#FFE0A8']); x.fillRect(0, 0, w, h);
      glow(x, w * 0.5, h * 0.74, w * 0.7, [0, 'rgb(255 236 190 / .95)'], [1, 'rgb(255 220 170 / 0)']);
      const mac = (cx, cy, q, color) => { const [l, f, e] = swatch(color, '#3A1030'); box(x, cx - q * 0.95, cy - q * 0.14, q * 1.9, q * 0.28, q * 0.12, '#FFF6E6'); x.beginPath(); x.ellipse(cx, cy - q * 0.1, q, q * 0.62, 0, Math.PI, 0); x.fillStyle = ramp(x, 0, cy - q * 0.7, 0, cy, [0, mix(f, '#FFFFFF', 0.4)], [1, f]); x.fill(); x.beginPath(); x.ellipse(cx, cy + q * 0.1, q, q * 0.55, 0, 0, Math.PI); x.fillStyle = ramp(x, 0, cy, 0, cy + q * 0.6, [0, f], [1, mix(f, e, 0.5)]); x.fill(); for (let i = 0; i < 12; i++) for (const d of [-0.12, 0.12]) circle(x, cx + (i / 11 - 0.5) * q * 1.88, cy + d * q, q * 0.085, mix(f, l, 0.5)); oval(x, cx - q * 0.4, cy - q * 0.46, q * 0.28, q * 0.08, -0.35, W(0.85)); };
      const balloon = (px, py, q, color) => { const cx = w * px, cy = h * py; line(x, 'rgb(60 30 40 / .7)', m, y => { for (const d of [-0.6, 0.6]) { y.moveTo(cx + d * q, cy + q * 0.4); y.lineTo(cx + d * q * 0.35, cy + q * 1.3); } }); box(x, cx - q * 0.32, cy + q * 1.28, q * 0.64, q * 0.4, q * 0.1, '#8A4A22'); mac(cx, cy, q, color); };
      balloon(0.13, 0.06, 32 * m, '#8FD05A'); balloon(0.89, 0.12, 25 * m, '#FFC93B'); balloon(0.06, 0.2, 15 * m, '#A98BF0'); balloon(0.8, 0.025, 13 * m, '#5FB8F0');
      const rand = seeded(131), ground = h * 0.915;
      const house = (a, wide, tall, wall, roof, awn) => {
        const top = ground - tall; x.fillStyle = wall; x.fillRect(a, top, wide, tall); poly(x, [[a - 3 * m, top], [a + wide * 0.09, top - tall * 0.24], [a + wide * 0.91, top - tall * 0.24], [a + wide + 3 * m, top]], roof); x.fillStyle = W(0.6); x.fillRect(a - 3 * m, top - 2 * m, wide + 6 * m, 4 * m);
        const n = Math.max(2, Math.round(wide / (24 * m))); for (let i = 0; i < n; i++) { const cx = a + wide * (i + 0.5) / n; box(x, cx - 5 * m, top - tall * 0.17, 10 * m, tall * 0.13, [5 * m, 5 * m, 0, 0], '#FFE7A0'); for (let r = 0; r < 2; r++) { const y = top + tall * (0.1 + r * 0.25); box(x, cx - 7 * m, y, 14 * m, tall * 0.17, [4 * m, 4 * m, 0, 0], W(0.85)); box(x, cx - 5 * m, y + 2 * m, 10 * m, tall * 0.17 - 3 * m, [3 * m, 3 * m, 0, 0], rand() < 0.7 ? '#FFD36A' : '#6FA6B8'); } }
        const y = top + tall * 0.64; box(x, a + wide * 0.1, y + 6 * m, wide * 0.8, tall * 0.36 - 6 * m, 0, '#5A2A3A'); x.fillStyle = '#FFD98A'; x.fillRect(a + wide * 0.15, y + 10 * m, wide * 0.42, tall * 0.36 - 18 * m); const u = wide * 0.92 / 7; for (let i = 0; i < 7; i++) { x.fillStyle = i % 2 ? '#FFF8EE' : awn; x.beginPath(); x.moveTo(a + wide * 0.08 + i * u * 0.96, y - 3 * m); x.lineTo(a + wide * 0.08 + (i + 1) * u * 0.96, y - 3 * m); x.lineTo(a + wide * 0.04 + (i + 1) * u, y + 13 * m); x.arc(a + wide * 0.04 + (i + 0.5) * u, y + 13 * m, u / 2, 0, Math.PI); x.fill(); }
      };
      house(-14 * m, 88 * m, 150 * m, '#F7B7A8', '#5B6E94', '#E8506E'); house(w * 0.19, 74 * m, 112 * m, '#FFE2B4', '#6A5B8A', '#2FA8A0'); house(w * 0.385, 88 * m, 128 * m, '#BFE0CC', '#4E6A8A', '#F28A3C'); house(w * 0.61, 72 * m, 108 * m, '#F9C6D6', '#5B5E94', '#8B5BE0'); house(w * 0.79, 96 * m, 146 * m, '#FFD9A0', '#4E5F86', '#E8506E');
      x.fillStyle = vertical(x, h, [0.91, '#C79AA0'], [1, '#6A4668']); x.fillRect(0, ground, w, h); for (let r = 0; r < 5; r++) for (let i = -1; i < 12; i++) box(x, (i + (r % 2) / 2) * w / 11 + 2 * m, ground + (3 + r * 15) * m, w / 11 - 4 * m, 11 * m, 4 * m, W(0.1 + (i + r) % 3 * 0.05));
      const tower = (px, y, q, seed) => { const colors = ['#FF6F9C', '#FFC93B', '#8FD05A', '#5FB8F0', '#A98BF0', '#FF8A5C']; for (let r = 0; r < 4; r++) for (let i = 0; i < 4 - r; i++) mac(w * px + (i - (3 - r) / 2) * q * 1.75, h * y - r * q * 1.05, q, colors[(r * 2 + i + seed) % 6]); };
      tower(0.13, 0.975, 17 * m, 0); tower(0.87, 0.98, 18 * m, 3); mac(w * 0.5, h * 0.965, 24 * m, '#FF6F9C'); mac(w * 0.38, h * 0.985, 17 * m, '#8FD05A'); mac(w * 0.62, h * 0.982, 17 * m, '#5FB8F0');
    },
    breakfast(x, w, h, m) { // sun through the kitchen window, a table laid
      x.fillStyle = vertical(x, h, [0, '#D9541E'], [0.5, '#FF9A33'], [0.8, '#FFC45A']); x.fillRect(0, 0, w, h);
      x.save(); x.beginPath(); x.roundRect(w * 0.1, -20 * m, w * 0.8, h * 0.7, 12 * m); x.clip(); x.fillStyle = vertical(x, h, [0, '#1F78C8'], [0.3, '#58B4EE'], [0.7, '#FFF0C0']); x.fillRect(0, 0, w, h); glow(x, w * 0.24, h * 0.21, 84 * m, [0, 'rgb(255 252 220 / 1)'], [0.2, 'rgb(255 240 150 / .7)'], [1, 'rgb(255 240 150 / 0)']); hills(x, w, h, h * 0.62, 2, '#7CC86A', 2); hills(x, w, h, h * 0.68, 3, '#4DA85A', 5); x.restore();
      x.strokeStyle = '#FFF6E4'; x.lineWidth = 9 * m; x.beginPath(); x.roundRect(w * 0.1, -20 * m, w * 0.8, h * 0.7, 12 * m); x.stroke(); x.fillStyle = 'rgb(255 246 228 / .5)'; x.fillRect(w * 0.5 - 3 * m, 0, 6 * m, h * 0.7);
      poly(x, [[w * 0.1, h * 0.1], [w * 0.55, h * 0.1], [w * 1.1, h * 0.9], [w * 0.2, h * 0.9]], 'rgb(255 250 200 / .16)');
      const curtain = side => { x.save(); if (side) { x.translate(w, 0); x.scale(-1, 1); } x.beginPath(); x.moveTo(-5, 0); x.lineTo(w * 0.3, 0); x.quadraticCurveTo(w * 0.25, h * 0.2, w * 0.06, h * 0.34); x.quadraticCurveTo(w * 0.1, h * 0.5, w * 0.09, h * 0.7); x.lineTo(-5, h * 0.7); x.closePath(); x.fillStyle = ramp(x, 0, 0, w * 0.3, 0, [0, '#E08A12'], [0.25, '#FFC83A'], [0.45, '#EE9E1C'], [0.7, '#FFD24E'], [1, '#E8961A']); x.fill(); x.clip(); for (let i = 0; i < 80; i++) circle(x, ((i % 8) + (Math.floor(i / 8) % 2) / 2) * w * 0.04, Math.floor(i / 8) * h * 0.055 + h * 0.02, 2.6 * m, W(0.65)); x.restore(); };
      curtain(0); curtain(1); x.fillStyle = '#8A3A1C'; x.fillRect(0, 0, w, 8 * m); x.fillStyle = W(0.4); x.fillRect(0, 1.5 * m, w, 2 * m);
      const T = h * 0.725, n = 12; x.fillStyle = '#FFF9EE'; x.fillRect(0, T, w, h); // gingham in perspective
      for (let i = -n; i < n; i += 2) poly(x, [[w / 2 + i * w * 0.075, T], [w / 2 + (i + 1) * w * 0.075, T], [w / 2 + (i + 1) * w * 0.15, h], [w / 2 + i * w * 0.15, h]], 'rgb(224 40 60 / .5)');
      x.fillStyle = 'rgb(224 40 60 / .5)'; for (let i = 0; i < 8; i += 2) { const y = t => T + (h - T) * (t / 8) ** 1.35; x.fillRect(0, y(i), w, y(i + 1) - y(i)); } x.fillStyle = 'rgb(120 20 30 / .2)'; x.fillRect(0, T, w, 5 * m);
      const plate = (cx, cy, q) => { oval(x, cx, cy + q * 0.1, q * 1.04, q * 0.3, 0, 'rgb(90 20 30 / .35)'); oval(x, cx, cy, q, q * 0.28, 0, '#FFFFFF'); oval(x, cx, cy, q * 0.76, q * 0.2, 0, '#DCEBF5'); };
      const cx = w * 0.5, cy = h * 0.778; plate(cx, cy, 104 * m);
      for (let i = 0; i < 4; i++) { const y = cy - (4 + i * 15) * m, q = (76 - i * 2) * m; box(x, cx - q, y - 13 * m, q * 2, 15 * m, 7 * m, '#9A5216'); box(x, cx - q, y - 14 * m, q * 2, 12 * m, 6 * m, i % 2 ? '#F0A840' : '#E89A32'); for (let k = 0; k < 9; k++) box(x, cx - q * 0.92 + k * q * 0.207, y - 12 * m, q * 0.13, 8 * m, 2 * m, 'rgb(122 60 12 / .5)'); }
      const top = cy - 66 * m; oval(x, cx, top, 72 * m, 15 * m, 0, '#F7BC58'); x.beginPath(); x.ellipse(cx, top, 60 * m, 11 * m, 0, Math.PI, 0); for (const [a, d] of [[46, 34], [22, 12], [-8, 44], [-34, 20], [-56, 30]]) { x.lineTo(cx + (a + 9) * m, top + 6 * m); x.lineTo(cx + (a + 9) * m, top + d * m); x.arc(cx + a * m, top + d * m, 9 * m, 0, Math.PI); x.lineTo(cx + (a - 9) * m, top + 8 * m); } x.closePath(); x.fillStyle = ramp(x, 0, top - 10 * m, 0, top + 50 * m, [0, '#E8701A'], [0.5, '#B8400E'], [1, '#8A2A0A']); x.fill(); line(x, W(0.75), 3 * m, y => { y.moveTo(cx - 40 * m, top - 3 * m); y.quadraticCurveTo(cx - 20 * m, top - 8 * m, cx, top - 7 * m); });
      poly(x, [[cx - 14 * m, top - 6 * m], [cx + 3 * m, top - 13 * m], [cx + 20 * m, top - 7 * m], [cx + 3 * m, top]], '#FFF3A0'); poly(x, [[cx - 14 * m, top - 6 * m], [cx + 3 * m, top], [cx + 3 * m, top + 7 * m], [cx - 14 * m, top + m]], '#FFD94A'); poly(x, [[cx + 3 * m, top], [cx + 20 * m, top - 7 * m], [cx + 20 * m, top], [cx + 3 * m, top + 7 * m]], '#F2BE2A');
      const glass = (px, y, q, tall, color) => { const a = w * px, b = h * y; oval(x, a, b, q * 1.15, q * 0.3, 0, 'rgb(90 20 30 / .3)'); poly(x, [[a - q, b - tall], [a + q, b - tall], [a + q * 0.8, b], [a - q * 0.8, b]], W(0.45)); poly(x, [[a - q * 0.86, b - tall * 0.78], [a + q * 0.86, b - tall * 0.78], [a + q * 0.72, b - 3 * m], [a - q * 0.72, b - 3 * m]], color); oval(x, a, b - tall * 0.78, q * 0.86, q * 0.2, 0, mix(color, '#FFFFFF', 0.45)); oval(x, a, b - tall, q, q * 0.22, 0, W(0.4)); x.fillStyle = W(0.7); x.fillRect(a - q * 0.6, b - tall * 0.7, q * 0.16, tall * 0.55); };
      glass(0.11, 0.785, 24 * m, 84 * m, '#FF9418'); glass(0.89, 0.787, 24 * m, 76 * m, '#FFFFFF');
      for (const [a, b] of [[0.08, 0.972], [0.13, 0.984], [0.18, 0.97], [0.62, 0.985], [0.68, 0.97], [0.93, 0.98]]) { ball(x, w * a, h * b, 11 * m, [0, '#FF9AA8'], [0.5, '#F0283C'], [1, '#9A0A20']); circle(x, w * a - 3 * m, h * b - 4 * m, 2 * m, '#FFFFFF'); }
    },
    cinema(x, w, h, m) { // lights down, the screen glows
      x.fillStyle = vertical(x, h, [0, '#22040F'], [0.4, '#6A0E22'], [0.8, '#3A0616']); x.fillRect(0, 0, w, h);
      x.fillStyle = vertical(x, h, [0.18, '#FFF2C4'], [0.45, '#FFC36A'], [0.78, '#FF7A5A']); x.fillRect(w * 0.1, h * 0.19, w * 0.8, h * 0.6);
      glow(x, w * 0.5, h * 0.5, w * 0.95, [0, 'rgb(255 214 140 / .8)'], [1, 'rgb(255 140 90 / 0)']);
      for (const side of [0, 1]) { // velvet
        x.save(); if (side) { x.translate(w, 0); x.scale(-1, 1); } x.beginPath(); x.moveTo(0, 0); x.lineTo(w * 0.3, 0); x.quadraticCurveTo(w * 0.24, h * 0.3, w * 0.055, h * 0.5); x.quadraticCurveTo(w * 0.09, h * 0.66, w * 0.11, h * 0.86); x.lineTo(0, h * 0.86); x.closePath(); x.save(); x.clip();
        for (let i = 0; i < 9; i++) { x.fillStyle = ramp(x, i * w * 0.035, 0, (i + 1) * w * 0.035, 0, [0, '#5A0418'], [0.45, '#E8203E'], [0.6, '#C2142E'], [1, '#5A0418']); x.fillRect(i * w * 0.035, 0, w * 0.035 + 1, h); } x.fillStyle = vertical(x, h, [0, 'rgb(20 0 10 / .55)'], [0.3, 'rgb(20 0 10 / 0)']); x.fillRect(0, 0, w, h); x.restore();
        line(x, '#FFC93B', 7 * m, y => { y.moveTo(0, h * 0.505); y.lineTo(w * 0.06, h * 0.5); }); x.restore();
      }
      const n = 7, q = w / n; for (let i = 0; i < n; i++) { // swags along the top, gold fringe
        const g = ramp(x, i * q, 0, (i + 1) * q, 0, [0, '#4A0414'], [0.5, '#A80F2A'], [1, '#4A0414']); x.beginPath(); x.moveTo(i * q, 0); x.lineTo(i * q, h * 0.05); x.quadraticCurveTo((i + 0.5) * q, h * 0.105, (i + 1) * q, h * 0.05); x.lineTo((i + 1) * q, 0); x.closePath(); x.fillStyle = g; x.fill(); line(x, '#FFC93B', 3.5 * m, y => { y.moveTo(i * q, h * 0.05); y.quadraticCurveTo((i + 0.5) * q, h * 0.105, (i + 1) * q, h * 0.05); }); circle(x, i * q, h * 0.052, 5 * m, '#FFE08A');
      }
      const rand = seeded(137);
      for (let row = 0; row < 3; row++) { // seats and heads against the light
        const y = h * (0.75 + row * 0.095), z = (36 + row * 13) * m, count = Math.ceil(w / z / 1.12) + 1, dark = ['#3A0A1C', '#2A0614', '#1A020C'][row];
        for (let i = 0; i < count; i++) { const cx = (i + (row % 2) / 2) * z * 1.12, d = ['#7A1024', '#5E0A1C', '#420514'][row]; if (rand() < 0.62) { circle(x, cx, y - z * 0.24, z * 0.25, dark); if (rand() < 0.4) { circle(x, cx - z * 0.18, y - z * 0.44, z * 0.11, dark); circle(x, cx + z * 0.18, y - z * 0.44, z * 0.11, dark); } } box(x, cx - z * 0.5, y, z, h, [z * 0.26, z * 0.26, 0, 0], d); line(x, 'rgb(255 150 110 / .55)', 2 * m, c => { c.moveTo(cx - z * 0.46, y + z * 0.2); c.quadraticCurveTo(cx - z * 0.44, y + m, cx - z * 0.2, y + m); c.lineTo(cx + z * 0.2, y + m); c.quadraticCurveTo(cx + z * 0.44, y + m, cx + z * 0.46, y + z * 0.2); }); }
      }
      piece(x, w * -0.02, h * 0.715, 46 * m, popcorn, [[0, 0], [0, 1], [1, 0], [1, 1], [2, 0], [2, 1]], BRIGHT[2], -0.06); piece(x, w * 0.79, h * 0.708, 46 * m, popcorn, [[0, 0], [0, 1], [1, 0], [1, 1], [2, 0], [2, 1]], BRIGHT[4], 0.07);
      const kernel = (px, py, z) => { const t = rand() * 6; for (const [dy, fill] of [[0.2, '#D9922E'], [0, '#FFF8E4']]) for (let i = 0; i < 4; i++) circle(x, px + Math.cos(t + i * 1.57) * z * 0.5, py + Math.sin(t + i * 1.57) * z * 0.45 + dy * z, z * (0.5 + (i % 2) * 0.1), fill); oval(x, px, py + z * 0.1, z * 0.4, z * 0.24, t, '#FFD25E'); };
      for (const [a, b, z] of [[0.31, 0.71, 8], [0.4, 0.735, 7], [0.27, 0.755, 7], [0.7, 0.72, 8], [0.62, 0.74, 7], [0.36, 0.972, 11], [0.45, 0.985, 10], [0.66, 0.975, 11], [0.04, 0.14, 7], [0.95, 0.165, 8], [0.18, 0.17, 6]]) kernel(w * a, h * b, z * m);
    },
    donuts(x, w, h, m) { // doughnuts for planets
      x.fillStyle = vertical(x, h, [0, '#050F3A'], [0.45, '#0B3F8A'], [0.75, '#1FA0C0'], [1, '#0A2A6A']); x.fillRect(0, 0, w, h);
      x.save(); x.translate(w * 0.5, h * 0.42); x.rotate(-0.5); for (const [a, b, c1] of [[0.9, 0.24, 'rgb(120 200 255 / .32)'], [0.62, 0.13, 'rgb(255 190 240 / .38)']]) { x.scale(1, b); glow(x, 0, 0, w * a, [0, c1], [1, 'rgb(120 160 255 / 0)']); x.scale(1, 1 / b); } x.restore();
      const rand = seeded(139), sugar = ['#FFFFFF', '#FFE27A', '#8FF0FF', '#FFB0DC'];
      for (let i = 0; i < 120; i++) circle(x, rand() * w, rand() * h * 0.85, (0.5 + rand() ** 3 * 2) * m, `${sugar[i % 4]}${i % 3 ? '90' : 'F0'}`);
      const ring = (px, py, R, tilt, turn, color, sprinkle) => { // a doughnut seen at an angle
        const [l, f, e] = swatch(color, '#1A0A40'); x.save(); x.translate(w * px, h * py); x.rotate(turn); x.scale(1, tilt);
        const hole = (q, fill) => { x.beginPath(); x.arc(0, 0, R * q, 0, 7); x.arc(0, 0, R * 0.32, 0, 7, true); x.fillStyle = fill; x.fill('evenodd'); };
        x.save(); x.translate(0, R * 0.2 / tilt); hole(1, '#8A4A14'); x.restore(); x.save(); x.translate(0, R * 0.1 / tilt); hole(1, '#D9924A'); x.restore(); hole(1, '#F2B868');
        x.beginPath(); for (let i = 0; i <= 90; i++) { const a = i / 90 * TAU, q = R * (0.93 + Math.sin(a * 7) * 0.035 + Math.sin(a * 11 + 1) * 0.02); x.lineTo(Math.cos(a) * q, Math.sin(a) * q); } x.closePath(); x.moveTo(R * 0.36, 0); x.arc(0, 0, R * 0.36, 0, 7, true); const g = x.createRadialGradient(0, 0, R * 0.34, 0, 0, R * 0.95); g.addColorStop(0, mix(f, e, 0.6)); g.addColorStop(0.3, f); g.addColorStop(0.52, mix(f, l, 0.75)); g.addColorStop(0.75, f); g.addColorStop(1, mix(f, e, 0.35)); x.fillStyle = g; x.fill('evenodd');
        const q = seeded(Math.round(R * 7) + 1); if (sprinkle) for (let i = 0; i < 34; i++) { const a = q() * TAU, d = R * (0.46 + q() * 0.38), t = q() * 3; line(x, ['#FFFFFF', '#FFE03B', '#5BE0FF', '#7BE05B', '#FF5C9A'][i % 5], R * 0.05, y => { y.moveTo(Math.cos(a) * d, Math.sin(a) * d); y.lineTo(Math.cos(a) * d + Math.cos(t) * R * 0.08, Math.sin(a) * d + Math.sin(t) * R * 0.08); }); }
        line(x, W(0.9), R * 0.07, y => y.arc(0, 0, R * 0.72, Math.PI * 1.1, Math.PI * 1.36)); line(x, W(0.9), R * 0.06, y => y.arc(0, 0, R * 0.72, Math.PI * 1.46, Math.PI * 1.48)); x.restore();
      };
      glow(x, w * 0.5, h * 0.88, w * 0.95, [0, 'rgb(255 150 210 / .7)'], [1, 'rgb(255 150 210 / 0)']);
      ring(0.12, 0.075, 42 * m, 0.62, -0.4, '#8B4BEB', true); ring(0.9, 0.16, 30 * m, 0.7, 0.5, '#FFB01F', false); ring(0.88, 0.025, 15 * m, 0.55, -0.3, '#3FD08A', false); ring(0.09, 0.72, 34 * m, 0.55, 0.35, '#2FC4F5', false); ring(0.92, 0.715, 27 * m, 0.7, -0.6, '#7BE05B', true);
      ring(0.5, 0.885, 225 * m, 0.55, 0, '#FF5FA6', true);
    },
    canes(x, w, h, m) { // a wood of candy canes, snow of sugar, fairy lights
      x.fillStyle = vertical(x, h, [0, '#3A0A4A'], [0.3, '#8E1C78'], [0.62, '#EE5AA8'], [0.84, '#FFD6EA']); x.fillRect(0, 0, w, h);
      glow(x, w * 0.5, h * 0.72, w * 0.8, [0, 'rgb(255 240 230 / .85)'], [1, 'rgb(255 200 230 / 0)']);
      const rand = seeded(149); for (let i = 0; i < 60; i++) circle(x, rand() * w, rand() * h * 0.7, (0.6 + rand() * 1.4) * m, W(0.25 + rand() * 0.6));
      for (let i = 0; i < 14; i++) { const px = w * (i / 13) + (rand() - 0.5) * 12 * m, t = (90 + rand() * 80) * m; for (let k = 0; k < 4; k++) { const y = h * 0.83 - t * k * 0.2, z = t * (0.3 - k * 0.055); poly(x, [[px - z, y], [px, y - t * 0.36], [px + z, y]], i % 2 ? '#B63A9A' : '#A02C8C'); } }
      const cane = (px, y, tall, q, flip, a, b) => { // stripes run round the stem and over the hook
        x.save(); x.translate(w * px, h * y); x.scale(flip, 1); const R = q * 2.3, path = () => { x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -tall); x.arc(R, -tall, R, Math.PI, Math.PI * 2.08); };
        x.lineCap = 'round'; for (const [width, color] of [[q * 2.3, mix(a, '#200010', 0.55)], [q * 2, '#FFFDF8']]) { path(); x.strokeStyle = color; x.lineWidth = width; x.stroke(); }
        const N = Math.floor(tall / q / 1.9); for (let i = 0; i < N; i++) { const t = -i * q * 1.9 - q * 0.5; poly(x, [[-q, t], [q, t - q * 1.1], [q, t - q * 2.05], [-q, t - q * 0.95]], a); if (b) poly(x, [[-q, t - q * 1.25], [q, t - q * 2.35], [q, t - q * 2.55], [-q, t - q * 1.45]], b); }
        for (let i = 0; i < 5; i++) { const t = Math.PI * (1.02 + i * 0.215), p = (z, d) => [R + Math.cos(t + d) * (R + z), -tall + Math.sin(t + d) * (R + z)]; poly(x, [p(-q, 0.12), p(q, 0), p(q, 0.34), p(-q, 0.46)], a); }
        path(); x.save(); x.translate(-q * 0.42, 0); x.strokeStyle = W(0.6); x.lineWidth = q * 0.32; x.stroke(); x.restore(); x.translate(q * 0.62, 0); path(); x.strokeStyle = 'rgb(80 0 40 / .2)'; x.lineWidth = q * 0.5; x.stroke(); x.restore();
      };
      cane(0.2, 0.93, 104 * m, 9 * m, 1, '#F0304A'); cane(0.8, 0.93, 112 * m, 9 * m, -1, '#F0304A'); cane(0.41, 0.92, 74 * m, 7 * m, -1, '#19B07A'); cane(0.6, 0.92, 80 * m, 7 * m, 1, '#19B07A');
      hills(x, w, h, h * 0.935, 2, '#FFE0F0', 2); cane(0.05, 1.0, 190 * m, 14 * m, 1, '#F0304A', '#19B07A'); cane(0.96, 1.0, 206 * m, 14 * m, -1, '#F0304A', '#19B07A'); hills(x, w, h, h * 0.97, 3, '#FFFFFF', 5);
      piece(x, w * 0.24, h * 0.935, 40 * m, mint, [[0, 0]], BRIGHT[5], -0.15); piece(x, w * 0.45, h * 0.95, 44 * m, mint, [[0, 0]], BRIGHT[0], 0.1); piece(x, w * 0.67, h * 0.935, 38 * m, mint, [[0, 0]], BRIGHT[2], 0.2);
      for (const [y0, sag, count, seed] of [[0.005, 0.045, 9, 0], [0.03, 0.075, 8, 2]]) { const yAt = p => h * (y0 + sag * 4 * p * (1 - p)); line(x, '#2A0638', 1.6 * m, y => { for (let i = 0; i <= 30; i++) y.lineTo(w * i / 30, yAt(i / 30)); }); for (let i = 0; i < count; i++) { const p = (i + 0.5) / count, color = ['#FF4F5E', '#FFD84A', '#5BE0A0', '#5BC8FF', '#FF8AD0'][(i + seed) % 5]; glow(x, w * p, yAt(p) + 7 * m, 22 * m, [0, `${color}B0`], [1, `${color}00`]); oval(x, w * p, yAt(p) + 7 * m, 4.4 * m, 6.4 * m, 0, color); circle(x, w * p - 1.5 * m, yAt(p) + 5 * m, 1.4 * m, '#FFFFFF'); } }
    },
    steamers(x, w, h, m) { // a dim sum kitchen, bamboo towers and rolling steam
      x.fillStyle = vertical(x, h, [0, '#0A3A4A'], [0.4, '#157A80'], [0.8, '#4CC0A8']); x.fillRect(0, 0, w, h);
      const u = 30 * m, rand = seeded(151); for (let r = 0; r * u * 0.6 < h * 0.84; r++) for (let c = -1; c * u < w; c++) { const y = r * u * 0.6, a = (c + (r % 2) / 2) * u, q = rand(); box(x, a + m, y + m, u - 2 * m, u * 0.6 - 2 * m, 3 * m, q < 0.12 ? W(0.14) : q < 0.3 ? 'rgb(0 30 50 / .2)' : W(0.045)); x.fillStyle = W(0.1); x.fillRect(a + 3 * m, y + 2.5 * m, u - 6 * m, 1.3 * m); }
      glow(x, w * 0.5, h * 0.55, w * 0.95, [0, 'rgb(255 226 150 / .75)'], [1, 'rgb(255 226 150 / 0)']);
      for (const [px, long] of [[0.12, 0.075], [0.88, 0.1]]) { const cx = w * px, y = h * long; line(x, '#052028', 2 * m, c => { c.moveTo(cx, 0); c.lineTo(cx, y); }); poly(x, [[cx - 30 * m, y + 24 * m], [cx + 30 * m, y + 24 * m], [cx + 150 * m, h * 0.7], [cx - 150 * m, h * 0.7]], 'rgb(255 236 160 / .1)'); glow(x, cx, y + 26 * m, 70 * m, [0, 'rgb(255 240 180 / .85)'], [1, 'rgb(255 220 140 / 0)']); x.beginPath(); x.moveTo(cx - 32 * m, y + 24 * m); x.quadraticCurveTo(cx - 28 * m, y, cx, y - 4 * m); x.quadraticCurveTo(cx + 28 * m, y, cx + 32 * m, y + 24 * m); x.closePath(); x.fillStyle = ramp(x, cx - 32 * m, 0, cx + 32 * m, 0, [0, '#8A1422'], [0.35, '#FF5A4A'], [1, '#7A0E1E']); x.fill(); oval(x, cx, y + 24 * m, 32 * m, 6 * m, 0, '#FFF6C8'); }
      x.fillStyle = vertical(x, h, [0.75, '#C2703A'], [0.8, '#8A4420'], [1, '#4A2010']); x.fillRect(0, h * 0.755, w, h); x.fillStyle = 'rgb(255 220 160 / .6)'; x.fillRect(0, h * 0.755, w, 3 * m);
      const basket = (px, y, q, tall, levels, open) => { // y is the foot
        const cx = w * px; let b = h * y; oval(x, cx, b, q * 1.12, q * 0.26, 0, 'rgb(30 8 4 / .45)');
        for (let i = 0; i < levels; i++) { x.beginPath(); x.moveTo(cx - q, b - tall); x.lineTo(cx - q, b); x.ellipse(cx, b, q, q * 0.22, 0, Math.PI, 0, true); x.lineTo(cx + q, b - tall); x.closePath(); x.fillStyle = ramp(x, cx - q, 0, cx + q, 0, [0, '#8A5220'], [0.25, '#F5C67E'], [0.6, '#D99A4C'], [1, '#6E3E16']); x.fill(); for (const d of [0.12, 0.84]) line(x, 'rgb(110 58 18 / .65)', 1.8 * m, c => c.ellipse(cx, b - tall * d, q, q * 0.22, 0, 0, Math.PI)); for (let k = 0; k < 7; k++) line(x, 'rgb(110 58 18 / .28)', 1.2 * m, c => { const a = 0.35 + k * 0.41; c.moveTo(cx + Math.cos(a) * q, b - tall * 0.8 + Math.sin(a) * q * 0.22); c.lineTo(cx + Math.cos(a) * q, b - tall * 0.16 + Math.sin(a) * q * 0.22); }); b -= tall; oval(x, cx, b, q, q * 0.22, 0, '#F9D79A'); oval(x, cx, b, q * 0.9, q * 0.18, 0, '#7A4418'); }
        if (open) open.forEach((color, i) => { const [l, f, e] = swatch(color, '#2A1020'), a = cx + (i - (open.length - 1) / 2) * q * 0.56, z = q * 0.32, y0 = b - z * 0.2; x.beginPath(); x.ellipse(a, y0, z, z * 0.72, 0, 0, 7); const g = x.createRadialGradient(a - z * 0.3, y0 - z * 0.4, z * 0.1, a, y0, z); g.addColorStop(0, mix(l, '#FFFFFF', 0.6)); g.addColorStop(0.5, f); g.addColorStop(1, mix(f, e, 0.5)); x.fillStyle = g; x.fill(); for (let k = -3; k < 4; k++) line(x, `${e}80`, z * 0.05, c => { c.moveTo(a, y0 - z * 0.62); c.quadraticCurveTo(a + k * z * 0.24, y0 - z * 0.4, a + k * z * 0.28, y0 + z * 0.1); }); circle(x, a, y0 - z * 0.64, z * 0.13, l); });
        else { x.beginPath(); x.ellipse(cx, b, q * 1.02, q * 0.42, 0, Math.PI, 0); x.ellipse(cx, b, q * 1.02, q * 0.22, 0, 0, Math.PI); x.fillStyle = ramp(x, cx - q, 0, cx + q, 0, [0, '#A8692C'], [0.35, '#FFDDA0'], [1, '#8A5220']); x.fill(); box(x, cx - q * 0.12, b - q * 0.52, q * 0.24, q * 0.14, q * 0.06, '#7A4418'); }
      };
      basket(0.13, 0.825, 54 * m, 22 * m, 3, null); basket(0.88, 0.825, 56 * m, 22 * m, 4, null); basket(0.5, 0.82, 86 * m, 28 * m, 1, ['#FF7DAE', '#FFC93B', '#62C53C']); basket(0.12, 0.995, 54 * m, 22 * m, 1, ['#8B5BEB', '#FF8C1C']); basket(0.9, 0.995, 52 * m, 22 * m, 1, ['#2FA8F5', '#F4405A']);
      for (const [px, y0, y1, q, a, seed] of [[0.13, 0.8, 0.18, 34, 0.3, 1], [0.87, 0.77, 0.16, 36, 0.3, 4], [0.5, 0.76, 0.5, 46, 0.32, 2]]) steam(x, w * px, h * y0, h * y1, q * m, a, seed);
    },
    gelato(x, w, h, m) { // mountains served by the scoop
      x.fillStyle = vertical(x, h, [0, '#2B4FC4'], [0.35, '#6C8DF0'], [0.65, '#FFC2DC'], [0.85, '#FFE9D0']); x.fillRect(0, 0, w, h);
      glow(x, w * 0.08, h * 0.045, 100 * m, [0, 'rgb(255 250 214 / .9)'], [0.2, 'rgb(255 240 170 / .6)'], [1, 'rgb(255 240 170 / 0)']);
      const rand = seeded(157); for (const [a, b, q] of [[0.9, 0.05, 20], [0.05, 0.215, 18], [0.95, 0.225, 22]]) puffs(x, w * a, h * b, q * m, W(0.85));
      const peak = (px, y, q, color, sauce) => { // one scoop, sauce running down it
        const cx = w * px, cy = h * y, [l, f, e] = swatch(color, '#2A1040'); for (let i = 0; i < 13; i++) { const a = Math.PI * i / 12, z = q * (0.15 + rand() * 0.07); circle(x, cx + Math.cos(a) * q * 0.98, cy + Math.sin(a) * q * 0.2 + q * 0.12, z * 1.08, mix(f, e, 0.45)); circle(x, cx + Math.cos(a) * q * 0.98, cy + Math.sin(a) * q * 0.2 + q * 0.07, z, mix(f, l, 0.3)); }
        x.save(); x.beginPath(); x.arc(cx, cy, q, 0, 7); const g = x.createRadialGradient(cx - q * 0.35, cy - q * 0.45, q * 0.05, cx, cy, q); g.addColorStop(0, mix(l, '#FFFFFF', 0.6)); g.addColorStop(0.45, mix(f, l, 0.35)); g.addColorStop(0.8, f); g.addColorStop(1, mix(f, e, 0.5)); x.fillStyle = g; x.fill(); x.clip();
        for (let i = 0; i < 10; i++) { const y0 = cy + (i - 5) * q * 0.2, b = q * (0.2 + rand() * 0.2); line(x, i % 2 ? `${e}40` : W(0.4), q * 0.03, c => { c.moveTo(cx - q, y0 + b); c.bezierCurveTo(cx - q * 0.4, y0 - b, cx + q * 0.3, y0 + b * 0.5, cx + q, y0 - b * 0.4); }); }
        if (sauce) { x.beginPath(); x.moveTo(cx - q, cy - q * 1.1); x.lineTo(cx - q * 0.78, cy - q * 0.5); for (const [a, d] of [[-0.6, 0.1], [-0.25, -0.2], [0.1, 0.25], [0.45, -0.1], [0.72, 0.1]]) { x.quadraticCurveTo(cx + (a - 0.13) * q, cy - q * 0.5, cx + (a - 0.12) * q, cy + (d - 0.1) * q); x.arc(cx + a * q, cy + (d - 0.1) * q, q * 0.12, Math.PI, 0, true); x.quadraticCurveTo(cx + (a + 0.13) * q, cy - q * 0.5, cx + (a + 0.2) * q, cy - q * 0.5); } x.lineTo(cx + q, cy - q * 1.1); x.closePath(); x.fillStyle = ramp(x, 0, cy - q, 0, cy + q * 0.3, [0, mix(sauce, '#FFFFFF', 0.25)], [1, sauce]); x.fill(); }
        oval(x, cx - q * 0.4, cy - q * 0.62, q * 0.24, q * 0.09, -0.55, W(0.85)); x.restore();
      };
      peak(0.5, 0.79, 74 * m, '#FFE6A8', '#7A3416'); peak(0.14, 0.83, 82 * m, '#8FE0B8', null); peak(0.87, 0.82, 88 * m, '#FF8FB8', '#8A1E3C');
      const cherry = (cx, cy, q) => { line(x, '#4A7A2A', q * 0.16, c => { c.moveTo(cx, cy - q * 0.7); c.quadraticCurveTo(cx + q * 0.2, cy - q * 2, cx + q * 1.1, cy - q * 2.4); }); ball(x, cx, cy, q, [0, '#FF9AA8'], [0.35, '#F0203C'], [1, '#8A0420']); oval(x, cx - q * 0.35, cy - q * 0.42, q * 0.26, q * 0.15, -0.6, W(0.95)); };
      cherry(w * 0.5, h * 0.79 - 80 * m, 15 * m); cherry(w * 0.87, h * 0.82 - 94 * m, 16 * m);
      const cone = (px, y, q, color) => { const cx = w * px, cy = h * y; poly(x, [[cx - q, cy], [cx + q, cy], [cx, cy + q * 2.6]], '#E8A24A'); x.save(); x.beginPath(); x.moveTo(cx - q, cy); x.lineTo(cx + q, cy); x.lineTo(cx, cy + q * 2.6); x.clip(); for (let i = -6; i < 8; i++) { line(x, 'rgb(130 66 16 / .55)', q * 0.07, c => { c.moveTo(cx + i * q * 0.36, cy); c.lineTo(cx + i * q * 0.36 + q * 1.4, cy + q * 2.6); c.moveTo(cx - i * q * 0.36, cy); c.lineTo(cx - i * q * 0.36 - q * 1.4, cy + q * 2.6); }); } x.restore(); peak(px, y - q * 0.45 / h, q * 1.02, color, null); };
      hills(x, w, h, h * 0.935, 2, '#FFF1E0', 3);
      x.beginPath(); x.moveTo(w * 0.52, h * 0.9); x.bezierCurveTo(w * 0.3, h * 0.94, w * 0.62, h * 0.95, w * 0.34, h); x.lineTo(w * 0.72, h); x.bezierCurveTo(w * 0.78, h * 0.95, w * 0.5, h * 0.94, w * 0.56, h * 0.9); x.fillStyle = vertical(x, h, [0.9, '#8A4420'], [1, '#4A1C0C']); x.fill(); line(x, 'rgb(255 214 170 / .7)', 3 * m, c => { c.moveTo(w * 0.52, h * 0.925); c.bezierCurveTo(w * 0.44, h * 0.94, w * 0.6, h * 0.955, w * 0.48, h * 0.985); });
      cone(0.1, 0.925, 25 * m, '#A66BF0'); cone(0.27, 0.945, 20 * m, '#FF8C3C'); cone(0.9, 0.925, 26 * m, '#3FC0F0'); cone(0.75, 0.95, 19 * m, '#F04A6A');
    },
  };

  WORLDS.push(
    { name: 'Suối Sô-cô-la', body: choco, paint: palette(['#E00048', '#FF7400', '#FFE838', '#50C426', '#12A0FF', '#7A30EC', '#FF96D6'], '#1E0608'), scene: SCENE.chocolate, deep: '#3E1410',
      tray: ['#E09A5A', '#42102E', '#2A081E', '#5C1C42'], drop: 'cube', mote: 'spark', tone: ['triangle', 311, MAJOR] },
    { name: 'Biển Kem Que', body: lolly, paint: palette(['#FF1F4E', '#FF7A0A', '#FFDF1A', '#3FCB4C', '#1AA6F5', '#8A4CF0', '#FF62BC'], '#0A1A4A'), scene: SCENE.beach, deep: '#0B3C7A',
      tray: ['#FFF3D0', '#0E4C8C', '#0A3A70', '#1860A6'], drop: 'shard', mote: 'bubble', tone: ['sine', 494, MAJOR] },
    { name: 'Quầy Sushi Đêm', body: roe, paint: palette(['#DA0634', '#FF7400', '#FFE01A', '#3CC23C', '#1C8CF5', '#8A38E8', '#FF62B6'], '#180410'), scene: SCENE.sushibar, deep: '#1A1F52',
      tray: ['#D9965A', '#57271B', '#3C180F', '#743A28'], drop: 'ball', mote: 'ember', tone: ['triangle', 370, SAKURA] },
    { name: 'Đồi Kẹo Dẻo', body: gummy, paint: palette(['#F01838', '#FF7404', '#FFD60A', '#35B83A', '#1A98F5', '#8A3FE8', '#FF58B0'], '#2A0418'), scene: SCENE.gummyhills, deep: '#0C4424',
      tray: ['#FFF8D8', '#0E4A2A', '#08341C', '#1A6038'], drop: 'ball', mote: 'snow', tone: ['square', 392, MAJOR] },
    { name: 'Hồ Trân Châu', body: boba, paint: palette(['#EA2450', '#F97316', '#FFDC38', '#56BC46', '#2F9FF2', '#8450E6', '#FB7CC4'], '#2A0A2E'), scene: SCENE.pearls, deep: '#33186A',
      tray: ['#EBD0FF', '#3E2076', '#2C1458', '#543092'], drop: 'ball', mote: 'bubble', tone: ['sine', 349, MAJOR] },
    { name: 'Phố Macaron', body: macaron, paint: palette(['#E62E54', '#FF8A34', '#FFE052', '#84C94E', '#48B0F0', '#9A74F0', '#FF8FCB'], '#3A0A30'), scene: SCENE.boulevard, deep: '#5E1740',
      tray: ['#FFE9D6', '#64193F', '#48102D', '#7E2A52'], drop: 'ball', mote: 'petal', tone: ['sine', 440, MAJOR] },
    { name: 'Sớm Mai Bánh Quế', body: waffle, paint: palette(['#DE1238', '#F9620A', '#FFE01E', '#52B82A', '#2088F2', '#7A34DC', '#FF62B4'], '#2E0808'), scene: SCENE.breakfast, deep: '#7A2414',
      tray: ['#FFF3DC', '#7C2A1C', '#5C1A10', '#9A3E2A'], drop: 'cube', mote: 'spark', tone: ['triangle', 523, MAJOR] },
    { name: 'Rạp Bắp Rang Bơ', body: popcorn, paint: palette(['#E01034', '#FF6C08', '#FFD80E', '#2EA84A', '#1C86F0', '#7E3EE0', '#FF5AB2'], '#1A0410'), scene: SCENE.cinema, deep: '#4A0A1E',
      tray: ['#FFC93B', '#4A0A1C', '#320412', '#66142A'], drop: 'ball', mote: 'snow', tone: ['square', 294, BLUES] },
    { name: 'Vũ Trụ Donut', body: donut, paint: palette(['#DE0846', '#FF7808', '#FFE436', '#48C846', '#1EA4FA', '#8646F0', '#FF7CCC'], '#2A0628'), scene: SCENE.donuts, deep: '#0A2460',
      tray: ['#FFB0DA', '#0E2A6C', '#081C50', '#1C4088'], drop: 'ball', mote: 'spark', tone: ['sine', 330, MAJOR] },
    { name: 'Rừng Kẹo Bạc Hà', body: mint, paint: palette(['#EE1436', '#FF7200', '#FFD206', '#16B04A', '#1688F5', '#8238E8', '#FF4CB4'], '#16041A'), scene: SCENE.canes, deep: '#4A0E50',
      tray: ['#FFFFFF', '#541058', '#3A0840', '#6E1E70'], drop: 'shard', mote: 'snow', tone: ['sine', 587, MINOR] },
    { name: 'Bếp Hấp Bánh Bao', body: bao, paint: palette(['#E61A3C', '#FF6E0C', '#FFE030', '#54BC30', '#2094F2', '#8444E6', '#FF70BA'], '#24081C'), scene: SCENE.steamers, deep: '#0B3E48',
      tray: ['#F3C680', '#0E4C54', '#08383F', '#1A6468'], drop: 'ball', mote: 'bubble', tone: ['triangle', 262, SAKURA] },
    { name: 'Núi Kem Tan', body: scoop, paint: palette(['#EC2850', '#FF7E1C', '#FFE044', '#62CC50', '#30AEF7', '#9258F0', '#FF84CA'], '#2E0A3A'), scene: SCENE.gelato, deep: '#2C2F86',
      tray: ['#FFE4C4', '#30358E', '#222670', '#464CAC'], drop: 'ball', mote: 'sprinkle', tone: ['triangle', 466, MAJOR] },
  );
}
