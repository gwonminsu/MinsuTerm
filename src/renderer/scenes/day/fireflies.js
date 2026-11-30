'use strict';
/* global DAY */
/*
 * 민들레 홀씨 (반딧불 by day): a summer meadow under a blue sky. Dandelions stand along the bottom: white seed clocks
 * (one half blown, one almost bare), a couple still in yellow flower, a closed bud, all swaying in the breeze. Now and
 * then a gust runs in from the left: its front shows as a pale sheen sweeping over the grass, the stalks bow, and it
 * plucks seeds off the clocks; more drift in from the meadow upwind. Each seed (a brown achene on a thin beak under a
 * parasol of fine hairs) rights itself parasol-up and floats on: it sinks a little in the lulls, rises and races with
 * the gusts, rocks when the air pushes its parasol, and its hairs catch the sun now and then. A seed that sinks to the
 * grass settles there. A clock blown bare stays bare a while, then another one opens in its place.
 */
(() => {
  const TAU = Math.PI * 2;
  const SKY = [[0, '#4a8fd9'], [0.42, '#82b9ea'], [0.7, '#bedcf3'], [1, '#ddeef5']];
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

  /** The breeze at x (0 calm … about 2 in a strong gust): slow swells, and every ~50 s a gust whose front runs in from the left. */
  function gust(T, x) {
    const s = T - x * 0.16;
    return 0.5 + 0.2 * Math.sin(s * 0.013) + 0.14 * Math.sin(s * 0.031 + 1.3) + 0.08 * Math.sin(s * 0.077 + 0.4) + 1.1 * Math.max(0, Math.sin(s * 0.0042 + 0.6)) ** 8;
  }

  /** Hairs from (cx, cy) to each end: a soft grey edge under a white line, so they read on a pale sky. */
  function hairs(x, cx, cy, ends, a, lw, edge = 0.34) {
    x.lineCap = 'round';
    x.strokeStyle = `rgba(62,82,104,${(edge * a).toFixed(3)})`; x.lineWidth = lw * 2.1;
    x.beginPath(); for (const e of ends) { x.moveTo(e[2] != null ? e[2] : cx, e[3] != null ? e[3] : cy); x.lineTo(e[0], e[1]); } x.stroke();
    x.strokeStyle = `rgba(255,255,255,${(0.95 * a).toFixed(3)})`; x.lineWidth = lw;
    x.beginPath(); for (const e of ends) { x.moveTo(e[2] != null ? e[2] : cx, e[3] != null ? e[3] : cy); x.lineTo(e[0], e[1]); } x.stroke();
  }

  /**
   * A flying seed, drawn once at about the size it is shown (rho: its parasol's radius in px), seen from a little
   * above (elev > 0) or below. Its pivot (py) is on the beak, where it rocks about.
   */
  function seedSprite(seed, rho, elev) {
    const r = DAY.rng(seed), W = rho * 2.5, H = rho * 3.6, cx = W / 2, cy = rho * 0.8;
    const L = DAY.layer(W, H), x = L.x, ce = Math.cos(elev), se = Math.sin(elev);
    const n = Math.round(clamp(rho * 3.2, 20, 46)), back = [], front = [];
    for (let i = 0; i < n; i++) { // the hairs spread like an open umbrella, cupped a little upward
      const b = 1.12 + r() * 0.36, f = (i / n) * TAU + r() * 0.15, len = rho * (0.88 + r() * 0.14);
      const px = Math.sin(b) * Math.cos(f), py = Math.cos(b), pz = Math.sin(b) * Math.sin(f);
      const y2 = py * ce - pz * se, z2 = py * se + pz * ce;
      (z2 < 0 ? back : front).push([cx + px * len, cy - y2 * len]);
    }
    const lw = Math.max(0.5, rho * 0.055);
    hairs(x, cx, cy, back, 0.6, lw, 0.5);
    const by = cy + rho * 1.4; // the beak, down to the seed
    x.lineCap = 'round';
    x.strokeStyle = 'rgba(70,78,70,0.4)'; x.lineWidth = lw * 2.2; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx, by); x.stroke();
    x.strokeStyle = 'rgba(246,242,226,0.95)'; x.lineWidth = lw; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx, by); x.stroke();
    x.fillStyle = '#6a4322'; // the achene: a ribbed brown spindle
    x.beginPath(); x.ellipse(cx, by + rho * 0.3, Math.max(0.7, rho * 0.08), rho * 0.32, 0, 0, TAU); x.fill();
    x.fillStyle = 'rgba(214,168,110,0.6)'; x.beginPath(); x.ellipse(cx + rho * 0.025, by + rho * 0.24, Math.max(0.3, rho * 0.025), rho * 0.2, 0, 0, TAU); x.fill();
    hairs(x, cx, cy, front, 1, lw, 0.5);
    x.fillStyle = '#ffffff'; x.beginPath(); x.arc(cx, cy, Math.max(0.6, rho * 0.07), 0, TAU); x.fill();
    return { c: L.c, w: W, h: H, cx, cy, py: cy + rho * 0.75, rho };
  }

  /** The seeds of a clock: directions over the sphere (none straight down into the stalk), each a beak and a parasol. */
  function clockSeeds(r, n) {
    const out = [], ga = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < n; i++) {
      const Y = 1 - (2 * (i + 0.5)) / n; // y up here; screen y is its negative
      if (Y < -0.8) continue;
      const rr = Math.sqrt(1 - Y * Y), a = i * ga + (r() - 0.5) * 0.2;
      const d = [rr * Math.cos(a), -Y, rr * Math.sin(a)]; // x right, y down, z toward us
      // two directions across the seed's axis, for its parasol
      const up = Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
      let e1 = [d[1] * up[2] - d[2] * up[1], d[2] * up[0] - d[0] * up[2], d[0] * up[1] - d[1] * up[0]];
      const l1 = Math.hypot(e1[0], e1[1], e1[2]); e1 = e1.map((v) => v / l1);
      const e2 = [d[1] * e1[2] - d[2] * e1[1], d[2] * e1[0] - d[0] * e1[2], d[0] * e1[1] - d[1] * e1[0]];
      const tip = 0.6 + r() * 0.06, hs = [];
      for (let k = 0; k < 9; k++) {
        const f = (k / 9) * TAU + r() * 0.5, b = 1.1 + r() * 0.3, len = 0.36 + r() * 0.06;
        const cb = Math.cos(b), sb = Math.sin(b), cf = Math.cos(f), sf = Math.sin(f);
        hs.push([d[0] * tip + (d[0] * cb + (e1[0] * cf + e2[0] * sf) * sb) * len, d[1] * tip + (d[1] * cb + (e1[1] * cf + e2[1] * sf) * sb) * len]);
      }
      out.push({ d, tip, hs, z: d[2], score: d[0] * 0.8 - d[1] * 0.4 + r() * 0.6 });
    }
    return out;
  }

  /** A clock's head, drawn again whenever a seed leaves it. */
  function drawClock(p) {
    const R = p.R, S = R * 2.7, c = S / 2;
    if (!p.lay) p.lay = DAY.layer(S, S);
    const x = p.lay.x, lw = Math.max(0.45, R * 0.026);
    x.clearRect(0, 0, S, S);
    // the bracts, folded back down the stalk
    x.strokeStyle = '#5b8a37'; x.lineWidth = Math.max(0.6, R * 0.05); x.lineCap = 'round';
    x.beginPath();
    for (let i = 0; i < 6; i++) { const s = (i / 5 - 0.5) * 2; x.moveTo(c + s * R * 0.08, c + R * 0.1); x.quadraticCurveTo(c + s * R * 0.3, c + R * 0.2, c + s * R * 0.2, c + R * 0.62); }
    x.stroke();
    const P = (v) => c + v * R;
    const layerOf = (sel, a) => {
      const ends = [];
      for (const s of sel) { const px = P(s.d[0] * s.tip), py = P(s.d[1] * s.tip); for (const h of s.hs) ends.push([P(h[0]), P(h[1]), px, py]); }
      hairs(x, 0, 0, ends, a, lw);
      // beaks from the achenes out to the parasols
      x.strokeStyle = `rgba(240,236,220,${(0.8 * a).toFixed(3)})`; x.lineWidth = lw * 0.9;
      x.beginPath(); for (const s of sel) { x.moveTo(P(s.d[0] * 0.3), P(s.d[1] * 0.3)); x.lineTo(P(s.d[0] * s.tip), P(s.d[1] * s.tip)); } x.stroke();
    };
    const back = [], mid = [], front = [];
    for (const s of p.seeds) (s.z < -0.25 ? back : s.z < 0.3 ? mid : front).push(s);
    layerOf(back, 0.5);
    // the receptacle: a pale, pitted dome where the seeds sit
    x.fillStyle = '#e3d6b4'; x.beginPath(); x.ellipse(c, c, R * 0.17, R * 0.15, 0, 0, TAU); x.fill();
    x.fillStyle = 'rgba(150,124,80,0.45)'; x.beginPath(); x.ellipse(c, c + R * 0.05, R * 0.15, R * 0.09, 0, 0, Math.PI); x.fill();
    x.fillStyle = 'rgba(120,96,60,0.55)';
    for (let i = 0; i < 9; i++) { const a = i * 2.4, rr = R * 0.1 * Math.sqrt((i + 0.5) / 9); x.fillRect(c + Math.cos(a) * rr, c + Math.sin(a) * rr * 0.85, Math.max(0.5, R * 0.018), Math.max(0.5, R * 0.018)); }
    layerOf(mid, 0.78);
    // the achenes, a brown crown around the receptacle (the ones turned toward us)
    x.strokeStyle = '#6e4826'; x.lineWidth = Math.max(0.7, R * 0.055);
    x.beginPath(); for (const s of p.seeds) if (s.z > -0.2) { x.moveTo(P(s.d[0] * 0.13), P(s.d[1] * 0.13)); x.lineTo(P(s.d[0] * 0.3), P(s.d[1] * 0.3)); } x.stroke();
    layerOf(front, 1);
  }

  /** A dandelion in flower: its head turned up to the sun, a ring of yellow florets seen at a slant. */
  function drawFlower(p) {
    const R = p.R, S = R * 2.7, c = S / 2, L = DAY.layer(S, S), x = L.x;
    x.lineCap = 'round';
    x.fillStyle = '#5f8f39'; // the green cup of bracts
    x.beginPath(); x.moveTo(c - R * 0.3, c - R * 0.12); x.quadraticCurveTo(c, c + R * 0.3, c + R * 0.3, c - R * 0.12); x.closePath(); x.fill();
    x.strokeStyle = '#5f8f39'; x.lineWidth = Math.max(0.6, R * 0.05);
    x.beginPath(); for (const s of [-1, 1]) { x.moveTo(c + s * R * 0.12, c + R * 0.05); x.quadraticCurveTo(c + s * R * 0.32, c + R * 0.12, c + s * R * 0.3, c + R * 0.45); } x.stroke();
    x.save(); x.translate(c, c - R * 0.22); x.scale(1, 0.52);
    const rings = [[30, 0.98, '#f0b70e'], [24, 0.78, '#f8cb22'], [18, 0.56, '#fbd636'], [12, 0.34, '#f2b411']];
    rings.forEach(([n, rl, col], ri) => {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + ri * 0.37, l = R * rl;
        x.save(); x.rotate(a);
        x.fillStyle = col; x.beginPath(); x.ellipse(l * 0.55, 0, l * 0.48, Math.max(0.6, R * 0.075), 0, 0, TAU); x.fill();
        x.strokeStyle = 'rgba(176,112,0,0.35)'; x.lineWidth = Math.max(0.4, R * 0.015); x.stroke();
        x.restore();
      }
    });
    x.fillStyle = '#e09a06'; x.beginPath(); x.arc(0, 0, R * 0.16, 0, TAU); x.fill();
    x.fillStyle = 'rgba(255,246,190,0.5)'; x.beginPath(); x.arc(R * 0.25, -R * 0.3, R * 0.35, 0, TAU); x.fill(); // the sunny side
    x.restore();
    p.lay = L;
  }

  /** A closed bud: green bracts wrapped tight, the dry tips of the spent florets just showing. */
  function drawBud(p) {
    const R = p.R, S = R * 2.7, c = S / 2, L = DAY.layer(S, S), x = L.x;
    x.fillStyle = '#c8b15a'; x.beginPath(); x.ellipse(c, c - R * 0.78, R * 0.1, R * 0.16, 0, 0, TAU); x.fill();
    x.fillStyle = '#5a8a35'; x.beginPath(); x.moveTo(c - R * 0.2, c); x.quadraticCurveTo(c - R * 0.26, c - R * 0.5, c - R * 0.06, c - R * 0.8); x.lineTo(c + R * 0.06, c - R * 0.8); x.quadraticCurveTo(c + R * 0.26, c - R * 0.5, c + R * 0.2, c); x.closePath(); x.fill();
    x.strokeStyle = 'rgba(160,200,110,0.8)'; x.lineWidth = Math.max(0.5, R * 0.03);
    x.beginPath(); x.moveTo(c + R * 0.05, c - R * 0.05); x.quadraticCurveTo(c + R * 0.14, c - R * 0.45, c + R * 0.03, c - R * 0.76); x.stroke();
    x.strokeStyle = '#5a8a35'; x.lineWidth = Math.max(0.6, R * 0.045); x.lineCap = 'round';
    x.beginPath(); for (const s of [-1, 1]) { x.moveTo(c + s * R * 0.12, c); x.quadraticCurveTo(c + s * R * 0.3, c + R * 0.08, c + s * R * 0.26, c + R * 0.4); } x.stroke();
    p.lay = L;
  }

  /** The far hills, the tree line and the meadow, drawn once. */
  function buildLand(w, h, hz, pv, k, y0) {
    const L = DAY.layer(w, h - y0), x = L.x, r = DAY.rng(5150);
    x.translate(0, -y0);
    const ridge = (base, amp, f, col, ph) => {
      x.fillStyle = col; x.beginPath(); x.moveTo(-2, h);
      for (let X = -2; X <= w + 8; X += 6) x.lineTo(X, base - amp * (0.55 + 0.25 * Math.sin(X * f + ph) + 0.2 * Math.sin(X * f * 2.7 + ph * 1.9)));
      x.lineTo(w + 8, h); x.closePath(); x.fill();
    };
    const hu = h - hz;
    ridge(hz, hu * 0.42, 0.0042, '#86aec4', 1.2); // a far range, blue with distance
    ridge(hz, hu * 0.24, 0.0071, '#4f9670', 4.1);
    // the tree line along the far edge of the meadow
    for (let X = -4; X < w + 6;) {
      const rr = (pv ? 1.2 : 3.2 + r() * 4.2) * Math.max(0.5, k), tall = r() < 0.12 ? 1.8 : 1;
      x.fillStyle = r() < 0.5 ? '#2c6e30' : '#3a7d38';
      x.beginPath(); x.ellipse(X, hz - rr * 0.7 * tall, rr, rr * tall, 0, 0, TAU); x.fill();
      x.fillStyle = 'rgba(132,190,96,0.7)'; x.beginPath(); x.ellipse(X + rr * 0.3, hz - rr * 1.05 * tall, rr * 0.5, rr * 0.45 * tall, 0, 0, TAU); x.fill();
      X += rr * (1.1 + r() * 0.9);
    }
    // the meadow: sunlit and yellowish far off, deeper green near
    const g = x.createLinearGradient(0, hz, 0, h);
    g.addColorStop(0, '#9dcb52'); g.addColorStop(0.3, '#6fb23a'); g.addColorStop(1, '#2f7d1f');
    x.fillStyle = g; x.fillRect(0, hz - 0.5, w, hu + 1);
    // patches of lighter and darker grass, flattened by distance
    for (let i = 0; i < (pv ? 8 : 70); i++) {
      const s = r() ** 1.3, y = hz + hu * s, rx = (20 + 120 * s) * (pv ? 0.3 : 1) * (0.6 + r()), ry = rx * (0.08 + 0.1 * s);
      x.fillStyle = r() < 0.5 ? `rgba(206,232,128,${(0.2 + r() * 0.18).toFixed(3)})` : `rgba(40,104,26,${(0.16 + r() * 0.16).toFixed(3)})`;
      x.beginPath(); x.ellipse(r() * w, y, rx, ry, 0, 0, TAU); x.fill();
    }
    // grass: short strokes, longer toward us
    const cols = ['#3b8122', '#5c9f2e', '#2a6a1a', '#8cc44a'];
    x.lineCap = 'round';
    for (let ci = 0; ci < cols.length; ci++) {
      x.strokeStyle = cols[ci]; x.lineWidth = Math.max(0.5, 0.9 * k);
      x.beginPath();
      const n = pv ? 70 : Math.round((w * hu) / 260);
      for (let i = 0; i < n; i++) {
        const s = r() ** 0.85, y = hz + 1 + hu * s, len = (1 + 9 * s) * Math.max(0.35, k), X = r() * w, lean = (r() - 0.3) * len * 0.5;
        x.moveTo(X, y); x.lineTo(X + lean, y - len);
      }
      x.stroke();
    }
    // flowers in the grass: dandelions and buttercups, clover; far clocks as white specks on thin stalks
    for (let i = 0; i < (pv ? 10 : 160); i++) {
      const s = r() ** 0.9, y = hz + 2 + hu * s, rr = (0.5 + 2.6 * s) * Math.max(0.4, k), X = r() * w, kind = r();
      x.fillStyle = kind < 0.55 ? '#f6c514' : kind < 0.85 ? '#ffffff' : '#e8a8c8';
      x.beginPath(); x.ellipse(X, y - rr, rr, rr * 0.7, 0, 0, TAU); x.fill();
    }
    for (let i = 0; i < (pv ? 3 : 26); i++) {
      const s = r() * 0.45, y = hz + 2 + hu * s, rr = (0.8 + 2.4 * s) * Math.max(0.4, k), X = r() * w, st = rr * 4;
      x.strokeStyle = '#6f9a4a'; x.lineWidth = Math.max(0.4, rr * 0.2); x.beginPath(); x.moveTo(X, y); x.lineTo(X + rr * 0.3, y - st); x.stroke();
      x.fillStyle = 'rgba(255,255,255,0.92)'; x.beginPath(); x.arc(X + rr * 0.3, y - st - rr, rr, 0, TAU); x.fill();
      x.strokeStyle = 'rgba(80,100,110,0.25)'; x.lineWidth = Math.max(0.4, rr * 0.18); x.stroke();
    }
    return L;
  }

  function make(w, h, sc) {
    const r = DAY.rng(20260617), pv = h < 90, k = Math.max(0.3, sc);
    const hz = Math.round(h * (pv ? 0.56 : 0.7)), y0 = Math.floor(hz - (h - hz) * 0.5);
    // the sky with the sun's glow coming in from the top right
    const sky = DAY.layer(w, hz + 2), sx = sky.x;
    const g = sx.createLinearGradient(0, 0, 0, hz + 2);
    for (const [o, c] of SKY) g.addColorStop(o, c);
    sx.fillStyle = g; sx.fillRect(0, 0, w, hz + 2);
    const sr = Math.max(w, h) * 0.55, sg = sx.createRadialGradient(w * 0.97, -h * 0.06, 0, w * 0.97, -h * 0.06, sr);
    sg.addColorStop(0, 'rgba(255,250,226,0.9)'); sg.addColorStop(0.18, 'rgba(255,246,214,0.45)'); sg.addColorStop(1, 'rgba(255,246,214,0)');
    sx.fillStyle = sg; sx.fillRect(0, 0, w, hz + 2);
    const land = buildLand(w, h, hz, pv, k, y0);
    const clouds = [];
    for (let i = 0; i < (pv ? 1 : 4); i++) {
      const size = (pv ? 40 : 130 + r() * 150) * Math.max(0.4, sc) * (i === 3 ? 0.55 : 1);
      clouds.push({ spr: DAY.cloud(910 + i * 31, size), x: r() * (w + size) - size, y: h * (0.03 + r() * 0.26), v: (0.08 + r() * 0.08) * k * (i === 3 ? 0.6 : 1) });
    }
    // the dandelions: where they stand (across the width), how near (1 nearest), what they are
    const SPOTS = pv ? [[0.28, 0.85, 'flower'], [0.7, 1, 'clock', 1]] : [[0.05, 0.96, 'clock', 1], [0.16, 0.7, 'flower'], [0.28, 0.6, 'bud'], [0.42, 0.68, 'clock', 0.55],
      [0.56, 0.86, 'clock', 1], [0.67, 0.6, 'clock', 0.05], [0.79, 1, 'clock', 0.92], [0.91, 0.74, 'flower']];
    const plants = SPOTS.map(([fx, z, kind, full], i) => {
      const p = { x: w * (fx + (r() - 0.5) * 0.03), z, kind, R: (12 + 22 * z * z) * k * (0.9 + r() * 0.2), ph: r() * TAU, i };
      p.yb = h + 4 - (1 - z) * (h - hz) * 0.6;
      p.L = h * (pv ? 0.3 + 0.12 * z : 0.08 + 0.3 * z ** 1.5) * (0.88 + r() * 0.24);
      p.om = 0.07 * Math.sqrt((h * 0.3) / p.L); // a long stalk swings slower
      p.sw = Math.max(0.9, p.R * 0.095);
      if (kind === 'clock') {
        p.all = clockSeeds(DAY.rng(700 + i * 17), Math.round((pv ? 50 : 70 + 40 * z) * 1.15));
        p.seeds = p.all.slice();
        if (full < 1) { // blown already: the downwind side first
          const keep = Math.round(p.seeds.length * full);
          p.seeds.sort((a, b) => a.score - b.score); p.seeds.length = keep;
        }
        p.bare = 0; p.fade = 1; p.dirty = true;
      }
      return p;
    });
    for (const p of plants) {
      if (p.kind !== 'clock') (p.kind === 'flower' ? drawFlower : drawBud)(p); // drawn once; a clock is drawn again as it loses seeds
    }
    // the seeds' sprites: a few sizes, each seen from a little above and a little below
    const cls = [4.5, 7.5, 11, 15].map((rho, i) => [seedSprite(31 + i, rho * k, 0.32), seedSprite(57 + i, rho * k, -0.12)]);
    const glow = DAY.layer(32, 32), gg = glow.x.createRadialGradient(16, 16, 0, 16, 16, 16);
    gg.addColorStop(0, 'rgba(255,255,248,0.95)'); gg.addColorStop(0.3, 'rgba(255,255,240,0.4)'); gg.addColorStop(1, 'rgba(255,255,240,0)');
    glow.x.fillStyle = gg; glow.x.fillRect(0, 0, 32, 32);
    const sheen = DAY.layer(64, 32), shg = sheen.x.createRadialGradient(32, 32, 0, 32, 32, 32); // (squashed to half height below)
    shg.addColorStop(0, 'rgba(242,250,200,0.95)'); shg.addColorStop(0.6, 'rgba(242,250,200,0.5)'); shg.addColorStop(1, 'rgba(242,250,200,0)');
    sheen.x.save(); sheen.x.scale(1, 0.5); sheen.x.fillStyle = shg; sheen.x.fillRect(0, 0, 64, 64); sheen.x.restore();
    // the grass in front, drawn every frame so it bends with the breeze
    const blades = [];
    for (let i = 0, n = pv ? 30 : Math.round(w / 3.4); i < n; i++) {
      blades.push({ x: r() * (w + 20) - 10, hg: h * (pv ? 0.06 + 0.12 * r() : 0.03 + 0.12 * r() ** 1.4), lean: (r() - 0.35) * 0.4, bw: (1.4 + 2.4 * r()) * Math.max(0.45, k), ph: r() * TAU, st: 0.6 + r() * 0.6, c: (r() * 4) | 0 });
    }
    const d = { hz, y0, sky, land, clouds, plants, cls, glow, sheen, blades, k, pv, r, air: [], T: 0, target: pv ? 4 : Math.round(16 + 14 * Math.min(1.6, (w * h) / 800000)) };
    for (let i = 0; i < d.target; i++) spawn(d, w, h, r() * w, h * 0.08 + r() * (hz - h * 0.08));
    return d;
  }

  /** A seed comes into the air: from upwind (x, y given), or off a clock (o: its place, its tilt and how near it is). */
  function spawn(d, w, h, x, y, o) {
    const r = d.r, z = o ? o.z : 0.3 + 0.9 * r() ** 0.8, rho = (3.4 + 11 * z) * d.k;
    let c = 0; for (let i = 1; i < 4; i++) if (Math.abs(d.cls[i][0].rho - rho) < Math.abs(d.cls[c][0].rho - rho)) c = i;
    const s = { x, y, z, rho, spr: d.cls[c][r() < 0.6 ? 0 : 1], vx: (0.3 + 0.8 * gust(d.T, x)) * z * d.k, vy: 0, th: o ? o.th : (r() - 0.5) * 0.3, wob: r() * TAU, wsp: 0.02 + r() * 0.025, gl: r() < 0.45 ? r() * TAU : -1, land: 0 };
    if (o) { s.x = o.x - Math.sin(s.th) * (s.spr.py - s.spr.cy) * (rho / s.spr.rho); s.y = o.y + Math.cos(s.th) * (s.spr.py - s.spr.cy) * (rho / s.spr.rho); s.vx *= 0.4; s.vy = (o.vy || -0.2) * d.k; }
    d.air.push(s);
  }

  function drawSeed(ctx, d, s) {
    const sp = s.spr, f = s.rho / sp.rho;
    let a = (0.72 + 0.28 * Math.min(1, s.z)) * (s.land ? s.land : 1);
    ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.th); ctx.scale(f, f);
    if (s.gl >= 0) { // its hairs catch the sun
      const gl = Math.max(0, Math.sin(s.gl)) ** 14;
      if (gl > 0.02) { const gs = sp.rho * 3.4; ctx.globalAlpha = gl * 0.85 * a; ctx.drawImage(d.glow.c, -gs / 2, sp.cy - sp.py - gs / 2, gs, gs); a = Math.min(1, a + gl * 0.3); }
    }
    ctx.globalAlpha = a;
    ctx.drawImage(sp.c, -sp.cx, -sp.py, sp.w, sp.h);
    ctx.restore();
  }

  window.BG_DAY.fireflies = (bg, ctx, w, h) => {
    const d = DAY.state(bg, make), T = ++d.T, k = d.k, r = d.r, hz = d.hz;
    ctx.drawImage(d.sky.c, 0, 0, w, hz + 2);
    for (const c of d.clouds) {
      c.x += c.v * (0.7 + 0.4 * gust(T, c.x));
      if (c.x > w + 10) { c.x = -c.spr.w - 10 - r() * 80; c.y = h * (0.03 + r() * 0.26); }
      ctx.globalAlpha = 0.92; ctx.drawImage(c.spr.c, c.x, c.y, c.spr.w, c.spr.h);
    }
    ctx.globalAlpha = 1;
    ctx.drawImage(d.land.c, 0, d.y0, w, h - d.y0);
    // a gust's front sweeping over the meadow: the grass bows and shows its pale side
    const cols = d.pv ? 5 : 12, cw = w / cols;
    for (let i = 0; i < cols; i++) {
      const X = (i + 0.5) * cw, a = clamp((gust(T, X) - 0.8) * 0.7, 0, 0.55);
      if (a < 0.02) continue;
      ctx.globalAlpha = a; ctx.drawImage(d.sheen.c, X - cw * 1.2, hz + (h - hz) * 0.12, cw * 2.4, (h - hz) * 0.8);
    }
    ctx.globalAlpha = 1;

    // the seeds in the air: the breeze carries them, thermals and gusts lift them, in the lulls they sink a little
    const air = d.air;
    for (let i = air.length - 1; i >= 0; i--) {
      const s = air[i], zk = s.z * k;
      if (s.land) { s.land -= 0.012; if (s.land <= 0) air.splice(i, 1); continue; }
      const g = gust(T, s.x), U = (0.3 + 1.45 * g) * zk;
      const th = Math.sin(s.x * 0.0047 - T * 0.006 + 1.7) * Math.sin(s.y * 0.0063 + T * 0.0037 + s.z * 3);
      const V = (0.15 - 0.34 * th - 0.75 * Math.max(0, g - 0.9)) * zk;
      s.vx += (U - s.vx) * 0.05 + 0.025 * Math.sin(T * 0.071 + s.wob) * zk;
      s.vy += (V - s.vy) * 0.045 + 0.025 * Math.cos(T * 0.053 + s.wob * 1.3) * zk;
      s.x += s.vx; s.y += s.vy;
      // it rocks: the air pushes its parasol over while the seed below lags, then it rights itself
      const tgt = clamp(((U - s.vx) / zk) * 0.9, -0.6, 0.6) + 0.16 * Math.sin(T * s.wsp + s.wob);
      s.th += (tgt - s.th) * 0.06;
      if (s.gl >= 0) s.gl += 0.03 + 0.02 * Math.abs(s.th);
      const ground = hz + (h - hz) * clamp((s.z - 0.2) / 0.9, 0.06, 1);
      if (s.y > ground) { s.land = 1; continue; } // it settles in the grass
      if (s.x > w + 40 || s.y < -60 || s.x < -80) air.splice(i, 1);
    }
    if (air.length < d.target && r() < 0.04 * (0.4 + gust(T, 0))) spawn(d, w, h, -20, h * 0.1 + (hz - h * 0.1) * Math.sqrt(r()));
    { // a gust lifts seeds off the dandelions all over the meadow
      const X = r() * w, g = gust(T, X);
      if (g > 0.9 && air.length < d.target * 1.4 && r() < 0.05 * (g - 0.9)) {
        const z = 0.35 + 0.65 * r();
        spawn(d, w, h, 0, 0, { x: X, y: hz + (h - hz) * Math.max(0.04, (z - 0.2) / 0.9) - 6 * z * k, z, th: (r() - 0.5) * 1.2, vy: -0.8 });
      }
    }
    for (const s of air) if (s.z < 0.8) drawSeed(ctx, d, s);

    // the dandelions: each stalk bends from its foot, the head nodding along
    for (const p of d.plants) {
      const g = gust(T, p.x), sway = Math.sin(T * p.om + p.ph) * (0.35 + 0.6 * g) + 0.4 * Math.sin(T * p.om * 2.3 + p.ph * 1.7) * g;
      const bend = p.L * clamp(0.04 + 0.12 * g + 0.035 * sway, -0.25, 0.4);
      const tx = p.x + bend, ty = p.yb - Math.sqrt(p.L * p.L - bend * bend), cy = p.yb - p.L * 0.6;
      ctx.strokeStyle = '#3f7a22'; ctx.lineWidth = p.sw; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(p.x, p.yb); ctx.quadraticCurveTo(p.x, cy, tx, ty); ctx.stroke();
      ctx.strokeStyle = 'rgba(196,228,150,0.7)'; ctx.lineWidth = Math.max(0.4, p.sw * 0.35);
      ctx.beginPath(); ctx.moveTo(p.x + p.sw * 0.25, p.yb); ctx.quadraticCurveTo(p.x + p.sw * 0.25, cy, tx + p.sw * 0.2, ty); ctx.stroke();
      const ang = Math.atan2(tx - p.x, cy - ty);
      if (p.kind === 'clock') {
        // a gust plucks seeds, the ones on the downwind side first
        if (p.seeds.length && air.length < d.target * 1.6) {
          const rate = g > 0.95 ? 0.016 * (g - 0.95) * (0.3 + (0.7 * p.seeds.length) / p.all.length) : g > 0.75 ? 0.0005 : 0;
          if (r() < rate) {
            let bi = 0; for (let j = 1; j < p.seeds.length; j++) if (p.seeds[j].score > p.seeds[bi].score) bi = j;
            const s = p.seeds.splice(bi, 1)[0], ca = Math.cos(ang), sa = Math.sin(ang);
            const lx = s.d[0] * s.tip * p.R, ly = s.d[1] * s.tip * p.R, dx = s.d[0] * ca - s.d[1] * sa, dy = s.d[0] * sa + s.d[1] * ca;
            spawn(d, w, h, 0, 0, { x: tx + lx * ca - ly * sa, y: ty + lx * sa + ly * ca, z: Math.min(1.05, p.z * (0.95 + r() * 0.15)), th: Math.atan2(dx, -dy) });
            p.dirty = true;
          }
        }
        if (!p.seeds.length && ++p.bare > 1800) { p.seeds = p.all.slice(); p.bare = 0; p.fade = 0; p.dirty = true; } // a new clock opens
        if (p.dirty) { drawClock(p); p.dirty = false; }
        if (p.fade < 1) p.fade = Math.min(1, p.fade + 0.004);
      }
      const head = p.lay, S = p.R * 2.7;
      ctx.save(); ctx.translate(tx, ty); ctx.rotate(ang);
      if (p.kind === 'clock') ctx.globalAlpha = p.fade;
      ctx.drawImage(head.c, -S / 2, -S / 2, S, S);
      ctx.restore();
    }
    ctx.globalAlpha = 1;

    // the grass in front: tapered blades bowing with the breeze, a gust running along them
    const GR = ['#2e7a1c', '#47922a', '#226218', '#63a83a'];
    for (let ci = 0; ci < 4; ci++) {
      ctx.fillStyle = GR[ci]; ctx.beginPath();
      for (const b of d.blades) {
        if (b.c !== ci) continue;
        const g = gust(T, b.x), a = b.lean + (0.1 + 0.3 * g) * b.st + 0.07 * Math.sin(T * 0.09 + b.ph) * (0.5 + g);
        const yb = h + 2, tx = b.x + Math.sin(a) * b.hg, ty = yb - Math.cos(a) * b.hg, cx = b.x + Math.sin(a * 0.45) * b.hg * 0.5, cy = yb - b.hg * 0.55;
        ctx.moveTo(b.x - b.bw / 2, yb); ctx.quadraticCurveTo(cx - b.bw * 0.25, cy, tx, ty); ctx.quadraticCurveTo(cx + b.bw * 0.25, cy, b.x + b.bw / 2, yb);
      }
      ctx.fill();
    }
    for (const s of air) if (s.z >= 0.8) drawSeed(ctx, d, s);
    ctx.globalAlpha = 1;
  };
})();
