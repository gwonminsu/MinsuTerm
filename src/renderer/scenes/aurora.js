'use strict';
/*
 * 오로라 (dark mode; by day 채운, scenes/day/aurora.js): a strong display over the far snowy ridge and the spruce line.
 * The lights are curtains: sheets of light hanging along the earth's field lines, their lower edge about 100 km up
 * and sharp, their light fading upward. Each curtain runs along a wandering line over the ground and is drawn as seen
 * from it: far parts sink toward the horizon (the earth curves away) and grow short, near parts stand high and tall.
 * Where a curtain folds back on itself or runs away from the eye, the sheet is seen edge-on and its light piles up in a
 * bright fold. Through each curtain run fine rays (along the field, so they lean together toward the magnetic zenith
 * above the picture), brightening and dimming, drifting along it.
 * The colours are the real emissions, not the theme's accent: oxygen's green (557.7 nm) in the bright lower part,
 * paler at the foot where it is strongest; oxygen's red (630 nm) high above in a smooth crimson glow (that light
 * lingers for minutes, so it never flickers) that grows with the display; and in the strongest moments a pink-magenta
 * fringe along the lower edge (nitrogen, lit by the faster electrons that get deeper). A far quiet arc glows low over
 * the ridge; the main band sweeps across the middle, folds form and slowly unfold, waves run along it; every minute or
 * so a brightening surge swells up and travels along it, and now and then a fast ripple of small curls races along
 * it. A near curtain comes and goes high up. The stars show through the light; the snow on the ridge takes on its
 * glow, brighter under the brightest part.
 * Drawn: the curtains each frame into a canvas about 340 pixels across (strips of light, added up; where folds stack
 * layer on layer each column's sum is eased under a ceiling, so a fold glows instead of clipping to white), scaled up
 * with smoothing; a smaller copy of it, scaled up, is the soft glow round the curtains and the light on the snow. The
 * stars, ridge and trees are drawn once per size (the stars, ridge and spruces from the night scene's own random
 * numbers, so the place is the one it always was).
 */
