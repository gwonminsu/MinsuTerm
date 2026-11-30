'use strict';
/* global DAY, fxColors */
/*
 * 워프 드라이브 by day: the night scene's streaking stars, the same rush from the centre with the same surges. Space
 * is not left as the white page: a tinted void, bright where the ship is headed and deepening toward the edges in the
 * accent's own violet (light enough for the terminal text), with a faint nebula wash of the other accent colours.
 * The stars stay light as at night, a little stronger, and pass from the bright centre into the deeper void; the
 * accent-coloured ones are a deeper shade of the accent so they still read against it.
 */
(() => {
  const A = (c, m) => `rgba(${c[0]},${c[1]},${c[2]},${m})`;
  const mix = (c, k, f) => c.map((v, i) => Math.round(v + (k[i] - v) * f));
  const WHITE = [255, 255, 255];
  /** The void, drawn once per size and accent. */
  function space(bg, w, h, a0, a1, a2) {
    const d = bg.day || (bg.day = {});
    const id = `${w}x${h}|${a0}|${a1}|${a2}`;
    if (d.space && d.space.id === id) return d.space.c;
    const L = DAY.layer(w, h), x = L.x;
    const cx = w / 2, cy = h / 2, R = Math.hypot(w, h) / 2;
    const g = x.createRadialGradient(cx, cy, 0, cx, cy, R);
    g.addColorStop(0, A(mix(a0, WHITE, 0.94), 1));
    g.addColorStop(0.2, A(mix(a0, WHITE, 0.72), 1));
    g.addColorStop(0.55, A(mix(mix(a0, [70, 62, 150], 0.3), WHITE, 0.28), 1));
    g.addColorStop(1, A(mix(a0, [66, 58, 146], 0.36), 1));
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    // a faint nebula wash: the other two accent colours, off to the sides
    for (const [c, fx, fy, fr, al] of [[a1, 0.8, 0.22, 0.55, 0.22], [a2, 0.16, 0.82, 0.5, 0.16]]) {
      const r = Math.max(w, h) * fr;
      const n = x.createRadialGradient(w * fx, h * fy, 0, w * fx, h * fy, r);
      n.addColorStop(0, A(c, al)); n.addColorStop(1, A(c, 0));
      x.fillStyle = n; x.fillRect(0, 0, w, h);
    }
    d.space = { id, c: L.c };
    return L.c;
  }
  window.BG_DAY.warp = (bg, ctx, w, h, t) => {
    const [a0, a1, a2] = fxColors();
    ctx.drawImage(space(bg, w, h, a0, a1, a2), 0, 0, w, h);
    const hot = mix(a2, [150, 24, 20], 0.3);
    const cx = w / 2, cy = h / 2, F = Math.max(w, h) * 0.5;
    ctx.lineCap = 'round';
    for (const s of bg.items) {
      s.pz = s.z;
      s.z -= 0.006 + 0.004 * (0.5 + 0.5 * Math.sin(t * 0.01)); // the speed surges and eases
      if (s.z <= 0.02) { s.x = (Math.random() - 0.5) * 2; s.y = (Math.random() - 0.5) * 2; s.z = 1; s.pz = 1; continue; }
      const x1 = cx + (s.x / s.pz) * F * 0.25, y1 = cy + (s.y / s.pz) * F * 0.25;
      const x2 = cx + (s.x / s.z) * F * 0.25, y2 = cy + (s.y / s.z) * F * 0.25;
      const al = Math.min(1, (1 - s.z) * 1.3) * 0.9;
      ctx.strokeStyle = s.x > 0 ? A(hot, al) : `rgba(250,252,255,${al})`;
      ctx.lineWidth = 0.4 + (1 - s.z) * 1.6;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    }
  };
})();
