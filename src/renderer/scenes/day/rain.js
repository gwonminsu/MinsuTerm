'use strict';
/* global DAY */
/*
 * 비 by day: the night scene's slanted streaks, drawn the same way (same drops, speed, slant), under the grey sky of a
 * rainy day (the white page would be a dry one), in a cool blue-grey dark enough to read against it.
 */
(() => {
  const SKY = [[0, '#a3afbd'], [0.55, '#c3cad3'], [1, '#dde1e6']];
  window.BG_DAY.rain = (bg, ctx, w, h) => {
    DAY.sky(bg, ctx, w, h, SKY);
    ctx.strokeStyle = 'rgba(48,74,114,0.66)'; ctx.lineWidth = 1;
    ctx.beginPath();
    for (const d of bg.items) {
      d.y += d.v; d.x -= d.v * 0.25;
      if (d.y > h + 20) { d.y = -20; d.x = Math.random() * (w + 60); }
      ctx.moveTo(d.x, d.y); ctx.lineTo(d.x + d.l * 0.25, d.y - d.l);
    }
    ctx.stroke();
  };
})();
