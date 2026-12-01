'use strict';
/* global DAY */
/*
 * 비행운 (별똥별 by day): the same forest edge as the night scene, on a clear summer day with the sun high on the left.
 * Far off, ranges of wooded hills fade blue into the haze, their spurs and folds lit on the sunny side, a pale farther
 * range showing over them where they dip, a line of trees and a drifting mist in the valley at their foot. A meadow
 * comes toward us (paler and finer far off, its greens in patches, blades and a few flowers near), rising on the right
 * into a hill wooded with Norway spruce: tall spires along the crest, the wood's crowns down the slope, an edge of
 * younger trees, birches and bushes where it meets the meadow. A few trees stand out on the meadow, a small stand on the
 * left. Every tree is lit from the left and throws its shadow to the right.
 * Now and then an airliner cruising high up (a tiny silver shape) draws a contrail: two sharp threads a little behind it
 * that merge into one, then widen, soften and drift on the wind aloft, sunlit on top and a little grey beneath, wavering
 * and breaking into puffs as they age, the old part sagging into a row of pouches, until it fades (in dry air the trail
 * vanishes soon behind the plane, pinching into puffs first; in moist air it lingers). Once in a while a small flock of
 * birds crosses above the trees, in a V or a loose flock, wings beating.
 * The land is the night scene's own, from the same seed (its hills, its trees where they stand and as tall as they are),
 * drawn once a few milliseconds a frame; each frame only blits it and moves the planes, the mist and the birds.
 */
