'use strict';
/* global DAY, fxColors */
/*
 * 라바 램프 by day: the night scene's blobs, rising and sinking the same way, in the accent colours. At night the dark
 * stood in for the lamp's liquid; here the liquid is painted: a clear, cool-tinted liquid behind curved glass (a little
 * deeper toward the sides), warmed at the bottom by the bulb that heats the wax. The blobs, which add light at night
 * ('lighter'), are laid on as colour, about three times as strong, so the wax reads saturated.
 */
(() => {
  const A = (c, m) => `rgba(${c[0]},${c[1]},${c[2]},${m})`;
  /** The liquid, drawn once per size. */
  function liquid(bg, w, h) {
    const d = bg.day || (bg.day = {});
    const id = `${w}x${h}`;
    if (d.liquid && d.liquid.id === id) return d.liquid.c;
    const L = DAY.layer(w, h), x = L.x;
    const g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#cfd6f1'); g.addColorStop(0.55, '#e4e4f4'); g.addColorStop(0.85, '#f6e8e4'); g.addColorStop(1, '#fde2c6');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    // the glass curving away at the sides
    const s = x.createLinearGradient(0, 0, w, 0);
    s.addColorStop(0, 'rgba(92,96,150,0.16)'); s.addColorStop(0.18, 'rgba(92,96,150,0)'); s.addColorStop(0.82, 'rgba(92,96,150,0)'); s.addColorStop(1, 'rgba(92,96,150,0.16)');
    x.fillStyle = s; x.fillRect(0, 0, w, h);
    // the bulb's glow rising from below
    const b = x.createRadialGradient(w / 2, h * 1.08, 0, w / 2, h * 1.08, Math.max(w, h) * 0.55);
    b.addColorStop(0, 'rgba(255,214,160,0.55)'); b.addColorStop(1, 'rgba(255,214,160,0)');
    x.fillStyle = b; x.fillRect(0, 0, w, h);
    d.liquid = { id, c: L.c };
    return L.c;
  }
  window.BG_DAY.lavalamp = (bg, ctx, w, h) => {
    const [a0, a1, a2] = fxColors();
    ctx.drawImage(liquid(bg, w, h), 0, 0, w, h);
    for (const b of bg.items) {
      b.ph += 0.01;
      b.y += b.vy;
      if (b.y < -b.r) b.vy = Math.abs(b.vy); // warm up / cool down
      if (b.y > h + b.r) b.vy = -Math.abs(b.vy);
      const x = b.x + Math.sin(b.ph) * 30;
      const r = b.r * (1 + 0.15 * Math.sin(b.ph * 1.7));
      const c = [a0, a1, a2][b.c];
      const g = ctx.createRadialGradient(x, b.y, 0, x, b.y, r);
      g.addColorStop(0, A(c, 0.74)); g.addColorStop(0.55, A(c, 0.42)); g.addColorStop(1, A(c, 0));
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.ellipse(x, b.y, r, r * (1.1 + 0.15 * Math.sin(b.ph * 2.3)), 0, 0, Math.PI * 2); ctx.fill();
    }
  };
})();
