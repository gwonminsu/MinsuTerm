'use strict';
/* global DAY, ambThunder */
/*
 * 뇌우 by day: the night scene's storm drawn the same way (the cloud band over the top, the same strikes at the same
 * moments, the same forked bolt and rain), under a daytime storm sky instead of the white page: overcast slate
 * grey, heavier above. The flash lights that sky up from grey, the bolt is a white core in a blue glow, the rain a darker
 * blue-grey.
 */
window.BG_DAY.thunder = (bg, ctx, w, h, t) => {
  const sc = bg.sc || 1;
  DAY.sky(bg, ctx, w, h, [[0, '#8a95a5'], [0.5, '#b0b8c2'], [1, '#d3d8dd']]); // a daytime storm sky, overcast
  const st = bg.storm;
  // lightning timing: a double flicker, then the light dies away
  if (t >= st.next) {
    if (bg.canvas.classList.contains('bg-layer')) ambThunder(); // the real background only, not a preview
    st.flash = t; st.next = t + 240 + Math.random() * 420;
    const R2 = Math.random;
    const make = (x, y, len, depth) => {
      const pts = [[x, y]];
      const stepY = 16 * sc;
      while (y < len) { x += (R2() - 0.5) * 30 * sc; y += stepY * (0.7 + R2() * 0.8); pts.push([x, y]); }
      const out = [{ pts, wgt: depth ? 0.45 : 1 }];
      if (!depth) for (let i = 0; i < 3; i++) { const p = pts[2 + ((R2() * (pts.length - 3)) | 0)]; if (p) out.push(...make(p[0], p[1], p[1] + (len - p[1]) * (0.3 + R2() * 0.4), 1)); }
      return out;
    };
    st.bolt = make(w * (0.12 + R2() * 0.76), 0, h * (0.45 + R2() * 0.35), 0);
  }
  const age = t - st.flash;
  const f = age < 0 ? 0 : age < 4 ? 1 : age < 8 ? 0.22 : age < 13 ? 0.85 : age < 70 ? 0.85 * (1 - (age - 13) / 57) : 0;
  // the cloud band over the top: a heavy slate grey, lifted toward white while the flash lights it
  const cl = ctx.createLinearGradient(0, 0, 0, h * 0.45);
  cl.addColorStop(0, `rgba(${Math.round(76 + 150 * f)},${Math.round(88 + 145 * f)},${Math.round(112 + 133 * f)},0.4)`);
  cl.addColorStop(1, 'rgba(76,88,112,0)');
  ctx.fillStyle = cl; ctx.fillRect(0, 0, w, h * 0.45);
  if (f > 0) { // the sky lights up from the clouds down
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, `rgba(236,240,255,${0.5 * f})`);
    sky.addColorStop(0.55, `rgba(150,165,240,${0.1 * f})`);
    sky.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
  }
  if (st.bolt && age >= 0 && age < 22) { // the bolt itself: a blue glow, a white-hot core
    const ba = age < 14 ? (age % 7 < 4 ? 1 : 0.4) : 1 - (age - 14) / 8;
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.shadowColor = 'rgba(70,90,255,0.95)'; ctx.shadowBlur = 14 * sc;
    for (const br of st.bolt) {
      ctx.strokeStyle = `rgba(78,92,232,${ba * br.wgt})`;
      ctx.lineWidth = Math.max(1.2, (2.4 * sc + 1.6) * br.wgt);
      ctx.beginPath(); br.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
    }
    ctx.shadowBlur = 0;
    for (const br of st.bolt) {
      ctx.strokeStyle = `rgba(255,255,255,${ba * br.wgt})`;
      ctx.lineWidth = Math.max(0.5, 1.2 * sc * br.wgt);
      ctx.beginPath(); br.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
    }
    ctx.restore();
  }
  // rain (a touch stronger while the sky is lit)
  ctx.lineWidth = 1;
  ctx.strokeStyle = `rgba(56,78,118,${0.52 + f * 0.15})`;
  ctx.beginPath();
  for (const d of bg.items) {
    d.y += d.v; d.x -= d.v * 0.3;
    if (d.y > h + 30) { d.y = -30; d.x = Math.random() * (w + 80); }
    ctx.moveTo(d.x, d.y); ctx.lineTo(d.x + d.l * 0.3, d.y - d.l);
  }
  ctx.stroke();
};
// the settings preview: a bolt, the clouds lit (as the night one)
window.BG_DAY_STILL.thunder = (bg) => { bg.storm.next = bg.t + 1; return 15; };