(() => {
  const K = window.SceneKit;
  const TAU = Math.PI * 2, RND = Math.random;
  const sm = (e0, e1, x) => { let k = (x - e0) / (e1 - e0); k = k < 0 ? 0 : k > 1 ? 1 : k; return k * k * (3 - 2 * k); };
  const rr = (a, b) => a + (b - a) * RND();
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  const rgb = (c, a = 1) => `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${a})`;
  const hex = (s) => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];

  const NZ = (() => { const R = K.rng(9091), a = new Float32Array(256); for (let i = 0; i < 256; i++) a[i] = R(); return a; })();
  const noise = (x) => { const i = Math.floor(x), f = x - i, e = f * f * (3 - 2 * f), a = NZ[i & 255], b = NZ[(i + 1) & 255]; return a + (b - a) * e; };

  /* ---------- the sky ---------- */

  const SKY = DAY.SKY.clear.map(([o, c]) => [o, hex(c)]);
  /** The clear sky's colour f of the way down the picture. */
  const skyAt = (f) => {
    f = clamp(f, 0, 1);
    for (let i = 1; i < SKY.length; i++) if (f <= SKY[i][0]) return mix(SKY[i - 1][1], SKY[i][1], (f - SKY[i - 1][0]) / (SKY[i][0] - SKY[i - 1][0]));
    return SKY[SKY.length - 1][1];
  };

  /** The sky, drawn once: the clear daylight gradient, a little warmer and paler toward the sun high on the left. */
  function skyLayer(w, h) {
    const L = DAY.layer(w, h), x = L.x, g = x.createLinearGradient(0, 0, 0, h);
    for (const [o, c] of DAY.SKY.clear) g.addColorStop(o, c);
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    const r = Math.max(w, h) * 0.95, sg = x.createRadialGradient(-w * 0.08, -h * 0.25, 0, -w * 0.08, -h * 0.25, r);
    sg.addColorStop(0, 'rgba(255,251,238,0.55)'); sg.addColorStop(0.35, 'rgba(255,251,238,0.16)'); sg.addColorStop(1, 'rgba(255,251,238,0)');
    x.fillStyle = sg; x.fillRect(0, 0, w, h);
    return L.c;
  }

  /** The valley's mist: the night scene's fog texture (made once, shared), in the day's pale air. */
  const fogTex = () => K.tint(K.noiseTex('fog6', 512, 128, { px: 6, py: 2, oct: 4, lo: 0.3, hi: 0.78, env: 'band', seed: 5 }), '#f1f6f9');

  /* ---------- the trees ---------- */

  // in full sun, before the air between us and them: [shade, mid, sunlit, bright tips]
  const SPRUCES = [
    [[17, 40, 33], [32, 63, 48], [64, 98, 60], [104, 134, 80]], // Norway spruce, deep green
    [[17, 39, 40], [32, 60, 58], [66, 96, 82], [108, 136, 112]], // a bluer one
    [[23, 45, 31], [42, 72, 44], [82, 110, 58], [124, 146, 82]], // an olive one
  ];
  const BROADS = [
    [[30, 56, 32], [54, 88, 44], [88, 122, 60], [130, 158, 86]], // oak, beech
    [[38, 64, 36], [64, 100, 50], [102, 136, 66], [146, 172, 96]], // a lighter maple
  ];
  const BIRCH = [[48, 76, 40], [80, 114, 56], [122, 152, 76], [166, 186, 108]];
  const TRUNK = [74, 62, 52], BARK = [226, 224, 214], INNER = [22, 44, 34];
  const SHADOW = [40, 72, 34];

  /**
   * A Norway spruce lit from the upper left: a narrow cone of drooping tiers round a straight trunk, each tier a branch
   * either side with its twigs hanging under it in a curtain; the tops of the tiers on the sunny flank catch the light,
   * the far flank and the undersides are in shade; the leader a thin spire, now and then bent or lost.
   *   x, base: its foot; top: its tip; w: the crown's width; cb: where the crown starts (0 … 1 of the height up);
   *   pal: [shade, mid, lit, tips]; dim: how far up the lower tiers are shaded by the trees round it (0 … 1).
   */
  function spruce(c, r, x, base, top, w, cb, pal, trunk, dim = 0) {
    const h = base - top;
    if (h < 7) { // a few pixels tall (a preview): a spire, its sunny half lighter
      c.fillStyle = pal[0]; c.beginPath(); c.moveTo(x, top); c.lineTo(x + w * 0.5, base); c.lineTo(x - w * 0.5, base); c.closePath(); c.fill();
      c.fillStyle = pal[1]; c.beginPath(); c.moveTo(x, top); c.lineTo(x, base); c.lineTo(x - w * 0.5, base); c.closePath(); c.fill();
      return;
    }
    const y0 = base - h * cb, spire = h * (0.08 + r() * 0.05), yt = top + spire;
    if (cb > 0.03) { const tw = Math.max(0.6, w * 0.08); c.fillStyle = trunk; c.fillRect(x - tw / 2, y0 - h * 0.06, tw, base - y0 + h * 0.06 + 0.6); }
    const n = clamp(Math.round((y0 - yt) / 2), 5, 30), th = ((y0 - yt) / n) * 1.7;
    const bend = r() < 0.14 ? (r() - 0.5) * w * 0.3 : 0; // the odd top bent by the wind
    const dk = new Path2D(), md = new Path2D(), lt = new Path2D(), tp = new Path2D();
    for (let i = 0; i < n; i++) {
      const k = i / (n - 1), y = y0 - (y0 - yt) * k, ox = x + bend * k * k * k;
      const env = Math.pow(Math.max(0, 1 - k * 0.96), 0.88);
      for (let s = 0; s < 2; s++) {
        const sd = s ? 1 : -1;
        if (k > 0.08 && k < 0.85 && r() < 0.07) continue; // a branch gone: a gap the sky shows through
        const hw = (w / 2) * env * (0.68 + r() * 0.52) + 0.35, droop = th * (0.3 + r() * 0.45) + hw * 0.3;
        const tx = ox + sd * hw, ty = y + droop * 0.55, P = sd < 0 ? md : dk;
        // the branch: out along its top to the tip, the curtain of twigs hanging under it, back in to the trunk
        P.moveTo(ox, y - th * 0.55);
        P.quadraticCurveTo(ox + sd * hw * 0.5, y - th * 0.42, tx, ty);
        P.lineTo(ox + sd * hw * 0.86, ty + th * 0.5);
        P.lineTo(ox + sd * hw * 0.68, ty + th * 0.18);
        P.lineTo(ox + sd * hw * 0.5, ty + th * 0.62);
        P.quadraticCurveTo(ox + sd * hw * 0.22, y + th * 0.52, ox, y + th * 0.42);
        P.closePath();
        // the light along the top of the branch: the sun on the left, only the sky's light on the right
        if (sd < 0 && k < dim && r() < 0.75) continue;
        const L = sd < 0 ? lt : md, sw = th * (sd < 0 ? 0.42 : 0.24);
        L.moveTo(ox + sd * hw * 0.1, y - th * 0.5);
        L.quadraticCurveTo(ox + sd * hw * 0.5, y - th * 0.42, tx, ty);
        L.quadraticCurveTo(ox + sd * hw * 0.5, y - th * 0.42 + sw, ox + sd * hw * 0.1, y - th * 0.5 + sw);
        L.closePath();
        if (sd < 0 && r() < 0.4) { const tr = Math.max(0.35, th * 0.28); tp.moveTo(tx + tr * 1.3, ty - tr * 0.4); tp.arc(tx + tr * 0.3, ty - tr * 0.4, tr, 0, TAU); } // a sunlit tip
      }
    }
    c.fillStyle = pal[0]; c.fill(dk);
    c.fillStyle = pal[1]; c.fill(md);
    c.fillStyle = pal[2]; c.fill(lt);
    c.fillStyle = pal[3]; c.fill(tp);
    // the leader: a thin spire tapering to the tip
    const lx = x + bend, lean = bend ? bend * 0.35 : (r() - 0.5) * w * 0.06, lw = Math.max(0.45, w * 0.05);
    c.fillStyle = pal[1];
    c.beginPath(); c.moveTo(lx - lw, yt + th * 0.6); c.quadraticCurveTo(lx - lw * 0.4, yt - spire * 0.4, lx + lean, top - 0.3);
    c.quadraticCurveTo(lx + lw * 0.4, yt - spire * 0.4, lx + lw, yt + th * 0.6); c.closePath(); c.fill();
  }

  /**
   * A broad-leaved tree lit from the upper left: a trunk forking into a crown of rounded leaf masses, each dark
   * underneath and on its right, bright on its upper left, the crown's edge broken into leaf clusters. A birch: a white
   * trunk, a lighter and more open crown.
   *   x, base: its foot; cx, cy, rx, ry: the crown's box.
   */
  function broadleaf(c, r, x, base, cx, cy, rx, ry, pal, trunk, birch) {
    if (rx < 3) { // a few pixels across (a preview): a round crown lit on its upper left
      c.fillStyle = pal[0]; c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, TAU); c.fill();
      c.fillStyle = pal[2]; c.beginPath(); c.ellipse(cx - rx * 0.25, cy - ry * 0.25, rx * 0.55, ry * 0.5, 0, 0, TAU); c.fill();
      return;
    }
    c.strokeStyle = trunk; c.lineCap = 'round';
    c.lineWidth = Math.max(0.7, rx * (birch ? 0.11 : 0.15));
    c.beginPath(); c.moveTo(x, base + 0.5); c.quadraticCurveTo(x, base - (base - cy) * 0.45, cx, cy + ry * 0.25); c.stroke();
    c.lineWidth = Math.max(0.5, rx * 0.07);
    c.beginPath();
    for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + (i - 1) * 0.75; c.moveTo(cx, cy + ry * 0.3); c.lineTo(cx + Math.cos(a) * rx * 0.55, cy + Math.sin(a) * ry * 0.55); }
    c.stroke();
    const m = birch ? 9 + ((r() * 4) | 0) : 11 + ((r() * 5) | 0), ms = [];
    for (let i = 0; i < m; i++) {
      const a = r() * TAU, d = Math.sqrt(r()) * (birch ? 0.66 : 0.6);
      ms.push([cx + Math.cos(a) * d * rx, cy + Math.sin(a) * d * ry * 0.95 - ry * 0.04, rx * (birch ? 0.2 + r() * 0.12 : 0.24 + r() * 0.13)]);
    }
    ms.sort((a, b) => a[1] - b[1]);
    const dk = new Path2D(), md = new Path2D(), lt = new Path2D(), hi = new Path2D();
    const blob = (P, x, y, rad, n) => { // a mass of leaves: a core and clusters round it, so its edge is never a clean curve
      P.moveTo(x + rad * 0.72, y); P.ellipse(x, y, rad * 0.72, rad * 0.64, 0, 0, TAU);
      for (let j = 0; j < n; j++) { const a = r() * TAU, rb = rad * (0.2 + r() * 0.16), ex = x + Math.cos(a) * rad * 0.74, ey = y + Math.sin(a) * rad * 0.66; P.moveTo(ex + rb, ey); P.arc(ex, ey, rb, 0, TAU); }
    };
    for (const [mx, my, mr] of ms) {
      blob(dk, mx, my, mr * 1.3, 9);
      const sun = 1 - sm(-0.2, 0.9, (mx - cx) / rx) * 0.55 - sm(-0.1, 0.8, (my - cy) / ry) * 0.45; // the far side and the underside get less
      if (sun > 0.3) blob(md, mx - mr * 0.16, my - mr * 0.18, mr * 0.95 * Math.min(1, sun + 0.2), 6);
      if (sun > 0.5) for (let j = 0; j < 4; j++) { // dapples of sun on its upper left
        const lr = mr * (0.13 + r() * 0.12), lx = mx - mr * (0.1 + r() * 0.55), ly = my - mr * (0.15 + r() * 0.5);
        lt.moveTo(lx + lr, ly); lt.arc(lx, ly, lr, 0, TAU);
      }
      if (sun > 0.75 && r() < 0.6) { const hr = mr * (0.08 + r() * 0.07), hx = mx - mr * (0.3 + r() * 0.35), hy = my - mr * (0.35 + r() * 0.3); hi.moveTo(hx + hr, hy); hi.arc(hx, hy, hr, 0, TAU); }
    }
    c.fillStyle = pal[0]; c.fill(dk);
    c.fillStyle = pal[1]; c.fill(md);
    c.fillStyle = pal[2]; c.fill(lt);
    c.fillStyle = pal[3]; c.fill(hi);
    if (birch) { // the white trunk shows under the crown, a dark mark or two on it
      const tw = Math.max(0.7, rx * 0.11), y1 = cy + ry * 0.55;
      c.strokeStyle = trunk; c.lineWidth = tw; c.beginPath(); c.moveTo(x, base + 0.5); c.quadraticCurveTo(x, base - (base - cy) * 0.45, x + (cx - x) * 0.6, y1); c.stroke();
      c.fillStyle = 'rgba(40,40,36,0.7)';
      for (let j = 0; j < 3; j++) { const yy = base - (base - y1) * (0.15 + r() * 0.75); c.fillRect(x - tw / 2, yy, tw * (0.5 + r() * 0.5), Math.max(0.5, tw * 0.5)); }
    }
  }

  /* ---------- the land (the night scene's shapes, from the same seed and in the same order) ---------- */

  function build(V, dpr, ch) {
    const { W, H, u, pv } = V, R = K.rng(6151), q = dpr || 1;
    const hz = Math.round(H * (pv ? 0.86 : 0.9));
    const N = 128, X = (i) => -6 + ((W + 12) * i) / N;
    const smooth = (h) => { const o = new Float32Array(h.length); for (let i = 0; i < h.length; i++) o[i] = (h[Math.max(0, i - 2)] + h[Math.max(0, i - 1)] * 2 + h[i] * 3 + h[Math.min(h.length - 1, i + 1)] * 2 + h[Math.min(h.length - 1, i + 2)]) / 9; return o; };
    const far = smooth(K.ridge(R, N, 0.56)), near = smooth(smooth(K.ridge(R, N, 0.5)));
    const farY = (i) => { const k = i / N; return hz - u * (0.03 + 0.05 * far[i] + 0.05 * Math.exp(-(((k - 0.62) / 0.16) ** 2))) * (pv ? 0.8 : 1); };
    const nearY = (i) => { const k = i / N; return hz + u * 0.012 - u * (0.012 * near[i] + 0.075 * sm(0.5, 1.02, k) ** 1.3 + 0.012 * Math.exp(-(((k - 0.1) / 0.08) ** 2))); };
    const atN = (x) => nearY(Math.max(0, Math.min(N, Math.round(((x + 6) / (W + 12)) * N))));
    const lerpY = (Y) => (x) => { const fi = clamp(((x + 6) / (W + 12)) * N, 0, N), i0 = Math.min(N - 1, Math.floor(fi)); return Y(i0) + (Y(i0 + 1) - Y(i0)) * (fi - i0); };
    const crestF = lerpY(farY), groundN = lerpY(nearY);
    let top = H;
    for (let i = 0; i <= N; i++) top = Math.min(top, farY(i), nearY(i));
    const ly0 = Math.floor(top - u * 0.11), hzTop = Math.round(top);
    /** The air low over the land at y: the sky's own colour there, a little paler. */
    const hazeAt = (y) => mix(skyAt((y - V.oy) / ch), [246, 249, 250], 0.3);
    const path = (Y) => { const p = new Path2D(); p.moveTo(-6, H + 2); for (let i = 0; i <= N; i++) p.lineTo(X(i), Y(i)); p.lineTo(W + 6, H + 2); p.closePath(); return p; };
    const S = { hz, hzTop, ly0, far: null, near: null, atN };
    S.job = (function* () { yield* farGen(); yield* nearGen(); })();
    return S;

    /* the far side of the valley: the hills, a farther range, the tree line and the haze at their foot */
    function* farGen() {
      const [farL, fc] = K.layer(W, H - ly0, q);
      fc.translate(0, -ly0);
      { // the farthest hills, low and pale, showing over the far range where it dips
        const R3 = K.rng(4471), ff = smooth(smooth(K.ridge(R3, N, 0.52)));
        const ffY = (i) => hz - u * (0.05 + 0.055 * ff[i]) * (pv ? 0.8 : 1);
        const g = fc.createLinearGradient(0, hz - u * 0.11, 0, hz);
        g.addColorStop(0, rgb(mix([136, 166, 194], hazeAt(hz - u * 0.11), 0.5))); g.addColorStop(1, rgb(hazeAt(hz)));
        fc.fillStyle = g; fc.fill(path(ffY));
      }
      // the far range, worked out pixel by pixel: forest all over it in a fine grain, spurs running down from the crest
      // with their sunny flanks lit, the slopes turned to the sun lighter, a few clearings; bluer and paler lower down
      // where more air lies between
      let cmin = H;
      for (let i = 0; i <= N; i++) cmin = Math.min(cmin, farY(i));
      const FW = Math.ceil(W), y0 = Math.floor(cmin) - 2, FH = Math.max(1, Math.ceil(hz + u * 0.03) - y0);
      const cr = new Float32Array(FW), SH = [68, 96, 114], LT = [126, 148, 134], CL = [166, 172, 128];
      for (let x = 0; x < FW; x++) cr[x] = crestF(x + 0.5);
      const D = pv ? null : new Uint8ClampedArray(FW * FH * 4); // (a preview is too small to show any of it)
      if (D) {
        const nS = K.fbm(701, 64, 16, 3), nM = K.fbm(704, 64, 16, 3), nF = K.fbm(702, 128, 32, 2), nC = K.fbm(703, 32, 16, 3);
        const lx = u * 0.055, ly = u * 0.06, lx2 = u * 0.02, ly2 = u * 0.024;
        const sl = new Float32Array(FW), row = new Float32Array(FW + 2);
        const sw = Math.max(4, Math.round(u * 0.035)); // (the slope of the range as a whole, not of the crest's every wiggle)
        for (let x = 0; x < FW; x++) { const a = Math.max(0, x - sw), b = Math.min(FW - 1, x + sw); sl[x] = (cr[b] - cr[a]) / Math.max(1, b - a); }
        for (let j = 0; j < FH; j++) {
          const y = y0 + j + 0.5, hc = hazeAt(y);
          for (let x = -1; x <= FW; x++) { const xx = clamp(x, 0, FW - 1), dd = Math.max(0, y - cr[xx]); row[x + 1] = nS((x + 0.5) / lx, dd / ly + 3) + 0.18 * nM((x + 0.5) / lx2, dd / ly2 + 7); }
          for (let x = 0; x < FW; x++) {
            const dd = Math.max(0, y - cr[x]), dn = dd / u;
            const relief = (row[x + 2] - row[x]) * lx * 0.3; // the flank of a spur or a fold turned toward the sun (left) is lit
            const L = clamp(0.5 + relief - sl[x] * 1.4 * Math.exp(-dn / 0.06), 0, 1);
            let c0 = SH[0] + (LT[0] - SH[0]) * L, c1 = SH[1] + (LT[1] - SH[1]) * L, c2 = SH[2] + (LT[2] - SH[2]) * L;
            const cl = sm(0.64, 0.71, nC((x + 0.5) / (u * 0.045), dd / (u * 0.02) + 5)) * sm(u * 0.008, u * 0.022, dd) * (0.4 + 0.5 * L);
            c0 += (CL[0] - c0) * cl; c1 += (CL[1] - c1) * cl; c2 += (CL[2] - c2) * cl;
            const mt = 1 + (nF((x + 0.5) / 2.3, y / 1.8) - 0.5) * 0.18 * (1 - cl);
            c0 *= mt; c1 *= mt; c2 *= mt;
            const ha = 0.3 + 0.55 * sm(u * 0.006, u * 0.1, dd);
            const o = (j * FW + x) * 4;
            D[o] = c0 + (hc[0] - c0) * ha; D[o + 1] = c1 + (hc[1] - c1) * ha; D[o + 2] = c2 + (hc[2] - c2) * ha; D[o + 3] = 255;
          }
          if ((j & 3) === 3) yield;
        }
      }
      const pf = path(farY), mid = mix(mix(SH, LT, 0.5), hazeAt(cmin), 0.35);
      fc.save(); fc.clip(pf);
      fc.fillStyle = rgb(hazeAt(hz)); fc.fillRect(0, y0, W, H - y0);
      if (D) {
        const tmp = K.mk(FW, FH);
        tmp.getContext('2d').putImageData(new ImageData(D, FW, FH), 0, 0);
        fc.imageSmoothingEnabled = true; fc.drawImage(tmp, 0, y0, FW, FH);
      } else {
        const g = fc.createLinearGradient(0, cmin, 0, hz); g.addColorStop(0, rgb(mid)); g.addColorStop(1, rgb(hazeAt(hz)));
        fc.fillStyle = g; fc.fillRect(0, y0, W, H - y0);
      }
      // a few gullies down its slopes (the night's own): a shaded fold
      fc.lineCap = 'round';
      for (let i = 2; i < N - 1; i++) {
        if (R() > 0.35) continue;
        const x = X(i), y = farY(i), dh = farY(i + 1) - farY(i - 1), len = u * (0.012 + R() * 0.03), dx = (dh > 0 ? 1 : -1) * len * (0.4 + R() * 0.5);
        fc.strokeStyle = rgb(mix(SH, hazeAt(y + len), 0.45), 0.4); fc.lineWidth = Math.max(0.7, u * 0.0016);
        fc.beginPath(); fc.moveTo(x, y + 1); fc.quadraticCurveTo(x + dx * 0.3, y + len * 0.5, x + dx, y + len); fc.stroke();
      }
      fc.restore();
      yield;
      // the fringe of trees along its crest (the night's own), in the colour of the slope under it
      for (let x = 0; x < W; x += Math.max(1, u * (0.002 + R() * 0.003))) {
        if (R() < 0.45) continue;
        const i = Math.round(((x + 6) / (W + 12)) * N), y = farY(i), th = u * (0.003 + R() * 0.005) * (pv ? 1.6 : 1);
        const px = clamp(Math.round(x), 0, FW - 1), py = clamp(Math.round(cr[px] - y0 + 1.5), 0, FH - 1), o = (py * FW + px) * 4;
        fc.fillStyle = D ? `rgb(${D[o]},${D[o + 1]},${D[o + 2]})` : rgb(mid);
        fc.beginPath(); fc.moveTo(x - th * 0.3, y + 1); fc.lineTo(x, y - th); fc.lineTo(x + th * 0.3, y + 1); fc.fill();
      }
      { // a line of trees along the valley floor, broken into clumps, half in the haze
        const R4 = K.rng(5521), tp = new Path2D(), tl = new Path2D(), sz = Math.max(0.6, u / 740) * (pv ? 0.6 : 1);
        for (let x = -3; x < W + 3; x += (1.1 + R4() * 2.2) * sz) {
          if (noise(x / (u * 0.06) + 50) < 0.4) continue;
          const r = (1.1 + R4() * 1.7) * sz, y = hz - u * 0.003 - R4() * u * 0.005;
          tp.moveTo(x + r, y); tp.arc(x, y, r, 0, TAU); tp.rect(x - r, y, r * 2, hz + 4 - y);
          tl.moveTo(x - r * 0.25 + r * 0.5, y - r * 0.3); tl.arc(x - r * 0.25, y - r * 0.3, r * 0.5, 0, TAU);
        }
        fc.fillStyle = rgb(mix([70, 98, 92], hazeAt(hz), 0.52)); fc.fill(tp);
        fc.fillStyle = rgb(mix([104, 130, 104], hazeAt(hz), 0.55)); fc.fill(tl);
      }
      // the haze lying in the valley
      const hg = fc.createLinearGradient(0, hz - u * 0.06, 0, hz + u * 0.01), hc = hazeAt(hz);
      hg.addColorStop(0, rgb(hc, 0)); hg.addColorStop(0.65, rgb(hc, 0.5)); hg.addColorStop(1, rgb(hc, 0.75));
      fc.fillStyle = hg; fc.fillRect(0, hz - u * 0.06, W, u * 0.07);
      S.far = farL;
      yield;
      fogTex(); // (made now, not in the frame that first shows the land)
      yield;
    }

    /* this side: the meadow, the wooded hill on the right, the trees */
    function* nearGen() {
      const [nearL, lc] = K.layer(W, H - ly0, q);
      lc.translate(0, -ly0);
      const pn = path(nearY), su = Math.max(0.55, u / 740) * (pv ? 0.6 : 1);
      const nearness = (y) => clamp((y - hz + u * 0.03) / (H - hz + u * 0.03), 0, 1);
      const mTop = Math.floor(hzTop) - 2;
      { // the meadow, worked out at a third of the size (the blades bring the fine grain): its greens in patches (lush,
        // yellower, a darker hollow, the buff sheen of flowering grasses), paler far off
        const f = 3, MW = Math.ceil(W / f) + 1, MH = Math.ceil((H - mTop) / f) + 1;
        const img = new ImageData(MW, MH), D = img.data, nP = K.fbm(919, 16, 16, 3), nT = K.fbm(515, 16, 16, 2);
        const FAR_G = [156, 178, 120], MID_G = [120, 154, 82], NEAR_G = [92, 134, 60], YEL = [164, 166, 90], DEEP = [76, 116, 56], SEED = [170, 160, 124];
        const gTop = new Float32Array(MW);
        for (let i = 0; i < MW; i++) gTop[i] = Math.min(groundN((i - 0.5) * f), groundN((i + 1.5) * f)) - f * 2;
        for (let j = 0; j < MH; j++) {
          const y = mTop + (j + 0.5) * f, t = nearness(y), zz = 1 / (0.1 + t), hc = hazeAt(y);
          const b = t < 0.4 ? mix(FAR_G, MID_G, t / 0.4) : mix(MID_G, NEAR_G, (t - 0.4) / 0.6), ha = (1 - t) ** 2.2 * 0.3, sk = 0.32 * (1 - t * 0.5), dv = 1 - 0.08 * sm(0.75, 1, t);
          for (let i = 0; i < MW; i++) {
            if (y < gTop[i]) continue; // (above the land: not seen)
            const gx = ((((i + 0.5) * f) - W * 0.5) / u) * zz, p = nP(gx * 1.5 + 40, zz * 1.2), p3 = nT(gx * 0.8 + 5, zz * 0.7 + 3);
            const ky = sm(0.5, 0.72, p) * 0.46, kd = sm(0.48, 0.26, p) * 0.5, ks = sm(0.54, 0.74, p3) * sk;
            let c0 = b[0] + (YEL[0] - b[0]) * ky, c1 = b[1] + (YEL[1] - b[1]) * ky, c2 = b[2] + (YEL[2] - b[2]) * ky;
            c0 += (DEEP[0] - c0) * kd; c1 += (DEEP[1] - c1) * kd; c2 += (DEEP[2] - c2) * kd;
            c0 += (SEED[0] - c0) * ks; c1 += (SEED[1] - c1) * ks; c2 += (SEED[2] - c2) * ks;
            c0 *= dv; c1 *= dv; c2 *= dv;
            const o = (j * MW + i) * 4;
            D[o] = c0 + (hc[0] - c0) * ha; D[o + 1] = c1 + (hc[1] - c1) * ha; D[o + 2] = c2 + (hc[2] - c2) * ha; D[o + 3] = 255;
          }
          if (!pv && (j & 7) === 7) yield;
        }
        const tmp = K.mk(MW, MH);
        tmp.getContext('2d').putImageData(img, 0, 0);
        lc.save(); lc.clip(pn); lc.imageSmoothingEnabled = true; lc.imageSmoothingQuality = 'high';
        lc.drawImage(tmp, 0, mTop, MW * f, MH * f); lc.restore();
      }
      yield;
      { // the grass: in bands from far to near (short strokes far off, longer blades near), a pass per colour; flowers
        const rg = K.rng(3301), nG = K.fbm(4242, 16, 16, 3);
        const GC = [[60, 96, 44], [84, 122, 54], [112, 150, 70], [146, 172, 90], [176, 182, 116]];
        const total = Math.round((W * (H - mTop)) / (pv ? 30 : 7)), NB = pv ? 3 : Math.max(10, Math.ceil(total / 2500));
        lc.save(); lc.clip(pn); lc.lineCap = 'round';
        for (let b = 0; b < NB; b++) {
          const ya = mTop + ((H + 2 - mTop) * b) / NB, yb = mTop + ((H + 2 - mTop) * (b + 1)) / NB, tm = nearness((ya + yb) / 2);
          const paths = GC.map(() => new Path2D()), nb = Math.round(total / NB);
          for (let i = 0; i < nb; i++) {
            const x = rg() * W, y = ya + rg() * (yb - ya);
            if (y < groundN(x) + 0.6) continue;
            const t = nearness(y), len = (0.6 + 12 * t ** 2) * (0.55 + 0.9 * rg()) * su, lean = (rg() - 0.42) * len * (0.3 + 0.5 * rg());
            const pz = nG((x / u) * 9 / (0.25 + t) + 3, t * 7 + 2);
            const P = paths[clamp(Math.floor(rg() * 3.4 + (pz - 0.5) * 3.2 + 0.3), 0, 4)];
            P.moveTo(x, y);
            if (len > 3) P.quadraticCurveTo(x + lean * 0.2, y - len * 0.6, x + lean, y - len); else P.lineTo(x + lean, y - len);
          }
          lc.lineWidth = (0.45 + 0.8 * tm) * su;
          for (let c = 0; c < GC.length; c++) { lc.strokeStyle = rgb(mix(GC[c], hazeAt(yb), (1 - tm) ** 2 * 0.3), (0.08 + 0.58 * tm ** 1.5).toFixed(3)); lc.stroke(paths[c]); }
          if (tm > 0.35) { // flowers in drifts: buttercups, daisies, a little clover and knapweed
            for (const [col, n, s] of [[[232, 202, 74], 0.0014, 11], [[246, 244, 234], 0.001, 23], [[172, 130, 184], 0.0004, 37]]) {
              const fp = new Path2D(), cnt = Math.round(W * (yb - ya) * n);
              for (let i = 0, tries = 0; i < cnt && tries < cnt * 8; tries++) {
                const x = rg() * W, y = ya + rg() * (yb - ya), t = nearness(y), r = (0.45 + 0.75 * t) * su * (0.7 + 0.6 * rg());
                if (y < groundN(x) + 2 || nG((x / u) * 14 / (0.25 + t) + s, t * 9 + s) < 0.55) continue;
                i++;
                fp.moveTo(x + r, y); fp.arc(x, y, r, 0, TAU);
              }
              lc.fillStyle = rgb(col, 0.8); lc.fill(fp);
            }
          }
          if (!pv) yield;
        }
        lc.restore();
      }

      // the trees, where the night scene has them: a wood up the hill on the right, a few on the meadow, a stand at the
      // left (the same seed and the same calls, so they stand where they do at night and are as tall)
      const trees = [];
      for (let row = 0; row < 2; row++) {
        for (let x = W * 0.48 + R() * u * 0.02; x < W + u * 0.03; x += u * (0.008 + R() * 0.014) * (row ? 1 : 0.8)) {
          const k = x / W, dens = sm(0.5, 0.78, k);
          if (R() > 0.2 + dens * 0.8) continue;
          const h = u * (0.026 + R() * 0.04) * (0.6 + 0.55 * sm(0.5, 1, k)) * (row ? 1 : 0.72);
          trees.push([x, h, R() < 0.22 ? 1 : 0, row ? 0 : -u * (0.006 + R() * 0.008), 0]);
        }
      }
      for (let i = 0; i < (pv ? 2 : 4); i++) trees.push([W * (0.26 + R() * 0.2), u * (0.022 + R() * 0.03), R() < 0.4 ? 1 : 0, 0, 1]);
      for (let i = 0; i < (pv ? 2 : 3); i++) trees.push([W * 0.04 + i * u * (0.02 + R() * 0.014), u * (0.045 + R() * 0.035), 0, 0, 2]);
      trees.push([W * 0.04 + u * 0.03, u * 0.1, 0, 0, 2]);
      trees.sort((a, b) => a[3] - b[3]);
      // their widths, the way the night draws them (its random numbers taken in the same order)
      for (const T of trees) {
        const h = T[1] * (pv ? 1.3 : 1);
        T.h = h;
        if (T[2]) { T.w = h * (0.6 + R() * 0.25); T.lean = (R() - 0.5) * T.w * 0.2; for (let i = 0; i < 166; i++) R(); } else {
          T.w = h * (0.34 + R() * 0.12);
          const n = Math.max(6, Math.round(h / 1.9));
          for (let i = 0; i < n; i++) for (let s = 0; s < 2; s++) { if (i / n < 0.8 && R() < 0.07) continue; R(); R(); R(); }
          R(); T.topK = 1.02 + R() * 0.04;
        }
      }
      const blades = []; // the night's grass along the meadow's edge
      for (let i = 0; i < (pv ? 40 : 360); i++) { const x = R() * W, gl = u * (0.004 + R() * 0.012), lean = (R() - 0.4) * gl * 0.8; blades.push([x, gl, lean]); }

      // the wood's body down the face of the hill, under the trees on its crest, to an edge with the meadow
      const nE = (x) => noise(x / (u * 0.08) + 71) * 0.75 + noise(x / (u * 0.022) + 13) * 0.25;
      const depth = (x) => u * 0.048 * sm(0.54, 0.84, x / W) * (0.62 + 0.55 * nE(x)) * (pv ? 0.8 : 1);
      const edgeY = (x) => groundN(x) + depth(x);
      const rt = K.rng(2718), pick = (a) => a[(rt() * a.length) | 0];
      const pal = (P, haze, y, j = 1) => { const hc = hazeAt(y); return P.map((c) => rgb(mix([c[0] * j, c[1] * j, c[2] * j], hc, haze))); };
      const spPal = () => { const v = rt(); return v < 0.6 ? SPRUCES[0] : v < 0.85 ? SPRUCES[1] : SPRUCES[2]; };
      const shadowAt = (x, base, h, w) => { // its shadow on the grass, to the right and a little away, soft at its end
        const sc = mix(SHADOW, hazeAt(base), (1 - nearness(base)) * 0.25);
        lc.fillStyle = rgb(sc, 0.16);
        lc.beginPath(); lc.ellipse(x + h * 0.36, base - 0.3, w * 0.45 + h * 0.36, Math.max(1, h * 0.065), -0.04, 0, TAU); lc.fill();
        lc.fillStyle = rgb(sc, 0.22);
        lc.beginPath(); lc.ellipse(x + h * 0.2, base - 0.1, w * 0.4 + h * 0.18, Math.max(0.7, h * 0.042), -0.03, 0, TAU); lc.fill();
      };
      const open = (T) => T[4] > 0 || depth(T[0]) < 3;
      for (const T of trees) if (open(T)) shadowAt(T[0], atN(T[0]) + u * 0.006, T[2] ? T.h * 0.85 : T.h, T.w);
      const tree = (T, haze, cb, dim) => {
        const x = T[0], nb = atN(x) + u * 0.006 + T[3], base = atN(x) + u * 0.006, j = 0.92 + rt() * 0.16;
        if (T[2]) {
          const h85 = T.h * 0.85, op = open(T), birch = rt() < (op ? 0.3 : 0.06), cy = nb - h85 * 0.6, ry = h85 * (op ? 0.4 : 0.46);
          // (in the wood its trunk is hidden among the others: the crown comes down to the crowns round it)
          broadleaf(lc, rt, x, op ? base : Math.min(base, cy + ry * 0.7), x + T.lean, cy + (op ? 0 : h85 * 0.04), T.w / 2, ry, pal(birch ? BIRCH : pick(BROADS), haze, cy, j), rgb(mix(birch ? BARK : TRUNK, hazeAt(base), haze)), birch);
        } else spruce(lc, rt, x, base, nb - T.h * T.topK, T.w, cb, pal(spPal(), haze, nb - T.h, j), rgb(mix(TRUNK, hazeAt(base), haze)), dim);
      };
      let i = 0;
      for (; i < trees.length && trees[i][4] === 0; i++) { // the wood: its back row up the slope, paler, then the crest
        const T = trees[i], back = T[3] < 0;
        tree(T, back ? 0.3 : 0.17, open(T) ? 0.06 : 0.22, open(T) ? 0 : 0.35);
        if (!pv && i % 5 === 4) yield;
      }
      yield;
      { // the crowns down the slope: the shade inside the wood behind them, then the trees from up by the crest (small,
        // far, paler) down to the edge (larger, nearer), each in front of those above it
        const x0 = W * 0.52, rc = K.rng(1618);
        const band = new Path2D();
        band.moveTo(x0, groundN(x0));
        for (let x = x0; x <= W + 6; x += 2) band.lineTo(x, groundN(x) + 0.5);
        for (let x = W + 6; x >= x0; x -= 2) band.lineTo(x, edgeY(x) + 1.5);
        band.closePath();
        lc.fillStyle = rgb(mix(INNER, hazeAt(hz - u * 0.04), 0.16)); lc.fill(band);
        const cr = [];
        let area = 0;
        for (let x = x0; x < W + 6; x += 2) area += Math.max(0, depth(x) - 2.5) * 2;
        for (let i = 0, n = Math.min(pv ? 60 : 1e5, Math.round(area / ((u * 0.012) ** 2 * 0.45))); i < n; i++) {
          const x = x0 + rc() * (W + 6 - x0), dep = depth(x);
          if (dep < 2.5) continue;
          const fy = rc(), yb = groundN(x) + 2 + (dep - 2) * fy, s = u * (0.007 + 0.009 * fy) * (0.75 + rc() * 0.5) * (pv ? 1.4 : 1);
          cr.push([fy, x, yb, s, rc() < 0.1]);
        }
        cr.sort((a, b) => a[0] - b[0]);
        for (let c = 0; c < cr.length; c++) {
          const [fy, x, yb, s, broad] = cr[c], haze = 0.3 - 0.2 * fy;
          // a crown up by the crest only as tall as shows under the trees on it
          const ht = Math.min(s * (2.4 + rc() * 0.9), yb - groundN(x) + 2.5);
          if (ht < 3) continue;
          if (broad) { const ry = ht * 0.42, cy = yb - ht + ry; broadleaf(lc, rc, x, cy + ry * 0.6, x, cy, s * 0.8, ry, pal(pick(BROADS), haze, cy), rgb(INNER), false); }
          else spruce(lc, rc, x, yb, yb - ht, s * (0.95 + rc() * 0.3), 0, pal(spPal(), haze, yb - ht), rgb(INNER), 0.45);
          if (!pv && c % 40 === 39) yield;
        }
      }
      yield;
      { // its edge: younger spruces and birches with their branches to the ground, bushes at their feet, tall herbs
        const re = K.rng(1414), bush = [new Path2D(), new Path2D(), new Path2D()];
        let cnt = 0;
        for (let x = W * 0.53 + re() * u * 0.02; x < W + 8; x += u * (0.008 + re() * 0.02)) {
          const dep = depth(x);
          if (dep < 4) continue;
          const base = edgeY(x) + 1 + re() * 1.5, kind = re(), room = base - groundN(x) + 1;
          if (kind < 0.5) {
            const h = Math.min(room, u * (0.016 + re() * 0.024)), w = h * (0.36 + re() * 0.12);
            spruce(lc, re, x, base, base - h, w, 0.02, pal(spPal(), 0.08, base - h), rgb(TRUNK), 0.2);
          } else if (kind < 0.68) {
            const h = Math.min(room, u * (0.02 + re() * 0.02)), w = h * (0.45 + re() * 0.15), cy = base - h * 0.62;
            broadleaf(lc, re, x, base, x + (re() - 0.5) * w * 0.15, cy, w / 2, h * 0.36, pal(BIRCH, 0.08, cy), rgb(BARK), true);
          }
          if (re() < 0.55) for (let b = 0, nb = 1 + ((re() * 2) | 0); b < nb; b++) { // the bushes: hazel, young beech, a little bramble
            const r = u * (0.003 + re() * 0.004) * (pv ? 1.3 : 1), bx = x + (re() - 0.5) * u * 0.02, by = edgeY(bx) + 2 - r * 0.4;
            for (let c = 0; c < 4; c++) { const a = Math.PI * (1 + c / 3), ex = bx + Math.cos(a) * r * 0.6, ey = by + Math.sin(a) * r * 0.45, rb = r * (0.45 + re() * 0.2); bush[0].moveTo(ex + rb, ey); bush[0].arc(ex, ey, rb, 0, TAU); }
            bush[1].moveTo(bx - r * 0.25 + r * 0.6, by - r * 0.25); bush[1].ellipse(bx - r * 0.25, by - r * 0.25, r * 0.6, r * 0.45, 0, 0, TAU);
            for (let c = 0; c < 2; c++) { const lr = r * (0.15 + re() * 0.1), lx = bx - r * (0.2 + re() * 0.4), ly = by - r * (0.3 + re() * 0.3); bush[2].moveTo(lx + lr, ly); bush[2].arc(lx, ly, lr, 0, TAU); }
          }
          if (!pv && (++cnt & 15) === 15) yield;
        }
        const bp = pal(BROADS[0], 0.1, hz - u * 0.03);
        for (let b = 0; b < 3; b++) { lc.fillStyle = bp[b]; lc.fill(bush[b]); }
        const hp = [new Path2D(), new Path2D()];
        for (let x = W * 0.54; x < W + 4; x += (0.8 + re() * 1.6) * su) {
          if (depth(x) < 3) continue;
          const y = edgeY(x) + 2.5 + re() * 2, l = u * (0.002 + re() * 0.006), ln = (re() - 0.4) * l * 0.5, P = hp[re() < 0.7 ? 0 : 1];
          P.moveTo(x, y); P.quadraticCurveTo(x + ln * 0.2, y - l * 0.6, x + ln, y - l);
        }
        lc.lineCap = 'round'; lc.lineWidth = Math.max(0.5, 0.6 * su);
        lc.strokeStyle = rgb(mix([96, 128, 62], hazeAt(hz), 0.12), 0.7); lc.stroke(hp[0]);
        lc.strokeStyle = rgb(mix([150, 160, 100], hazeAt(hz), 0.12), 0.6); lc.stroke(hp[1]);
      }
      yield;
      for (; i < trees.length; i++) { // the trees out on the meadow and the stand on the left
        const T = trees[i];
        tree(T, T[4] === 2 ? 0.04 : 0.12, T[4] === 2 ? 0.03 + rt() * 0.05 : 0.08 + rt() * 0.08, 0);
        if (!pv && i % 2 === 1) yield;
      }
      { // the grass along the meadow's edge (the night's), and round the feet of the trees standing in the open
        const gp = [new Path2D(), new Path2D(), new Path2D()];
        for (const [x, gl0, lean0] of blades) { // (seen from here, by day, the far edge's grass is short)
          const y = atN(x) + 1, gl = gl0 * 0.4, lean = lean0 * 0.4, P = gp[rt() < 0.5 ? 0 : rt() < 0.6 ? 1 : 2];
          P.moveTo(x, y + 1); P.quadraticCurveTo(x + lean * 0.3, y - gl * 0.6, x + lean, y - gl);
        }
        for (const T of trees) {
          if (!open(T)) continue;
          const y = atN(T[0]) + u * 0.006;
          for (let b = 0; b < 7; b++) {
            const x = T[0] + (rt() - 0.5) * T.w * 0.9, l = u * (0.003 + rt() * 0.006), ln = (rt() - 0.4) * l * 0.6, P = gp[(rt() * 3) | 0];
            P.moveTo(x, y + 1); P.quadraticCurveTo(x + ln * 0.2, y - l * 0.6, x + ln, y - l);
          }
        }
        lc.lineCap = 'round'; lc.lineWidth = Math.max(0.5, u * 0.0011);
        const GE = [[96, 128, 66], [126, 154, 82], [156, 170, 102]];
        for (let c = 0; c < 3; c++) { lc.strokeStyle = rgb(mix(GE[c], hazeAt(hz), 0.25), 0.8); lc.stroke(gp[c]); }
      }
      { // the nearest grass, along the bottom: blades, a few seed heads
        const rf = K.rng(5150), fp = [new Path2D(), new Path2D(), new Path2D()], heads = new Path2D();
        for (let x = -4; x < W + 4; x += (2 + rf() * 3.2) * su) {
          const l = u * (0.01 + 0.03 * rf() ** 2) * (pv ? 0.7 : 1), ln = (rf() - 0.45) * l * 0.55, P = fp[rf() < 0.4 ? 0 : rf() < 0.6 ? 1 : 2];
          P.moveTo(x, H + 2); P.quadraticCurveTo(x + ln * 0.15, H - l * 0.6, x + ln, H - l);
          if (rf() < 0.05) { const hl = l * 0.16, hx = x + ln, hy = H - l; heads.moveTo(hx, hy); heads.lineTo(hx + ln * 0.08, hy - hl); }
        }
        lc.lineCap = 'round';
        const FC = [[56, 98, 40], [86, 132, 54], [132, 170, 80]];
        for (let c = 0; c < 3; c++) { lc.lineWidth = (0.8 + c * 0.1) * su * 1.3; lc.strokeStyle = rgb(FC[c], 0.7); lc.stroke(fp[c]); }
        lc.lineWidth = 2.2 * su; lc.strokeStyle = rgb([150, 160, 96], 0.75); lc.stroke(heads);
      }
      S.near = nearL;
    }
  }

  /* ---------- contrails ---------- */

  let SPR = null;
  /** The contrail's puffs: white where the sun is on them, a cool grey-blue where they shade themselves. */
  function sprites() {
    if (SPR) return SPR;
    const one = (stops) => {
      const c = document.createElement('canvas'); c.width = c.height = 64;
      const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      for (const [o, col] of stops) g.addColorStop(o, col);
      x.fillStyle = g; x.fillRect(0, 0, 64, 64);
      return c;
    };
    SPR = {
      lit: one([[0, 'rgba(255,255,255,1)'], [0.4, 'rgba(253,254,255,0.86)'], [0.72, 'rgba(242,247,253,0.36)'], [1, 'rgba(234,242,251,0)']]),
      shade: one([[0, 'rgba(166,182,206,0.75)'], [0.3, 'rgba(172,188,212,0.58)'], [0.62, 'rgba(186,200,224,0.24)'], [1, 'rgba(200,214,234,0)']]),
    };
    return SPR;
  }

  const GAP = 8, YOUNG = 64, EVERY = 3; // frames: the clear gap behind the engines, the twin threads, between trail points

  /** An airliner crossing the sky, high up. o: { x, y, dir, ang } to place it. */
  function plane(d, o = {}) {
    const { V, k, S } = d, { W } = V, dir = o.dir || (RND() < 0.5 ? 1 : -1);
    const ang = o.ang != null ? o.ang : rr(-0.22, 0.22), v = rr(0.5, 0.78) * k * (V.pv ? 1.4 : 1);
    const top = V.oy + (V.pv ? 3 : S.hzTop * 0.05), bot = V.pv ? V.oy + (S.hzTop - V.oy) * 0.62 : S.hzTop * 0.5;
    const y = o.y != null ? o.y : rr(top, bot), x = o.x != null ? o.x : dir > 0 ? -12 * k : W + 12 * k;
    const dx = Math.cos(ang) * dir, dy = Math.sin(ang);
    const moist = RND();
    return { x, y, dx, dy, v, pts: [], n: 0, seed: RND() * 200, life: o.life || (moist < 0.2 ? rr(160, 320) : rr(800, 1500)), a: rr(0.8, 0.96), sz: rr(0.9, 1.15) * k * (V.pv ? 0.8 : 1), wob: rr(0.6, 1.2) };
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

  const QB = []; // the old part's puffs this frame: x, y, r, alpha, n, age (reused)
  function drawTrail(ctx, d, P, spr) {
    const pts = P.pts, n = pts.length, k = d.k, now = d.f;
    if (n < 2) return;
    const sp = P.v * EVERY, wet = P.life >= 400;
    // the old part: soft puffs, wider and thinner with age, breaking up as it goes
    QB.length = 0;
    let i = 0;
    while (i < n) {
      const p = pts[i], age = now - p.b;
      if (age < YOUNG * 0.55) break;
      const lf = age / P.life, nz = noise(p.n * 0.11 + P.seed * 3);
      const r = (0.8 + 0.34 * Math.sqrt(age)) * k * (0.85 + 0.3 * nz) * (wet ? 1 : 0.7);
      const stride = Math.max(1, Math.floor(r / (sp * 1.5)));
      let patch = 1 - sm(0.2, 0.85, lf) * sm(0.3, 0.7, noise(p.n * 0.045 + P.seed * 5)) * 0.9;
      if (!wet) patch *= 1 - sm(0.12, 0.55, lf) * (0.5 + 0.5 * Math.cos((p.n * TAU) / 8)) * 0.85; // dry air: it pinches into a row of puffs before it goes
      const a = P.a * sm(YOUNG * 0.55, YOUNG * 1.3, age) * (1 - sm(0.4, 1, lf)) * patch * Math.min(1, (sp * stride * 1.15) / r);
      if (a > 0.004) QB.push(p.x, p.y, r, Math.min(1, a), p.n, age);
      i += stride;
    }
    // its underside a little grey where it shades itself; in moist air the old part sags into a row of rounded pouches,
    // grey beneath; the sunlit vapour over both
    for (let j = 0; j < QB.length; j += 6) {
      const x = QB[j], y = QB[j + 1], r = QB[j + 2] * 1.12;
      ctx.globalAlpha = QB[j + 3] * 0.62; ctx.drawImage(spr.shade, x - r, y - r * 0.72, r * 2, r * 2);
    }
    if (wet) {
      let last = -1;
      for (let j = 0; j < QB.length; j += 6) {
        const cell = Math.floor(QB[j + 4] / 9), age = QB[j + 5];
        if (cell === last || age < 300) continue;
        last = cell;
        const x = QB[j], y = QB[j + 1], r = QB[j + 2], g = sm(300, 700, age), rp = r * 0.62 * (0.55 + 0.45 * g) * (0.5 + 0.9 * noise(cell * 1.7 + P.seed));
        if (g < 0.02 || rp < 2) continue;
        const py = y + r * (0.3 + 0.2 * g) + rp * 0.3, a = QB[j + 3] * g; // (they grow out of the trail's underside)
        ctx.globalAlpha = a * 0.5; ctx.drawImage(spr.shade, x - rp * 1.1, py - rp * 0.8, rp * 2.2, rp * 2.2);
        ctx.globalAlpha = a * 0.75; ctx.drawImage(spr.lit, x - rp * 0.95, py - rp * 1.25, rp * 1.9, rp * 1.9);
      }
    }
    for (let j = 0; j < QB.length; j += 6) {
      const x = QB[j], y = QB[j + 1], r = QB[j + 2] * 0.94;
      ctx.globalAlpha = QB[j + 3]; ctx.drawImage(spr.lit, x - r * 1.04, y - r * 1.12, r * 2, r * 2);
    }
    // the young part: two thin bright threads, a clear gap behind the engines, merging as they spread
    const px = -P.dy, py = P.dx;
    ctx.strokeStyle = '#ffffff'; ctx.lineCap = 'round';
    let j0 = n - 1;
    while (j0 > 0 && now - pts[j0 - 1].b < YOUNG * 1.2) j0--;
    for (const side of [-1, 1]) {
      let prev = null;
      for (let j = Math.max(0, j0 - 1); j < n; j++) {
        const p = pts[j], age = now - p.b;
        if (age < GAP) break;
        const sep = 0.9 * k * P.sz * (1 - sm(4, YOUNG, age)), x = p.x + px * sep * side, y = p.y + py * sep * side;
        if (prev) {
          const a = P.a * sm(GAP, GAP + 6, age) * (1 - sm(YOUNG * 0.6, YOUNG * 1.15, age));
          if (a > 0.01) { ctx.globalAlpha = Math.min(1, a * 1.05); ctx.lineWidth = (0.65 + age * 0.014) * k; ctx.beginPath(); ctx.moveTo(prev[0], prev[1]); ctx.lineTo(x, y); ctx.stroke(); }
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
    const d = { w, h, V, k, S: null, sky: skyLayer(w, h), f: 0, planes: [], flock: null, nextPlane: 0, nextFlock: rr(300, 700), wx: rr(-0.05, 0.05) * k, wy: rr(0.004, 0.018) * k, landA: 0 };
    d.S = build(V, window.devicePixelRatio || 1, h);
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

  /** One frame: a little more of the land if it is still being drawn, the sky, the trails, the land, the mist, the birds. */
  function frame(d, ctx) {
    const { V, S } = d, pv = V.pv, u = V.u;
    if (S.job) { // the land is drawn a little at a time (all at once in a preview)
      const t0 = performance.now();
      while (S.job && (pv || performance.now() - t0 < 4)) if (S.job.next().done) S.job = null;
    }
    step(d);
    ctx.drawImage(d.sky, 0, 0, d.w, d.h);
    ctx.save(); ctx.translate(0, -V.oy);
    const spr = sprites();
    for (const P of d.planes) drawTrail(ctx, d, P, spr);
    for (const P of d.planes) drawPlane(ctx, P);
    if (S.near) { d.landA = Math.min(1, d.landA + (pv ? 1 : 0.08)); if (d.landA >= 1) d.prev = null; }
    // until this land is ready, the one from before the window was resized, stretched to fit
    const B = d.prev, lay = (L, Sx, Vx, a) => { if (!L || a <= 0) return; const s = V.H / Vx.H; ctx.globalAlpha = a; ctx.drawImage(L, 0, Sx.ly0 * s, V.W, (Vx.H - Sx.ly0) * s); };
    if (B) lay(B.S.far, B.S, B.V, 1);
    if (S.near) lay(S.far, S, V, d.landA);
    const mA = B ? 1 : d.landA;
    if (mA > 0) { // mist in the valley, drifting
      K.band(ctx, fogTex(), V.W, S.hz - u * 0.065, u * 0.08, u * 1.7, d.f * 0.06 * (u / 700), 0.42 * mA);
    }
    if (d.flock) { ctx.globalAlpha = 1; drawFlock(ctx, d, d.flock); }
    if (B) lay(B.S.near, B.S, B.V, 1);
    lay(S.near, S, V, d.landA);
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  // each background's last scene: while its size keeps changing (a window being dragged larger) that one is drawn
  // stretched, and the land is built again only once the size has held still for a moment
  const PREV = new WeakMap();

  window.BG_DAY.shooting = (bg, ctx, w, h) => {
    let d = bg.day;
    if (!d || !d.V) {
      const p = PREV.get(bg), key = `${w}x${h}@${window.devicePixelRatio || 1}`;
      if (p && p.key !== key && p.S.near) {
        if (p.next !== key) { p.next = key; p.hold = 0; }
        if (++p.hold < 8) { ctx.save(); ctx.scale(w / p.w, h / p.h); frame(p, ctx); ctx.restore(); return; }
      }
      bg.day = null;
      d = DAY.state(bg, make);
      d.key = key;
      if (p && p.S.near) {
        if (p.key === key) { d.S = p.S; d.landA = 1; } // back at the same size (the theme switched back, say): the same land
        else { d.prev = p; p.prev = null; }
      }
      PREV.set(bg, d);
    }
    frame(d, ctx);
  };
})();
