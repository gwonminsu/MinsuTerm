'use strict';
/* global DAY */
/*
 * 강변 축제 (밤하늘 불꽃 by day): the same bay as at night, in daylight. Hazy blue hills and green ones in front, the
 * harbour town on the far shore in its own colours (an arched stone bridge on the left, bunting strung along the
 * promenade for the festival), the tree leaning over the water from the near bank. Barges lie off the far shore and
 * fire daytime fireworks: a shell climbs on a thin white trail, a pale flash and a puff of grey smoke, and its stars
 * fly out burning coloured smoke: chrysanthemums, two-colour ones, willows whose trails droop, rings, dense smoke
 * balls, now and then a smoke dragon wriggling up in colour. The smoke blooms, spreads, sags and drifts off with the
 * wind, the higher part faster. The river holds the town upside down, wavering, and the colours of the smoke softly.
 */
(() => {
  const K = window.SceneKit;
  const TAU = Math.PI * 2, RND = Math.random;
  const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
  const rgb = (c) => `rgb(${c[0]},${c[1]},${c[2]})`;
  const mix = (a, b, k) => [Math.round(a[0] + (b[0] - a[0]) * k), Math.round(a[1] + (b[1] - a[1]) * k), Math.round(a[2] + (b[2] - a[2]) * k)];
  const pickW = (o) => { let s = 0; for (const k in o) s += o[k]; let r = RND() * s; for (const k in o) { r -= o[k]; if (r <= 0) return k; } return Object.keys(o)[0]; };
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const WHITE = [255, 255, 255];

  /** Coloured smoke (the colours daytime fireworks burn). */
  const COLS = { pink: [226, 58, 140], red: [222, 46, 40], orange: [244, 128, 20], yellow: [244, 190, 14], green: [30, 162, 80], blue: [36, 116, 214], violet: [136, 72, 206] };
  const COL_W = { pink: 14, red: 14, orange: 12, yellow: 12, green: 12, blue: 15, violet: 11 };
  const TYPE_W = { peony: 26, two: 15, willow: 14, ring: 8, ball: 12, dragon: 6 };

  /* ---------- sprites ---------- */

  /** A puff of smoke: lumpy noise in a soft round envelope (white; tinted per colour by K.tint). */
  function puffTex(i) {
    const key = `dfPuff${i}`;
    if (K.cache.has(key)) return K.cache.get(key);
    const N = 64, c = K.mk(N, N), x = c.getContext('2d'), img = x.createImageData(N, N), d = img.data, f = K.fbm(131 + i * 17, 4, 4, 4);
    for (let j = 0; j < N; j++) for (let k = 0; k < N; k++) {
      const dx = ((k + 0.5) / N) * 2 - 1, dy = ((j + 0.5) / N) * 2 - 1, rr = dx * dx + dy * dy;
      if (rr >= 1) continue;
      const al = clamp(0.62 + (f((k / N) * 4, (j / N) * 4) - 0.45) * 1.1, 0, 1) * (1 - rr) ** 1.4;
      const o = (j * N + k) * 4; d[o] = d[o + 1] = d[o + 2] = 255; d[o + 3] = Math.round(al * 255);
    }
    x.putImageData(img, 0, 0);
    c.__k = key;
    K.cache.set(key, c);
    return c;
  }
  function radial(key, stops) {
    if (K.cache.has(key)) return K.cache.get(key);
    const c = K.mk(64, 64), x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    for (const [o, col] of stops) g.addColorStop(o, col);
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    K.cache.set(key, c);
    return c;
  }
  const flashSpr = () => radial('dfFlash', [[0, 'rgba(255,255,250,1)'], [0.18, 'rgba(255,252,236,0.75)'], [0.5, 'rgba(255,246,222,0.2)'], [1, 'rgba(255,246,222,0)']]);
  const whiteSoft = () => radial('dfWhite', [[0, 'rgba(250,250,252,0.9)'], [0.5, 'rgba(246,247,250,0.45)'], [1, 'rgba(246,247,250,0)']]);

  /* ---------- the still scenery: the night's bay (same seed, same shapes), in daylight ---------- */

  function build(V, dpr) {
    const { W, H, u } = V, R = K.rng(7741), C = K.rng(311), q = dpr || 1, pv = V.pv;
    const wy = Math.round(H * 0.76); // where the far shore meets the water
    const lw = (v) => Math.max(pv ? 0.5 : 0.7, v);
    const pickC = (a) => a[(C() * a.length) | 0];
    const smooth = (h) => { const o = new Float32Array(h.length); for (let i = 0; i < h.length; i++) o[i] = (h[Math.max(0, i - 2)] + h[Math.max(0, i - 1)] * 2 + h[i] * 3 + h[Math.min(h.length - 1, i + 1)] * 2 + h[Math.min(h.length - 1, i + 2)]) / 9; return o; };

    // the sky and the water, one layer
    const [back, bc] = K.layer(W, H, q);
    const sg = bc.createLinearGradient(0, 0, 0, wy);
    sg.addColorStop(0, '#4b8dd6'); sg.addColorStop(0.55, '#8dbfe9'); sg.addColorStop(0.9, '#c9e1f1'); sg.addColorStop(1, '#d9eaf3');
    bc.fillStyle = sg; bc.fillRect(0, 0, W, wy + 1);
    const wg = bc.createLinearGradient(0, wy, 0, H);
    wg.addColorStop(0, '#a9cbe2'); wg.addColorStop(0.3, '#82b0d6'); wg.addColorStop(1, '#4b80b6');
    bc.fillStyle = wg; bc.fillRect(0, wy, W, H - wy);

    // the hills: a long hazy range, higher toward the ends, and a lower line of green hills in front of it
    const N = 128, X = (i) => -6 + ((W + 12) * i) / N;
    const bh = K.ridge(R, N, 0.55), fh = smooth(K.ridge(R, N, 0.58));
    const envB = (k) => Math.min(1, 0.28 + 0.72 * Math.exp(-(((k - 0.17) / 0.2) ** 2)) + 0.5 * Math.exp(-(((k - 0.88) / 0.16) ** 2)));
    const envF = (k) => 0.35 + 0.65 * Math.exp(-(((k - 0.42) / 0.26) ** 2));
    const backY = (i) => wy - u * (0.03 + 0.13 * envB(i / N) * (0.5 + 0.5 * bh[i]));
    const frontY = (i) => wy - u * (0.012 + 0.045 * envF(i / N) * (0.45 + 0.55 * fh[i]));
    const hy0 = Math.floor(wy - u * 0.19), [hills, hc] = K.layer(W, wy + 2 - hy0, q);
    hc.translate(0, -hy0);
    const ridgePath = (Y) => { const p = new Path2D(); p.moveTo(-6, wy + 2); for (let i = 0; i <= N; i++) p.lineTo(X(i), Y(i)); p.lineTo(W + 6, wy + 2); p.closePath(); return p; };
    const wash = (Y, ink, top, low, amp, line) => { // full along the crest, hazier toward the shore; strokes down the slopes
      const path = ridgePath(Y), g = hc.createLinearGradient(0, wy - amp, 0, wy);
      g.addColorStop(0, rgba(ink, top)); g.addColorStop(0.6, rgba(ink, top * 0.55 + low * 0.45)); g.addColorStop(1, rgba(ink, low));
      hc.save(); hc.globalCompositeOperation = 'destination-out'; hc.fill(path); hc.restore();
      hc.fillStyle = g; hc.fill(path);
      hc.save(); hc.clip(path); hc.lineCap = 'round';
      for (let i = 2; i < N - 1; i++) {
        if (R() > 0.4) continue;
        const dh = Y(i + 1) - Y(i - 1), x = X(i), y = Y(i), len = amp * (0.1 + R() * 0.25), dx = (dh > 0 ? 1 : -1) * len * (0.4 + R() * 0.6);
        hc.strokeStyle = rgba(line, (0.3 + R() * 0.35).toFixed(3)); hc.lineWidth = lw(u * (0.0012 + R() * 0.0016));
        hc.beginPath(); hc.moveTo(x, y + 1); hc.quadraticCurveTo(x + dx * 0.3, y + len * 0.5, x + dx, y + len); hc.stroke();
      }
      hc.restore();
    };
    wash(backY, [112, 148, 186], 1, 0.55, u * 0.15, [92, 126, 166]);
    wash(frontY, [74, 128, 88], 1, 0.9, u * 0.05, [54, 104, 66]);
    for (let x = 0; x < W; x += Math.max(1.2, u * (0.003 + R() * 0.004))) { // trees along the front ridge
      const i = Math.round(((x + 6) / (W + 12)) * N), y = frontY(i), r = u * (0.0022 + R() * 0.003) * (pv ? 1.4 : 1);
      if (R() < 0.75) { hc.fillStyle = C() < 0.5 ? '#3a6e46' : '#467c4e'; hc.beginPath(); hc.ellipse(x, y + r * 0.2, r, r * (1.1 + R() * 0.5), 0, 0, TAU); hc.fill(); }
    }
    let mi = Math.round(N * 0.17); // a radio mast on the high hill at the left
    for (let i = Math.round(N * 0.08); i < Math.round(N * 0.28); i++) if (backY(i) < backY(mi)) mi = i;
    const mx = X(mi), mBase = backY(mi) + u * 0.002, mTop = mBase - u * 0.05;
    hc.strokeStyle = '#7d8794'; hc.lineWidth = lw(u * 0.0016); hc.lineCap = 'round';
    hc.beginPath(); hc.moveTo(mx, mBase); hc.lineTo(mx, mTop); hc.stroke();
    hc.lineWidth = lw(u * 0.0011);
    for (let k = 1; k <= 3; k++) { const y = mBase - (mBase - mTop) * (k / 4), ww = u * 0.006 * (1 - k / 5); hc.beginPath(); hc.moveTo(mx - ww, y); hc.lineTo(mx + ww, y); hc.stroke(); }

    // the far shore: the harbour town in its colours, the stone bridge on the left, trees between the houses
    const ty0 = Math.floor(wy - u * 0.1), [town, tc] = K.layer(W, wy + 2 - ty0, q);
    tc.translate(0, -ty0); tc.lineCap = 'round';
    tc.fillStyle = '#a49f92'; tc.fillRect(-4, wy - u * 0.004, W + 8, u * 0.004 + 3); // the embankment
    const lamps = [];
    const cs = Math.max(pv ? 0.6 : 1, u * 0.0026);
    const bx0 = W * 0.03, bx1 = W * (pv ? 0.22 : 0.27), deck = wy - u * 0.018;
    { // the bridge: a deck on stone piers, arches beneath, lamp posts along it
      tc.fillStyle = '#bdb6a6'; tc.fillRect(bx0, deck, bx1 - bx0, wy - deck + 1);
      const n = pv ? 4 : 7, span = (bx1 - bx0) / n;
      tc.save(); tc.globalCompositeOperation = 'destination-out';
      for (let i = 0; i < n; i++) { tc.beginPath(); tc.ellipse(bx0 + span * (i + 0.5), wy + 0.5, span * 0.38, (wy - deck) * 0.7, 0, Math.PI, 0); tc.fill(); }
      tc.restore();
      tc.fillStyle = '#958e80'; tc.fillRect(bx0, deck, bx1 - bx0, Math.max(1, u * 0.0025)); // the parapet's shadow line
      tc.fillStyle = '#ada695';
      tc.fillRect(bx0 - u * 0.006, deck - u * 0.006, u * 0.008, wy - deck + u * 0.006); // the abutment towers
      tc.fillRect(bx1 - u * 0.002, deck - u * 0.006, u * 0.008, wy - deck + u * 0.006);
      tc.strokeStyle = '#6c675f';
      for (let i = 0; i <= n * 2; i++) {
        const x = bx0 + ((bx1 - bx0) * i) / (n * 2);
        tc.lineWidth = lw(u * 0.0011); tc.beginPath(); tc.moveTo(x, deck); tc.lineTo(x, deck - u * 0.007); tc.stroke();
        lamps.push([x, deck - u * 0.008, R() < 0.5 ? 0 : 1]);
      }
    }
    // houses and blocks: sparse at the ends, a denser, taller quarter in the middle; walls lit from the left
    const WALLS = ['#efe7d4', '#f3f0e8', '#e2d6bd', '#e7bfa0', '#ecd9a4', '#d8dde3', '#c9d3dc'], TALL = ['#c3d0dc', '#dde3e8', '#b4c4d4'];
    const ROOFS = ['#9a4934', '#566679', '#424b59', '#7c5a48'];
    const dens = (k) => 0.18 + 0.82 * Math.exp(-(((k - 0.6) / 0.2) ** 2));
    let toggles = 0;
    for (let x = bx1 + u * 0.01; x < W + u * 0.02;) {
      const k = x / W, d = dens(k);
      if (R() > 0.35 + d * 0.65) { // a gap, often with a tree in it
        const gw = u * (0.008 + R() * 0.02);
        if (R() < 0.7) {
          const tx = x + gw / 2, th = u * (0.008 + R() * 0.012);
          tc.fillStyle = '#4a8048'; tc.beginPath(); tc.ellipse(tx, wy - th * 0.6, gw * 0.45, th * 0.6, 0, 0, TAU); tc.fill();
          for (let j = 0; j < 3; j++) { tc.fillStyle = j === 2 ? '#6aa457' : '#548c4c'; tc.beginPath(); tc.arc(tx + (R() - 0.5) * gw * 0.6, wy - th * (0.6 + R() * 0.5), th * (0.3 + R() * 0.25), 0, TAU); tc.fill(); }
        }
        x += gw;
        continue;
      }
      const bw = u * (0.008 + R() * 0.02 + d * R() * 0.012), tall = R() < 0.14 * d ? R() * 0.05 : 0, hgt = u * (0.007 + R() * 0.026 * d + tall), top = wy - hgt;
      tc.fillStyle = tall ? pickC(TALL) : pickC(WALLS); tc.fillRect(x, top, bw, hgt + 1);
      tc.fillStyle = 'rgba(48,58,80,0.2)'; tc.fillRect(x + bw * 0.7, top, bw * 0.3, hgt + 1); // the side in shade
      const roof = R();
      tc.fillStyle = pickC(ROOFS);
      if (roof < 0.34) { tc.beginPath(); tc.moveTo(x - bw * 0.06, top + 0.5); tc.lineTo(x + bw * 0.5, top - bw * (0.28 + R() * 0.2)); tc.lineTo(x + bw * 1.06, top + 0.5); tc.closePath(); tc.fill(); }
      else if (roof < 0.5) { tc.fillStyle = '#8b929b'; tc.fillRect(x + bw * (0.15 + R() * 0.4), top - u * 0.004, bw * 0.3, u * 0.004 + 1); }
      else if (roof < 0.57 && hgt > u * 0.025) { const ax = x + bw * (0.3 + R() * 0.4); tc.strokeStyle = '#7a828c'; tc.lineWidth = lw(u * 0.001); tc.beginPath(); tc.moveTo(ax, top); tc.lineTo(ax, top - u * (0.01 + R() * 0.012)); tc.stroke(); }
      else { tc.fillRect(x, top, bw, Math.max(1, u * 0.002)); }
      // windows: rows of dark glass, the odd one bright with the sky in it (the same draws as the night's lit windows)
      const gap = cs * 2;
      for (let yy = top + gap * 0.7; yy < wy - gap * 0.5; yy += gap) {
        for (let xx = x + cs * 0.7; xx < x + bw - cs * 1.3; xx += gap) {
          const p = R();
          if (p <= 0.14) { R(); R(); if (p < 0.012 && toggles < 6) { R(); R(); toggles++; } }
          const sky = C() < 0.08;
          tc.fillStyle = sky ? 'rgba(206,228,246,0.95)' : 'rgba(70,86,108,0.6)';
          tc.fillRect(xx, yy, cs, cs);
        }
      }
      x += bw + (R() < 0.55 ? 0 : u * (0.002 + R() * 0.007));
    }
    // lamp posts along the promenade, bunting strung between them for the festival
    const prom = [];
    for (let x = bx1 + u * 0.03; x < W; x += u * (0.022 + R() * 0.012)) if (dens(x / W) > 0.3) prom.push(x);
    const FLAGS = ['#d8282c', '#f2b705', '#1f5fb8', '#22a050', '#f3f3f3', '#e2427e'];
    const py = wy - u * 0.007;
    tc.strokeStyle = '#5f646c'; tc.lineWidth = lw(u * 0.0009);
    tc.beginPath(); for (const x of prom) { tc.moveTo(x, wy - u * 0.003); tc.lineTo(x, py); } tc.stroke();
    for (let i = 0; i + 1 < prom.length; i++) {
      const xa = prom[i], xb = prom[i + 1];
      if (xb - xa > u * 0.04) continue;
      const sag = u * 0.0035, n = Math.max(3, Math.round((xb - xa) / Math.max(1.6, u * 0.0035)));
      tc.strokeStyle = 'rgba(80,80,86,0.55)'; tc.lineWidth = lw(u * 0.0006); tc.beginPath(); tc.moveTo(xa, py); tc.quadraticCurveTo((xa + xb) / 2, py + sag * 2, xb, py); tc.stroke();
      for (let j = 1; j < n; j++) {
        const f = j / n, x = xa + (xb - xa) * f, y = py + sag * 4 * f * (1 - f), s = Math.max(pv ? 0.6 : 0.9, u * 0.0018);
        tc.fillStyle = FLAGS[(i * 3 + j) % FLAGS.length]; tc.beginPath(); tc.moveTo(x - s * 0.55, y); tc.lineTo(x + s * 0.55, y); tc.lineTo(x, y + s * 1.3); tc.closePath(); tc.fill();
      }
    }

    // the near bank in the bottom right: grass along its edge, a broad tree leaning over the water
    const fw = Math.min(W * 0.46, u * 0.62), fx0 = W - fw, fy0 = Math.floor(H - u * 0.4), [fore, fc] = K.layer(fw, H - fy0, q);
    fc.translate(-fx0, -fy0); fc.lineCap = 'round';
    const bank = (k) => { const x = fx0 + fw * k; return [x, H - u * 0.085 * Math.sin(Math.min(1, k * 1.25) * Math.PI * 0.5) ** 1.6]; };
    const bp = new Path2D(); bp.moveTo(fx0 - 2, H + 2);
    for (let i = 0; i <= 40; i++) { const [x, y] = bank(i / 40); bp.lineTo(x, y + (i % 3 ? 0 : u * 0.002)); }
    bp.lineTo(W + 2, H + 2); bp.closePath();
    const bkg = fc.createLinearGradient(0, H - u * 0.09, 0, H);
    bkg.addColorStop(0, '#5f9a3e'); bkg.addColorStop(1, '#3c6e2a');
    fc.fillStyle = bkg; fc.fill(bp);
    const GRASS = ['#3e7a2a', '#558f34', '#6faa45', '#2f6522'];
    for (let i = 0; i < (pv ? 30 : 110); i++) { // grass, longer toward the top of the bank
      const k = 0.04 + R() * 0.96, [x, y] = bank(k), gl = u * (0.008 + R() * 0.02) * (0.4 + k), lean = (R() - 0.35) * gl * 0.7;
      fc.strokeStyle = pickC(GRASS); fc.lineWidth = lw(u * (0.0012 + R() * 0.001)); fc.beginPath(); fc.moveTo(x, y + 1); fc.quadraticCurveTo(x + lean * 0.3, y - gl * 0.6, x + lean, y - gl); fc.stroke();
    }
    { // the tree: a leaning trunk, limbs reaching left, clouds of small leaves at their ends, lit from above
      const [tx, ty] = bank(0.8), th = u * 0.2, tips = [];
      fc.strokeStyle = '#5c4636';
      const limb = (x, y, len, ang, wid, depth) => {
        let px = x, py = y, a = ang;
        for (let i = 0; i < 4; i++) {
          a += (R() - 0.5) * 0.3;
          const nx = px + Math.cos(a) * (len / 4), ny = py + Math.sin(a) * (len / 4);
          fc.lineWidth = Math.max(0.6, wid * (1 - 0.18 * i)); fc.beginPath(); fc.moveTo(px, py); fc.lineTo(nx, ny); fc.stroke();
          px = nx; py = ny;
        }
        if (depth <= 0) { tips.push([px, py, len]); return; }
        const n = 2 + (R() < 0.4 ? 1 : 0);
        for (let i = 0; i < n; i++) limb(px, py, len * (0.58 + R() * 0.2), a + (i - (n - 1) / 2) * 0.75 + (R() - 0.5) * 0.3, wid * 0.6, depth - 1);
      };
      limb(tx, ty + 2, th * 0.55, -Math.PI / 2 - 0.22, u * 0.011, 2);
      limb(tx - u * 0.01, ty - th * 0.3, th * 0.45, -Math.PI / 2 - 0.9, u * 0.006, 1);
      const leaf = Math.max(pv ? 0.7 : 1, u * 0.0058), LEAF = ['#2f6a2c', '#3f7d34', '#55933f', '#73ad4f'];
      for (const [lx, ly, len] of tips) {
        const r = len * 0.75, n = pv ? 26 : 90;
        for (let i = 0; i < n; i++) {
          const a = R() * TAU, d = r * Math.sqrt(R()) * (0.6 + 0.4 * Math.abs(Math.sin(a * 2.5 + lx))), x = lx + Math.cos(a) * d, y = ly + Math.sin(a) * d * 0.72 - r * 0.18;
          const lit = clamp(0.5 - Math.sin(a) * (d / r) * 0.6 + (C() - 0.5) * 0.5, 0, 0.999); // the upper side in the sun
          fc.fillStyle = LEAF[(lit * LEAF.length) | 0];
          fc.beginPath(); fc.ellipse(x, y, leaf * (0.8 + R() * 0.6), leaf * (0.4 + R() * 0.25), R() * Math.PI, 0, TAU); fc.fill();
        }
      }
    }
    // the barges the shells are fired from, off the far shore
    const barges = (pv ? [0.36, 0.6] : [0.33, 0.47, 0.61, 0.75]).map((f) => W * f);
    const clouds = [];
    for (let i = 0; i < (pv ? 1 : 3); i++) { const size = (pv ? 50 : 110 + C() * 90) * (pv ? 0.6 : 1) * Math.max(0.5, u / 760); clouds.push({ spr: DAY.cloud(620 + i * 23, size), x: C() * (W + size) - size, y: H * (0.05 + C() * 0.22), v: 0.05 + C() * 0.05 }); }
    return { wy, back, hy0, hills, ty0, town, fore, fx0, fy0, fw, barges, clouds };
  }

  /* ---------- the display ---------- */

  /** A shell leaves a barge: o may fix its barge, type, colours, distance (dz). */
  function launch(st, V, S, o) {
    const { H, u } = V, wy = S.wy;
    const bi = o.barge != null ? o.barge : (RND() * S.barges.length) | 0, bx = S.barges[bi] + (RND() - 0.5) * u * 0.01;
    const dz = o.dz != null ? o.dz : 0.55 + 0.65 * RND() ** 1.6;
    const type = o.type || pickW(TYPE_W);
    const cn = o.col || pickW(COL_W);
    let cn2 = o.col2 || pickW(COL_W);
    if (cn2 === cn) cn2 = cn === 'yellow' ? 'blue' : 'yellow';
    const R0 = u * dz * 0.14 * (V.pv ? 1.5 : 1) * (type === 'willow' ? 1.1 : type === 'ball' ? 0.72 : type === 'dragon' ? 0.55 : 1);
    const alt = (V.pv ? 0.8 : 1) * (0.26 + RND() * 0.2) * (0.6 + 0.4 * dz) * H * (type === 'dragon' ? 0.75 : 1);
    const y1 = Math.max(wy - alt, V.oy + R0 * 1.1 + H * 0.03), x1 = bx + (RND() - 0.5) * u * 0.08;
    const sh = { x0: bx, y0: wy + u * 0.004, x1, y1, T: Math.round((20 + (26 * (wy - y1)) / H + RND() * 6) * (type === 'dragon' ? 2.2 : 1)), pause: 3 + ((RND() * 5) | 0), age: 0,
      type, col: COLS[cn], col2: COLS[cn2], R0, ph: RND() * TAU, trail: { pts: [], col: type === 'dragon' ? COLS[cn] : null, end: -1, w: u * 0.0024 * (0.6 + 0.4 * dz) } };
    st.shells.push(sh);
    st.trails.push(sh.trail);
  }

  /** A puff into a burst's layer. */
  function puff(L, tex, x, y, r, a) { L.x.globalAlpha = a; L.x.drawImage(tex, L.ox + x - r, L.oy + y - r, r * 2, r * 2); }

  /** The shell opens: a flash, the bursting charge's grey puff, its stars flying out to burn coloured smoke. */
  function burst(st, V, sh) {
    const R0 = sh.R0, pv = V.pv, n0 = pv ? 0.55 : 1;
    const Wl = R0 * 3.3, Hl = R0 * 3.7, ox = Wl / 2, oy = R0 * 1.45, q = st.q;
    const c = st.pool.pop() || document.createElement('canvas');
    c.width = Math.max(1, Math.ceil(Wl * q)); c.height = Math.max(1, Math.ceil(Hl * q));
    const x = c.getContext('2d'); x.setTransform(q, 0, 0, q, 0, 0);
    const tex = (col) => [0, 1, 2].map((i) => K.tint(puffTex(i), rgb(col)));
    const b = { x: sh.x1, y: sh.y1, R0, col: sh.col, type: sh.type, age: 0, life: (330 + RND() * 120) * (pv ? 0.8 : 1), dx: 0, dy: 0, stars: [], ph: RND() * TAU,
      L: { c, x, Wl, Hl, ox, oy }, t1: tex(sh.col), t2: tex(sh.col2), head: rgba(mix(sh.col, WHITE, 0.55), 0.95), head2: rgba(mix(sh.col2, WHITE, 0.55), 0.95) };
    puff(b.L, K.tint(puffTex(2), '#d4d5da'), 0, 0, R0 * 0.24, 0.6);
    const star = (vx, vy, life, dr, g, r0, r1, a, two) => b.stars.push({ x: 0, y: 0, vx, vy, age: 0, life: Math.round(life), dr, g, r0, r1, a, t: two ? b.t2 : b.t1, hd: two ? b.head2 : b.head });
    const sphere = (n, v, life, dr, g, r0, r1, a, two) => {
      for (let i = 0; i < n; i++) {
        const zz = RND() * 2 - 1, p = RND() * TAU, r = Math.sqrt(1 - zz * zz), s = v * (0.88 + RND() * 0.24);
        star(Math.cos(p) * r * s, Math.sin(p) * r * s, life * (0.85 + RND() * 0.3), dr, g, r0, r1, a, two);
      }
    };
    const t = sh.type;
    if (t === 'peony' || t === 'two') {
      sphere(Math.round(28 * n0), R0 * 0.075, 44, 0.93, R0 * 0.0007, R0 * 0.045, R0 * 0.088, 0.4);
      if (t === 'two') sphere(Math.round(12 * n0), R0 * 0.04, 36, 0.93, R0 * 0.0006, R0 * 0.05, R0 * 0.1, 0.42, true);
    } else if (t === 'willow') {
      sphere(Math.round(22 * n0), R0 * 0.058, 80, 0.95, R0 * 0.002, R0 * 0.035, R0 * 0.085, 0.34);
    } else if (t === 'ring') {
      const tilt = (RND() - 0.5) * 1.2, roll = RND() * TAU, n = Math.round(26 * n0), ca = Math.cos(tilt), cr = Math.cos(roll), sr = Math.sin(roll);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU, rx = Math.cos(a), ry = Math.sin(a) * ca, v = R0 * 0.07 * (0.96 + RND() * 0.08);
        star((rx * cr - ry * sr) * v, (rx * sr + ry * cr) * v, 40, 0.93, R0 * 0.0006, R0 * 0.045, R0 * 0.09, 0.42);
      }
    }
    // a smoke ball (and the dragon's head) blooms from the middle over its first frames; see the update
    st.bursts.push(b);
  }

  function schedule(st, V, S) {
    for (let i = st.queue.length - 1; i >= 0; i--) if (--st.queue[i].at <= 0) { launch(st, V, S, st.queue[i].o); st.queue.splice(i, 1); }
    st.volleyIn--;
    if (st.queue.length || --st.wait > 0) return;
    if (st.bursts.length + st.shells.length >= (V.pv ? 4 : 9)) { st.wait = 10; return; } // the sky is full of smoke: wait for some to clear
    if (!V.pv && st.volleyIn <= 0) { // a volley: one barge after another along the shore, two colours
      st.volleyIn = 620 + RND() * 320; st.wait = 150;
      const type = ['peony', 'two', 'ring', 'willow'][(RND() * 4) | 0], c1 = pickW(COL_W), c2 = pickW(COL_W), n = S.barges.length, rev = RND() < 0.5, dz = 0.7 + RND() * 0.3;
      for (let i = 0; i < n; i++) st.queue.push({ at: 1 + i * 10, o: { barge: rev ? n - 1 - i : i, type, col: i % 2 ? c2 : c1, col2: i % 2 ? c1 : c2, dz } });
      return;
    }
    launch(st, V, S, {});
    const r = RND();
    st.wait = V.pv ? 50 + RND() * 30 : r < 0.22 ? 10 + RND() * 12 : 55 + RND() * 70; // a quick pair, or the usual beat
  }

  function make(w, h, dpr) {
    const V = K.view(w, h, 0.62, 1.7);
    const S = build(V, dpr);
    const st = { shells: [], bursts: [], trails: [], queue: [], pool: [], wait: V.pv ? 2 : 20, volleyIn: 700 + RND() * 300, q: Math.max(0.5, (dpr || 1) * 0.5), T: 0 };
    return { V, S, st };
  }

  window.BG_DAY_STILL.nightfire = () => 40; // the picker's still: let the first burst's smoke bloom

  window.BG_DAY.nightfire = (bg, ctx, w, h) => {
    const D = DAY.state(bg, (W, H) => make(W, H, bg.dpr)), { V, S, st } = D, { W, H, u } = V, pv = V.pv, wy = S.wy, k7 = u / 700;
    const T = ++st.T;
    schedule(st, V, S);
    const wind = k7 * (0.14 + 0.07 * Math.sin(T * 0.0035)); // the breeze, to the right; the smoke drifts with it
    ctx.save(); ctx.translate(0, -V.oy);

    // 1. the sky and the water, clouds, the hills with haze along their feet, the town
    ctx.drawImage(S.back, 0, 0, W, H);
    for (const c of S.clouds) {
      c.x += c.v * k7;
      if (c.x > W + 10) c.x = -c.spr.w - 10 - RND() * 60;
      ctx.globalAlpha = 0.9; ctx.drawImage(c.spr.c, c.x, c.y, c.spr.w, c.spr.h);
    }
    ctx.globalAlpha = 1;
    const hh = wy + 2 - S.hy0, th = wy + 2 - S.ty0;
    ctx.drawImage(S.hills, 0, S.hy0, W, hh);
    if (!st.haze) { st.haze = ctx.createLinearGradient(0, wy - u * 0.09, 0, wy); st.haze.addColorStop(0, 'rgba(232,240,247,0)'); st.haze.addColorStop(1, 'rgba(232,240,247,0.55)'); }
    ctx.fillStyle = st.haze; ctx.fillRect(0, wy - u * 0.09, W, u * 0.09);
    ctx.drawImage(S.town, 0, S.ty0, W, th);

    // 2. the water: the hills and the town upside down and wavering, the smoke's colours, ripples catching the light
    ctx.save(); ctx.beginPath(); ctx.rect(0, wy, W, H - wy); ctx.clip();
    const mirror = (img, y0, ht, a, n) => { // slices from the waterline up, laid from the waterline down, each nudged by the swell
      const lq = img.width / W, sl = Math.max(2, ht / n);
      ctx.globalAlpha = a;
      for (let y = 0; y < ht; y += sl) {
        const sh = Math.min(sl, ht - y), dx = Math.sin(T * 0.05 + y * 0.31) * u * 0.0022 * (1 + y / ht);
        ctx.drawImage(img, 0, (ht - y - sh) * lq, img.width, sh * lq, dx, wy + y * 0.9, W, sh * 0.9 + 0.5);
      }
    };
    mirror(S.hills, S.hy0, hh, 0.3, pv ? 4 : 12);
    mirror(S.town, S.ty0, th, 0.42, pv ? 4 : 10);
    for (const b of st.bursts) { // the smoke, softly: mirrored about the far shore, squashed, broken into bands by the swell
      const L = b.L, qa = b.age / b.life, sc = 1 + 0.5 * (1 - Math.exp(-b.age / 160)), a = (qa < 0.3 ? 1 : (1 - (qa - 0.3) / 0.7) ** 1.3) * 0.3;
      if (a < 0.01) continue;
      const bands = pv ? 2 : 5, bh = L.Hl / bands, lq = L.c.height / L.Hl;
      ctx.save(); ctx.globalAlpha = a;
      ctx.translate(b.x + b.dx, wy + (wy - (b.y + b.dy)) * 0.62); ctx.scale(sc, -sc * 0.62); // upside down, squashed
      for (let i = 0; i < bands; i++) {
        const dx = (Math.sin(T * 0.045 + i * 1.7 + b.ph) * u * 0.006) / sc;
        ctx.drawImage(L.c, 0, i * bh * lq, L.c.width, bh * lq, dx - L.ox, i * bh - L.oy, L.Wl, bh + 0.5);
      }
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    const wh = H - wy;
    for (let i = 0; i < (pv ? 6 : 26); i++) {
      const k = (i * 0.618 + 0.13) % 1, y = wy + u * 0.008 + wh * k * 0.96, len = u * (0.014 + 0.035 * (((i * 7) % 5) / 5)) * (0.5 + k);
      const x = ((i * 157.3 + T * 0.05 * k7 * (1 + (i % 3))) % (W + 120)) - 60;
      ctx.fillStyle = i % 3 ? '#ffffff' : '#3a6c9c';
      ctx.globalAlpha = (i % 3 ? 0.3 : 0.18) * (0.5 + 0.5 * Math.sin(T * 0.05 + i * 2.3)); ctx.fillRect(x, y, len, Math.max(0.8, u * 0.0016));
    }
    ctx.restore();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#4c525c'; // the barges
    for (const x of S.barges) { ctx.fillRect(x - u * 0.016, wy + u * 0.001, u * 0.032, Math.max(1, u * 0.004)); ctx.fillRect(x - u * 0.005, wy - u * 0.002, u * 0.008, Math.max(1, u * 0.003)); }

    // 3. shells climbing on thin white trails (a smoke dragon wriggles up in colour)
    for (let i = st.shells.length - 1; i >= 0; i--) {
      const sh = st.shells[i];
      sh.age++;
      if (sh.age <= sh.T) {
        const p = sh.age / sh.T, e = 1 - (1 - p) ** 2.2;
        let x = sh.x0 + (sh.x1 - sh.x0) * p + Math.sin(sh.age * 0.55 + sh.ph) * u * 0.0006;
        if (sh.type === 'dragon') x += Math.sin(sh.age * 0.32 + sh.ph) * u * 0.014 * Math.min(1, p * 3);
        const y = sh.y0 + (sh.y1 - sh.y0) * e;
        if (sh.age % 2 === 1) sh.trail.pts.push(x, y, T);
        ctx.fillStyle = 'rgba(255,246,214,0.95)'; ctx.beginPath(); ctx.arc(x, y, Math.max(0.6, u * 0.0016), 0, TAU); ctx.fill();
      } else if (sh.age > sh.T + sh.pause) {
        sh.trail.end = T;
        if (sh.type === 'dragon') sh.type = 'ball';
        burst(st, V, sh); st.shells.splice(i, 1);
      }
    }
    for (let i = st.trails.length - 1; i >= 0; i--) { // the trails: drifting off with the wind, spreading, fading
      const tr = st.trails[i], P = tr.pts, age = tr.end < 0 ? 0 : T - tr.end, life = tr.col ? 260 : 150;
      if (age > life) { st.trails.splice(i, 1); continue; }
      if (P.length < 6) continue;
      const f = 1 - age / life, a = f ** 1.2;
      const path = () => { ctx.beginPath(); for (let j = 0; j < P.length; j += 3) { const g = T - P[j + 2], x = P[j] + wind * g * 0.8, y = P[j + 1] - 0.012 * g * k7; if (j) ctx.lineTo(x, y); else ctx.moveTo(x, y); } };
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      const wd = tr.w * (1 + age * 0.03);
      path();
      if (tr.col) { ctx.strokeStyle = rgba(tr.col, 0.5 * a); ctx.lineWidth = wd * 3.2; ctx.stroke(); ctx.strokeStyle = rgba(mix(tr.col, WHITE, 0.35), 0.45 * a); ctx.lineWidth = wd * 1.4; ctx.stroke(); }
      else { ctx.strokeStyle = `rgba(120,132,150,${(0.16 * a).toFixed(3)})`; ctx.lineWidth = wd * 2.2; ctx.stroke(); ctx.strokeStyle = `rgba(250,251,253,${(0.85 * a).toFixed(3)})`; ctx.lineWidth = wd; ctx.stroke(); }
      const r = u * 0.012 * (1 + Math.min(age, 120) * 0.02); // the mortar's puff on the barge
      ctx.globalAlpha = a * 0.8; ctx.drawImage(whiteSoft(), P[0] + wind * (T - P[2]) * 0.5 - r, P[1] - r * 0.8, r * 2, r * 1.6); ctx.globalAlpha = 1;
    }

    // 4. the bursts: their stars burn coloured smoke into the burst's layer; the smoke spreads, sags and drifts
    for (let i = st.bursts.length - 1; i >= 0; i--) {
      const b = st.bursts[i], L = b.L;
      b.age++;
      if (b.type === 'ball' && b.age <= 10) for (let j = 0; j < (pv ? 3 : 6); j++) { // a smoke ball blooms from the middle
        const a = RND() * TAU, d = b.R0 * 0.55 * Math.sqrt(RND()) * Math.sqrt(b.age / 10);
        puff(L, b.t1[j % 3], Math.cos(a) * d, Math.sin(a) * d * 0.9, b.R0 * (0.13 + RND() * 0.1), 0.42);
      }
      for (let j = b.stars.length - 1; j >= 0; j--) {
        const s = b.stars[j], ox = s.x, oy = s.y;
        s.age++;
        s.vx *= s.dr; s.vy = s.vy * s.dr + s.g; s.x += s.vx; s.y += s.vy;
        const f = s.age / s.life, r = s.r0 + (s.r1 - s.r0) * f, dd = Math.hypot(s.x - ox, s.y - oy), n = Math.min(6, Math.max(1, Math.ceil(dd / (r * 0.38))));
        for (let m = 1; m <= n; m++) puff(L, s.t[(s.age + m) % 3], ox + ((s.x - ox) * m) / n, oy + ((s.y - oy) * m) / n, r, s.a * (1 - 0.45 * f) * (n > 2 ? 0.75 : 1));
        if (s.age >= s.life || b.y + s.y > wy - u * 0.02) b.stars.splice(j, 1); // burnt out, or down to the water
      }
      L.x.globalAlpha = 1;
      const qa = b.age / b.life;
      if (qa >= 1) { st.bursts.splice(i, 1); if (st.pool.length < 10) st.pool.push(L.c); continue; }
      b.dx += wind * (0.6 + 0.8 * qa); b.dy += 0.022 * k7;
      const sc = 1 + 0.5 * (1 - Math.exp(-b.age / 160)), a = qa < 0.3 ? 1 : (1 - (qa - 0.3) / 0.7) ** 1.3;
      ctx.save(); ctx.globalAlpha = a;
      ctx.translate(b.x + b.dx, b.y + b.dy); ctx.transform(sc, 0, -0.2 * qa, sc * (1 + 0.14 * qa), 0, 0); // the higher smoke runs on faster
      ctx.drawImage(L.c, -L.ox, -L.oy, L.Wl, L.Hl);
      ctx.restore();
      if (b.stars.length) { // the stars themselves, small and bright at the head of each trail
        const hr = Math.max(0.7, b.R0 * 0.014);
        for (const s of b.stars) { ctx.fillStyle = s.hd; ctx.beginPath(); ctx.arc(b.x + b.dx + s.x * sc, b.y + b.dy + s.y * sc, hr, 0, TAU); ctx.fill(); }
      }
      if (b.age < 8) { const r = b.R0 * (0.42 + b.age * 0.07); ctx.globalAlpha = (1 - b.age / 8) ** 1.5 * 0.95; ctx.drawImage(flashSpr(), b.x - r, b.y - r, r * 2, r * 2); ctx.globalAlpha = 1; }
    }
    ctx.globalAlpha = 1;

    // 5. the near bank and its tree, in front of everything
    ctx.drawImage(S.fore, S.fx0, S.fy0, S.fw, H - S.fy0);
    ctx.restore();
  };
})();
