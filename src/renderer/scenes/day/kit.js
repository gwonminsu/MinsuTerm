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
  /** The day scene's own state: made by init(w, h) the first time, again after a resize or another kind. */
  state(bg, init) {
    if (!bg.day) bg.day = init(bg.w, bg.h, bg.sc || 1) || {};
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
  /**
   * A cumulus cloud drawn once: soft round puffs on a flat base, lit from above (white tops, grey-blue shade below).
   * size: its width in CSS pixels. → { c, w, h }, drawn with ctx.drawImage(cloud.c, x, y, cloud.w, cloud.h).
   */
  cloud(seed, size, { shade = 'rgba(120,145,175,0.55)', lit = '#ffffff' } = {}) {
    const r = DAY.rng(seed);
    const W = size, H = size * 0.62, base = H * 0.8;
    const L = DAY.layer(W, H);
    const x = L.x;
    // a dome: the puffs along the base swell toward a peak a little off the middle, smaller ones heaped on top
    const puffs = [];
    const n = 6 + Math.floor(r() * 4), peak = 0.42 + r() * 0.16;
    for (let i = 0; i < n; i++) {
      const f = (i + 0.5) / n;
      const bell = Math.exp(-((f - peak) ** 2) / 0.07);
      const rad = W * (0.065 + 0.13 * bell) * (0.85 + r() * 0.3);
      puffs.push({ x: W * (0.1 + 0.8 * f) + (r() - 0.5) * W * 0.03, y: base - rad * 0.55 - bell * H * 0.1, r: rad });
    }
    for (let k = 0, m = 2 + Math.floor(r() * 3); k < m; k++) {
      const p = puffs[Math.max(0, Math.min(n - 1, Math.round(peak * n - 1.5 + r() * 3)))];
      const rad = p.r * (0.5 + r() * 0.25);
      puffs.push({ x: p.x + (r() - 0.5) * p.r, y: p.y - p.r * (0.45 + r() * 0.25), r: rad });
    }
    const soft = Math.max(0.6, W * 0.005);
    x.filter = `blur(${soft}px)`;
    // the shade (the cloud's whole body, seen from below), then the sunlit part, lit from above
    for (const p of puffs) {
      x.fillStyle = shade;
      x.beginPath(); x.arc(p.x, p.y + p.r * 0.12, p.r, 0, Math.PI * 2); x.fill();
    }
    for (const p of puffs) {
      const g = x.createRadialGradient(p.x - p.r * 0.2, p.y - p.r * 0.35, 0, p.x, p.y - p.r * 0.1, p.r * 0.92);
      g.addColorStop(0, lit);
      g.addColorStop(0.72, lit);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g;
      x.beginPath(); x.arc(p.x, p.y - p.r * 0.1, p.r * 0.92, 0, Math.PI * 2); x.fill();
    }
    x.filter = 'none';
    // a flat underside: everything below the base fades out
    x.globalCompositeOperation = 'destination-out';
    const b = x.createLinearGradient(0, base - H * 0.04, 0, base + H * 0.08);
    b.addColorStop(0, 'rgba(0,0,0,0)');
    b.addColorStop(1, 'rgba(0,0,0,1)');
    x.fillStyle = b;
    x.fillRect(0, base - H * 0.04, W, H);
    x.globalCompositeOperation = 'source-over';
    return { c: L.c, w: W, h: H };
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
