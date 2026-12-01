'use strict';
/* global DAY */
/*
 * 채운 (오로라 by day): the aurora's place in winter daylight, looking toward the sun: a far range of snowy mountains
 * pale in the haze, the night scene's own ridge in front of it (the same line, from the same seed) with a forest
 * thinning toward its rim, and its spruce line along the bottom, dark against the light and loaded with snow.
 * The wind over the ridge raises standing waves: a smooth lens cloud (altocumulus lenticularis) and a thinner one above
 * it hang still near the sun, the air streaming through them (its ripples drift while the lens stays), and patches of
 * small cloudlets form upwind, drift past the sun and evaporate. Near the sun their thin parts shimmer in soft bands of
 * colour (cloud iridescence): light bent round droplets that are all nearly the same size, the colour at each place
 * set by the droplets' size there (small at the edges where they have just formed or are evaporating, larger inside)
 * times its angle from the sun, so the bands follow the cloud's edges, pinks and greens with blue and violet, and slide
 * as the cloud thins and thickens. Thick parts near the sun are grey against the light with a bright rim; far from it
 * the clouds are plain white, lit on their sunward side. The same wind tears a banner of snow off the highest summit,
 * and now and then a spruce branch sheds its load.
 * The colours are worked out once from the physics (Airy's diffraction pattern summed over the spectrum; real, so they
 * do not follow the accent colour). Each cloud is a thickness map (a lens at half size, cloudlets at full size), coloured
 * from it a few times a second and drawn scaled up; a patch is worked out one a frame as the scene starts. The land is
 * drawn once per size.
 */
