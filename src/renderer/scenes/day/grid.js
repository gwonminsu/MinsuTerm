'use strict';
/* global fxColors, DAY */
/*
 * 신스웨이브 by day: the night scene's perspective grid and its glow over the horizon, drawn the same way (same lines,
 * same scroll), in the accent colours made strong enough for a light page: the glow band deeper, the lines a neon
 * stroke with a soft halo, shading from the accent's pink near the horizon to its violet in front.
 */
(() => {
  const A = (c, m) => `rgba(${c[0]},${c[1]},${c[2]},${m})`;
  window.BG_DAY.grid = (bg, ctx, w, h, t) => {
    const [a0, a1, a2] = fxColors();
    const hz = h * 0.55;
    // (the night sky is the dark page; a light page needs its own: a pastel vaporwave sky down to a peach horizon, and
    // the floor the grid lies on, a pale lavender plane)
    DAY.sky(bg, ctx, w, h, [[0, '#b9c3f2'], [0.3, '#d6c4f2'], [0.5, '#f5c8df'], [0.55, '#ffd9c6'], [0.5501, '#efe5f7'], [1, '#e2d6f2']], 'gridSky');
    const g = ctx.createLinearGradient(0, hz - 60, 0, hz + 10);
    // (at night the band just stops 10 px under the horizon, unseen on the dark; on a light page that cut is a hard
    // line, so here it peaks on the horizon and fades out by the same bottom edge)
    g.addColorStop(0, A(a2, 0)); g.addColorStop(60 / 70, A(a2, 0.62)); g.addColorStop(1, A(a2, 0));
    ctx.fillStyle = g; ctx.fillRect(0, hz - 60, w, 70);
    ctx.beginPath();
    const off = (t * 0.6) % 24;
    for (let i = 0; i < 18; i++) {
      const z = (i * 24 + off) / (18 * 24);
      const y = hz + (h - hz) * z * z;
      ctx.moveTo(0, y); ctx.lineTo(w, y);
    }
    for (let i = -12; i <= 12; i++) { ctx.moveTo(w / 2 + i * 14, hz); ctx.lineTo(w / 2 + i * (w / 7), h); }
    // the neon: a soft halo under the line, then the line itself
    ctx.strokeStyle = A(a1, 0.16); ctx.lineWidth = 3.2;
    ctx.stroke();
    const ln = ctx.createLinearGradient(0, hz, 0, h);
    ln.addColorStop(0, A(a1, 0.78)); ln.addColorStop(1, A(a0, 0.9));
    ctx.strokeStyle = ln; ctx.lineWidth = 1;
    ctx.stroke();
  };
})();
