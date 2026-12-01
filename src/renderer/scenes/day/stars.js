'use strict';
/* global DAY */
/*
 * 맑은 하늘 (별밤 by day): the same sky as 별밤, by day, and only sky. Where the stars drift slowly left by night, a field
 * of fair-weather cumulus drifts left by day, seen as it is: every cloud's flat base at the same height (about 1.25 km),
 * so in perspective the near ones hang high in the view, big, and the far ones crowd down toward the horizon, small,
 * flat, side on, fading into its whitish haze (the air between). Drawn from photographs of fair-weather cumulus: drawn
 * out by the wind into irregular heaps, one soft body white on top greying down to a flat, slightly wavering base, the
 * upwind end torn, fragments hanging beside the big ones; in groups and rows with clear sky between.
 * Near ones cross faster than far ones, as the near stars do. The blue deepens upward from the haze; the afternoon sun
 * is off to the right, low enough to light the clouds from the side, so the sky is brightest on that side, bluest up
 * on the left. The moon hangs where 별밤 keeps it: a fat crescent lit from the right (toward the sun), pale and a
 * little transparent. Now and then a flock of birds crosses, and a buzzard rides a thermal: it glides in, circles a
 * while (drifting with the wind, climbing, banking round), then sets its wings and glides away.
 * The sky and the moon are drawn once per size, each cloud once (a few at a time, between frames) and again only
 * when it comes round with a new shape; per frame they are blitted and the birds stroked. A resize keeps the clouds.
 */
