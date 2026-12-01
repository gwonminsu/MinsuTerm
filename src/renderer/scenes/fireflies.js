'use strict';
/*
 * 반딧불 (dark mode; by day 민들레 홀씨, scenes/day/fireflies.js): a summer meadow at the edge of a wood, the hour after
 * sunset. Low in the west (left) the sky still holds a little deep-teal afterglow under a deepening blue with the first
 * stars. Behind the wood a far line of hills; the wood itself is broad-leaved crowns (clumps of rounded masses, their
 * tops catching a little skylight) with a few spruces, taller and nearer on the right, opening on the left. A thin
 * ground mist lies along the foot of the trees and drifts. The meadow runs forward from the trees, its grass tips
 * catching a little light at the back; tall grass, timothy heads and a few umbels stand in silhouette along the bottom.
 * The fireflies are like the common Photinus: the males fly low over the grass and along the edge of the wood, each
 * flashing every two to four seconds — a quick yellow-green flash of well under a second while it climbs, so the light draws
 * a short J — and dark in between. The females sit in the grass and answer with a weaker, shorter flash. Near ones are
 * bigger and brighter and their light falls on the grass round them; far ones are points along the trees, softened by
 * the mist.
 */
(function () {
  const K = window.SceneKit;
  window.BG_EXT = window.BG_EXT || {};
  window.BG_PV_STILL = window.BG_PV_STILL || {};
  const TAU = Math.PI * 2, RND = Math.random;
  const rr = (a, b) => a + (b - a) * RND();
  const FLASH = 22, FEMALE_FLASH = 11; // frames lit (the background runs at about 30 a second)

  /** A soft yellow-green light, drawn once: the core near white, the halo the colour of the firefly's lamp. */
  function glowSprite() {
    const c = document.createElement('canvas'); c.width = c.height = 96;
    const x = c.getContext('2d'), g = x.createRadialGradient(48, 48, 0, 48, 48, 48);
    g.addColorStop(0, 'rgba(255,255,232,1)'); g.addColorStop(0.06, 'rgba(246,255,190,0.95)'); g.addColorStop(0.16, 'rgba(214,255,120,0.5)');
    g.addColorStop(0.38, 'rgba(170,236,86,0.14)'); g.addColorStop(0.7, 'rgba(140,210,70,0.035)'); g.addColorStop(1, 'rgba(140,210,70,0)');
    x.fillStyle = g; x.fillRect(0, 0, 96, 96);
    return c;
  }
  /** The light a near firefly throws on the grass: very soft and wide. */
  function groundSprite() {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(150,210,90,0.22)'); g.addColorStop(0.5, 'rgba(120,180,70,0.07)'); g.addColorStop(1, 'rgba(120,180,70,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    return c;
  }

  /** A broad-leaved crown: rounded masses heaped round a trunk, small bumps along the rim (leaf clusters). */
  function crown(c, R, x, base, ht, wd) {
    const n = 6 + Math.floor(R() * 5);
    for (let i = 0; i < n; i++) {
      const k = i / (n - 1);
      const cx = x + (R() - 0.5) * wd * 0.8, cy = base - ht * (0.32 + 0.58 * (1 - Math.abs(k - 0.5) * 1.2) * (0.7 + R() * 0.3));
      const r = wd * (0.2 + R() * 0.16);
      c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.fill();
      for (let j = 0; j < 7; j++) { // leaf clusters along the upper rim
        const a = Math.PI * (1.05 + R() * 0.9), rb = r * (0.18 + R() * 0.2);
        c.beginPath(); c.arc(cx + Math.cos(a) * r * 0.92, cy + Math.sin(a) * r * 0.92, rb, 0, TAU); c.fill();
      }
    }
    c.fillRect(x - wd * 0.45, base - ht * 0.35, wd * 0.9, ht * 0.35 + 2);
  }
  /** A spruce: a narrow spire of drooping tiers. */
  function spruce(c, R, x, base, ht, wd) {
    const tiers = 9 + Math.floor(R() * 5);
    c.beginPath(); c.moveTo(x, base - ht);
    for (let i = 1; i <= tiers; i++) { const k = i / tiers, y = base - ht * (1 - k) * 0.96, hw = wd * 0.5 * k ** 0.85 * (0.85 + R() * 0.3); c.lineTo(x + hw, y + ht * 0.015); c.lineTo(x + hw * 0.55, y - ht * 0.012); }
    c.lineTo(x + wd * 0.08, base); c.lineTo(x - wd * 0.08, base);
    for (let i = tiers; i >= 1; i--) { const k = i / tiers, y = base - ht * (1 - k) * 0.96, hw = wd * 0.5 * k ** 0.85 * (0.85 + R() * 0.3); c.lineTo(x - hw * 0.55, y - ht * 0.012); c.lineTo(x - hw, y + ht * 0.015); }
    c.closePath(); c.fill();
  }

  function build(bg, V) {
    const { W, H, u, pv } = V, R = K.rng(7213), z = pv ? 0.6 : 1;
    const hz = Math.round(H * 0.7); // the foot of the wood, where the meadow begins
    const S = { hz, glow: glowSprite(), ground: groundSprite() };

    // 1. the sky: deep blue overhead, the afterglow low on the left, stars thinning into it
    const [sky, sx] = K.layer(W, hz + 4, bg.dpr);
    const g = sx.createLinearGradient(0, 0, 0, hz);
    g.addColorStop(0, '#03060e'); g.addColorStop(0.5, '#07101d'); g.addColorStop(0.82, '#0c1925'); g.addColorStop(1, '#11222a');
    sx.fillStyle = g; sx.fillRect(0, 0, W, hz + 4);
    K.glow(sx, W * 0.1, hz, u * 0.95, [[0, 'rgba(46,86,90,0.34)'], [0.45, 'rgba(30,62,72,0.14)'], [1, 'rgba(20,40,52,0)']], 1.7, 0.42);
    const ns = Math.round((W * hz) / 2300);
    for (let i = 0; i < ns; i++) {
      const y = hz * 0.92 * R() ** 1.5, x = R() * W, hi = 1 - y / hz, b = R() ** 3;
      const glowOff = Math.max(0.2, 1 - Math.exp(-((x / W - 0.1) ** 2) / 0.08) * (1 - hi) * 1.4); // fewer in the afterglow
      sx.fillStyle = `rgba(226,232,255,${((0.12 + 0.7 * b) * (0.25 + 0.75 * hi) * glowOff).toFixed(3)})`;
      sx.beginPath(); sx.arc(x, y, (0.35 + b * 1.05) * z, 0, TAU); sx.fill();
    }
    S.sky = sky;

    // 2. the land: far hills, the wood (two rows), the meadow with its grass, all one layer
    const [land, lx] = K.layer(W, H, bg.dpr);
    const N = 64, far = K.ridge(R, N, 0.55);
    lx.fillStyle = '#0b1620'; K.fillRidge(lx, far, -4, W + 4, hz - u * 0.05, u * 0.06, hz + 4);
    // the wood's height along x: low and broken on the left (the meadow opens there), tall and near on the right
    const woodH = (x) => { const k = x / W; return u * (0.05 + 0.1 * (0.5 + 0.5 * Math.tanh((k - 0.45) * 6)) + 0.03 * Math.sin(k * 17 + 1.3)); };
    for (const [row, col, sc] of [[0, '#0a141b', 0.82], [1, '#060c10', 1]]) {
      lx.fillStyle = col;
      const base = hz + (row ? u * 0.012 : -u * 0.008);
      for (let x = -30; x < W + 30;) {
        const k = x / W, wh = woodH(x) * sc * (0.75 + R() * 0.5);
        if (!row && k < 0.3 && R() < 0.45) { x += u * 0.05; continue; } // gaps in the far row on the left
        if (row && k < 0.42 && R() < 0.6) { x += u * 0.06; continue; } // the near row thins out where the meadow opens
        if (R() < 0.22) { const wd = wh * (0.28 + R() * 0.1); spruce(lx, R, x, base, wh * 1.25, wd); x += wd * (0.6 + R() * 0.6); }
        else { const wd = wh * (0.7 + R() * 0.5); crown(lx, R, x, base, wh, wd); x += wd * (0.45 + R() * 0.45); }
      }
    }
    // the tops of the crowns take a little light from the sky (only where there is wood: source-atop)
    lx.save(); lx.globalCompositeOperation = 'source-atop';
    const sheen = lx.createLinearGradient(0, hz - u * 0.25, 0, hz);
    sheen.addColorStop(0, 'rgba(90,120,134,0.16)'); sheen.addColorStop(0.5, 'rgba(70,96,110,0.05)'); sheen.addColorStop(1, 'rgba(70,96,110,0)');
    lx.fillStyle = sheen; lx.fillRect(0, 0, W, hz + 2); lx.restore();
    // the meadow
    const m0 = hz - u * 0.025, mk = (y) => (y - m0) / (H - m0);
    const mg = lx.createLinearGradient(0, m0, 0, H);
    mg.addColorStop(0, 'rgba(13,25,22,0)'); mg.addColorStop(mk(hz + u * 0.02), '#0d1916'); mg.addColorStop(mk(hz + (H - hz) * 0.35), '#0a1311'); mg.addColorStop(1, '#040807');
    lx.fillStyle = mg; lx.fillRect(0, m0, W, H - m0);
    lx.strokeStyle = '#08110f'; lx.lineCap = 'round';
    for (let x = -4; x < W + 4; x += (1.6 + R() * 2.6) * z) { // the taller grass along the wood's edge
      const y = hz + u * (0.006 + R() * 0.016), len = u * (0.008 + 0.026 * R() ** 1.6), lean = (R() - 0.5) * len * 0.7;
      lx.lineWidth = (0.7 + R() * 0.9) * z;
      lx.beginPath(); lx.moveTo(x, y + 2); lx.quadraticCurveTo(x + lean * 0.2, y - len * 0.6, x + lean, y - len); lx.stroke();
    }
    lx.lineCap = 'round';
    const ng = Math.round((W * (H - hz)) / (pv ? 40 : 14));
    for (let i = 0; i < ng; i++) { // grass: short and pale at the back, longer and darker coming forward
      const k = R() ** 1.15, y = hz + u * 0.01 + (H - hz) * k, x = R() * W, len = (1.5 + 16 * k ** 1.6) * z * (0.6 + R() * 0.8);
      const lean = (R() - 0.5) * len * 0.5;
      lx.strokeStyle = k < 0.45 ? `rgba(${70 + R() * 30},${96 + R() * 30},${92 + R() * 20},${(0.2 * (1 - k / 0.45) + 0.05).toFixed(3)})` : `rgba(8,16,13,${(0.5 + 0.4 * k).toFixed(3)})`;
      lx.lineWidth = (0.5 + k * 1.1) * z;
      lx.beginPath(); lx.moveTo(x, y); lx.quadraticCurveTo(x + lean * 0.2, y - len * 0.6, x + lean, y - len); lx.stroke();
    }
    S.land = land;

    // 3. ground mist along the foot of the wood: a wide strip that drifts (drawn twice side by side)
    const MW = Math.round(W * 1.4), MH = Math.round(u * 0.16);
    const [mist, mx] = K.layer(MW, MH, bg.dpr);
    for (let i = 0; i < 34; i++) {
      const x = R() * MW, y = MH * (0.5 + (R() - 0.5) * 0.4), rx = u * (0.08 + R() * 0.16);
      K.glow(mx, x, y, rx, [[0, 'rgba(120,150,160,0.11)'], [1, 'rgba(120,150,160,0)']], 1, 0.22);
      if (x < rx) K.glow(mx, x + MW, y, rx, [[0, 'rgba(120,150,160,0.11)'], [1, 'rgba(120,150,160,0)']], 1, 0.22); // (seamless at the wrap)
      if (x > MW - rx) K.glow(mx, x - MW, y, rx, [[0, 'rgba(120,150,160,0.11)'], [1, 'rgba(120,150,160,0)']], 1, 0.22);
    }
    S.mist = mist; S.MW = MW; S.MH = MH; S.mistY = hz - MH * 0.55;

    // 4. the near grass in silhouette: blades, timothy heads, a few umbels
    const [front, fx] = K.layer(W, H, bg.dpr);
    fx.strokeStyle = '#020504'; fx.fillStyle = '#020504'; fx.lineCap = 'round';
    for (let x = -4; x < W + 4; x += (2.2 + R() * 2.4) * z) {
      const len = u * (0.03 + 0.09 * R() ** 2), lean = (R() - 0.5) * len * 0.6;
      fx.lineWidth = (1 + R() * 1.6) * z;
      fx.beginPath(); fx.moveTo(x, H + 2); fx.quadraticCurveTo(x + lean * 0.15, H - len * 0.6, x + lean, H - len); fx.stroke();
    }
    const stems = Math.round(W / (pv ? 70 : 36));
    for (let i = 0; i < stems; i++) {
      const x = R() * W, ht = u * (0.12 + R() * 0.16), lean = (R() - 0.5) * u * 0.05, tx = x + lean, ty = H - ht;
      fx.lineWidth = (0.9 + R() * 0.6) * z;
      fx.beginPath(); fx.moveTo(x, H + 2); fx.quadraticCurveTo(x + lean * 0.1, H - ht * 0.5, tx, ty); fx.stroke();
      const kind = R();
      if (kind < 0.55) { // timothy: a slim cylindrical head on top of the stem
        const hl = ht * (0.12 + R() * 0.06), a = Math.atan2(ty - (H - ht * 0.5), tx - (x + lean * 0.1));
        fx.lineWidth = (2.6 + R()) * z; fx.beginPath(); fx.moveTo(tx, ty); fx.lineTo(tx + Math.cos(a) * hl, ty + Math.sin(a) * hl); fx.stroke();
      } else if (kind < 0.8) { // an umbel (wild carrot): short rays under a flat-topped, slightly domed head of tiny flowers
        const rw = u * (0.009 + R() * 0.007), hy = ty - rw * 0.45;
        fx.lineWidth = 0.55 * z;
        for (let j = 0; j < 7; j++) { const ex = tx + (j / 6 - 0.5) * rw * 1.7; fx.beginPath(); fx.moveTo(tx, ty + rw * 0.25); fx.lineTo(ex, hy + rw * 0.12); fx.stroke(); }
        fx.beginPath(); fx.ellipse(tx, hy + rw * 0.06, rw * 0.8, rw * 0.14, 0, 0, TAU); fx.fill();
        for (let j = 0; j < 30; j++) { const dx = (R() * 2 - 1) * rw, dome = rw * 0.22 * (1 - (dx / rw) ** 2); fx.beginPath(); fx.arc(tx + dx, hy - dome * R(), rw * (0.09 + R() * 0.07), 0, TAU); fx.fill(); }
      } else { // a grass panicle: a few drooping side branches
        fx.lineWidth = 0.6 * z;
        for (let j = 0; j < 6; j++) { const yy = ty + j * ht * 0.025, s = j % 2 ? 1 : -1, l = ht * (0.06 + R() * 0.05); fx.beginPath(); fx.moveTo(tx, yy); fx.quadraticCurveTo(tx + s * l * 0.7, yy - l * 0.2, tx + s * l, yy + l * 0.5); fx.stroke(); }
      }
    }
    S.front = front;
    return S;
  }

  /*
   * The fireflies live in metres: each has a distance from the viewer (2.5 – 40 m, more of them near) and a height over
   * the grass up to the treetops, and is drawn where it is seen from eye height (EYE) with the eye level on the foot of the
   * wood. So a near one flying higher than the eye is seen against the sky, high in the picture; far ones gather in a
   * band along the trees; females sit in the grass. Sizes and speeds on screen follow the distance.
   */
  const EYE = 1.5;
  function init(V, S) {
    const { W, H } = V;
    const n = Math.round((W * H) / 5500) + 30, flies = [];
    for (let i = 0; i < n; i++) {
      const female = RND() < 0.18;
      const D = female ? rr(4, 40) : 2.5 * 16 ** (RND() ** 1.6), ht = female ? rr(0.05, 0.4) : 0.3 + 6 * RND() ** 1.3;
      flies.push({
        female, D, ht, home: ht, x: rr(0, W), a: rr(0, TAU), v: rr(0.0025, 0.0065), // m per frame (~0.08 – 0.2 m/s: an unhurried hover)
        d: Math.max(0, Math.min(1, 1 - Math.log(D / 2.5) / Math.log(16))), // nearness, 1 near
        P: female ? Math.round(rr(100, 180)) : Math.round(rr(60, 120)), ph: Math.floor(rr(0, 200)),
        r: Math.max(0.7, 7 / D) * V.z, trail: [],
      });
    }
    flies.sort((p, q) => q.D - p.D); // far first
    return { kind: 'fireflies', key: S.key, flies, F: H * 0.5 };
  }

  /** How bright a firefly is f frames into its cycle: a quick rise, a short hold, a fade; dark after. */
  function lamp(f, len) {
    if (f >= len) return 0;
    const rise = 2, hold = Math.round(len * 0.35);
    if (f < rise) return (f + 1) / (rise + 1);
    if (f < rise + hold) return 1;
    const k = (f - rise - hold) / (len - rise - hold);
    return (1 - k) ** 2;
  }

  function drawFly(ctx, S, q, e, add) {
    const R = q.r;
    if (e <= 0.01) { // between flashes: a faint ember on the near ones
      if (q.d > 0.6) { ctx.globalAlpha = 0.07 * q.d; ctx.drawImage(S.glow, q.x - R * 3, q.y - R * 3, R * 6, R * 6); }
      return;
    }
    // low over the grass, its light falls on the grass round it
    if (add && q.d > 0.45 && q.ht < 1.2) { ctx.globalAlpha = e * (q.female ? 0.5 : 0.9) * q.d; const G = R * 30; ctx.drawImage(S.ground, q.x - G, q.y - G * 0.55, G * 2, G * 1.3); }
    if (q.trail.length > 1) { // the J it draws as it climbs
      ctx.globalAlpha = 1;
      for (let i = 1; i < q.trail.length; i++) {
        const [x0, y0] = q.trail[i - 1], [x1, y1] = q.trail[i];
        ctx.strokeStyle = `rgba(214,255,120,${(0.35 * e * (i / q.trail.length)).toFixed(3)})`; ctx.lineWidth = Math.max(0.5, R * 0.7);
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
      }
    }
    const s = R * (q.female ? 9 : 13) * (0.55 + 0.45 * e);
    ctx.globalAlpha = Math.min(1, e * (q.female ? 0.6 : 1) * (0.7 + 0.3 * q.d));
    ctx.drawImage(S.glow, q.x - s, q.y - s, s * 2, s * 2);
  }

  window.BG_EXT.fireflies = function (bg, ctx, w, h, t) {
    const V = K.view(w, h, 0.8, 1.7), { W, H, u } = V;
    const S = K.scene(bg, V, () => build(bg, V));
    let st = bg.st;
    if (!st || st.kind !== 'fireflies' || st.key !== S.key) st = bg.st = init(V, S);
    ctx.save(); ctx.translate(0, -V.oy);
    ctx.drawImage(S.sky, 0, 0, W, S.hz + 4);
    ctx.drawImage(S.land, 0, 0, W, H);

    // move them: a slow wandering flight, held near their own height, climbing while lit (the J of the flash)
    const F = st.F, hz = S.hz;
    for (const q of st.flies) {
      const f = (t + q.ph) % q.P, len = q.female ? FEMALE_FLASH : FLASH;
      q.e = lamp(f, len);
      if (!q.female) {
        q.a += (RND() - 0.5) * 0.2;
        q.x += Math.cos(q.a) * q.v * F / q.D;
        q.ht += Math.sin(q.a) * q.v * 0.4 + (q.home - q.ht) * 0.01 + (q.e > 0 ? 0.011 * (f / len) : 0);
        q.ht = Math.max(0.1, q.ht);
        if (q.x < -30) q.x = W + 30; else if (q.x > W + 30) q.x = -30;
      }
      q.y = hz - (F * (q.ht - EYE)) / q.D;
      if (q.e > 0) { q.trail.push([q.x, q.y]); if (q.trail.length > 7) q.trail.shift(); } else if (q.trail.length) q.trail.length = 0;
    }
    const pass = (lo, hi, females) => {
      ctx.globalCompositeOperation = 'lighter';
      for (const q of st.flies) if (q.d >= lo && q.d < hi && q.female === females && q.y > -40 && q.y < H + 40) drawFly(ctx, S, q, q.e, true);
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    };
    pass(0, 0.45, false); // far ones along the wood, then the mist over them
    const off = ((t * 0.12 * (u / 700)) % S.MW);
    ctx.globalAlpha = 1;
    ctx.drawImage(S.mist, -off, S.mistY, S.MW, S.MH); ctx.drawImage(S.mist, S.MW - off, S.mistY, S.MW, S.MH);
    pass(0, 1.01, true); // the females answer from the grass
    pass(0.45, 0.9, false);
    ctx.drawImage(S.front, 0, 0, W, H);
    pass(0.9, 1.01, false); // the nearest fly in front of the tall grass
    ctx.restore();
  };

  // the picker's still: a few caught mid-flash, near and far
  window.BG_PV_STILL.fireflies = (bg) => {
    const st = bg.st;
    if (!st || st.kind !== 'fireflies') return 0;
    st.flies.forEach((q, i) => { if (i % 3 === 0) q.ph = (((4 - bg.t) % q.P) + q.P) % q.P; }); // lit 4 frames in, at the hold
    return 2;
  };
})();
