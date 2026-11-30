'use strict';
/* global DAY */
/*
 * 맑은 하늘 (별밤 by day): cumulus clouds drift across a clear sky at three depths (the far ones small, hazy and low
 * near the horizon, the near ones big and high), and the moon hangs pale in the daylight.
 */
(() => {
  const DEPTHS = [ // scale, count, speed (px a frame), band of the sky (top, bottom), haze
    { s: 0.38, n: 7, v: 0.07, y0: 0.5, y1: 0.72, haze: 0.62 },
    { s: 0.62, n: 5, v: 0.14, y0: 0.26, y1: 0.55, haze: 0.8 },
    { s: 1, n: 3, v: 0.26, y0: 0.04, y1: 0.36, haze: 0.95 },
  ];
  const cloudFor = (seed, size, di) => DAY.cloud(seed, size, di === 0 ? { shade: 'rgba(150,175,205,0.45)', lit: '#f6fafe' } : { shade: 'rgba(118,142,172,0.55)' });
  function make(w, h, sc) {
    const r = DAY.rng(20261130);
    const clouds = [];
    DEPTHS.forEach((D, di) => {
      for (let i = 0; i < D.n; i++) {
        const size = (150 + r() * 150) * D.s * Math.max(0.35, sc);
        clouds.push({ di, size, spr: cloudFor(4000 + di * 97 + i * 13, size, di), x: r() * (w + size) - size, y: h * (D.y0 + r() * (D.y1 - D.y0)), v: D.v * (0.75 + r() * 0.5) * Math.max(0.5, sc) });
      }
    });
    return { clouds, r };
  }
  window.BG_DAY.stars = (bg, ctx, w, h) => {
    const d = DAY.state(bg, make);
    DAY.sky(bg, ctx, w, h);
    // the day moon: a pale disc, its seas faint, low contrast against the blue
    const mr = Math.max(4, 15 * (bg.sc || 1)), mx = w * 0.8, my = h * 0.17;
    ctx.globalAlpha = 0.72;
    ctx.fillStyle = '#f4f7fb';
    ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(160,180,205,0.35)';
    for (const [dx, dy, rr] of [[-0.3, -0.2, 0.28], [0.25, 0.1, 0.22], [-0.05, 0.35, 0.18]]) { ctx.beginPath(); ctx.arc(mx + dx * mr, my + dy * mr, rr * mr, 0, Math.PI * 2); ctx.fill(); }
    ctx.globalAlpha = 1;
    for (const c of d.clouds) {
      c.x += c.v;
      if (c.x > w + 10) { // round again from the left, at another height in its band
        const D = DEPTHS[c.di];
        c.x = -c.size - 10 - d.r() * 60;
        c.y = h * (D.y0 + d.r() * (D.y1 - D.y0));
      }
      ctx.globalAlpha = DEPTHS[c.di].haze;
      ctx.drawImage(c.spr.c, c.x, c.y, c.spr.w, c.spr.h);
    }
    ctx.globalAlpha = 1;
  };
})();