(() => {
  const TAU = Math.PI * 2, RND = Math.random;
  const sm = (e0, e1, x) => { let k = (x - e0) / (e1 - e0); k = k < 0 ? 0 : k > 1 ? 1 : k; return k * k * (3 - 2 * k); };
  const rr = (a, b) => a + (b - a) * RND();
  const mix = (a, b, t) => [0, 1, 2].map((i) => Math.round(a[i] + (b[i] - a[i]) * t));

  /* ---------- the view ---------- */

  // looking out level toward the horizon (just under the bottom edge) and up; F: the focal length in CSS pixels
  const view = (w, h) => ({ F: Math.max(w * 0.7, h * 1.1), hz: h * 1.01 });
  const HAZE = [221, 231, 240];

  /* ---------- the sky ---------- */

  /** The clear sky by elevation: whitish haze at the horizon, deepening blue upward; brighter toward the sun. */
  function buildSky(w, h, V) {
    const L = DAY.layer(w, h), x = L.x;
    const g = x.createLinearGradient(0, 0, 0, h);
    for (let i = 0; i <= 12; i++) {
      const y = (i / 12) * h, e = Math.atan2(V.hz - y, V.F), t = 1 - Math.exp(-e / 0.24);
      const c = mix(HAZE, [30, 86, 172], t);
      g.addColorStop(i / 12, 'rgb(' + c[0] + ',' + c[1] + ',' + c[2] + ')');
    }
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    // brighter and paler toward the sun, off to the right and fairly low (the light the air scatters forward)
    const s = x.createRadialGradient(w * 1.28, h * 0.5, 0, w * 1.28, h * 0.5, Math.hypot(w, h) * 0.9);
    s.addColorStop(0, 'rgba(250,250,246,0.75)'); s.addColorStop(0.32, 'rgba(232,240,250,0.32)'); s.addColorStop(1, 'rgba(214,228,246,0)');
    x.fillStyle = s; x.fillRect(0, 0, w, h);
    // deepest up on the left, a quarter of the sky from the sun
    const q = x.createRadialGradient(w * 0.02, -h * 0.15, 0, w * 0.02, -h * 0.15, Math.hypot(w, h) * 0.62);
    q.addColorStop(0, 'rgba(26,78,170,0.38)'); q.addColorStop(1, 'rgba(26,78,170,0)');
    x.fillStyle = q; x.fillRect(0, 0, w, h);
    return L;
  }

  /* ---------- the moon ---------- */

  // the seas on the near side (x right/east, y up, in moon radii) and a few bright craters
  const MARIA = [[0.67, 0.3, 0.1, 0.13], [0.57, -0.12, 0.13, 0.14], [0.37, -0.33, 0.09, 0.09], [0.38, 0.1, 0.17, 0.15], [0.24, 0.42, 0.14, 0.13],
    [0.05, 0.27, 0.08, 0.06], [-0.26, 0.5, 0.25, 0.2], [0.05, 0.74, 0.3, 0.05], [-0.6, 0.15, 0.27, 0.36], [-0.17, -0.38, 0.18, 0.13], [-0.55, -0.38, 0.09, 0.08]];
  const CRATERS = [[-0.12, -0.72, 0.05, 0.5], [-0.3, 0.17, 0.035, 0.35], [0.55, 0.58, 0.03, 0.2], [0.8, -0.35, 0.03, 0.2], [0.45, -0.62, 0.035, 0.25]];

  /**
   * The day moon, drawn once (supersampled): a sphere lit from the sun off to the right (fat crescent, about a third lit),
   * bright up to its limb as the moon is (Lommel–Seeliger), its seas darker; drawn as light added to the sky, so its
   * dark part is simply not there and its seas let the blue through.
   */
  function buildMoon(mr, tilt) {
    const S = Math.ceil(mr * 2 + 4), L = DAY.layer(S, S), c = L.c, W = c.width, k = W / S;
    const ss = 3, N = W * ss, R = mr * k * ss, cx = N / 2, a = new Float32Array(N * N);
    const f = 0.34, ph = Math.acos(1 - 2 * f), sx = Math.sin(ph), sz = Math.cos(ph), ct = Math.cos(tilt), st = Math.sin(tilt); // phase angle: f lit
    for (let j = 0; j < N; j++) {
      for (let i = 0; i < N; i++) {
        const u = (i + 0.5 - cx) / R, v = -(j + 0.5 - cx) / R, r2 = u * u + v * v;
        if (r2 >= 1) continue;
        const ur = u * ct + v * st, vr = -u * st + v * ct, z = Math.sqrt(1 - r2); // turned so the lit side faces the sun
        const mu0 = ur * sx + z * sz;
        if (mu0 <= 0) continue;
        let alb = 1;
        for (const [mx, my, rx, ry] of MARIA) { const d = ((u - mx) / rx) ** 2 + ((v - my) / ry) ** 2; if (d < 1.6) alb -= 0.34 * (1 - sm(0.55, 1.6, d)); }
        for (const [mx, my, rc, br] of CRATERS) { const d = Math.hypot(u - mx, v - my) / rc; if (d < 1) alb += br * (1 - d); }
        alb += ((Math.sin(u * 37 + v * 11) * Math.sin(v * 41 - u * 7)) * 0.05); // the highlands' mottling
        const ls = mu0 / (mu0 + z * 0.9 + 0.08), tm = sm(0, 0.12, mu0); // bright to the limb, softly fading at the terminator
        a[j * N + i] = Math.max(0, Math.min(1, alb * ls * 1.55 * tm)) * Math.min(1, (1 - Math.sqrt(r2)) * R * 0.9);
      }
    }
    const img = L.x.createImageData(W, W), D = img.data;
    for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) {
      let s = 0;
      for (let b = 0; b < ss; b++) for (let q = 0; q < ss; q++) s += a[(j * ss + b) * N + i * ss + q];
      s /= ss * ss;
      const o = (j * W + i) * 4;
      D[o] = 252; D[o + 1] = 253; D[o + 2] = 255; D[o + 3] = Math.round(255 * Math.min(1, s * 0.9));
    }
    L.x.putImageData(img, 0, 0);
    return { c, S };
  }

  /* ---------- birds ---------- */

  function flock(d) {
    const { w, h, k } = d, vee = RND() < 0.5, dir = RND() < 0.5 ? 1 : -1;
    const n = vee ? 7 + ((RND() * 7) | 0) : 5 + ((RND() * 6) | 0), sp = (vee ? 9 : 7) * k, s = (vee ? 4.4 : 3) * k;
    const birds = [];
    for (let i = 0; i < n; i++) {
      let ox, oy;
      if (vee) { const side = i % 2 ? 1 : -1, rank = Math.ceil(i / 2); ox = -rank * sp; oy = side * rank * sp * 0.55 + (RND() - 0.5) * sp * 0.2; } else { ox = -RND() * n * sp * 0.55; oy = (RND() - 0.5) * sp * 3; }
      birds.push({ ox, oy, ph: RND() * TAU, fr: vee ? rr(0.28, 0.34) : rr(0.5, 0.62), flap: true, s: s * rr(0.88, 1.12), w1: RND() * TAU, w2: RND() * TAU });
    }
    return { birds, vee, dir, span: n * sp + 20 * k, v: (vee ? rr(0.8, 1) : rr(1.1, 1.4)) * k, x: dir > 0 ? -20 * k : w + 20 * k, y: rr(0.3, 0.8) * h, ph: RND() * TAU, vy: rr(-0.06, 0.06) * k };
  }

  function drawFlock(ctx, d, F) {
    const k = d.k, t = d.f;
    ctx.strokeStyle = 'rgba(44,52,64,0.85)'; ctx.lineWidth = Math.max(0.9, 1.1 * k); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath();
    for (const b of F.birds) {
      const x = F.x + b.ox * F.dir + Math.sin(t * 0.021 + b.w1) * 1.4 * k, y = F.y + b.oy + Math.sin(t * 0.027 + b.w2) * 1.2 * k;
      const a = Math.sin(b.ph), s = b.s, tipY = y - s * 0.5 * a - s * 0.05, elY = y - s * 0.32 - s * 0.22 * a;
      ctx.moveTo(x - s, tipY); ctx.quadraticCurveTo(x - s * 0.45, elY, x, y); ctx.quadraticCurveTo(x + s * 0.45, elY, x + s, tipY);
    }
    ctx.stroke();
  }

  const SLANT = 0.62; // a level circle seen from below at about 40°

  /** A buzzard riding a thermal: glides in, circles (drifting and climbing), glides off. */
  function buzzard(d) {
    const { w, h, k } = d, from = RND() < 0.5 ? -1 : 1;
    const cx = rr(0.2, 0.7) * w, cy = rr(0.35, 0.62) * h, R = rr(26, 40) * k, cw = RND() < 0.5 ? 1 : -1;
    const sx = from < 0 ? -30 * k : w + 30 * k, sy = cy + rr(-0.15, 0.1) * h;
    return { st: 'in', x: sx, y: sy, cx, cy, R, cw, th: 0, turns: rr(2.5, 4.5), sp: rr(0.85, 1.05) * k, s: rr(8, 10) * k, hd: 0, flap: 0, bank: 0 };
  }

  function stepBuzzard(d, B) {
    const k = d.k;
    let vx, vy;
    if (B.st === 'in') { // gliding to the thermal; it joins the circle where its path meets it
      const tx = B.cx - B.R * Math.sign(B.cx - B.x), ty = B.cy, dx = tx - B.x, dy = ty - B.y, dl = Math.hypot(dx, dy);
      vx = (dx / dl) * B.sp; vy = (dy / dl) * B.sp;
      if (dl < B.sp * 2) { B.st = 'circle'; B.th = Math.atan2((B.y - B.cy) / SLANT, B.x - B.cx); B.left = B.turns * TAU; }
    } else if (B.st === 'circle') { // round and round, the circle seen from below at a slant (an ellipse), drifting downwind and up
      const om = (B.sp / B.R) * B.cw;
      B.th += om; B.left -= Math.abs(om);
      B.cx += 0.06 * k; B.cy -= 0.012 * k; B.s *= 0.99985;
      const nx = B.cx + Math.cos(B.th) * B.R, ny = B.cy + Math.sin(B.th) * B.R * SLANT;
      vx = nx - B.x; vy = ny - B.y;
      B.bank = Math.cos(B.th);
      if (B.left <= 0 && Math.abs(Math.sin(B.th)) < 0.2) { B.st = 'out'; B.ox = vx; B.oy = vy; B.flap = 70; }
    } else { // sets its wings and glides away, a few beats first
      const l = Math.hypot(B.ox, B.oy) || 1;
      vx = (B.ox / l) * B.sp * 1.35; vy = (B.oy / l) * B.sp * 1.35 + 0.05 * k;
      B.bank *= 0.97;
    }
    B.x += vx; B.y += vy;
    if (Math.hypot(vx, vy) > 0.01) { const hd = Math.atan2(vy / SLANT, vx); B.hd += Math.atan2(Math.sin(hd - B.hd), Math.cos(hd - B.hd)) * 0.25; } // (its heading on the level)
    if (B.flap > 0) B.flap--;
    const W = d.w, H = d.h, m = 60 * k;
    return B.st !== 'out' || (B.x > -m && B.x < W + m && B.y > -m && B.y < H + m);
  }

  /** The buzzard from below: broad wings, fingered tips, a short fanned tail; foreshortened as it banks. */
  function drawBuzzard(ctx, d, B) {
    const s = B.s, fl = B.flap > 0 ? Math.sin(B.flap * 0.5) * 0.35 : 0;
    ctx.save();
    ctx.translate(B.x, B.y); ctx.scale(1, SLANT); ctx.rotate(B.hd + Math.PI / 2); // flying level, seen from below at a slant
    ctx.scale(1 - 0.22 * Math.abs(B.bank), 1); // banked round the circle: the span looks shorter
    ctx.fillStyle = 'rgba(54,48,44,0.88)';
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.22); // head
    for (const sd of [1, -1]) {
      const tipY = -s * (0.05 + fl * 0.4);
      ctx.moveTo(0, -s * 0.18);
      ctx.quadraticCurveTo(sd * s * 0.3, -s * 0.2, sd * s * 0.62, tipY - s * 0.04); // leading edge
      ctx.lineTo(sd * s * 0.7, tipY + s * 0.02); // the fingers
      ctx.lineTo(sd * s * 0.62, tipY + s * 0.05); ctx.lineTo(sd * s * 0.68, tipY + s * 0.09);
      ctx.lineTo(sd * s * 0.58, tipY + s * 0.11);
      ctx.quadraticCurveTo(sd * s * 0.3, s * 0.14, sd * s * 0.06, s * 0.12); // trailing edge
      ctx.lineTo(0, s * 0.1);
    }
    ctx.fill();
    ctx.beginPath(); // body and tail
    ctx.ellipse(0, -s * 0.02, s * 0.06, s * 0.2, 0, 0, TAU);
    ctx.moveTo(-s * 0.05, s * 0.14); ctx.lineTo(-s * 0.1, s * 0.36); ctx.quadraticCurveTo(0, s * 0.4, s * 0.1, s * 0.36); ctx.lineTo(s * 0.05, s * 0.14);
    ctx.fill();
    ctx.restore();
  }

  /* ---------- the cloud field ---------- */

  const HB = 1.25; // the cloud base, km above the eye
  const WIND = 0.011 / 30; // km a frame (11 m/s aloft), toward the left
  const SUN = [0.84, -0.42]; // the clouds' light: from the right, a little above
  const drop = (D) => (D * D) / 12742; // the earth's curve: how far down a level plane D km off has fallen
  const DMAX = 36;

  /**
   * A cloud of the field at distance D (km). kind: 'heap' (a fair-weather cumulus, wider than tall, drawn out by the
   * wind, sometimes with a turret or two) or 'rag' (a small torn fragment, the kind that hangs beside a big one or is
   * just forming or dying). Where it is across (X, km) is set by the caller.
   */
  function cloudAt(D, kind = RND() < 0.22 ? 'rag' : 'heap') {
    const rag = kind === 'rag', W = rag ? rr(0.15, 0.5) : 0.5 + 1.6 * RND() ** 1.5; // km across
    const T = rag ? W * rr(0.18, 0.32) : W * rr(0.2, 0.48) + 0.06;
    return { D, X: 0, W, T, kind, seed: (RND() * 1e9) | 0, spr: null, a: 0, job: false };
  }

  const BASE = 0.84; // the base line in the cloud's box: below it, room for the base's soft, wavering edge to fade out
  /** Where cloud c is on screen now: its box (x, y, w, h); its base BASE of the way down. */
  function place(d, c) {
    const { F, hz } = d.V, rho = Math.min(c.W * 0.45, c.D * 0.3);
    const top = hz - ((HB + c.T - drop(c.D)) * F) / (c.D - rho * 0.4);
    const yc = hz - ((HB - drop(c.D)) * F) / c.D; // its base, as it reads: the grey flat bottom (photos show no more)
    const bw = (c.W * F * 1.1) / (c.D - rho * 0.3), bh = Math.max(2, (yc - top) / BASE); // (room under the base for its soft edge)
    return { x: d.w / 2 + (c.X * F) / c.D - bw / 2, y: top, w: bw, h: bh };
  }

  /**
   * The cloud's shape over its box. A heap: a chain of rounded swellings along a flat base, each its own height, the
   * tallest off centre and the whole leaning downwind; its outline pushed in and out by noise so no two are alike. A
   * rag: a few small swellings anyhow, no base.
   */
  function shape(c) {
    const R = DAY.rng(c.seed), s = c.seed % 9973, rag = c.kind === 'rag';
    const base = BASE;
    const n = rag ? 2 + Math.floor(R() * 3) : 3 + Math.floor(R() * 3 + c.W * 1.5), pk = rr2(R, 0.2, 0.8), lean = rr2(R, -0.08, 0.02);
    const blobs = [];
    for (let i = 0; i < n; i++) {
      const f = (i + 0.5) / n, tall = rag ? rr2(R, 0.4, 0.9) : (0.3 + 0.7 * Math.exp(-((f - pk) ** 2) / 0.07)) * rr2(R, 0.7, 1.15);
      const ry = (rag ? 0.3 : 0.5) * tall * base, rx = rr2(R, 0.08, 0.14) * (rag ? 1.3 : 1);
      const cx = 0.17 + 0.66 * f + (R() - 0.5) * 0.06 + lean * (1 - tall), cy = rag ? rr2(R, 0.3, 0.7) : base - ry * 0.55;
      blobs.push([cx, cy, rx, ry]);
    }
    if (!rag) for (let i = 0, m = R() < 0.55 ? 1 + Math.floor(R() * 2) : 0; i < m; i++) { // a turret or two, rising near the top
      const cx = pk + (R() - 0.5) * 0.18, rx = rr2(R, 0.06, 0.1), ry = rx * rr2(R, 1.6, 2.4) * base;
      blobs.push([cx, Math.max(ry * 0.9, base * 0.25), rx, ry]);
    }
    return (u, v) => {
      // the outline wanders: the point is looked up a little aside, by noise
      const wu = u + (DAY.fbm(u * 4, v * 4, s, 3) - 0.5) * 0.12, wv = v + (DAY.fbm(u * 4 + 9, v * 4, s + 5, 3) - 0.5) * 0.12;
      let m = 0;
      for (const [cx, cy, rx, ry] of blobs) { const f = 1 - ((wu - cx) / rx) ** 2 - ((wv - cy) / ry) ** 2; if (f > m) m = f; }
      if (!rag && v > base + 0.05) m *= Math.max(0, 1 - (v - base - 0.05) / 0.04); // (the base itself: drawn flat, wavering a little)
      return Math.min(1, m * 1.6) * sm(0, 0.07, u) * sm(1, 0.93, u) * sm(0, 0.06, v); // (fading out before the box's edges)
    };
  }
  const rr2 = (R, a, b) => a + (b - a) * R();

  /** Draw cloud c (as a job, a few steps a frame): lit from the sun, one soft body, its colours hazed with distance. */
  function render(d, c) {
    const P = place(d, c), fog = 1 - Math.exp(-c.D / 14), rag = c.kind === 'rag';
    const grid = Math.max(24, Math.min(d.pv ? 60 : 180, Math.round(P.w / 1.5)));
    const o = { sun: SUN, lit: mix([255, 255, 252], HAZE, fog * 0.5), shade: mix([132, 145, 168], HAZE, fog * 0.85), grid,
      base: rag ? null : BASE, baseWob: 0.04,
      lobe: Math.max(0.045, Math.min(0.16, 0.08 / c.W)), lobeMix: 0.16, grad: rag ? 0.1 : 0.28, fray: rag ? 0.3 : 0.07, tearSide: rag ? 0.25 : 0.18, thick: rag ? 0.62 : 1 };
    c.job = true;
    const gen = DAY.vaporJob(c.seed, Math.max(4, P.w), Math.max(3, P.h), shape(c), o);
    d.jobs.push({ c, gen, near: P.w });
  }

  /**
   * The field: clouds over the ground under the view, more of them far off (perspective), in groups — a big one with
   * fragments about it, a few heaps in a row — with clear sky between; sorted far first.
   */
  function sow(d) {
    const { F } = d.V, w = d.w, out = [];
    const Dmin = ((HB * F) / (d.V.hz + d.h * 0.12)) * 1.05;
    const dens = d.pv ? 0.06 : 0.07; // groups a km²
    const edges = [Dmin, 2.6, 3.6, 5, 7, 10, 14, 20, 27, DMAX];
    for (let b = 0; b < edges.length - 1; b++) {
      const D0 = edges[b], D1 = edges[b + 1], area = ((w * 1.4) / F) * ((D1 * D1 - D0 * D0) / 2);
      const n = Math.max(b < 3 ? 1 : 0, Math.round(area * dens * (b < 3 ? 1.6 : 1) * rr(0.7, 1.3))); // (near ones a little more often: the upper sky is not left bare)
      for (let i = 0; i < n; i++) {
        const D = Math.sqrt(D0 * D0 + RND() * (D1 * D1 - D0 * D0)), X = ((rr(-0.2, 1.2) - 0.5) * w * D) / F;
        const lead = cloudAt(D, 'heap'); lead.X = X; out.push(lead);
        const more = RND() < 0.4 ? 1 + Math.floor(RND() * 2) : 0; // heaps beside it, in a loose row
        for (let j = 0; j < more; j++) { const c = cloudAt(D * rr(0.94, 1.06), 'heap'); c.X = X + (j % 2 ? -1 : 1) * rr(1, 2.2) * (lead.W + c.W) * 0.5; out.push(c); }
        const bits = Math.floor(RND() * 4); // torn fragments about it
        for (let j = 0; j < bits; j++) { const c = cloudAt(D * rr(0.97, 1.03), 'rag'); c.X = X + rr(-1, 1) * lead.W * 1.1; out.push(c); }
      }
    }
    return out.sort((a, b) => b.D - a.D);
  }

  /* ---------- the scene ---------- */

  function make(w, h, sc, was) {
    const pv = h < 90, k = pv ? 0.4 : Math.max(0.5, Math.min(w, h) / 700);
    const mr = Math.max(4, 15 * (sc || 1)), mx = w * 0.8, my = h * 0.17; // where 별밤 keeps its crescent
    const V = view(w, h);
    const d = { w, h, pv, k, ks: pv ? Math.min(w, h * 1.4) / 735 : k, mx, my, mr, f: 0, V, sky: buildSky(w, h, V), moon: buildMoon(mr, -0.3), flock: null, buzz: null,
      nextFlock: pv ? 1e9 : rr(400, 900), nextBuzz: pv ? 1e9 : rr(150, 400), jobs: [] };
    if (was && was.clouds && !pv) { // a resize: the same clouds, drawn at the new scale until they come round again
      d.clouds = was.clouds; d.jobs = was.jobs || []; d.f = was.f; d.flock = was.flock; d.buzz = was.buzz;
      return d;
    }
    d.clouds = sow(d);
    for (const c of d.clouds) render(d, c);
    // the far, small ones at once (cheap); the near, big ones a few at a time in the frames that follow, fading in
    d.jobs.sort((a, b) => a.near - b.near);
    const t0 = performance.now();
    while (d.jobs.length && (pv || d.jobs[0].near < 90) && performance.now() - t0 < (pv ? 400 : 60)) {
      const j = d.jobs.shift(); let r;
      while (!(r = j.gen.next()).done);
      j.c.spr = r.value; j.c.a = 1; j.c.job = false;
    }
    d.jobs.sort((a, b) => b.near - a.near); // (then the biggest first)
    return d;
  }

  window.BG_DAY.stars = (bg, ctx, w, h) => {
    const d = DAY.state(bg, make);
    d.f++;
    ctx.drawImage(d.sky.c, 0, 0, w, h);
    const M = d.moon;
    ctx.drawImage(M.c, d.mx - M.S / 2, d.my - M.S / 2, M.S, M.S);
    // clouds still being drawn: a few milliseconds a frame
    if (d.jobs.length) {
      const t0 = performance.now();
      while (d.jobs.length && performance.now() - t0 < 4) {
        const j = d.jobs[0], r = j.gen.next();
        if (r.done) { j.c.spr = r.value; j.c.job = false; d.jobs.shift(); }
      }
    }
    const { F } = d.V;
    for (const c of d.clouds) {
      const P = place(d, c);
      if (!d.pv) {
        if (P.x + P.w < -4) { // gone past the left edge: round again from beyond the right one, a new cloud when it is near
          const big = P.w > w * 0.08;
          if (big) Object.assign(c, cloudAt(c.D, c.kind));
          const Q = place(d, c);
          c.X = ((w + 4 + rr(0, 0.25) * w - w / 2 + Q.w / 2) * c.D) / F;
          if (big) { c.spr = null; c.a = 1; render(d, c); }
          continue;
        }
        if (!(c.job && P.x < w + 2)) c.X -= WIND; // (one still being drawn waits beyond the edge)
      }
      if (!c.spr) continue;
      if (c.a < 1) c.a = Math.min(1, c.a + 1 / 45); // (only at the start: the sky fills in)
      if (P.x > w + 2) continue;
      const fog = 1 - Math.exp(-c.D / 14);
      ctx.globalAlpha = c.a * (1 - 0.4 * fog);
      ctx.drawImage(c.spr.c, P.x, P.y, P.w, P.h);
    }
    ctx.globalAlpha = 1;
    // birds now and then, nearer than the clouds
    if (!d.flock && --d.nextFlock <= 0) { d.flock = flock(d); d.nextFlock = rr(1800, 3600); }
    const Fk = d.flock;
    if (Fk) {
      Fk.x += Fk.dir * Fk.v; Fk.y += Fk.vy + Math.sin(d.f * 0.012 + Fk.ph) * 0.05 * d.k;
      for (const b of Fk.birds) b.ph += b.flap ? b.fr : b.fr * 0.25;
      if (!Fk.vee) for (const b of Fk.birds) if (RND() < 0.012) b.flap = !b.flap; // small birds: bursts of beats, then a glide
      drawFlock(ctx, d, Fk);
      if ((Fk.dir > 0 && Fk.x - Fk.span > w + 30) || (Fk.dir < 0 && Fk.x + Fk.span < -30)) d.flock = null;
    }
    if (!d.buzz && --d.nextBuzz <= 0) d.buzz = buzzard(d);
    if (d.buzz) {
      if (stepBuzzard(d, d.buzz)) drawBuzzard(ctx, d, d.buzz);
      else { d.buzz = null; d.nextBuzz = rr(2400, 4800); }
    }
  };
})();
