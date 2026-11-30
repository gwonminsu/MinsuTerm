'use strict';
/* global DAY, fxColors */
/*
 * 채운 (오로라 by day): a clear, deep blue sky with the sun high on the right. Thin high clouds (smooth lens clouds,
 * rippled patches, fibrous wisps) drift past it on the wind aloft. Near the sun their thin parts shimmer in soft bands
 * of colour (cloud iridescence: light bent by tiny, even droplets), the bands following the cloud's edges and slowly
 * flowing as the droplets grow and the cloud thins; the colours are a pastel rainbow leaning to the accent colours.
 * Away from the sun the same clouds are plain white. Each cloud forms (its thick middle first), drifts and
 * evaporates again from its thin edges, and another forms upwind.
 * Each cloud is worked out once as a thickness map at a third of the size; a few times a second it is coloured from
 * that map (its distance to the sun, how thin it is there, the flowing phase) and the result is drawn scaled up.
 */
(() => {
  const K = window.SceneKit;
  const TAU = Math.PI * 2, RND = Math.random;
  const sm = (e0, e1, x) => { let k = (x - e0) / (e1 - e0); k = k < 0 ? 0 : k > 1 ? 1 : k; return k * k * (3 - 2 * k); };
  const rr = (a, b) => a + (b - a) * RND();
  const SKY = [[0, '#4f8dd4'], [0.5, '#8bbbe8'], [1, '#d6e8f6']]; // a deeper blue than the plain clear sky: the colours need it

  /* ---------- the colours: a pastel rainbow, the accent colours set into it at their own hues ---------- */

  function hsl2rgb(h, s, l) {
    h = ((h % 360) + 360) % 360;
    const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
    const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
    return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
  }
  function rgb2hsl([r, g, b]) {
    r /= 255; g /= 255; b /= 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, dd = mx - mn;
    if (dd < 1e-6) return [0, 0, l];
    const s = dd / (1 - Math.abs(2 * l - 1));
    const h = mx === r ? 60 * (((g - b) / dd) % 6) : mx === g ? 60 * ((b - r) / dd + 2) : 60 * ((r - g) / dd + 4);
    return [(h + 360) % 360, s, l];
  }
  const BASE = [340, 40, 135, 195, 262]; // rose, gold, green, sky, violet: what fills the gaps between the accents
  /** 256 colours round a ring, as flat r,g,b. */
  function makeLut(acc) {
    let ent = [];
    for (const c of acc) {
      const [hh, s, l] = rgb2hsl(c);
      if (s < 0.18) continue; // a grey accent (mono) has no hue to lend: the rainbow alone
      if (ent.some((e) => Math.abs(((e.h - hh + 540) % 360) - 180) < 14)) continue;
      ent.push({ h: hh, w: 2.2, c: hsl2rgb(hh, Math.max(0.78, Math.min(0.95, s)), Math.min(0.66, Math.max(0.58, l))) }); // (an accent holds a wider band)
    }
    if (!ent.length) ent = BASE.map((hh) => ({ h: hh, w: 1, c: hsl2rgb(hh, 0.8, 0.64) }));
    else {
      ent.sort((a, b) => a.h - b.h);
      const add = [];
      for (let i = 0; i < ent.length; i++) {
        const a = ent[i].h, b = i + 1 < ent.length ? ent[i + 1].h : ent[0].h + 360, gap = b - a;
        if (gap < 80) continue;
        for (const base of BASE) for (const bh of [base, base + 360]) if (bh > a + 35 && bh < b - 35) add.push({ h: bh % 360, w: 1, c: hsl2rgb(bh, 0.8, 0.64) });
      }
      ent = ent.concat(add).sort((a, b) => a.h - b.h);
    }
    const n = ent.length, lut = new Uint8Array(256 * 3), tot = ent.reduce((a, e) => a + e.w, 0);
    for (let i = 0, k = 0, at = 0; i < 256; i++) {
      const pos = (i / 256) * tot;
      while (pos >= at + ent[k].w && k < n - 1) { at += ent[k].w; k++; }
      const f = (pos - at) / ent[k].w, q = ent[k].w > 1 ? sm(0.45, 1, f) : sm(0, 1, f), A = ent[k].c, B = ent[(k + 1) % n].c; // each colour held a while, then blending into the next
      for (let j = 0; j < 3; j++) lut[i * 3 + j] = Math.round(A[j] + (B[j] - A[j]) * q);
    }
    return lut;
  }

  /* ---------- the clouds ---------- */

  /**
   * A cloud's thickness map (0..1) and a slow wander for its colours: 0 a lens (smooth, faintly layered along its
   * length), 1 a patch of small cells in rows, 2 fibrous wisps. Soft at the rim: high cloud is thin there.
   */
  function shape(type, W0, H0, g, seed) {
    const R = DAY.rng(seed), gw = Math.max(4, Math.round(W0 / g)), gh = Math.max(4, Math.round(H0 / g));
    const tau = new Float32Array(gw * gh), hue = new Float32Array(gw * gh);
    const n1 = K.fbm(seed, 4, 4, 3), n2 = K.fbm(seed + 7, 16, 16, 3), n3 = K.fbm(seed + 13, 4, 4, 2);
    const bend = (R() - 0.5) * 0.4, ox = R() * 4, oy = R() * 4, shear = (R() - 0.5) * 1.2, tilt = (R() - 0.5) * 0.3;
    let mx = 1e-6;
    for (let j = 0; j < gh; j++) {
      const ny = ((j + 0.5) / gh) * 2 - 1;
      for (let i = 0; i < gw; i++) {
        const nx = ((i + 0.5) / gw) * 2 - 1;
        const wob = n1(ox + (nx + 1) * 1.3, oy + (ny + 1) * 1.1) - 0.5;
        let v;
        if (type === 0) { // a smooth lens, its rim a little uneven, thin layers along its length
          const e = (nx / 0.96) ** 2 + ((ny - bend * nx * nx - tilt * nx) / 0.8) ** 2 + wob * 0.55;
          v = e < 1 ? (1 - e) ** 1.1 : 0;
          v *= 0.78 + 0.44 * n2(ox + (nx + 1) * 1.2, oy + (ny + 1) * 4.5 + nx * 0.6);
        } else if (type === 1) { // a patch of small cells, lined up in soft rows (cirrocumulus)
          const r = Math.sqrt(nx * nx + ny * ny) + 0.5 * wob;
          const env = 1 - sm(0.1, 1.0, r), cells = sm(0.25, 0.8, n2(ox + (nx + 1) * 9 + ny * 0.8, oy + (ny + 1) * 4.5));
          v = env * (0.5 + 0.5 * cells);
        } else { // fibrous streaks along the wind, a little sheared
          const r = Math.sqrt(nx * nx * 0.85 + ny * ny * 1.6) + 0.45 * wob;
          const env = 1 - sm(0.1, 1.0, r), st = sm(0.3, 0.78, n2(ox + (nx + 1) * 1.6 + ny * shear, oy + (ny + 1) * 5));
          v = env * (0.22 + 0.78 * st);
        }
        v = v < 0 ? 0 : v;
        tau[j * gw + i] = v;
        hue[j * gw + i] = n3(ox + (nx + 1) * 1.1, oy + (ny + 1) * 0.9);
        if (v > mx) mx = v;
      }
    }
    for (let i = 0; i < tau.length; i++) tau[i] /= mx;
    const cv = document.createElement('canvas');
    cv.width = gw; cv.height = gh;
    const cx = cv.getContext('2d');
    return { tau, hue, gw, gh, cv, cx, img: cx.createImageData(gw, gh) };
  }

  /** A cloud, near the sun (it will drift past it) or anywhere in the sky; mid: how far into its life it starts. */
  function spawn(d, c, near, mid, at, kind) {
    const { U, w, h } = d;
    const type = kind != null ? kind : near ? [0, 0, 0, 1, 2][(RND() * 5) | 0] : [1, 2, 2][(RND() * 3) | 0];
    const W0 = U * (type === 0 ? rr(0.46, 0.7) : type === 1 ? rr(0.3, 0.46) : rr(0.42, 0.7)) * (near ? 1 : 0.8);
    const H0 = W0 * (type === 0 ? rr(0.24, 0.32) : type === 1 ? rr(0.46, 0.6) : rr(0.26, 0.36));
    Object.assign(c, shape(type, W0, H0, d.g, (RND() * 1e9) | 0));
    c.type = type; c.W0 = W0; c.H0 = H0; c.near = near;
    c.hv = type === 0 ? 1.5 : type === 1 ? 0.45 : 1; // how fast the colours change with the thickness (a patch's cells share broad bands)
    c.dur = rr(2400, 3600) * (d.pv ? 4 : 1);
    c.age = mid ? c.dur * rr(0.2, 0.45) : 0;
    c.vx = rr(0.1, 0.18) * d.k; c.vy = rr(-0.012, 0.012) * d.k;
    c.thr0 = rr(0.04, 0.1); c.op = near ? rr(0.84, 0.96) : rr(0.6, 0.78); c.ph = RND();
    if (at) { c.x = at[0]; c.y = at[1]; } else if (near) { // upwind of the sun: it drifts past it while it lives
      c.x = d.sx - U * rr(0.1, 0.5) - (mid ? 0 : W0 * 0.2); c.y = d.sy + U * rr(-0.2, 0.26);
    } else { c.x = rr(-0.1, 0.85) * w; c.y = rr(0.1, 0.78) * h; }
    c.dirty = true;
    return c;
  }

  function make(w, h, sc) {
    const pv = h < 90, U = pv ? Math.min(w, h * 1.8) : Math.min(w, h);
    const d = { w, h, pv, U, k: Math.max(0.35, U / 700), g: pv ? 1 : 2, sx: w * (pv ? 0.66 : 0.66), sy: h * (pv ? 0.36 : 0.25), sr: Math.max(2.2, 9 * sc),
      phase: 0, f: 0, lut: null, lutKey: '', clouds: [] };
    const U2 = d.U;
    // the first sky: a lens just under the sun, a patch beside it, a wisp above, plain ones farther off
    d.clouds.push(spawn(d, {}, true, true, [d.sx - U2 * 0.12, d.sy + U2 * 0.14], 0));
    d.clouds.push(spawn(d, {}, true, true, [d.sx + U2 * 0.24, d.sy - U2 * 0.05], 1));
    d.clouds.push(spawn(d, {}, true, true, [d.sx - U2 * 0.44, d.sy - U2 * 0.12], 2));
    if (!pv) { d.clouds.push(spawn(d, {}, true, true, [d.sx - U2 * 0.5, d.sy + U2 * 0.36], 2)); for (let i = 0; i < 3; i++) d.clouds.push(spawn(d, {}, false, true)); }
    return d;
  }

  /** Colour a cloud from its thickness map: white, shaded where thick, iridescent where thin and near the sun. */
  function paint(d, c) {
    const { gw, gh, tau, hue, img } = c, D = img.data, lut = d.lut, g = c.W0 / gw, gy = c.H0 / gh;
    const x0 = c.x - c.W0 / 2, y0 = c.y - c.H0 / 2, iU = 1 / d.U, sx = d.sx, sy = d.sy, thr = c.thr, op = c.op, hv = c.hv;
    const ph = 2 + ((d.phase + c.ph) % 1);
    // how near the sun the cloud comes at all: far ones skip the colour work
    const ex = Math.max(x0 - sx, 0, sx - x0 - c.W0), ey = Math.max(y0 - sy, 0, sy - y0 - c.H0), near = Math.hypot(ex, ey) * iU < 0.66;
    let o = 0;
    for (let j = 0; j < gh; j++) {
      const dy = y0 + (j + 0.5) * gy - sy, dy2 = dy * dy;
      for (let i = 0; i < gw; i++, o += 4) {
        const idx = j * gw + i, v = tau[idx] - thr;
        if (v <= 0) { D[o + 3] = 0; continue; }
        let r = 250, gg = 252, b = 255, iri = 0, lit = 0;
        if (near) {
          const dx = x0 + (i + 0.5) * g - sx, dist = Math.sqrt(dx * dx + dy2) * iU;
          lit = 1 - sm(0.06, 0.62, dist);
          const prox = lit * sm(0.012, 0.07, dist); // the glare right at the sun washes the colours out
          iri = prox * (0.5 + 0.5 * (1 - sm(0.03, 0.55, v)));
          if (iri > 0.01) { // broad, uneven bands: by the thickness, the distance from the sun, a slow wander
            const li = (((v * hv + dist * 1.3 + hue[idx] * 0.9 + ph) * 256) | 0) % 256 * 3, m = Math.min(1, iri * 1.05);
            r += (lut[li] - r) * m; gg += (lut[li + 1] - gg) * m; b += (lut[li + 2] - b) * m;
          }
        }
        const sh = sm(0.35, 0.9, v) * 0.26 * (1 - 0.7 * lit); // a thick middle is a little grey, less so in the sun
        r += (194 - r) * sh; gg += (208 - gg) * sh; b += (228 - b) * sh;
        D[o] = r; D[o + 1] = gg; D[o + 2] = b;
        D[o + 3] = 255 * op * sm(0, 0.32, v) * (0.55 + 0.45 * sm(0.15, 0.75, v));
      }
    }
    c.cx.putImageData(img, 0, 0);
  }

  window.BG_DAY.aurora = (bg, ctx, w, h) => {
    const d = DAY.state(bg, make);
    d.f++;
    DAY.sky(bg, ctx, w, h, SKY);
    if (!d.lut || d.f % 30 === 0) { // the accent colour may change while it runs
      const acc = typeof fxColors === 'function' ? fxColors() : [[143, 115, 255], [194, 102, 232], [255, 138, 91]], key = acc.join('|');
      if (key !== d.lutKey) { d.lutKey = key; d.lut = makeLut(acc); for (const c of d.clouds) c.dirty = true; }
    }
    d.phase = (d.phase + 0.0026) % 1; // the bands flow slowly through the clouds
    DAY.sun(ctx, d.sx, d.sy, d.sr);
    ctx.imageSmoothingEnabled = true;
    for (let i = 0; i < d.clouds.length; i++) {
      const c = d.clouds[i];
      c.age++; c.x += c.vx; c.y += c.vy;
      if (c.age >= c.dur || c.x - c.W0 / 2 > w + 8) spawn(d, c, c.near, false);
      // it forms from its thickest part out, breathes a little, and evaporates from its thin edges
      const p = sm(0, 330, c.age) * (1 - sm(c.dur - 420, c.dur, c.age));
      c.thr = 1 - p * (1 - c.thr0) + 0.03 * Math.sin(c.age * 0.005 + c.ph * TAU) * p;
      if (c.dirty || (d.f + i) % (c.near ? 3 : 6) === 0) { paint(d, c); c.dirty = false; }
      ctx.drawImage(c.cv, c.x - c.W0 / 2, c.y - c.H0 / 2, c.W0, c.H0);
    }
  };
})();
