'use strict';
/*
 * 낮 장면 (light mode): every background is the same place by day. A day scene registers itself as
 *   window.BG_DAY[kind] = (bg, ctx, w, h, t) => { … }
 * and app.js draws it instead of the night one whenever the light theme is on (the night scene is never inverted for
 * it). It keeps its state in bg.day, which app.js clears when the kind or the size changes; t counts frames (~30 fps).
 * Drawn at the background strength the user chose (60 % by default) over a near-white page, so it is painted to read
 * clearly there: real daylight colours, not washed-out greys. This file holds what the day scenes share: one daylight
 * sky, clouds drawn once and reused, the sun, a seeded random.
 */
window.BG_DAY = window.BG_DAY || {};
window.BG_DAY_STILL = window.BG_DAY_STILL || {}; // (a day scene may bring a still for the settings preview)

const DAY = window.DAY = {
  /** Seeded random in [0, 1). */
  rng(seed) {
    let a = seed | 0;
    return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  },
  /**
   * The day scene's own state: made by init(w, h, sc, was) the first time, again after a resize or another kind. After a
   * resize, was is the state it had before (the same kind), to keep what is costly to draw; otherwise null.
   */
  state(bg, init) {
    if (!bg.day) { bg.day = init(bg.w, bg.h, bg.sc || 1, bg.dayWas || null) || {}; bg.dayWas = null; }
    return bg.day;
  },
  /** An offscreen canvas at the device pixel ratio, drawn in CSS pixels. */
  layer(w, h, dpr = window.devicePixelRatio || 1) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w * dpr));
    c.height = Math.max(1, Math.round(h * dpr));
    const x = c.getContext('2d');
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { c, x, w, h };
  },
  /** The daylight sky (clear by default): a gradient from the zenith down to a pale horizon, drawn once per size. */
  SKY: { clear: [[0, '#6fa8dc'], [0.55, '#a9cdee'], [1, '#e6f1f8']], hazy: [[0, '#8fb5d6'], [0.6, '#c6dbeb'], [1, '#eef3f6']], overcast: [[0, '#9aa6b2'], [0.6, '#c2c9cf'], [1, '#e1e4e6']] },
  sky(bg, ctx, w, h, stops = DAY.SKY.clear, key = 'sky') {
    const d = bg.day || (bg.day = {});
    const id = `${key}|${w}x${h}|${JSON.stringify(stops)}`;
    if (!d[key] || d[key].id !== id) {
      const L = DAY.layer(w, h);
      const g = L.x.createLinearGradient(0, 0, 0, h);
      for (const [o, c] of stops) g.addColorStop(o, c);
      L.x.fillStyle = g;
      L.x.fillRect(0, 0, w, h);
      d[key] = { id, c: L.c };
    }
    ctx.drawImage(d[key].c, 0, 0, w, h);
  },
  /** Smooth value noise in [0, 1] at (x, y) for seed s (lattice 1 apart). */
  vnoise(x, y, s) {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const H = (i, j) => { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(s, 1442695041) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
    const a = H(xi, yi), b = H(xi + 1, yi), c = H(xi, yi + 1), d = H(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  },
  /** Fractal noise in about [0, 1]: oct octaves, each twice as fine and half as strong. */
  fbm(x, y, s, oct = 5) {
    let sum = 0, amp = 0.5, norm = 0;
    for (let i = 0; i < oct; i++) { sum += amp * DAY.vnoise(x, y, s + i * 101); norm += amp; x = x * 2.03 + 17.1; y = y * 2.01 - 9.3; amp *= 0.5; }
    return sum / norm;
  },
  /**
   * A cloud as a heap of vapour, worked out a few steps at a time (a generator: call next() until done; the last value
   * is the cloud, { c, w, h }). mask(u, v) — u, v across the cloud's box, 0 … 1 — says where the cloud is and how
   * thick (0 … 1).
   * Built the way a cumulus looks: big rounded lobes fill the mask, smaller ones boil up on their sunward side, and
   * smaller again on those (a cauliflower). Together they make the cloud's surface as seen from here; each point of it
   * is lit by the way it faces the sun (soft, as vapour scatters), darkened where a lobe nearer the sun stands in the
   * way (the shade between billows), lit by the blue sky from above and only by the ground from below. Thin edges and
   * the underside fray into wisps; a flat base (o.base) is kept dark and level.
   *   o: { lit, shade: [r, g, b], sun: [x, y] in the picture (default the upper left), base: the flat base (box units,
   *        or null), fray: how torn the edges are (0.05), thick: density multiplier, lobe: the big lobes' radius
   *        (box widths), grid: samples across (the picture is smoothed up from it), baseWob: how much the flat base wavers (box
   *        units, 0: ruled straight), lobeMix: how much the lobes
   *        shade it (0.35; less: one soft body, as a cumulus mostly looks), grad: how much greyer it grows down toward its
   *        base (0), tearSide: more torn toward the upwind (left) end (0) }
   */
  *vaporJob(seed, W, H, mask, o = {}) {
    const lit = o.lit || [255, 254, 250], shade = o.shade || [124, 142, 172];
    const gw = Math.max(24, Math.min(o.grid || 230, Math.round(W / 1.5))), gh = Math.max(14, Math.round((gw * H) / W));
    const R = DAY.rng((seed | 0) * 7 + 5), s = (seed | 0) * 7 + 3, fray = o.fray == null ? 0.05 : o.fray, thick = o.thick || 1;
    const lobeMix = o.lobeMix == null ? 0.35 : o.lobeMix, grad = o.grad || 0, tearSide = o.tearSide || 0;
    const base = o.base == null ? null : o.base * gh, baseWob = o.baseWob || 0;
    let sx = (o.sun || [-0.55, -0.72])[0], sy = (o.sun || [-0.55, -0.72])[1]; { const n = Math.hypot(sx, sy) || 1; sx /= n; sy /= n; }
    const M = (i, j) => mask((i + 0.5) / gw, (j + 0.5) / gh);
    const sm01 = (e0, e1, x) => { let k = (x - e0) / (e1 - e0); k = k < 0 ? 0 : k > 1 ? 1 : k; return k * k * (3 - 2 * k); };
    // 1. the lobes, in grid pixels: { x, y, r, z } (z: how far toward us its centre stands)
    const lobes = [], big = (o.lobe || 0.09) * gw;
    for (let y = big * 0.5; y < gh; y += big * 0.8) {
      for (let x = big * 0.5; x < gw; x += big * 0.8) {
        const px = x + (R() - 0.5) * big * 0.7, py = y + (R() - 0.5) * big * 0.7, m = M(px, py) * thick;
        if (m < 0.22) continue;
        lobes.push({ x: px, y: py, r: big * (0.55 + 0.55 * m) * (0.85 + R() * 0.3), z: big * (0.3 * m + R() * 0.25) });
      }
    }
    for (let lvl = 1; lvl <= 1; lvl++) { // smaller lobes boiling up on the sunward and upper side of the ones before
      const parents = lobes.filter((q) => (q.lvl || 0) === lvl - 1);
      for (const p of parents) {
        const n = 1 + Math.floor(R() * 2.4);
        for (let k = 0; k < n; k++) {
          const a = Math.atan2(sy - 0.6, sx * 0.6) + (R() - 0.5) * 2.4; // round the side toward the sun and the top
          const r = p.r * (0.5 + R() * 0.18), d = p.r * (0.55 + R() * 0.2);
          const x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d;
          if (M(x, y) < 0.1) continue;
          if (base != null && y + r * 0.3 > base) continue;
          lobes.push({ x, y, r, z: p.z + p.r * 0.35 + R() * r * 0.3, lvl });
        }
      }
    }
    yield;
    // 2. the surface: the lobes melted into one another (a smooth maximum of their heights, so no seam shows where two
    //    meet), its slope the surface's normal
    const N = gw * gh, E = new Float32Array(N), Z = new Float32Array(N).fill(-1e9), NX = new Float32Array(N), NY = new Float32Array(N), NZ = new Float32Array(N), RL = new Float32Array(N).fill(big);
    const kk = Math.max(0.6, big * 0.42);
    for (const q of lobes) {
      const x0 = Math.max(0, Math.floor(q.x - q.r)), x1 = Math.min(gw - 1, Math.ceil(q.x + q.r)), y0 = Math.max(0, Math.floor(q.y - q.r)), y1 = Math.min(gh - 1, Math.ceil(q.y + q.r));
      for (let j = y0; j <= y1; j++) {
        for (let i = x0; i <= x1; i++) {
          const dx = i + 0.5 - q.x, dy = j + 0.5 - q.y, d2 = dx * dx + dy * dy;
          if (d2 >= q.r * q.r) continue;
          E[j * gw + i] += Math.exp((q.z + Math.sqrt(q.r * q.r - d2)) / kk - 40);
        }
      }
    }
    // no lobe is a perfect ball: the surface heaves and dents a little (noise in the height)
    for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) { const p = j * gw + i; if (E[p] > 0) Z[p] = kk * (Math.log(E[p]) + 40) + (DAY.fbm(i / big * 0.9, j / big * 0.9, s + 11, 3) - 0.5) * big * 0.55; }
    const zAt = (i, j, z0) => { const p = Math.max(0, Math.min(gh - 1, j)) * gw + Math.max(0, Math.min(gw - 1, i)); return Z[p] < -1e8 ? z0 - big * 0.6 : Z[p]; };
    for (let j = 0; j < gh; j++) {
      for (let i = 0; i < gw; i++) {
        const p = j * gw + i;
        if (Z[p] < -1e8) continue;
        const z0 = Z[p], gx = (zAt(i + 1, j, z0) - zAt(i - 1, j, z0)) / 2, gy = (zAt(i, j + 1, z0) - zAt(i, j - 1, z0)) / 2;
        const n = Math.hypot(gx, gy, 1);
        NX[p] = -gx / n; NY[p] = -gy / n; NZ[p] = 1 / n;
      }
    }
    yield;
    // the heap's coverage blurred a little: 1 well inside, about ½ on its outline, 0 outside (the soft rim)
    const C = new Float32Array(N), T = new Float32Array(N), rb = Math.max(1, Math.round(big * 0.22));
    for (let p = 0; p < N; p++) C[p] = Z[p] > -1e8 ? 1 : 0;
    for (let pass = 0; pass < 2; pass++) {
      for (let j = 0; j < gh; j++) { let acc = 0; for (let i = -rb; i < gw + rb; i++) { if (i + rb < gw) acc += C[j * gw + i + rb]; if (i - rb - 1 >= 0) acc -= C[j * gw + i - rb - 1]; if (i >= 0 && i < gw) T[j * gw + i] = acc / (2 * rb + 1); } }
      for (let i = 0; i < gw; i++) { let acc = 0; for (let j = -rb; j < gh + rb; j++) { if (j + rb < gh) acc += T[(j + rb) * gw + i]; if (j - rb - 1 >= 0) acc -= T[(j - rb - 1) * gw + i]; if (j >= 0 && j < gh) C[j * gw + i] = acc / (2 * rb + 1); } }
    }
    const MB = new Float32Array(N), rm = Math.max(2, Math.round(gw / 11));
    for (let p = 0; p < N; p++) MB[p] = Z[p] > -1e8 ? 1 : 0;
    for (let pass = 0; pass < 2; pass++) {
      for (let j = 0; j < gh; j++) { let acc = 0; for (let i = -rm; i < gw + rm; i++) { if (i + rm < gw) acc += MB[j * gw + i + rm]; if (i - rm - 1 >= 0) acc -= MB[j * gw + i - rm - 1]; if (i >= 0 && i < gw) T[j * gw + i] = acc / (2 * rm + 1); } }
      for (let i = 0; i < gw; i++) { let acc = 0; for (let j = -rm; j < gh + rm; j++) { if (j + rm < gh) acc += T[(j + rm) * gw + i]; if (j - rm - 1 >= 0) acc -= T[(j - rm - 1) * gw + i]; if (j >= 0 && j < gh) MB[j * gw + i] = acc / (2 * rm + 1); } }
    }
    const mAt = (i, j) => MB[Math.max(0, Math.min(gh - 1, j)) * gw + Math.max(0, Math.min(gw - 1, i))], mk = gw / 2.6;
    yield;
    // 3. light and alpha
    const img = new ImageData(gw, gh), px = img.data;
    const lz = 0.55, ln = Math.hypot(sx, sy, lz), Lx = sx / ln, Ly = sy / ln, Lz = lz / ln, rise = lz / Math.hypot(sx, sy);
    const step = Math.max(1, gw / 90);
    for (let j = 0; j < gh; j++) {
      for (let i = 0; i < gw; i++) {
        const p = j * gw + i;
        if (Z[p] < -1e8) { px[p * 4 + 3] = 0; continue; }
        // a little grain on the surface, so it is vapour and not a polished ball
        const g1 = DAY.fbm(i / gw * 9, j / gw * 9, s, 3) - 0.5;
        // the big shape's way of facing (60 %), the lobes on it (35 %), a little grain
        const bx = -(mAt(i + 1, j) - mAt(i - 1, j)) * mk, by = -(mAt(i, j + 1) - mAt(i, j - 1)) * mk, bl = Math.hypot(bx, by, 1);
        const mm = 0.95 - lobeMix;
        let nx = (bx / bl) * mm + NX[p] * lobeMix + g1 * 0.2, ny = (by / bl) * mm + NY[p] * lobeMix + g1 * 0.2, nz = (1 / bl) * mm + NZ[p] * lobeMix;
        const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
        const lam = Math.max(0, (nx * Lx + ny * Ly + nz * Lz + 0.45) / 1.45); // wrapped: vapour lets light round the edge
        // shade: a lobe nearer the sun that rises above the line from here to the sun
        let occ = 0;
        for (let n = 1; n <= 14; n++) {
          const ii = Math.round(i + sx * step * n), jj = Math.round(j + sy * step * n);
          if (ii < 0 || jj < 0 || ii >= gw || jj >= gh) break;
          const over = Z[jj * gw + ii] - (Z[p] + step * n * rise);
          if (over > 0) occ = Math.max(occ, Math.min(1, over / (RL[p] * 0.5 + 1)));
        }
        const sky = 0.5 + 0.5 * Math.max(0, -ny); // faces up: more blue sky on it
        const bj = base == null ? 0 : baseWob ? base + (DAY.fbm((i / gw) * 3.2, 0.5, s + 21, 2) - 0.5) * baseWob * gh * 2 : base; // (the base here)
        const low = base != null ? Math.max(0, Math.min(1, (j - (bj - gh * 0.26)) / (gh * 0.26))) : Math.max(0, (j / gh - 0.6) * 2);
        let L = 0.2 + 0.95 * lam * (1 - 0.72 * occ) + 0.1 * sky - 0.42 * low - grad * sm01(0.25, 1, j / gh);
        L = Math.max(0, Math.min(1, L));
        const cool = (1 - L) * 0.25; // shadows take the sky's blue
        px[p * 4] = shade[0] + (lit[0] - shade[0]) * L - cool * 18;
        px[p * 4 + 1] = shade[1] + (lit[1] - shade[1]) * L - cool * 6;
        px[p * 4 + 2] = shade[2] + (lit[2] - shade[2]) * L + cool * 10;
        // alpha: solid where lobes are deep, thin at the rim of the heap, torn into wisps by noise there; the flat base
        const tear = DAY.fbm(i / gw * 14, j / gw * 14, s + 7, 3) - 0.5;
        const fr = fray + tearSide * (1 - i / gw) ** 2;
        let a = Math.max(0, Math.min(1, (C[p] - 0.28) / 0.55 + tear * (0.35 + fr * 6) * (1 - C[p] * 0.6)));
        if (base != null && j > bj - gh * 0.04) a *= Math.max(0, 1 - (j - bj + gh * 0.04) / (gh * (baseWob ? 0.14 : 0.1)) + tear * 0.6);
        px[p * 4 + 3] = 255 * a * a * (3 - 2 * a);
      }
      if (j % 24 === 23) yield;
    }
    const small = document.createElement('canvas'); small.width = gw; small.height = gh;
    small.getContext('2d').putImageData(img, 0, 0);
    const Lr = DAY.layer(W, H), x = Lr.x;
    x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
    x.filter = `blur(${Math.max(0.35, (W / gw) * 0.3).toFixed(2)}px)`; // (the sample grid smoothed away)
    x.drawImage(small, 0, 0, W, H);
    x.filter = 'none';
    return { c: Lr.c, w: W, h: H };
  },
  /** The same, all at once. */
  vapor(seed, W, H, mask, o) {
    const job = DAY.vaporJob(seed, W, H, mask, o);
    let r;
    while (!(r = job.next()).done);
    return r.value;
  },
  /** A cumulus's thickness over its box: domes of different heights heaped on a flat base (box units). */
  cumulus(seed, { base = 0.8, peak } = {}) {
    const r = DAY.rng(seed), n = 4 + Math.floor(r() * 4), pk = peak == null ? 0.38 + r() * 0.24 : peak, domes = [];
    for (let i = 0; i < n; i++) {
      const f = (i + 0.5) / n, bell = Math.exp(-((f - pk) ** 2) / 0.05);
      const rx = 0.1 + 0.12 * bell * (0.8 + r() * 0.4), ry = (0.12 + 0.4 * bell) * (0.75 + r() * 0.4);
      domes.push([0.1 + 0.8 * f + (r() - 0.5) * 0.04, base - ry * 0.55, rx, ry]);
    }
    for (let i = 0, m = 1 + Math.floor(r() * 3); i < m; i++) { // swelling turrets on the heap's top, near the peak
      const cx = pk + (r() - 0.5) * 0.2, rx = 0.11 + r() * 0.07, ry = rx * (1.1 + r() * 0.4);
      domes.push([cx, base - 0.3 - ry * 0.35 - r() * 0.06, rx, ry]);
    }
    return (u, v) => {
      let m = 0;
      for (const [cx, cy, rx, ry] of domes) { const f = 1 - ((u - cx) / rx) ** 2 - ((v - cy) / ry) ** 2; if (f > m) m = f; }
      if (m <= 0) return 0;
      const flat = v > base ? Math.max(0, 1 - (v - base) / 0.05) : 1; // the flat underside of a cumulus
      return Math.min(1, m) * flat; // (a gentle rise: the noise decides the outline)
    };
  },
  /**
   * A cumulus cloud drawn once, as water vapour (vapor). size: its width in CSS pixels. → { c, w, h }, drawn with
   * ctx.drawImage(cloud.c, x, y, cloud.w, cloud.h). shade / lit: the colours of its shaded and its sunlit parts; sun:
   * where the sun is, [x, y] (default the upper left).
   */
  cloud(seed, size, { shade = 'rgba(128,144,172,0.55)', lit = '#ffffff', sun } = {}) {
    const rgb = (c) => { const m = String(c).match(/\d+(\.\d+)?/g); if (/^#/.test(c)) { const h = c.slice(1).length === 3 ? c.slice(1).split('').map((ch) => ch + ch).join('') : c.slice(1); return [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16)); } return m ? m.slice(0, 3).map(Number) : [255, 255, 255]; };
    const W = size, H = size * 0.62;
    return DAY.vapor(seed, W, H, DAY.cumulus(seed), { shade: rgb(shade), lit: rgb(lit), sun, base: 0.8, grid: Math.min(220, Math.max(40, Math.round(W / 1.5))) });
  },
  /** The sun: a white disc with a warm glow (r: the disc's radius). */
  sun(ctx, x, y, r, glow = 'rgba(255,236,190,') {
    const g = ctx.createRadialGradient(x, y, r * 0.6, x, y, r * 7);
    g.addColorStop(0, `${glow}0.85)`);
    g.addColorStop(0.25, `${glow}0.35)`);
    g.addColorStop(1, `${glow}0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r * 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fffdf6';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  },
};