(() => {
  const K = window.SceneKit;
  const TAU = Math.PI * 2, RND = Math.random;
  const sm = (e0, e1, x) => { let k = (x - e0) / (e1 - e0); k = k < 0 ? 0 : k > 1 ? 1 : k; return k * k * (3 - 2 * k); };
  const rr = (a, b) => a + (b - a) * RND();
  /** A smooth field worked out every st cells and read back in between (bilinear): f(i, j) costs too much to run for every cell. */
  function coarse(gw, gh, st, f) {
    const cw = Math.ceil(gw / st) + 2, ch = Math.ceil(gh / st) + 2, a = new Float32Array(cw * ch);
    for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) a[j * cw + i] = f(i * st, j * st);
    return (i, j) => {
      const x = i / st, y = j / st, xi = x | 0, yi = y | 0, fx = x - xi, fy = y - yi, o = yi * cw + xi, p = a[o] + (a[o + 1] - a[o]) * fx;
      return p + (a[o + cw] + (a[o + cw + 1] - a[o + cw]) * fx - p) * fy;
    };
  }

  /* ---------- the colours of iridescence ---------- */

  let CORONA = null;
  /**
   * The colour diffracted by cloud droplets against p = a·θ/λ (droplet radius times the angle from the sun, over 550 nm):
   * Airy's pattern for droplets of nearly one size (±5 %), summed over the spectrum with the CIE 1931 matching functions
   * (Wyman, Sloan and Shirley's fit), its slow drift to red taken out so the rings sit round white. Low p is the bluish
   * white by the sun, then the vivid first rings; higher up come the pastel pinks and greens of iridescence, fading to
   * white. → N sRGB colours at a cloud's near-white brightness.
   */
  function corona() {
    if (CORONA) return CORONA;
    const j1 = (x) => { // Bessel J1 (Numerical Recipes' rational fit)
      const ax = Math.abs(x);
      if (ax < 8) {
        const y = x * x;
        return (x * (72362614232.0 + y * (-7895059235.0 + y * (242396853.1 + y * (-2972611.439 + y * (15704.48260 + y * -30.16036606))))))
          / (144725228442.0 + y * (2300535178.0 + y * (18583304.74 + y * (99447.43394 + y * (376.9991397 + y)))));
      }
      const z = 8 / ax, y = z * z, xx = ax - 2.356194491;
      const p1 = 1 + y * (0.183105e-2 + y * (-0.3516396496e-4 + y * (0.2457520174e-5 + y * -0.240337019e-6)));
      const p2 = 0.04687499995 + y * (-0.2002690873e-3 + y * (0.8449199096e-5 + y * (-0.88228987e-6 + y * 0.105787412e-6)));
      const v = Math.sqrt(0.636619772 / ax) * (Math.cos(xx) * p1 - z * Math.sin(xx) * p2);
      return x < 0 ? -v : v;
    };
    const lobe = (l, m, s1, s2) => { const t = (l - m) / (l < m ? s1 : s2); return Math.exp(-0.5 * t * t); };
    const cmf = (l) => [1.056 * lobe(l, 599.8, 37.9, 31.0) + 0.362 * lobe(l, 442.0, 16.0, 26.7) - 0.065 * lobe(l, 501.1, 20.4, 26.2),
      0.821 * lobe(l, 568.8, 46.9, 40.5) + 0.286 * lobe(l, 530.9, 16.3, 31.1), 1.217 * lobe(l, 437.0, 11.8, 36.0) + 0.681 * lobe(l, 459.0, 26.0, 13.8)];
    const rgb = ([X, Y, Z]) => [3.2406 * X - 1.5372 * Y - 0.4986 * Z, -0.9689 * X + 1.8758 * Y + 0.0415 * Z, 0.0557 * X - 0.2040 * Y + 1.0570 * Z];
    const enc = (v) => { v = v < 0 ? 0 : v > 1 ? 1 : v; return Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055)); };
    const N = 256, PMAX = 3.6, LS = [], SZ = [];
    for (let l = 390; l <= 700; l += 10) LS.push([l, cmf(l)]);
    for (let k = 0; k < 9; k++) { const s = (k / 8 - 0.5) * 5; SZ.push([1 + 0.05 * s, Math.exp(-0.5 * s * s)]); }
    const W = [0, 0, 0];
    for (const [, c] of LS) for (let j = 0; j < 3; j++) W[j] += c[j];
    const WR = rgb(W), lut = new Uint8Array(N * 3);
    for (let i = 0; i < N; i++) {
      const p = 0.01 + (i / N) * PMAX, X = [0, 0, 0];
      for (const [l, c] of LS) {
        let I = 0, ws = 0;
        for (const [s, wt] of SZ) { const z = (TAU * p * s * 550) / l, v = (2 * j1(z)) / z; I += wt * v * v * s * s; ws += wt; }
        I /= ws * (l / 550) ** 3;
        for (let j = 0; j < 3; j++) X[j] += I * c[j];
      }
      const c = rgb(X).map((v, j) => v / WR[j]), Y = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
      let dv = c.map((v) => v / Y - 1);
      const mag = Math.max(...dv.map(Math.abs)), lim = 0.75; // the vivid first rings softened, the pastel ones kept
      if (mag > lim) dv = dv.map((v) => (v * lim) / mag);
      for (let j = 0; j < 3; j++) lut[i * 3 + j] = enc(0.83 * (1 + dv[j] * 0.78));
    }
    CORONA = { lut, N, PMAX };
    return CORONA;
  }

  /* ---------- the land (the night scene's ridge and spruce line, from its seed) ---------- */

  /** A spruce against the light: a dark, narrow spire of drooping branches, clumps of snow lying on them. */
  function spruce(x, R, px, base, th, tw, k, rim, snow) {
    const n = Math.max(7, Math.round(th / (2.4 * k))), tierH = (th * 0.92) / n;
    const dark = ['#13281f', '#172d24', '#1a3128'][(R() * 3) | 0];
    x.fillStyle = dark;
    x.fillRect(px - Math.max(0.5, tw * 0.05), base - th * 0.3, Math.max(1, tw * 0.1), th * 0.3 + 2);
    const caps = [];
    x.beginPath();
    for (let i = 0; i < n; i++) {
      const f = i / n, y = base - th * 0.05 - th * 0.9 * f, env = (1 - f) ** 0.9 * (f < 0.08 ? 0.8 : 1);
      for (const sd of [-1, 1]) {
        if (f > 0.15 && f < 0.85 && R() < 0.05) continue; // the odd branch broken off
        const hw = tw * env * (0.78 + R() * 0.34) + 0.7 * k, droop = tierH * (0.55 + R() * 0.4) + hw * 0.2, tx = px + sd * hw, ty = y + droop;
        x.moveTo(px, y - tierH * 0.6);
        x.quadraticCurveTo(px + sd * hw * 0.55, y - tierH * 0.3, tx, ty);
        x.lineTo(px + sd * hw * 0.7, ty + tierH * 0.28);
        x.quadraticCurveTo(px + sd * hw * 0.35, y + tierH * 0.45, px, y + tierH * 0.6);
        x.closePath();
        if (R() < snow) for (let c = 0, m = 1 + ((R() * 2.4) | 0); c < m; c++) { const u = 0.15 + R() * 0.75; caps.push([px + sd * hw * u, y - tierH * 0.5 + droop * u * u * 0.9, tierH * (0.32 + R() * 0.3) * (1.1 - u * 0.4), sd * Math.atan2(droop, hw) * 0.8]); }
      }
    }
    x.fill();
    // snow lying in lumps on the branches: the side toward us in the shade (blue-white from the sky), the top in the sun
    const lumps = (dy, sx, sy) => { x.beginPath(); for (const [cx, cy, r, a] of caps) { x.moveTo(cx + Math.cos(a) * r * sx, cy - r * dy + Math.sin(a) * r * sx); x.ellipse(cx, cy - r * dy, r * sx, r * sy, a, 0, TAU); } x.fill(); };
    x.fillStyle = '#b6c5d6'; lumps(0, 1.5, 0.75);
    x.fillStyle = `rgba(244,248,252,${(0.6 + 0.4 * rim).toFixed(3)})`; lumps(0.3, 1.15, 0.42);
  }

  /**
   * The light on the far range (half size, 0 deep shade … 1 full sun): each peak a pyramid whose arêtes run down from its
   * summit, its face turned left in shade, the one toward us a little lighter (the sky's light), the one turned right
   * (toward the sun) lit; gullies scored down each face along its arêtes, and the arêtes themselves jagged.
   */
  function farFaces(w, h, top, ry, low, g, R) {
    const gw = Math.ceil(w / g) + 3, gh = Math.ceil((h * 0.9 - top) / g) + 2, out = new Float32Array(gw * gh);
    const P = new Float32Array(gw), Ps = new Float32Array(gw), n1 = K.fbm(611, 64, 8, 3), n2 = K.fbm(653, 16, 16, 2);
    for (let i = 0; i < gw; i++) P[i] = -ry((i - 1) * g);
    const rad = Math.max(2, Math.round(10 / g));
    for (let i = 0; i < gw; i++) { let s = 0, c = 0; for (let k = Math.max(0, i - rad); k <= Math.min(gw - 1, i + rad); k++) { s += P[k]; c++; } Ps[i] = s / c; }
    // the saddles (low points of the smoothed crest) split it into peaks; each peak's summit is its highest point
    const cut = [0];
    for (let i = 2; i < gw - 2; i++) if (Ps[i] < Ps[i - 1] && Ps[i] <= Ps[i + 1] && i - cut[cut.length - 1] > 8) cut.push(i);
    cut.push(gw - 1);
    const owner = new Int32Array(gw), peaks = [];
    for (let s = 0; s + 1 < cut.length; s++) {
      let ai = cut[s];
      for (let i = cut[s]; i <= cut[s + 1]; i++) if (P[i] > P[ai]) ai = i;
      peaks.push({ ax: (ai - 1) * g, ay: -P[ai], cL: 0.45 + R() * 0.6, cR: 0.45 + R() * 0.6 });
      for (let i = cut[s]; i <= cut[s + 1]; i++) owner[i] = s;
    }
    const top0 = new Float32Array(gw), bot0 = new Float32Array(gw);
    for (let i = 0; i < gw; i++) { top0[i] = ry((i - 1) * g) - 3 * g; bot0[i] = low((i - 1) * g) + 3 * g; } // (above the crest is sky, below the ridge is hidden)
    const wan = coarse(gw, gh, 4, (i, j) => n2(7 + (top + (j - 1) * g) * 0.03, (i - 1) * g * 0.01));
    for (let j = 0; j < gh; j++) {
      const Y = top + (j - 1) * g, rw = (n2(Y * 0.15, 3) - 0.5) * 5, ww = 6 + 12 * Math.min(1, (Y - top) / 40);
      for (const pk of peaks) pk.jag = (n2(pk.ax * 0.02, Y * 0.05) - 0.5) * 7 + (n2(pk.ax * 0.1 + 7, Y * 0.22) - 0.5) * 3.5; // its arêtes jagged
      for (let i = 0; i < gw; i++) {
        if (Y < top0[i] || Y > bot0[i]) continue;
        const X = (i - 1) * g, sh = Math.round(((wan(i, j) - 0.5) * ww + rw) / g); // the valleys wander
        const pk = peaks[owner[Math.max(0, Math.min(gw - 1, i + sh))]], dy = Math.max(0, Y - pk.ay), fl0 = 1 + (0.9 * dy) / (h * 0.12);
        const xl = pk.ax - pk.cL * dy * fl0 + pk.jag, xr = pk.ax + pk.cR * dy * fl0 + pk.jag;
        const fl = 1 - sm(-1.5, 1.5, X - xl), fr = sm(-1.5, 1.5, X - xr), fm = 1 - fl - fr; // left / right / front face
        const dir = (fl * -pk.cL + fr * pk.cR) * fl0, v = n1((X - dir * dy) * 0.045, Y * 0.005), gul = 1 - Math.abs(2 * v - 1);
        const edge = Math.exp(-(((X - xl) / 1.6) ** 2)) + Math.exp(-(((X - xr) / 1.6) ** 2)); // a rocky crest along each arête
        out[j * gw + i] = Math.max(0, fl * 0.14 + fm * 0.34 + fr * 0.8 + (gul - 0.5) * (0.22 + 0.2 * fr) - edge * 0.12 * sm(2, 10, dy));
      }
    }
    const tmp = new Float32Array(gw); // softened across, so a valley between two peaks is a fold, not a cut
    for (let j = 0; j < gh; j++) {
      const r = j * gw;
      for (let i = 0; i < gw; i++) tmp[i] = (out[r + Math.max(0, i - 1)] + 2 * out[r + i] + out[r + Math.min(gw - 1, i + 1)]) / 4;
      out.set(tmp, r);
    }
    return { L: out, gw, gh };
  }

  function buildLand(d) {
    const { w, h, sx, k, pv } = d;
    // the night scene's ridge and trees (arcticNight 'land'), the same random numbers in the same order
    let seed = 4127;
    const R = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const sc = Math.max(0.3, Math.min(1, h / 700)), ridge = [], trees = [];
    for (let px = -10, y = h * 0.8; px <= w + 10; px += 14 * sc) { y += (R() - 0.5) * 16 * sc; y = Math.max(h * 0.7, Math.min(h * 0.86, y)); ridge.push([px, y]); }
    for (let px = -8; px < w + 8; px += (6 + R() * 10) * sc) {
      const th = (h * 0.06 + R() * h * 0.09) * (0.6 + 0.4 * sc), base = h * (0.955 + R() * 0.02);
      trees.push([px, base, th, th * 0.32]);
    }
    const n = 256, Q = DAY.rng(7713), hts = K.ridge(Q, n, 0.6), yb = h * 0.77, amp = h * 0.115;
    const ry = (px) => { const f = Math.max(0, Math.min(n - 1e-6, (px / w) * n)), i = f | 0, t = f - i; return yb - amp * (0.12 + 0.88 * (hts[i] + (hts[i + 1] - hts[i]) * t)); };
    const top = Math.floor(yb - amp - 4), L = DAY.layer(w, h - top), x = L.x;
    x.translate(0, -top);
    const sunNear = (px) => Math.exp(-(((px - sx) / (w * 0.3)) ** 2));
    const rAt = (px) => { const i = Math.max(0, Math.min(ridge.length - 2, Math.floor((px + 10) / (14 * sc)))), t = Math.max(0, Math.min(1, (px - ridge[i][0]) / (ridge[i + 1][0] - ridge[i][0]))); return ridge[i][1] + (ridge[i + 1][1] - ridge[i][1]) * t; };

    // the far range: snow faces in the shade of the low sun behind them, lit on the slopes turned to it, rock on the
    // steepest spurs, all paling into the haze toward the valley; its crest a bright rim against the light
    {
      const g = pv ? 1 : 2, F = farFaces(w, h, top, ry, rAt, g, Q), { L: FL, gw, gh } = F;
      const cv = document.createElement('canvas'); cv.width = gw; cv.height = gh;
      const cx = cv.getContext('2d'), img = cx.createImageData(gw, gh), D = img.data;
      const TY = new Float32Array(gw), BY = new Float32Array(gw), SN = new Float32Array(gw);
      for (let i = 0; i < gw; i++) { const X = (i - 1) * g; TY[i] = ry(X); BY[i] = rAt(X) + 3 * g; SN[i] = sunNear(X); }
      for (let j = 1; j < gh - 1; j++) for (let i = 1; i < gw - 1; i++) {
        const Y = top + (j - 1) * g, o = (j * gw + i) * 4, ty = TY[i];
        if (Y < ty - g * 1.5 || Y > BY[i]) continue;
        const t = Math.max(0, (Y - ty) / amp), lit = FL[j * gw + i] * (0.7 + 0.3 * SN[i]);
        const r = 120 + (252 - 120) * lit, gg = 142 + (250 - 142) * lit, b = 184 + (246 - 184) * lit;
        const hz = Math.min(0.85, 0.12 + 0.55 * sm(0, 1.4, t) + 0.1 * SN[i]);
        D[o] = r + (232 - r) * hz; D[o + 1] = gg + (239 - gg) * hz; D[o + 2] = b + (247 - b) * hz; D[o + 3] = 255;
      }
      cx.putImageData(img, 0, 0);
      x.save();
      x.beginPath(); x.moveTo(-2, h); for (let px = -2; px <= w + 2; px += 2) x.lineTo(px, ry(px)); x.lineTo(w + 2, h); x.closePath(); x.clip();
      x.imageSmoothingEnabled = true; x.drawImage(cv, -g, top - g, gw * g, gh * g);
      x.restore();
      x.lineJoin = 'round'; x.lineWidth = Math.max(0.6, 0.9 * k);
      for (let px = -2; px < w + 2; px += 4) {
        x.strokeStyle = `rgba(255,255,255,${(0.35 + 0.55 * sunNear(px)).toFixed(3)})`;
        x.beginPath(); x.moveTo(px, ry(px)); x.lineTo(px + 2, ry(px + 2)); x.lineTo(px + 4, ry(px + 4)); x.stroke();
      }
    }

    // the ridge (the night scene's line): a hill of spruce forest, blue with distance, snowy clearings, the trees on its
    // crest standing up against the light
    x.save();
    x.beginPath(); x.moveTo(-10, h + 2); for (const [px, py] of ridge) x.lineTo(px, py); x.lineTo(w + 10, h + 2); x.closePath();
    const rg = x.createLinearGradient(0, h * 0.72, 0, h * 0.95);
    rg.addColorStop(0, '#71879e'); rg.addColorStop(1, '#93a7bc');
    x.fillStyle = rg; x.fill();
    x.clip();
    x.restore();
    const sp = [[], [], [], [], [], []]; // small spires in six shades, each shade one path
    const spire = (b, px, y, th) => { const tw = th * 0.26; sp[b].push(px, y, th, tw); };
    for (let i = 0, m = pv ? 80 : Math.round(w * 2.2); i < m; i++) { // the stands: denser and darker down the slope
      const px = Q() * w, dep = Q() ** 0.8, y = rAt(px) + 2 * k + dep * h * 0.13, th = (2.4 + Q() * 3) * k * (0.85 + dep * 0.5);
      spire(Math.min(3, (dep * 3 + Q()) | 0), px, y, th);
    }
    for (let px = -4; px < w + 4; px += (1.6 + Q() * 2.6) * k) spire(4 + (Q() < 0.5 ? 0 : 1), px, rAt(px) + 1.2 * k, (2.6 + Q() * 3.6) * k); // the crest: a saw-edge against the sky
    ['rgba(92,110,128,0.55)', 'rgba(86,104,122,0.65)', 'rgba(82,100,118,0.75)', 'rgba(78,96,114,0.85)', 'rgba(96,114,132,0.95)', 'rgba(100,118,136,0.95)'].forEach((col, b) => {
      const a = sp[b];
      x.fillStyle = col; x.beginPath();
      for (let i = 0; i < a.length; i += 4) { const px = a[i], y = a[i + 1], th = a[i + 2], tw = a[i + 3]; x.moveTo(px, y - th); x.lineTo(px + tw, y); x.lineTo(px - tw, y); x.closePath(); }
      x.fill();
    });
    x.lineWidth = Math.max(0.5, 0.7 * k);
    for (let i = 1; i < ridge.length; i++) { // their tips catch the light: brightest under the sun
      const [x0, y0] = ridge[i - 1], [x1, y1] = ridge[i];
      x.strokeStyle = `rgba(255,253,246,${(0.2 + 0.5 * sunNear((x0 + x1) / 2)).toFixed(3)})`;
      x.beginPath(); x.moveTo(x0, y0 - 2.5 * k); x.lineTo(x1, y1 - 2.5 * k); x.stroke();
    }
    const vh = x.createLinearGradient(0, h * 0.8, 0, h * 0.94); // the cold haze in the valley behind the spruces
    vh.addColorStop(0, 'rgba(224,233,243,0)'); vh.addColorStop(1, 'rgba(224,233,243,0.82)');
    x.fillStyle = vh; x.fillRect(0, h * 0.78, w, h * 0.22);
    // the glare of the low winter sun over the land, strongest under it (only on the land: source-atop)
    x.globalCompositeOperation = 'source-atop';
    const gl = x.createRadialGradient(sx, h * 0.7, 0, sx, h * 0.7, w * 0.42);
    gl.addColorStop(0, 'rgba(255,252,242,0.32)'); gl.addColorStop(1, 'rgba(255,252,242,0)');
    x.fillStyle = gl; x.fillRect(0, top, w, h - top);
    x.globalCompositeOperation = 'source-over';

    // the spruce line along the bottom, on a bank of snow
    const sg = x.createLinearGradient(0, h * 0.94, 0, h);
    sg.addColorStop(0, '#dde6ef'); sg.addColorStop(1, '#c6d3e1');
    x.fillStyle = sg; x.fillRect(0, h * 0.945, w, h * 0.06 + 2);
    for (const [px, base, th, tw] of trees) spruce(x, Q, px, base, th, tw, k, sunNear(px), 0.35 + Q() * 0.5);
    const fr = x.createLinearGradient(0, h * 0.97, 0, h); // the snow in front, in the trees' shade
    fr.addColorStop(0, 'rgba(198,212,228,0)'); fr.addColorStop(1, 'rgba(186,202,220,0.95)');
    x.fillStyle = fr; x.fillRect(0, h * 0.97, w, h * 0.03 + 1);
    let px0 = 0; for (let px = 0; px < w; px += 2) if (ry(px) < ry(px0)) px0 = px; // the highest summit, where the wind tears snow off
    return { c: L.c, y: top, trees, peak: [px0, ry(px0)] };
  }

  /* ---------- the sky ---------- */

  function buildSky(d) {
    const { w, h, sx, sy, U } = d, L = DAY.layer(w, h), x = L.x;
    const g = x.createLinearGradient(0, 0, 0, h * 0.78);
    g.addColorStop(0, '#2a66b6'); g.addColorStop(0.45, '#4a88d0'); g.addColorStop(0.8, '#86b2e0'); g.addColorStop(1, '#bcd4ec');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    // the sky brightens toward the sun (light scattered forward by the air)
    const a = x.createRadialGradient(sx, sy, 0, sx, sy, U * 0.95);
    a.addColorStop(0, 'rgba(255,252,240,0.95)'); a.addColorStop(0.07, 'rgba(250,248,240,0.75)'); a.addColorStop(0.25, 'rgba(225,236,248,0.42)'); a.addColorStop(1, 'rgba(210,228,248,0)');
    x.fillStyle = a; x.fillRect(0, 0, w, h);
    return L;
  }

  /* ---------- the clouds ---------- */

  /**
   * A cloud's thickness, in parts that change at different speeds: env (its outline, fixed), base (0..1, the fixed part
   * of its body), and either a field of cloudlets (idx: whose cell each point lies in, each cell growing and shrinking on
   * its own) or a strip of ripples that drifts through it with the wind (a lens).
   */
  function shape(type, W0, H0, g, seed) {
    const R = DAY.rng(seed), gw = Math.max(4, Math.round(W0 / g)), gh = Math.max(4, Math.round(H0 / g)), n = gw * gh;
    const n1 = K.fbm(seed, 4, 4, 3), n2 = K.fbm(seed + 7, 8, 8, 3);
    const env = new Float32Array(n), base = new Float32Array(n);
    const ox = R() * 4, oy = R() * 4, bend = (R() - 0.5) * 0.35, tilt = (R() - 0.5) * 0.16;
    const c = { type, gw, gh, env, base };
    if (type === 'lens') {
      const plates = 1 + ((R() * 2.2) | 0), pp = R() * TAU;
      const W1 = coarse(gw, gh, 3, (i, j) => n1(ox + ((i + 0.5) / gw) * 3.2, oy + ((j + 0.5) / gh) * 1.6)), W2 = coarse(gw, gh, 2, (i, j) => n2(ox + ((i + 0.5) / gw) * 4.4, oy + ((j + 0.5) / gh) * 2.8));
      for (let j = 0; j < gh; j++) {
        const ny = ((j + 0.5) / gh) * 2 - 1;
        for (let i = 0; i < gw; i++) {
          const nx = ((i + 0.5) / gw) * 2 - 1, wob = W1(i, j) - 0.5;
          // an almond: tapering to both ends, its top rounded, its base flatter
          const yy = ny - bend * nx * nx - tilt * nx, hh = Math.max(0, 1 - Math.abs(nx / 0.98) ** 1.7) ** 0.8 * (1 + wob * 0.35);
          const q = hh > 0 ? (yy < 0 ? -yy / (0.92 * hh) : yy / (0.5 * hh + 0.06)) : 9;
          let v = q < 1 ? (1 - q * q) ** 0.6 * Math.sqrt(hh) : 0;
          if (plates > 1) v *= 0.62 + 0.38 * (0.5 + 0.5 * Math.cos(yy * Math.PI * plates * 0.9 + pp + wob * 2)); // a pile of thin plates
          env[j * gw + i] = v;
          base[j * gw + i] = W2(i, j);
        }
      }
      // the ripples the air carries through it: soft billows across the wind, a little uneven
      const rw = gw * 2, rip = new Float32Array(rw * gh), n3 = K.fbm(seed + 21, 16, 4, 3), wl = rw / Math.max(6, Math.round(W0 / (22 * g)));
      const W3 = coarse(rw, gh, 2, (i, j) => n3((i / rw) * 16, (j / gh) * 4));
      for (let j = 0; j < gh; j++) for (let i = 0; i < rw; i++) {
        const v = j / gh, q = W3(i, j);
        rip[j * rw + i] = 0.5 + 0.5 * Math.sin(((i + q * wl * 1.4) / wl) * TAU + v * 2.2) * (0.4 + 0.6 * q);
      }
      Object.assign(c, { rip, rw, ro: R() * rw });
    } else { // a patch of cloudlets in loose rows across the wind (altocumulus)
      const cs = Math.max(3, (W0 / g) * rr(0.036, 0.05)), cx = Math.ceil(gw / cs) + 2, cy = Math.ceil(gh / (cs * 0.85)) + 2;
      const pts = [], n4 = K.fbm(seed + 11, 8, 8, 4), veil = new Float32Array(n);
      for (let j = 0; j < cy; j++) for (let i = 0; i < cx; i++) pts.push([(i - 1 + 0.5 + (R() - 0.5) * 0.8) * cs, (j - 1 + 0.5 + (R() - 0.5) * 0.6) * cs * 0.85, cs * (0.62 + R() * 0.38)]);
      const idx = new Uint16Array(n);
      c.veil = veil;
      const E1 = coarse(gw, gh, 4, (i, j) => n1(ox + ((i + 0.5) / gw) * 2.6, oy + ((j + 0.5) / gh) * 2.2)), WX = coarse(gw, gh, 4, (i, j) => n2(ox + i * 0.06, oy + j * 0.06)), WY = coarse(gw, gh, 4, (i, j) => n2(ox + 3 + i * 0.06, oy + j * 0.06));
      const F4 = coarse(gw, gh, 2, (i, j) => n4(ox + i * 0.09, oy + j * 0.09));
      for (let j = 0; j < gh; j++) {
        const ny = ((j + 0.5) / gh) * 2 - 1;
        for (let i = 0; i < gw; i++) {
          const nx = ((i + 0.5) / gw) * 2 - 1, o = j * gw + i;
          const wob = E1(i, j) - 0.5, r = Math.sqrt(nx * nx * 0.9 + ny * ny * 1.1) + wob * 0.7;
          env[o] = 1 - sm(0.25, 1, r);
          // the nearest cell, its point pushed about by noise so the cloudlets are not round
          const wx = (WX(i, j) - 0.5) * cs * 0.9, wy = (WY(i, j) - 0.5) * cs * 0.9;
          const ci = Math.floor((i + wx) / cs) + 1, cj = Math.floor((j + wy) / (cs * 0.85)) + 1;
          let best = 1e9, bi = 0;
          for (let b = cj - 1; b <= cj + 1; b++) for (let a = ci - 1; a <= ci + 1; a++) {
            if (a < 0 || b < 0 || a >= cx || b >= cy) continue;
            const p = pts[b * cx + a], dx = i + wx - p[0], dy = (j + wy - p[1]) * 1.25, dd = (dx * dx + dy * dy) / (p[2] * p[2]);
            if (dd < best) { best = dd; bi = b * cx + a; }
          }
          idx[o] = bi;
          const f = F4(i, j);
          base[o] = (best < 1 ? (1 - best) ** 0.9 : 0) * (0.75 + 0.6 * (f - 0.5)); // a dome, its top uneven
          veil[o] = sm(0.42, 0.78, f) * 0.32; // a thin sheet between the cloudlets
        }
      }
      const m = pts.length;
      c.idx = idx;
      c.amp = new Float32Array(m);
      c.cell = Array.from({ length: m }, () => ({ a: 0.55 + R() * 0.45, w: 0.002 + R() * 0.004, p: R() * TAU }));
    }
    const cv = document.createElement('canvas');
    cv.width = gw; cv.height = gh;
    c.cv = cv; c.cx = cv.getContext('2d'); c.img = c.cx.createImageData(gw, gh);
    return c;
  }

  /** A patch of cloudlets coming into being upwind (at: where; mid: already partway through its life). */
  function patch(d, c, o = {}) {
    const { U } = d, near = o.near != null ? o.near : RND() < 0.6;
    const W0 = U * (o.W || rr(0.34, 0.5)), H0 = W0 * rr(0.42, 0.6);
    Object.assign(c, shape('patch', W0, H0, 1, (RND() * 1e9) | 0)); // (full size: the cloudlets are small)
    c.W0 = W0; c.H0 = H0; c.near = near; c.op = near ? rr(0.88, 0.98) : rr(0.72, 0.86);
    c.dur = rr(3600, 5400) * (d.pv ? 4 : 1); c.age = o.mid != null ? c.dur * o.mid : 0;
    c.vx = rr(0.12, 0.2) * d.k; c.vy = rr(-0.01, 0.01) * d.k; c.thr0 = rr(0.08, 0.16); c.sz = rr(0.85, 1.15);
    if (o.at) { c.x = o.at[0]; c.y = o.at[1]; } else if (near) { c.x = d.sx - U * rr(0.45, 0.75); c.y = d.sy + U * rr(-0.12, 0.16); } else { c.x = rr(-0.15, 0.4) * d.w; c.y = rr(0.06, 0.4) * d.h; }
    c.dirty = true;
    return c;
  }

  /** A lens standing in the wave over the ridge: it stays put, breathes, now and then thins away and forms again. */
  function lens(d, at, W, H, seed, ph) {
    const c = shape('lens', d.U * W, d.U * H, d.g, seed);
    Object.assign(c, { W0: d.U * W, H0: d.U * H, x: at[0], y: at[1], op: 0.95, near: true, still: true, thr0: 0.05, sz: 1, cyc: rr(9000, 12000) * (d.pv ? 4 : 1), age: ph, vx: 0, vy: 0, dirty: true });
    return c;
  }

  function make(w, h, sc) {
    const pv = h < 90, U = pv ? Math.min(w, h * 1.8) : Math.min(w, h), k = Math.max(0.35, U / 700);
    const d = { w, h, pv, U, k, g: pv ? 1 : 2, sx: w * 0.66, sy: h * (pv ? 0.26 : 0.2), sr: Math.max(2.2, 9 * sc), f: 0, clouds: [] };
    d.sky = buildSky(d);
    d.land = buildLand(d);
    corona();
    // the sun's own glare, drawn again over the clouds so thin cloud in front of it still burns white
    const gs = DAY.layer(64, 64), gg = gs.x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gg.addColorStop(0, 'rgba(255,255,252,1)'); gg.addColorStop(0.12, 'rgba(255,253,244,0.85)'); gg.addColorStop(0.35, 'rgba(255,250,236,0.25)'); gg.addColorStop(1, 'rgba(255,250,236,0)');
    gs.x.fillStyle = gg; gs.x.fillRect(0, 0, 64, 64);
    d.glare = gs;
    const pf = DAY.layer(32, 32), pg = pf.x.createRadialGradient(16, 16, 0, 16, 16, 16); // a soft puff of blown snow
    pg.addColorStop(0, 'rgba(250,252,255,1)'); pg.addColorStop(0.5, 'rgba(246,249,253,0.5)'); pg.addColorStop(1, 'rgba(246,249,253,0)');
    pf.x.fillStyle = pg; pf.x.fillRect(0, 0, 32, 32);
    d.puff = pf; d.flakes = []; d.nextDrop = rr(120, 400);
    // the standing lenses just under the sun and above it to the left, then the patches
    d.clouds.push(lens(d, [d.sx - U * 0.1, d.sy + U * 0.13], 0.78, 0.15, 913, 1500));
    d.clouds.push(lens(d, [d.sx - U * 0.36, d.sy - U * 0.05], 0.46, 0.085, 4471, 5200));
    // (the patches are worked out one a frame as the scene starts: each takes a while)
    d.clouds.push({ pend: { near: true, mid: 0.42, at: [d.sx + U * 0.08, d.sy - U * 0.1], W: 0.36 } });
    if (!pv) {
      d.clouds.push({ pend: { near: true, mid: 0.15, at: [d.sx - U * 0.5, d.sy + U * 0.02] } });
      d.clouds.push({ pend: { near: false, mid: 0.5, at: [w * 0.12, h * 0.12], W: 0.5 } });
      d.clouds.push({ pend: { near: false, mid: 0.3, at: [w * 0.3, h * 0.42], W: 0.4 } });
    }
    return d;
  }

  /**
   * Colour a cloud from its thickness: white, lit on the side toward the sun and shaded on the other; near the sun grey
   * where thick against the light and glowing where thin, and iridescent there: the colour of the light diffracted at that
   * point, p = droplet size × angle from the sun (the droplets small at the edges, where they have just condensed or are
   * evaporating, and larger inside).
   */
  function paint(d, c) {
    const { gw, gh, env, base, img } = c, D = img.data, { lut, N, PMAX } = CORONA, g = c.W0 / gw, gy = c.H0 / gh;
    const x0 = c.x - c.W0 / 2, y0 = c.y - c.H0 / 2, iU = 1 / d.U, sx = d.sx, sy = d.sy, thr = c.thr, op = c.op;
    const P0 = 9.5 * c.sz * (1 + 0.06 * Math.sin(d.f * 0.0021 + c.W0)), pk = N / PMAX; // (the droplets grow and shrink a little)
    const lensy = c.type === 'lens', rip = c.rip, rw = c.rw, amp = c.amp, idx = c.idx, veil = c.veil;
    let ri = 0, rf = 0;
    if (lensy) { const o = ((c.ro % rw) + rw) % rw; ri = o | 0; rf = o - ri; }
    // one step toward the sun, in cells of the map: what lies there shades or lights this point
    const ang = Math.atan2(sy - c.y, sx - c.x), stp = Math.max(1, Math.round(2.5 / (g / 2)));
    const so = Math.round(Math.sin(ang) * stp) * gw + Math.round(Math.cos(ang) * stp);
    const tauAt = (q) => (q < 0 || q >= env.length ? 0 : lensy ? env[q] * (0.78 + 0.22 * base[q]) * 0.8 : env[q] * (base[q] * amp[idx[q]] * 0.85 + veil[q]));
    let o = 0;
    for (let j = 0; j < gh; j++) {
      const dy = y0 + (j + 0.5) * gy - sy, dy2 = dy * dy, row = j * gw, rrow = j * rw;
      for (let i = 0; i < gw; i++, o += 4) {
        const q = row + i, e = env[q];
        if (e <= 0.002) { D[o + 3] = 0; continue; }
        let tau, rp = 0.5;
        if (lensy) { const a = (i + ri) % rw, b = (a + 1) % rw; rp = rip[rrow + a] + (rip[rrow + b] - rip[rrow + a]) * rf; tau = e * (0.78 + 0.22 * base[q]) * (0.8 + 0.34 * rp) * 0.85; } else tau = e * (base[q] * amp[idx[q]] * 0.85 + veil[q]);
        const v = tau - thr;
        if (v <= 0) { D[o + 3] = 0; continue; }
        const dx = x0 + (i + 0.5) * g - sx, A = Math.sqrt(dx * dx + dy2) * iU;
        const near = 1 - sm(0.06, 0.55, A), thick = sm(0.18, 0.75, v);
        // against the light a thick part is grey-blue and a thin one glows; away from the sun a cloud is lit on its sunward
        // side and shaded on the other
        const side = (tauAt(q + so) - tau) * 1.6, sh = thick * (0.14 + 0.44 * near) + (1 - near) * (side < -0.25 ? -0.25 : side > 0.45 ? 0.45 : side) * 0.55;
        let r = 253 - 92 * sh, gg = 253 - 76 * sh, b = 255 - 52 * sh;
        const m = c.iri * sm(0.022, 0.065, A) * (1 - sm(0.34, 0.78, A)) * (1 - 0.85 * sm(0.1, 0.55, v));
        if (m > 0.01) { // (a lens: the size by the depth into its smooth outline, so the bands follow its edge, rippling as the waves pass)
          const s = lensy ? 0.3 + 0.7 * sm(0, 0.9, e - thr * 0.8) + 0.08 * (base[q] - 0.5) + 0.05 * (rp - 0.5) : 0.32 + 0.68 * sm(0, 0.5, v), p = P0 * s * A;
          let li = (p * pk) | 0; li = li >= N ? N - 1 : li; li *= 3;
          r += (lut[li] - r) * m; gg += (lut[li + 1] - gg) * m; b += (lut[li + 2] - b) * m;
        }
        D[o] = r > 255 ? 255 : r; D[o + 1] = gg > 255 ? 255 : gg; D[o + 2] = b > 255 ? 255 : b;
        D[o + 3] = 255 * op * sm(0, lensy ? 0.12 : 0.2, v) * (0.5 + 0.3 * sm(0.05, 0.45, v) + 0.2 * near);
      }
    }
    c.cx.putImageData(img, 0, 0);
  }

  /**
   * The snow the wind moves: a banner streaming off the highest summit in the wind that raises the lenses (now thicker,
   * now almost gone), and now and then a branch of a spruce shedding its load, which sifts down in a little cloud.
   */
  function snow(ctx, d) {
    const { k, land, puff } = d, P = d.flakes;
    if (!d.pv) {
      const gust = 0.5 + 0.5 * Math.sin(d.f * 0.0017) * Math.sin(d.f * 0.00071 + 1); // the banner comes and goes with the wind
      if (RND() < 0.25 * gust) P.push({ x: land.peak[0] + rr(-4, 4) * k, y: land.peak[1] + rr(0, 3) * k, vx: rr(0.25, 0.45) * k, vy: rr(-0.06, 0.02) * k, r: rr(3, 6) * k, gr: rr(0.05, 0.09) * k, a: rr(0.12, 0.22) * gust, life: rr(160, 260), age: 0, t: 0 });
      if (--d.nextDrop <= 0) { // a load of snow slides off a branch
        d.nextDrop = rr(450, 1100);
        const T = land.trees[(RND() * land.trees.length) | 0], [tx, tb, th, tw] = T, y0 = tb - th * rr(0.35, 0.8), x0 = tx + (RND() < 0.5 ? -1 : 1) * tw * rr(0.1, 0.4);
        for (let i = 0, n = 10 + ((RND() * 10) | 0); i < n; i++) P.push({ x: x0 + rr(-2, 2) * k, y: y0 + rr(-1, 1) * k, vx: rr(-0.15, 0.15) * k, vy: rr(0, 0.4) * k, r: rr(0.6, 1.3) * k, gr: 0, a: rr(0.7, 1), life: rr(50, 90), age: 0, t: 1 });
        for (let i = 0; i < 4; i++) P.push({ x: x0 + rr(-2, 2) * k, y: y0 + rr(0, 4) * k, vx: rr(-0.08, 0.08) * k, vy: rr(0.1, 0.3) * k, r: rr(2, 4) * k, gr: 0.04 * k, a: rr(0.25, 0.4), life: rr(70, 110), age: 0, t: 0 });
      }
    }
    for (let i = P.length - 1; i >= 0; i--) {
      const p = P[i];
      p.age++;
      if (p.age > p.life) { P.splice(i, 1); continue; }
      if (p.t) p.vy = Math.min(1.6 * k, p.vy + 0.045 * k); // a clump falls; the powder drifts
      p.x += p.vx; p.y += p.vy; p.r += p.gr;
      const a = p.a * sm(0, 8, p.age) * (1 - sm(p.life * 0.5, p.life, p.age));
      if (p.t) { ctx.fillStyle = `rgba(240,245,250,${a.toFixed(3)})`; ctx.fillRect(p.x - p.r / 2, p.y - p.r / 2, p.r, p.r); } else { ctx.globalAlpha = a; ctx.drawImage(puff.c, p.x - p.r, p.y - p.r, p.r * 2, p.r * 2); ctx.globalAlpha = 1; }
    }
  }

  window.BG_DAY.aurora = (bg, ctx, w, h) => {
    const d = DAY.state(bg, make), U = d.U;
    d.f++;
    ctx.drawImage(d.sky.c, 0, 0, w, h);
    const gr = U * 0.16;
    ctx.globalAlpha = 0.9; ctx.drawImage(d.glare.c, d.sx - gr, d.sy - gr, gr * 2, gr * 2); ctx.globalAlpha = 1;
    ctx.fillStyle = '#fffef8'; ctx.beginPath(); ctx.arc(d.sx, d.sy, d.sr, 0, TAU); ctx.fill();
    ctx.imageSmoothingEnabled = true;
    let made = false;
    for (let i = 0; i < d.clouds.length; i++) {
      const c = d.clouds[i];
      if (c.pend) { if (made) continue; patch(d, c, c.pend); c.pend = null; made = true; }
      c.age++;
      let life;
      if (c.still) { // a lens: forms, stays a few minutes breathing, thins away, and forms again in the same place
        const t = c.age % c.cyc;
        life = sm(0, 900, t) * (1 - sm(c.cyc - 1100, c.cyc - 200, t));
        c.ro += 0.07 * d.k / d.g; // the air streams through it
      } else {
        c.x += c.vx; c.y += c.vy;
        if (c.age >= c.dur || c.x - c.W0 / 2 > w + 8) patch(d, c, { near: c.near });
        life = sm(0, 700, c.age) * (1 - sm(c.dur - 900, c.dur, c.age));
        for (let j = 0; j < c.cell.length; j++) { const e = c.cell[j]; c.amp[j] = e.a * (0.72 + 0.28 * Math.sin(c.age * e.w + e.p)); }
      }
      c.thr = 1 - life * (1 - c.thr0) + 0.035 * Math.sin(c.age * 0.0031 + c.W0) * life;
      c.iri = c.near ? 1 : 0.85;
      if (life <= 0) continue;
      if (c.dirty || (d.f + i) % (c.still ? 3 : c.near ? 4 : 8) === 0) { paint(d, c); c.dirty = false; }
      ctx.drawImage(c.cv, c.x - c.W0 / 2, c.y - c.H0 / 2, c.W0, c.H0);
    }
    const br = U * 0.07; // the sun burning through
    ctx.globalAlpha = 0.55; ctx.drawImage(d.glare.c, d.sx - br, d.sy - br, br * 2, br * 2); ctx.globalAlpha = 1;
    ctx.drawImage(d.land.c, 0, d.land.y, w, h - d.land.y);
    snow(ctx, d);
  };
})();
