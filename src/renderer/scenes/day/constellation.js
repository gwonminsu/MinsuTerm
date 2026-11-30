'use strict';
/* global DAY, tr */
/*
 * 구름 모양 (별자리 by day): a clear sky with a few small clouds far off near the horizon. Now and then loose puffs of
 * cloud drift together on the wind and settle into the shape of an animal (a whale blowing, a sitting rabbit, a
 * puppy with its tail up, a fish, a dove, a turtle, an elephant); its name appears softly beside it. The shape holds
 * a while, breathing a little as it drifts, then loosens: the puffs spread apart, swell and thin out, and the next
 * one gathers somewhere else.
 * Each animal is a few primitives (ellipses, tapering limbs, single puffs) turned into overlapping round puffs; they
 * are drawn as a cloud is lit: every puff's shaded underside first, then its sunlit body over all of them.
 */
(() => {
  const TAU = Math.PI * 2, RND = Math.random;
  const sm = (e0, e1, x) => { let k = (x - e0) / (e1 - e0); k = k < 0 ? 0 : k > 1 ? 1 : k; return k * k * (3 - 2 * k); };
  const rr = (a, b) => a + (b - a) * RND();

  /*
   * The animals, facing right, in units (x to the right, y down; about two units wide):
   * ['e', cx, cy, rx, ry] an ellipse, ['c', x1, y1, x2, y2, r1, r2] a limb tapering from r1 to r2, ['p', x, y, r] a puff.
   */
  const SHAPES = [
    { ko: '고래', p: [ // a whale blowing: round head, the body tapering to the tail, flukes raised, a spout
      ['e', 0.02, 0.06, 0.74, 0.36], ['e', 0.42, -0.02, 0.38, 0.34],
      ['c', -0.6, 0.06, -0.98, -0.14, 0.2, 0.09], ['c', -0.98, -0.15, -1.2, -0.44, 0.09, 0.055], ['c', -0.98, -0.13, -1.28, -0.06, 0.09, 0.055],
      ['c', 0.12, 0.36, -0.08, 0.54, 0.1, 0.05],
      ['c', 0.42, -0.36, 0.44, -0.62, 0.05, 0.055], ['p', 0.3, -0.72, 0.085], ['p', 0.58, -0.72, 0.085], ['p', 0.44, -0.77, 0.075], ['p', 0.2, -0.64, 0.06], ['p', 0.68, -0.64, 0.06]] },
    { ko: '토끼', p: [ // a rabbit sitting up: round haunch, head, two long ears, a tuft of tail
      ['e', -0.2, 0.22, 0.48, 0.4], ['e', -0.36, 0.36, 0.36, 0.3], ['e', 0.16, 0.04, 0.24, 0.3], ['e', 0.34, -0.24, 0.27, 0.24],
      ['c', 0.22, -0.42, 0.04, -1.04, 0.1, 0.075], ['c', 0.38, -0.44, 0.42, -1.06, 0.1, 0.075],
      ['p', -0.74, 0.2, 0.14], ['p', 0.6, -0.18, 0.075], ['c', 0.2, 0.55, 0.42, 0.56, 0.085, 0.075], ['c', -0.44, 0.6, 0.1, 0.63, 0.1, 0.085]] },
    { ko: '강아지', p: [ // a puppy standing: floppy ear, snout, four legs, the tail up
      ['e', -0.08, 0, 0.52, 0.24], ['e', 0.3, -0.03, 0.22, 0.26], ['c', 0.36, -0.12, 0.54, -0.34, 0.16, 0.15],
      ['e', 0.6, -0.42, 0.22, 0.2], ['e', 0.86, -0.34, 0.14, 0.095], ['c', 0.5, -0.56, 0.4, -0.28, 0.085, 0.075],
      ['c', -0.44, 0.12, -0.47, 0.56, 0.095, 0.075], ['c', -0.25, 0.14, -0.22, 0.56, 0.095, 0.075], ['c', 0.22, 0.14, 0.2, 0.56, 0.095, 0.075], ['c', 0.4, 0.12, 0.45, 0.56, 0.095, 0.075],
      ['c', -0.56, -0.1, -0.74, -0.38, 0.075, 0.055], ['c', -0.74, -0.38, -0.68, -0.56, 0.055, 0.05]] },
    { ko: '물고기', p: [ // a fish: plump body, forked tail, fins, three bubbles
      ['e', 0.06, 0, 0.62, 0.34], ['e', 0.36, 0, 0.3, 0.3],
      ['c', -0.5, 0, -0.74, 0, 0.16, 0.1], ['c', -0.72, 0, -1.04, -0.38, 0.12, 0.085], ['c', -0.72, 0, -1.04, 0.38, 0.12, 0.085],
      ['c', -0.22, -0.3, 0.02, -0.52, 0.1, 0.065], ['c', 0.02, -0.52, 0.18, -0.3, 0.065, 0.09], ['p', -0.02, -0.36, 0.12], ['c', -0.04, 0.3, -0.22, 0.5, 0.085, 0.055],
      ['p', 0.88, -0.26, 0.05], ['p', 0.98, -0.47, 0.065], ['p', 1.04, -0.72, 0.08]] },
    { ko: '새', p: [ // a dove in flight: one wing raised, its long feathers fanned, a fanned tail, a little beak
      ['e', 0, 0.1, 0.42, 0.17], ['e', 0.46, -0.06, 0.16, 0.15], ['c', 0.6, -0.04, 0.74, -0.01, 0.045, 0.028],
      ['e', -0.1, -0.3, 0.24, 0.26], ['c', 0.1, -0.08, -0.26, -0.86, 0.16, 0.1], ['c', 0.02, -0.14, -0.37, -0.82, 0.16, 0.1], ['c', -0.06, -0.18, -0.47, -0.74, 0.15, 0.1],
      ['c', -0.14, -0.18, -0.55, -0.65, 0.14, 0.095], ['c', -0.2, -0.16, -0.62, -0.55, 0.13, 0.09],
      ['c', -0.36, 0.16, -0.8, 0.32, 0.1, 0.12], ['c', -0.38, 0.14, -0.78, 0.06, 0.08, 0.09]] },
    { ko: '거북', p: [ // a turtle walking: a domed shell on a flat rim, the head out on its neck, stubby legs
      ['e', -0.05, -0.04, 0.56, 0.36], ['c', -0.62, 0.2, 0.52, 0.2, 0.1, 0.1], ['c', 0.44, 0.12, 0.68, 0.04, 0.1, 0.1], ['e', 0.78, 0.02, 0.15, 0.12],
      ['e', -0.36, 0.38, 0.11, 0.14], ['e', 0.3, 0.38, 0.11, 0.14], ['c', -0.6, 0.22, -0.8, 0.3, 0.05, 0.03]] },
    { ko: '코끼리', p: [ // an elephant: big body, round head, the trunk hanging and curling out, pillar legs
      ['e', -0.12, 0, 0.56, 0.36], ['e', 0.48, -0.16, 0.28, 0.27],
      ['c', 0.7, -0.06, 0.82, 0.24, 0.1, 0.08], ['c', 0.82, 0.24, 0.94, 0.4, 0.08, 0.06],
      ['c', -0.48, 0.2, -0.48, 0.62, 0.12, 0.11], ['c', -0.18, 0.24, -0.18, 0.62, 0.12, 0.11], ['c', 0.16, 0.22, 0.16, 0.62, 0.12, 0.11], ['c', 0.4, 0.14, 0.4, 0.62, 0.12, 0.11],
      ['c', -0.66, -0.06, -0.78, 0.26, 0.04, 0.03]] },
  ];

  /** An animal's primitives as puffs [x, y, r] (in units), a little uneven so it reads as cloud, not as a drawing. */
  function puffs(sh, R) {
    const out = [];
    const jit = (x, y, r) => out.push([x + (R() - 0.5) * r * 0.16, y + (R() - 0.5) * r * 0.16, r * (0.88 + R() * 0.24)]);
    for (const q of sh.p) {
      if (q[0] === 'p') jit(q[1], q[2], q[3]);
      else if (q[0] === 'c') {
        const [, x1, y1, x2, y2, r1, r2] = q, len = Math.hypot(x2 - x1, y2 - y1), n = Math.max(2, Math.ceil(len / (Math.min(r1, r2) * 0.55))) + 1;
        for (let i = 0; i < n; i++) { const f = i / (n - 1); jit(x1 + (x2 - x1) * f, y1 + (y2 - y1) * f, r1 + (r2 - r1) * f); }
      } else {
        const [, cx, cy, rx, ry] = q, L = Math.max(rx, ry), S = Math.min(rx, ry), hor = rx >= ry;
        // along the long axis: puffs as thick as the ellipse is there
        const reach = Math.max(0, L - S * 0.75), n = Math.max(1, Math.ceil((2 * reach) / (S * 0.4)) + 1);
        for (let i = 0; i < n; i++) {
          const s = n === 1 ? 0 : -reach + (2 * reach * i) / (n - 1), ht = S * Math.sqrt(Math.max(0.05, 1 - (s / L) ** 2));
          jit(cx + (hor ? s : 0), cy + (hor ? 0 : s), ht * 0.92);
        }
        // round its rim: smaller puffs, heaped a little more on top (a cloud's tops billow, its base is flatter)
        const per = TAU * Math.sqrt((rx * rx + ry * ry) / 2), m = Math.max(6, Math.round(per / (S * 0.48)));
        for (let i = 0; i < m; i++) {
          const a = (i / m) * TAU + R() * 0.2, ux = Math.cos(a), uy = Math.sin(a), rb = S * (uy < -0.2 ? 0.36 : 0.32);
          if (uy > 0.45) continue; // a cloud's base is flat: no billows underneath
          const ex = rx * ux, ey = ry * uy, el = Math.hypot(ex, ey), k = Math.max(0.2, 1 - (rb * 0.72) / el);
          jit(cx + ex * k, cy + ey * k, rb);
        }
      }
    }
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const [x, y, r] of out) { x0 = Math.min(x0, x - r); x1 = Math.max(x1, x + r); y0 = Math.min(y0, y - r); y1 = Math.max(y1, y + r); }
    const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    for (const p of out) { p[0] -= mx; p[1] -= my; }
    return { pts: out, bw: x1 - x0, bh: y1 - y0 };
  }

  /* ---------- sprites, made once ---------- */

  let SPR = null;
  function sprites() {
    if (SPR) return SPR;
    const mk = (stops, ix, iy) => {
      const c = document.createElement('canvas'); c.width = c.height = 128;
      const x = c.getContext('2d'), g = x.createRadialGradient(ix, iy, 0, 64, 64, 64);
      for (const [o, col] of stops) g.addColorStop(o, col);
      x.fillStyle = g; x.fillRect(0, 0, 128, 128);
      return c;
    };
    // the sunlit body (lit from above, a touch left), and the shade under it
    const lit = mk([[0, 'rgba(255,255,255,1)'], [0.55, 'rgba(255,255,255,0.96)'], [0.8, 'rgba(255,255,255,0.5)'], [1, 'rgba(255,255,255,0)']], 54, 46);
    const shade = mk([[0, 'rgba(118,142,180,0.9)'], [0.55, 'rgba(118,142,180,0.78)'], [0.8, 'rgba(132,154,190,0.36)'], [1, 'rgba(140,162,196,0)']], 64, 64);
    SPR = { lit, shade };
    return SPR;
  }

  /** The name, letter-spaced, drawn once per figure (in the language on screen). */
  function label(text, fs) {
    const fam = (typeof getComputedStyle === 'function' && getComputedStyle(document.body).getPropertyValue('--ui-font')) || 'sans-serif';
    const q = Math.min(2, window.devicePixelRatio || 1), c = document.createElement('canvas'), x = c.getContext('2d');
    const font = `600 ${fs}px ${fam}`, sp = fs * 0.14;
    x.font = font;
    const w = Math.ceil(x.measureText(text).width + sp * text.length + fs * 1.2), h = Math.ceil(fs * 1.9);
    c.width = w * q; c.height = h * q;
    x.scale(q, q); x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle';
    if ('letterSpacing' in x) x.letterSpacing = `${sp.toFixed(1)}px`;
    x.fillStyle = 'rgba(255,255,255,0.6)'; // a soft light edge so it reads on the blue and over a cloud alike
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) x.fillText(text, w / 2 + dx, h / 2 + dy);
    x.fillStyle = 'rgb(18,42,90)';
    x.fillText(text, w / 2, h / 2);
    return { c, w, h };
  }

  /* ---------- a figure: gather, hold, loosen ---------- */

  const FORM = 170, LATE = 60, LOOSE = 250;
  function figure(d, o = {}) {
    const { W, H, u, pv } = d;
    let si = o.si != null ? o.si : -1;
    if (si < 0) { do si = (RND() * SHAPES.length) | 0; while (d.recent.includes(si)); }
    d.recent.push(si); if (d.recent.length > 3) d.recent.shift();
    const sh = SHAPES[si], R = DAY.rng((RND() * 1e9) | 0), P = puffs(sh, R), flip = o.flip != null ? o.flip : RND() < 0.5 ? 1 : -1;
    const S = pv ? Math.min(H * 0.86 / P.bh, W * 0.5 / P.bw) : u * rr(0.19, 0.23);
    const lab = pv ? null : label(typeof tr === 'function' ? tr(sh.ko) : sh.ko, Math.max(13, Math.round(u * 0.03)));
    const bw = P.bw * S, bh = P.bh * S, m = u * 0.05, lw = lab ? lab.w + u * 0.02 : 0;
    // where: inside the sky with room for the name beside it (and for the way the wind takes it), away from the last few
    const hold = pv ? 1e9 : rr(300, 380), formed = FORM + LATE + 22, drift = pv ? 0 : d.wind * (formed + hold + LOOSE * 0.3);
    let best = null, bd = -1;
    for (let k = 0; k < (o.x != null ? 1 : 10); k++) {
      const x = o.x != null ? o.x : m + bw / 2 + RND() * Math.max(0, W - bw - lw - 2 * m - drift), y = o.y != null ? o.y : m + bh / 2 + RND() * Math.max(0, H * 0.84 - bh - 2 * m);
      const dd = d.spots.reduce((a, p) => Math.min(a, Math.hypot(p[0] - x, p[1] - y)), 1e9);
      if (dd > bd) { bd = dd; best = [x, y]; }
    }
    d.spots.push(best); if (d.spots.length > 3) d.spots.shift();
    // the puffs come as a few small clouds drifting in from upwind, which merge into the shape; when it loosens it
    // breaks into the same few pieces again, which drift apart, spread and thin away
    const up = -d.wind / Math.abs(d.wind || 1), n = P.pts.length, kc = Math.max(3, Math.min(6, Math.round(n / 9)));
    const pts = P.pts.map(([x, y, r]) => ({ tx: x * flip * S, ty: y * S, r: r * S, c: 0, dl: RND() * 22, ph: RND() * TAU, fr: rr(0.018, 0.03), jx: rr(-0.08, 0.08), jy: rr(-0.05, 0.05) }));
    let cen = [];
    for (let i = 0; i < kc; i++) { const p = pts[Math.floor(((i + 0.5) / kc) * n)]; cen.push([p.tx, p.ty]); }
    for (let it = 0; it < 5; it++) { // a few rounds of k-means on where the puffs end up
      const acc = cen.map(() => [0, 0, 0]);
      for (const p of pts) {
        let bi = 0, bv = 1e18;
        for (let i = 0; i < kc; i++) { const v = (p.tx - cen[i][0]) ** 2 + (p.ty - cen[i][1]) ** 2; if (v < bv) { bv = v; bi = i; } }
        p.c = bi; acc[bi][0] += p.tx; acc[bi][1] += p.ty; acc[bi][2]++;
      }
      cen = cen.map((c, i) => (acc[i][2] ? [acc[i][0] / acc[i][2], acc[i][1] / acc[i][2]] : c));
    }
    const clumps = cen.map(([cx, cy]) => {
      const a = RND() * TAU, far = rr(0.45, 0.95) * S * 1.6, dd = Math.hypot(cx, cy) || 1;
      return { cx, cy, sx: cx * 0.55 + up * S * rr(0.9, 1.5) + Math.cos(a) * far, sy: cy * 0.55 + Math.sin(a) * far * 0.45, dl: RND() * LATE,
        vx: (cx / dd) * rr(0.12, 0.26) + up * -0.05, vy: (cy / dd) * rr(0.05, 0.12) + rr(-0.03, 0.03), dl2: RND() * 50 };
    });
    const side = best[0] + bw / 2 + lw + drift < W - m * 0.5 ? 1 : -1;
    return { pts, clumps, x: best[0], y: best[1], bw, bh, lab, side, age: o.age || 0, formed, looseAt: formed + hold, end: formed + hold + LOOSE + 60, S };
  }

  function make(w, h, sc) {
    const pv = h < 90, u = Math.min(w, h), k = Math.max(0.4, u / 700);
    const d = { W: w, H: h, u, pv, k, wind: 0.11 * k, figs: [], recent: [], spots: [], far: [], r: DAY.rng(7041) };
    // small far clouds low over the horizon, hazy
    if (!pv) for (let i = 0; i < 5; i++) {
      const size = (110 + d.r() * 110) * 0.42 * Math.max(0.4, sc);
      d.far.push({ size, spr: DAY.cloud(5200 + i * 31, size, { shade: 'rgba(150,175,205,0.45)', lit: '#f6fafe' }), x: d.r() * (w + size) - size, y: h * (0.74 + d.r() * 0.14), v: 0.05 * (0.7 + d.r() * 0.6) * k });
    }
    if (pv) d.figs.push(figure(d, { si: 0, flip: 1, x: w * 0.5, y: h * 0.5, age: FORM + LATE + 30 }));
    else d.figs.push(figure(d, { age: 150 })); // the first one already gathering
    return d;
  }

  function drawFigure(ctx, d, f, spr) {
    const age = f.age, k = d.k;
    f.x += d.wind;
    const lo = age - f.looseAt;
    const N = f.pts.length, X = drawFigure.X || (drawFigure.X = new Float32Array(512)), Y = drawFigure.Y || (drawFigure.Y = new Float32Array(512)), Rr = drawFigure.R || (drawFigure.R = new Float32Array(512)), A = drawFigure.A || (drawFigure.A = new Float32Array(512));
    let n = 0;
    for (let i = 0; i < N && n < 512; i++) {
      const p = f.pts[i], C = f.clumps[p.c];
      const e0 = Math.min(1, Math.max(0, (age - C.dl - p.dl) / FORM)), e = e0 * e0 * e0 * (e0 * (e0 * 6 - 15) + 10); // smootherstep
      // a small cloud (its puffs packed close) drifting in, opening out into its part of the shape
      const pk = 0.55 + 0.45 * e;
      const hx = C.cx + (p.tx - C.cx) * pk, hy = C.cy + (p.ty - C.cy) * pk;
      let x = hx + (C.sx - C.cx * 0.55) * (1 - e), y = hy + (C.sy - C.cy * 0.55) * (1 - e), r = p.r * (0.78 + 0.22 * e), a = sm(0, 0.3, e0);
      // breathing: each puff swells and settles on its own beat
      const br = Math.sin(age * p.fr + p.ph);
      r *= 1 + 0.045 * br; x += Math.cos(age * p.fr * 0.7 + p.ph) * 0.6 * k; y += br * 0.4 * k;
      if (lo > 0) { // loosening: the pieces drift apart, each spreading out, swelling and thinning away
        const t2 = Math.max(0, lo - C.dl2), q = Math.min(1, t2 / LOOSE), go = t2 * k * (0.35 + 0.65 * q);
        x += (C.vx + p.jx * 0.5) * go + (p.tx - C.cx) * 0.35 * q; y += (C.vy + p.jy * 0.5) * go + (p.ty - C.cy) * 0.25 * q;
        r *= 1 + 0.45 * q; a *= 1 - sm(0.2, 1, q);
      }
      if (a <= 0.01) continue;
      X[n] = f.x + x; Y[n] = f.y + y; Rr[n] = r; A[n] = a; n++;
    }
    for (let i = 0; i < n; i++) { const r = Rr[i] * 1.03; ctx.globalAlpha = A[i] * 0.9; ctx.drawImage(spr.shade, X[i] - r, Y[i] + Rr[i] * 0.2 - r, r * 2, r * 2); }
    for (let i = 0; i < n; i++) { const r = Rr[i] * 0.98; ctx.globalAlpha = A[i]; ctx.drawImage(spr.lit, X[i] - r, Y[i] - Rr[i] * 0.07 - r, r * 2, r * 2); }
    // the name, softly, beside it once it has formed
    if (f.lab) {
      const la = sm(f.formed - 10, f.formed + 50, age) * (1 - sm(f.looseAt - 10, f.looseAt + 50, age));
      if (la > 0.01) {
        const lx = f.side > 0 ? f.x + f.bw / 2 + d.u * 0.012 : f.x - f.bw / 2 - d.u * 0.012 - f.lab.w, ly = f.y + f.bh * 0.12 - f.lab.h / 2;
        ctx.globalAlpha = la; ctx.drawImage(f.lab.c, lx, ly, f.lab.w, f.lab.h);
      }
    }
    ctx.globalAlpha = 1;
  }

  window.BG_DAY.constellation = (bg, ctx, w, h) => {
    const d = DAY.state(bg, make);
    DAY.sky(bg, ctx, w, h);
    for (const c of d.far) {
      c.x += c.v;
      if (c.x > w + 10) { c.x = -c.size - 10 - d.r() * 60; c.y = h * (0.74 + d.r() * 0.14); }
      ctx.globalAlpha = 0.62; ctx.drawImage(c.spr.c, c.x, c.y, c.spr.w, c.spr.h);
    }
    ctx.globalAlpha = 1;
    const spr = sprites();
    // the next one starts gathering as the last one loosens
    if (!d.pv && !d.figs.some((f) => f.age < f.looseAt)) d.figs.push(figure(d));
    for (let i = d.figs.length - 1; i >= 0; i--) {
      const f = d.figs[i];
      f.age++;
      if (f.age >= f.end) { d.figs.splice(i, 1); continue; }
    }
    for (const f of d.figs) drawFigure(ctx, d, f, spr);
  };
})();
