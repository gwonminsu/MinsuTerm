'use strict';
/* global DAY, campfireVideo */
/*
 * 캠프파이어 on a light page: the night scene as it is (the footage of the fire and the camp, the sparks), only the
 * campsite behind it painted lighter. Also here: the campsite painter (CAMPSITE_PAINT), which the night scene uses too.
 */
(() => {
  const TAU = Math.PI * 2;

  /** The campsite's colours by day: sky (top, horizon), the wood (far, near), the clearing (back, middle, front), the bare earth. */
  const SITE_DAY = { sky: ['#a6c9e8', '#ddedf4'], wood: ['#93b29e', '#6c9a70'], ground: ['#a5c27a', '#bccb88', '#c4b584'], dirt: [196, 164, 118, 202, 176, 130] };
  /** A campsite drawn once per size, framed like the night footage (fire left of centre, low). P: its colours. */
  function campsite(w, h, dx, dy, dw, dh, fx, fy, P = SITE_DAY) {
    const L = DAY.layer(w, h), x = L.x, r = DAY.rng(7406);
    const hz = dy + dh * 0.5; // where the wood meets the clearing
    const sky = x.createLinearGradient(0, 0, 0, hz);
    sky.addColorStop(0, P.sky[0]); sky.addColorStop(1, P.sky[1]);
    x.fillStyle = sky; x.fillRect(0, 0, w, hz + 2);
    x.filter = `blur(${Math.max(1, dh * 0.006)}px)`;
    for (const [col, top, bot, rad] of [[P.wood[0], 0.22, 0.5, 0.05], [P.wood[1], 0.3, 0.52, 0.065]]) {
      x.fillStyle = col;
      x.fillRect(-20, dy + dh * (top + bot) / 2, w + 40, hz - dy - dh * (top + bot) / 2 + 2);
      for (let px = -dh * 0.05; px < w + dh * 0.05; px += dh * rad * (0.7 + r() * 0.5)) {
        const rr = dh * rad * (0.8 + r() * 0.6), cy = dy + dh * (top + r() * (bot - top) * 0.6) + rr;
        x.beginPath(); x.arc(px, cy, rr, 0, TAU); x.fill();
        x.fillRect(px - rr, cy, rr * 2, hz - cy + 2);
      }
    }
    const gr = x.createLinearGradient(0, hz, 0, h);
    gr.addColorStop(0, P.ground[0]); gr.addColorStop(0.45, P.ground[1]); gr.addColorStop(1, P.ground[2]);
    x.fillStyle = gr; x.fillRect(-20, hz, w + 40, h - hz + 20);
    x.save();
    x.translate(fx, fy + dh * 0.2); x.scale(1, 0.32);
    const dirt = x.createRadialGradient(0, 0, 0, 0, 0, dh * 0.42);
    const [r0, g0, b0, r1, g1, b1] = P.dirt;
    dirt.addColorStop(0, `rgba(${r0},${g0},${b0},0.95)`); dirt.addColorStop(0.6, `rgba(${r1},${g1},${b1},0.6)`); dirt.addColorStop(1, `rgba(${r1},${g1},${b1},0)`);
    x.fillStyle = dirt; x.beginPath(); x.arc(0, 0, dh * 0.42, 0, TAU); x.fill();
    x.restore();
    x.filter = 'none';
    return L.c;
  }
  window.CAMPSITE_PAINT = campsite;

  /** The campsite on a light page: the night one brightened (the owner: keep the night scene, only the background lighter). */
  const SITE_LIGHT = { sky: ['#8ea4cc', '#d8d2e4'], wood: ['#62788c', '#4e6474'], ground: ['#7f8c7c', '#8c9381', '#888170'], dirt: [178, 128, 86, 152, 112, 76] };

  window.BG_DAY.campfire = (bg, ctx, w, h) => {
    const v = campfireVideo();
    const ready = v.readyState >= 2 && v.videoWidth;
    const vw = ready ? v.videoWidth : 960, vh = ready ? v.videoHeight : 540;
    const k = Math.max(w / vw, h / vh);
    const dw = vw * k, dh = vh * k, dx = (w - dw) * 0.4, dy = h - dh; // framed as at night: the fire left of centre, low
    const fx = dx + dw * 0.3, fy = dy + dh * 0.57;
    const d = bg.day || (bg.day = {});
    const id = `${w}x${h}|${vw}x${vh}`;
    if (!d.site || d.site.id !== id) d.site = { id, c: campsite(w, h, dx, dy, dw, dh, fx, fy, SITE_LIGHT) };
    ctx.drawImage(d.site.c, 0, 0, w, h);
    if (!ready) return;
    // the footage as at night (the fire, its light, the camp in it), lifted: its dark camp greys come up toward the lighter
    // campsite while the fire, already bright, stays a fire
    ctx.filter = 'brightness(1.85) saturate(1.1)';
    ctx.drawImage(v, dx, dy, dw, dh);
    ctx.filter = 'none';
    // sparks leaping up from the fire (as at night, in a colour that shows on the lighter ground)
    if (bg.items.length < Math.max(3, Math.min(24, Math.round(dh / 30))) && Math.random() < 0.3) {
      bg.items.push({ x: fx + (Math.random() - 0.5) * dh * 0.2, y: fy + (Math.random() - 0.3) * dh * 0.12, vx: (Math.random() - 0.35) * dh * 0.0014, vy: -(0.0022 + Math.random() * 0.004) * dh, life: 1, d: 0.006 + Math.random() * 0.012, r: dh * (0.0015 + Math.random() * 0.002), ph: Math.random() * 6 });
    }
    for (const sp of bg.items) {
      sp.ph += 0.2; sp.x += sp.vx + Math.sin(sp.ph) * dh * 0.0004; sp.y += sp.vy; sp.vy *= 0.992; sp.life -= sp.d;
      const al = Math.max(0, sp.life) * (0.6 + 0.4 * Math.sin(sp.ph * 2.3));
      ctx.fillStyle = `rgba(255,${Math.round(130 + 70 * sp.life)},${Math.round(40 + 50 * sp.life)},${al})`;
      ctx.beginPath(); ctx.arc(sp.x, sp.y, Math.max(0.5, sp.r * (0.6 + 0.4 * sp.life)), 0, Math.PI * 2); ctx.fill();
    }
    bg.items = bg.items.filter((sp) => sp.life > 0);
  };
})();
