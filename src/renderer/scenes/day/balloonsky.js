'use strict';
/* global BALLOON_COLS, BALLOON_R, BALLOON_CY, balloonSprite, DAY */
/*
 * 풍선 하늘 by day: the night scene's balloons drawn the same way (same sprites, drift, sway and strings), only less
 * see-through: the light-mode balloons were so faint they read as pastel ghosts on the light page.
 */
window.BG_DAY.balloonsky = (bg, ctx, w, h) => {
  const spr = bg.balloonSprites || (bg.balloonSprites = BALLOON_COLS.map((c) => balloonSprite(c)));
  DAY.sky(bg, ctx, w, h); // (a sky full of balloons is a blue sky, not the white page)
  const str = 'rgba(70,74,96,';
  for (const b of bg.items) {
    b.ph += 0.012 + b.z * 0.01;
    b.y -= b.v;
    const sway = Math.sin(b.ph) * (4 + b.z * 6);
    const x = b.x + sway;
    if (b.y < -b.r * 5) { b.y = h + b.r * 2; b.x = Math.random() * w; }
    const tilt = Math.cos(b.ph) * 0.09; // leans with the drift
    const a = 0.42 + b.z * 0.5;
    // string: from the knot, trailing behind the sway in two soft curves
    const kx = x + Math.sin(tilt) * b.r * 1.15, ky = b.y + Math.cos(tilt) * b.r * 1.15;
    const len = b.r * 3.4, lag = -Math.cos(b.ph) * b.r * 0.45;
    ctx.strokeStyle = str + (0.2 + b.z * 0.3) + ')';
    ctx.lineWidth = Math.max(0.5, 0.4 + b.z * 0.5);
    ctx.beginPath(); ctx.moveTo(kx, ky);
    ctx.bezierCurveTo(kx + lag, ky + len * 0.3, kx - lag * 0.8, ky + len * 0.62, kx + lag * 0.5, ky + len);
    ctx.stroke();
    // the balloon (pre-rendered sprite per colour, scaled)
    const im = spr[b.c];
    const scl = b.r / BALLOON_R;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.translate(x, b.y); ctx.rotate(tilt); ctx.scale(scl, scl);
    ctx.drawImage(im, -im.width / 2, -im.height * BALLOON_CY);
    ctx.restore();
  }
};