(function () {
  const K = window.SceneKit;
  window.BG_EXT = window.BG_EXT || {};
  window.BG_PV_STILL = window.BG_PV_STILL || {};
  const TAU = Math.PI * 2, RE = 6371; // the earth's radius (km)
  const sm = (e0, e1, x) => { let k = (x - e0) / (e1 - e0); k = k < 0 ? 0 : k > 1 ? 1 : k; return k * k * (3 - 2 * k); };
  const hash = (k) => { const v = Math.sin(k * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

  /** Smooth value noise along one axis, 0..1 (one long table, read with an offset for each use). */
  const NT = 8192, TAB = new Float32Array(NT);
  { const R = K.rng(5573); for (let i = 0; i < NT; i++) TAB[i] = R(); }
  const nz = (x) => { const i = Math.floor(x), f = x - i, a = TAB[i & (NT - 1)]; return a + (TAB[(i + 1) & (NT - 1)] - a) * f * f * (3 - 2 * f); };

  /* ---------- the light of one strip of curtain, made once: v is 0 at the strip's foot, 1 at its top ---------- */

  function sprite(key, w, h, fn) {
    if (K.cache.has(key)) return K.cache.get(key);
    const c = K.mk(w, h), x = c.getContext('2d'), img = x.createImageData(w, h), d = img.data;
    for (let j = 0; j < h; j++) {
      const [r, g, b, a] = fn(1 - (j + 0.5) / h);
      for (let i = 0; i < w; i++) {
        const q = ((i + 0.5) / w) * 2 - 1, o = (j * w + i) * 4;
        d[o] = r; d[o + 1] = g; d[o + 2] = b; d[o + 3] = Math.round(Math.max(0, Math.min(1, a * Math.exp(-q * q * 2.4))) * 255);
      }
    }
    x.putImageData(img, 0, 0);
    K.cache.set(key, c);
    return c;
  }
  const mixc = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  /** Oxygen green: paler yellow-green at the sharp foot where it is strongest, green up the curtain, fading. */
  const greenSpr = () => sprite('aurG', 6, 160, (v) => {
    const a = sm(0, 0.028, v) * (0.16 + 0.84 * Math.exp(-v / 0.2)) * (1 - sm(0.45, 1, v));
    const c = v < 0.12 ? mixc([160, 255, 166], [112, 255, 150], v / 0.12) : mixc([112, 255, 150], [64, 214, 130], Math.min(1, (v - 0.12) / 0.6));
    return [c[0], c[1], c[2], a];
  });
  /** Oxygen red, high up: a soft crimson band, a little purpler at the very top. */
  const redSpr = () => sprite('aurR', 6, 96, (v) => [235 - 60 * v, 34 + 6 * v, 52 + 60 * v, sm(0, 0.38, v) * (1 - sm(0.42, 1, v))]);
  /** The nitrogen fringe: a thin pink-magenta line under the foot. */
  const pinkSpr = () => sprite('aurP', 6, 24, (v) => [255, 84, 196, Math.exp(-(((v - 0.55) / 0.26) ** 2))]);

  /* ---------- the curtains ----------
   * In km over the ground: s runs along the curtain, X across the view, Z away from the eye (north). Meanders bend the
   * line toward and away from the eye; folds swing it sideways and back (a loop where it doubles back on itself) and
   * grow and shrink. a0: the lower edge's height; hg: the green part's height (rays reach higher); hr: the red glow's. */
  const CURTAINS = [
    { // a far quiet arc, low over the ridge
      s0: -1700, s1: 1700, z: 480, zs: 0.03, mean: [[50, 1700, 0.006, 1.1]], fold: [[26, 520, 0.012, 0.4, 0.013]],
      a0: 106, hg: [60, 45], hr: 120, g: 1, red: 0.45, pink: 0, vr: 2.5, seed: 11, rays: 0.6,
    },
    { // the main band: far and low on the left, sweeping up to the right as it comes nearer, folding as it goes
      s0: -1300, s1: 1100, z: 300, zs: -0.2, mean: [[70, 1300, 0.011, 0.3], [34, 470, -0.017, 2.2]], fold: [[80, 420, 0.021, 1.7, 0.017], [18, 170, -0.05, 0.6, 0.031]],
      a0: 104, hg: [70, 110], hr: 170, g: 1, red: 1, pink: 1, vr: 4, seed: 23, rays: 1, surge: 1,
    },
    { // a near curtain overhead that comes and goes, its rays running off the top
      s0: -700, s1: 260, z: 175, zs: 0.08, mean: [[30, 600, 0.014, 4.1]], fold: [[44, 300, -0.03, 2.9, 0.022]],
      a0: 108, hg: [60, 120], hr: 160, g: 0.75, red: 0.6, pink: 0.5, vr: 6, seed: 37, rays: 1, comes: 1,
    },
  ];

  const MAXN = 6000;
  const BS = new Float32Array(MAXN), BX = new Float32Array(MAXN), BZ = new Float32Array(MAXN), BA = new Float32Array(MAXN);
  const DX = new Float32Array(MAXN), DY = new Float32Array(MAXN), DL = new Float32Array(MAXN), DW = new Float32Array(MAXN), DK = new Float32Array(MAXN);
  const DG = new Float32Array(MAXN), DH = new Float32Array(MAXN), DP = new Float32Array(MAXN), DR = new Float32Array(MAXN), DRW = new Float32Array(MAXN), DRH = new Float32Array(MAXN);

  /** How lively the sky is now (about 0.5 – 1): slow swells over minutes. */
  function activity(ts) {
    return 0.74 + 0.16 * Math.sin((TAU * ts) / 170) + 0.1 * Math.sin((TAU * ts) / 61 + 1.3);
  }
  /** A surge: every minute or so, a brightening that swells up on the main band and travels along half its length in
   *  some 40 s, then dies down. [where (0..1 along it), how strong] */
  function surge(ts) {
    const P = 70, k = Math.floor(ts / P), t0 = k * P + hash(k) * 26, p = (ts - t0) / 40;
    if (p < 0 || p > 1) return null;
    const mid = 0.25 + 0.5 * hash(k + 11), dir = hash(k + 7) < 0.5 ? 1 : -1;
    return [mid + dir * 0.25 * (2 * p - 1), Math.sin(Math.PI * p) ** 1.6 * (0.75 + 0.5 * hash(k + 3))];
  }
  /** A fast ripple: every 25 s or so, small curls race along the main band for a few seconds. [where, how strong, phase] */
  function ripple(ts) {
    const P = 27, k = Math.floor(ts / P), t0 = k * P + hash(k + 50) * 16, p = (ts - t0) / 4;
    if (p < 0 || p > 1) return null;
    return [hash(k + 51) < 0.5 ? p : 1 - p, Math.sin(Math.PI * p), ts];
  }

  function build(bg, V) {
    const { W, H, pv } = V, q = bg.dpr || 1;
    const S = { yH: H * 0.845, F: 0.6 * Math.min(H, W * 0.8) };
    S.VY = S.yH - 4.2 * S.F; // where the rays point (the magnetic zenith, far above the picture)
    // the curtains' canvas: some 340 pixels across, a third of the size in a usual window (full size in a preview, which is tiny)
    S.f = pv ? 1 : Math.max(2, Math.min(6, W / 340));
    S.LW = Math.ceil(W / S.f) + 1; S.LH = Math.ceil((S.yH + H * 0.02) / S.f) + 1;
    S.low = K.mk(S.LW, S.LH); S.lx = S.low.getContext('2d');
    S.colG = new Float32Array(S.LW); S.colR = new Float32Array(S.LW); // the light summed down each column of it
    // and smaller still: the glow round them, and the light they throw on the snow
    S.MW = Math.max(4, Math.ceil(S.LW / 6)); S.MH = Math.max(4, Math.ceil(S.LH / 6));
    S.mid = K.mk(S.MW, S.MH); S.mx = S.mid.getContext('2d');
    S.row = K.mk(S.MW, 1); S.rx = S.row.getContext('2d');
    S.snow = K.mk(S.MW, 24); S.nx = S.snow.getContext('2d');
    S.fall = K.mk(1, 24); { const x = S.fall.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 24); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.35, 'rgba(0,0,0,0.55)'); g.addColorStop(1, 'rgba(0,0,0,0.12)'); x.fillStyle = g; x.fillRect(0, 0, 1, 24); }

    // the stars: the night scene's own (same random numbers), and a few brighter ones that twinkle
    {
      const [sky, x] = K.layer(W, H * 0.86, q);
      let seed = 4111;
      const R = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
      for (let i = 0, n = Math.round((W * H) / 2600); i < n; i++) {
        const y = R() ** 1.4 * H * 0.8, r = (0.35 + R() * 0.75) * (pv ? 0.6 : 1);
        x.fillStyle = `rgba(228,234,255,${(0.1 + R() * 0.45).toFixed(3)})`;
        x.beginPath(); x.arc(R() * W, y, r, 0, TAU); x.fill();
      }
      S.sky = sky;
      const R2 = K.rng(811), tw = [];
      for (let i = 0, n = pv ? 4 : Math.round(Math.min(40, (W * H) / 30000)); i < n; i++) tw.push({ x: R2() * W, y: R2() ** 1.3 * H * 0.72, r: (0.8 + R2() * 0.7) * (pv ? 0.6 : 1), a: 0.5 + R2() * 0.4, ph: R2() * TAU, f: 0.05 + R2() * 0.08 });
      S.tw = tw;
    }

    // the land: the night scene's far ridge and spruce line (arcticNight 'land', the same random numbers in the same
    // order), in two layers so the aurora's light can fall on the snow and not on the trees
    {
      const w = W, h = H;
      let seed = 4127;
      const R = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
      const sc = Math.max(0.3, Math.min(1, h / 700)), ridge = [];
      for (let px = -10, y = h * 0.8; px <= w + 10; px += 14 * sc) { y += (R() - 0.5) * 16 * sc; y = Math.max(h * 0.7, Math.min(h * 0.86, y)); ridge.push([px, y]); }
      const y0 = Math.floor(h * 0.7) - 2;
      const path = new Path2D();
      path.moveTo(-10, h + 2); for (const [px, py] of ridge) path.lineTo(px, py); path.lineTo(w + 10, h + 2); path.closePath();
      const [rl, rx] = K.layer(w, h - y0, q);
      rx.translate(0, -y0);
      const rg = rx.createLinearGradient(0, h * 0.7, 0, h);
      rg.addColorStop(0, '#1d2740'); rg.addColorStop(1, '#0c1120');
      rx.fillStyle = rg; rx.fill(path);
      rx.strokeStyle = 'rgba(150,190,220,0.22)'; rx.lineWidth = 1; rx.lineJoin = 'miter';
      rx.beginPath(); ridge.forEach(([px, py], i) => (i ? rx.lineTo(px, py) : rx.moveTo(px, py))); rx.stroke();
      const [tl, tx] = K.layer(w, h - y0, q);
      tx.translate(0, -y0);
      tx.fillStyle = '#04070d';
      tx.fillRect(0, h * 0.95, w, h * 0.05 + 2);
      for (let px = -8; px < w + 8; px += (6 + R() * 10) * sc) {
        const th = (h * 0.06 + R() * h * 0.09) * (0.6 + 0.4 * sc), base = h * (0.955 + R() * 0.02), tw = th * 0.32;
        tx.beginPath();
        tx.moveTo(px, base - th);
        for (let k = 0; k <= 4; k++) { const yy = base - th + (th * (k + 1)) / 5, ww = tw * (0.3 + 0.7 * ((k + 1) / 5)); tx.lineTo(px + ww, yy); tx.lineTo(px + ww * 0.45, yy - th * 0.04); }
        for (let k = 4; k >= 0; k--) { const yy = base - th + (th * (k + 1)) / 5, ww = tw * (0.3 + 0.7 * ((k + 1) / 5)); tx.lineTo(px - ww * 0.45, yy - th * 0.04); tx.lineTo(px - ww, yy); }
        tx.closePath(); tx.fill();
      }
      Object.assign(S, { y0, ridge: rl, trees: tl, ridgePath: path, ridgeTop: h * 0.7 });
    }
    return S;
  }

  /** One curtain into the small canvas: its line worked out step by step, then a strip of light at every step. */
  function curtain(c, S, V, ts, act) {
    const { W } = V, { F, yH, f, lx, VY } = S, cx = W / 2;
    let gain = c.g * act;
    if (c.comes) gain *= sm(0.32, 0.7, nz(ts / 45 + c.seed * 13)); // the near curtain: here for a while, then gone
    if (gain < 0.01) return;
    const sg = c.surge ? surge(ts) : null, rp = c.surge ? ripple(ts) : null, span = c.s1 - c.s0;
    const zDrift = 30 * Math.sin(ts * 0.009 + c.seed); // the whole band slowly moves toward and away from the eye
    // 1. the line over the ground: X, Z for each step (steps about one small pixel apart where it crosses the view)
    let n = 0;
    for (let s = c.s0; s <= c.s1 && n < MAXN;) {
      let X = s, Z = c.z + zDrift + c.zs * s;
      for (const [A, L, w, ph] of c.mean) Z += A * Math.sin((TAU * s) / L + w * ts + ph);
      for (const [A, L, w, ph, am] of c.fold) { // a fold: the line swings sideways and back, a loop when it is deep
        const a = A * (0.5 + 0.5 * Math.sin(ts * am + ph * 3)), th = (TAU * s) / L + w * ts + ph;
        X += a * Math.sin(th); Z += a * 0.4 * Math.cos(th);
      }
      X += 1.5 * Math.sin((TAU * s) / 70 - ts * 1.2 + c.seed); // small waves running along it
      if (rp) { // the fast ripple: small curls racing along
        const at = c.s0 + span * rp[0], e = Math.exp(-(((s - at) / 140) ** 2)) * rp[1];
        if (e > 0.01) X += 9 * e * Math.sin((TAU * s) / 42 - rp[2] * 9);
      }
      if (Z < 90) Z = 90;
      BS[n] = s; BX[n] = cx + (F * X) / Z; BZ[n] = Z; BA[n] = c.a0 + 5 * Math.sin(s / 61 + ts * 0.3 + c.seed); n++;
      const sx = BX[n - 1];
      s += Math.max(0.4, (f * Z) / F) * (sx < -W * 0.25 || sx > W * 1.25 ? 5 : 1.2);
    }
    // 2. its light, worked out for each step
    const GM = 2.2, sb = sg ? c.s0 + span * sg[0] : 0, sd = c.seed * 97;
    const colG = S.colG, colR = S.colR, LW = S.LW;
    colG.fill(0); colR.fill(0);
    let m = 0;
    for (let i = 1; i < n - 1; i++) {
      const sx = BX[i];
      if (sx < -30 || sx > W + 30) continue;
      const s = BS[i], Z = BZ[i], drop = (Z * Z) / (2 * RE), alt = BA[i] - drop;
      const sy = yH - (F * alt) / Z;
      if (sy < -20) continue;
      const k = F / Z / f; // small pixels per km at this distance
      // seen edge-on (where it runs away from the eye, or folds back) the sheet's light piles up: the steps crowd
      // together, each keeping its share (up to GM times as bright as the sheet seen face-on)
      const dx = Math.abs(BX[i + 1] - BX[i - 1]) * 0.5 / f, dref = (BS[i + 1] - BS[i - 1]) * 0.5 * k;
      // the curtain's light here: fading at its ends, in big patches that drift, rays, and the surge
      const env = sm(c.s0, c.s0 + 240, s) * sm(c.s1, c.s1 - 240, s);
      const patch = 0.65 + 0.35 * nz(s / 230 - ts * 0.05 + sd);
      const r1 = nz(s / 4.2 - ts * c.vr / 4.2 + sd + 300), r2 = nz(s / 13 + ts * c.vr * 0.3 / 13 + sd + 900);
      const rays = 1 - c.rays + c.rays * (0.5 + 0.95 * (0.6 * r1 * r1 + 0.4 * r2 ** 1.3));
      const flick = 0.78 + 0.22 * nz(s / 34 + ts * 0.6 + sd + 1700);
      const sgk = sg ? 1 + 1.4 * sg[1] * Math.exp(-(((s - sb) / 380) ** 2)) : 1;
      const el = alt / Z, ext = 0.3 + 0.7 * sm(0.02, 0.32, el); // dimmer through the thick air low down
      const I0 = gain * env * patch * rays * flick * sgk * ext, I = 1.05 * (1 - Math.exp(-I0 / 1.05)); // (a soft knee)
      if (I < 0.004) continue;
      const x = sx / f, wd = Math.max(dx, 1) * 2.6; // (wide and overlapping: thin strips side by side beat into moire)
      // green: its height follows the rays (the bright ones reach higher)
      const hg = c.hg[0] + c.hg[1] * (0.35 * r1 + 0.65 * nz(s / 9 - ts * c.vr / 9 + sd + 2600)) * (0.8 + 0.3 * sgk);
      const ag = Math.min(1, ((I * Math.min(GM * dx, dref)) / Math.max(dx, 1)) * 0.62);
      // the pink fringe under the foot, in the strongest moments
      let ap = 0;
      if (c.pink) {
        const pk = c.pink * sm(0.85, 1.25, act * sgk * (0.7 + 0.5 * nz(s / 90 - ts * 0.07 + sd + 4100)));
        if (pk > 0.01) ap = Math.min(1, ((I * Math.min(1.1 * dx, dref)) / Math.max(dx, 1)) * 0.34 * pk);
      }
      // red, high up: smooth (its light lingers), so drawn every fourth step, wider
      let ar = 0, wr = 0;
      if (i % 4 === 0) {
        const red = c.red * gain * env * (0.4 + 0.6 * nz(s / 160 + ts * 0.015 + sd + 5200)) * Math.min(1.3, act ** 2.5) * ext * 0.8;
        const j = i + 3 < n ? i + 3 : n - 1, dx4 = Math.abs(BX[j] - BX[i - 1]) / f, dref4 = (BS[j] - BS[i - 1]) * k;
        wr = Math.max(dx4, 1) * 4; ar = Math.min(1, ((red * Math.min(1.2 * dx4, dref4)) / Math.max(dx4, 1)) * 0.19);
        if (ar > 0.004) for (let q = Math.max(0, Math.floor(x - wr / 2)), q1 = Math.min(LW - 1, Math.floor(x + wr / 2)); q <= q1; q++) colR[q] += ar * 0.55;
        else ar = 0;
      }
      for (let q = Math.max(0, Math.floor(x - wd / 2)), q1 = Math.min(LW - 1, Math.floor(x + wd / 2)); q <= q1; q++) colG[q] += ag * 0.55;
      DX[m] = x; DY[m] = sy / f; DL[m] = (cx - sx) / (sy - VY); DW[m] = wd; DK[m] = k;
      DG[m] = ag; DH[m] = hg * k; DP[m] = ap; DR[m] = ar; DRW[m] = wr; DRH[m] = c.hr * k; m++;
    }
    // 3. where folds pile layer on layer, the light is held short of white: a soft limit on each column's sum
    for (let q = 0; q < LW; q++) { colG[q] = soft(colG[q], 0.75, 1.3); colR[q] = soft(colR[q], 0.3, 0.55); }
    // 4. the strips: each leans along the field (toward the magnetic zenith), its foot on the curtain's lower edge
    const G = greenSpr(), Rs = redSpr(), P = pinkSpr();
    for (let i = 0; i < m; i++) {
      const x = DX[i], q = Math.max(0, Math.min(LW - 1, Math.round(x))), wd = DW[i], Lg = DH[i];
      lx.setTransform(1, 0, -DL[i], 1, x, DY[i]);
      const g = colG[q];
      lx.globalAlpha = DG[i] * g; lx.drawImage(G, -wd / 2, -Lg, wd, Lg);
      if (DP[i]) { lx.globalAlpha = DP[i] * g; lx.drawImage(P, -wd / 2, -4 * DK[i], wd, 11 * DK[i]); }
      if (DR[i]) {
        const wr = DRW[i], y1 = Lg * 0.45, y2 = Lg + DRH[i];
        lx.globalAlpha = DR[i] * colR[q]; lx.drawImage(Rs, -wr / 2, -y2, wr, y2 - y1);
      }
    }
  }

  /** The factor that holds a column's summed light v under a soft ceiling: unchanged up to b0, then easing toward top. */
  function soft(v, b0, top) {
    if (v <= b0) return 1;
    return (b0 + (top - b0) * (1 - Math.exp(-(v - b0) / (top - b0)))) / v;
  }

  function drawCurtains(S, V, ts) {
    const { lx } = S, act = activity(ts);
    lx.setTransform(1, 0, 0, 1, 0, 0); lx.globalAlpha = 1;
    lx.globalCompositeOperation = 'source-over'; lx.clearRect(0, 0, S.LW, S.LH);
    lx.globalCompositeOperation = 'lighter'; lx.imageSmoothingEnabled = true;
    for (const c of CURTAINS) curtain(c, S, V, ts, act);
    lx.setTransform(1, 0, 0, 1, 0, 0); lx.globalAlpha = 1; lx.globalCompositeOperation = 'source-over';
    // the small copy: the glow, and (squeezed to one row) how much light falls on the land under each part of the sky
    const { mx, rx } = S;
    mx.clearRect(0, 0, S.MW, S.MH); mx.imageSmoothingEnabled = true; mx.imageSmoothingQuality = 'high';
    mx.drawImage(S.low, 0, 0, S.MW, S.MH);
    rx.clearRect(0, 0, S.MW, 1); rx.imageSmoothingEnabled = true; rx.imageSmoothingQuality = 'high';
    rx.drawImage(S.mid, 0, 0, S.MW, S.MH, 0, 0, S.MW, 1);
    const { nx } = S; // the snow's light: brightest near the crest, fading down the slope
    nx.globalCompositeOperation = 'source-over'; nx.clearRect(0, 0, S.MW, 24); nx.imageSmoothingEnabled = true;
    nx.drawImage(S.row, 0, 0, S.MW, 24);
    nx.globalCompositeOperation = 'lighter'; nx.drawImage(S.row, 0, 0, S.MW, 24); // (twice: snow gives back most of the light)
    nx.globalCompositeOperation = 'destination-in'; nx.drawImage(S.fall, 0, 0, S.MW, 24);
  }

  window.BG_EXT.aurora = function (bg, ctx, w, h, t) {
    const V = K.view(w, h, 0.62, 1.7), { W, H } = V;
    const S = K.scene(bg, V, () => build(bg, V));
    let st = bg.st;
    if (!st || st.kind !== 'aurora' || st.key !== S.key) st = bg.st = { kind: 'aurora', key: S.key, t0: (st && st.kind === 'aurora' ? st.t0 : Math.random() * 3000) };
    const ts = st.t0 + t / 30; // seconds (the background runs at about 30 frames a second)
    drawCurtains(S, V, ts);
    ctx.save(); ctx.translate(0, -V.oy);
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    // 1. the stars, the brightest twinkling
    ctx.drawImage(S.sky, 0, 0, W, H * 0.86);
    ctx.fillStyle = '#eef2ff';
    for (const s of S.tw) {
      ctx.globalAlpha = s.a * (0.6 + 0.4 * Math.sin(t * s.f + s.ph) * Math.sin(t * s.f * 1.7 + s.ph * 2));
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, TAU); ctx.fill();
    }
    // 2. the lights, over the stars: the soft glow round them, then the curtains
    ctx.globalCompositeOperation = 'lighter';
    const lh = S.LH * S.f;
    ctx.globalAlpha = 0.55; ctx.drawImage(S.mid, 0, 0, S.LW * S.f, lh);
    ctx.globalAlpha = 1; ctx.drawImage(S.low, 0, 0, S.LW * S.f, lh);
    // 3. the land in front; its snow takes the light of the sky above it
    ctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(S.ridge, 0, S.y0, W, H - S.y0);
    ctx.save(); ctx.clip(S.ridgePath);
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 1;
    ctx.drawImage(S.snow, 0, S.ridgeTop - 4, W, H - S.ridgeTop + 4);
    ctx.restore();
    ctx.drawImage(S.trees, 0, S.y0, W, H - S.y0);
    ctx.restore();
  };

  /** The picker's still: a moment when the main band is bright and folded, with its fringe. */
  window.BG_PV_STILL.aurora = (bg) => {
    const st = bg.st;
    if (!st || st.kind !== 'aurora') return 0;
    st.t0 = 1444 - (bg.t + 1) / 30;
    return 1;
  };
})();
