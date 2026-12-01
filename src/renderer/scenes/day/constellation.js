'use strict';
/* global DAY, tr */
/*
 * 구름 모양 (별자리 by day): a fair-weather afternoon, cumulus drifting across on a light wind — far ones small, flat and
 * hazy low over the horizon, nearer ones bigger and brighter higher up, each layer at its own speed. Every cloud comes in
 * from beyond the left edge and goes out past the right one: nothing appears or vanishes in the open sky.
 * Now and then one of them, as it crosses, slowly takes on the look of something — a whale, a rabbit, a puppy, a fish,
 * a dove, a turtle, an elephant — the way clouds do: its vapour gathers loosely toward that silhouette over the first
 * part of its way, holds a while (its name showing faintly by it), and frays back into an ordinary cumulus before it
 * leaves. The animal is only suggested: its parts are swollen and merged as vapour would have them, and it keeps a
 * cumulus's billows and flat, shaded base.
 * Clouds are water vapour (DAY.vapor). The changing one is worked out again every so often, a few rows a frame, and
 * the new look is crossfaded over the old one, so it changes without a jump.
 */
(() => {
  const RND = Math.random;
  const sm = (e0, e1, x) => { let k = (x - e0) / (e1 - e0); k = k < 0 ? 0 : k > 1 ? 1 : k; return k * k * (3 - 2 * k); };
  const rr = (a, b) => a + (b - a) * RND();

  /*
   * The animals, facing right, in units (x to the right, y down; about two units wide):
   * ['e', cx, cy, rx, ry] an ellipse, ['c', x1, y1, x2, y2, r1, r2] a limb tapering from r1 to r2, ['p', x, y, r] a puff.
   */
  const SHAPES = [
    { ko: '고래', p: [ // a whale: round head, the body tapering to the tail, flukes raised (no spout: vapour that thin would not hold)
      ['e', 0.02, 0.06, 0.74, 0.36], ['e', 0.42, -0.02, 0.38, 0.34],
      ['c', -0.6, 0.06, -0.98, -0.14, 0.2, 0.09], ['c', -0.98, -0.15, -1.2, -0.44, 0.09, 0.055], ['c', -0.98, -0.13, -1.28, -0.06, 0.09, 0.055]] },
    { ko: '토끼', p: [ // a rabbit sitting up: round haunch, head, two long ears, a tuft of tail
      ['e', -0.2, 0.22, 0.48, 0.4], ['e', -0.36, 0.36, 0.36, 0.3], ['e', 0.16, 0.04, 0.24, 0.3], ['e', 0.34, -0.24, 0.27, 0.24],
      ['c', 0.22, -0.42, 0.04, -1.04, 0.1, 0.075], ['c', 0.38, -0.44, 0.42, -1.06, 0.1, 0.075], ['p', -0.74, 0.2, 0.14]] },
    { ko: '강아지', p: [ // a puppy standing: floppy ear, snout, legs, the tail up
      ['e', -0.08, 0, 0.52, 0.24], ['e', 0.3, -0.03, 0.22, 0.26], ['c', 0.36, -0.12, 0.54, -0.34, 0.16, 0.15],
      ['e', 0.6, -0.42, 0.22, 0.2], ['e', 0.86, -0.34, 0.14, 0.095], ['c', 0.5, -0.56, 0.4, -0.28, 0.085, 0.075],
      ['c', -0.36, 0.12, -0.42, 0.56, 0.12, 0.09], ['c', 0.3, 0.12, 0.34, 0.56, 0.12, 0.09],
      ['c', -0.56, -0.1, -0.74, -0.38, 0.075, 0.055], ['c', -0.74, -0.38, -0.68, -0.56, 0.055, 0.05]] },
    { ko: '물고기', p: [ // a fish: plump body, forked tail, a fin
      ['e', 0.06, 0, 0.62, 0.34], ['e', 0.36, 0, 0.3, 0.3],
      ['c', -0.5, 0, -0.74, 0, 0.16, 0.1], ['c', -0.72, 0, -1.04, -0.38, 0.12, 0.085], ['c', -0.72, 0, -1.04, 0.38, 0.12, 0.085],
      ['c', -0.22, -0.3, 0.02, -0.52, 0.1, 0.065], ['c', 0.02, -0.52, 0.18, -0.3, 0.065, 0.09]] },
    { ko: '새', p: [ // a dove in flight: one wing raised, a fanned tail
      ['e', 0, 0.1, 0.42, 0.17], ['e', 0.46, -0.06, 0.16, 0.15], ['c', 0.6, -0.04, 0.74, -0.01, 0.045, 0.028],
      ['e', -0.1, -0.3, 0.24, 0.26], ['c', 0.1, -0.08, -0.26, -0.86, 0.16, 0.1], ['c', 0.02, -0.14, -0.37, -0.82, 0.16, 0.1], ['c', -0.06, -0.18, -0.47, -0.74, 0.15, 0.1],
      ['c', -0.14, -0.18, -0.55, -0.65, 0.14, 0.095], ['c', -0.36, 0.16, -0.8, 0.32, 0.1, 0.12], ['c', -0.38, 0.14, -0.78, 0.06, 0.08, 0.09]] },
    { ko: '거북', p: [ // a turtle walking: a domed shell on a flat rim, the head out on its neck, stubby legs
      ['e', -0.05, -0.04, 0.56, 0.36], ['c', -0.62, 0.2, 0.52, 0.2, 0.1, 0.1], ['c', 0.44, 0.12, 0.68, 0.04, 0.1, 0.1], ['e', 0.78, 0.02, 0.15, 0.12],
      ['e', -0.36, 0.38, 0.11, 0.14], ['e', 0.3, 0.38, 0.11, 0.14]] },
    { ko: '코끼리', p: [ // an elephant: big body, round head, the trunk hanging and curling out, legs
      ['e', -0.12, 0, 0.56, 0.36], ['e', 0.48, -0.16, 0.28, 0.27],
      ['c', 0.7, -0.06, 0.82, 0.24, 0.1, 0.08], ['c', 0.82, 0.24, 0.94, 0.4, 0.08, 0.06],
      ['c', -0.4, 0.2, -0.44, 0.58, 0.15, 0.12], ['c', 0.22, 0.2, 0.26, 0.58, 0.15, 0.12]] },
  ];

  /*
   * An animal as a thickness over its box (u, v in 0 … 1), the way vapour would have it: every part swollen (thin
   * parts would never hold in a cloud) and merged into the next, so the outline only suggests the animal.
   */
  function figureOf(sh, flip) {
    const SW = 1.3, prims = sh.p.map((q) => (q[0] === 'e' ? ['e', q[1], q[2], q[3] * SW, q[4] * SW] : q[0] === 'c' ? ['c', q[1], q[2], q[3], q[4], q[5] * SW * 1.25, q[6] * SW * 1.25] : ['p', q[1], q[2], q[3] * SW * 1.2]));
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    const grow = (x, y, r) => { x0 = Math.min(x0, x - r); x1 = Math.max(x1, x + r); y0 = Math.min(y0, y - r); y1 = Math.max(y1, y + r); };
    for (const q of prims) {
      if (q[0] === 'e') { grow(q[1], q[2], 0); x0 = Math.min(x0, q[1] - q[3]); x1 = Math.max(x1, q[1] + q[3]); y0 = Math.min(y0, q[2] - q[4]); y1 = Math.max(y1, q[2] + q[4]); }
      else if (q[0] === 'c') { grow(q[1], q[2], q[5]); grow(q[3], q[4], q[6]); }
      else grow(q[1], q[2], q[3]);
    }
    const mx = (x1 - x0) * 0.1, my = (y1 - y0) * 0.12; x0 -= mx; x1 += mx; y0 -= my; y1 += my;
    const field = (u, v) => {
      const x = flip > 0 ? x0 + (x1 - x0) * u : x1 - (x1 - x0) * u, y = y0 + (y1 - y0) * v;
      let m = 0;
      for (const q of prims) {
        let f;
        if (q[0] === 'e') f = 1 - ((x - q[1]) / q[3]) ** 2 - ((y - q[2]) / q[4]) ** 2;
        else if (q[0] === 'p') f = 1 - ((x - q[1]) ** 2 + (y - q[2]) ** 2) / (q[3] * q[3]);
        else {
          const dx = q[3] - q[1], dy = q[4] - q[2], L2 = dx * dx + dy * dy || 1;
          const t = Math.max(0, Math.min(1, ((x - q[1]) * dx + (y - q[2]) * dy) / L2)), r = q[5] + (q[6] - q[5]) * t;
          f = 1 - ((x - q[1] - dx * t) ** 2 + (y - q[2] - dy * t) ** 2) / (r * r);
        }
        if (f > m) m = f;
      }
      return Math.min(1, m);
    };
    return { field, aspect: (y1 - y0) / (x1 - x0) };
  }

  /** The name, softly: dark blue letters with a light edge, so it reads on the sky and over a cloud alike. */
  function label(text, fs) {
    const fam = (typeof getComputedStyle === 'function' && getComputedStyle(document.body).getPropertyValue('--ui-font')) || 'sans-serif';
    const q = Math.min(2, window.devicePixelRatio || 1), c = document.createElement('canvas'), x = c.getContext('2d');
    const font = `600 ${fs}px ${fam}`, sp = fs * 0.14;
    x.font = font;
    const w = Math.ceil(x.measureText(text).width + sp * text.length + fs * 1.2), h = Math.ceil(fs * 1.9);
    c.width = w * q; c.height = h * q;
    x.scale(q, q); x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle';
    if ('letterSpacing' in x) x.letterSpacing = `${sp.toFixed(1)}px`;
    x.fillStyle = 'rgba(255,255,255,0.6)';
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) x.fillText(text, w / 2 + dx, h / 2 + dy);
    x.fillStyle = 'rgb(18,42,90)';
    x.fillText(text, w / 2, h / 2);
    return { c, w, h };
  }

  /* ---------- the layers of ordinary clouds ---------- */

  // depth layers: where they ride (fraction of the height), how big (of the short side), speed (px a frame at 700 px),
  // how many, how hazy (their shade paler, drawn fainter), how flat
  const LAYERS = [
    { y: [0.66, 0.84], size: [0.07, 0.14], v: 0.1, n: 7, alpha: 0.72, shade: 'rgba(168,186,210,0.5)', flat: 0.7 },
    { y: [0.36, 0.6], size: [0.15, 0.26], v: 0.2, n: 4, alpha: 0.9, shade: 'rgba(140,158,186,0.5)', flat: 1 },
    { y: [0.02, 0.14], size: [0.28, 0.38], v: 0.34, n: 1, alpha: 1, shade: 'rgba(128,144,172,0.5)', flat: 1 },
  ];
  let SEQ = 1;
  /** A cloud of a layer, its picture worked out in jobs (d.jobs) so a new one never holds a frame up. */
  function plain(d, L, x, cl = {}) {
    const size = d.u * rr(L.size[0], L.size[1]);
    Object.assign(cl, { L, x, y: d.H * rr(L.y[0], L.y[1]), v: L.v * d.k * rr(0.85, 1.15), size, spr: null });
    const seed = (SEQ += 7) * 131;
    const mask = DAY.cumulus(seed), H = size * 0.62 * L.flat;
    const rgb = (c) => String(c).match(/\d+/g).slice(0, 3).map(Number);
    d.jobs.push({ gen: DAY.vaporJob(seed, size, H, mask, { shade: rgb(L.shade), base: 0.8, grid: Math.min(200, Math.max(36, Math.round(size / 1.5))) }), done: (s) => { cl.spr = s; } });
    return cl;
  }

  /* ---------- the one that takes a shape ---------- */

  function shaper(d, o = {}) {
    const flip = RND() < 0.5 ? 1 : -1;
    let si;
    do { si = Math.floor(RND() * SHAPES.length); } while (d.recent.includes(si) && d.recent.length < SHAPES.length);
    d.recent.push(si); if (d.recent.length > 3) d.recent.shift();
    const fig = figureOf(SHAPES[si], flip), W = d.u * (d.pv ? 0.9 : rr(0.46, 0.58)), H = W * fig.aspect;
    const seed = (SEQ += 7) * 977, cum = DAY.cumulus(seed, { base: 0.86 });
    const s = {
      fig, cum, W, H, seed, x: o.x != null ? o.x : -W - d.u * 0.1, y: d.H * (d.pv ? 0.5 : rr(0.16, 0.3)) - H / 2, v: 0.27 * d.k,
      name: SHAPES[si].ko, lab: d.pv ? null : label(typeof tr === 'function' ? tr(SHAPES[si].ko) : SHAPES[si].ko, Math.max(12, Math.round(d.u * 0.02))),
      cur: null, prev: null, fade: 1, job: null, kDone: -1,
    };
    return s;
  }
  /** How far it has taken the shape (0 … 0.9), how torn and how thin it is, by where it is on its way across. */
  function shapeState(d, s) {
    const c = (s.x + s.W / 2) / d.W;
    const k = d.pv ? 0.9 : 0.9 * sm(0.0, 0.34, c) * (1 - sm(0.66, 0.98, c));
    return { c, k, fray: 0.03 + 0.08 * sm(0.72, 1.05, c), thick: 1 - 0.28 * sm(0.78, 1.08, c), rough: 2.3 - 1.0 * (k / 0.9) };
  }
  function shapeJob(s, st) {
    const { fig, cum, k } = { fig: s.fig, cum: s.cum, k: st.k };
    const mask = (u, v) => (1 - k) * cum(u, v) + k * fig.field(u, v);
    return DAY.vaporJob(s.seed, s.W, s.H, mask, { fray: st.fray, thick: st.thick, rough: st.rough, grid: Math.min(200, Math.round(s.W / 1.7)) });
  }

  function make(w, h) {
    const pv = h < 90, u = Math.min(w, h), k = Math.max(0.4, u / 700);
    const d = { W: w, H: h, u, pv, k, clouds: [], jobs: [], recent: [], shape: null, wait: 0 };
    for (const L of LAYERS) for (let i = 0; i < (pv ? Math.min(L.n, 2) : L.n); i++) d.clouds.push(plain(d, L, rr(-0.1, 1) * w));
    // the first shaped one is already on its way in (an ordinary cloud for now), so the sky does not wait minutes for it
    d.shape = shaper(d, { x: pv ? w / 2 - u * 0.45 : rr(0.02, 0.12) * w });
    // a new scene: everything worked out now (once per size)
    for (const j of d.jobs) { let r; while (!(r = j.gen.next()).done); j.done(r.value); }
    d.jobs.length = 0;
    const st = shapeState(d, d.shape);
    { const g = shapeJob(d.shape, st); let r; while (!(r = g.next()).done); d.shape.cur = r.value; d.shape.kDone = st.k; }
    return d;
  }

  /** Background work, a few ms a frame: new clouds' pictures, the next look of the changing one. */
  function work(d) {
    const t0 = performance.now();
    while (d.jobs.length && performance.now() - t0 < 4) {
      const j = d.jobs[0], r = j.gen.next();
      if (r.done) { j.done(r.value); d.jobs.shift(); }
    }
    const s = d.shape;
    if (s && s.job && performance.now() - t0 < 5) {
      let r;
      while (performance.now() - t0 < 5 && !(r = s.job.gen.next()).done);
      if (r && r.done) { s.prev = s.cur; s.cur = r.value; s.fade = 0; s.kDone = s.job.k; s.job = null; }
    }
  }

  window.BG_DAY.constellation = (bg, ctx, w, h) => {
    const d = DAY.state(bg, make);
    DAY.sky(bg, ctx, w, h);
    // the sun's warmth up on the left, where the clouds are lit from
    const sg = ctx.createRadialGradient(-w * 0.05, -h * 0.1, 0, -w * 0.05, -h * 0.1, Math.max(w, h) * 0.6);
    sg.addColorStop(0, 'rgba(255,246,220,0.55)'); sg.addColorStop(1, 'rgba(255,246,220,0)');
    ctx.fillStyle = sg; ctx.fillRect(0, 0, w, h);
    if (!d.pv) work(d);

    const drawPlain = (L) => {
      for (const c of d.clouds) {
        if (c.L !== L) continue;
        if (!d.pv) c.x += c.v;
        if (c.x > w + 4) { // gone past the right edge: another comes in from the left, out of sight first
          plain(d, L, -c.size - d.u * rr(0.05, 0.4), c);
          continue;
        }
        if (!c.spr || c.x + c.size < -2) continue;
        ctx.globalAlpha = L.alpha; ctx.drawImage(c.spr.c, c.x, c.y, c.spr.w, c.spr.h);
      }
      ctx.globalAlpha = 1;
    };
    drawPlain(LAYERS[0]);
    drawPlain(LAYERS[1]);

    // the one taking a shape
    const s = d.shape;
    if (s) {
      if (!d.pv) s.x += s.v;
      const st = shapeState(d, s);
      if (!d.pv && !s.job && Math.abs(st.k - s.kDone) + Math.abs(st.fray - 0.05) * 0.2 > 0.035 && s.fade >= 1) s.job = { gen: shapeJob(s, st), k: st.k };
      if (s.fade < 1) s.fade = Math.min(1, s.fade + 1 / 30);
      if (s.prev && s.fade < 1) { ctx.globalAlpha = 1 - s.fade; ctx.drawImage(s.prev.c, s.x, s.y, s.prev.w, s.prev.h); }
      if (s.cur) { ctx.globalAlpha = s.prev && s.fade < 1 ? s.fade : 1; ctx.drawImage(s.cur.c, s.x, s.y, s.cur.w, s.cur.h); }
      ctx.globalAlpha = 1;
      // its name while it looks most like it
      const la = s.lab ? sm(0.62, 0.84, s.kDone) * 0.6 : 0;
      if (la > 0.01) { ctx.globalAlpha = la; ctx.drawImage(s.lab.c, s.x + s.W * 0.5 - s.lab.w / 2, s.y + s.H * 0.86, s.lab.w, s.lab.h); ctx.globalAlpha = 1; }
      if (!d.pv && st.c > 1.15) { d.shape = null; d.wait = Math.round(rr(500, 1100)); } // gone: the next one after a while
    } else if (--d.wait <= 0) d.shape = shaper(d);
    drawPlain(LAYERS[2]);
  };
})();
