'use strict';
/* global DAY */
/*
 * 열기구 (풍등 by day): the sky lantern's big brother on a calm early morning. The sun has just come up over the hills
 * on the left: the sky warm and pale low down, blue overhead, a few thin clouds with their undersides lit; a hazy range
 * and a band of mist along the horizon, fields and hedgerows below with long morning shadows. Hot air balloons hang at
 * different distances, far ones small and hazy, near ones large and crisp: envelopes sewn from gores in their patterns
 * (stripes, a rainbow, chevrons, two-tone, harlequin diamonds, a spiral, a sunburst), each gore bulging a little between
 * its load tapes and lit from the low sun, the skirt at the mouth, load lines down to the burner and a wicker basket
 * with its passengers. They rise slowly and drift with the wind (faster higher up), swaying a little. Now and then a
 * pilot fires the burner: a tongue of flame up into the mouth, the envelope glowing warmer from inside for a moment
 * with its tapes dark against the light, and that balloon climbs faster for a while before it cools. Balloons leave at
 * the top or downwind; new ones rise from behind the far hills or beyond the fields, from below, or drift in upwind.
 * Never more than a few at a time.
 */
(() => {
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const hex = (s) => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
  const rgba = (c, a) => `rgba(${Math.round(clamp(c[0], 0, 255))},${Math.round(clamp(c[1], 0, 255))},${Math.round(clamp(c[2], 0, 255))},${a})`;
  const scale = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

  const SKY = [[0, '#3f7cc6'], [0.38, '#78aee0'], [0.64, '#b9cfe8'], [0.84, '#ecd4c8'], [1, '#f8d6b2']];
  const HAZE = hex('#d4dbea');
  const SUN = [0.085]; // the sun: of the width from the left (just up over the far range there)
  // the low sun's light, from the left and a little from above and in front (y down, z toward us)
  const LN = Math.hypot(0.74, 0.26, 0.62), Lx = -0.74 / LN, Ly = -0.26 / LN, Lz = 0.62 / LN;
  const HN = Math.hypot(Lx, Ly, Lz + 1), Hx = Lx / HN, Hy = Ly / HN, Hz = (Lz + 1) / HN; // half-way to the eye: the sheen
  const VX = 0.13, VY = 0.17; // the near balloons' drift and climb (px a frame on a 800 px high view)

  /* ---------- the balloons, drawn once each ---------- */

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
    { p: 'twotone', c: ['#2a9a4a', '#1f5fc4', '#f6f3ea'], sk: '#163a52' },
  ];

  /** Which of the design's colours a point of the envelope has: g its gore, u across it (-1…1), s down from the crown (0…1), gc around in gores. */
  function pattern(p, g, u, s, gc, n) {
    switch (p) {
      case 'chevron': { const v = s - 0.08 * Math.abs(u); return v < 0.3 ? 0 : v < 0.38 ? 1 : v < 0.44 ? 2 : v < 0.52 ? 3 : 0; } // a zigzag ring
      case 'twotone': return s < 0.43 ? 0 : s < 0.475 ? 2 : 1;
      case 'harlequin': { if (s < 0.1 || s > 0.9) return 1; const b = s * 5 - 0.25; return (Math.floor(gc + b) + Math.floor(gc - b)) & 1; }
      case 'spiral': return (((Math.floor(gc * 0.5 + s * 2.4)) % n) + n) % n;
      case 'sunburst': return s < 0.2 + 0.11 * (1 - Math.abs(u)) ? 0 : s > 0.8 ? 3 : (g & 1) ? 1 : 2; // rays from the crown
      default: return ((g % n) + n) % n; // stripes: the gores in turn
    }
  }

  const JACKET = ['#2b4c7e', '#b8322e', '#3c6e3a', '#d89a1c', '#4a4a52', '#7a3b8a'], SKIN = ['#e6b994', '#d19a72', '#c08458'], HAIR = ['#3a2a20', '#6b4a2a', '#22201e', '#8a8a8a', '#b8322e'];

  /**
   * A balloon at its size (Hm: the envelope's height in px), hazed by distance: the envelope (an inverted teardrop of
   * gores, shaded pixel by pixel), the skirt, the load lines, the burner, the basket and the people in it. With it the
   * glow it gives when the burner fires (drawn over it, 'lighter'). The pivot is the envelope's middle. Painted a few
   * rows at a time (a step of this job each frame, while the new balloon is still out of sight); its sizes go into S
   * at once.
   */
  function* balloonJob(Hm, des, haze, seed, S) {
    const r = DAY.rng(seed), pick = (a) => a[(r() * a.length) | 0];
    const R = Hm * 0.43, rt = Hm * 0.105, SM = 0.4; // its widest radius (0.4 down from the crown), the mouth's radius
    const pad = Math.ceil(Math.max(2, Hm * 0.03));
    const yT = pad, yM = yT + Hm; // the crown, the mouth
    const rs = rt * 1.18, yR = yM + Hm * 0.068, ry = rs * 0.36; // the skirt's hem, seen a little from below
    const bw = Hm * 0.11, bh = Hm * 0.08, yB = yM + Hm * 0.215; // the basket (its top edge)
    const yF = yB - Hm * 0.07; // the burner's nozzle
    const W = Math.ceil(2 * (R + pad)), H = Math.ceil(yB + bh + pad), cx = W / 2, pyv = yT + Hm * 0.45;
    const SL = DAY.layer(W, H), G = DAY.layer(W, H), q = SL.c.width / W, cw = SL.c.width, ch = SL.c.height, bb = yB + bh;
    const col = des.c.map(hex), n = col.length, p = des.p;
    const N = Hm > 90 ? 20 : Hm > 40 ? 16 : 12, ph0 = r() * TAU;
    const prof = (s) => (s <= SM ? R * Math.sqrt(Math.max(0, 1 - ((SM - s) / SM) ** 2)) : rt + (R - rt) * (1 - ((s - SM) / (1 - SM)) ** 1.7));
    Object.assign(S, { c: SL.c, g: G.c, w: W, h: H, px: cx, py: pyv, Hm, R, rs, ry, mouth: yR - pyv, fire: yF - pyv, top: yT - pyv, bottom: bb - pyv });
    yield;

    // the envelope, pixel by pixel: the pattern (four samples a pixel), each gore bulging, the low sun, the sky above
    const y0 = Math.max(0, Math.floor(yT * q) - 1), y1 = Math.min(ch, Math.ceil(yM * q) + 2), rows = y1 - y0;
    const tc = document.createElement('canvas'), gc = document.createElement('canvas');
    tc.width = gc.width = cw; tc.height = gc.height = ch;
    const tx = tc.getContext('2d'), gx = gc.getContext('2d');
    const im = tx.createImageData(cw, rows), gm = gx.createImageData(cw, rows), D = im.data, E = gm.data;
    const sub = 0.25 / q, tapes = Hm > 45, hseams = Hm > 90, tw = Math.max(0.7, Hm / 220), bulge = 1.5 * (Math.PI / N);
    for (let py = 0; py < rows; py++) {
      const Y = (y0 + py + 0.5) / q - yT, s = clamp(Y / Hm, 0, 1), rr = Math.max(0.05, prof(s));
      const sa = clamp((Y - sub) / Hm, 0, 1), sb = clamp((Y + sub) / Hm, 0, 1), ra = Math.max(0.05, prof(sa)), rb = Math.max(0.05, prof(sb));
      const e0 = Math.max(0, s - 0.003), e1 = Math.min(1, s + 0.003), dr = (prof(e1) - prof(e0)) / ((e1 - e0) * Hm);
      const nl = Math.hypot(1, dr), nrho = 1 / nl, ny = -dr / nl;
      const hsd = hseams ? Math.abs(s * 10 - Math.round(s * 10)) * Hm * 0.1 * q : 99; // the round tapes between the panels
      const hs = s > 0.05 && s < 0.95 ? clamp(1 - hsd / 0.7, 0, 1) * 0.08 : 0;
      const glowY = 0.14 + 0.86 * s ** 1.6; // the flame lights it from the mouth up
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
        const diff = Math.max(0, nx * Lx + ny * Ly + nz * Lz), amb = 0.41 + 0.16 * -ny + 0.05 * nz;
        const sh = Math.max(0, nx * Hx + ny * Hy + nz * Hz), spec = 0.16 * sh ** 28;
        const au = Math.abs(u), crease = 1 - 0.18 * au ** 10;
        const tape = tapes ? clamp(1.1 - ((1 - au) * (Math.PI / N) * rr * cphi * q) / tw, 0, 1) * clamp(cphi * 3, 0, 1) * 0.3 : 0;
        const dk = crease * (1 - tape) * (1 - hs);
        const o = (py * cw + px) * 4;
        D[o] = cr * (amb * 0.93 + diff * 0.86) * dk + spec * 255;
        D[o + 1] = cg * (amb * 0.97 + diff * 0.8) * dk + spec * 250;
        D[o + 2] = cb * (amb * 1.06 + diff * 0.7) * dk + spec * 238;
        D[o + 3] = 255;
        // lit from inside: the fabric's own colour, warmer, the tapes dark against it
        const I = glowY * (0.5 + 0.5 * cphi) * Math.max(0, 1 - tape * 2.4) * (1 - hs * 3);
        E[o] = (cr * 1.2 + 40) * I; E[o + 1] = (cg * 0.82 + 12) * I; E[o + 2] = cb * 0.42 * I; E[o + 3] = 255;
      }
      if ((py & 15) === 15) yield;
    }
    tx.putImageData(im, 0, y0); gx.putImageData(gm, 0, y0);
    const sil = new Path2D(), M = 80; // its outline, smooth-edged
    sil.moveTo(cx, yT);
    for (let i = 1; i <= M; i++) { const s = (i / M) ** 1.3; sil.lineTo(cx + prof(s), yT + s * Hm); }
    for (let i = M; i >= 1; i--) { const s = (i / M) ** 1.3; sil.lineTo(cx - prof(s), yT + s * Hm); }
    sil.closePath();
    for (const x of [tx, gx]) { x.setTransform(q, 0, 0, q, 0, 0); x.globalCompositeOperation = 'destination-in'; x.fill(sil); }
    const sx = SL.x, lw = Math.max(0.45, Hm * 0.0045);
    sx.drawImage(tc, 0, 0, W, H);
    G.x.drawImage(gc, 0, 0, W, H);

    // the load lines behind the basket, from the back of the hem
    const line = (x0, y0_, x1, y1_) => { sx.moveTo(x0, y0_); sx.lineTo(x1, y1_); };
    sx.strokeStyle = 'rgba(46,38,36,0.8)'; sx.lineWidth = lw; sx.lineCap = 'round';
    sx.beginPath(); line(cx - rs * 0.76, yR + ry * 0.66, cx - bw * 0.36, yB + bh * 0.1); line(cx + rs * 0.76, yR + ry * 0.66, cx + bw * 0.36, yB + bh * 0.1); sx.stroke();
    // the skirt: a fabric scoop below the mouth, lit from the left; inside it the envelope, lit through its fabric
    const sk = hex(des.sk), skp = new Path2D();
    skp.moveTo(cx - rt, yM - 0.6); skp.lineTo(cx + rt, yM - 0.6); skp.lineTo(cx + rs, yR); skp.ellipse(cx, yR, rs, ry, 0, 0, Math.PI); skp.closePath();
    const sg = sx.createLinearGradient(cx - rs, 0, cx + rs, 0);
    sg.addColorStop(0, rgba(scale(sk, 1.45), 1)); sg.addColorStop(0.45, rgba(sk, 1)); sg.addColorStop(1, rgba(scale(sk, 0.6), 1));
    sx.fillStyle = sg; sx.fill(skp);
    let av = [0, 0, 0];
    for (const c of col) av = [av[0] + c[0] / n, av[1] + c[1] / n, av[2] + c[2] / n];
    const ig = sx.createRadialGradient(cx, yR + ry * 0.2, 0, cx, yR, rs);
    ig.addColorStop(0, rgba(scale(av, 0.62), 1)); ig.addColorStop(1, rgba(scale(av, 0.3), 1));
    sx.fillStyle = ig; sx.beginPath(); sx.ellipse(cx, yR, rs * 0.92, ry * 0.86, 0, 0, TAU); sx.fill();
    sx.strokeStyle = rgba(scale(sk, 0.5), 0.9); sx.lineWidth = lw * 1.2; sx.beginPath(); sx.ellipse(cx, yR, rs * 0.96, ry * 0.92, 0, Math.PI, TAU); sx.stroke(); // the front of the hem
    const gg = G.x.createRadialGradient(cx, yR + ry * 0.2, 0, cx, yR, rs);
    gg.addColorStop(0, 'rgba(255,240,180,1)'); gg.addColorStop(0.55, 'rgba(255,190,90,1)'); gg.addColorStop(1, 'rgba(240,130,40,0.85)');
    G.x.fillStyle = 'rgba(255,140,50,0.4)'; G.x.fill(skp); // the skirt, lit through from inside
    G.x.fillStyle = gg; G.x.beginPath(); G.x.ellipse(cx, yR, rs * 0.92, ry * 0.86, 0, 0, TAU); G.x.fill();

    // the people standing in the basket
    if (bw * q >= 9) {
      const np = 2 + (r() < 0.5 ? 1 : 0), hr = Math.max(0.8, bh * 0.2);
      for (let i = 0; i < np; i++) {
        const x = cx + bw * ((i + 0.5) / np - 0.5) * 0.78 + (r() - 0.5) * bw * 0.06, hy = yB - hr * (1.5 + r() * 0.3);
        sx.fillStyle = pick(JACKET); sx.beginPath(); sx.ellipse(x, yB - hr * 0.1, hr * 1.25, hr * 0.95, 0, Math.PI, TAU); sx.fill();
        sx.fillStyle = pick(SKIN); sx.beginPath(); sx.arc(x, hy, hr, 0, TAU); sx.fill();
        sx.fillStyle = pick(HAIR); sx.beginPath(); sx.arc(x, hy - hr * 0.12, hr * 1.04, Math.PI * 1.02, Math.PI * 1.98); sx.fill();
      }
    }
    // the burner on its frame, on padded poles from the basket's corners
    const fy = yF + Hm * 0.03, fw = bw * 0.62;
    sx.strokeStyle = '#4b3526'; sx.lineWidth = Math.max(0.5, Hm * 0.007);
    sx.beginPath(); line(cx - bw * 0.46, yB, cx - fw / 2, fy); line(cx + bw * 0.46, yB, cx + fw / 2, fy); sx.stroke();
    sx.strokeStyle = '#3a3c40'; sx.lineWidth = Math.max(0.5, Hm * 0.006); sx.beginPath(); line(cx - fw / 2, fy, cx + fw / 2, fy); sx.stroke();
    const bgr = sx.createLinearGradient(cx - bw * 0.16, 0, cx + bw * 0.16, 0);
    bgr.addColorStop(0, '#e4e7ea'); bgr.addColorStop(0.5, '#a9afb6'); bgr.addColorStop(1, '#6e747c');
    sx.fillStyle = bgr; sx.fillRect(cx - bw * 0.16, yF, bw * 0.32, fy - yF);
    // the basket: wicker, lit from the left, a leather rim
    const bp = new Path2D(), rc = bh * 0.18;
    bp.moveTo(cx - bw / 2, yB); bp.lineTo(cx + bw / 2, yB); bp.lineTo(cx + bw * 0.45, bb - rc); bp.quadraticCurveTo(cx + bw * 0.445, bb, cx + bw * 0.45 - rc, bb);
    bp.lineTo(cx - bw * 0.45 + rc, bb); bp.quadraticCurveTo(cx - bw * 0.445, bb, cx - bw * 0.45, bb - rc); bp.closePath();
    const wg = sx.createLinearGradient(cx - bw / 2, 0, cx + bw / 2, 0);
    wg.addColorStop(0, '#d2a466'); wg.addColorStop(0.5, '#b0824a'); wg.addColorStop(1, '#7c5530');
    sx.fillStyle = wg; sx.fill(bp);
    if (bw * q >= 6) {
      sx.save(); sx.clip(bp);
      sx.lineWidth = Math.max(0.35, bh * 0.045);
      sx.strokeStyle = 'rgba(92,60,30,0.4)'; sx.beginPath();
      for (let j = 1; j < 6; j++) line(cx - bw, yB + (bh * j) / 6, cx + bw, yB + (bh * j) / 6);
      sx.stroke();
      sx.strokeStyle = 'rgba(255,226,170,0.22)'; sx.beginPath();
      for (let j = 0; j < 6; j++) line(cx - bw, yB + (bh * (j + 0.4)) / 6, cx + bw, yB + (bh * (j + 0.4)) / 6);
      sx.stroke();
      sx.strokeStyle = 'rgba(92,60,30,0.28)'; sx.beginPath();
      for (let j = 1; j < 7; j++) { const x = cx - bw / 2 + (bw * j) / 7; line(x, yB, x - (x - cx) * 0.1, bb); }
      sx.stroke();
      sx.fillStyle = 'rgba(60,36,18,0.35)'; sx.fillRect(cx - bw, bb - bh * 0.16, bw * 2, bh * 0.16);
      sx.restore();
    }
    sx.fillStyle = '#5b3b25'; sx.fillRect(cx - bw * 0.52, yB - bh * 0.09, bw * 1.04, bh * 0.2);
    sx.fillStyle = 'rgba(255,214,170,0.35)'; sx.fillRect(cx - bw * 0.52, yB - bh * 0.09, bw * 0.6, Math.max(0.4, bh * 0.05));
    // the load lines in front, from the front of the hem to the basket's corners
    sx.strokeStyle = 'rgba(46,38,36,0.85)'; sx.lineWidth = lw;
    sx.beginPath(); line(cx - rs * 0.64, yR - ry * 0.74, cx - bw * 0.5, yB); line(cx + rs * 0.64, yR - ry * 0.74, cx + bw * 0.5, yB);
    line(cx - rs * 0.2, yR - ry * 0.95, cx - fw * 0.3, fy); line(cx + rs * 0.2, yR - ry * 0.95, cx + fw * 0.3, fy); sx.stroke();
    // the distance's haze over all of it
    if (haze > 0) { sx.globalCompositeOperation = 'source-atop'; sx.fillStyle = rgba(HAZE, haze.toFixed(3)); sx.fillRect(0, 0, W, H); sx.globalCompositeOperation = 'source-over'; }
    S.job = null;
  }

  /** A balloon's sprite: its sizes now, its painting to come (S.job, stepped until it is null). */
  function balloonSprite(Hm, des, haze, seed) {
    const S = {};
    S.job = balloonJob(Hm, des, haze, seed, S);
    S.job.next();
    return S;
  }

  /** The burner's flame, up into the mouth: seen below the skirt and through its opening (f: its length now, a: how strong). */
  function flame(ctx, S, f, lean, a) {
    const Hm = S.Hm, y = S.fire, L = Hm * 0.19 * f, W = Math.max(1, Hm * 0.05);
    ctx.save();
    ctx.beginPath(); ctx.ellipse(0, S.mouth, S.rs * 0.92, S.ry * 0.86, 0, 0, TAU); ctx.rect(-S.R, S.mouth, S.R * 2, S.h); ctx.clip();
    ctx.globalAlpha = a;
    if (Hm < 30) {
      ctx.fillStyle = '#ffb02e'; ctx.beginPath(); ctx.ellipse(lean * 0.5, y - L * 0.45, W * 0.8, L * 0.55, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#fff4c8'; ctx.beginPath(); ctx.ellipse(lean * 0.3, y - L * 0.3, W * 0.4, L * 0.3, 0, 0, TAU); ctx.fill();
    } else {
      const tongue = (w, l) => {
        ctx.beginPath(); ctx.moveTo(-w / 2, y);
        ctx.bezierCurveTo(-w * 0.78, y - l * 0.3, -w * 0.3 + lean * 0.5, y - l * 0.7, lean, y - l);
        ctx.bezierCurveTo(w * 0.3 + lean * 0.5, y - l * 0.7, w * 0.78, y - l * 0.3, w / 2, y);
        ctx.closePath();
      };
      const g = ctx.createLinearGradient(0, y, 0, y - L);
      g.addColorStop(0, 'rgba(255,232,160,1)'); g.addColorStop(0.35, 'rgba(255,170,46,0.95)'); g.addColorStop(0.75, 'rgba(246,112,22,0.6)'); g.addColorStop(1, 'rgba(236,90,20,0)');
      ctx.fillStyle = g; tongue(W, L); ctx.fill();
      const c = ctx.createLinearGradient(0, y, 0, y - L * 0.6);
      c.addColorStop(0, 'rgba(255,255,244,1)'); c.addColorStop(0.6, 'rgba(255,236,170,0.8)'); c.addColorStop(1, 'rgba(255,214,120,0)');
      ctx.fillStyle = c; tongue(W * 0.5, L * 0.6); ctx.fill();
      ctx.fillStyle = 'rgba(150,190,255,0.85)'; ctx.beginPath(); ctx.ellipse(0, y - W * 0.08, W * 0.4, W * 0.2, 0, 0, TAU); ctx.fill(); // blue at the coils
    }
    ctx.restore();
  }

  /* ---------- the scenery, drawn once ---------- */

  /** The sky: blue overhead, warm and pale low down, the sun just up over the far range (its lower edge behind it). */
  function buildSky(w, h, hz, sx, sy, sr) {
    const L = DAY.layer(w, hz + 2), x = L.x;
    const g = x.createLinearGradient(0, 0, 0, hz + 2);
    for (const [o, c] of SKY) g.addColorStop(o, c);
    x.fillStyle = g; x.fillRect(0, 0, w, hz + 2);
    const R = Math.max(w, h) * 0.9, sg = x.createRadialGradient(sx, sy, 0, sx, sy, R);
    sg.addColorStop(0, 'rgba(255,222,160,0.95)'); sg.addColorStop(0.12, 'rgba(255,212,158,0.62)'); sg.addColorStop(0.4, 'rgba(250,204,176,0.2)'); sg.addColorStop(1, 'rgba(250,204,176,0)');
    x.fillStyle = sg; x.fillRect(0, 0, w, hz + 2);
    const gl = x.createRadialGradient(sx, sy, sr * 0.6, sx, sy, sr * 8);
    gl.addColorStop(0, 'rgba(255,228,166,0.9)'); gl.addColorStop(0.2, 'rgba(255,216,152,0.4)'); gl.addColorStop(1, 'rgba(255,216,152,0)');
    x.fillStyle = gl; x.beginPath(); x.arc(sx, sy, sr * 8, 0, TAU); x.fill();
    const dg = x.createRadialGradient(sx, sy, 0, sx, sy, sr);
    dg.addColorStop(0, '#fffdf2'); dg.addColorStop(0.7, '#fff4d2'); dg.addColorStop(1, '#ffe0a0');
    x.fillStyle = dg; x.beginPath(); x.arc(sx, sy, sr, 0, TAU); x.fill();
    return L;
  }

  /** A thin cloud, a long streak, its underside lit warm by the low sun. */
  function streak(seed, W, T, warm) {
    const r = DAY.rng(seed), H = Math.ceil(T * 3.4), L = DAY.layer(W, H), x = L.x, cy = H * 0.5, pts = [];
    for (let i = 0; i < 26; i++) {
      const f = 0.06 + 0.88 * r(), env = Math.sin(Math.PI * f) ** 0.7;
      pts.push([W * f, cy + (r() - 0.5) * T * 0.4 + Math.sin(f * 5 + seed) * T * 0.25, W * (0.05 + 0.09 * r()) * (0.6 + 0.4 * env), T * (0.22 + 0.3 * r()) * env]);
    }
    x.filter = `blur(${Math.max(0.8, T * 0.22).toFixed(2)}px)`;
    const pass = (fill, dy, kx, ky) => { x.fillStyle = fill; for (const [px, py, rx, ry] of pts) { x.beginPath(); x.ellipse(px, py + ry * dy, rx * kx, Math.max(0.3, ry * ky), 0, 0, TAU); x.fill(); } };
    pass('rgba(168,166,206,0.3)', -0.35, 1, 1);
    pass('rgba(255,253,250,0.6)', 0, 0.95, 0.85);
    pass(`rgba(255,194,152,${(0.5 * warm).toFixed(3)})`, 0.4, 0.85, 0.5);
    x.filter = 'none';
    return { c: L.c, w: W, h: H };
  }

  /** The far range's outline (where the far balloons rise from behind it). */
  function ridgeLine(w, h, hz, pv) {
    const r = DAY.rng(9031), f = pv ? 5 : 1, step = 4, n = Math.ceil(w / step) + 2, ridge = new Float32Array(n), p = [r() * 9, r() * 9, r() * 9];
    for (let i = 0; i < n; i++) {
      const X = i * step * f;
      ridge[i] = hz - h * (0.05 + 0.024 * Math.sin(X * 0.0034 + p[0]) + 0.012 * Math.sin(X * 0.0087 + p[1]) + 0.004 * Math.sin(X * 0.029 + p[2]));
    }
    return { ridge, step, n };
  }

  /** The far range, lavender with distance and warm toward the sun, mist along its foot; hazy wooded hills before it. */
  function buildFar(w, h, hz, pv, R, sx, sy) {
    const r = DAY.rng(9047), f = pv ? 5 : 1, { ridge, step, n } = R, hill = new Float32Array(n), p = [r() * 9, r() * 9];
    let mn = 1e9;
    for (let i = 0; i < n; i++) {
      const X = i * step * f;
      hill[i] = hz - h * (0.012 + 0.008 * Math.sin(X * 0.0061 + p[0]) + 0.004 * Math.sin(X * 0.019 + p[1]));
      mn = Math.min(mn, ridge[i]);
    }
    const top = Math.floor(mn - 2), bot = Math.ceil(hz + h * 0.06), L = DAY.layer(w, bot - top), x = L.x;
    x.translate(0, -top);
    const path = (a) => { const P = new Path2D(); P.moveTo(-2, bot + 1); for (let i = 0; i < n; i++) P.lineTo(i * step, a[i]); P.lineTo(w + 4, bot + 1); P.closePath(); return P; };
    const mist = (ya, yb, a) => { const g = x.createLinearGradient(0, ya, 0, yb); g.addColorStop(0, 'rgba(250,240,234,0)'); g.addColorStop(1, `rgba(250,240,234,${a})`); x.fillStyle = g; x.fillRect(0, ya, w, yb - ya); x.fillStyle = `rgba(250,240,234,${a})`; x.fillRect(0, yb, w, bot - yb); };
    const rp = path(ridge), g = x.createLinearGradient(0, top, 0, hz);
    g.addColorStop(0, '#8790c2'); g.addColorStop(1, '#aeadd0');
    x.fillStyle = g; x.fill(rp);
    x.save(); x.clip(rp);
    const sg = x.createRadialGradient(sx, sy, 0, sx, sy, w * 0.45);
    sg.addColorStop(0, 'rgba(255,214,170,0.75)'); sg.addColorStop(0.3, 'rgba(255,206,176,0.3)'); sg.addColorStop(1, 'rgba(255,206,176,0)');
    x.fillStyle = sg; x.fillRect(0, top, w, bot - top);
    // its crest a little lit
    x.strokeStyle = 'rgba(214,206,232,0.7)'; x.lineWidth = 1; x.beginPath(); for (let i = 0; i < n; i++) (i ? x.lineTo(i * step, ridge[i] + 0.6) : x.moveTo(0, ridge[i] + 0.6)); x.stroke();
    x.restore();
    mist(hz - h * 0.026, hz + h * 0.002, 0.7);
    const hp = path(hill), g2 = x.createLinearGradient(0, hz - h * 0.025, 0, bot);
    g2.addColorStop(0, '#84a497'); g2.addColorStop(1, '#73957e');
    x.fillStyle = g2; x.fill(hp);
    if (!pv) {
      for (let X = 0; X < w; X += 2 + r() * 4) {
        const i = Math.round(X / step), rr = 1.2 + r() * 2.2;
        x.fillStyle = r() < 0.5 ? '#6a8c78' : '#789a85';
        x.beginPath(); x.ellipse(X, hill[i] + rr * 0.4, rr, rr * 1.2, 0, 0, TAU); x.fill();
      }
    }
    mist(hz - h * 0.004, hz + h * 0.03, 0.55);
    return { L, top, ridge, step };
  }

  /**
   * The country below: rolling hills of fields one behind another, mist lying in the valleys between them, strips of
   * fields following each hill round, hedgerows and trees along their edges, a farm; long morning shadows to the right.
   */
  function buildNear(w, h, hz, pv) {
    const r = DAY.rng(7123), step = 4, n = Math.ceil(w / step) + 2, f = pv ? 5 : 1, k = clamp(h / 800, 0.3, 1.4);
    const HILLS = pv ? [[0.03, 0.005, 0], [0.12, 0.01, 1]] : [[0.032, 0.008, 0], [0.074, 0.013, 0.5], [0.135, 0.018, 1]];
    const crests = HILLS.map(([b, a], i) => {
      const c = new Float32Array(n), p1 = r() * 9, p2 = r() * 9, fr = 0.0032 + i * 0.0011;
      for (let j = 0; j < n; j++) { const X = j * step * f; c[j] = hz + h * (b + a * Math.sin(X * fr + p1) + a * 0.45 * Math.sin(X * fr * 2.9 + p2)); }
      return c;
    });
    let mn = 1e9;
    for (const v of crests[0]) mn = Math.min(mn, v);
    const top = Math.floor(mn - h * 0.03), L = DAY.layer(w, h - top), x = L.x;
    x.translate(0, -top);
    const FIELDS = ['#9cc356', '#7fb446', '#cbb554', '#bb9d5e', '#6ca63e', '#a9cb72', '#c4946a', '#8dbb50', '#78a842', '#d0bb68'].map(hex);
    const HZ = hex('#dfe3ea');
    const mixh = (c, a) => [c[0] + (HZ[0] - c[0]) * a, c[1] + (HZ[1] - c[1]) * a, c[2] + (HZ[2] - c[2]) * a];
    const yAt = (c, X) => c[clamp(Math.round(X / step), 0, n - 1)];
    const trace = (P, c, o, xa, xb) => { // along a hill at o below its crest, from xa to xb (either way)
      const d = xb > xa ? step : -step;
      for (let X = xa; d > 0 ? X < xb : X > xb; X += d) P.lineTo(X, yAt(c, X) + o(X));
      P.lineTo(xb, yAt(c, xb) + o(xb));
    };
    HILLS.forEach(([, , dep], i) => {
      const c = crests[i], hz2 = (1 - dep) * (pv ? 0.15 : 0.32);
      let cmin = 1e9;
      for (const v of c) cmin = Math.min(cmin, v);
      if (i > 0 && !pv) { // the mist lying in the valley behind this hill
        x.filter = `blur(${(7 * k).toFixed(1)}px)`;
        x.strokeStyle = 'rgba(252,246,240,0.45)'; x.lineWidth = h * 0.024; x.beginPath();
        for (let j = 0; j < n; j++) (j ? x.lineTo(j * step, c[j] - h * 0.008) : x.moveTo(-10, c[j] - h * 0.008));
        x.stroke(); x.filter = 'none';
      }
      const hp = new Path2D();
      hp.moveTo(-2, h + 2); for (let j = 0; j < n; j++) hp.lineTo(j * step, c[j]); hp.lineTo(w + 4, h + 2); hp.closePath();
      const g = x.createLinearGradient(0, cmin, 0, h);
      g.addColorStop(0, rgba(mixh(hex('#a4c464'), hz2), 1)); g.addColorStop(0.4, rgba(mixh(hex('#7aac47'), hz2), 1)); g.addColorStop(1, rgba(mixh(hex('#4c8434'), hz2), 1));
      x.fillStyle = g; x.fill(hp);
      x.save(); x.clip(hp);
      // strips of fields following the hill round, divided by hedges running down it
      const span = (h - cmin) * (i === HILLS.length - 1 ? 1 : 0.75), m = pv ? 2 : 2 + i, hedges = [];
      const off = (j) => span * (j / m) ** 1.3;
      for (let j = 0; j < m; j++) {
        const o0 = off(j), o1 = off(j + 1), th = o1 - o0, yd = clamp((cmin + o0 - top) / (h - top), 0, 1);
        const O0 = () => o0, O1 = () => o1;
        let xa = -30 - r() * 60, sa = (r() - 0.5) * th * 1.2;
        while (xa < w + 30) {
          const fw = (pv ? 40 : 70 + 220 * yd) * (0.55 + 0.9 * r()), xb = xa + fw, sb = (r() - 0.5) * th * 1.2;
          const col = mixh(FIELDS[(r() * FIELDS.length) | 0], hz2);
          const P = new Path2D();
          P.moveTo(xa, yAt(c, xa) + o0); trace(P, c, O0, xa, xb); P.lineTo(xb + sb, yAt(c, xb + sb) + o1); trace(P, c, O1, xb + sb, xa + sa); P.closePath();
          x.fillStyle = rgba(col, (0.55 + 0.4 * r()).toFixed(3)); x.fill(P);
          if (!pv && r() < 0.5) { // rows of a crop or furrows, following the hill round
            x.save(); x.clip(P);
            x.strokeStyle = r() < 0.5 ? 'rgba(80,104,40,0.16)' : 'rgba(132,96,60,0.16)'; x.lineWidth = Math.max(0.5, 0.5 + 1.2 * yd);
            x.beginPath();
            for (let t = 0.12; t < 1; t += Math.max(0.08, 2.5 / th)) { x.moveTo(Math.min(xa, xa + sa) - 4, yAt(c, xa) + o0 + th * t); trace(x, c, () => o0 + th * t, Math.min(xa, xa + sa) - 4, Math.max(xb, xb + sb) + 4); }
            x.stroke(); x.restore();
          }
          if (r() < 0.55) hedges.push([xb, o0, xb + sb, o1, yd]);
          xa = xb; sa = sb;
        }
        if (j > 0) hedges.push([null, o0, 0, 0, yd]);
      }
      if (!pv) {
        // the hedgerows: a dark band of bushes, lit on top, a shadow on their right, away from the sun
        const lines = [], pts = [];
        for (const [xa, o0, xb, o1, yd] of hedges) {
          const rr = (0.8 + 2.2 * yd) * k;
          if (xa === null) { // along the strip, with gaps
            let on = r() < 0.6, cur = null;
            for (let bx = -6; bx < w + 6; bx += step) {
              if (r() < 0.025) on = !on;
              if (on) { if (!cur) { cur = []; lines.push([cur, rr, yd]); } cur.push(bx, yAt(c, bx) + o0); } else cur = null;
            }
          } else lines.push([[xa, yAt(c, xa) + o0, xb, yAt(c, xb) + o1], rr, yd]);
        }
        const pass = (style, wk, dx, dy) => {
          x.strokeStyle = style;
          for (const [p, rr] of lines) { x.lineWidth = rr * wk; x.beginPath(); for (let q = 0; q < p.length; q += 2) (q ? x.lineTo(p[q] + rr * dx, p[q + 1] + rr * dy) : x.moveTo(p[q] + rr * dx, p[q + 1] + rr * dy)); x.stroke(); }
        };
        x.lineCap = 'round'; x.lineJoin = 'round';
        pass('rgba(44,74,38,0.2)', 1.2, 1.5, 0.3);
        pass('#3b6833', 1.6, 0, -0.5);
        for (const [p, rr, yd] of lines) { // its bumpy top
          for (let q = 0; q + 2 < p.length; q += 2) {
            const ax = p[q], ay = p[q + 1], bx = p[q + 2], by = p[q + 3], m2 = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / (rr * 1.3)));
            for (let t = 0; t < m2; t++) {
              const f = (t + r()) / m2, X = ax + (bx - ax) * f, Y = ay + (by - ay) * f, br = rr * (0.5 + 0.45 * r());
              x.fillStyle = '#3b6833'; x.beginPath(); x.arc(X, Y - rr * 0.8, br, 0, TAU); x.fill();
              x.fillStyle = 'rgba(122,164,78,0.7)'; x.beginPath(); x.arc(X - br * 0.3, Y - rr * 0.8 - br * 0.35, br * 0.5, 0, TAU); x.fill();
              if (r() < 0.05) pts.push([X, Y, yd]);
            }
          }
        }
        // trees in the hedges, their shadows long to the right
        for (let q = 0; q < 4 + i * 4 && pts.length; q++) {
          const [tx, ty, yd] = pts[(r() * pts.length) | 0], rc = (2 + 7 * yd) * k * (0.8 + 0.4 * r()), tt = rc * 1.1;
          x.fillStyle = 'rgba(40,70,36,0.3)'; x.beginPath(); x.ellipse(tx + rc * 2.8, ty + rc * 0.1, rc * 3, rc * 0.4, 0, 0, TAU); x.fill();
          x.strokeStyle = '#4f3b2a'; x.lineWidth = Math.max(0.6, rc * 0.22); x.beginPath(); x.moveTo(tx, ty); x.lineTo(tx, ty - tt); x.stroke();
          x.fillStyle = '#3c6a33'; x.beginPath(); x.ellipse(tx, ty - tt - rc * 0.7, rc, rc * 1.05, 0, 0, TAU); x.fill();
          x.fillStyle = '#5f8f42'; x.beginPath(); x.ellipse(tx - rc * 0.3, ty - tt - rc * 0.95, rc * 0.62, rc * 0.62, 0, 0, TAU); x.fill();
          x.fillStyle = 'rgba(170,206,116,0.6)'; x.beginPath(); x.ellipse(tx - rc * 0.5, ty - tt - rc * 1.1, rc * 0.28, rc * 0.25, 0, 0, TAU); x.fill();
        }
        if (i === 1) { // a farm on the middle hill: a white house with a red roof, a barn beside it
          const fx = w * 0.27, fy = yAt(c, fx) + span * 0.18, s = 5.5 * k;
          x.fillStyle = 'rgba(40,70,36,0.28)'; x.fillRect(fx + s * 1.2, fy - s * 0.1, s * 5, s * 0.5);
          x.fillStyle = '#f2ebde'; x.fillRect(fx - s, fy - s * 1.2, s * 2, s * 1.2);
          x.fillStyle = '#c9bfb0'; x.fillRect(fx + s * 0.4, fy - s * 1.2, s * 0.6, s * 1.2);
          x.fillStyle = '#b4432c'; x.beginPath(); x.moveTo(fx - s * 1.2, fy - s * 1.15); x.lineTo(fx, fy - s * 2); x.lineTo(fx + s * 1.2, fy - s * 1.15); x.closePath(); x.fill();
          x.fillStyle = '#8f3a2a'; x.fillRect(fx + s * 1.4, fy - s * 1.5, s * 2.2, s * 1.5);
          x.fillStyle = '#6e2c20'; x.fillRect(fx + s * 2.9, fy - s * 1.5, s * 0.7, s * 1.5);
          x.fillStyle = '#5a5f66'; x.beginPath(); x.moveTo(fx + s * 1.3, fy - s * 1.45); x.lineTo(fx + s * 2.5, fy - s * 2.1); x.lineTo(fx + s * 3.7, fy - s * 1.45); x.closePath(); x.fill();
        }
      }
      x.restore();
      // its crest catches the sun
      x.strokeStyle = rgba(mixh([236, 238, 172], hz2 * 0.5), 0.6); x.lineWidth = Math.max(0.6, k); x.beginPath();
      for (let j = 0; j < n; j++) (j ? x.lineTo(j * step, c[j] + 0.5) : x.moveTo(0, c[j] + 0.5));
      x.stroke();
    });
    return { L, top, crest: crests[0], step };
  }

  /* ---------- the flight ---------- */

  const at = (a, step, x) => a[clamp(Math.round(x / step), 0, a.length - 1)];

  function newBalloon(d, z, di) {
    const h = d.h, Hm = d.pv ? h * (0.2 + 0.36 * z) : h * (0.025 + 0.28 * z ** 1.5);
    const haze = (1 - z) * (d.pv ? 0.3 : 0.46), r = d.r;
    d.used[di] = d.T + 1;
    const spr = balloonSprite(Hm, DESIGNS[di], haze, (r() * 1e9) | 0);
    const vs = (Hm / (h * 0.305)) ** 0.7 * d.hk;
    return { z, di, Hm, haze, spr, a: 0, x: 0, y: 0, vs, vx: VX * vs * 0.7, vy: -VY * vs * 0.6, heat: 0.4 + r() * 0.5, burn: 0, bt: 0, next: 150 + r() * 500, dbl: false, glow: 0, ph: r() * TAU, ph2: r() * TAU, band: 0 };
  }

  /** The next envelope: one not in the sky now, the one seen longest ago. */
  function nextDesign(d) {
    let best = -1, bv = Infinity;
    for (let i = 0; i < DESIGNS.length; i++) {
      if (d.balloons.some((b) => b.di === i)) continue;
      const v = d.used[i] + d.r() * 30;
      if (v < bv) { bv = v; best = i; }
    }
    return best < 0 ? (d.r() * DESIGNS.length) | 0 : best;
  }

  /** A new balloon in a band of distance: rising from behind the far hills or the fields, from below, or drifting in upwind. */
  function spawn(d, band) {
    const B = d.bands[band], r = d.r, w = d.w, h = d.h;
    const b = newBalloon(d, B.z[0] + (B.z[1] - B.z[0]) * r(), nextDesign(d)), S = b.spr;
    b.band = band;
    const side = band > 0 && r() < 0.4;
    let bx = 0, best = -1;
    for (let i = 0; i < 6; i++) { // away from the others
      const x = w * (0.03 + 0.78 * r()), y = side ? h * (0.22 + 0.36 * r()) : h * 0.85;
      let m = 1e9;
      for (const o of d.balloons) m = Math.min(m, Math.hypot(o.x - (side ? -S.w : x), (o.y - y) * 0.6) / (o.spr.R + S.R));
      if (m > best) { best = m; bx = side ? y : x; }
    }
    if (side) { b.x = -S.w / 2 - 4; b.y = bx; }
    else {
      b.x = bx;
      b.y = band === 0 ? at(d.far.ridge, d.far.step, bx) + 3 - S.bottom : band === 1 ? at(d.near.crest, d.near.step, bx) + 3 - S.bottom : h + 4 - S.top;
    }
    d.balloons.push(b);
    return b;
  }

  const WAIT = [[240, 600], [200, 500], [300, 700]];

  // the first sky: [band, distance, design, x, y (of the width/height; null: just rising from behind the hills)]
  const FIRST = [[2, 0.93, 0, 0.74, 0.37], [1, 0.56, 1, 0.34, 0.5], [1, 0.46, 2, 0.55, 0.2], [0, 0.2, 3, 0.15, 0.3], [0, 0.13, 4, 0.5, null], [0, 0.15, 5, 0.9, 0.62]];
  const FIRST_PV = [[2, 0.9, 0, 0.66, 0.33], [1, 0.5, 3, 0.27, 0.44], [0, 0.22, 7, 0.9, 0.3]];

  function make(w, h) {
    const pv = h < 90, hz = Math.round(h * 0.8), r = DAY.rng(20261130);
    const d = { w, h, pv, hz, r, T: 0, hk: Math.max(h / 800, pv ? 0.25 : 0), balloons: [], used: DESIGNS.map(() => -1) }; // (hk: speeds by the view's height)
    const RL = ridgeLine(w, h, hz, pv), sx = w * SUN[0], sr = Math.max(pv ? 1.6 : 3, h * 0.024), sy = at(RL.ridge, RL.step, sx) - sr * 0.35;
    d.sky = buildSky(w, h, hz, sx, sy, sr);
    d.far = buildFar(w, h, hz, pv, RL, sx, sy);
    d.near = buildNear(w, h, hz, pv);
    const k = Math.max(0.3, Math.min(1.2, h / 800));
    d.clouds = (pv ? [[0.3, 0.12, 0.5, 4]] : [[0.12, 0.13, 0.38, 13], [0.62, 0.24, 0.3, 9], [0.3, 0.42, 0.46, 16], [0.8, 0.55, 0.24, 8]]).map(([fx, fy, fw, th], i) => {
      const spr = streak(41 + i * 17, Math.round(w * fw), th * (pv ? 1 : k), 0.5 + fy);
      return { spr, x: w * fx - spr.w / 2, y: h * fy - spr.h / 2, v: (0.03 + 0.02 * i) * d.hk * (pv ? 0.5 : 1), a: 0.9 };
    });
    d.bands = pv ? [{ z: [0.16, 0.26], n: w > 100 ? 1 : 0 }, { z: [0.45, 0.55], n: 1 }, { z: [0.85, 0.95], n: 1 }]
      : [{ z: [0.1, 0.24], n: w > h * 1.7 ? 3 : w < h * 1.15 ? 1 : 2 }, { z: [0.4, 0.62], n: w < h * 1.15 ? 1 : 2 }, { z: [0.84, 1], n: 1 }]; // (fewer in a narrow view)
    for (const B of d.bands) B.wait = 0;
    const count = [0, 0, 0];
    for (const [band, z, di, fx, fy] of pv ? FIRST_PV : FIRST) {
      if (count[band] >= d.bands[band].n) continue;
      count[band]++;
      const b = newBalloon(d, z, di);
      b.band = band; b.x = w * fx;
      b.y = fy == null ? at(d.far.ridge, d.far.step, b.x) - b.Hm * 0.1 : h * fy;
      d.balloons.push(b);
    }
    const near = d.balloons.find((b) => b.band === 2);
    if (near) near.next = 60; // the first burn comes soon
    return d;
  }

  function update(d, T) {
    const { w, r } = d, t0 = performance.now();
    for (let i = d.balloons.length - 1; i >= 0; i--) { // new balloons are painted a little each frame, the nearest first
      const S = d.balloons[i].spr;
      while (S.job && performance.now() - t0 < 3) S.job.next();
    }
    for (let i = d.balloons.length - 1; i >= 0; i--) {
      const b = d.balloons[i], S = b.spr;
      if (S.job) continue; // (not painted yet: it waits where it is, out of sight)
      if (b.a < 1) b.a = Math.min(1, b.a + 0.05);
      // the wind: stronger higher up, in slow swells
      const alt = clamp(1 - b.y / d.hz, 0, 1);
      b.vx += (VX * b.vs * (0.5 + 0.75 * alt) * (1 + 0.22 * Math.sin(T * 0.0023 + b.ph)) - b.vx) * 0.01;
      // the burner: a blast now and then (sometimes two short ones); the air inside heats, then slowly cools
      if (b.burn > 0) {
        b.burn--; b.bt++; b.heat = Math.min(1.7, b.heat + 0.02);
        if (!b.burn) b.next = b.dbl ? 14 + r() * 10 : 360 + r() * 440;
      } else if (--b.next <= 0) {
        b.dbl = !b.dbl && r() < 0.3;
        b.burn = Math.round(b.dbl ? 22 + r() * 14 : 36 + r() * 54); b.bt = 0;
      }
      b.heat *= 0.9966;
      b.vy += (-VY * b.vs * (0.3 + 0.8 * b.heat) - b.vy) * 0.012; // hotter, it climbs faster (a little behind the burner)
      b.x += b.vx; b.y += b.vy;
      b.glow = b.burn > 0 ? Math.min(1, b.glow + 0.16) : b.glow * 0.93;
      if (b.y + S.bottom < -4 || b.x - S.w / 2 > w + 4) {
        d.balloons.splice(i, 1);
        const wt = WAIT[b.band];
        d.bands[b.band].wait = wt[0] + r() * (wt[1] - wt[0]);
      }
    }
    for (let k = 0; k < d.bands.length; k++) {
      const B = d.bands[k];
      let n = 0;
      for (const b of d.balloons) if (b.band === k) n++;
      if (n < B.n && --B.wait <= 0) { spawn(d, k); const wt = WAIT[k]; B.wait = wt[0] + r() * (wt[1] - wt[0]); }
    }
  }

  function drawBalloon(ctx, b, T) {
    const S = b.spr;
    if (S.job) return;
    const x = b.x + Math.sin(T * 0.026 + b.ph) * b.Hm * 0.012, tilt = Math.sin(T * 0.033 + b.ph2) * 0.016;
    ctx.save(); ctx.translate(x, b.y); ctx.rotate(tilt);
    ctx.globalAlpha = b.a;
    ctx.drawImage(S.c, -S.px, -S.py, S.w, S.h);
    if (b.glow > 0.01) { // lit from inside
      const fl = 0.88 + 0.12 * Math.sin(T * 1.9 + b.ph) * Math.sin(T * 0.7);
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(1, b.glow * fl * (1 - b.haze * 0.8)) * b.a;
      ctx.drawImage(S.g, -S.px, -S.py, S.w, S.h);
      ctx.globalCompositeOperation = 'source-over';
    }
    if (b.burn > 0) {
      const f = Math.min(1, (b.bt + 1) / 3) * Math.min(1, b.burn / 3) * (0.84 + 0.1 * Math.sin(T * 2.3 + b.ph) + 0.08 * Math.sin(T * 3.7));
      flame(ctx, S, f, Math.sin(T * 0.9 + b.ph) * S.Hm * 0.008, (1 - b.haze * 0.6) * b.a);
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  // the picker's still: the near balloon's burner firing
  window.BG_DAY_STILL.lanterns = (bg) => {
    const d = bg.day;
    if (d) for (const b of d.balloons) if (b.band === 2) { b.burn = 30; b.bt = 6; b.glow = 1; }
    return 2;
  };

  window.BG_DAY.lanterns = (bg, ctx, w, h) => {
    const d = DAY.state(bg, make), T = ++d.T;
    ctx.drawImage(d.sky.c, 0, 0, w, d.hz + 2);
    for (const c of d.clouds) {
      c.x += c.v;
      if (c.x > w + 10) c.x = -c.spr.w - d.r() * w * 0.3;
      ctx.globalAlpha = c.a; ctx.drawImage(c.spr.c, c.x, c.y, c.spr.w, c.spr.h);
    }
    ctx.globalAlpha = 1;
    update(d, T);
    const bs = d.balloons.sort((a, b) => a.z - b.z);
    for (const b of bs) if (b.band === 0) drawBalloon(ctx, b, T);
    ctx.drawImage(d.far.L.c, 0, d.far.top, w, d.far.L.h);
    for (const b of bs) if (b.band === 1) drawBalloon(ctx, b, T);
    ctx.drawImage(d.near.L.c, 0, d.near.top, w, h - d.near.top);
    for (const b of bs) if (b.band === 2) drawBalloon(ctx, b, T);
  };
})();
