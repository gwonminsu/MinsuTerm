'use strict';
/* global DAY */
/*
 * 비행운 (별똥별 by day): the same forest edge as the night scene, in daylight under a clear sky: a far range of hills
 * blue-green in the haze, a meadow rising on the right into a wood of spruces and the odd broad crown, a small stand
 * on the left. Now and then an airliner cruising high up (a tiny silver shape) draws a contrail: two thin threads a
 * little behind it that merge into one, then widen, soften and drift on the wind aloft, wavering and breaking into
 * puffs as they age, until they fade (in dry air they vanish soon behind the plane, in moist air they linger).
 * Once in a while a small flock of birds crosses above the trees, in a V or a loose flock, wings beating.
 * The land is the night scene's own, from the same seed, drawn once (a few milliseconds a frame) in daylight colours.
 */
(() => {
  const K = window.SceneKit;
  const TAU = Math.PI * 2, RND = Math.random;
  const sm = (e0, e1, x) => { let k = (x - e0) / (e1 - e0); k = k < 0 ? 0 : k > 1 ? 1 : k; return k * k * (3 - 2 * k); };
  const rr = (a, b) => a + (b - a) * RND();
  const rgb = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

  /* ---------- the land (the night scene's shapes, from the same seed and in the same order) ---------- */

  /** A spruce: a spire of drooping branches, each side on its own, the odd one broken off. */
  function spruce(c, R, x, base, h, w) {
    const tw = Math.max(0.6, w * 0.07);
    c.fillRect(x - tw / 2, base - h * 0.25, tw, h * 0.25 + 2);
    const n = Math.max(6, Math.round(h / 1.9));
    for (let i = 0; i < n; i++) {
      const k = i / n, y = base - h * 0.07 - h * 0.88 * k, env = (1 - k) ** 0.8, th = Math.max(1.1, (h / n) * 2.1);
      for (const sd of [-1, 1]) {
        if (k < 0.8 && R() < 0.07) continue;
        const hw = (w / 2) * env * (0.55 + R() * 0.65) + 0.45, droop = th * (0.25 + R() * 0.55) + hw * 0.14, tx = x + sd * hw, ty = y + droop;
        c.beginPath();
        c.moveTo(x, y - th * 0.7);
        c.quadraticCurveTo(x + sd * hw * 0.5, y - th * 0.45, tx, ty);
        c.lineTo(x + sd * hw * (0.68 + R() * 0.12), ty - th * 0.2);
        c.lineTo(x + sd * hw * 0.6, ty + th * 0.12);
        c.quadraticCurveTo(x + sd * hw * 0.3, y + th * 0.25, x, y + th * 0.4);
        c.closePath(); c.fill();
      }
    }
    c.lineWidth = Math.max(0.5, tw * 0.8);
    c.beginPath(); c.moveTo(x, base - h * 0.9); c.lineTo(x + (R() - 0.5) * 0.5, base - h * (1.02 + R() * 0.04)); c.stroke();
  }
  /** A broad-leaved tree: a short trunk forking into a rounded, lumpy crown with a leafy edge. */
  function broadleaf(c, R, x, base, h, w, crown) {
    const lean = (R() - 0.5) * w * 0.2, cx = x + lean, cy = base - h * 0.6, rx = w / 2, ry = h * 0.4;
    c.lineWidth = Math.max(0.8, w * 0.07);
    c.beginPath(); c.moveTo(x, base + 1); c.quadraticCurveTo(x, base - h * 0.3, cx, cy + ry * 0.3); c.stroke();
    for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + (i - 1) * 0.7; c.lineWidth = Math.max(0.6, w * 0.035); c.beginPath(); c.moveTo(cx, cy + ry * 0.3); c.lineTo(cx + Math.cos(a) * rx * 0.6, cy + Math.sin(a) * ry * 0.6); c.stroke(); }
    c.fillStyle = crown(cx, cy, rx, ry); // (by day: the crown lit from the upper left)
    for (let i = 0; i < 16; i++) {
      const a = R() * TAU, d = Math.sqrt(R()) * 0.62, r = rx * (0.22 + R() * 0.16);
      c.beginPath(); c.ellipse(cx + Math.cos(a) * d * rx, cy + Math.sin(a) * d * ry - ry * 0.05, r, r * (0.8 + R() * 0.3), 0, 0, TAU); c.fill();
    }
    for (let i = 0; i < 34; i++) {
      const a = R() * TAU, e = 0.78 + R() * 0.2, r = rx * (0.05 + R() * 0.07);
      c.beginPath(); c.arc(cx + Math.cos(a) * e * rx, cy + Math.sin(a) * e * ry * (a < 0 || a > Math.PI ? 1 : 0.8), r, 0, TAU); c.fill();
    }
  }

  // daylight colours: the far range blue-green in the haze, the near wood deep green, the back row a little paler
  const FAR = [112, 146, 158], FAR_LOW = [168, 194, 202], GULLY = [92, 124, 138];
  const MEADOW_TOP = [128, 176, 86], MEADOW = [96, 150, 66], MEADOW_LOW = [80, 132, 58], GRASS = [84, 136, 56];
  const SPRUCE = [[30, 86, 58], [58, 110, 90]], BROAD = [[72, 132, 56], [96, 142, 92]], TRUNK = [104, 84, 62];
  const lighten = (c, k) => [Math.round(c[0] + (255 - c[0]) * k), Math.round(c[1] + (255 - c[1]) * k), Math.round(c[2] + (255 - c[2]) * k)];
  const darken = (c, k) => [Math.round(c[0] * (1 - k)), Math.round(c[1] * (1 - k)), Math.round(c[2] * (1 - k))];

  function build(V, dpr) {
    const { W, H, u, pv } = V, R = K.rng(6151), q = dpr || 1;
    const hz = Math.round(H * (pv ? 0.86 : 0.9));
    const N = 128, X = (i) => -6 + ((W + 12) * i) / N;
    const smooth = (h) => { const o = new Float32Array(h.length); for (let i = 0; i < h.length; i++) o[i] = (h[Math.max(0, i - 2)] + h[Math.max(0, i - 1)] * 2 + h[i] * 3 + h[Math.min(h.length - 1, i + 1)] * 2 + h[Math.min(h.length - 1, i + 2)]) / 9; return o; };
    const far = smooth(K.ridge(R, N, 0.56)), near = smooth(smooth(K.ridge(R, N, 0.5)));
    const farY = (i) => { const k = i / N; return hz - u * (0.03 + 0.05 * far[i] + 0.05 * Math.exp(-(((k - 0.62) / 0.16) ** 2))) * (pv ? 0.8 : 1); };
    const nearY = (i) => { const k = i / N; return hz + u * 0.012 - u * (0.012 * near[i] + 0.075 * sm(0.5, 1.02, k) ** 1.3 + 0.012 * Math.exp(-(((k - 0.1) / 0.08) ** 2))); };
    const atN = (x) => nearY(Math.max(0, Math.min(N, Math.round(((x + 6) / (W + 12)) * N))));
    let top = H;
    for (let i = 0; i <= N; i++) top = Math.min(top, farY(i), nearY(i));
    const ly0 = Math.floor(top - u * 0.11), hzTop = Math.round(top);
    const S = { hz, hzTop, ly0, far: null, near: null, atN };
    S.job = landGen();
    return S;

    function* landGen() {
      const path = (Y) => { const p = new Path2D(); p.moveTo(-6, H + 2); for (let i = 0; i <= N; i++) p.lineTo(X(i), Y(i)); p.lineTo(W + 6, H + 2); p.closePath(); return p; };
      const [farL, fc] = K.layer(W, H - ly0, q);
      fc.translate(0, -ly0);
      { // the far range: firm along the crest, paler down into the valley haze
        const p = path(farY), g = fc.createLinearGradient(0, hz - u * 0.11, 0, hz + u * 0.02);
        g.addColorStop(0, rgb(FAR)); g.addColorStop(0.7, rgb(lighten(FAR, 0.18))); g.addColorStop(1, rgb(FAR_LOW));
        fc.fillStyle = g; fc.fill(p);
        fc.save(); fc.clip(p);
        for (let i = 2; i < N - 1; i++) {
          if (R() > 0.35) continue;
          const x = X(i), y = farY(i), dh = farY(i + 1) - farY(i - 1), len = u * (0.012 + R() * 0.03), dx = (dh > 0 ? 1 : -1) * len * (0.4 + R() * 0.5);
          fc.strokeStyle = rgb(GULLY, 0.2); fc.lineWidth = Math.max(0.6, u * 0.0014);
          fc.beginPath(); fc.moveTo(x, y + 1); fc.quadraticCurveTo(x + dx * 0.3, y + len * 0.5, x + dx, y + len); fc.stroke();
        }
        fc.restore();
        fc.fillStyle = rgb(FAR);
        for (let x = 0; x < W; x += Math.max(1, u * (0.002 + R() * 0.003))) {
          if (R() < 0.45) continue;
          const i = Math.round(((x + 6) / (W + 12)) * N), y = farY(i), th = u * (0.003 + R() * 0.005) * (pv ? 1.6 : 1);
          fc.beginPath(); fc.moveTo(x - th * 0.3, y + 1); fc.lineTo(x, y - th); fc.lineTo(x + th * 0.3, y + 1); fc.fill();
        }
        // haze lying in the valley at its foot
        const hg = fc.createLinearGradient(0, hz - u * 0.05, 0, hz + u * 0.01);
        hg.addColorStop(0, 'rgba(236,244,250,0)'); hg.addColorStop(0.75, 'rgba(236,244,250,0.6)'); hg.addColorStop(1, 'rgba(236,244,250,0.35)');
        fc.fillStyle = hg; fc.fillRect(0, hz - u * 0.05, W, u * 0.06);
      }
      S.far = farL;
      yield;
      const [nearL, lc] = K.layer(W, H - ly0, q);
      lc.translate(0, -ly0);
      const pn = path(nearY);
      { const g = lc.createLinearGradient(0, hzTop, 0, H); g.addColorStop(0, rgb(MEADOW_TOP)); g.addColorStop(Math.max(0.05, Math.min(0.9, (hz - hzTop) / Math.max(1, H - hzTop))), rgb(MEADOW)); g.addColorStop(1, rgb(MEADOW_LOW)); lc.fillStyle = g; }
      lc.fill(pn);
      lc.lineCap = 'round';
      const trees = [];
      for (let row = 0; row < 2; row++) {
        for (let x = W * 0.48 + R() * u * 0.02; x < W + u * 0.03; x += u * (0.008 + R() * 0.014) * (row ? 1 : 0.8)) {
          const k = x / W, dens = sm(0.5, 0.78, k);
          if (R() > 0.2 + dens * 0.8) continue;
          const h = u * (0.026 + R() * 0.04) * (0.6 + 0.55 * sm(0.5, 1, k)) * (row ? 1 : 0.72);
          trees.push([x, h, R() < 0.22 ? 1 : 0, row ? 0 : -u * (0.006 + R() * 0.008)]);
        }
      }
      for (let i = 0; i < (pv ? 2 : 4); i++) trees.push([W * (0.26 + R() * 0.2), u * (0.022 + R() * 0.03), R() < 0.4 ? 1 : 0, 0]);
      for (let i = 0; i < (pv ? 2 : 3); i++) trees.push([W * 0.04 + i * u * (0.02 + R() * 0.014), u * (0.045 + R() * 0.035), 0, 0]);
      trees.push([W * 0.04 + u * 0.03, u * 0.1, 0, 0]);
      trees.sort((a, b) => a[3] - b[3]);
      yield;
      for (let i = 0; i < trees.length; i++) {
        const [x, h0, kind, dy] = trees[i], h = h0 * (pv ? 1.3 : 1), base = atN(x) + u * 0.006 + dy, back = dy < 0 ? 1 : 0;
        if (kind) {
          const bw = h * (0.6 + R() * 0.25), col = BROAD[back];
          lc.strokeStyle = rgb(TRUNK);
          broadleaf(lc, R, x, base, h * 0.85, bw, (cx, cy, rx, ry) => {
            const g = lc.createRadialGradient(cx - rx * 0.35, cy - ry * 0.45, 0, cx, cy, Math.max(rx, ry) * 1.1);
            g.addColorStop(0, rgb(lighten(col, 0.28))); g.addColorStop(0.55, rgb(col)); g.addColorStop(1, rgb(darken(col, 0.25)));
            return g;
          });
        } else {
          const sw = h * (0.34 + R() * 0.12), col = SPRUCE[back], g = lc.createLinearGradient(x - sw / 2, 0, x + sw / 2, 0);
          g.addColorStop(0, rgb(lighten(col, 0.22))); g.addColorStop(0.45, rgb(col)); g.addColorStop(1, rgb(darken(col, 0.22)));
          lc.fillStyle = g; lc.strokeStyle = rgb(col);
          spruce(lc, R, x, base, h, sw);
        }
        if (!pv && i % 24 === 23) yield;
      }
      lc.lineWidth = Math.max(0.5, u * 0.0011); lc.strokeStyle = rgb(GRASS, 0.9);
      for (let i = 0; i < (pv ? 40 : 360); i++) {
        const x = R() * W, y = atN(x) + 1, gl = u * (0.004 + R() * 0.012), lean = (R() - 0.4) * gl * 0.8;
        lc.beginPath(); lc.moveTo(x, y + 1); lc.quadraticCurveTo(x + lean * 0.3, y - gl * 0.6, x + lean, y - gl); lc.stroke();
      }
      // by day the leaves show: light and dark flecks over the crowns (only where there is a tree)
      const R2 = K.rng(7717);
      lc.save(); lc.globalCompositeOperation = 'source-atop';
      for (let i = 0, n = pv ? 60 : 1400; i < n; i++) {
        const x = W * (0.02 + R2() * 0.98), yl = atN(x), y = yl - R2() * u * 0.12, r = u * (0.002 + R2() * 0.0035);
        if (y > yl - 2) continue;
        lc.fillStyle = R2() < 0.55 ? 'rgba(170,206,120,0.32)' : 'rgba(16,52,36,0.24)';
        lc.beginPath(); lc.arc(x, y, r, 0, TAU); lc.fill();
      }
      lc.restore();
      S.near = nearL;
    }
  }

  /* ---------- contrails ---------- */

  const NZ = (() => { const R = K.rng(9091), a = new Float32Array(256); for (let i = 0; i < 256; i++) a[i] = R(); return a; })();
  const noise = (x) => { const i = Math.floor(x), f = x - i, e = f * f * (3 - 2 * f), a = NZ[i & 255], b = NZ[(i + 1) & 255]; return a + (b - a) * e; };

  let PUFF = null;
  function puffSpr() { // white in the sun, a little grey-blue at its edge so the trail keeps a shape against the blue
    if (PUFF) return PUFF;
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const x = c.getContext('2d'), g = x.createRadialGradient(32, 30, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.42, 'rgba(252,253,255,0.88)'); g.addColorStop(0.72, 'rgba(226,236,248,0.4)'); g.addColorStop(1, 'rgba(210,224,242,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    return (PUFF = c);
  }

  const GAP = 5, YOUNG = 48, EVERY = 3; // frames: the clear gap behind the engines, the twin threads, between trail points

  /** An airliner crossing the sky, high up. o: { x, y, dir, ang } to place it. */
  function plane(d, o = {}) {
    const { V, k, S } = d, { W } = V, dir = o.dir || (RND() < 0.5 ? 1 : -1);
    const ang = o.ang != null ? o.ang : rr(-0.22, 0.22), v = rr(0.5, 0.78) * k * (V.pv ? 1.4 : 1);
    const top = V.oy + (V.pv ? 3 : S.hzTop * 0.05), bot = V.pv ? V.oy + (S.hzTop - V.oy) * 0.62 : S.hzTop * 0.5;
    const y = o.y != null ? o.y : rr(top, bot), x = o.x != null ? o.x : dir > 0 ? -12 * k : W + 12 * k;
    const dx = Math.cos(ang) * dir, dy = Math.sin(ang);
    const moist = RND();
    return { x, y, dx, dy, v, pts: [], n: 0, seed: RND() * 200, life: o.life || (moist < 0.2 ? rr(160, 320) : rr(800, 1500)), a: rr(0.75, 0.95), sz: rr(0.9, 1.15) * k * (V.pv ? 0.8 : 1), wob: rr(0.6, 1.2) };
  }

  function step(d) {
    const { V, k } = d, { W, H } = V;
    d.f++;
    if (--d.nextPlane <= 0) { d.planes.push(plane(d)); d.nextPlane = rr(650, 1300); }
    for (let i = d.planes.length - 1; i >= 0; i--) {
      const P = d.planes[i];
      const on = P.x > -40 * k && P.x < W + 40 * k && P.y > -40 && P.y < H;
      if (on) {
        P.x += P.dx * P.v; P.y += P.dy * P.v;
        if (d.f % EVERY === 0) P.pts.push({ x: P.x - P.dx * 4.5 * P.sz, y: P.y - P.dy * 4.5 * P.sz, b: d.f, n: P.n++ });
      }
      // the trail drifts on the wind aloft, wavering where the air moves differently along it
      const px = -P.dy, py = P.dx;
      for (const p of P.pts) {
        const age = d.f - p.b;
        if (age < YOUNG) continue;
        const lat = (noise(p.n * 0.025 + P.seed) - 0.5) * 0.026 * k * P.wob;
        p.x += d.wx + px * lat; p.y += d.wy + py * lat;
      }
      while (P.pts.length && d.f - P.pts[0].b > P.life) P.pts.shift();
      if (!on && !P.pts.length) d.planes.splice(i, 1);
    }
    // birds
    if (--d.nextFlock <= 0 && !d.flock) { d.flock = flock(d); d.nextFlock = rr(1500, 2700); }
    const F = d.flock;
    if (F) {
      F.x += F.dir * F.v; F.y += Math.sin(d.f * 0.012 + F.ph) * 0.06 * k;
      for (const b of F.birds) b.ph += b.flap ? b.fr : b.fr * 0.25;
      if (!F.vee) for (const b of F.birds) if (RND() < 0.012) b.flap = !b.flap; // small birds: bursts of beats, then a glide
      if ((F.dir > 0 && F.x - F.span > W + 30 * k) || (F.dir < 0 && F.x + F.span < -30 * k)) d.flock = null;
    }
  }

  function drawTrail(ctx, d, P, spr) {
    const pts = P.pts, n = pts.length, k = d.k, now = d.f;
    if (n < 2) return;
    const sp = P.v * EVERY;
    // the old part: soft puffs, wider and thinner with age, breaking up as it goes
    let i = 0;
    while (i < n) {
      const p = pts[i], age = now - p.b;
      if (age < YOUNG * 0.55) break;
      const lf = age / P.life, nz = noise(p.n * 0.11 + P.seed * 3);
      const r = (0.8 + 0.34 * Math.sqrt(age)) * k * (0.85 + 0.3 * nz) * (P.life < 400 ? 0.7 : 1);
      const stride = Math.max(1, Math.floor(r / (sp * 1.5)));
      const patch = 1 - sm(0.2, 0.85, lf) * sm(0.3, 0.7, noise(p.n * 0.045 + P.seed * 5)) * 0.9;
      const a = P.a * sm(YOUNG * 0.55, YOUNG * 1.3, age) * (1 - sm(0.4, 1, lf)) * patch * Math.min(1, (sp * stride * 1.15) / r);
      if (a > 0.004) { ctx.globalAlpha = Math.min(1, a); ctx.drawImage(spr, p.x - r, p.y - r, r * 2, r * 2); }
      i += stride;
    }
    // the young part: two thin bright threads, a short clear gap behind the engines, merging as they spread
    const px = -P.dy, py = P.dx;
    ctx.strokeStyle = '#ffffff'; ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      let prev = null;
      for (let j = Math.max(0, i - 2); j < n; j++) {
        const p = pts[j], age = now - p.b;
        if (age < GAP) break;
        const sep = 0.9 * k * P.sz * (1 - sm(4, YOUNG, age)), x = p.x + px * sep * side, y = p.y + py * sep * side;
        if (prev) {
          const a = P.a * sm(GAP, GAP + 8, age) * (1 - sm(YOUNG * 0.6, YOUNG * 1.15, age));
          if (a > 0.01) { ctx.globalAlpha = a; ctx.lineWidth = (0.75 + age * 0.014) * k; ctx.beginPath(); ctx.moveTo(prev[0], prev[1]); ctx.lineTo(x, y); ctx.stroke(); }
        }
        prev = [x, y];
      }
    }
    ctx.globalAlpha = 1;
  }

  /** The airliner: a tiny swept-wing shape, silver-white, its underside a touch darker. */
  function drawPlane(ctx, P) {
    if (P.x < -30 || P.x > ctx.canvas.width + 30) return;
    const s = P.sz;
    ctx.save();
    ctx.translate(P.x, P.y); ctx.rotate(Math.atan2(P.dy, P.dx)); ctx.scale(s, s);
    ctx.fillStyle = 'rgba(120,134,156,0.9)'; // its shape against the sky
    ctx.beginPath();
    ctx.moveTo(5, 0); ctx.lineTo(3.6, -0.6); ctx.lineTo(0.6, -0.65); ctx.lineTo(-1.6, -4.4); ctx.lineTo(-2.5, -4.4); ctx.lineTo(-1.2, -0.65);
    ctx.lineTo(-3.8, -0.55); ctx.lineTo(-4.8, -1.9); ctx.lineTo(-5.4, -1.9); ctx.lineTo(-4.9, 0);
    ctx.lineTo(-5.4, 1.9); ctx.lineTo(-4.8, 1.9); ctx.lineTo(-3.8, 0.55); ctx.lineTo(-1.2, 0.65); ctx.lineTo(-2.5, 4.4); ctx.lineTo(-1.6, 4.4); ctx.lineTo(0.6, 0.65); ctx.lineTo(3.6, 0.6);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(250,252,255,0.95)'; // the sun on its fuselage
    ctx.fillRect(-3.6, -0.32, 7.6, 0.5);
    ctx.restore();
  }

  /* ---------- birds ---------- */

  function flock(d) {
    const { V, k, S } = d, { W } = V, vee = RND() < 0.5, dir = RND() < 0.5 ? 1 : -1;
    const n = vee ? 7 + ((RND() * 6) | 0) : 5 + ((RND() * 6) | 0), sp = (vee ? 11 : 8) * k, s = (vee ? 5.2 : 3.6) * k;
    const birds = [];
    for (let i = 0; i < n; i++) {
      let ox, oy;
      if (vee) { const side = i % 2 ? 1 : -1, rank = Math.ceil(i / 2); ox = -rank * sp; oy = side * rank * sp * 0.58 + (RND() - 0.5) * sp * 0.2; } else { ox = -RND() * n * sp * 0.55; oy = (RND() - 0.5) * sp * 3; }
      birds.push({ ox, oy, ph: RND() * TAU, fr: (vee ? rr(0.3, 0.36) : rr(0.5, 0.62)), flap: true, s: s * rr(0.88, 1.12), w1: RND() * TAU, w2: RND() * TAU });
    }
    const span = n * sp + 20 * k;
    const y = V.pv ? V.oy + (S.hzTop - V.oy) * 0.5 : rr(S.hzTop - V.u * 0.4, S.hzTop - V.u * 0.15);
    return { birds, vee, dir, span, v: (vee ? rr(0.95, 1.15) : rr(1.25, 1.55)) * k, x: dir > 0 ? -20 * k : W + 20 * k, y, ph: RND() * TAU };
  }

  function drawFlock(ctx, d, F) {
    const k = d.k, t = d.f;
    ctx.strokeStyle = 'rgba(46,54,66,0.88)'; ctx.lineWidth = Math.max(1, 1.25 * k); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath();
    for (const b of F.birds) {
      const x = F.x + b.ox * F.dir + Math.sin(t * 0.021 + b.w1) * 1.6 * k, y = F.y + b.oy + Math.sin(t * 0.027 + b.w2) * 1.3 * k;
      const a = Math.sin(b.ph), s = b.s, tipY = y - s * 0.5 * a - s * 0.05, elY = y - s * 0.32 - s * 0.22 * a;
      ctx.moveTo(x - s, tipY); ctx.quadraticCurveTo(x - s * 0.45, elY, x, y); ctx.quadraticCurveTo(x + s * 0.45, elY, x + s, tipY);
    }
    ctx.stroke();
  }

  /* ---------- the scene ---------- */

  function make(w, h) {
    const V = K.view(w, h, 0.8, 1.7), k = V.pv ? 0.42 : Math.max(0.5, V.u / 700);
    const d = { V, k, S: null, f: 0, planes: [], flock: null, nextPlane: 0, nextFlock: rr(300, 700), wx: rr(-0.05, 0.05) * k, wy: rr(0.004, 0.018) * k, landA: 0 };
    d.S = build(V, window.devicePixelRatio || 1);
    // a sky already in use: one plane far across with its trail aging behind it, an older trail drifting off
    if (V.pv) {
      d.planes.push(plane(d, { dir: 1, x: -8, y: V.oy + (d.S.hzTop - V.oy) * 0.45, ang: -0.12, life: 1200 }));
      d.nextPlane = 1e9; d.nextFlock = 1e9;
      for (let i = 0; i < 150; i++) step(d);
    } else {
      d.nextFlock = 1e9;
      d.planes.push(plane(d, { dir: 1, y: d.S.hzTop * 0.36, ang: -0.1, life: rr(1300, 1600) }));
      d.nextPlane = 1e9;
      for (let i = 0; i < 700; i++) step(d);
      d.planes.push(plane(d, { dir: -1, y: d.S.hzTop * 0.16, ang: 0.06, life: rr(900, 1300) }));
      for (let i = 0; i < 520; i++) step(d);
      d.nextPlane = rr(700, 1100); d.nextFlock = rr(300, 700);
    }
    return d;
  }

  window.BG_DAY.shooting = (bg, ctx, w, h) => {
    const d = DAY.state(bg, make), { V, S } = d, pv = V.pv;
    if (S.job) { // the land is drawn a little at a time (all at once in a preview)
      const t0 = performance.now();
      while (S.job && (pv || performance.now() - t0 < 4)) if (S.job.next().done) S.job = null;
    }
    step(d);
    DAY.sky(bg, ctx, w, h);
    ctx.save(); ctx.translate(0, -V.oy);
    const spr = puffSpr();
    for (const P of d.planes) drawTrail(ctx, d, P, spr);
    for (const P of d.planes) drawPlane(ctx, P);
    if (S.far) {
      d.landA = Math.min(1, d.landA + (pv ? 1 : 0.1));
      ctx.globalAlpha = d.landA; ctx.drawImage(S.far, 0, S.ly0, V.W, V.H - S.ly0);
    }
    if (d.flock) { ctx.globalAlpha = d.landA || 1; drawFlock(ctx, d, d.flock); }
    if (S.near) { ctx.globalAlpha = d.landA; ctx.drawImage(S.near, 0, S.ly0, V.W, V.H - S.ly0); }
    ctx.globalAlpha = 1;
    ctx.restore();
  };
})();
