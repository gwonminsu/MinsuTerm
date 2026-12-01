'use strict';
/* global DAY */
/*
 * 열기구 (풍등 by day): a balloon festival on a clear summer morning, seen from up among the balloons. As many as the
 * lanterns at night and at their sizes and depths: far ones small and hazy blue with the air between, near ones crisp
 * but never larger than the nearest lantern. Each is a real hot air balloon: an envelope of gores in an inverted
 * teardrop, sewn in one of the classic patterns (stripes, zigzag bands, panels, a spiral, a sunburst…), its load tapes
 * and seams, the skirt at the mouth, load lines down to the burner frame and a wicker basket. The morning sun stands
 * high on the left, a little behind us, and lights every one of them from there. They rise slowly and drift with the
 * wind (stronger higher up), swaying a little under the envelope; now and then a near pilot fires the burner: a short
 * flame under the mouth, the throat warm for a moment, and that balloon climbs a little faster before it cools. A
 * balloon that leaves at the top rises again from below; one that drifts out downwind comes back in upwind. Far off,
 * low over the plain, more of them hang and bob.
 * Below: farmland seen from a few hundred metres up, in perspective: fields in strips and blocks (pasture, young
 * cereal, ripening barley, bare soil, a field of rape), hedgerows and tree lines along their edges, woods, a meandering
 * river with trees on its banks and a little morning mist, roads, villages and farmsteads; long shadows away from the
 * sun; the haze thickening into low hills on the horizon. All of it is drawn once; each frame only moves the balloons.
 */
