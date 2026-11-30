'use strict';
/* global fxColors */
/*
 * 보케 by day: the night scene's soft light discs, drifting the same way, in the accent colours. At night they add
 * light ('lighter'); a light page has no dark to add light to, so here they are laid on as colour, about three times
 * as strong, so they still read as out-of-focus lights.
 */
(() => {
  const A = (c, m) => `rgba(${c[0]},${c[1]},${c[2]},${m})`;
  window.BG_DAY.bokeh = (bg, ctx, w, h) => {
    const cols = fxColors();
    for (const b of bg.items) {
      b.ph += 0.01;
      b.x += b.vx; b.y += b.vy;
      if (b.y < -b.r) { b.y = h + b.r; b.x = Math.random() * w; }
      const al = Math.min(0.9, b.a * 3.4) * (0.7 + 0.3 * Math.sin(b.ph));
      const g = ctx.createRadialGradient(b.x, b.y, b.r * 0.2, b.x, b.y, b.r);
      g.addColorStop(0, A(cols[b.c], al));
      g.addColorStop(0.8, A(cols[b.c], al * 0.6));
      g.addColorStop(1, A(cols[b.c], 0));
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();
    }
  };
})();
