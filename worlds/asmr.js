// ASMR pack: materials you want to squeeze, cut, press or crack. Format: worlds/README.md
// Two extra fields: sound = which texture plays when placing and clearing, calm = slower, softer effects.
'use strict';
{
  // ---------- Helpers ----------

  const W = a => `rgb(255 255 255 / ${a})`, TAU = Math.PI * 2;
  const oval = (x, cx, cy, rx, ry, fill, turn = 0) => { x.beginPath(); x.ellipse(cx, cy, rx, ry, turn, 0, 7); x.fillStyle = fill; x.fill(); };
  const stops = (g, list) => { list.forEach(([at, c]) => g.addColorStop(at, c)); return g; };
  const ramp = (x, a, b, c, d, ...list) => stops(x.createLinearGradient(a, b, c, d), list);
  const orb = (x, ax, ay, bx, by, R, ...list) => stops(x.createRadialGradient(ax, ay, 0, bx, by, R), list);
  const box = (x, a, b, c, d, r, fill) => { x.beginPath(); x.roundRect(a, b, c, d, r); x.fillStyle = fill; x.fill(); };
  const line = (x, pts, color, width) => { x.beginPath(); pts.forEach(p => x.lineTo(...p)); x.strokeStyle = color; x.lineWidth = width; x.stroke(); };
  const wash = (x, w, h, ...list) => { x.fillStyle = vertical(x, h, ...list); x.fillRect(0, 0, w, h); };

  // Soft light or shade that hugs the inside of a shape, like a real rounded edge
  function hug(x, path, s, dx, dy, blur, color) {
    const far = 4000, t = x.getTransform(), ring = everywhere(s);
    ring.addPath(path);
    x.save(); x.clip(path); x.translate(-far, 0);
    x.shadowColor = color; x.shadowBlur = blur; x.shadowOffsetX = t.a * far + dx; x.shadowOffsetY = t.b * far + dy;
    x.fillStyle = '#000'; x.fill(ring, 'evenodd');
    x.restore();
  }

  // Like solid(), with soft light instead of hard rims
  function slab(x, cells, [, face, edge], s, { inset = 0.04, R = 0.27, thick = 0.1, lit = 0.75, dark = 'B0', soft = 0.12 }, inside) {
    const depth = Math.max(2, Math.round(s * thick)), up = -Math.round(depth / 2), top = outline(cells, s, inset * s, R * s, up);
    for (let d = up + depth; d > up; d--) { x.fillStyle = d > up + depth * 0.6 ? edge : mix(face, edge, 0.72); x.fill(outline(cells, s, inset * s, R * s, d)); }
    x.fillStyle = face; x.fill(top);
    x.save(); x.clip(top); x.translate(0, up); inside(); x.restore();
    hug(x, top, s, -s * 0.03, -s * 0.05, s * soft * 1.3, `${edge}${dark}`);
    hug(x, top, s, s * 0.025, s * 0.04, s * soft, W(lit));
  }

  // Many small grains, one fill per colour. place() gives [x, y, size]
  const grains = (x, count, colors, place) => colors.forEach(color => { x.beginPath(); for (let i = 0; i < count / colors.length; i++) { const [a, b, q] = place(); x.rect(a, b, q, q); } x.fillStyle = color; x.fill(); });
  const each = (cells, s, draw) => cells.forEach(([r, c], i) => draw((c + 0.5) * s, (r + 0.5) * s, r, c, i));

  // ---------- Materials ----------

  // Soap scored into little cubes: a cream layer shows wherever the knife went
  function soap(x, cells, paint, s) {
    const [light, face, edge] = paint, rand = seeded(cells.length * 71 + paint[3] * 13 + 3), cream = mix(light, '#FFFBEA', 0.85), k = s * 0.27, cutw = Math.max(1, s * 0.022);
    slab(x, cells, [light, cream, mix(face, edge, 0.6)], s, { inset: 0.03, R: 0.17, thick: 0.13, lit: 0.5, dark: '70' }, () => {
      x.fillStyle = mix(face, edge, 0.5); x.fill(everywhere(s));
      each(cells, s, (px, py, r, c) => {
        const a = (c + 0.05) * s, b = (r + 0.03) * s, wide = s * 0.9, skin = orb(x, a + wide * 0.3, b + wide * 0.22, a + wide * 0.5, b + wide * 0.5, s * 0.74, [0, mix(face, '#FFFFFF', 0.58)], [0.5, face], [1, mix(face, edge, 0.3)]);
        box(x, a, b + s * 0.055, wide, wide, s * 0.15, cream); // the white core shows below the coloured skin
        x.save(); x.beginPath(); x.roundRect(a, b, wide, wide, s * 0.15); x.clip();
        x.fillStyle = skin; x.fillRect(a, b, wide, wide);
        x.beginPath(); x.moveTo(a, b + wide * 0.8); x.bezierCurveTo(a + wide * 0.35, b + wide * 0.45, a + wide * 0.6, b + wide * 1.05, a + wide, b + wide * 0.6); x.strokeStyle = W(0.3); x.lineWidth = s * 0.1; x.stroke(); // milky swirl
        for (const t of [1, 2]) { // knife cuts
          const u = a + wide * t / 3, v = b + wide * t / 3;
          x.fillStyle = mix(face, edge, 0.62); x.fillRect(u - cutw, b, cutw, wide); x.fillRect(a, v - cutw, wide, cutw);
          x.fillStyle = `${cream}90`; x.fillRect(u, b, cutw * 0.6, wide); x.fillRect(a, v, wide, cutw * 0.9);
        }
        x.lineCap = 'round'; x.beginPath(); x.moveTo(a + s * 0.075, b + s * 0.22); x.quadraticCurveTo(a + s * 0.08, b + s * 0.08, a + s * 0.24, b + s * 0.075); x.strokeStyle = W(0.92); x.lineWidth = s * 0.055; x.stroke();
        x.restore();
        const u = a + wide * 0.64, v = b + wide * 0.64, q = wide * 0.36; // the corner is cut out, and its cube tips over in the gap
        box(x, u, v, q, q + s * 0.055, [s * 0.03, 0, s * 0.15, 0], mix(face, edge, 0.7)); box(x, u + s * 0.02, v + s * 0.07, q - s * 0.02, q - s * 0.015, [s * 0.02, 0, s * 0.13, 0], cream);
        x.save(); x.translate(u + q * 0.52, v + q * 0.5); x.rotate((rand() - 0.5) * 0.7);
        box(x, -k * 0.44, -k * 0.34, k, k, s * 0.05, `${edge}90`); box(x, -k / 2, -k * 0.38, k, k, s * 0.05, mix(cream, face, 0.12)); box(x, -k / 2, -k * 0.56, k, k, s * 0.055, ramp(x, -k / 2, -k / 2, k * 0.3, k / 2, [0, mix(face, '#FFFFFF', 0.72)], [0.5, mix(face, light, 0.45)], [1, face]));
        box(x, -k * 0.34, -k * 0.42, k * 0.42, k * 0.15, k * 0.07, '#FFFFFF'); x.restore();
      });
    });
  }

  // Packed kinetic sand, cut clean so the coloured layers show
  function sand(x, cells, paint, s) {
    const [light, face, edge] = paint, rand = seeded(cells.length * 57 + paint[3] * 31 + 7), g = Math.max(1, s * 0.022);
    const tones = [mix(light, '#FFFFFF', 0.5), mix(face, light, 0.5), face, mix(face, edge, 0.3)], specks = [W(0.85), light, `${edge}B0`, mix(face, edge, 0.4), W(0.45)];
    slab(x, cells, paint, s, { inset: 0.045, R: 0.11, thick: 0.1, lit: 0.45, soft: 0.08 }, () => {
      for (const [r, c] of cells) {
        for (let k = 0; k < 4; k++) {
          x.beginPath(); x.moveTo((c + 1) * s + 1, (r + 1) * s + 1); x.lineTo(c * s, (r + 1) * s + 1);
          for (let i = 0; i <= 8; i++) x.lineTo((c + i / 8) * s + (i > 7), (r + (k ? 0.03 + k * 0.245 + Math.sin(i / 8 * TAU + k * 2.1) * 0.035 : 0)) * s);
          x.fillStyle = tones[k]; x.fill();
        }
        grains(x, 200, specks, () => [(c + rand()) * s, (r + rand()) * s, g * (0.6 + rand() * 0.8)]);
        for (let i = 0; i < 3; i++) { const px = (c + 0.15 + rand() * 0.7) * s, py = (r + 0.12 + rand() * 0.7) * s, q = s * 0.05; poly(x, [[px, py - q], [px + q * 0.25, py - q * 0.25], [px + q, py], [px + q * 0.25, py + q * 0.25], [px, py + q], [px - q * 0.25, py + q * 0.25], [px - q, py], [px - q * 0.25, py - q * 0.25]], '#FFFFFF'); }
        if (neighbour(cells, r, c + 1)) { x.fillStyle = `${edge}B0`; x.fillRect((c + 1) * s - s * 0.03, r * s, s * 0.045, s); x.fillStyle = W(0.55); x.fillRect((c + 1) * s + s * 0.015, r * s, s * 0.03, s); }
        if (neighbour(cells, r + 1, c)) { x.fillStyle = `${edge}B0`; x.fillRect(c * s, (r + 1) * s - s * 0.03, s, s * 0.04); }
      }
    });
    for (const [r, c] of cells) for (let i = 0; i < 12; i++) { // crumbs along the open sides
      const t = 0.08 + rand() * 0.84, side = i % 4, [dr, dc] = [[1, 0], [0, 1], [0, -1], [1, 0]][side];
      if (neighbour(cells, r + dr, c + dc)) continue;
      const px = dc ? c + 0.5 + dc * (0.455 + rand() * 0.03) : c + t, py = dr ? r + 0.965 + rand() * 0.03 : r + t, q = g * (1 + rand() * 1.4);
      circle(x, px * s, py * s, q, tones[1 + (i % 3)]);
    }
  }

  // Slime folded over itself, with air trapped inside
  function slime(x, cells, paint, s) {
    const [light, face, edge] = paint, rand = seeded(cells.length * 43 + paint[3] * 19 + 11), dark = mix(face, edge, 0.6);
    for (const [fill, dy] of [[dark, 0.03], [face, 0]]) for (const [r, c] of cells) {
      if (neighbour(cells, r + 1, c)) continue;
      for (const [a, wide, long] of [[0.27, 0.085, 1.02], [0.52, 0.055, 0.985], [0.74, 0.075, 1.05]]) box(x, (c + a - wide) * s, (r + 0.7) * s, wide * 2 * s, (long + dy - 0.7) * s, wide * s, fill);
    }
    slab(x, cells, [light, face, dark], s, { inset: 0.045, R: 0.36, thick: 0.05, lit: 0.9, soft: 0.16 }, () => {
      each(cells, s, (px, py, r, c) => {
        x.fillStyle = orb(x, px - s * 0.1, py - s * 0.14, px, py, s * 0.68, [0, mix(face, light, 0.75)], [0.6, face], [1, mix(face, edge, 0.38)]);
        x.fillRect(c * s, r * s, s, s);
        x.lineCap = 'round';
        const spin = rand() * TAU, coil = (off, a, b) => { x.beginPath(); for (let i = 0; i <= 44; i++) { const t = i / 44, d = (0.4 - t * 0.33) * s, q = spin + t * 9; x.lineTo(px + off + Math.cos(q) * d, py + off + Math.sin(q) * d * 0.86); } x.strokeStyle = a; x.lineWidth = b; x.stroke(); };
        coil(s * 0.03, `${edge}66`, s * 0.075); coil(0, mix(face, light, 0.45), s * 0.07); coil(-s * 0.018, W(0.5), s * 0.022);
        for (let i = 0; i < 5; i++) {
          const a = rand() * TAU, d = (0.14 + rand() * 0.24) * s, R = (0.03 + rand() * 0.045) * s, bx = px + Math.cos(a) * d, by = py + Math.sin(a) * d;
          circle(x, bx, by, R, `${edge}50`); circle(x, bx, by, R * 0.86, mix(face, light, 0.7)); circle(x, bx + R * 0.2, by + R * 0.25, R * 0.62, face); circle(x, bx - R * 0.32, by - R * 0.36, R * 0.3, '#FFFFFF');
        }
        x.beginPath(); x.arc(px, py, s * 0.33, Math.PI * 1.08, Math.PI * 1.42); x.strokeStyle = W(0.92); x.lineWidth = s * 0.075; x.stroke();
        circle(x, px + s * 0.02, py - s * 0.335, s * 0.036, W(0.92));
      });
    });
  }

  // Bubble wrap: four clear domes in a cell, now and then one already popped
  function wrap(x, cells, paint, s) {
    const [light, face, edge] = paint, rand = seeded(cells.length * 37 + paint[3] * 23 + 5), R = s * 0.2;
    slab(x, cells, paint, s, { inset: 0.03, R: 0.13, thick: 0.05, lit: 0.85, soft: 0.07 }, () => {
      x.fillStyle = mix(face, edge, 0.06); x.fill(everywhere(s));
      for (const [r, c] of cells) {
        x.fillStyle = W(0.42); if (neighbour(cells, r, c + 1)) x.fillRect((c + 1) * s - s * 0.018, r * s, s * 0.036, s); if (neighbour(cells, r + 1, c)) x.fillRect(c * s, (r + 1) * s - s * 0.018, s, s * 0.036); // welded seams
        const flat = rand() < 0.38 ? Math.floor(rand() * 4) : -1;
        for (let i = 0; i < 4; i++) {
          const px = (c + (i % 2 ? 0.735 : 0.265)) * s, py = (r + (i > 1 ? 0.735 : 0.265)) * s;
          if (i === flat) {
            const spin = rand() * 6; circle(x, px, py, R, mix(face, edge, 0.42)); circle(x, px + s * 0.012, py + s * 0.016, R * 0.92, mix(face, edge, 0.12));
            x.lineCap = 'round';
for (const [dx, color] of [[s * 0.014, `${edge}B0`], [0, W(0.7)]]) for (const [a, d] of [[spin, 0.72], [spin + 1.500, 0.45], [spin + 2.600, 0.66], [spin + 4.300, 0.74]]) { x.beginPath(); x.moveTo(px + dx + Math.cos(a) * R * d, py + dx + Math.sin(a) * R * d); x.quadraticCurveTo(px + dx + Math.cos(a + 0.7) * R * 0.35, py + dx + Math.sin(a + 0.7) * R * 0.35, px + dx, py + dx); x.strokeStyle = color; x.lineWidth = s * 0.02; x.stroke(); } // creased film
            continue;
          }
          circle(x, px + s * 0.018, py + s * 0.035, R * 1.03, `${edge}B0`);
          circle(x, px, py, R, orb(x, px + R * 0.25, py + R * 0.4, px, py, R, [0, mix(light, '#FFFFFF', 0.35)], [0.55, face], [0.88, mix(face, edge, 0.4)], [1, mix(face, light, 0.6)]));
          x.lineCap = 'round'; x.beginPath(); x.arc(px, py, R * 0.8, 0.25, 1.35); x.strokeStyle = W(0.6); x.lineWidth = R * 0.12; x.stroke();
          x.beginPath(); x.arc(px, py, R * 0.62, Math.PI * 1.06, Math.PI * 1.52); x.strokeStyle = '#FFFFFF'; x.lineWidth = R * 0.3; x.stroke();
        }
      }
    });
  }

  const hex = (px, py, R) => Array.from({ length: 6 }, (_, i) => [px + Math.sin(i * Math.PI / 3) * R, py - Math.cos(i * Math.PI / 3) * R]);

  // Beeswax: one deep cell of honey per square
  function comb(x, cells, paint, s) {
    const [light, face, edge] = paint, wax = mix(light, '#FFE9B0', 0.55), rim = mix(wax, '#FFFFFF', 0.55), low = mix(wax, edge, 0.4);
    slab(x, cells, [light, wax, mix(face, edge, 0.7)], s, { inset: 0.03, R: 0.2, thick: 0.11, lit: 0.9, soft: 0.07 }, () => {
      each(cells, s, (px, py, r, c) => {
        if (neighbour(cells, r, c + 1) && neighbour(cells, r + 1, c) && neighbour(cells, r + 1, c + 1)) { poly(x, hex((c + 1) * s, (r + 1) * s, s * 0.12), low); poly(x, hex((c + 1) * s, (r + 1.012) * s, s * 0.1), face); }
        for (const [a, b] of [[0.09, 0.13], [0.9, 0.12], [0.1, 0.88], [0.91, 0.87]]) { circle(x, (c + a) * s, (r + b) * s, s * 0.022, low); circle(x, (c + a) * s + s * 0.008, (r + b) * s + s * 0.012, s * 0.018, rim); }
        x.lineJoin = 'round';
        poly(x, hex(px, py - s * 0.012, s * 0.465), rim); poly(x, hex(px + s * 0.012, py + s * 0.012, s * 0.45), wax);
        poly(x, hex(px, py, s * 0.4), mix(face, edge, 0.8));
        poly(x, hex(px + s * 0.008, py + s * 0.02, s * 0.375), ramp(x, px - s * 0.2, py - s * 0.35, px + s * 0.15, py + s * 0.38, [0, mix(face, edge, 0.25)], [0.45, face], [1, mix(face, light, 0.95)]));
        x.lineCap = 'round';
        line(x, [[px - s * 0.255, py + s * 0.06], [px - s * 0.255, py - s * 0.115], [px - s * 0.06, py - s * 0.235]], '#FFFFFF', s * 0.065); // light on the honey
        circle(x, px + s * 0.05, py - s * 0.235, s * 0.03, '#FFFFFF');
        circle(x, px + s * 0.13, py + s * 0.14, s * 0.055, `${edge}60`); circle(x, px + s * 0.13, py + s * 0.14, s * 0.045, mix(light, '#FFFFFF', 0.4)); circle(x, px + s * 0.14, py + s * 0.15, s * 0.028, face);
      });
    });
    for (const [r, c] of cells) { // and a drop running over the edge
      if (neighbour(cells, r + 1, c) || (r + c) % 2) continue;
      const px = (c + 0.62) * s, y = (r + 0.76) * s;
      box(x, px - s * 0.075, y, s * 0.15, s * 0.265, s * 0.075, mix(face, edge, 0.25)); box(x, px - s * 0.06, y, s * 0.12, s * 0.245, s * 0.06, mix(face, light, 0.25)); box(x, px - s * 0.035, y + s * 0.1, s * 0.035, s * 0.1, s * 0.018, W(0.85));
    }
  }

  // Keycaps on one lit plate; every colour has its own legend
  function keycap(x, cells, paint, s) {
    const [light, face, edge, kind] = paint;
    slab(x, cells, [face, mix(edge, '#0A1026', 0.55), '#070A18'], s, { inset: 0.02, R: 0.15, thick: 0.07, lit: 0.25, dark: '80', soft: 0.06 }, () => {
      each(cells, s, (px, py) => glow(x, px, py, s * 0.72, [0, face], [0.62, `${face}D0`], [1, `${face}30`]));
      for (const [r, c] of cells) {
        const p = (a, b) => [(c + a) * s, (r + b) * s], A = 0.075, B = 0.925, T = 0.07, L = 0.95, a = 0.185, b = 0.815, t = 0.105, l = 0.735;
        x.save(); x.beginPath(); x.roundRect(...p(A, T), (B - A) * s, (L - T) * s, s * 0.12); x.clip();
        poly(x, [p(A, T), p(B, T), p(b, t), p(a, t)], mix(face, light, 0.9));
        poly(x, [p(A, T), p(a, t), p(a, l), p(A, L)], mix(face, light, 0.3));
        poly(x, [p(B, T), p(b, t), p(b, l), p(B, L)], mix(face, edge, 0.42));
        poly(x, [p(A, L), p(a, l), p(b, l), p(B, L)], ramp(x, 0, (r + l) * s, 0, (r + L) * s, [0, mix(face, edge, 0.3)], [1, mix(face, edge, 0.85)]));
        x.restore();
        box(x, ...p(a - 0.02, t - 0.01), (b - a + 0.04) * s, (l - t + 0.03) * s, s * 0.13, mix(light, '#FFFFFF', 0.35));
        box(x, ...p(a, t + 0.015), (b - a) * s, (l - t) * s, s * 0.115, ramp(x, ...p(0.3, t), ...p(0.62, l), [0, mix(face, edge, 0.2)], [0.5, face], [1, mix(face, light, 0.75)])); // dished top
        const [px, py] = p(0.5, 0.42), q = s * 0.1;
        x.save(); x.translate(px, py); x.lineCap = x.lineJoin = 'round'; x.strokeStyle = '#FFFFFF'; x.lineWidth = s * 0.06; x.shadowColor = `${edge}C0`; x.shadowBlur = s * 0.05; x.shadowOffsetY = s * 0.02;
        x.beginPath();
        if (kind === 0) { x.moveTo(-q, q * 0.5); x.lineTo(0, -q * 0.5); x.lineTo(q, q * 0.5); }
        else if (kind === 1) x.arc(0, 0, q * 0.85, 0, 7);
        else if (kind === 2) { x.moveTo(-q, -q * 0.6); x.lineTo(q, -q * 0.6); x.moveTo(-q, q * 0.6); x.lineTo(q * 0.3, q * 0.6); }
        else if (kind === 3) { x.moveTo(-q, 0); x.lineTo(q, 0); x.moveTo(0, -q); x.lineTo(0, q); }
        else if (kind === 4) { x.moveTo(-q * 1.2, q * 0.3); x.quadraticCurveTo(-q * 0.6, -q, 0, 0); x.quadraticCurveTo(q * 0.6, q, q * 1.2, -q * 0.3); }
        else if (kind === 5) { x.moveTo(q * 0.5, -q); x.lineTo(-q * 0.5, 0); x.lineTo(q * 0.5, q); }
        else if (kind === 6) { x.moveTo(0, -q); x.lineTo(q, 0); x.lineTo(0, q); x.lineTo(-q, 0); x.closePath(); }
        else { x.moveTo(-q, 0); x.lineTo(q, 0); }
        x.stroke(); x.restore();
        box(x, ...p(a + 0.07, t + 0.04), s * 0.2, s * 0.05, s * 0.025, W(0.75));
      }
    });
  }

  // One glass marble: light gathers on the far side, ribbons twist through the middle
  function ball(x, px, py, R, [light, face, edge], turn = 0) {
    circle(x, px, py, R, mix(face, edge, 0.8));
    x.save(); x.beginPath(); x.arc(px, py, R * 0.96, 0, 7); x.clip();
    circle(x, px, py, R, orb(x, px + R * 0.32, py + R * 0.46, px, py, R * 1.02, [0, '#FFFFFF'], [0.22, mix(light, '#FFFFFF', 0.35)], [0.5, mix(face, light, 0.35)], [0.78, face], [1, mix(face, edge, 0.7)]));
    x.save(); x.translate(px, py); x.rotate(turn - 0.6);
    for (const [bow, wide, fill] of [[-0.62, 0.3, mix(face, edge, 0.62)], [-0.2, 0.26, '#FFFFFF'], [0.24, 0.24, mix(face, edge, 0.35)], [0.6, 0.2, '#FFFFFF']]) { // four thin ribbons, pinched at both poles
      x.beginPath(); x.moveTo(-R * 0.1, -R * 0.82); x.bezierCurveTo((bow - wide) * R * 1.3, -R * 0.3, (bow - wide * 0.4) * R * 1.3, R * 0.4, R * 0.1, R * 0.82);
      x.bezierCurveTo((bow + wide * 0.7) * R * 1.3, R * 0.3, (bow + wide * 0.4) * R * 1.3, -R * 0.4, -R * 0.1, -R * 0.82); x.fillStyle = fill; x.globalAlpha = 0.9; x.fill();
    }
    x.restore();
    glow(x, px - R * 0.4, py - R * 0.5, R * 0.8, [0, W(0.6)], [1, W(0)]);
    x.lineCap = 'round'; x.beginPath(); x.arc(px, py, R * 0.82, 0.1, 1.45); x.strokeStyle = W(0.7); x.lineWidth = R * 0.1; x.stroke();
    x.restore();
    oval(x, px - R * 0.4, py - R * 0.5, R * 0.28, R * 0.15, '#FFFFFF', -0.7);
    circle(x, px - R * 0.02, py - R * 0.74, R * 0.07, '#FFFFFF');
  }

  // Marbles waiting in a glass tray
  function marbles(x, cells, paint, s) {
    const [light, face, edge] = paint, tray = outline(cells, s, s * 0.03, s * 0.36), hole = outline(cells, s, s * 0.075, s * 0.33);
    x.fillStyle = mix(face, edge, 0.55); x.fill(outline(cells, s, s * 0.03, s * 0.36, Math.round(s * 0.04)));
    x.fillStyle = mix(face, '#FFFFFF', 0.68); x.fill(tray);
    x.fillStyle = mix(face, edge, 0.72); x.fill(hole);
    hug(x, hole, s, s * 0.02, s * 0.05, s * 0.1, edge);
    hug(x, hole, s, -s * 0.02, -s * 0.03, s * 0.08, `${light}C0`);
    each(cells, s, (px, py, r, c) => { oval(x, px + s * 0.03, py + s * 0.07, s * 0.39, s * 0.38, `${edge}A0`); ball(x, px, py - s * 0.005, s * 0.39, paint, (r * 5 + c * 3) * 0.7); });
  }

  let crackle; // one tile of cracks that repeats without a seam
  function cracks() {
    if (crackle) return crackle;
    const rand = seeded(77), pts = Array.from({ length: 16 }, (_, i) => [(i % 4 + rand()) / 4, (Math.floor(i / 4) + rand()) / 4]);
    const all = pts.flatMap(([a, b]) => [-1, 0, 1].flatMap(u => [-1, 0, 1].map(v => [a + u, b + v])));
    return crackle = pts.map(([a, b]) => {
      let shape = [[a - 1, b - 1], [a + 1, b - 1], [a + 1, b + 1], [a - 1, b + 1]];
      for (const [p, q] of all) {
        if (p === a && q === b) continue;
        const side = ([u, v]) => (u - (a + p) / 2) * (p - a) + (v - (b + q) / 2) * (q - b), next = [];
        shape.forEach((now, i) => { const then = shape[(i + 1) % shape.length], m = side(now), n = side(then); if (m <= 0) next.push(now); if (m * n < 0) next.push([now[0] + (then[0] - now[0]) * m / (m - n), now[1] + (then[1] - now[1]) * m / (m - n)]); });
        shape = next;
      }
      return shape;
    });
  }

  // Thick crackled glaze, pooled dark in the grooves
  function glaze(x, cells, paint, s) {
    const [light, face, edge] = paint;
    slab(x, cells, paint, s, { inset: 0.035, R: 0.2, thick: 0.12, lit: 0.95, soft: 0.1 }, () => {
      x.fillStyle = mix(face, edge, 0.35); x.fill(everywhere(s));
      each(cells, s, (px, py, r, c) => box(x, (c + 0.045) * s, (r + 0.035) * s, s * 0.91, s * 0.91, s * 0.2, orb(x, px - s * 0.12, py - s * 0.16, px, py, s * 0.66, [0, mix(face, '#FFFFFF', 0.5)], [0.55, face], [1, mix(face, edge, 0.3)])));
      x.lineJoin = 'round';
      for (const [dx, color, width] of [[s * 0.01, W(0.5), s * 0.012], [0, `${edge}C8`, s * 0.013]]) {
        x.beginPath();
        for (const [r, c] of cells) for (const shape of cracks()) { shape.forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo']((c + a) * s + dx, (r + b) * s + dx)); x.closePath(); }
        x.strokeStyle = color; x.lineWidth = Math.max(0.7, width); x.stroke();
      }
      each(cells, s, (px, py) => { // the window, bent over the glaze
        x.beginPath(); x.moveTo(px - s * 0.35, py + s * 0.02); x.quadraticCurveTo(px - s * 0.36, py - s * 0.35, px + s * 0.04, py - s * 0.36); x.quadraticCurveTo(px - s * 0.2, py - s * 0.24, px - s * 0.23, py + s * 0.02); x.closePath(); x.fillStyle = W(0.85); x.fill();
        oval(x, px + s * 0.16, py - s * 0.335, s * 0.055, s * 0.03, W(0.85), 0.2);
      });
    });
  }

  // Warm sealing wax with a flower pressed into every square
  function seal(x, cells, paint, s) {
    const [light, face, edge] = paint, shape = new Path2D(), rand = seeded(cells.length * 29 + 3);
    shape.addPath(outline(cells, s, s * 0.1, s * 0.3));
    for (const [r, c] of cells) { // poured, so the rim is never straight
      const off = rand() * 6, blob = new Path2D();
      for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU, d = s * (0.452 + Math.sin(a * 3 + off) * 0.017 + Math.sin(a * 5 + off * 2) * 0.014); blob.lineTo((c + 0.5) * s + Math.cos(a) * d * 1.02, (r + 0.49) * s + Math.sin(a) * d); }
      blob.closePath(); shape.addPath(blob);
    }
    const lay = (fill, dx, dy) => { x.save(); x.translate(dx, dy); x.fillStyle = fill; x.fill(shape); x.restore(); };
    lay(edge, 0, s * 0.055); lay(mix(face, edge, 0.6), 0, s * 0.03);
    x.save(); x.clip(shape);
    lay(mix(light, '#FFFFFF', 0.45), 0, 0);
    x.shadowColor = face; x.shadowBlur = s * 0.06; lay(face, s * 0.03, s * 0.05); x.shadowBlur = 0;
    each(cells, s, (px, py) => {
      const y = py - s * 0.01, R = s * 0.335;
      circle(x, px - s * 0.012, y - s * 0.016, R * 1.04, mix(face, edge, 0.85)); circle(x, px + s * 0.018, y + s * 0.026, R * 1.02, mix(light, '#FFFFFF', 0.35));
      circle(x, px, y, R, ramp(x, px - R, y - R, px + R, y + R, [0, mix(face, edge, 0.42)], [0.6, mix(face, edge, 0.08)], [1, mix(face, light, 0.45)]));
      for (const [dx, dy, fill] of [[0.018, 0.026, mix(face, edge, 0.75)], [-0.014, -0.018, mix(light, '#FFFFFF', 0.7)], [0, 0, mix(face, light, 0.3)]]) {
        for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + 0.3; oval(x, px + dx * s + Math.cos(a) * R * 0.54, y + dy * s + Math.sin(a) * R * 0.54, R * 0.32, R * 0.23, fill, a); }
        circle(x, px + dx * s, y + dy * s, R * 0.18, fill);
      }
    });
    x.restore();
    x.lineCap = 'round';
    each(cells, s, (px, py) => { x.beginPath(); x.arc(px, py, s * 0.4, Math.PI * 1.1, Math.PI * 1.36); x.strokeStyle = W(0.9); x.lineWidth = s * 0.05; x.stroke(); circle(x, px - s * 0.05, py - s * 0.4, s * 0.025, W(0.9)); });
  }

  // One steel ball with the room mirrored in it
  function steel(x, px, py, R, [light, face, edge]) {
    circle(x, px, py, R, mix(edge, '#000000', 0.3));
    x.save(); x.beginPath(); x.arc(px, py, R * 0.95, 0, 7); x.clip();
    x.fillStyle = ramp(x, 0, py - R, 0, py + R, [0, mix(light, '#FFFFFF', 0.75)], [0.3, mix(face, light, 0.4)], [0.5, face], [1, face]); x.fillRect(px - R, py - R, R * 2, R * 2);
    oval(x, px, py + R * 0.62, R * 1.15, R * 0.62, ramp(x, 0, py, 0, py + R, [0, mix(edge, '#000000', 0.15)], [0.55, mix(face, edge, 0.35)], [1, mix(face, light, 0.8)]));
    x.restore();
    oval(x, px - R * 0.32, py - R * 0.46, R * 0.3, R * 0.2, '#FFFFFF', -0.5);
  }

  // Magnetic balls: nine click into a square, a bright one in the middle
  function magnets(x, cells, paint, s) {
    const [light, face, edge] = paint, u = s * 0.312, heart = ['#FFFFFF', mix(light, '#FFFFFF', 0.55), mix(face, edge, 0.35)];
    x.fillStyle = mix(edge, '#05060E', 0.55); x.fill(outline(cells, s, s * 0.06, s * 0.16, Math.round(s * 0.03)));
    each(cells, s, (px, py) => { for (let i = 0; i < 9; i++) steel(x, px + (i % 3 - 1) * u, py + (Math.floor(i / 3) - 1) * u, s * 0.157, i === 4 ? heart : paint); });
  }

  // A wet, polished pebble in raked sand
  function pebble(x, cells, paint, s) {
    const [light, face, edge] = paint, rand = seeded(cells.length * 61 + 9), bed = mix(light, '#FFF3DC', 0.62), rut = mix(bed, edge, 0.36);
    const stone = (px, py, a, b, turn, [hi, mid, low], band) => {
      const shape = new Path2D();
      shape.moveTo(-a, b * 0.1); shape.bezierCurveTo(-a, -b * 0.9, -a * 0.45, -b * 1.12, a * 0.15, -b); shape.bezierCurveTo(a * 0.8, -b * 0.9, a * 1.1, -b * 0.35, a * 0.97, b * 0.22);
      shape.bezierCurveTo(a * 0.82, b * 0.9, a * 0.2, b * 1.02, -a * 0.3, b * 0.98); shape.bezierCurveTo(-a * 0.8, b * 0.92, -a, b * 0.6, -a, b * 0.1);
      const put = (dx, dy, k, fill) => { x.save(); x.translate(px + dx, py + dy); x.rotate(turn); x.scale(k, k); x.fillStyle = fill; x.fill(shape); x.restore(); };
      put(s * 0.02, s * 0.06, 1.05, `${edge}90`); put(0, 0, 1, mix(mid, low, 0.85));
      x.save(); x.translate(px, py); x.rotate(turn); x.clip(shape);
      x.fillStyle = ramp(x, -a * 0.3, -b, a * 0.25, b, [0, mix(mid, '#FFFFFF', 0.3)], [0.4, mid], [1, mix(mid, low, 0.5)]); x.translate(0, -b * 0.1); x.fill(shape); x.translate(0, b * 0.1);
      if (band) { x.beginPath(); x.moveTo(-a, b * 0.62); x.bezierCurveTo(-a * 0.3, b * 0.1, a * 0.2, b * 0.75, a * 1.1, -b * 0.05); x.strokeStyle = W(0.85); x.lineWidth = b * 0.17; x.stroke(); x.beginPath(); x.moveTo(-a, b * 0.95); x.bezierCurveTo(-a * 0.3, b * 0.42, a * 0.2, b * 1.05, a * 1.1, b * 0.25); x.lineWidth = b * 0.06; x.stroke(); }
      x.beginPath(); x.moveTo(-a * 0.78, -b * 0.12); x.bezierCurveTo(-a * 0.72, -b * 0.75, -a * 0.1, -b * 0.95, a * 0.5, -b * 0.7); x.bezierCurveTo(a * 0.05, -b * 0.66, -a * 0.45, -b * 0.5, -a * 0.78, -b * 0.12); x.fillStyle = ramp(x, -a * 0.6, -b, a * 0.4, -b * 0.4, [0, '#FFFFFF'], [1, W(0.35)]); x.fill(); // wet sheen
      x.restore();
    };
    slab(x, cells, [light, bed, mix(face, edge, 0.65)], s, { inset: 0.03, R: 0.2, thick: 0.1, lit: 0.9, soft: 0.07 }, () => {
      each(cells, s, (px, py, r, c) => {
        x.save(); x.beginPath(); x.rect(c * s, r * s, s, s); x.clip();
        for (let k = 0; k < 4; k++) for (const [d, color] of [[0, rut], [s * 0.016, '#FFFFFF']]) { x.beginPath(); x.ellipse(px + d * 0.4, py + d, s * (0.41 + k * 0.075), s * (0.35 + k * 0.075), 0, 0, 7); x.strokeStyle = color; x.lineWidth = Math.max(0.8, s * 0.022); x.stroke(); }
        x.restore();
        const flip = rand() < 0.5 ? -1 : 1;
        stone(px, py - s * 0.015, s * 0.375, s * 0.29, -0.28 * flip + (rand() - 0.5) * 0.2, paint, true);
        stone(px + flip * s * 0.3, py + s * 0.31, s * 0.105, s * 0.08, 0.2, [light, mix(face, edge, 0.45), edge], false);
      });
    });
  }

  // A bath sponge full of pores, with suds squeezed out along the edges
  function sponge(x, cells, paint, s) {
    const [light, face, edge] = paint, rand = seeded(cells.length * 83 + paint[3] * 7 + 1), deep = mix(face, edge, 0.78);
    slab(x, cells, paint, s, { inset: 0.045, R: 0.22, thick: 0.14, lit: 0.7, soft: 0.13 }, () => {
      x.fillStyle = mix(face, edge, 0.62); x.fill(everywhere(s));
      each(cells, s, (px, py, r, c) => { // every cell bulges, squeezed at the seams
        box(x, (c + 0.02) * s, (r + 0.03) * s, s * 0.97, s * 0.96, s * 0.26, mix(face, light, 0.75));
        box(x, (c + 0.03) * s, (r + 0.055) * s, s * 0.95, s * 0.92, s * 0.23, orb(x, px - s * 0.12, py - s * 0.2, px, py, s * 0.68, [0, mix(light, '#FFFFFF', 0.25)], [0.5, face], [1, mix(face, edge, 0.46)]));
      });
      each(cells, s, (px, py, r, c) => {
        const pores = [];
        for (let i = 0; i < 90 && pores.length < 24; i++) {
          const R = i < 12 ? 0.07 + rand() * 0.035 : 0.022 + rand() * 0.03, a = 0.09 + rand() * 0.82, b = 0.09 + rand() * 0.82;
          if (pores.every(([u, v, q]) => Math.hypot(u - a, v - b) > q + R + 0.025)) pores.push([a, b, R]);
        }
        for (const [a, b, R] of pores) {
          const u = (c + a) * s, v = (r + b) * s, q = R * s, turn = (a * 7 + b * 5) % 3;
          oval(x, u + s * 0.01, v + s * 0.018, q * 1.08, q * 0.9, mix(light, '#FFFFFF', 0.5), turn);
          oval(x, u, v, q, q * 0.8, deep, turn); oval(x, u + q * 0.12, v + q * 0.22, q * 0.66, q * 0.46, mix(face, edge, 0.4), turn);
        }
      });
    });
    const suds = (a, b, q) => { circle(x, a, b, q, mix(light, edge, 0.25)); circle(x, a, b - q * 0.08, q * 0.93, orb(x, a - q * 0.2, b - q * 0.3, a, b, q, [0, '#FFFFFF'], [0.7, mix(light, '#FFFFFF', 0.75)], [1, mix(light, '#FFFFFF', 0.35)])); circle(x, a - q * 0.35, b - q * 0.42, q * 0.2, '#FFFFFF'); };
    for (const [r, c] of cells) { // suds gather at the open bottom corners
      if (neighbour(cells, r + 1, c)) continue;
      for (const [a, b, q] of (r + c) % 2 ? [[0.14, 0.9, 0.075], [0.27, 0.94, 0.06], [0.37, 0.95, 0.04], [0.1, 0.79, 0.045]] : [[0.86, 0.9, 0.08], [0.73, 0.94, 0.055], [0.64, 0.95, 0.036], [0.9, 0.78, 0.042]]) suds((c + a) * s, (r + b) * s, q * s);
    }
  }

  // ---------- Things that stand in the scenes ----------

  const shade = (x, cx, cy, rx, ry, color, a = 0.5) => { x.save(); x.translate(cx, cy); x.scale(1, ry / rx); glow(x, 0, 0, rx, [0, `rgb(${color} / ${a})`], [0.55, `rgb(${color} / ${a * 0.55})`], [1, `rgb(${color} / 0)`]); x.restore(); };
  const prop = (x, body, cells, paint, s, px, py, turn = 0) => { x.save(); x.translate(Math.round(px), Math.round(py)); x.rotate(turn); body(x, cells, paint, Math.round(s)); x.restore(); };
  const beam = (x, pts, a, color = '255 255 255') => poly(x, pts, `rgb(${color} / ${a})`);
  const bokeh = (x, cx, cy, R, color, a) => { circle(x, cx, cy, R, `rgb(${color} / ${a})`); x.beginPath(); x.arc(cx, cy, R * 0.93, 0, 7); x.strokeStyle = `rgb(${color} / ${Math.min(1, a * 1.3)})`; x.lineWidth = R * 0.1; x.stroke(); };
  const pearl = (x, cx, cy, R, tint = '255 255 255') => { // a soap bubble
    circle(x, cx, cy, R, orb(x, cx + R * 0.2, cy + R * 0.25, cx, cy, R, [0, `rgb(${tint} / .02)`], [0.7, `rgb(${tint} / .12)`], [1, `rgb(${tint} / .6)`]));
    x.lineCap = 'round'; x.lineWidth = R * 0.12;
    for (const [a, b, color] of [[3.4, 4.5, W(0.95)], [0.3, 1.1, 'rgb(255 190 240 / .75)'], [1.2, 1.9, 'rgb(170 240 255 / .75)']]) { x.beginPath(); x.arc(cx, cy, R * 0.78, a, b); x.strokeStyle = color; x.stroke(); }
  };
  const foam = (x, list) => { // lumps of foam, back to front
    list.forEach(([a, b, q, tint]) => circle(x, a, b, q, orb(x, a - q * 0.3, b - q * 0.45, a, b, q, [0, '#FFFFFF'], [0.62, mix(tint, '#FFFFFF', 0.72)], [1, mix(tint, '#FFFFFF', 0.25)])));
  };
  // A turned pot: profile points are [half width, height above the base]
  function pot(x, cx, base, k, profile, [light, face, edge], crackled) {
    const p = new Path2D(), side = (sign, list) => { for (let i = 1; i < list.length - 1; i++) { const [a, b] = list[i], [u, v] = list[i + 1]; p.quadraticCurveTo(cx + sign * a * k, base - b * k, cx + sign * (a + u) / 2 * k, base - (b + v) / 2 * k); } p.lineTo(cx + sign * list.at(-1)[0] * k, base - list.at(-1)[1] * k); };
    const back = [...profile].reverse(), wide = Math.max(...profile.map(q => q[0])) * k, tall = profile.at(-1)[1] * k, mouth = profile.at(-1)[0] * k;
    p.moveTo(cx - profile[0][0] * k, base); side(-1, profile); p.lineTo(cx + mouth, base - tall); side(1, back); p.closePath();
    x.fillStyle = ramp(x, cx - wide, 0, cx + wide, 0, [0, mix(face, edge, 0.25)], [0.28, light], [0.55, face], [1, edge]); x.fill(p);
    x.save(); x.clip(p);
    if (crackled) { const u = k * 34; x.beginPath(); for (let a = Math.floor(-wide / u); a < wide / u; a++) for (let b = 0; b < tall / u; b++) for (const q of cracks()) { q.forEach(([m, n], i) => x[i ? 'lineTo' : 'moveTo'](cx + (a + m) * u, base - (b + n) * u)); x.closePath(); } x.strokeStyle = `${edge}80`; x.lineWidth = k * 0.7; x.stroke(); }
    x.fillStyle = ramp(x, 0, base - tall, 0, base, [0, W(0.18)], [0.5, W(0)], [1, `${edge}A0`]); x.fillRect(cx - wide, base - tall, wide * 2, tall);
    x.restore();
    oval(x, cx, base - tall, mouth, mouth * 0.24, mix(face, '#FFFFFF', 0.3)); oval(x, cx, base - tall + mouth * 0.04, mouth * 0.84, mouth * 0.17, edge);
  }

  // ---------- Scenes ----------

  const SCENE = {
    // A bright washroom, soap stacked on the marble shelf
    soap(x, w, h, m) {
      wash(x, w, h, [0, '#0F7F86'], [0.35, '#2FB3AB'], [0.72, '#A5EBD6'], [1, '#6CC9BD']);
      const rand = seeded(5), u = w / 6, top = h * 0.735;
      for (let r = 0; r * u * 0.56 < top; r++) for (let c = -1; c < 7; c++) { const a = (c + (r % 2) / 2) * u, b = r * u * 0.56; box(x, a + 1.5 * m, b + 1.5 * m, u - 3 * m, u * 0.56 - 3 * m, 5 * m, W(0.05 + rand() * 0.09)); x.fillStyle = W(0.16); x.fillRect(a + 6 * m, b + 2.5 * m, u - 12 * m, 1.6 * m); }
      for (const [a, b] of [[-0.12, 0.2], [0.14, 0.2]]) for (const [t, l] of [[0.0, 0.17], [0.185, 0.36], [0.375, 0.6]]) beam(x, [[w * a + h * t * 0.5, h * t], [w * (a + b) + h * t * 0.5, h * t], [w * (a + b) + h * l * 0.5, h * l], [w * a + h * l * 0.5, h * l]], 0.11, '255 252 214'); // sun through the window
      const leaf = (px, py, R, turn, fill) => { oval(x, px, py, R, R * 0.62, fill, turn); line(x, [[px - Math.cos(turn) * R * 0.8, py - Math.sin(turn) * R * 0.8], [px + Math.cos(turn) * R * 0.8, py + Math.sin(turn) * R * 0.8]], W(0.35), 1.2 * m); };
      for (const [px, long, sway, seed] of [[0.03, 0.19, 0.05, 3], [0.12, 0.09, -0.02, 8], [0.97, 0.22, -0.05, 5], [0.88, 0.1, 0.03, 9]]) { // eucalyptus
        const q = seeded(seed), at = t => [w * (px + sway * t * t), h * long * t];
        line(x, Array.from({ length: 12 }, (_, i) => at(i / 11)), '#0B5A50', 2.5 * m);
        for (let i = 1; i < 12; i++) { const [a, b] = at(i / 11); for (const side of [-1, 1]) leaf(a + side * 13 * m, b + (q() - 0.5) * 8 * m, (15 - i * 0.5) * m, side * 0.45 + (q() - 0.5) * 0.5, ['#1E8F72', '#36B08A', '#64CFA4'][Math.floor(q() * 3)]); }
      }
      x.fillStyle = vertical(x, h, [0.735, '#FFFFFF'], [0.8, '#E2F6F1'], [1, '#9AD8CF']); x.fillRect(0, top, w, h);
      x.fillStyle = 'rgb(8 90 90 / .28)'; x.fillRect(0, top + 12 * m, w, 5 * m); x.fillStyle = W(0.9); x.fillRect(0, top, w, 2 * m);
      x.lineCap = 'round'; for (let i = 0; i < 7; i++) { const px = w * i / 6, py = h * (0.79 + rand() * 0.18); x.beginPath(); x.moveTo(px, py); x.bezierCurveTo(px + 40 * m, py - 16 * m, px + 50 * m, py + 26 * m, px + 110 * m, py + 4 * m); x.strokeStyle = 'rgb(60 140 140 / .22)'; x.lineWidth = (1.5 + rand() * 2.5) * m; x.stroke(); }
      const bar = (px, py, wide, tall, c, layer) => { // one hand-cut bar with a wave of colour
        const a = px - wide / 2, b = py - tall; shade(x, px, py + 2 * m, wide * 0.62, 9 * m, '6 70 76', 0.6);
        box(x, a, b, wide, tall, 8 * m, mix(c, '#0A3A44', 0.35)); box(x, a, b, wide, tall - 3 * m, 8 * m, c);
        x.save(); x.beginPath(); x.roundRect(a, b, wide, tall - 3 * m, 8 * m); x.clip();
        x.beginPath(); x.moveTo(a, py); for (let i = 0; i <= 10; i++) x.lineTo(a + wide * i / 10, b + tall * (0.55 + Math.sin(i * 0.9 + px) * 0.1)); x.lineTo(a + wide, py); x.fillStyle = layer; x.fill();
        x.fillStyle = ramp(x, 0, b, 0, py, [0, W(0.65)], [0.35, W(0.05)], [1, 'rgb(10 60 70 / .22)']); x.fillRect(a, b, wide, tall); x.restore();
        box(x, a + 9 * m, b + 5 * m, wide * 0.42, 4.5 * m, 3 * m, W(0.9));
      };
      bar(w * 0.17, top + 7 * m, 104 * m, 29 * m, '#FF7FA8', '#FFF1DC'); bar(w * 0.155, top - 21 * m, 92 * m, 27 * m, '#FFC53A', '#FF8A4A'); bar(w * 0.18, top - 47 * m, 76 * m, 25 * m, '#B48CFF', '#F3E8FF');
      bar(w * 0.86, top + 7 * m, 96 * m, 34 * m, '#4FC3FF', '#F2FBFF'); bar(w * 0.835, top - 26 * m, 78 * m, 28 * m, '#FF9A6B', '#FFE9C9');
      bar(w * 0.5, h * 0.99, 120 * m, 34 * m, '#8BE06A', '#F7FFE0');
      const cubes = ['#FF6FA0', '#FFC53A', '#6FD0FF', '#A987FF', '#7BD86B'];
      for (let i = 0; i < 26; i++) { const k = (9 + rand() * 6) * m, px = w * rand(), py = h * (0.962 + rand() * 0.034); if (Math.abs(px / w - 0.5) < 0.2) continue; box(x, px, py + k * 0.3, k, k, 3 * m, '#EFFFF8'); box(x, px, py, k, k, 3 * m, cubes[i % 5]); box(x, px + k * 0.16, py + k * 0.14, k * 0.4, k * 0.16, k * 0.08, W(0.85)); }
      for (const [a, b, q] of [[0.32, 0.7, 15], [0.4, 0.735, 8], [0.66, 0.705, 11], [0.24, 0.05, 11], [0.76, 0.19, 14]]) pearl(x, w * a, h * b, q * m);
    },

    // A peach studio with an arch, and a thread of sand that never stops falling
    sand(x, w, h, m) {
      wash(x, w, h, [0, '#D94F63'], [0.4, '#F5836B'], [0.72, '#FFC08A'], [1, '#FFD9A0']);
      const top = h * 0.725;
      for (const [cx, wide, y, a, b] of [[0.5, 0.86, 0.02, '#C8405F', '#EE7466'], [0.5, 0.62, 0.075, '#A92F57', '#D95A62']]) { // niche
        x.beginPath(); x.moveTo(w * (cx - wide / 2), top); x.lineTo(w * (cx - wide / 2), h * y + w * wide / 2); x.arc(w * cx, h * y + w * wide / 2, w * wide / 2, Math.PI, 0); x.lineTo(w * (cx + wide / 2), top); x.closePath();
        x.save(); x.fillStyle = vertical(x, h, [y, a], [0.72, b]); x.fill(); x.clip(); x.strokeStyle = 'rgb(90 10 50 / .28)'; x.lineWidth = 22 * m; x.stroke(); x.restore();
      }
      beam(x, [[0, 0], [w * 0.3, 0], [w * 1.05, top], [w * 0.5, top]], 0.1, '255 240 200');
      x.fillStyle = vertical(x, h, [0.72, '#FFE3B0'], [0.85, '#FFC788'], [1, '#E98A5E']); x.fillRect(0, top, w, h);
      const rand = seeded(9);
      const dune = (cx, base, wide, tall, [light, face, edge], seed) => { // a poured heap with one lit side
        const q = seeded(seed); shade(x, cx + wide * 0.2, base, wide * 1.15, wide * 0.16, '120 30 50', 0.5);
        const cone = () => { x.beginPath(); x.moveTo(cx - wide, base); x.quadraticCurveTo(cx - wide * 0.34, base - tall * 0.42, cx - wide * 0.06, base - tall); x.quadraticCurveTo(cx, base - tall * 1.04, cx + wide * 0.06, base - tall); x.quadraticCurveTo(cx + wide * 0.34, base - tall * 0.42, cx + wide, base); x.quadraticCurveTo(cx, base + wide * 0.17, cx - wide, base); };
        cone(); x.fillStyle = ramp(x, cx - wide, 0, cx + wide * 0.8, 0, [0, face], [0.42, light], [0.56, face], [1, edge]); x.fill(); x.save(); cone(); x.clip();
        grains(x, 420, [W(0.5), `${edge}70`, light], () => [cx + (q() * 2 - 1) * wide, base - q() * tall + wide * 0.1, (0.8 + q() * 1.4) * m]);
        for (let k = 1; k < 5; k++) { x.beginPath(); x.ellipse(cx, base - tall * (1 - k * 0.24) + wide * 0.02, wide * k * 0.16, wide * k * 0.035, 0, 0.1, 3); x.strokeStyle = `${edge}38`; x.lineWidth = 2 * m; x.stroke(); }
        x.restore();
      };
      const paints = palette(['#FF5C8A', '#FFB92E', '#38B6E8', '#8C62F0', '#35C48B'], '#3A0A30');
      const stream = (px, to, color) => { x.fillStyle = ramp(x, px - 4 * m, 0, px + 4 * m, 0, [0, mix(color, '#7A1030', 0.2)], [0.4, mix(color, '#FFFFFF', 0.55)], [1, color]); x.beginPath(); x.moveTo(px - 3.5 * m, 0); x.lineTo(px + 3.5 * m, 0); x.lineTo(px + 2 * m, to); x.lineTo(px - 2 * m, to); x.fill(); grains(x, 90, [color, mix(color, '#FFFFFF', 0.5)], () => { const t = rand(); return [px + (rand() - 0.5) * (6 + 12 * t) * m, t * to, (0.8 + rand() * 1.6) * m]; }); };
      stream(w * 0.12, h * 0.67, '#FFB92E'); stream(w * 0.9, h * 0.655, '#38B6E8');
      dune(w * 0.12, h * 0.765, 84 * m, 88 * m, paints[1], 4); dune(w * 0.9, h * 0.77, 92 * m, 102 * m, paints[2], 7);
      dune(w * 0.47, h * 0.748, 56 * m, 40 * m, paints[0], 11);
      prop(x, sand, [[0, 0]], paints[3], 36 * m, w * 0.27, h * 0.722); prop(x, sand, [[0, 0]], paints[4], 30 * m, w * 0.64, h * 0.727, 0.12);
      for (let i = 0; i < 14; i++) { x.beginPath(); for (let k = 0; k <= 20; k++) x.lineTo(w * k / 20, h * (0.958 + i * 0.006) + Math.sin(k * 0.8 + i * 0.12) * 5 * m); x.strokeStyle = i % 2 ? 'rgb(255 244 214 / .6)' : 'rgb(170 60 50 / .28)'; x.lineWidth = 3 * m; x.stroke(); }
      grains(x, 260, ['#FFFFFF', '#C9614C', '#FF5C8A', '#FFF0C0'], () => [rand() * w, h * (0.74 + rand() * 0.26), (0.8 + rand() * 1.5) * m]);
    },

    // Slime poured from the ceiling, folding over itself below
    slime(x, w, h, m) {
      wash(x, w, h, [0, '#4A0F8F'], [0.45, '#A51FC0'], [0.75, '#FF4FA8'], [1, '#8A1587']);
      glow(x, w * 0.5, h * 0.66, w * 0.95, [0, 'rgb(255 190 120 / .75)'], [1, 'rgb(255 120 180 / 0)']); glow(x, w * 0.1, h * 0.1, w * 0.7, [0, 'rgb(90 150 255 / .5)'], [1, 'rgb(90 150 255 / 0)']);
      const [lime, aqua, sun] = palette(['#8EE61E', '#1FD0E8', '#FFC21F'], '#16345A');
      const pour = (px, to, wide, [light, face, edge]) => { x.fillStyle = ramp(x, px - wide, 0, px + wide, 0, [0, mix(face, edge, 0.4)], [0.35, light], [0.6, face], [1, edge]); x.fillRect(px - wide, 0, wide * 2, to); };
      pour(w * 0.05, h * 0.7, 7 * m, lime); pour(w * 0.95, h * 0.7, 8 * m, aqua);
      const drip = (base, wide, seed, [light, face, edge], long) => {
        const q = seeded(seed), n = Math.ceil(w / wide), p = new Path2D(), tips = [];
        p.moveTo(-9, -9); p.lineTo(-9, base);
        for (let i = 0; i < n; i++) { const a = i * wide, d = base + long(i / (n - 1)) * (0.55 + q() * 0.6), R = wide * 0.31; p.quadraticCurveTo(a + wide * 0.17, base * 0.92, a + wide * 0.19, base + R); p.lineTo(a + wide * 0.19, d); p.arc(a + wide * 0.5, d, R, Math.PI, 0, true); p.lineTo(a + wide * 0.81, base + R); p.quadraticCurveTo(a + wide * 0.83, base * 0.92, a + wide, base * 0.92); tips.push([a + wide * 0.5, d, R]); }
        p.lineTo(w + 9, -9); p.closePath();
        x.save(); x.shadowColor = 'rgb(30 0 70 / .5)'; x.shadowBlur = 10 * m; x.shadowOffsetY = 5 * m; x.fillStyle = vertical(x, h * 0.25, [0, edge], [0.4, mix(face, edge, 0.35)], [1, face]); x.fill(p); x.restore();
        for (const [a, b, R] of tips) { x.lineCap = 'round'; line(x, [[a - R * 0.45, Math.max(base + R, b - R * 1.6)], [a - R * 0.45, b + R * 0.1]], W(0.55), R * 0.2); oval(x, a + R * 0.2, b + R * 0.55, R * 0.5, R * 0.2, `${light}90`, -0.4); }
      };
      const side = t => (Math.abs(t - 0.5) * 2) ** 2.6; // long at the edges, short behind the score
      drip(h * 0.03, w / 6, 5, palette(['#7A2BE8'], '#1B0350')[0], t => h * (0.02 + side(t) * 0.17)); drip(h * 0.012, w / 9, 12, palette(['#F0329B'], '#4A0450')[0], t => h * (0.012 + side(t) * 0.09));
      const fold = (cx, base, wide, rows, thick, [light, face, edge]) => { // ribbons of slime laid like thick cream
        for (let i = 0; i < rows; i++) {
          const R = wide * (1 - i / rows * 0.72), y = base - i * thick * 0.72, off = (i % 2 ? 1 : -1) * thick * 0.3;
          box(x, cx - R + off, y - thick * 0.4, R * 2, thick, thick / 2, mix(face, edge, 0.85));
          box(x, cx - R + off, y - thick / 2, R * 2, thick * 0.97, thick / 2, ramp(x, 0, y - thick / 2, 0, y + thick / 2, [0, mix(face, light, 0.7)], [0.3, face], [0.7, mix(face, edge, 0.25)], [1, mix(face, light, 0.35)]));
          x.lineCap = 'round'; x.beginPath(); x.moveTo(cx - R + off + thick * 0.28, y - thick * 0.02); x.quadraticCurveTo(cx - R + off + thick * 0.32, y - thick * 0.3, cx - R * 0.55 + off, y - thick * 0.3); x.lineTo(cx - R * 0.1 + off, y - thick * 0.3); x.strokeStyle = W(0.85); x.lineWidth = thick * 0.13; x.stroke();
          for (const [u, q] of [[0.35, 0.1], [0.55, 0.14], [0.72, 0.07]]) { circle(x, cx + R * u + off, y + thick * (q * 2 - 0.2), thick * q, `${light}C0`); circle(x, cx + R * u + off - thick * q * 0.3, y + thick * (q * 2 - 0.2 - q * 0.3), thick * q * 0.35, '#FFFFFF'); }
        }
      };
      x.fillStyle = vertical(x, h, [0.75, '#7A1FC4'], [1, '#2E0A6B']); x.beginPath(); x.moveTo(0, h * 0.765); x.quadraticCurveTo(w * 0.3, h * 0.735, w * 0.55, h * 0.765); x.quadraticCurveTo(w * 0.8, h * 0.795, w, h * 0.75); x.lineTo(w, h); x.lineTo(0, h); x.fill();
      x.beginPath(); x.moveTo(0, h * 0.772); x.quadraticCurveTo(w * 0.3, h * 0.742, w * 0.55, h * 0.772); x.quadraticCurveTo(w * 0.8, h * 0.802, w, h * 0.757); x.strokeStyle = 'rgb(240 180 255 / .75)'; x.lineWidth = 4 * m; x.stroke();
      fold(w * 0.14, h * 0.775, 82 * m, 5, 27 * m, lime); fold(w * 0.87, h * 0.78, 90 * m, 5, 29 * m, aqua); fold(w * 0.5, h * 0.772, 52 * m, 2, 22 * m, sun);
      fold(w * 0.3, h * 1.0, 130 * m, 2, 30 * m, palette(['#FF4FB0'], '#3A0660')[0]); fold(w * 0.86, h * 1.005, 90 * m, 2, 30 * m, lime);
      for (const [a, b, q] of [[0.33, 0.7, 10], [0.68, 0.695, 14], [0.6, 0.73, 6], [0.24, 0.17, 7], [0.78, 0.2, 9]]) pearl(x, w * a, h * b, q * m, '255 220 255');
    },

    // The packing table: boxes, tape and a fat roll of bubble wrap by the window
    wrap(x, w, h, m) {
      wash(x, w, h, [0, '#1C5FC2'], [0.4, '#3F93E6'], [0.74, '#A9DBFF'], [1, '#5BA3E6']);
      const u = 46 * m, top = h * 0.735, rand = seeded(15);
      for (let r = 0; r < 12; r++) for (let c = -1; c < w / u + 1; c++) { // a sheet hangs behind the table
        const px = (c + (r % 2) / 2 + 0.25) * u, py = (r + 0.4) * u * 0.87, R = u * 0.4, a = 1 - r / 14;
        circle(x, px + 2 * m, py + 3 * m, R, `rgb(10 50 130 / ${0.22 * a})`); circle(x, px, py, R, orb(x, px + R * 0.3, py + R * 0.4, px, py, R, [0, W(0.2 * a)], [0.7, W(0.05 * a)], [1, W(0.24 * a)]));
        x.beginPath(); x.arc(px, py, R * 0.66, 3.5, 4.6); x.strokeStyle = W(0.55 * a); x.lineWidth = R * 0.16; x.lineCap = 'round'; x.stroke();
      }
      beam(x, [[w * 0.55, 0], [w * 1.0, 0], [w * 0.55, top], [w * -0.1, top]], 0.09);
      x.fillStyle = vertical(x, h, [0.735, '#F6C98E'], [0.8, '#E2A864'], [1, '#A8653A']); x.fillRect(0, top, w, h); x.fillStyle = '#FFE4BC'; x.fillRect(0, top, w, 3 * m);
      for (let i = 0; i < 9; i++) { const y = h * (0.76 + i * 0.028); x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(w * 0.3, y - 6 * m, w * 0.6, y + 8 * m, w, y); x.strokeStyle = 'rgb(120 60 20 / .22)'; x.lineWidth = (1 + rand() * 2) * m; x.stroke(); }
      const carton = (px, base, wide, tall, tape) => {
        const d = wide * 0.16; shade(x, px + wide / 2, base, wide * 0.75, 10 * m, '70 30 10', 0.6);
        x.fillStyle = ramp(x, 0, base - tall, 0, base, [0, '#E6A862'], [1, '#C27F3E']); x.fillRect(px, base - tall, wide, tall);
        poly(x, [[px, base - tall], [px + d, base - tall - d], [px + wide + d, base - tall - d], [px + wide, base - tall]], '#F7CB92'); poly(x, [[px + wide, base], [px + wide, base - tall], [px + wide + d, base - tall - d], [px + wide + d, base - d]], '#9A5C2A');
        x.fillStyle = tape; x.fillRect(px + wide * 0.4, base - tall, wide * 0.2, tall * 0.42); poly(x, [[px + wide * 0.4, base - tall], [px + wide * 0.4 + d, base - tall - d], [px + wide * 0.6 + d, base - tall - d], [px + wide * 0.6, base - tall]], mix(tape, '#FFFFFF', 0.4));
        x.fillStyle = W(0.35); x.fillRect(px + 2 * m, base - tall + 2 * m, 3 * m, tall - 4 * m);
        x.strokeStyle = 'rgb(110 60 20 / .7)'; x.lineWidth = 2 * m; x.strokeRect(px + wide * 0.1, base - tall * 0.42, wide * 0.24, tall * 0.26);
      };
      carton(-14 * m, h * 0.762, 98 * m, 74 * m, '#FF5C7A'); carton(22 * m, h * 0.762 - 74 * m, 58 * m, 40 * m, '#FFD23B'); carton(w * 0.42, h * 0.758, 62 * m, 38 * m, '#35C48B');
      const cx = w * 0.85, cy = h * 0.705, R = 56 * m; // the roll
      shade(x, cx, cy + R, R * 1.4, 12 * m, '70 30 10', 0.6); circle(x, cx, cy, R, '#2E86DE');
      for (let k = 0; k < 5; k++) { const q = R * (1 - k * 0.15); circle(x, cx, cy, q, k % 2 ? '#8CCBFF' : '#4FA6F2'); const n = 22 - k * 3; for (let i = 0; i < n; i++) circle(x, cx + Math.cos(i / n * TAU + k) * q * 0.93, cy + Math.sin(i / n * TAU + k) * q * 0.93, q * 0.095, i / n > 0.45 && i / n < 0.85 ? '#FFFFFF' : '#BFE4FF'); }
      circle(x, cx, cy, R * 0.27, '#D99A55'); circle(x, cx, cy, R * 0.19, '#6B3A1A');
      prop(x, wrap, [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4]], palette(['#4FB4FF'], '#0B2A6A')[0], 34 * m, w * 0.5, h * 0.963); prop(x, wrap, [[0, 0], [0, 1], [0, 2]], palette(['#FF6FA8'], '#4A0A40')[0], 34 * m, w * 0.03, h * 0.966);
    },

    // Inside a warm hive that opens on a flower meadow
    honey(x, w, h, m) {
      wash(x, w, h, [0, '#6E2A04'], [0.24, '#B9580A'], [0.62, '#FFC63A'], [0.76, '#FFE991'], [1, '#C96A0A']);
      glow(x, w * 0.5, h * 0.62, w * 1.0, [0, 'rgb(255 250 200 / .95)'], [1, 'rgb(255 230 120 / 0)']);
      const rand = seeded(19), R = 33 * m, dx = R * 1.732, dy = R * 1.5;
      hills(x, w, h, h * 0.755, 2, '#A9C93A', 3); hills(x, w, h, h * 0.79, 3, '#6FA32A', 6);
      for (let i = 0; i < 26; i++) { // daisies
        const px = rand() * w, py = h * (0.755 + rand() * 0.05), q = (4 + rand() * 5) * m, stem = 16 * m;
        line(x, [[px, py], [px + 2 * m, py + stem]], '#3F7A1E', 2 * m); for (let k = 0; k < 8; k++) oval(x, px + Math.cos(k * 0.785) * q * 0.75, py + Math.sin(k * 0.785) * q * 0.6, q * 0.42, q * 0.24, i % 3 ? '#FFFFFF' : '#FFB0C8', k * 0.785); circle(x, px, py, q * 0.38, '#FFB300');
      }
      for (let r = -1; r < 15; r++) for (let c = -1; c < 8; c++) { // comb grows in from the edges
        const px = (c + (r & 1) / 2) * dx, py = r * dy, u = px / w, v = py / h, near = Math.min(u, 1 - u) + Math.max(0, v - 0.02) * 0.62 + (rand() - 0.5) * 0.1;
        if (near > 0.24 && v > 0.045 + rand() * 0.05) continue;
        const full = rand();
        x.lineJoin = 'round'; poly(x, hex(px, py + 3 * m, R * 1.04), '#5E2402'); poly(x, hex(px, py, R * 1.02), '#FFC652'); poly(x, hex(px, py + 1.5 * m, R * 0.97), '#D98A1C'); poly(x, hex(px, py, R * 0.8), '#6E2C04');
        poly(x, hex(px, py + 2 * m, R * 0.74), full < 0.72 ? ramp(x, 0, py - R, 0, py + R, [0, '#A84E04'], [0.5, '#EE8E0C'], [1, '#FFD860']) : ramp(x, 0, py - R, 0, py + R, [0, '#4A1C02'], [1, '#A3560C']));
        if (full < 0.72) { x.lineCap = 'round'; line(x, [[px - R * 0.5, py + R * 0.12], [px - R * 0.5, py - R * 0.24], [px - R * 0.14, py - R * 0.46]], W(0.7), R * 0.11); }
      }
      const thread = (px, to, wide) => { box(x, px - wide, 0, wide * 2, to, wide, ramp(x, px - wide, 0, px + wide, 0, [0, '#C25E02'], [0.35, '#FFE98A'], [0.6, '#FFB21C'], [1, '#B85402'])); };
      thread(w * 0.79, h * 0.7, 4.5 * m);
      x.beginPath(); x.moveTo(0, h * 0.955); x.quadraticCurveTo(w * 0.25, h * 0.935, w * 0.5, h * 0.957); x.quadraticCurveTo(w * 0.75, h * 0.975, w, h * 0.945); x.lineTo(w, h); x.lineTo(0, h); x.fillStyle = vertical(x, h, [0.94, '#FFD24A'], [0.96, '#F59A0E'], [1, '#B85404']); x.fill();
      x.beginPath(); x.moveTo(0, h * 0.961); x.quadraticCurveTo(w * 0.25, h * 0.941, w * 0.5, h * 0.963); x.strokeStyle = W(0.8); x.lineWidth = 4 * m; x.lineCap = 'round'; x.stroke();
      const jx = w * 0.79, jy = h * 0.785, jw = 45 * m, jh = 88 * m; // the jar
      shade(x, jx, jy, jw * 1.5, 12 * m, '60 40 0', 0.5); box(x, jx - jw, jy - jh, jw * 2, jh, 17 * m, 'rgb(255 250 225 / .55)'); box(x, jx - jw + 5 * m, jy - jh * 0.72, jw * 2 - 10 * m, jh * 0.72 - 5 * m, 14 * m, ramp(x, jx - jw, 0, jx + jw, 0, [0, '#E07A06'], [0.35, '#FFC93A'], [0.7, '#F59A0E'], [1, '#B65203']));
      oval(x, jx, jy - jh * 0.72, jw - 5 * m, 7 * m, '#FFDF7A'); box(x, jx - jw * 0.92, jy - jh - 9 * m, jw * 1.84, 13 * m, 6 * m, '#FFF6D8'); box(x, jx - jw * 0.72, jy - jh * 0.8, 8 * m, jh * 0.55, 4 * m, W(0.85));
      const bee = (px, py, k, turn) => { x.save(); x.translate(px, py); x.rotate(turn); x.scale(k, k); oval(x, -3, -9, 5, 9, W(0.8), -0.5); oval(x, 4, -9, 5, 9, W(0.75), 0.4); oval(x, 0, 0, 11, 7.5, '#FFC21A'); x.save(); x.beginPath(); x.ellipse(0, 0, 11, 7.5, 0, 0, 7); x.clip(); x.fillStyle = '#3A1804'; x.fillRect(-6, -9, 4, 18); x.fillRect(1, -9, 4, 18); x.restore(); circle(x, 11, -1, 4.6, '#3A1804'); circle(x, 12.500, -2.200, 1.3, '#FFFFFF'); oval(x, -2, -4.500, 5, 1.4, W(0.6)); x.restore(); };
      bee(w * 0.36, h * 0.705, 1.25 * m, -0.2); bee(w * 0.52, h * 0.735, 0.85 * m, 0.15); bee(w * 0.28, h * 0.19, 0.9 * m, -0.15);
      const sx = w * 0.13, sy = h * 0.765; shade(x, sx, sy, 60 * m, 9 * m, '60 40 0', 0.5); // a straw hive
      for (let i = 0; i < 6; i++) { const q = [52, 53, 49, 41, 29, 14][i] * m, y = sy - 9 * m - i * 14.500 * m; box(x, sx - q, y - 9 * m, q * 2, 17 * m, 8.500 * m, '#9A5208'); box(x, sx - q, y - 9 * m, q * 2, 14.500 * m, 7 * m, ramp(x, sx - q, 0, sx + q, 0, [0, '#D98A1C'], [0.35, '#FFDF86'], [1, '#C06A0C'])); }
      oval(x, sx, sy - 13 * m, 11 * m, 12 * m, '#4A1C02');
    },

    // A desk at night, rain on the window, the city out of focus
    rain(x, w, h, m) {
      wash(x, w, h, [0, '#0A1238'], [0.35, '#152B6B'], [0.62, '#2A4FA0'], [0.73, '#3E62B4'], [1, '#0A0F2C']);
      const rand = seeded(25), top = h * 0.735, tints = ['255 190 90', '255 110 150', '90 220 255', '170 140 255', '255 235 170', '110 255 200'];
      for (let i = 0, px = -8 * m; px < w; i++) { const wide = (30 + rand() * 40) * m, tall = h * (0.12 + rand() * 0.34); x.fillStyle = `rgb(${10 + (i % 3) * 8} ${20 + (i % 3) * 10} ${66 + (i % 3) * 16} / .8)`; x.fillRect(px, top - tall, wide, tall); px += wide * 0.86; }
      for (let i = 0; i < 60; i++) { const t = rand(); bokeh(x, rand() * w, h * (0.3 + t * 0.44), (5 + rand() * 17) * m, tints[i % 6], 0.14 + rand() * 0.3); }
      for (let i = 0; i < 22; i++) bokeh(x, (i + rand()) / 22 * w, h * (0.675 + rand() * 0.055), (6 + rand() * 13) * m, tints[(i * 5) % 6], 0.3 + rand() * 0.35);
      for (const [a, b, q, k] of [[0.06, 0.06, 30, 1], [0.19, 0.03, 19, 2], [0.1, 0.17, 22, 3], [0.93, 0.05, 32, 0], [0.8, 0.025, 17, 5], [0.9, 0.18, 24, 2], [0.38, 0.015, 15, 4], [0.62, 0.02, 20, 3], [0.27, 0.19, 12, 0], [0.73, 0.2, 15, 1]]) bokeh(x, w * a, h * b, q * m, tints[k], 0.24);
      for (let i = 0; i < 26; i++) { const px = rand() * w, y = rand() * h * 0.6, long = (30 + rand() * 120) * m; x.fillStyle = ramp(x, 0, y, 0, y + long, [0, W(0)], [1, W(0.22)]); x.fillRect(px, y, 2 * m, long); circle(x, px + m, y + long, 3 * m, W(0.55)); }
      for (let i = 0; i < 230; i++) { const px = rand() * w, py = rand() * top, q = (1 + rand() ** 3 * 5) * m; oval(x, px, py, q, q * 1.18, 'rgb(8 16 56 / .42)'); oval(x, px + q * 0.1, py + q * 0.3, q * 0.72, q * 0.74, 'rgb(170 210 255 / .42)'); circle(x, px - q * 0.32, py - q * 0.42, q * 0.26, W(0.95)); }
      x.fillStyle = '#0B1030'; x.fillRect(0, 0, 9 * m, top); x.fillRect(w - 9 * m, 0, 9 * m, top); x.fillRect(0, 0, w, 7 * m); x.fillStyle = 'rgb(130 160 255 / .35)'; x.fillRect(8 * m, 0, 1.5 * m, top); x.fillRect(w - 9 * m, 0, 1.5 * m, top);
      x.fillStyle = vertical(x, h, [0.735, '#5B3A6E'], [0.75, '#33224F'], [1, '#0C0A24']); x.fillRect(0, top, w, h); x.fillStyle = 'rgb(255 210 170 / .6)'; x.fillRect(0, top, w, 2.5 * m);
      const lx = w * 0.86, ly = h * 0.685; // lamp
      glow(x, lx - 8 * m, ly + 8 * m, 190 * m, [0, 'rgb(255 190 90 / .75)'], [0.4, 'rgb(255 160 70 / .28)'], [1, 'rgb(255 140 60 / 0)']); shade(x, lx - 6 * m, h * 0.755, 120 * m, 16 * m, '255 200 110', 0.8);
      x.lineCap = 'round'; line(x, [[lx + 24 * m, h * 0.752], [lx + 30 * m, ly - 22 * m], [lx, ly - 18 * m]], '#1A1B40', 6 * m); oval(x, lx + 24 * m, h * 0.755, 24 * m, 5 * m, '#1A1B40');
      poly(x, [[lx - 12 * m, ly - 24 * m], [lx + 12 * m, ly - 24 * m], [lx + 30 * m, ly + 10 * m], [lx - 30 * m, ly + 10 * m]], ramp(x, lx - 30 * m, 0, lx + 30 * m, 0, [0, '#FF7A5C'], [0.35, '#FFB48A'], [1, '#B02E4A'])); oval(x, lx, ly + 10 * m, 30 * m, 6 * m, '#FFF3C4');
      const cx = w * 0.13, cy = h * 0.76; // mug
      shade(x, cx, cy, 44 * m, 9 * m, '0 0 20', 0.7); x.beginPath(); x.arc(cx + 25 * m, cy - 23 * m, 12 * m, -1.4, 1.5); x.strokeStyle = '#2B9CB8'; x.lineWidth = 6 * m; x.stroke();
      box(x, cx - 25 * m, cy - 46 * m, 50 * m, 46 * m, 9 * m, ramp(x, cx - 25 * m, 0, cx + 25 * m, 0, [0, '#1F7F9E'], [0.3, '#7CE3F2'], [0.6, '#2FA9C6'], [1, '#12536E'])); oval(x, cx, cy - 45 * m, 24 * m, 6 * m, '#C9F6FF'); oval(x, cx, cy - 44 * m, 20 * m, 4.500 * m, '#5B2C1A');
      for (const [a, b] of [[-8, 0], [5, 8]]) { x.beginPath(); x.moveTo(cx + a * m, cy - 52 * m - b * m); x.bezierCurveTo(cx + (a - 14) * m, cy - 74 * m, cx + (a + 14) * m, cy - 88 * m, cx + a * m, cy - 112 * m); x.strokeStyle = W(0.2); x.lineWidth = 7 * m; x.stroke(); }
      const keys = palette(['#FF4F7B', '#FFB02E', '#3BD6C0', '#4F8DFF', '#A06BFF'], '#0A0828'); // the keyboard peeks out
      shade(x, w * 0.475, h * 0.77, w * 0.27, 11 * m, '120 170 255', 0.55); poly(x, [[w * 0.3, h * 0.739], [w * 0.65, h * 0.739], [w * 0.69, h * 0.768], [w * 0.26, h * 0.768]], '#141736'); box(x, w * 0.26, h * 0.766, w * 0.43, 6 * m, 3 * m, '#070820');
      for (let r = 0; r < 2; r++) for (let i = 0; i < 11 - r; i++) { const from = w * (0.303 - r * 0.019), wide = w * (0.344 + r * 0.038) / (11 - r), px = from + i * wide, y = h * (0.7405 + r * 0.013), tall = (9.500 + r * 1.500) * m; box(x, px + m, y + 2 * m, wide - 2 * m, tall, 3 * m, keys[(i * 2 + r) % 5][2]); box(x, px + m, y, wide - 2 * m, tall - m, 3 * m, ramp(x, 0, y, 0, y + tall, [0, keys[(i * 2 + r) % 5][0]], [1, keys[(i * 2 + r) % 5][1]])); }
      for (let i = 0; i < 10; i++) prop(x, keycap, [[0, 0]], keys[(i * 2) % 5], 40 * m, i * 40 * m - 5 * m, h * 0.961);
    },

    // Late sun through a jar of marbles, and colours spilled over the floorboards
    glass(x, w, h, m) {
      wash(x, w, h, [0, '#5B4BC4'], [0.35, '#8E77E8'], [0.72, '#FFC9B8'], [1, '#E9A06A']);
      const rand = seeded(35), top = h * 0.715, paints = palette(['#F2304F', '#FF9A1F', '#FFD21F', '#1FBF6B', '#1F8FF5', '#9A45F0', '#FF55B0'], '#14062A');
      glow(x, w * 0.75, h * 0.05, w * 0.95, [0, 'rgb(255 190 170 / .75)'], [1, 'rgb(255 170 190 / 0)']);
      x.save(); x.beginPath(); // four bright panes on the wall, with the shadow of a branch across them
      for (const [a, b] of [[0.02, 0.2], [0.24, 0.2]]) for (const [t, l] of [[0.012, 0.115], [0.127, 0.23], [0.242, 0.4]]) { const p = (u, v) => [w * (0.5 + u) - h * v * 0.3, h * (v + (u - 0.2) * 0.05)]; [p(a, t), p(a + b, t), p(a + b, l), p(a, l)].forEach((q, i) => x[i ? 'lineTo' : 'moveTo'](...q)); x.closePath(); }
      x.fillStyle = 'rgb(255 214 150 / .42)'; x.fill(); x.clip(); x.lineCap = 'round';
      const twig = (px, py, long, turn, k) => { x.save(); x.translate(px, py); x.rotate(turn); line(x, [[0, 0], [long, 0]], 'rgb(96 66 176 / .42)', 3 * m); for (let i = 1; i < k; i++) for (const side of [-1, 1]) oval(x, long * i / k + 9 * m, side * 12 * m, 15 * m, 6 * m, 'rgb(96 66 176 / .42)', side * 0.6); oval(x, long + 9 * m, 0, 15 * m, 6 * m, 'rgb(96 66 176 / .42)'); x.restore(); };
      twig(w * 1.0, h * 0.02, 190 * m, 2.62, 7); twig(w * 0.9, h * 0.2, 150 * m, 3.35, 6);
      x.restore();
      x.fillStyle = '#FFF1E4'; x.fillRect(0, top - 15 * m, w, 15 * m); x.fillStyle = 'rgb(150 80 120 / .35)'; x.fillRect(0, top - 4 * m, w, 4 * m);
      x.fillStyle = vertical(x, h, [0.715, '#F2A860'], [0.85, '#D27F3E'], [1, '#8E4522']); x.fillRect(0, top, w, h);
      for (let i = -7; i <= 7; i++) line(x, [[w * 0.5 + i * 38 * m, top], [w * 0.5 + i * 92 * m, h]], 'rgb(110 45 20 / .5)', 2 * m);
      for (let i = 0; i < 40; i++) { const px = rand(), py = rand(); line(x, [[w * px, top + (h - top) * py], [w * px + (px - 0.5) * 60 * m, top + (h - top) * py + 26 * m]], i % 2 ? 'rgb(255 220 160 / .3)' : 'rgb(110 45 20 / .22)', 1.5 * m); }
      beam(x, [[w * 0.36, top], [w * 0.86, top], [w * 0.6, h], [w * -0.15, h]], 0.24, '255 226 150');
      const rolled = (px, py, R, k) => { const [, face] = paints[k]; shade(x, px + R * 0.5, py + R * 0.8, R * 1.5, R * 0.45, '70 20 20', 0.6); shade(x, px - R * 1.4, py + R * 1.05, R * 1.5, R * 0.42, rgb(face).join(' '), 0.95); shade(x, px - R * 1.2, py + R * 1.0, R * 0.55, R * 0.18, '255 255 255', 0.9); ball(x, px, py, R, paints[k], k * 1.3); };
      const jx = w * 0.17, jy = h * 0.765, jw = 54 * m, jh = 128 * m; // the jar
      shade(x, jx, jy, jw * 1.5, 13 * m, '70 20 20', 0.6); for (let i = 0; i < 5; i++) shade(x, jx - 30 * m + i * 26 * m, jy + (14 + i % 2 * 8) * m, 36 * m, 9 * m, rgb(paints[(i * 2) % 7][1]).join(' '), 0.8);
      box(x, jx - jw, jy - jh, jw * 2, jh, 20 * m, 'rgb(235 240 255 / .4)');
      x.save(); x.beginPath(); x.roundRect(jx - jw + 3 * m, jy - jh, jw * 2 - 6 * m, jh - 3 * m, 18 * m); x.clip();
      for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) ball(x, jx - jw + (17 + c * 26 + (r % 2) * 11) * m, jy - (17 + r * 23) * m, 14.500 * m, paints[(r * 3 + c * 2) % 7], r + c * 2);
      x.restore();
      box(x, jx - jw + 5 * m, jy - jh + 14 * m, 7 * m, jh * 0.72, 4 * m, W(0.8)); box(x, jx + jw - 13 * m, jy - jh + 26 * m, 4 * m, jh * 0.5, 2 * m, W(0.55)); box(x, jx - jw * 0.9, jy - jh - 8 * m, jw * 1.8, 13 * m, 6.500 * m, 'rgb(255 255 255 / .85)');
      rolled(w * 0.44, h * 0.738, 13 * m, 1); rolled(w * 0.6, h * 0.75, 17 * m, 4); rolled(w * 0.87, h * 0.742, 25 * m, 0); rolled(w * 0.75, h * 0.735, 11 * m, 3); rolled(w * 0.12, h * 0.975, 19 * m, 5); rolled(w * 0.52, h * 0.982, 15 * m, 2); rolled(w * 0.9, h * 0.975, 18 * m, 6);
    },

    // A quiet tea room: crackled pots on the shelf, bamboo in the moon window
    kiln(x, w, h, m) {
      wash(x, w, h, [0, '#063B3A'], [0.4, '#0E6A5F'], [0.74, '#2E9A80'], [1, '#04302E']);
      const rand = seeded(45), top = h * 0.738, R = w * 0.43, cx = w * 0.5, cy = h * 0.235;
      for (let i = 0; i < 9; i++) { x.fillStyle = i % 2 ? 'rgb(255 255 255 / .025)' : 'rgb(0 20 30 / .06)'; x.fillRect(i * w / 9, 0, w / 9, top); }
      circle(x, cx, cy, R * 1.07, '#5A2E14'); circle(x, cx, cy - 2 * m, R * 1.04, '#A9642E'); circle(x, cx, cy, R, '#3B1D0C');
      x.save(); x.beginPath(); x.arc(cx, cy, R * 0.97, 0, 7); x.clip(); // the garden in the mist
      x.fillStyle = ramp(x, 0, cy - R, 0, cy + R, [0, '#0C5654'], [0.28, '#23827A'], [0.55, '#6CC29C'], [1, '#F6E3A4']); x.fillRect(0, cy - R, w, R * 2); glow(x, cx + R * 0.55, cy + R * 0.1, R * 0.8, [0, 'rgb(255 240 180 / .7)'], [1, 'rgb(255 246 200 / 0)']);
      for (let i = 0; i < 9; i++) { // bamboo
        const px = cx - R + (i + 0.3) * R * 0.24, far = i % 3 === 0, fill = far ? '#2F9180' : '#0A4A40', wide = (far ? 5 : 8) * m;
        x.fillStyle = fill; x.fillRect(px, cy - R, wide, R * 2); x.fillStyle = W(0.25); x.fillRect(px + 1.5 * m, cy - R, 1.5 * m, R * 2); for (let k = 0; k < 6; k++) { x.fillStyle = far ? '#5DB89C' : '#3FA07E'; x.fillRect(px - m, cy - R + (k + (i % 4) * 0.25) * R * 0.38, wide + 2 * m, 2.5 * m); }
        for (let k = 0; k < 5; k++) { const y = cy - R + rand() * R * 1.8, d = k % 2 ? 1 : -1; oval(x, px + d * 20 * m, y + 8 * m, 20 * m, 4.500 * m, fill, d * 0.5); }
      }
      x.restore();
      x.strokeStyle = 'rgb(255 214 150 / .5)'; x.lineWidth = 2 * m; x.beginPath(); x.arc(cx, cy, R * 1.05, 3.3, 5.2); x.stroke();
      x.fillStyle = vertical(x, h, [0.738, '#B86E34'], [0.753, '#7A431C'], [0.754, '#3A1C0C'], [0.785, '#175047'], [1, '#062C2A']); x.fillRect(0, top, w, h); x.fillStyle = '#F0B06A'; x.fillRect(0, top, w, 2.5 * m);
      const [celadon, sky, plum, amber] = palette(['#5CC7A0', '#2F8FC9', '#C24A6E', '#E89A2E'], '#04201E'), stand = (k, px, profile, paint) => { shade(x, w * px, top + 4 * m, 52 * k * m, 8 * m, '10 10 5', 0.7); pot(x, w * px, top + 4 * m, k * m, profile, paint, true); };
      stand(1, 0.13, [[17, 0], [20, 4], [38, 34], [40, 58], [17, 82], [11, 92], [13, 106], [17, 112]], celadon);
      stand(0.8, 0.31, [[13, 0], [16, 3], [35, 22], [38, 40], [24, 56], [22, 62]], plum);
      stand(1, 0.86, [[21, 0], [26, 5], [44, 30], [46, 54], [32, 78], [19, 86], [21, 94]], sky);
      stand(0.72, 0.665, [[14, 0], [15, 5], [30, 14], [42, 38], [43, 44]], amber);
      for (const px of [0.44, 0.545]) { shade(x, w * px, top + 4 * m, 19 * m, 5 * m, '10 10 5', 0.7); pot(x, w * px, top + 4 * m, 0.42 * m, [[14, 0], [15, 5], [30, 14], [38, 40], [39, 46]], celadon, false); }
      x.lineCap = 'round'; for (const [a, b] of [[0.44, 0], [0.545, 1.500]]) { x.beginPath(); x.moveTo(w * a, top - 20 * m); x.bezierCurveTo(w * a - 9 * m, top - 34 * m, w * a + 9 * m, top - 44 * m, w * a + b * m, top - 58 * m); x.strokeStyle = W(0.25); x.lineWidth = 5 * m; x.stroke(); }
      for (let i = 0; i < 7; i++) prop(x, glaze, [[0, 0]], [celadon, sky, amber, plum][i % 4], 56 * m, i * 57 * m - 3 * m, h * 0.96); // a tiled floor
    },

    // A writing desk by candlelight, letters waiting for their seal
    letters(x, w, h, m) {
      wash(x, w, h, [0, '#3A0A1E'], [0.4, '#7A1830'], [0.72, '#B8402E'], [1, '#2A0812']);
      const rand = seeded(55), top = h * 0.725;
      for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) { const a = (i * 0.26 - 0.01) * w, b = h * (-0.02 + k * 0.25), wide = w * 0.23, tall = h * 0.225; box(x, a, b, wide, tall, 5 * m, 'rgb(20 0 12 / .28)'); box(x, a + 7 * m, b + 7 * m, wide - 14 * m, tall - 14 * m, 4 * m, 'rgb(255 170 120 / .07)'); x.fillStyle = 'rgb(255 180 130 / .2)'; x.fillRect(a + 7 * m, b + 7 * m, wide - 14 * m, 1.5 * m); } // panelled wall
      const shelf = (y, from, to, tall, seed) => { // old books, half lost in the dark
        const q = seeded(seed), inks = ['#8E1F3A', '#A8501E', '#2E5A6E', '#5B2A6E', '#7A6A24', '#B03A3A'];
        for (let px = from; px < to;) { const wide = (9 + q() * 13) * m, high = tall * (0.68 + q() * 0.32), ink = inks[Math.floor(q() * 6)]; box(x, px, y - high, wide - 1.2 * m, high, 2 * m, ramp(x, px, 0, px + wide, 0, [0, mix(ink, '#FF9A5A', 0.25)], [0.4, ink], [1, mix(ink, '#1A0410', 0.65)])); x.fillStyle = 'rgb(255 206 120 / .55)'; for (const k of [0.16, 0.22, 0.8]) x.fillRect(px + 1.500 * m, y - high * (1 - k), wide - 4.500 * m, 1.300 * m); px += wide; }
        x.fillStyle = '#2A0812'; x.fillRect(from - 5 * m, y, to - from + 12 * m, 9 * m); x.fillStyle = '#C46A3A'; x.fillRect(from - 5 * m, y, to - from + 12 * m, 2 * m); shade(x, (from + to) / 2, y + 14 * m, (to - from) * 0.6, 12 * m, '20 0 10', 0.6);
      };
      shelf(h * 0.072, -4 * m, w, 48 * m, 7); shelf(h * 0.205, -4 * m, w * 0.17, 58 * m, 13); shelf(h * 0.205, w * 0.84, w, 58 * m, 21);
      const cx = w * 0.86, flame = h * 0.612;
      glow(x, cx, flame, w * 0.95, [0, 'rgb(255 205 110 / .85)'], [0.35, 'rgb(255 140 60 / .35)'], [1, 'rgb(255 110 50 / 0)']); glow(x, w * 0.14, h * 0.67, w * 0.45, [0, 'rgb(255 190 100 / .6)'], [1, 'rgb(255 110 50 / 0)']);
      x.fillStyle = vertical(x, h, [0.725, '#A85428'], [0.8, '#6E2E18'], [1, '#26090A']); x.fillRect(0, top, w, h); x.fillStyle = '#F0A060'; x.fillRect(0, top, w, 2.5 * m);
      for (let i = 0; i < 10; i++) { const y = top + (h - top) * (i + 0.5) / 10; x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(w * 0.35, y - 9 * m, w * 0.6, y + 10 * m, w, y - 3 * m); x.strokeStyle = 'rgb(40 8 6 / .4)'; x.lineWidth = (1 + rand() * 2.5) * m; x.stroke(); }
      shade(x, cx, h * 0.76, 130 * m, 24 * m, '255 200 110', 0.7);
      const candle = (px, base, wide, tall, fy) => {
        oval(x, px, base, wide * 1.9, wide * 0.42, '#7A4A10'); oval(x, px, base - 3 * m, wide * 1.9, wide * 0.42, '#F2B63C'); oval(x, px, base - 3 * m, wide * 1.45, wide * 0.28, '#B87818');
        box(x, px - wide, base - tall, wide * 2, tall - 2 * m, 5 * m, ramp(x, px - wide, 0, px + wide, 0, [0, '#E8B890'], [0.35, '#FFF8E6'], [1, '#C98A68'])); x.fillStyle = ramp(x, 0, base - tall, 0, base, [0, 'rgb(255 170 60 / .75)'], [0.5, 'rgb(255 170 60 / 0)']); x.fillRect(px - wide, base - tall, wide * 2, tall);
        for (const [a, l] of [[-0.8, 0.4], [-0.25, 0.22], [0.55, 0.5]]) box(x, px + a * wide - 3.5 * m, base - tall - 2 * m, 7 * m, tall * l, 3.500 * m, '#FFFDF2');
        oval(x, px, base - tall, wide, wide * 0.25, '#FFE7A8'); line(x, [[px, base - tall], [px, fy + 8 * m]], '#3A1608', 2 * m);
        const drop = (k, fill) => { x.beginPath(); x.moveTo(px, fy - 24 * k * m); x.bezierCurveTo(px + 13 * k * m, fy - 4 * k * m, px + 9 * k * m, fy + 11 * k * m, px, fy + 11 * k * m); x.bezierCurveTo(px - 9 * k * m, fy + 11 * k * m, px - 13 * k * m, fy - 4 * k * m, px, fy - 24 * k * m); x.fillStyle = fill; x.fill(); };
        x.save(); x.shadowColor = '#FFB03A'; x.shadowBlur = 26 * m; drop(1.1, '#FFA21F'); x.restore(); drop(0.8, '#FFD84A'); drop(0.48, '#FFFFFF');
      };
      candle(cx, h * 0.758, 21 * m, 78 * m, h * 0.758 - 96 * m); candle(w * 0.13, h * 0.75, 15 * m, 48 * m, h * 0.75 - 64 * m);
      const [ruby, , jade, blue] = palette(['#E0203C', '#FFB01F', '#1FA86B', '#2A6FE8'], '#2A0418');
      const letter = (px, py, wide, turn, paint, paper) => {
        const tall = wide * 0.62; x.save(); x.translate(px, py); x.rotate(turn); box(x, -wide / 2 + 3 * m, -tall / 2 + 5 * m, wide, tall, 3 * m, 'rgb(30 4 6 / .5)'); box(x, -wide / 2, -tall / 2, wide, tall, 3 * m, paper);
        poly(x, [[-wide / 2, tall / 2], [0, -tall * 0.02], [wide / 2, tall / 2]], mix(paper, '#B06A40', 0.14)); poly(x, [[-wide / 2, -tall / 2], [0, tall * 0.2], [wide / 2, -tall / 2]], mix(paper, '#7A3A20', 0.3)); poly(x, [[-wide / 2, -tall / 2], [0, tall * 0.16], [wide / 2, -tall / 2]], mix(paper, '#FFFFFF', 0.45)); x.restore();
        const s = Math.round(wide * 0.3); prop(x, seal, [[0, 0]], paint, s, px - s / 2, py - s / 2 + tall * 0.1);
      };
      letter(w * 0.43, h * 0.752, 118 * m, -0.07, ruby, '#F7DFB4'); letter(w * 0.2, h * 1.0, 130 * m, 0.08, jade, '#F2D3A6'); letter(w * 0.66, h * 1.002, 132 * m, -0.05, blue, '#FBE8C6');
      x.lineCap = 'round'; x.beginPath(); x.moveTo(w * 0.62, h * 0.765); x.quadraticCurveTo(w * 0.7, h * 0.72, w * 0.71, h * 0.665); x.strokeStyle = '#FFF0D8'; x.lineWidth = 2.5 * m; x.stroke(); // quill
      x.beginPath(); x.moveTo(w * 0.66, h * 0.742); x.bezierCurveTo(w * 0.61, h * 0.7, w * 0.66, h * 0.665, w * 0.72, h * 0.645); x.bezierCurveTo(w * 0.76, h * 0.69, w * 0.72, h * 0.73, w * 0.66, h * 0.742); x.fillStyle = ramp(x, w * 0.63, 0, w * 0.74, 0, [0, '#FFFFFF'], [1, '#FFB59A']); x.fill(); line(x, [[w * 0.655, h * 0.744], [w * 0.7, h * 0.7], [w * 0.715, h * 0.655]], '#C9705A', 1.5 * m);
    },

    // A dark product studio, steel balls holding each other up
    orbit(x, w, h, m) {
      wash(x, w, h, [0, '#1A1230'], [0.4, '#3A2160'], [0.7, '#FF6A4A'], [0.735, '#FFB45A'], [0.736, '#3A1E50'], [1, '#0C0818']);
      const paints = palette(['#FF3B5C', '#FF9A1F', '#FFD21F', '#1FC98A', '#2A9BFF', '#9A5BFF', '#FF5CC0'], '#0A0620'), chrome = ['#FFFFFF', '#B9BED6', '#2A2848'], top = h * 0.736;
      circle(x, w * 0.5, h * 0.7, w * 0.42, vertical(x, h, [0.47, '#FFD86A'], [0.73, '#FF5C6A'])); glow(x, w * 0.5, h * 0.7, w * 0.95, [0, 'rgb(255 170 90 / .55)'], [1, 'rgb(255 90 110 / 0)']);
      beam(x, [[w * 0.08, 0], [w * 0.24, 0], [w * 0.75, top], [w * 0.15, top]], 0.07, '190 170 255'); beam(x, [[w * 0.8, 0], [w * 0.94, 0], [w * 0.85, top], [w * 0.3, top]], 0.07, '255 170 190');
      x.fillStyle = vertical(x, h, [0.736, '#6A2F62'], [0.78, '#2E1A4A'], [1, '#0A0716']); x.fillRect(0, top, w, h); x.fillStyle = 'rgb(255 220 170 / .8)'; x.fillRect(0, top, w, 2 * m);
      shade(x, w * 0.5, h * 0.765, w * 0.5, 34 * m, '255 170 100', 0.75);
      const bead = (px, py, R, paint) => { steel(x, px, py, R, paint); };
      const mirror = (px, base, draw) => { x.save(); x.beginPath(); x.rect(0, base, w, 90 * m); x.clip(); x.translate(0, base * 2); x.scale(1, -1); x.globalAlpha = 0.28; draw(); x.restore(); draw(); };
      mirror(0, h * 0.752, () => { for (let i = 0; i <= 14; i++) { const a = Math.PI * (1 + i / 14); bead(w * 0.5 + Math.cos(a) * w * 0.17, h * 0.744 + Math.sin(a) * w * 0.14, 8 * m, i % 2 ? chrome : paints[4]); } }); // an arch
      const tower = (px, base, R, n, first) => mirror(px, base, () => { for (let r = 0; r < n; r++) for (let c = 0; c < n - r; c++) bead(px + (c - (n - r - 1) / 2) * R * 2, base - R - r * R * 1.74, R, paints[(r + first) % 7]); });
      tower(w * 0.14, h * 0.757, 11.500 * m, 6, 5); tower(w * 0.87, h * 0.76, 12.500 * m, 6, 0);
      for (const [a, b, wide, from, to, k] of [[0.06, -0.012, 0.3, 0.3, 1.8, 6], [0.96, -0.02, 0.36, 1.45, 2.9, 1]]) { const n = Math.floor((to - from) * w * wide / (15 * m)); for (let i = 0; i <= n; i++) { const t = from + (to - from) * i / n; bead(w * a + Math.cos(t) * w * wide, h * b + Math.sin(t) * w * wide, 7.500 * m, i % 5 ? paints[k] : chrome); } } // chains swing in from the corners
      for (let i = 0; i < 16; i++) bead((i + 0.3) * w / 15, h * 0.984 + (i % 2) * 7 * m, 13.500 * m, i % 4 ? paints[(i * 3) % 7] : chrome);
    },

    // A dry garden at first light: raked waves around still stones
    zen(x, w, h, m) {
      wash(x, w, h, [0, '#3E5E8C'], [0.3, '#8B84B8'], [0.55, '#F2A3A0'], [0.7, '#FFD9A8'], [1, '#FFE9C4']);
      const rand = seeded(65), top = h * 0.72;
      glow(x, w * 0.8, h * 0.2, 150 * m, [0, 'rgb(255 214 190 / .5)'], [1, 'rgb(255 200 190 / 0)']); glow(x, w * 0.6, h * 0.68, 210 * m, [0, 'rgb(255 240 190 / .9)'], [1, 'rgb(255 220 170 / 0)']);
      for (const [base, bumps, fill, seed] of [[0.675, 2, '#B98FB4', 2], [0.7, 3, '#8C72A8', 5]]) hills(x, w, h, h * base, bumps, fill, seed);
      for (let i = 0; i < 4; i++) { x.fillStyle = 'rgb(255 236 220 / .28)'; box(x, w * (i * 0.3 - 0.1), h * (0.66 + (i % 2) * 0.022), w * 0.5, 9 * m, 5 * m, 'rgb(255 238 226 / .4)'); }
      x.fillStyle = '#54486E'; x.fillRect(0, h * 0.703, w, top - h * 0.703); x.fillStyle = '#EADBD8'; x.fillRect(0, h * 0.71, w, top - h * 0.71); for (let i = 0; i < 22; i++) { x.fillStyle = i % 2 ? '#6A5C86' : '#7C6D98'; x.beginPath(); x.roundRect(i * w / 21 - 4 * m, h * 0.7, w / 21, 7 * m, 3 * m); x.fill(); } // garden wall with a tiled top
      x.fillStyle = vertical(x, h, [0.72, '#FFF6E2'], [0.82, '#F7DDB8'], [1, '#DDAE88']); x.fillRect(0, top, w, h);
      for (let i = 0; i < 26; i++) { const t = (i / 26) ** 1.5, y = top + (h - top) * t + 4 * m, wave = p => y + Math.sin(p * 9 + i * 0.08) * (1.5 + t * 7) * m; for (const [dy, color] of [[0, 'rgb(170 100 100 / .38)'], [1.6 + t * 1.500, W(0.85)]]) { x.beginPath(); for (let k = 0; k <= 40; k++) x.lineTo(w * k / 40, wave(k / 40) + dy * m); x.strokeStyle = color; x.lineWidth = (1 + t * 2.200) * m; x.stroke(); } }
      const paints = palette(['#4F6FA8', '#E8604F', '#3FA67E', '#8C62C9', '#F0A030'], '#1E1440');
      const rock = (cx, base, a, b, k) => { // rings of sand, then the stone
        for (let i = 4; i > 0; i--) { oval(x, cx, base, a + i * 11 * m, (a + i * 11 * m) * 0.27, i % 2 ? '#FFF3DC' : '#E3BC9C'); }
        const [light, face, edge] = paints[k], shape = new Path2D(); shape.moveTo(cx - a, base); shape.bezierCurveTo(cx - a * 1.05, base - b * 0.75, cx - a * 0.5, base - b * 1.05, cx - a * 0.05, base - b); shape.bezierCurveTo(cx + a * 0.6, base - b * 0.95, cx + a * 1.08, base - b * 0.45, cx + a, base); shape.quadraticCurveTo(cx, base + a * 0.24, cx - a, base);
        x.fillStyle = orb(x, cx - a * 0.35, base - b * 0.75, cx, base - b * 0.3, a * 1.25, [0, mix(light, '#FFFFFF', 0.4)], [0.45, face], [1, edge]); x.fill(shape); x.save(); x.clip(shape); x.beginPath(); x.moveTo(cx - a, base - b * 0.3); x.bezierCurveTo(cx - a * 0.3, base - b * 0.55, cx + a * 0.3, base - b * 0.1, cx + a, base - b * 0.45); x.strokeStyle = W(0.6); x.lineWidth = 3.500 * m; x.stroke(); x.restore(); oval(x, cx - a * 0.35, base - b * 0.78, a * 0.26, b * 0.09, W(0.85), -0.25);
      };
      x.lineCap = 'round'; // a pruned pine leans in from the corner
      for (const [pts, wide] of [[[-0.02, 0.2, 0.08, 0.15, 0.03, 0.09, 0.17, 0.035], 11], [[0.055, 0.125, 0.12, 0.13, 0.15, 0.115, 0.2, 0.12], 6], [[1.02, 0.12, 0.96, 0.09, 0.95, 0.05, 0.86, 0.03], 8]]) { const [a, b, c, d, e, g, i, j] = pts; x.beginPath(); x.moveTo(w * a, h * b); x.bezierCurveTo(w * c, h * d, w * e, h * g, w * i, h * j); x.strokeStyle = '#3E2440'; x.lineWidth = wide * m; x.stroke(); }
      const pad = (px, py, q) => { for (const [dy, k, fill] of [[5, 1, '#0C3E4A'], [0, 1, '#1C7468'], [-5, 0.76, '#38A080']]) for (let i = -2; i <= 2; i++) oval(x, w * px + i * q * 0.38 * k * m, h * py + (dy + Math.abs(i) * 3) * m, q * 0.42 * k * m, q * 0.3 * k * m, fill); for (let i = -1; i <= 1; i++) oval(x, w * px + (i * q * 0.34 - 4) * m, h * py + (Math.abs(i) * 3 - 9) * m, q * 0.2 * m, 2.500 * m, 'rgb(180 245 205 / .7)', -0.1); };
      pad(0.02, 0.085, 40); pad(0.16, 0.03, 44); pad(0.2, 0.118, 32); pad(0.03, 0.19, 38); pad(0.97, 0.03, 42); pad(0.85, 0.022, 30); pad(0.99, 0.12, 30);
      rock(w * 0.88, h * 0.752, 42 * m, 44 * m, 0); rock(w * 0.88, h * 0.752 - 41 * m, 27 * m, 19 * m, 1); rock(w * 0.5, h * 0.748, 25 * m, 17 * m, 3); rock(w * 0.2, h * 0.765, 34 * m, 22 * m, 2); rock(w * 0.14, h * 0.992, 28 * m, 20 * m, 4); rock(w * 0.8, h * 0.996, 40 * m, 25 * m, 2);
    },

    // A deep tub on a blue evening, foam up to the brim
    bath(x, w, h, m) {
      wash(x, w, h, [0, '#1B4FA8'], [0.4, '#3A86DE'], [0.7, '#9AE0F5'], [1, '#2FB6D9']);
      const rand = seeded(75), u = w / 8, water = h * 0.735;
      for (let r = 0; r * u < water; r++) for (let c = 0; c < 8; c++) { const a = c * u, b = r * u, t = rand(); box(x, a + 1.5 * m, b + 1.5 * m, u - 3 * m, u - 3 * m, 7 * m, t < 0.1 ? 'rgb(255 190 225 / .34)' : t < 0.2 ? 'rgb(120 255 235 / .3)' : W(0.05 + rand() * 0.08)); x.fillStyle = W(0.2); x.fillRect(a + 8 * m, b + 3 * m, u - 16 * m, 2 * m); }
      glow(x, w * 0.5, h * 0.66, w * 0.9, [0, 'rgb(255 244 220 / .7)'], [1, 'rgb(255 244 220 / 0)']);
      const metal = [[0, '#B87818'], [0.35, '#FFF2B8'], [0.65, '#F2B63C'], [1, '#8A5208']], tx = w * 0.84;
      box(x, -20 * m, 15 * m, w * 0.36, 8 * m, 4 * m, ramp(x, 0, 15 * m, 0, 23 * m, ...metal)); circle(x, w * 0.31, 19 * m, 7 * m, '#F2B63C'); circle(x, w * 0.305, 17 * m, 2.500 * m, '#FFF8DC'); // towel on a brass rail
      x.save(); x.shadowColor = 'rgb(8 30 90 / .5)'; x.shadowBlur = 12 * m; x.shadowOffsetY = 5 * m; box(x, 9 * m, 11 * m, 70 * m, h * 0.17, 9 * m, '#FF8FC0'); x.restore();
      for (let i = 0; i < 5; i++) { x.fillStyle = ramp(x, (9 + i * 14) * m, 0, (23 + i * 14) * m, 0, [0, 'rgb(255 255 255 / .32)'], [0.5, 'rgb(255 255 255 / 0)'], [1, 'rgb(170 20 100 / .3)']); x.fillRect((9 + i * 14) * m, 20 * m, 14 * m, h * 0.17 - 16 * m); }
      for (const [k, tall] of [[0.6, 7], [0.655, 3], [0.7, 7]]) { x.fillStyle = 'rgb(255 255 255 / .85)'; x.fillRect(9 * m, h * 0.19 * k, 70 * m, tall * m); }
      x.lineCap = 'round'; x.beginPath(); x.moveTo(w + 6 * m, 14 * m); x.quadraticCurveTo(tx + 4 * m, 10 * m, tx, 50 * m); x.strokeStyle = '#B87818'; x.lineWidth = 10 * m; x.stroke(); x.strokeStyle = '#FFE08A'; x.lineWidth = 5 * m; x.stroke(); // shower
      for (let i = 0; i < 9; i++) for (let k = 0; k < 5; k++) box(x, tx + (i - 4) * (7 + k * 0.9) * m, (74 + k * 25 + (i % 3) * 8) * m, 2.200 * m, 13 * m, m, `rgb(220 248 255 / ${0.75 - k * 0.12})`);
      poly(x, [[tx - 9 * m, 48 * m], [tx + 9 * m, 48 * m], [tx + 36 * m, 66 * m], [tx - 36 * m, 66 * m]], ramp(x, tx - 36 * m, 0, tx + 36 * m, 0, ...metal)); oval(x, tx, 66 * m, 36 * m, 6 * m, '#A86A10'); oval(x, tx, 65 * m, 33 * m, 4 * m, '#FFE9A0');
      x.fillStyle = vertical(x, h, [0.735, '#7DEBF0'], [0.82, '#2FBFE0'], [1, '#1277BE']); x.fillRect(0, water, w, h);
      for (const [cx, cy, k, list] of [[0.28, 0.87, 1, ['#FF7FC0', '#FFD24A', '#FFFFFF']], [0.78, 0.9, 0.8, ['#A987FF', '#FF9AC8', '#FFFFFF']]]) for (let i = 0; i < 7; i++) { x.beginPath(); for (let j = 0; j <= 50; j++) { const t = j / 50, d = (16 + t * 120 + i * 6) * k * m, q = t * 5 + i * 0.9; x.lineTo(w * cx + Math.cos(q) * d, h * cy + Math.sin(q) * d * 0.42); } x.strokeStyle = list[i % 3]; x.globalAlpha = 0.5; x.lineWidth = (10 - i) * m; x.stroke(); x.globalAlpha = 1; } // colour melting into the water
      const tints = ['#8FD8FF', '#FFB3DC', '#BFA8FF', '#9AF0E0'], heap = (from, to, base, tall, seed) => { const q = seeded(seed), list = []; for (let i = 0; i < 46; i++) { const t = q(), up = Math.sin(t * Math.PI) ** 0.7 * tall * q(); list.push([w * (from + (to - from) * t), base - up, (9 + q() * 15) * m, tints[Math.floor(q() * 4)]]); } foam(x, list.sort((a, b) => a[1] - b[1])); };
      heap(-0.1, 0.42, h * 0.748, 76 * m, 3); heap(0.6, 1.1, h * 0.752, 46 * m, 6); heap(0.36, 0.68, h * 0.75, 20 * m, 9);
      prop(x, sponge, [[0, 0], [0, 1]], palette(['#FFC21F'], '#5A2408')[0], 38 * m, w * 0.42, h * 0.704, -0.06); foam(x, [[w * 0.43, h * 0.753, 13 * m, tints[1]], [w * 0.5, h * 0.757, 11 * m, tints[0]], [w * 0.6, h * 0.752, 12 * m, tints[2]]]);
      heap(-0.05, 0.4, h * 1.004, 28 * m, 12); heap(0.55, 1.08, h * 1.004, 30 * m, 15);
      for (const [a, b, q] of [[0.3, 0.19, 12], [0.4, 0.045, 9], [0.62, 0.03, 14], [0.67, 0.2, 8], [0.36, 0.7, 11], [0.68, 0.69, 15], [0.56, 0.68, 6]]) pearl(x, w * a, h * b, q * m);
    },
  };

  // ---------- The worlds ----------

  const PENTA = [0, 2, 4, 7, 9], HUSH = [0, 2, 5, 7, 9]; // soft scales without a tense note
  WORLDS.push(
    { name: 'Cắt Xà Phòng', body: soap, paint: palette(['#F5426B', '#FF8E3C', '#FFC928', '#3FC468', '#2FA4F2', '#9B63EE', '#FF7DBE'], '#0A2A48'), scene: SCENE.soap, deep: '#0B4650',
      tray: ['#F2FFFA', '#12666A', '#0B4A50', '#1A7D7E'], drop: 'cube', mote: 'bubble', tone: ['sine', 494, PENTA], calm: true, sound: { place: 'tap', clear: 'slice' } },
    { name: 'Cát Động Lực', body: sand, paint: palette(['#EF3357', '#FF8420', '#FFC41F', '#2DB56A', '#2394E6', '#8450E8', '#F75FAE'], '#3A0A30'), scene: SCENE.sand, deep: '#5E1636',
      tray: ['#FFE0B8', '#6E1E3E', '#52132F', '#852A4C'], drop: 'ball', mote: 'spark', tone: ['sine', 330, HUSH], calm: true, sound: { place: 'sand', clear: 'sand' } },
    { name: 'Slime Óng Ánh', body: slime, paint: palette(['#FF2D5E', '#FF8A14', '#FFD014', '#4ED025', '#16B4F0', '#8F48F5', '#FF56C0'], '#22064A'), scene: SCENE.slime, deep: '#350A66',
      tray: ['#F08CFF', '#350A66', '#26054E', '#48148A'], drop: 'ball', mote: 'bubble', tone: ['sine', 262, PENTA], calm: true, sound: { place: 'squish', clear: 'squish' } },
    { name: 'Xốp Nổ Lốp Bốp', body: wrap, paint: palette(['#F23A55', '#FF8A1F', '#FFCB14', '#2FBF5B', '#1F9BF5', '#8E50F0', '#FF5FB4'], '#0A1A5A'), scene: SCENE.wrap, deep: '#12336E',
      tray: ['#DDF1FF', '#17407F', '#103064', '#205297'], drop: 'ball', mote: 'bubble', tone: ['triangle', 523, PENTA], calm: true, sound: { place: 'pop', clear: 'pop' } },
    { name: 'Tổ Ong Mật', body: comb, paint: palette(['#EE2B3F', '#FF7A0F', '#FFC20A', '#4DB528', '#1E90E6', '#8A45DE', '#F552A0'], '#4A1402'), scene: SCENE.honey, deep: '#5A2404',
      tray: ['#FFD978', '#5E2704', '#431A02', '#76360A'], drop: 'ball', mote: 'spark', tone: ['triangle', 392, HUSH], calm: true, sound: { place: 'squish', clear: 'crunch' } },
    { name: 'Bàn Phím Đêm Mưa', body: keycap, paint: palette(['#FF3B5F', '#FF8A26', '#FFC926', '#26C274', '#2495FF', '#9259FF', '#FF63BE'], '#0C0A3A'), scene: SCENE.rain, deep: '#0E1642',
      tray: ['#6E86E0', '#0F1744', '#090E30', '#1A255E'], drop: 'cube', mote: 'spark', tone: ['sine', 440, MINOR], calm: true, sound: { place: 'click', clear: 'click' } },
    { name: 'Bi Ve Lấp Lánh', body: marbles, paint: palette(['#F2203F', '#FF8412', '#FFCC0F', '#12B85A', '#1688F5', '#9240F0', '#FF4FB0'], '#1A0640'), scene: SCENE.glass, deep: '#3A2470',
      tray: ['#F4ECFF', '#40297C', '#2F1C62', '#523A98'], drop: 'ball', mote: 'spark', tone: ['sine', 587, PENTA], calm: true, sound: { place: 'glass', clear: 'glass' } },
    { name: 'Men Rạn Tí Tách', body: glaze, paint: palette(['#E8304A', '#F5852A', '#F7C427', '#43BE5E', '#2A8CE0', '#8650DC', '#EE64A6'], '#06202A'), scene: SCENE.kiln, deep: '#063B38',
      tray: ['#D9A066', '#073B39', '#042826', '#0C4C48'], drop: 'shard', mote: 'petal', tone: ['triangle', 349, SAKURA], calm: true, sound: { place: 'glass', clear: 'crackle' } },
    { name: 'Sáp Niêm Phong', body: seal, paint: palette(['#E3203E', '#FA7E1A', '#F9BE1C', '#23A85A', '#1F7FE8', '#8443DB', '#F25AA5'], '#2A0418'), scene: SCENE.letters, deep: '#4A0E20',
      tray: ['#F0B468', '#4E1022', '#380818', '#661A30'], drop: 'ball', mote: 'ember', tone: ['triangle', 294, MINOR], calm: true, sound: { place: 'tap', clear: 'crackle' } },
    { name: 'Bi Nam Châm', body: magnets, paint: palette(['#FF2E4F', '#FF8717', '#FFCC17', '#17BF74', '#1F92FF', '#9450FF', '#FF55BC'], '#0A0620'), scene: SCENE.orbit, deep: '#241242',
      tray: ['#A79AD0', '#22143E', '#160B2C', '#322058'], drop: 'ball', mote: 'spark', tone: ['sine', 466, PENTA], calm: true, sound: { place: 'click', clear: 'glass' } },
    { name: 'Sỏi Vườn Thiền', body: pebble, paint: palette(['#E02C4A', '#F56A14', '#FBCB1E', '#2BA866', '#2280DB', '#7D4CD4', '#EC5C9E'], '#1E1440'), scene: SCENE.zen, deep: '#3A3264',
      tray: ['#FFF0DA', '#443A6E', '#332A58', '#574C86'], drop: 'ball', mote: 'petal', tone: ['sine', 294, SAKURA], calm: true, sound: { place: 'tap', clear: 'sand' } },
    { name: 'Bồn Tắm Bọt Biển', body: sponge, paint: palette(['#F5385A', '#FF8A2B', '#FFCB1F', '#38BF62', '#2496F0', '#8E55EC', '#FF66B2'], '#0A1650'), scene: SCENE.bath, deep: '#123A7C',
      tray: ['#E8FBFF', '#123F80', '#0C3066', '#1A5098'], drop: 'ball', mote: 'bubble', tone: ['sine', 392, HUSH], calm: true, sound: { place: 'foam', clear: 'foam' } },
  );
}