(() => {
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const hex = (s) => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
  const rgba = (c, a) => `rgba(${Math.round(clamp(c[0], 0, 255))},${Math.round(clamp(c[1], 0, 255))},${Math.round(clamp(c[2], 0, 255))},${a})`;
  const mix = (c, d, k) => [c[0] + (d[0] - c[0]) * k, c[1] + (d[1] - c[1]) * k, c[2] + (d[2] - c[2]) * k];
  const scale = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

  const SKY = [[0, '#4c8bd3'], [0.4, '#7fb2e2'], [0.78, '#bcd6ec'], [1, '#dde8ee']];
  const HAZE = hex('#c9d9ea'); // the air between us and a far balloon
  const SKYLIT = hex('#cfe2f6'); // the sky's light along an envelope's rim
  // the sun: high on the left and a little behind us (y down, z toward us)
  const LN = Math.hypot(0.62, 0.52, 0.58), Lx = -0.62 / LN, Ly = -0.52 / LN, Lz = 0.58 / LN;
  const HN = Math.hypot(Lx, Ly, Lz + 1), Hx = Lx / HN, Hy = Ly / HN, Hz = (Lz + 1) / HN; // half-way to the eye: the sheen

  /* ---------- the balloons, drawn once each at the size they are shown ---------- */

  // the envelopes: a pattern over the gores, its colours, the skirt's colour
  const DESIGNS = [
    { p: 'stripes', c: ['#d92b2b', '#f07d14', '#f5c518', '#2f9e44', '#1f6fd1', '#6c3fc0'], sk: '#2a2f6e' }, // the rainbow
    { p: 'chevron', c: ['#1f5fc4', '#f5c518', '#f6f3ea', '#d92b2b'], sk: '#1a2c5c' },
    { p: 'twotone', c: ['#f5b81a', '#d8322c', '#f6f3ea'], sk: '#5a1c1c' },
    { p: 'stripes', c: ['#d8322c', '#f5c518'], sk: '#3a2a20' },
    { p: 'harlequin', c: ['#f6f3ea', '#d43c8a'], sk: '#4a2240' },
    { p: 'spiral', c: ['#139ea6', '#f6f3ea', '#f07d14'], sk: '#0f4e52' },
    { p: 'sunburst', c: ['#f5c518', '#f07d14', '#d8322c', '#1f3f8f'], sk: '#1a2448' },
    { p: 'stripes', c: ['#1f5fc4', '#f6f3ea', '#d8322c'], sk: '#1a2c5c' },
    { p: 'teeth', c: ['#1d3e7a', '#f08a1c', '#f6f3ea'], sk: '#14264a' },
    { p: 'checker', c: ['#c9302c', '#f4efe2'], sk: '#4a1a18' },
    { p: 'crown', c: ['#2f8f4a', '#f6f3ea', '#f5c518'], sk: '#173f24' },
    { p: 'bands', c: ['#6c3fc0', '#d43c8a', '#f07d14', '#f5c518'], sk: '#2e1f52' },
    { p: 'stripes', c: ['#2f9e44', '#f6f3ea'], sk: '#173f24' },
    { p: 'twotone', c: ['#5aa8e0', '#1d3e7a', '#f6f3ea'], sk: '#14264a' },
    { p: 'stripes', c: ['#f07d14', '#f6f3ea', '#f07d14', '#1d3e7a'], sk: '#3a2410' },
    { p: 'teeth', c: ['#f5c518', '#c9302c', '#2a2420'], sk: '#3a1a10' },
    { p: 'chevron', c: ['#f6f3ea', '#139ea6', '#1d3e7a', '#139ea6'], sk: '#0f3a4e' },
    { p: 'crown', c: ['#c9302c', '#f5c518', '#1d3e7a'], sk: '#4a1a18' },
  ];

  /** Which of the design's colours a point of the envelope has: g its gore, u across it (-1…1), s down from the crown (0…1), gc around in gores. */
  function pattern(p, g, u, s, gc, n) {
    switch (p) {
      case 'chevron': { const v = s - 0.075 * Math.abs(u); return v < 0.3 ? 0 : v < 0.37 ? 1 : v < 0.43 ? 2 : v < 0.5 ? 3 : 0; } // a zigzag ring
      case 'twotone': return s < 0.43 ? 0 : s < 0.475 ? 2 : 1;
      case 'harlequin': { if (s < 0.1 || s > 0.9) return 1; const b = s * 5 - 0.25; return (Math.floor(gc + b) + Math.floor(gc - b)) & 1; }
      case 'spiral': return (((Math.floor(gc * 0.5 + s * 2.4)) % n) + n) % n;
      case 'sunburst': return s < 0.2 + 0.11 * (1 - Math.abs(u)) ? 0 : s > 0.8 ? 3 : (g & 1) ? 1 : 2; // rays from the crown
      case 'teeth': return s > 0.66 - 0.24 * (1 - Math.abs(u)) ? 1 : s > 0.62 - 0.24 * (1 - Math.abs(u)) ? 2 : 0; // flames up from the mouth
      case 'checker': return s < 0.12 ? 1 : (g + Math.floor(s * 7)) & 1; // panels
      case 'crown': return s < 0.2 ? 1 : s > 0.36 && s < 0.43 ? 2 : 0;
      case 'bands': return Math.min(n - 1, Math.floor(s * n * 1.05)); // rings, crown to mouth
      default: return ((g % n) + n) % n; // stripes: the gores in turn
    }
  }

  const JACKET = ['#2b4c7e', '#b8322e', '#3c6e3a', '#d89a1c', '#4a4a52'], SKIN = ['#e6b994', '#d19a72', '#c08458'];

  /**
   * A balloon at its size (Hm: the envelope's height in px), hazed by distance: the envelope (an inverted teardrop of
   * gores, shaded pixel by pixel), the skirt, the load lines, the burner and the basket. Its pivot is the envelope's
   * middle; its sizes come with it.
   */
  function balloonSprite(Hm, des, haze, seed) {
    const r = DAY.rng(seed);
    const R = Hm * 0.43, rt = Hm * 0.115, SM = 0.38; // its widest radius (SM down from the crown), the mouth's radius
    const pad = Math.max(1.5, Hm * 0.03);
    const yT = pad, yM = yT + Hm; // the crown, the mouth
    const rs = rt * 1.08, yR = yM + Hm * 0.085, ry = rs * 0.26; // the skirt's hem
    const bw = Hm * 0.1, bh = Hm * 0.075, yB = yM + Hm * 0.25, bb = yB + bh; // the basket
    const yF = yB - Hm * 0.09; // the burner
    const W = Math.ceil(2 * (R + pad)), H = Math.ceil(bb + pad), cx = W / 2, pyv = yT + Hm * 0.45;
    const SL = DAY.layer(W, H), q = SL.c.width / W, cw = SL.c.width, ch = SL.c.height;
    const col = des.c.map(hex), n = col.length, p = des.p, ph0 = r() * TAU;
    const N = Hm * q > 44 ? 20 : Hm * q > 22 ? 16 : 12;
    const prof = (s) => (s <= SM ? R * Math.pow(Math.max(0, 1 - ((SM - s) / SM) ** 2.25), 1 / 2.25) : rt + (R - rt) * (1 - ((s - SM) / (1 - SM)) ** 1.6));

    // the envelope, pixel by pixel: the pattern (four samples a pixel), each gore bulging between its tapes, the sun,
    // the sky's light from above and along the rim, a little green from the fields below on its underside
    const y0 = Math.max(0, Math.floor(yT * q) - 1), y1 = Math.min(ch, Math.ceil(yM * q) + 2), rows = y1 - y0;
    const tc = document.createElement('canvas');
    tc.width = cw; tc.height = ch;
    const tx = tc.getContext('2d'), im = tx.createImageData(cw, rows), D = im.data;
    const sub = 0.25 / q, tapes = Hm * q > 26, tw = Math.max(0.6, Hm / 200), bulge = 1.4 * (Math.PI / N);
    const hseams = Hm * q > 60;
    for (let py = 0; py < rows; py++) {
      const Y = (y0 + py + 0.5) / q - yT, s = clamp(Y / Hm, 0, 1), rr = Math.max(0.05, prof(s));
      const sa = clamp((Y - sub) / Hm, 0, 1), sb = clamp((Y + sub) / Hm, 0, 1), ra = Math.max(0.05, prof(sa)), rb = Math.max(0.05, prof(sb));
      const e0 = Math.max(0, s - 0.003), e1 = Math.min(1, s + 0.003), dr = (prof(e1) - prof(e0)) / ((e1 - e0) * Hm);
      const nl = Math.hypot(1, dr), nrho = 1 / nl, ny = -dr / nl;
      const hsd = hseams ? Math.abs(s * 10 - Math.round(s * 10)) * Hm * 0.1 * q : 99; // the round tapes between the panels
      const hs = s > 0.05 && s < 0.95 ? clamp(1 - hsd / 0.7, 0, 1) * 0.07 : 0;
      for (let px = 0; px < cw; px++) {
        const X = (px + 0.5) / q - cx;
        if (X > rr + 2 || X < -rr - 2) continue;
        const phi = Math.asin(clamp(X / rr, -1, 1)), cphi = Math.cos(phi);
        const g = ((phi + ph0) * N) / TAU, gi = Math.floor(g), u = (g - gi) * 2 - 1;
        let cr = 0, cg = 0, cb = 0;
        for (let k = 0; k < 4; k++) {
          const xs = X + (k & 1 ? sub : -sub), up = k & 2, ss = up ? sb : sa;
          const g2 = ((Math.asin(clamp(xs / (up ? rb : ra), -1, 1)) + ph0) * N) / TAU, gi2 = Math.floor(g2);
          const c = col[pattern(p, gi2, (g2 - gi2) * 2 - 1, ss, g2, n)];
          cr += c[0]; cg += c[1]; cb += c[2];
        }
        cr *= 0.25; cg *= 0.25; cb *= 0.25;
        const pn = phi + bulge * u, nx = nrho * Math.sin(pn), nz = nrho * Math.cos(pn);
        const diff = Math.max(0, nx * Lx + ny * Ly + nz * Lz), amb = 0.4 + 0.14 * -ny + 0.06 * nz;
        const sh = Math.max(0, nx * Hx + ny * Hy + nz * Hz), spec = 0.13 * sh ** 30;
        const au = Math.abs(u), crease = 1 - 0.16 * au ** 10;
        // (a tape is thinner than a pixel: a soft line a pixel wide, as dark as the part of it the tape covers)
        const tape = tapes ? clamp(1 - (1 - au) * (Math.PI / N) * rr * cphi * q, 0, 1) * Math.min(1, tw * q) * clamp(cphi * 3, 0, 1) * 0.22 : 0;
        const dk = crease * (1 - tape) * (1 - hs), bounce = Math.max(0, ny) * 0.12;
        let R2 = cr * (amb * 0.92 + diff * 0.84 + bounce * 0.7) * dk + spec * 255;
        let G2 = cg * (amb * 0.96 + diff * 0.8 + bounce * 1.0) * dk + spec * 252;
        let B2 = cb * (amb * 1.08 + diff * 0.7 + bounce * 0.5) * dk + spec * 240;
        const rim = (1 - Math.max(0, nz)) ** 3 * 0.2 * (0.6 - 0.4 * ny); // the sky along its edge
        R2 += (SKYLIT[0] - R2) * rim; G2 += (SKYLIT[1] - G2) * rim; B2 += (SKYLIT[2] - B2) * rim;
        const o = (py * cw + px) * 4;
        D[o] = R2; D[o + 1] = G2; D[o + 2] = B2; D[o + 3] = 255;
      }
    }
    tx.putImageData(im, 0, y0);
    const sil = new Path2D(), M = 64; // its outline, smooth-edged
    sil.moveTo(cx, yT);
    for (let i = 1; i <= M; i++) { const s = (i / M) ** 1.3; sil.lineTo(cx + prof(s), yT + s * Hm); }
    for (let i = M; i >= 1; i--) { const s = (i / M) ** 1.3; sil.lineTo(cx - prof(s), yT + s * Hm); }
    sil.closePath();
    tx.setTransform(q, 0, 0, q, 0, 0); tx.globalCompositeOperation = 'destination-in'; tx.fill(sil);
    const sx = SL.x, lw = Math.max(0.4, Hm * 0.0055);
    const line = (x0, y0_, x1, y1_) => { sx.moveTo(x0, y0_); sx.lineTo(x1, y1_); };

    // the load lines behind the basket, from the back of the hem
    sx.lineCap = 'round';
    sx.strokeStyle = 'rgba(52,44,40,0.6)'; sx.lineWidth = lw;
    sx.beginPath(); line(cx - rs * 0.7, yR, cx - bw * 0.3, yB); line(cx + rs * 0.7, yR, cx + bw * 0.3, yB); sx.stroke();
    sx.drawImage(tc, 0, 0, W, H);
    // the skirt: a fabric scoop below the mouth, lit from the left
    const sk = hex(des.sk), skp = new Path2D();
    skp.moveTo(cx - rt, yM - 0.6); skp.lineTo(cx + rt, yM - 0.6); skp.lineTo(cx + rs, yR); skp.ellipse(cx, yR, rs, ry, 0, 0, Math.PI); skp.closePath();
    const sg = sx.createLinearGradient(cx - rs, 0, cx + rs, 0);
    sg.addColorStop(0, rgba(scale(sk, 1.5), 1)); sg.addColorStop(0.45, rgba(sk, 1)); sg.addColorStop(1, rgba(scale(sk, 0.62), 1));
    sx.fillStyle = sg; sx.fill(skp);
    if (Hm * q > 14) { sx.strokeStyle = rgba(scale(sk, 0.45), 0.8); sx.lineWidth = lw; sx.beginPath(); sx.ellipse(cx, yR, rs * 0.97, ry * 0.9, 0, 0, Math.PI); sx.stroke(); } // the hem
    // the people standing in the basket
    if (bw * q >= 8) {
      const np = 2 + (r() < 0.5 ? 1 : 0), hr = Math.max(0.7, bh * 0.2);
      for (let i = 0; i < np; i++) {
        const x = cx + bw * ((i + 0.5) / np - 0.5) * 0.76, hy = yB - hr * 1.5;
        sx.fillStyle = JACKET[(r() * JACKET.length) | 0]; sx.beginPath(); sx.ellipse(x, yB, hr * 1.2, hr * 0.9, 0, Math.PI, TAU); sx.fill();
        sx.fillStyle = SKIN[(r() * SKIN.length) | 0]; sx.beginPath(); sx.arc(x, hy, hr, 0, TAU); sx.fill();
      }
    }
    // the burner on its frame, on poles from the basket's corners
    const fy = yF + Hm * 0.03, fw = bw * 0.6;
    sx.strokeStyle = '#4b3a2e'; sx.lineWidth = Math.max(0.4, Hm * 0.007);
    sx.beginPath(); line(cx - bw * 0.44, yB, cx - fw / 2, fy); line(cx + bw * 0.44, yB, cx + fw / 2, fy); line(cx - fw / 2, fy, cx + fw / 2, fy); sx.stroke();
    const bgr = sx.createLinearGradient(cx - bw * 0.16, 0, cx + bw * 0.16, 0);
    bgr.addColorStop(0, '#e2e5e8'); bgr.addColorStop(0.5, '#9fa6ae'); bgr.addColorStop(1, '#666c74');
    sx.fillStyle = bgr; sx.fillRect(cx - bw * 0.17, yF, bw * 0.34, Math.max(0.6, fy - yF));
    // the basket: wicker, lit from the left, a leather rim
    const wg = sx.createLinearGradient(cx - bw / 2, 0, cx + bw / 2, 0);
    wg.addColorStop(0, '#d0a266'); wg.addColorStop(0.5, '#ab7e48'); wg.addColorStop(1, '#76502c');
    sx.fillStyle = wg;
    sx.beginPath(); sx.moveTo(cx - bw / 2, yB); sx.lineTo(cx + bw / 2, yB); sx.lineTo(cx + bw * 0.45, bb); sx.lineTo(cx - bw * 0.45, bb); sx.closePath(); sx.fill();
    if (bw * q >= 5) {
      sx.strokeStyle = 'rgba(92,60,30,0.35)'; sx.lineWidth = Math.max(0.3, bh * 0.07); sx.beginPath();
      for (let j = 1; j < 4; j++) line(cx - bw * 0.48, yB + (bh * j) / 4, cx + bw * 0.48, yB + (bh * j) / 4);
      sx.stroke();
    }
    sx.fillStyle = '#5b3b25'; sx.fillRect(cx - bw * 0.53, yB - bh * 0.08, bw * 1.06, Math.max(0.5, bh * 0.2));
    // the load lines in front, from the hem to the basket's corners and the burner frame
    sx.strokeStyle = 'rgba(46,38,36,0.78)'; sx.lineWidth = lw;
    sx.beginPath(); line(cx - rs * 0.86, yR + ry * 0.4, cx - bw * 0.5, yB); line(cx + rs * 0.86, yR + ry * 0.4, cx + bw * 0.5, yB);
    if (Hm * q > 18) { line(cx - rs * 0.3, yR + ry * 0.9, cx - fw * 0.3, fy); line(cx + rs * 0.3, yR + ry * 0.9, cx + fw * 0.3, fy); }
    sx.stroke();
    // the distance's haze over all of it
    if (haze > 0) { sx.globalCompositeOperation = 'source-atop'; sx.fillStyle = rgba(HAZE, haze.toFixed(3)); sx.fillRect(0, 0, W, H); sx.globalCompositeOperation = 'source-over'; }
    return { c: SL.c, w: W, h: H, px: cx, py: pyv, Hm, rt, mouth: yM - pyv, fire: yF - pyv, top: yT - pyv, bottom: bb - pyv };
  }

  /** The burner's flame and its glow, drawn once and stretched to each balloon. */
  function flameSprites() {
    const F = DAY.layer(16, 48), x = F.x, g = x.createLinearGradient(0, 48, 0, 0);
    g.addColorStop(0, 'rgba(255,248,220,1)'); g.addColorStop(0.3, 'rgba(255,196,80,0.95)'); g.addColorStop(0.7, 'rgba(246,118,24,0.6)'); g.addColorStop(1, 'rgba(236,90,20,0)');
    x.fillStyle = g; x.beginPath(); x.moveTo(2, 48); x.bezierCurveTo(-1, 30, 6, 14, 8, 0); x.bezierCurveTo(10, 14, 17, 30, 14, 48); x.closePath(); x.fill();
    x.fillStyle = 'rgba(255,255,240,0.9)'; x.beginPath(); x.ellipse(8, 40, 3.2, 8, 0, 0, TAU); x.fill();
    const G = DAY.layer(32, 32), gg = G.x.createRadialGradient(16, 16, 0, 16, 16, 16);
    gg.addColorStop(0, 'rgba(255,214,140,0.9)'); gg.addColorStop(0.4, 'rgba(255,170,80,0.35)'); gg.addColorStop(1, 'rgba(255,150,60,0)');
    G.x.fillStyle = gg; G.x.fillRect(0, 0, 32, 32);
    return { f: F.c, g: G.c };
  }

  /* ---------- the sky, drawn once ---------- */

  function buildSky(w, h, hz) {
    const L = DAY.layer(w, hz + 2), x = L.x;
    const g = x.createLinearGradient(0, 0, 0, hz + 2);
    for (const [o, c] of SKY) g.addColorStop(o, c);
    x.fillStyle = g; x.fillRect(0, 0, w, hz + 2);
    // the sun's glow coming in from high on the left
    const sr = Math.max(w, h) * 0.75, sg = x.createRadialGradient(-w * 0.04, -h * 0.12, 0, -w * 0.04, -h * 0.12, sr);
    sg.addColorStop(0, 'rgba(255,250,228,0.85)'); sg.addColorStop(0.22, 'rgba(255,246,218,0.38)'); sg.addColorStop(1, 'rgba(255,246,218,0)');
    x.fillStyle = sg; x.fillRect(0, 0, w, hz + 2);
    return L;
  }

  /* ---------- the country below, drawn once ---------- */

  const FIELDS = [ // [colour, weight]: pasture, young cereal, ripening barley, bare soil, stubble, hay, rape
    ['#7aa24c', 9], ['#6b9644', 8], ['#88ae58', 7], ['#5d8a3d', 5], ['#9cb862', 6], ['#a9bc6a', 4],
    ['#c4b86c', 5], ['#d1c27c', 3], ['#b8ae68', 3], ['#a68d68', 3], ['#97805f', 2], ['#b9a37a', 2], ['#bfc07e', 3], ['#d9cc58', 1],
  ].map(([c, wt]) => [hex(c), wt]);
  const FW = FIELDS.reduce((a, f) => a + f[1], 0);
  const pickField = (r) => { let v = r() * FW; for (const f of FIELDS) { v -= f[1]; if (v <= 0) return f[0]; } return FIELDS[0][0]; };
  const FOG = hex('#d6e1e6'), SHD = [44, 70, 40];

  function buildLand(w, h, hz, pv) {
    const r = DAY.rng(7321), gh = h - hz, top = Math.floor(hz - h * 0.07);
    const L = DAY.layer(w, h - top), x = L.x;
    x.translate(0, -top);
    // the ground plane in km: Z ahead of us (1 at the bottom edge), X across; we look out level from ~350 m up
    const Kp = gh, F = Kp / 0.34, cxv = w * 0.52;
    const PY = (Z) => hz + Kp / Z, PX = (X, Z) => cxv + (F * X) / Z;
    const SP = (X, Z) => { const z = Math.max(Z, 0.45); return [PX(X, z), PY(z)]; };
    const fogA = (Z) => clamp(1 - Math.exp(-(Z - 0.85) / 9), 0, 0.96);
    const fogc = (c, Z) => mix(c, FOG, fogA(Z));
    const Zf = pv ? 6 : 11; // fields one by one up to here; beyond, the plain in streaks

    // the far hills on the horizon, blue with distance, and a nearer low ridge
    const ridge = (base, amp, f, ph, c) => {
      x.fillStyle = c; x.beginPath(); x.moveTo(-2, hz + 2);
      for (let X = -2; X <= w + 6; X += 4) x.lineTo(X, base - amp * (0.55 + 0.28 * Math.sin(X * f + ph) + 0.17 * Math.sin(X * f * 2.9 + ph * 1.7)));
      x.lineTo(w + 6, hz + 2); x.closePath(); x.fill();
    };
    ridge(hz, h * 0.05, 0.0036, 1.1, '#b6c4d4');
    ridge(hz, h * 0.024, 0.0068, 4.2, '#a9bbb6');
    // the plain: hazy far off, greener toward us
    const g = x.createLinearGradient(0, hz, 0, h);
    g.addColorStop(0, '#cdd8d6'); g.addColorStop(0.05, '#b7c6a8'); g.addColorStop(0.3, '#97b27a'); g.addColorStop(1, '#7fa156');
    x.fillStyle = g; x.fillRect(0, hz - 0.5, w, gh + 1);
    // far off: fields as streaks, hedges as dark threads
    for (let Z = Zf - 1; Z < 90;) {
      const dZ = Z * 0.07, ya = PY(Z + dZ), yb = PY(Z), ww = (F * 0.35) / Z;
      for (let X0 = -4 - r() * ww; X0 < w + 4;) {
        const fw = ww * (0.5 + 2.2 * r());
        x.fillStyle = rgba(fogc(pickField(r), Z), (0.75 + 0.25 * r()).toFixed(3)); x.fillRect(X0, ya, fw + 0.5, yb - ya + 0.4);
        X0 += fw;
      }
      if (r() < 0.75 && !pv) { x.fillStyle = rgba(fogc(hex('#3d6236'), Z), 0.55); for (let X0 = 0; X0 < w;) { const sl = ww * (1 + 4 * r()); if (r() < 0.55) x.fillRect(X0, ya - 0.3, sl, Math.max(0.5, (yb - ya) * 0.3)); X0 += sl; } }
      Z += dZ;
    }

    // near: fields in strips across a grid turned to the view, gently bent; hedges along many of their edges
    const th = 0.4, cs = Math.cos(th), sn = Math.sin(th);
    const toG = (u, v) => { const uu = u + 0.05 * Math.sin(v * 1.9 + 0.3), vv = v + 0.045 * Math.sin(u * 1.4 + 2.1); return [uu * cs - vv * sn, uu * sn + vv * cs]; };
    const hw = (Z) => (Z * w) / (2 * F) + 0.4;
    let umin = 1e9, umax = -1e9, vmin = 1e9, vmax = -1e9;
    for (const [X, Z] of [[-hw(Zf), Zf], [hw(Zf), Zf], [-hw(0.9), 0.9], [hw(0.9), 0.9]]) {
      const u = X * cs + Z * sn, v = -X * sn + Z * cs;
      umin = Math.min(umin, u); umax = Math.max(umax, u); vmin = Math.min(vmin, v); vmax = Math.max(vmax, v);
    }
    const trees = [], houses = [], hedgeDots = [], hedgeSegs = [];
    const onView = (X, Z) => Z > 0.98 && Z < Zf + 1 && Math.abs(X) < hw(Z);
    // a hedge from a to b (lattice): near, a band of bushes with a tree standing out of it here and there, a gap now
    // and then; far off, a thread of dots
    const hedge = (ua, va, ub, vb) => {
      const len = Math.hypot(ub - ua, vb - va), tr = 0.15 + 0.4 * r();
      let prev = null, on = true;
      for (let t = 0; t <= len + 1e-9;) {
        const f = Math.min(1, t / len), [X, Z] = toG(ua + (ub - ua) * f, va + (vb - va) * f);
        const sp = Math.max(0.009, Z * 0.0034);
        t += sp * (0.7 + 0.6 * r());
        if (r() < 0.04) on = !on;
        if (!onView(X, Z) || !on) { prev = null; continue; }
        if (Z > 6.5) { hedgeDots.push(X, Z); prev = null; continue; }
        if (prev) hedgeSegs.push([prev[0], prev[1], X, Z]);
        prev = [X, Z];
        if (r() < tr) trees.push([X, Z, (r() < 0.25 ? 0.0075 : 0.005) * (0.75 + 0.5 * r()), r()]);
      }
    };
    const edges = [];
    for (let v0 = vmin - 0.3; v0 < vmax;) {
      const v1 = v0 + 0.16 + 0.24 * r();
      let ub = umin - 0.3 - r() * 0.3, ut = ub + (r() - 0.5) * 0.08;
      while (ub < umax) {
        const wdt = 0.14 + 0.38 * r(), ub2 = ub + wdt, ut2 = ub2 + (r() - 0.5) * 0.08;
        const C = [[ub, v0], [ub2, v0], [ut2, v1], [ut, v1]], G = C.map(([u, v]) => toG(u, v));
        const Zs = G.map((p) => p[1]), zmin = Math.min(...Zs), zmax = Math.max(...Zs), zc = (zmin + zmax) / 2;
        if (zmax > 1 && zmin < Zf + 0.5) {
          const P = new Path2D(), m = zc < 3 ? 4 : 2, pts = [];
          for (let e = 0; e < 4; e++) {
            const [ua, va] = C[e], [ub_, vb_] = C[(e + 1) % 4];
            for (let k = 0; k < m; k++) { const f = k / m, [X, Z] = toG(ua + (ub_ - ua) * f, va + (vb_ - va) * f); pts.push(SP(X, Z)); }
          }
          let xmn = 1e9, xmx = -1e9;
          for (const [px] of pts) { xmn = Math.min(xmn, px); xmx = Math.max(xmx, px); }
          if (xmx > -4 && xmn < w + 4) {
            pts.forEach(([px, py], i) => (i ? P.lineTo(px, py) : P.moveTo(px, py))); P.closePath();
            const base = scale(pickField(r), 0.94 + 0.1 * r()), fc = fogc(base, zc);
            x.fillStyle = rgba(fc, 1); x.fill(P);
            if (zc < 3.4 && !pv) { // drill rows, cut swathes or furrows along the field, tramlines in the crops
              x.save(); x.clip(P);
              const dark = r() < 0.55, along = r() < 0.6, spc = 0.014 + 0.012 * r();
              x.strokeStyle = dark ? rgba(scale(fc, 0.86), 0.5) : rgba(mix(fc, [250, 248, 220], 0.25), 0.5); x.lineWidth = Math.max(0.5, (F * 0.004) / zc);
              x.beginPath();
              if (along) for (let vv = v0 + spc / 2; vv < v1; vv += spc) { const [Xa, Za] = toG(Math.min(ub, ut) - 0.05, vv), [Xb, Zb] = toG(Math.max(ub2, ut2) + 0.05, vv), a = SP(Xa, Za), b = SP(Xb, Zb); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); }
              else for (let uu = Math.min(ub, ut) + spc / 2; uu < Math.max(ub2, ut2); uu += spc) { const [Xa, Za] = toG(uu, v0 - 0.02), [Xb, Zb] = toG(uu, v1 + 0.02), a = SP(Xa, Za), b = SP(Xb, Zb); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); }
              x.stroke();
              // the light falls a little unevenly over a field (the lie of the land)
              const lg = x.createLinearGradient(xmn, 0, xmx, 0);
              lg.addColorStop(0, 'rgba(255,252,230,0.08)'); lg.addColorStop(1, 'rgba(40,60,30,0.07)');
              x.fillStyle = lg; x.fill(P);
              x.restore();
            }
            if (zc < 7 && !pv) { x.strokeStyle = rgba(mix(scale(fc, 0.82), FOG, fogA(zc) * 0.5), 0.35); x.lineWidth = 0.6; x.stroke(P); } // the margins
            if (!pv) {
              if (r() < 0.42) edges.push([ub, v0, ub2, v0]);
              if (r() < 0.3) edges.push([ub, v0, ut, v1]);
            }
          }
        }
        ub = ub2; ut = ut2;
      }
      v0 = v1;
    }
    for (const [ua, va, ub, vb] of edges) hedge(ua, va, ub, vb);

    // woods: blocks of trees on the fields, their edges ragged
    if (!pv) {
      for (let i = 0; i < 14; i++) {
        const Z0 = 1.9 + 8 * r() ** 1.2, X0 = (r() - 0.5) * 2 * hw(Z0) * 0.95, rad = (0.05 + 0.13 * r()) * Math.min(1.6, 0.6 + Z0 * 0.15), M = 18, ph = [r() * 9, r() * 9];
        const rf = (a) => rad * (1 + 0.25 * Math.sin(a * 3 + ph[0]) + 0.12 * Math.sin(a * 7 + ph[1]));
        const P = new Path2D();
        for (let k = 0; k <= M; k++) { const a = (k / M) * TAU, R0 = rf(a), p = SP(X0 + Math.cos(a) * R0 * 1.4, Z0 + Math.sin(a) * R0); k ? P.lineTo(p[0], p[1]) : P.moveTo(p[0], p[1]); }
        x.fillStyle = rgba(fogc(hex('#46703a'), Z0), 1); x.fill(P);
        const sp = Math.max(0.011, Z0 * 0.0042);
        for (let dz = -rad * 1.3; dz < rad * 1.3; dz += sp) {
          for (let dx = -rad * 1.8; dx < rad * 1.8; dx += sp * 1.1) {
            const X = X0 + dx + (r() - 0.5) * sp, Z = Z0 + dz + (r() - 0.5) * sp, a = Math.atan2(dz, dx / 1.4);
            if (Math.hypot(dx / 1.4, dz) > rf(a) || !onView(X, Z)) continue;
            if (Z < 6.5) trees.push([X, Z, 0.006 * (0.7 + 0.6 * r()), r()]);
          }
        }
      }
    }

    // the river: a meander across the plain, the sky in it, trees along its banks; roads
    const ribbon = (cl, wd) => { // a band of width wd (km) along a line on the ground
      const Lf = [], Rt = [];
      for (let i = 0; i < cl.length; i++) {
        const a = cl[Math.max(0, i - 1)], b = cl[Math.min(cl.length - 1, i + 1)], tx = b[0] - a[0], tz = b[1] - a[1], tl = Math.hypot(tx, tz) || 1;
        const nx = -tz / tl, nz = tx / tl, [X, Z] = cl[i];
        Lf.push(SP(X + (nx * wd) / 2, Z + (nz * wd) / 2)); Rt.push(SP(X - (nx * wd) / 2, Z - (nz * wd) / 2));
      }
      const P = new Path2D();
      Lf.forEach(([px, py], i) => (i ? P.lineTo(px, py) : P.moveTo(px, py)));
      for (let i = Rt.length - 1; i >= 0; i--) P.lineTo(Rt[i][0], Rt[i][1]);
      P.closePath();
      return { P, Lf, Rt };
    };
    const river = [];
    for (let Z = 0.8; Z < 60; Z += Math.min(Z * 0.025, 0.35)) river.push([-0.55 + 0.42 * Math.sin(0.85 * Z + 0.4) + 0.16 * Math.sin(2.3 * Z + 1.1) + 0.045 * Z, Z]);
    const rv = ribbon(river, 0.036);
    const wg = x.createLinearGradient(0, hz, 0, h);
    wg.addColorStop(0, '#d3e0e8'); wg.addColorStop(0.12, '#bcd0de'); wg.addColorStop(1, '#93b4cc');
    x.fillStyle = wg; x.fill(rv.P);
    x.lineCap = 'round';
    for (const side of [rv.Lf, rv.Rt]) { // its banks
      for (let i = 1; i < side.length; i++) {
        const Z = river[i][1];
        if (Z > 12) break;
        x.strokeStyle = rgba(fogc(hex('#56704a'), Z), 0.55); x.lineWidth = Math.max(0.5, (F * 0.004) / Z);
        x.beginPath(); x.moveTo(side[i - 1][0], side[i - 1][1]); x.lineTo(side[i][0], side[i][1]); x.stroke();
      }
    }
    if (!pv) {
      for (let i = 0; i < river.length - 1; i++) { // the trees on its banks
        const [X, Z] = river[i], [X2, Z2] = river[i + 1], tl = Math.hypot(X2 - X, Z2 - Z) || 1, nx = -(Z2 - Z) / tl, nz = (X2 - X) / tl;
        const sp = Math.max(0.01, Z * 0.0036);
        for (let t = 0; t < tl; t += sp) {
          for (const sd of [-1, 1]) {
            if (r() < 0.35) continue;
            const o = 0.028 + 0.012 * r(), XX = X + ((X2 - X) * t) / tl + nx * o * sd, ZZ = Z + ((Z2 - Z) * t) / tl + nz * o * sd;
            if (!onView(XX, ZZ)) continue;
            if (ZZ > 6.5) hedgeDots.push(XX, ZZ); else trees.push([XX, ZZ, 0.0055 * (0.7 + 0.6 * r()), r()]);
          }
        }
      }
    }
    const roads = [[], [], []];
    for (let Z = 0.8; Z < 40; Z += Math.min(Z * 0.03, 0.4)) roads[0].push([0.95 - 0.13 * Z + 0.09 * Math.sin(Z * 0.9), Z]);
    for (let X = -9; X < 9; X += 0.08) roads[1].push([X, 2.7 + 0.18 * Math.sin(X * 0.8 + 0.5) + 0.06 * X]);
    for (let X = -14; X < 14; X += 0.15) roads[2].push([X, 6.6 + 0.4 * Math.sin(X * 0.45 + 2)]);
    for (const rd of roads) {
      const rb = ribbon(rd, 0.009);
      x.fillStyle = rgba(fogc(hex('#ddd4bc'), rd[(rd.length / 2) | 0][1] * 0.7), 0.92); x.fill(rb.P);
    }

    // villages and farmsteads: a few roofs by the roads, a church tower; a barn and its trees out in the fields
    const ROOF = ['#b0523a', '#a14b37', '#8f4434', '#6c7078', '#5d6470', '#b9603f'].map(hex), WALL = ['#f1eadc', '#e6dfcf', '#d9cfba', '#ece6da'].map(hex);
    const village = (X0, Z0, n, church) => {
      for (let i = 0; i < n; i++) {
        const a = r() * TAU, d = 0.12 * Math.sqrt(r()), X = X0 + Math.cos(a) * d * 1.3, Z = Z0 + Math.sin(a) * d;
        if (onView(X, Z)) houses.push([X, Z, 0.011 + 0.006 * r(), ROOF[(r() * ROOF.length) | 0], WALL[(r() * WALL.length) | 0], 0]);
        if (r() < 0.5 && onView(X + 0.02, Z + 0.015)) trees.push([X + 0.02 + 0.01 * r(), Z + 0.015, 0.006, r()]);
      }
      if (church && onView(X0, Z0)) houses.push([X0, Z0, 0.016, hex('#6c7078'), hex('#e8e1d2'), 1]);
    };
    if (!pv) {
      village(0.95 - 0.13 * 2.7 + 0.09 * Math.sin(2.7 * 0.9) + 0.06, 2.75, 22, true); // at the crossroads
      village(-2.2, 6.7, 16, true);
      village(2.6, 4.2, 9, false);
      village(-0.9, 11.5, 12, true);
      for (let i = 0; i < 14; i++) {
        const Z = 1.2 + 8 * r() ** 1.3, X = (r() - 0.5) * 2 * hw(Z) * 0.9;
        houses.push([X, Z, 0.012, ROOF[(r() * ROOF.length) | 0], WALL[(r() * WALL.length) | 0], 0]);
        if (r() < 0.6) houses.push([X + 0.025, Z + 0.01, 0.016, hex('#8a4a36'), hex('#b8a184'), 2]);
        for (let k = 0; k < 3 + r() * 4; k++) trees.push([X - 0.02 + 0.06 * r(), Z + 0.012 + 0.03 * r(), 0.006 * (0.8 + 0.4 * r()), r()]);
      }
    }

    // the far hedges and tree lines: dark threads of dots
    if (hedgeDots.length) {
      for (let lo = 6.5; lo < Zf + 1; lo *= 1.18) {
        const hi = lo * 1.18;
        x.fillStyle = rgba(fogc(hex('#3c6334'), lo * 1.08), 0.85); x.beginPath();
        for (let i = 0; i < hedgeDots.length; i += 2) {
          const Z = hedgeDots[i + 1];
          if (Z < lo || Z >= hi) continue;
          const [px, py] = SP(hedgeDots[i], Z), rr = Math.max(0.55, (F * 0.005) / Z);
          x.moveTo(px + rr, py - rr * 0.6); x.ellipse(px, py - rr * 0.6, rr, rr * 0.8, 0, 0, TAU);
        }
        x.fill();
      }
    }
    // the near hedges: their shadow away from the sun, the bushes, their sunlit tops
    if (hedgeSegs.length) {
      x.lineCap = 'round'; x.lineJoin = 'round';
      for (let lo = 0.9; lo < 6.6; lo *= 1.12) {
        const hi = lo * 1.12, Zm = lo * 1.06, wd = Math.max(0.7, (F * 0.0055) / Zm), fa = fogA(Zm), seg = hedgeSegs.filter((sg) => sg[1] >= lo && sg[1] < hi);
        if (!seg.length) continue;
        for (const [col, a, ox, oy, k] of [[SHD, 0.26 * (1 - fa), 0.9, -0.15, 1.3], [hex('#3e6a35'), 1, 0, -0.35, 1], [hex('#6e9a48'), 0.85, -0.12, -0.62, 0.45]]) {
          x.strokeStyle = rgba(mix(col, FOG, fa), a.toFixed(3)); x.lineWidth = wd * k; x.beginPath();
          for (const [Xa, Za, Xb, Zb] of seg) { const A = SP(Xa, Za), B = SP(Xb, Zb); x.moveTo(A[0] + ox * wd, A[1] + oy * wd); x.lineTo(B[0] + ox * wd, B[1] + oy * wd); }
          x.stroke();
        }
      }
    }
    // the trees and houses, far to near: each tree a crown lit on its left, its shadow long to the right and away
    const items = trees.map((t) => [t[1], 0, t]).concat(houses.map((o) => [o[1], 1, o])).sort((a, b) => b[0] - a[0]);
    const TD = hex('#38612f'), TL = hex('#6e9a48'), TH = hex('#9cc070'), SH = SHD;
    const bins = [];
    for (let i = 0; i < items.length;) { // bins of a like distance, drawn a pass at a time
      const Z0 = items[i][0], bin = [];
      while (i < items.length && items[i][0] > Z0 / 1.1) bin.push(items[i++]);
      bins.push([Z0, bin]);
    }
    for (const [Z0, bin] of bins) {
      const fa = fogA(Z0);
      x.fillStyle = rgba(SH, (0.3 * (1 - fa)).toFixed(3)); x.beginPath();
      for (const [Z, k, o] of bin) {
        const [px, py] = SP(o[0], Z), rr = (F * o[2]) / Z;
        if (k === 0) { x.moveTo(px + rr * 2.8, py - rr * 0.1); x.ellipse(px + rr * 1.4, py - rr * 0.1, rr * 1.4, rr * 0.38, 0, 0, TAU); }
        else { x.moveTo(px + rr * 2.2, py); x.ellipse(px + rr * 1.1, py, rr * 1.1, rr * 0.3, 0, 0, TAU); }
      }
      x.fill();
      for (const [col, dx, dy, k] of [[TD, 0, 0, 1], [TL, -0.28, -0.3, 0.62], [TH, -0.42, -0.48, 0.28]]) {
        x.fillStyle = rgba(mix(col, FOG, fa), 1); x.beginPath();
        for (const [Z, kk, o] of bin) {
          if (kk !== 0) continue;
          const [px, py] = SP(o[0], Z), rr = Math.max(0.6, (F * o[2]) / Z) * (0.9 + 0.2 * o[3]);
          if (k < 1 && rr < 1.4) continue;
          const cx = px + dx * rr, cy = py - rr * 1.05 + dy * rr;
          x.moveTo(cx + rr * k, cy); x.arc(cx, cy, rr * k, 0, TAU);
        }
        x.fill();
      }
      for (const [Z, kk, o] of bin) {
        if (kk !== 1) continue;
        const [px, py] = SP(o[0], Z), s = Math.max(1, (F * o[2]) / Z), roof = mix(o[3], FOG, fa), wall = mix(o[4], FOG, fa);
        if (o[5] === 1) { // a church: the nave, the tower and its spire
          x.fillStyle = rgba(wall, 1); x.fillRect(px - s * 0.9, py - s * 0.55, s * 1.6, s * 0.55);
          x.fillStyle = rgba(roof, 1); x.fillRect(px - s * 0.9, py - s * 0.85, s * 1.6, s * 0.32);
          x.fillStyle = rgba(wall, 1); x.fillRect(px - s * 1.15, py - s * 1.6, s * 0.42, s * 1.6);
          x.fillStyle = rgba(scale(roof, 0.85), 1); x.beginPath(); x.moveTo(px - s * 1.2, py - s * 1.6); x.lineTo(px - s * 0.94, py - s * 2.6); x.lineTo(px - s * 0.68, py - s * 1.6); x.closePath(); x.fill();
          continue;
        }
        const bw = s * (o[5] === 2 ? 1.5 : 1), wh = s * 0.4;
        x.fillStyle = rgba(scale(wall, o[5] === 2 ? 0.95 : 1), 1); x.fillRect(px - bw / 2, py - wh, bw, wh); // the wall toward us
        x.fillStyle = rgba(mix(roof, [255, 236, 210], 0.18), 1); x.fillRect(px - bw / 2, py - wh - s * 0.32, bw, s * 0.32); // the roof's slope toward us, in the sun
        x.fillStyle = rgba(scale(roof, 0.78), 1); x.fillRect(px - bw / 2, py - wh - s * 0.55, bw, s * 0.24); // its far slope
      }
    }
    // morning mist lying along the river, and the haze over the horizon
    if (!pv) {
      const mist = ribbon(river.filter((p) => p[1] > 2.4 && p[1] < 30), 0.2), my = PY(2.4);
      const mg = x.createLinearGradient(0, hz, 0, my);
      mg.addColorStop(0, 'rgba(246,248,250,0.34)'); mg.addColorStop(0.7, 'rgba(246,248,250,0.24)'); mg.addColorStop(1, 'rgba(246,248,250,0)');
      x.filter = `blur(${Math.max(1.5, gh * 0.012).toFixed(1)}px)`;
      x.fillStyle = mg; x.fill(mist.P);
      x.filter = 'none';
    }
    const hg = x.createLinearGradient(0, hz - h * 0.05, 0, hz + gh * 0.16);
    hg.addColorStop(0, 'rgba(221,232,238,0)'); hg.addColorStop(0.45, 'rgba(221,232,238,0.55)'); hg.addColorStop(0.62, 'rgba(221,232,238,0.45)'); hg.addColorStop(1, 'rgba(221,232,238,0)');
    x.fillStyle = hg; x.fillRect(0, hz - h * 0.05, w, h * 0.05 + gh * 0.16);
    return { L, top };
  }

  /* ---------- the flight ---------- */

  function sprite(d, b) {
    let di;
    do di = (d.r() * DESIGNS.length) | 0; while (d.recent.includes(di));
    d.recent.push(di); if (d.recent.length > 6) d.recent.shift();
    b.spr = balloonSprite(b.Hm, DESIGNS[di], b.haze, (d.r() * 1e9) | 0);
  }

  function make(w, h, sc0) {
    const pv = h < 90, r = DAY.rng(20261201), hz = Math.round(h * (pv ? 0.66 : 0.7));
    const sc = Math.max(pv ? 0.42 : 0.22, Math.min(1, sc0 || h / 420)), sv = Math.max(0.5, sc);
    const d = { w, h, hz, pv, r, T: 0, recent: [], fl: flameSprites() };
    d.sky = buildSky(w, h, hz);
    d.land = buildLand(w, h, hz, pv);
    const k = clamp(h / 800, 0.3, 1.2);
    d.clouds = [];
    for (let i = 0; i < (pv ? 1 : 6); i++) { // fair-weather cumulus far off over the plain, small and hazy with distance
      const size = (pv ? 30 : 60 + 80 * r()) * k, spr = DAY.cloud(610 + i * 37, size, { shade: 'rgba(170,186,206,0.55)', lit: '#fbfcfd' });
      d.clouds.push({ spr, x: ((i + r() * 0.8) / 6) * (w + size) - size, y: hz - h * (0.03 + 0.05 * r()) - spr.h * 0.45, sy: 0.55, v: (0.012 + 0.012 * r()) * k, a: 0.5 }); // (seen edge-on, flattened)
    }
    // the balloons: as many as the lanterns, at their sizes and depths; a few more far off, low over the plain
    const area = Math.max(1, (w * h) / 40000), n = Math.min(26, Math.round(0.6 * area) + 10), nf = pv ? 1 : Math.round(n * 0.35);
    const bs = [], perm = (m) => { const a = Array.from({ length: m }, (_, i) => i); for (let i = m - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const px = perm(n + nf), py = perm(n); // spread evenly over the view, each in its own column and row
    for (let i = 0; i < n + nf; i++) {
      const far = i >= n, z = far ? 0.08 + 0.15 * r() : 0.25 + r() * 0.75, s = far ? (2.2 + z * 14) * sc : (5 + z * 13) * sc;
      const b = { z, far, Hm: s * 1.75, haze: 0.6 * (1 - z) ** 1.35, x: ((px[i] + r()) / (n + nf)) * w, y: far ? hz - h * (0.02 + 0.2 * r()) : ((py[i] + r()) / n) * h * 1.05, ph: r() * TAU, sw: r() * TAU };
      b.v = (0.1 + z * 0.32) * sv * 0.72; // (the lanterns' climb, a little slower)
      b.vx = (0.03 + z * 0.15) * sv;
      b.sws = 0.006 + z * 0.004;
      b.heat = 0.5 + r() * 0.5; b.vy = b.v; b.burn = 0; b.bt = 0; b.next = 60 + r() * 900; b.dbl = false;
      if (far) { b.y0 = b.y; b.A = 3 + 8 * r() * k; b.om = 0.0012 + 0.0015 * r(); }
      sprite(d, b);
      bs.push(b);
    }
    d.balloons = bs.sort((a, b) => a.z - b.z);
    const near = bs[bs.length - 1];
    if (near && near.z > 0.6) near.next = 45; // the first burn comes soon
    return d;
  }

  function step(d, b, T) {
    const { w, h, r } = d, S = b.spr;
    if (b.far) { // far off: drifting slowly, rising and sinking a little as the pilots trim their height
      b.x += b.vx * 0.6;
      b.y = b.y0 + Math.sin(T * b.om + b.ph) * b.A;
      if (b.x - S.w / 2 > w + 2) { b.x = -S.w / 2 - 2; b.y0 = d.hz - d.h * (0.02 + 0.2 * r()); }
      return;
    }
    // the burner: a blast now and then (sometimes two short ones) on the nearer balloons; the air inside heats, then cools
    if (b.z > 0.55) {
      if (b.burn > 0) {
        b.burn--; b.bt++; b.heat = Math.min(1.5, b.heat + 0.02);
        if (!b.burn) b.next = b.dbl ? 12 + r() * 10 : 500 + r() * 900;
      } else if (--b.next <= 0) {
        b.dbl = !b.dbl && r() < 0.3;
        b.burn = Math.round(b.dbl ? 18 + r() * 12 : 30 + r() * 40); b.bt = 0;
      }
    }
    b.heat *= 0.9975;
    b.vy += (b.v * (0.55 + 0.5 * b.heat) - b.vy) * 0.01; // hotter, it climbs faster (a little behind the burner)
    const alt = clamp(1 - b.y / h, 0, 1); // the wind: stronger higher up, in slow swells
    b.x += b.vx * (0.65 + 0.6 * alt) * (1 + 0.2 * Math.sin(T * 0.002 + b.ph));
    b.y -= b.vy;
    b.sw += b.sws;
    if (b.y + S.bottom < -2) { b.y = h - S.top + 2 + r() * 30; b.x = (-0.1 + 1.05 * r()) * w; sprite(d, b); } // gone at the top: another rises from below
    else if (b.x - S.w / 2 > w + 2) { b.x = -S.w / 2 - 2; b.y = Math.max(h * 0.12, b.y); } // drifted out downwind: in again upwind
  }

  function drawBalloon(ctx, d, b, T) {
    const S = b.spr, sway = b.far ? 0 : Math.sin(b.sw) * (0.6 + 1.8 * b.z), tilt = b.far ? 0 : Math.cos(b.sw) * 0.025;
    ctx.save(); ctx.translate(b.x + sway, b.y); ctx.rotate(tilt);
    ctx.drawImage(S.c, -S.px, -S.py, S.w, S.h);
    if (b.burn > 0) { // the flame up into the mouth, the throat warm with it
      const f = Math.min(1, (b.bt + 1) / 3) * Math.min(1, b.burn / 3) * (0.85 + 0.1 * Math.sin(T * 2.3 + b.ph) + 0.07 * Math.sin(T * 3.7));
      const L = (S.fire - S.mouth) * 1.25 * f, fw = Math.max(1, S.Hm * 0.055), gs = S.rt * 4.2;
      ctx.globalAlpha = 0.5 * f * (1 - b.haze); ctx.drawImage(d.fl.g, -gs / 2, S.mouth + S.Hm * 0.04 - gs / 2, gs, gs);
      ctx.globalAlpha = f * (1 - b.haze * 0.6); ctx.drawImage(d.fl.f, -fw / 2, S.fire - L, fw, L);
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  // the picker's still: the nearest balloon's burner firing
  window.BG_DAY_STILL.lanterns = (bg) => {
    const d = bg.day, b = d && d.balloons[d.balloons.length - 1];
    if (b && !b.far) { b.burn = 30; b.bt = 6; }
    return 2;
  };

  function frame(d, ctx) {
    const { w, h } = d, T = ++d.T;
    ctx.drawImage(d.sky.c, 0, 0, w, d.hz + 2);
    for (const c of d.clouds) {
      c.x += c.v;
      if (c.x > w + 10) c.x = -c.spr.w - d.r() * w * 0.2;
      ctx.globalAlpha = c.a; ctx.drawImage(c.spr.c, c.x, c.y, c.spr.w, c.spr.h * (c.sy || 1));
    }
    ctx.globalAlpha = 1;
    ctx.drawImage(d.land.L.c, 0, d.land.top, w, h - d.land.top);
    for (const b of d.balloons) { step(d, b, T); drawBalloon(ctx, d, b, T); }
  }

  // each background's last scene: while its size keeps changing (a window being dragged larger) that one is drawn
  // stretched, and the country is built again (some tens of ms) only once the size has held still for a moment
  const PREV = new WeakMap();

  window.BG_DAY.lanterns = (bg, ctx, w, h) => {
    let d = bg.day;
    if (!d) {
      const p = PREV.get(bg), key = `${w}x${h}@${window.devicePixelRatio || 1}`;
      if (p && p.key !== key) {
        if (p.next !== key) { p.next = key; p.hold = 0; }
        if (++p.hold < 8) { ctx.save(); ctx.scale(w / p.w, h / p.h); frame(p, ctx); ctx.restore(); return; }
      }
      d = DAY.state(bg, make);
      d.key = key;
      PREV.set(bg, d);
    }
    frame(d, ctx);
  };
})();
