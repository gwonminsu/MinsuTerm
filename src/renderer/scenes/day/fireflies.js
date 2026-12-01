'use strict';
/* global DAY */
/*
 * 민들레 홀씨 (반딧불 by day): the same summer meadow at the edge of a wood, on a sunny afternoon, seen from low down
 * (sitting in the grass, the eye half a metre up). The sun stands high in the west (left), a little behind us, and fair-
 * weather cumulus drift over; a few small far ones hang low over the trees. Behind the wood a line of hills, blue with
 * distance. The wood is broad-leaved crowns (clumped masses, sunlit on top and toward the sun, shaded beneath and between,
 * every clump a texture of leaf clusters) and a few spruces, taller and nearer on the right, lower and broken on the left
 * where the meadow opens; shrubs and tall herbs (meadowsweet, willowherb) along its foot, a light haze lying there. The
 * meadow runs toward us in perspective, paler and bluer far off: patches of greens and yellow-greens, blades whose tips
 * catch the sun, darker gaps between them, the seed heads of the grasses and sorrel, clover, buttercups, a few ox-eye
 * daisies, yarrow and knapweed, and dandelions everywhere, yellow flowers and white clocks.
 * Near us a few dandelions stand on their hollow stalks (a clock is a sphere of ~150 seeds a few centimetres across; a
 * flower is a head of many ray florets, deeper yellow at the centre; the leaves a toothed rosette in the grass), and in
 * front of them the nearest tall grass, timothy heads, umbels and panicles, all swaying in the breeze. Now and then a gust
 * runs in from the left: its front shows as a pale sheen sweeping over the grass, the stalks bow, and it plucks seeds off
 * the clocks; more drift in from the meadow upwind. Each seed (a brown achene on a thin beak under a parasol of fine
 * hairs, a centimetre across) rights itself parasol-up and floats on: it sinks a little in the lulls, rises and races with
 * the gusts, rocks when the air pushes its parasol, and its hairs catch the sun now and then. Most are far off and tiny.
 * A seed that sinks to the grass settles there. A clock blown bare stays bare a while, then another one opens in its place.
 * The land is drawn once (a few milliseconds a frame until it is done); each frame moves only the clouds, the near plants,
 * the front grass and the seeds.
 */
(() => {
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const sm = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const mix = (c, e, k) => [c[0] + (e[0] - c[0]) * k, c[1] + (e[1] - c[1]) * k, c[2] + (e[2] - c[2]) * k];
  const rgba = (c, a = 1) => `rgba(${Math.round(clamp(c[0], 0, 255))},${Math.round(clamp(c[1], 0, 255))},${Math.round(clamp(c[2], 0, 255))},${a})`;
  const ramp = (stops, v) => {
    if (v <= stops[0][0]) return stops[0][1];
    for (let i = 1; i < stops.length; i++) if (v <= stops[i][0]) { const [a, c] = stops[i - 1], [b, e] = stops[i]; return mix(c, e, (v - a) / (b - a)); }
    return stops[stops.length - 1][1];
  };
  const dprOf = () => window.devicePixelRatio || 1;

  const SKY = [[0, '#3f86d6'], [0.4, '#79b1e6'], [0.74, '#b9d8ef'], [1, '#d6e8f1']];
  const HAZE = [206, 223, 233]; // the air low over the land, between us and anything far
  // the sun: high in the west (left) and a little behind us — x right, y down, z toward us — as the clouds are lit
  const SUN = (() => { const v = [-0.56, -0.62, 0.55], n = Math.hypot(v[0], v[1], v[2]); return [v[0] / n, v[1] / n, v[2] / n]; })();

  /** The breeze at x (0 calm … about 2 in a strong gust): slow swells, and every ~50 s a gust whose front runs in from the left. */
  function gust(T, x) {
    const s = T - x * 0.16;
    return 0.5 + 0.2 * Math.sin(s * 0.013) + 0.14 * Math.sin(s * 0.031 + 1.3) + 0.08 * Math.sin(s * 0.077 + 0.4) + 1.1 * Math.max(0, Math.sin(s * 0.0042 + 0.6)) ** 8;
  }

  /** Hairs from (cx, cy) to each end: a soft grey edge under a white line, so they read on a pale sky. */
  function hairs(x, cx, cy, ends, a, lw, edge = 0.34, ew = 2.1) {
    x.lineCap = 'round';
    x.strokeStyle = `rgba(62,82,104,${(edge * a).toFixed(3)})`; x.lineWidth = lw * ew;
    x.beginPath(); for (const e of ends) { x.moveTo(e[2] != null ? e[2] : cx, e[3] != null ? e[3] : cy); x.lineTo(e[0], e[1]); } x.stroke();
    x.strokeStyle = `rgba(255,255,255,${(0.95 * a).toFixed(3)})`; x.lineWidth = lw;
    x.beginPath(); for (const e of ends) { x.moveTo(e[2] != null ? e[2] : cx, e[3] != null ? e[3] : cy); x.lineTo(e[0], e[1]); } x.stroke();
  }

  /**
   * Something small drawn four times as fine, then shrunk by two halvings (each an even 2×2 average), so hairlines and
   * florets a fraction of a pixel wide come out fine and smooth instead of breaking up. L: a layer to draw into again.
   */
  function fine(W, H, draw, L) {
    const q = dprOf(), big = DAY.layer(W, H, q * 4), mid = DAY.layer(W, H, q * 2);
    draw(big.x);
    mid.x.setTransform(1, 0, 0, 1, 0, 0); mid.x.drawImage(big.c, 0, 0, mid.c.width, mid.c.height);
    if (!L || L.w !== W || L.h !== H) L = DAY.layer(W, H, q);
    L.x.save(); L.x.setTransform(1, 0, 0, 1, 0, 0); L.x.clearRect(0, 0, L.c.width, L.c.height);
    L.x.imageSmoothingEnabled = true; L.x.drawImage(mid.c, 0, 0, L.c.width, L.c.height); L.x.restore();
    return L;
  }

  /* ---------- the dandelions and their seeds ---------- */

  /**
   * A flying seed, drawn once at about the size it is shown (rho: its parasol's radius in px), seen from a little
   * above (elev > 0) or below. Its pivot (py) is on the beak, where it rocks about.
   */
  function seedSprite(seed, rho, elev) {
    const r = DAY.rng(seed), W = Math.ceil(rho * 2.6) + 2, H = Math.ceil(rho * 3.7) + 2, cx = W / 2, cy = rho * 0.85 + 1;
    const ce = Math.cos(elev), se = Math.sin(elev);
    const n = Math.round(clamp(rho * 6, 16, 40)), back = [], front = [];
    for (let i = 0; i < n; i++) { // the hairs spread like an open umbrella, cupped a little upward
      const b = 1.12 + r() * 0.36, f = (i / n) * TAU + r() * 0.15, len = rho * (0.88 + r() * 0.14);
      const px = Math.sin(b) * Math.cos(f), py = Math.cos(b), pz = Math.sin(b) * Math.sin(f);
      const y2 = py * ce - pz * se, z2 = py * se + pz * ce;
      (z2 < 0 ? back : front).push([cx + px * len, cy - y2 * len]);
    }
    // seen from below against the bright sky its hairs show a grey rim round a white core; from above, on the grass,
    // they are white with a soft edge
    const lw = Math.max(0.42, rho * 0.05), edge = elev < 0 ? 0.85 : 0.5, ew = elev < 0 ? 2.8 : 2.1;
    const L = fine(W, H, (x) => {
      hairs(x, cx, cy, back, 0.6, lw, edge, ew);
      const by = cy + rho * 1.4; // the beak, down to the seed
      x.lineCap = 'round';
      x.strokeStyle = 'rgba(70,78,70,0.55)'; x.lineWidth = lw * 2.2; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx, by); x.stroke();
      x.strokeStyle = 'rgba(246,242,226,0.95)'; x.lineWidth = lw * 0.9; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx, by); x.stroke();
      x.fillStyle = '#6a4322'; // the achene: a ribbed brown spindle
      x.beginPath(); x.ellipse(cx, by + rho * 0.3, Math.max(0.32, rho * 0.08), Math.max(0.55, rho * 0.3), 0, 0, TAU); x.fill();
      if (rho > 2) { x.fillStyle = 'rgba(214,168,110,0.6)'; x.beginPath(); x.ellipse(cx + rho * 0.025, by + rho * 0.24, rho * 0.025, rho * 0.2, 0, 0, TAU); x.fill(); }
      hairs(x, cx, cy, front, 1, lw, edge, ew);
      x.fillStyle = '#ffffff'; x.beginPath(); x.arc(cx, cy, Math.max(0.4, rho * 0.07), 0, TAU); x.fill();
    });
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
    const R = p.R, S = Math.ceil(R * 2.7) + 2, c = S / 2, P = (v) => c + v * R;
    p.S = S;
    p.lay = fine(S, S, (x) => {
      const lw = Math.max(0.24, R * 0.022);
      // the bracts, folded back down the stalk
      x.strokeStyle = '#5b8a37'; x.lineWidth = Math.max(0.3, R * 0.05); x.lineCap = 'round';
      x.beginPath();
      for (let i = 0; i < 6; i++) { const s = (i / 5 - 0.5) * 2; x.moveTo(c + s * R * 0.08, c + R * 0.1); x.quadraticCurveTo(c + s * R * 0.3, c + R * 0.2, c + s * R * 0.2, c + R * 0.62); }
      x.stroke();
      const layerOf = (sel, a) => {
        const ends = [];
        for (const s of sel) { const px = P(s.d[0] * s.tip), py = P(s.d[1] * s.tip); for (const h of s.hs) ends.push([P(h[0]), P(h[1]), px, py]); }
        hairs(x, 0, 0, ends, a, lw, 0.26);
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
      layerOf(mid, 0.78);
      // the achenes, a brown crown around the receptacle (the ones turned toward us)
      x.strokeStyle = '#6e4826'; x.lineWidth = Math.max(0.3, R * 0.05);
      x.beginPath(); for (const s of p.seeds) if (s.z > -0.2) { x.moveTo(P(s.d[0] * 0.13), P(s.d[1] * 0.13)); x.lineTo(P(s.d[0] * 0.3), P(s.d[1] * 0.3)); } x.stroke();
      layerOf(front, 1);
      // a sphere in the sun: the side away from it a little grey-blue
      x.globalCompositeOperation = 'source-atop';
      const g = x.createRadialGradient(c - R * 0.4, c - R * 0.45, R * 0.15, c, c, R * 1.2);
      g.addColorStop(0, 'rgba(255,255,250,0)'); g.addColorStop(0.55, 'rgba(170,180,196,0.06)'); g.addColorStop(1, 'rgba(118,132,158,0.34)');
      x.fillStyle = g; x.fillRect(0, 0, S, S);
      x.globalCompositeOperation = 'source-over';
    }, p.lay);
  }

  /** A dandelion in flower: its head turned up to the sun and seen at a slant, many ray florets, deeper yellow inward. */
  function drawFlower(p) {
    const R = p.R, S = Math.ceil(R * 2.7) + 2, c = S / 2, r = DAY.rng(80 + p.i);
    p.S = S;
    p.lay = fine(S, S, (x) => {
      x.lineCap = 'round';
      // the bracts: the inner ones a green cup under the head, the outer ones bent back down the stalk
      x.fillStyle = '#5d8b35';
      x.beginPath(); x.moveTo(c - R * 0.36, c - R * 0.18); x.quadraticCurveTo(c, c + R * 0.34, c + R * 0.36, c - R * 0.18); x.closePath(); x.fill();
      x.strokeStyle = '#557f30'; x.lineWidth = Math.max(0.3, R * 0.06);
      x.beginPath(); for (const s of [-1, -0.45, 0.45, 1]) { x.moveTo(c + s * R * 0.14, c + R * 0.04); x.quadraticCurveTo(c + s * R * 0.38, c + R * 0.1, c + s * R * 0.32, c + R * 0.44); } x.stroke();
      x.save(); x.translate(c, c - R * 0.26); x.scale(1, 0.66);
      // the outer florets' undersides (striped grey-violet) show along the near rim
      x.fillStyle = 'rgba(150,118,78,0.5)'; x.beginPath(); x.ellipse(0, R * 0.1, R * 1.0, R * 0.92, 0, 0, Math.PI); x.fill();
      const rings = [[44, 1, '#f5c013', 0.07], [36, 0.85, '#fbcd22', 0.066], [28, 0.69, '#ffd737', 0.062], [20, 0.52, '#fcc824', 0.058], [13, 0.34, '#f0ad12', 0.052]];
      rings.forEach(([n, rl, col, wd], ri) => {
        x.fillStyle = col; x.strokeStyle = 'rgba(190,124,0,0.16)'; x.lineWidth = Math.max(0.1, R * 0.01);
        for (let i = 0; i < n; i++) {
          const a = (i / n) * TAU + ri * 0.41 + (r() - 0.5) * 0.12, l = R * rl * (0.9 + r() * 0.14);
          x.save(); x.rotate(a);
          x.beginPath(); x.ellipse(l * 0.58, 0, l * 0.43, R * wd, 0, 0, TAU); x.fill(); x.stroke();
          x.restore();
        }
      });
      x.fillStyle = '#d98d06'; x.beginPath(); x.arc(0, 0, R * 0.15, 0, TAU); x.fill(); // the tight centre
      const g = x.createRadialGradient(-R * 0.35, -R * 0.42, 0, -R * 0.35, -R * 0.42, R * 1.15); // the sun on its near-left side
      g.addColorStop(0, 'rgba(255,250,214,0.4)'); g.addColorStop(1, 'rgba(255,250,214,0)');
      x.fillStyle = g; x.beginPath(); x.arc(0, 0, R * 1.02, 0, TAU); x.fill();
      x.restore();
    });
  }

  /** A closed bud: green bracts wrapped tight, the dry tips of the spent florets just showing. */
  function drawBud(p) {
    const R = p.R, S = Math.ceil(R * 2.7) + 2, c = S / 2;
    p.S = S;
    p.lay = fine(S, S, (x) => {
      x.fillStyle = '#c8b15a'; x.beginPath(); x.ellipse(c, c - R * 0.78, R * 0.1, R * 0.16, 0, 0, TAU); x.fill();
      const g = x.createLinearGradient(c - R * 0.22, 0, c + R * 0.22, 0);
      g.addColorStop(0, '#79a548'); g.addColorStop(0.5, '#5a8a35'); g.addColorStop(1, '#456f29');
      x.fillStyle = g; x.beginPath(); x.moveTo(c - R * 0.2, c); x.quadraticCurveTo(c - R * 0.26, c - R * 0.5, c - R * 0.06, c - R * 0.8); x.lineTo(c + R * 0.06, c - R * 0.8); x.quadraticCurveTo(c + R * 0.26, c - R * 0.5, c + R * 0.2, c); x.closePath(); x.fill();
      x.strokeStyle = 'rgba(170,206,120,0.8)'; x.lineWidth = Math.max(0.3, R * 0.03);
      x.beginPath(); x.moveTo(c - R * 0.06, c - R * 0.05); x.quadraticCurveTo(c - R * 0.14, c - R * 0.45, c - R * 0.03, c - R * 0.76); x.stroke();
      x.strokeStyle = '#5a8a35'; x.lineWidth = Math.max(0.3, R * 0.045); x.lineCap = 'round';
      x.beginPath(); for (const s of [-1, 1]) { x.moveTo(c + s * R * 0.12, c); x.quadraticCurveTo(c + s * R * 0.3, c + R * 0.08, c + s * R * 0.26, c + R * 0.4); } x.stroke();
    });
  }

  /* ---------- the land ---------- */

  // the wood's colours, [shade, middle, sunlit] before the haze: oak, beech, ash, alder, spruce, the shrubs at its foot,
  // the dark under the trees, bark
  const PAL = {
    oak: [[22, 46, 30], [64, 100, 42], [152, 174, 82]],
    beech: [[26, 52, 32], [74, 114, 46], [168, 190, 92]],
    ash: [[34, 62, 40], [96, 134, 60], [182, 200, 108]],
    alder: [[18, 40, 30], [50, 88, 42], [126, 154, 74]],
    spruce: [[12, 32, 30], [32, 68, 54], [94, 128, 90]],
    shrub: [[30, 60, 32], [90, 134, 54], [182, 206, 106]],
    hazel: [[34, 62, 34], [104, 140, 62], [192, 208, 118]],
    birch: [[40, 64, 40], [110, 146, 62], [198, 212, 118]],
    willow: [[46, 62, 58], [106, 130, 104], [186, 198, 170]],
    inside: [[14, 24, 18], [28, 42, 28], [52, 68, 42]],
    bark: [[40, 38, 36], [84, 78, 68], [150, 140, 122]],
  };
  const BROAD = ['oak', 'oak', 'oak', 'beech', 'beech', 'beech', 'ash', 'ash', 'alder', 'alder', 'birch', 'willow'];
  // the meadow's ground colour by nearness (0 at the foot of the wood, 1 the bottom edge), and its dry and lush patches
  const MEAD = [[0, [156, 178, 112]], [0.05, [140, 172, 80]], [0.14, [116, 160, 58]], [0.3, [90, 142, 46]], [0.6, [64, 118, 36]], [1, [42, 86, 27]]];
  const DRY = [178, 180, 98], LUSH = [50, 98, 36];
  // blade colours: deep, ordinary, fresh, yellow-green, blue-green, straw, sunlit
  const BLADE = [[34, 78, 27], [56, 110, 35], [84, 138, 43], [122, 156, 52], [60, 106, 62], [162, 160, 92], [136, 182, 70]];

  /** A separable box blur, n passes (about a gaussian). */
  function blur(src, W, H, r, n = 2) {
    let a = src.slice(); const b = new Float32Array(W * H), d = 2 * r + 1;
    for (let pass = 0; pass < n; pass++) {
      for (let j = 0; j < H; j++) { const o = j * W; let s = 0; for (let i = -r; i < W + r; i++) { if (i + r < W) s += a[o + Math.min(W - 1, i + r)]; else s += a[o + W - 1]; if (i - r - 1 >= 0) s -= a[o + i - r - 1]; else s -= a[o]; if (i >= 0 && i < W) b[o + i] = s / d; } }
      for (let i = 0; i < W; i++) { let s = 0; for (let j = -r; j < H + r; j++) { if (j + r < H) s += b[(j + r) * W + i]; else s += b[(H - 1) * W + i]; if (j - r - 1 >= 0) s -= b[(j - r - 1) * W + i]; else s -= b[i]; if (j >= 0 && j < H) a[j * W + i] = s / d; } }
    }
    return a;
  }

  /** The meadow's ground: its colour by distance, patches a few metres across seen in perspective, a fine grain. */
  function* meadowBase(d, x) {
    const { w, h, hz, G, CM, u } = d, m0 = Math.floor(hz - u * 0.006), MW = Math.ceil(w), MH = h - m0;
    const img = new ImageData(MW, MH), D = img.data;
    for (let j = 0; j < MH; j++) {
      const y = m0 + j + 0.5, z = Math.max(0.012, (y - hz) / G), ppm = CM * 100 * z, dist = 1.5 / z;
      const base = ramp(MEAD, z), haze = 0.5 * Math.exp(-z * 12), pk = sm(0.012, 0.07, z), tk = sm(0.01, 0.3, z), vf = 1 / (1 + 7 * z);
      for (let i = 0; i < MW; i++) {
        const X = i + 0.5, o = (j * MW + i) * 4;
        let c0 = base[0], c1 = base[1], c2 = base[2];
        if (pk > 0) {
          const kk = clamp((DAY.fbm(((X - w * 0.5) / ppm) * 0.2, dist * 0.2, 31, 3) - 0.5) * 2.6, -1, 1) * pk * 0.7, e = kk > 0 ? DRY : LUSH, a = Math.abs(kk);
          c0 += (e[0] - c0) * a; c1 += (e[1] - c1) * a; c2 += (e[2] - c2) * a;
        }
        const f = 1 + ((DAY.vnoise(X * 0.85, y * vf, 33) - 0.5) * 0.36 + (DAY.vnoise(X * 0.28, y * vf * 0.35, 34) - 0.5) * 0.2) * tk;
        c0 *= f; c1 *= f; c2 *= f;
        D[o] = c0 + (HAZE[0] - c0) * haze; D[o + 1] = c1 + (HAZE[1] - c1) * haze; D[o + 2] = c2 + (HAZE[2] - c2) * haze; D[o + 3] = 255;
      }
      if (j % 16 === 15) yield;
    }
    const c = document.createElement('canvas'); c.width = MW; c.height = MH; c.getContext('2d').putImageData(img, 0, 0);
    x.imageSmoothingEnabled = true; x.drawImage(c, 0, m0, MW, MH);
  }

  /**
   * The hills and the wood, worked out pixel by pixel. Each crown is heaped from rounded clumps (smaller ones boiling out
   * round the bigger), each a dome of leaf clusters (noise in its height, a ragged rim); a spruce is tiers of drooping
   * branches. The heights make a surface: each point is lit by how it faces the sun, shaded where a nearer clump stands
   * between it and the sun, darker in the hollows between clumps and low in the crown, then hazed by its distance.
   */
  function* woodLayer(d, x) {
    const { w, hz, u, pv } = d, q = Math.min(dprOf(), 1.5), R = DAY.rng(7213);
    const top = d.y0, bot = Math.ceil(hz + u * 0.03), m0 = hz - u * 0.006;
    const BW = Math.max(1, Math.round(w * q)), BH = Math.max(1, Math.round((bot - top) * q)), N = BW * BH;
    const Z = new Float32Array(N).fill(-1e9), A = new Float32Array(N), ID = new Int16Array(N).fill(-1), NB = new Float32Array(N), NS = new Float32Array(N);
    for (let j = 0; j < BH; j++) { // leaf clusters, two grains
      for (let i = 0; i < BW; i++) { const p = j * BW + i; NB[p] = DAY.vnoise(i / (3 * q), j / (2.6 * q), 11) * 0.65 + DAY.vnoise(i / (1.45 * q), j / (1.35 * q), 13) * 0.35; NS[p] = DAY.vnoise(i / (1.05 * q), j / (1.05 * q), 12); }
      if (j % 32 === 31) yield;
    }
    const parts = [], part = (o) => { parts.push({ lv: 0, haze: 0.2, z0: 0, ...o }); return parts.length - 1; };
    // a rounded clump: its height a dome plus the leaf clusters, its rim ragged
    const ball = (cx, cy, rad, cz, id, bump, rough) => {
      const X = cx * q, Y = (cy - top) * q, rr = rad * q, Zc = cz * q, bq = bump * q;
      const x0 = Math.max(0, Math.floor(X - rr - 1)), x1 = Math.min(BW - 1, Math.ceil(X + rr + 1)), y0 = Math.max(0, Math.floor(Y - rr - 1)), y1 = Math.min(BH - 1, Math.ceil(Y + rr + 1));
      for (let j = y0; j <= y1; j++) {
        const dy = j + 0.5 - Y, row = j * BW;
        for (let i = x0; i <= x1; i++) {
          const p = row + i, dx = i + 0.5 - X, dd = Math.sqrt(dx * dx + dy * dy), re = rr * (1 - rough + rough * 1.5 * (0.6 * NB[p] + 0.4 * NS[p]));
          if (dd >= re + 0.5) continue;
          const zz = Zc + Math.sqrt(Math.max(0, re * re - dd * dd)) + (NB[p] - 0.5) * bq;
          if (zz > Z[p]) { Z[p] = zz; ID[p] = id; }
          const cov = re - dd + 0.5;
          if (cov > A[p]) A[p] = cov > 1 ? 1 : cov;
        }
      }
    };
    // a straight-sided block (the dark under the trees, a trunk): rounded across if asked, its top edge ragged
    const box = (xa, xb, ya, yb, cz, id, round) => {
      const i0 = Math.max(0, Math.floor(xa * q)), i1 = Math.min(BW - 1, Math.ceil(xb * q)), j0 = Math.max(0, Math.floor((ya - top) * q)), j1 = Math.min(BH - 1, Math.ceil((yb - top) * q));
      const mid = (xa + xb) * 0.5 * q, half = Math.max(0.5, (xb - xa) * 0.5 * q);
      for (let j = j0; j <= j1; j++) {
        for (let i = i0; i <= i1; i++) {
          const p = j * BW + i;
          if (j - j0 < NB[p] * 3 * q) continue;
          const zz = cz * q + (round ? Math.sqrt(Math.max(0, 1 - ((i + 0.5 - mid) / half) ** 2)) * half * 0.6 : (NB[p] - 0.5) * q);
          if (zz > Z[p]) { Z[p] = zz; ID[p] = id; }
          A[p] = 1;
        }
      }
    };
    const crown = (t, id) => {
      const { x: tx, base, ht, wd } = t, yc = base - ht * 0.56, ax = wd * 0.5, ay = ht * 0.44, bump = clamp(wd * 0.045, 0.8, 3), cl = [];
      const n = 7 + Math.floor(R() * 5);
      for (let i = 0; i < n; i++) {
        const a = R() * TAU, rr = Math.sqrt(R()), r = wd * (0.17 + R() * 0.1);
        const cx = tx + Math.cos(a) * rr * Math.max(0, ax - r * 0.55), cy = yc + (Math.sin(a) * rr * 0.9 - 0.06) * Math.max(0, ay - r * 0.5);
        const e = 1 - ((cx - tx) / ax) ** 2 - ((cy - yc) / ay) ** 2, cz = t.z0 + Math.sqrt(Math.max(0, e)) * wd * 0.3; // the crown a dome: its middle nearer us
        cl.push([cx, cy, r, cz]);
        for (let k = 0, m = 2 + Math.floor(R() * 3); k < m; k++) { // smaller clumps boiling out round its upper and outer side
          const ang = Math.atan2(cy - (yc + ay * 0.25), cx - tx) + (R() - 0.5) * 2.2, r2 = r * (0.42 + R() * 0.2), dd = r * (0.62 + R() * 0.25);
          cl.push([cx + Math.cos(ang) * dd, cy + Math.sin(ang) * dd, r2, cz + r * 0.18]);
        }
      }
      for (const [cx, cy, r, cz] of cl) ball(cx, cy, r, cz, id, bump, 0.2);
    };
    const spruce = (t, id) => {
      const { x: tx, base, ht, wd } = t, tiers = 10 + Math.floor(R() * 5), Yt = base - ht, ph = R(), X = tx * q;
      const j0 = Math.max(0, Math.floor((Yt - top) * q)), j1 = Math.min(BH - 1, Math.ceil((base - top) * q));
      for (let j = j0; j <= j1; j++) {
        const tt = (top + (j + 0.5) / q - Yt) / ht, mh = wd * 0.5 * Math.pow(Math.max(0, tt), 0.85) * q;
        if (mh <= 0.3) continue;
        const i0 = Math.max(0, Math.floor(X - mh - 2)), i1 = Math.min(BW - 1, Math.ceil(X + mh + 2));
        for (let i = i0; i <= i1; i++) {
          const p = j * BW + i, dx = i + 0.5 - X, ax = Math.abs(dx) / mh;
          const f = (((tt * tiers - 0.4 * ax * ax + ph) % 1) + 1) % 1; // where in its tier: 0 tucked under the one above, 1 its drooping lower edge
          const hw = mh * (0.48 + 0.52 * Math.pow(f, 0.6)) * (0.86 + 0.26 * NB[p]);
          if (Math.abs(dx) >= hw + 0.5) continue;
          const zz = t.z0 * q + Math.sqrt(Math.max(0, hw * hw - dx * dx)) * 0.8 + f * mh * 0.14 + (NS[p] - 0.5) * 1.4 * q;
          if (zz > Z[p]) { Z[p] = zz; ID[p] = id; }
          const cov = hw + 0.5 - Math.abs(dx);
          if (cov > A[p]) A[p] = cov > 1 ? 1 : cov;
        }
      }
    };

    // the trees, as at night: two rows, the near one thinning out where the meadow opens on the left
    const woodH = (X) => { const kx = X / w; return u * (0.05 + 0.1 * (0.5 + 0.5 * Math.tanh((kx - 0.45) * 6)) + 0.03 * Math.sin(kx * 17 + 1.3)); };
    const trees = [];
    for (const [row, sc] of [[0, 0.82], [1, 1]]) {
      const base0 = hz + (row ? u * 0.012 : -u * 0.008);
      for (let X = -30; X < w + 30;) {
        const kx = X / w, wh = woodH(X) * sc * (0.75 + R() * 0.5);
        if (!row && kx < 0.3 && R() < 0.45) { X += u * 0.05; continue; } // gaps in the far row on the left
        if (row && kx < 0.42 && R() < 0.6) { X += u * 0.06; continue; } // the near row thins out where the meadow opens
        const base = base0 + (R() - 0.5) * u * 0.004, z0 = row * 140 + R() * 24, lv = (R() - 0.5) * 0.1;
        if (R() < 0.22) { const wd = wh * (0.28 + R() * 0.1); trees.push({ k: 'spruce', x: X, base, ht: wh * 1.25, wd, row, z0, lv }); X += wd * (0.6 + R() * 0.6); }
        else { const wd = wh * (0.7 + R() * 0.5); trees.push({ k: BROAD[(R() * BROAD.length) | 0], x: X, base, ht: wh, wd, row, z0, lv, open: row && kx < 0.45 }); X += wd * (0.45 + R() * 0.45); }
      }
    }
    for (let i = 0; i < trees.length; i++) {
      const t = trees[i], haze = t.row ? 0.13 : 0.3;
      if (t.k === 'spruce') { spruce(t, part({ pal: PAL.spruce, haze, z0: t.z0, base: t.base, ht: t.ht, lv: t.lv })); continue; }
      if (t.row && !t.open) box(t.x - t.wd * 0.42, t.x + t.wd * 0.42, t.base - t.ht * 0.42, t.base + 1, t.z0 - 30, part({ pal: PAL.inside, haze, z0: t.z0, flat: 1 }));
      if (t.open || R() < 0.3) box(t.x - t.wd * 0.035, t.x + t.wd * 0.035, t.base - t.ht * 0.45, t.base + 1, t.z0 - 8, part({ pal: PAL.bark, haze, z0: t.z0 - 8 }), true);
      crown(t, part({ pal: PAL[t.k], haze, z0: t.z0, base: t.base, ht: t.ht, lv: t.lv }));
      if (i % 2 === 1) yield;
    }
    // shrubs along the foot of the wood (hazel, hawthorn, young trees), fewer where the meadow opens
    for (let X = -10, ns = 0; X < w + 10; X += u * (0.006 + R() * 0.012)) {
      if (++ns % 24 === 0) yield;
      if (R() > 0.3 + 0.6 * sm(0.25, 0.55, X / w)) continue;
      const sb = hz + u * (0.011 + R() * 0.005), sr = u * (0.005 + R() * 0.009), id = part({ pal: R() < 0.65 ? PAL.shrub : PAL.hazel, haze: 0.1, z0: 300, base: sb, ht: sr * 2.6, lv: (R() - 0.5) * 0.12 });
      for (let k = 0, m = 3 + Math.floor(R() * 3); k < m; k++) ball(X + (R() - 0.5) * sr * 2.2, sb - sr * (0.5 + R() * 0.9), sr * (0.5 + R() * 0.5), 300 + R() * 6, id, 0.9, 0.24);
    }
    yield;

    // light and colour
    const ZL = new Float32Array(N);
    for (let p = 0; p < N; p++) ZL[p] = ID[p] >= 0 ? Z[p] - parts[ID[p]].z0 * q : 0;
    const ZB = blur(ZL, BW, BH, Math.max(1, Math.round(4 * q)));
    yield;
    const hf = new Float32Array(BW), hn = new Float32Array(BW); // the hills' crests (CSS y) along the columns
    for (let i = 0; i < BW; i++) {
      const X = (i + 0.5) / q;
      hf[i] = hz - u * (0.03 + 0.075 * DAY.fbm(X / (u * 0.5), 3.3, 77, 4));
      hn[i] = hz - u * (0.008 + 0.05 * DAY.fbm(X / (u * 0.32), 7.7, 78, 4) * (1.15 - (0.6 * X) / w));
    }
    const FARH = mix([92, 124, 138], HAZE, 0.62), NEARH = mix([76, 112, 84], HAZE, 0.46);
    const img = new ImageData(BW, BH), P = img.data;
    const hy = Math.hypot(SUN[0], SUN[1]), ux = SUN[0] / hy, uy = SUN[1] / hy, rise = SUN[2] / hy;
    for (let j = 0; j < BH; j++) {
      const y = top + (j + 0.5) / q;
      for (let i = 0; i < BW; i++) {
        const p = j * BW + i, o = p * 4;
        // the hills behind: wooded, mottled, their slopes toward the sun a little lighter, hazier down in the valley
        let hr = 0, hg = 0, hb = 0, ha = 0;
        if (y > hf[i] - 1 && y < m0 + 1) {
          const v = sm(hf[i], hz, y) * 0.3, t1 = (NB[p] - 0.5) * 10;
          hr = FARH[0] + t1 + (HAZE[0] - FARH[0]) * v; hg = FARH[1] + t1 + (HAZE[1] - FARH[1]) * v; hb = FARH[2] + t1 + (HAZE[2] - FARH[2]) * v;
          ha = clamp((y - hf[i]) * q + 0.5, 0, 1);
          if (y > hn[i] - 1) {
            const cn = clamp((y - hn[i]) * q + 0.5, 0, 1), sl = ((hn[Math.min(BW - 1, i + 2)] - hn[Math.max(0, i - 2)]) * q) / 4;
            const lit = 1 + clamp(-sl * 1.6, -0.14, 0.14), t2 = (NB[p] - 0.5) * 24 + (NS[p] - 0.5) * 8, vn = sm(hn[i], hz, y) * 0.24;
            const nr = (NEARH[0] + t2) * lit, ng = (NEARH[1] + t2) * lit, nb = (NEARH[2] + t2) * lit;
            hr += (nr + (HAZE[0] - nr) * vn - hr) * cn; hg += (ng + (HAZE[1] - ng) * vn - hg) * cn; hb += (nb + (HAZE[2] - nb) * vn - hb) * cn;
          }
          ha *= clamp((m0 - y) * q + 0.5, 0, 1);
        }
        const ta = ID[p] >= 0 ? A[p] : 0;
        let tr = 0, tg = 0, tb = 0;
        if (ta > 0) {
          const t = parts[ID[p]], z0 = Z[p], zl0 = ZL[p];
          let lv;
          if (t.flat) lv = 0.2 + (NB[p] - 0.5) * 0.3;
          else {
            // the surface's slope, from the gentler side (so no line shows where one clump stands over another)
            const zr = i < BW - 1 && ID[p + 1] >= 0 ? Z[p + 1] - z0 : -2.2, zw = i > 0 && ID[p - 1] >= 0 ? z0 - Z[p - 1] : 2.2;
            const zd = j < BH - 1 && ID[p + BW] >= 0 ? Z[p + BW] - z0 : -2.2, zu = j > 0 && ID[p - BW] >= 0 ? z0 - Z[p - BW] : 2.2;
            const gx = clamp(Math.abs(zr) < Math.abs(zw) ? zr : zw, -2.5, 2.5), gy = clamp(Math.abs(zd) < Math.abs(zu) ? zd : zu, -2.5, 2.5);
            const nl = Math.hypot(gx, gy, 1), nx = -gx / nl, ny = -gy / nl, nz = 1 / nl;
            const lam = Math.max(0, (nx * SUN[0] + ny * SUN[1] + nz * SUN[2] + 0.22) / 1.22);
            let occ = 0; // a clump nearer the sun standing above the line from here to it
            for (let s = 1; s <= 12; s++) {
              const dist = s * 2 * q, ii = Math.round(i + ux * dist), jj = Math.round(j + uy * dist);
              if (ii < 0 || jj < 0 || ii >= BW) break;
              const over = ZL[jj * BW + ii] - (zl0 + dist * rise);
              if (over > 0) { const oc = over / (6 * q); if (oc > occ) { occ = oc > 1 ? 1 : oc; if (occ === 1) break; } }
            }
            const cav = clamp((ZB[p] - zl0) / (5 * q), 0, 1), under = t.base ? sm(t.base - t.ht * 0.45, t.base + 2, y) : 0;
            lv = 0.1 + 0.2 * (0.5 - 0.5 * ny) + 0.78 * lam * (1 - 0.85 * occ) - 0.3 * cav - 0.28 * under + (NS[p] - 0.5) * 0.14 + t.lv;
          }
          lv = clamp(lv, 0, 1);
          const S = t.pal[0], M = t.pal[1], L = t.pal[2];
          if (lv < 0.42) { const k = lv / 0.42; tr = S[0] + (M[0] - S[0]) * k; tg = S[1] + (M[1] - S[1]) * k; tb = S[2] + (M[2] - S[2]) * k; }
          else { const k = (lv - 0.42) / 0.58; tr = M[0] + (L[0] - M[0]) * k; tg = M[1] + (L[1] - M[1]) * k; tb = M[2] + (L[2] - M[2]) * k; }
          tb += (1 - lv) * 10; // the blue sky's light in the shade
          const hzA = t.haze + (1 - lv) * 0.05;
          tr += (HAZE[0] - tr) * hzA; tg += (HAZE[1] - tg) * hzA; tb += (HAZE[2] - tb) * hzA;
        }
        const a = ta + ha * (1 - ta);
        if (a <= 0.003) { P[o + 3] = 0; continue; }
        const hk = (ha * (1 - ta)) / a, tk = ta / a;
        P[o] = tr * tk + hr * hk; P[o + 1] = tg * tk + hg * hk; P[o + 2] = tb * tk + hb * hk; P[o + 3] = a * 255;
      }
      if (j % 8 === 7) yield;
    }
    const c = document.createElement('canvas'); c.width = BW; c.height = BH; c.getContext('2d').putImageData(img, 0, 0);
    x.imageSmoothingEnabled = true; x.drawImage(c, 0, top, BW / q, BH / q);
    if (pv) return;
    // tall herbs along the foot of the wood: nettles, meadowsweet's creamy plumes, rosebay willowherb's pink spikes
    const R2 = DAY.rng(515), stem = new Path2D(), cream = new Path2D(), pink = new Path2D();
    for (let X = -2; X < w + 2; X += 1.4 + R2() * 2.6) {
      const yb = hz + u * (0.011 + R2() * 0.007), ht = u * (0.006 + R2() * 0.014), lean = (R2() - 0.4) * ht * 0.3, n1 = DAY.vnoise(X / 26, 1.5, 61), n2 = DAY.vnoise(X / 34, 4.5, 62);
      stem.moveTo(X, yb); stem.quadraticCurveTo(X + lean * 0.2, yb - ht * 0.6, X + lean, yb - ht);
      if (n1 > 0.62 && R2() < 0.7) { cream.moveTo(X + lean + 1.6, yb - ht); cream.ellipse(X + lean, yb - ht, 1.6, 1.2, 0, 0, TAU); }
      else if (n2 > 0.66 && R2() < 0.6) { pink.moveTo(X + lean, yb - ht); pink.rect(X + lean - 0.7, yb - ht - ht * 0.35, 1.4, ht * 0.35); }
    }
    x.lineCap = 'round'; x.lineWidth = 0.8; x.strokeStyle = rgba(mix([70, 112, 50], HAZE, 0.25)); x.stroke(stem);
    x.fillStyle = rgba(mix([236, 228, 196], HAZE, 0.2)); x.fill(cream);
    x.fillStyle = rgba(mix([206, 96, 160], HAZE, 0.3)); x.fill(pink);
    // the haze lying along the foot of the wood
    const hg = x.createLinearGradient(0, hz - u * 0.07, 0, hz + u * 0.02);
    hg.addColorStop(0, 'rgba(228,238,244,0)'); hg.addColorStop(0.72, 'rgba(228,238,244,0.2)'); hg.addColorStop(1, 'rgba(228,238,244,0)');
    x.fillStyle = hg; x.fillRect(0, hz - u * 0.07, w, u * 0.09);
  }

  // the meadow's flowers: per m², head size and stalk height (cm), its colour as a speck far off
  const FLW = [
    { k: 'dfl', den: 1.3, cm: 4, s0: 4, s1: 14, dot: [248, 198, 24] }, // dandelions in flower
    { k: 'clk', den: 0.8, cm: 3.6, s0: 16, s1: 32, dot: [250, 250, 246] }, // and gone to seed
    { k: 'btc', den: 1.2, cm: 2, s0: 24, s1: 45, dot: [255, 214, 32] }, // buttercups
    { k: 'clv', den: 1.6, cm: 2, s0: 4, s1: 10, dot: [242, 240, 228] }, // white clover
    { k: 'rcl', den: 0.35, cm: 2.6, s0: 10, s1: 26, dot: [200, 100, 150] }, // red clover
    { k: 'dsy', den: 0.3, cm: 4.5, s0: 30, s1: 55, dot: [250, 250, 244] }, // ox-eye daisies
    { k: 'yar', den: 0.16, cm: 6, s0: 30, s1: 55, dot: [240, 238, 228] }, // yarrow
    { k: 'knp', den: 0.1, cm: 3, s0: 35, s1: 60, dot: [150, 82, 160] }, // knapweed
  ];
  // each flower's head drawn small (in a box of S px, centred)
  const FDRAW = {
    dfl(x, S) {
      const c = S / 2;
      x.fillStyle = '#f2b912'; x.beginPath(); x.ellipse(c, c, S * 0.47, S * 0.3, 0, 0, TAU); x.fill();
      x.fillStyle = '#f9cd2a'; x.beginPath(); x.ellipse(c - S * 0.04, c - S * 0.03, S * 0.33, S * 0.2, 0, 0, TAU); x.fill();
      x.fillStyle = '#df960a'; x.beginPath(); x.ellipse(c, c, S * 0.1, S * 0.07, 0, 0, TAU); x.fill();
    },
    clk(x, S) {
      const c = S / 2, g = x.createRadialGradient(c - S * 0.08, c - S * 0.08, 0, c, c, S * 0.48);
      g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(0.7, 'rgba(250,251,252,0.85)'); g.addColorStop(1, 'rgba(236,240,246,0)');
      x.fillStyle = g; x.beginPath(); x.arc(c, c, S * 0.48, 0, TAU); x.fill();
      x.strokeStyle = 'rgba(255,255,255,0.7)'; x.lineWidth = S * 0.03; x.beginPath();
      for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU; x.moveTo(c + Math.cos(a) * S * 0.12, c + Math.sin(a) * S * 0.12); x.lineTo(c + Math.cos(a) * S * 0.47, c + Math.sin(a) * S * 0.47); }
      x.stroke();
      x.fillStyle = 'rgba(150,120,80,0.6)'; x.beginPath(); x.arc(c, c + S * 0.04, S * 0.08, 0, TAU); x.fill();
    },
    btc(x, S) {
      const c = S / 2;
      x.fillStyle = '#efb40a'; x.beginPath(); x.ellipse(c, c + S * 0.04, S * 0.42, S * 0.32, 0, 0, TAU); x.fill();
      x.fillStyle = '#ffd626'; x.beginPath(); x.ellipse(c - S * 0.04, c - S * 0.02, S * 0.34, S * 0.24, 0, 0, TAU); x.fill();
      x.fillStyle = 'rgba(255,252,224,0.9)'; x.beginPath(); x.ellipse(c - S * 0.14, c - S * 0.08, S * 0.1, S * 0.06, 0, 0, TAU); x.fill();
    },
    clv(x, S) {
      const c = S / 2;
      x.fillStyle = '#d9cbb8'; x.beginPath(); x.arc(c, c, S * 0.4, 0, TAU); x.fill();
      x.fillStyle = '#f6f3e8'; x.beginPath(); x.arc(c - S * 0.04, c - S * 0.06, S * 0.32, 0, TAU); x.fill();
    },
    rcl(x, S) {
      const c = S / 2;
      x.fillStyle = '#b44f8a'; x.beginPath(); x.arc(c, c, S * 0.4, 0, TAU); x.fill();
      x.fillStyle = '#de8ab8'; x.beginPath(); x.arc(c - S * 0.05, c - S * 0.08, S * 0.28, 0, TAU); x.fill();
    },
    dsy(x, S) {
      const c = S / 2;
      x.save(); x.translate(c, c); x.scale(1, 0.62); x.fillStyle = '#fbfbf6'; x.strokeStyle = 'rgba(150,160,150,0.5)'; x.lineWidth = S * 0.02;
      for (let i = 0; i < 18; i++) { x.save(); x.rotate((i / 18) * TAU); x.beginPath(); x.ellipse(S * 0.27, 0, S * 0.21, S * 0.055, 0, 0, TAU); x.fill(); x.stroke(); x.restore(); }
      x.fillStyle = '#efb81a'; x.beginPath(); x.arc(0, 0, S * 0.12, 0, TAU); x.fill();
      x.restore();
    },
    yar(x, S) {
      const c = S / 2;
      x.fillStyle = 'rgba(150,150,130,0.6)'; x.beginPath(); x.ellipse(c, c + S * 0.04, S * 0.46, S * 0.18, 0, 0, TAU); x.fill();
      x.fillStyle = '#f5f3ea'; x.beginPath(); x.ellipse(c - S * 0.02, c - S * 0.02, S * 0.44, S * 0.15, 0, 0, TAU); x.fill();
    },
    knp(x, S) {
      const c = S / 2;
      x.fillStyle = '#5e5a32'; x.beginPath(); x.arc(c, c + S * 0.14, S * 0.18, 0, TAU); x.fill();
      x.strokeStyle = '#9a4fa8'; x.lineWidth = S * 0.08; x.lineCap = 'round'; x.beginPath();
      for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i / 6 - 0.5) * 2; x.moveTo(c, c + S * 0.06); x.lineTo(c + Math.cos(a) * S * 0.38, c + S * 0.06 + Math.sin(a) * S * 0.34); }
      x.stroke();
    },
  };
  const FSIZES = [3, 6, 12];
  function flowerSprites() {
    const out = {};
    for (const k of Object.keys(FDRAW)) out[k] = FSIZES.map((S) => fine(S, S, (x) => FDRAW[k](x, S)));
    return out;
  }

  /** A dandelion's rosette of toothed leaves lying in the grass round its foot, foreshortened on the ground. */
  function rosette(x, p, d) {
    const r = DAY.rng(300 + p.i * 13), across = d.CM * p.z, deep = (d.G * p.z * p.z) / 150; // px per cm across and in depth
    const n = 6 + ((r() * 4) | 0);
    for (let k = 0; k < n; k++) {
      const th = (k / n) * TAU + r() * 0.6, len = 9 + 9 * r(), wid = 1.4 + 1.2 * r(), ca = Math.cos(th), sa = Math.sin(th), lift = 0.25 + 0.3 * r();
      const S = (al, ac) => [p.x + (ca * al - sa * ac) * across, p.yb - (sa * al + ca * ac) * deep - al * lift * across * 0.25];
      const left = [], right = [];
      for (let s = 0; s <= 12; s++) { // the lobes point back toward the base (runcinate)
        const t = s / 12, lobe = 0.62 + 0.55 * ((t * 5) % 1), wd = wid * Math.sin(Math.PI * Math.min(1, t * 1.15)) ** 0.6 * (t < 0.92 ? lobe : 0.6);
        left.push(S(len * t, wd)); right.push(S(len * t, -wd));
      }
      x.fillStyle = rgba(k % 2 ? [58, 104, 40] : [72, 120, 46]);
      x.beginPath(); left.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); for (let i = right.length - 1; i >= 0; i--) x.lineTo(right[i][0], right[i][1]); x.closePath(); x.fill();
      const m0 = S(0, 0), m1 = S(len * 0.85, 0);
      x.strokeStyle = 'rgba(176,200,120,0.55)'; x.lineWidth = Math.max(0.4, 0.2 * across); x.beginPath(); x.moveTo(m0[0], m0[1]); x.lineTo(m1[0], m1[1]); x.stroke();
    }
  }

  /**
   * The meadow from the wood toward us, a band at a time: blades whose size follows the distance (tapered, their tips
   * often catching the sun), the flowers sitting among them, the grasses' seed heads and sorrel above, the near
   * dandelions' rosettes at their feet.
   */
  function* meadowStrokes(d, x) {
    const { w, h, hz, G, pv } = d, CM = d.GM, R = DAY.rng(9431), spr = flowerSprites();
    yield;
    const bands = [];
    for (let z = 0.028; z < 1.1;) { const z2 = Math.min(1.12, z * 1.17 + 0.004); bands.push([z, z2]); z = z2; }
    x.lineCap = 'round';
    for (const [zA, zB] of bands) {
      const zc = (zA + zB) / 2, pc = CM * zc, yA = hz + G * zA, yB = Math.min(h + 2, hz + G * zB);
      if (yA > h + 1) break;
      const haze = 0.5 * Math.exp(-zc * 12), tone = (c) => mix(c, HAZE, haze);
      for (const p of d.plants) if (p.z >= zA && p.z < zB && p.yb < h + 4) rosette(x, p, d);
      // the blades
      const bw = Math.max(0.45, 0.42 * pc), cover = pv ? 0.35 : 0.3 + 0.95 * sm(0.03, 0.5, zc), fill = bw >= 1.05;
      const n = Math.min(6000, Math.round((cover * w * (yB - yA)) / (0.5 * bw * Math.max(2.4, 12 * pc))));
      const sets = [BLADE.map(() => new Path2D()), BLADE.map(() => new Path2D())], tips = [new Path2D(), new Path2D()], heads = [];
      for (let i = 0; i < n; i++) {
        const X = R() * (w + 8) - 4, Y = yA + R() * (yB - yA), zz = Math.max(0.01, (Y - hz) / G), pz = CM * zz;
        const pn = DAY.fbm(((X - w / 2) / (pz * 100)) * 0.2, (1.5 / zz) * 0.2, 31, 3) - 0.5;
        const hb = Math.max(1.6, (5 + 20 * R() ** 1.4) * pz) * (0.8 + 0.5 * (pn + 0.5)), a = (R() - 0.38) * 0.5 + (R() - 0.5) * 0.3;
        const tx = X + Math.sin(a) * hb, ty = Y - Math.cos(a) * hb, cx = X + Math.sin(a) * hb * 0.22, cy = Y - hb * 0.62;
        const v = R(), ci = pn < -0.08 ? (v < 0.4 ? 0 : v < 0.7 ? 1 : v < 0.88 ? 4 : 2) : pn > 0.1 ? (v < 0.25 ? 3 : v < 0.45 ? 5 : v < 0.7 ? 6 : v < 0.88 ? 2 : 1) : (v < 0.2 ? 0 : v < 0.48 ? 1 : v < 0.72 ? 2 : v < 0.84 ? 6 : v < 0.93 ? 4 : 3);
        const half = i < n * 0.6 ? 0 : 1, P = sets[half][ci];
        if (fill) { const b = bw * (0.7 + 0.6 * R()); P.moveTo(X - b / 2, Y); P.quadraticCurveTo(cx - b * 0.2, cy, tx, ty); P.quadraticCurveTo(cx + b * 0.2, cy, X + b / 2, Y); }
        else { P.moveTo(X, Y); P.quadraticCurveTo(cx, cy, tx, ty); }
        if (pz > 0.5 && R() < 0.32) { // the upper part of the blade, its sunward edge lit
          const t = 0.5, mx = (1 - t) ** 2 * X + 2 * t * (1 - t) * cx + t * t * tx, my = (1 - t) ** 2 * Y + 2 * t * (1 - t) * cy + t * t * ty, o = -bw * 0.2;
          tips[half].moveTo(mx + o, my); tips[half].quadraticCurveTo((cx + tx) / 2 + o, (cy + ty) / 2, tx, ty);
        }
        if (pz > 0.5 && R() < 0.03) heads.push([X, Y, pz, R()]);
      }
      const paint = (k) => { // each blade darker toward its foot, down in the shade of the sward
        for (let ci = 0; ci < BLADE.length; ci++) {
          const c = tone(BLADE[ci]), g = x.createLinearGradient(0, yB, 0, yA - 10 * pc);
          g.addColorStop(0, rgba(mix(c, [24, 52, 22], 0.45 * (1 - haze)))); g.addColorStop(1, rgba(c));
          if (fill) { x.fillStyle = g; x.fill(sets[k][ci]); } else { x.strokeStyle = g; x.lineWidth = bw; x.stroke(sets[k][ci]); }
        }
        x.strokeStyle = rgba(tone([204, 228, 136]), 0.6); x.lineWidth = Math.max(0.4, bw * 0.4); x.stroke(tips[k]);
      };
      if (!pv) yield;
      paint(0);
      // the flowers, in drifts
      const area = (w / (pc * 100)) * (1.5 / zA - 1.5 / zB), stalks = new Path2D(), drawn = [];
      for (let ti = 0; ti < FLW.length; ti++) {
        const F = FLW[ti], cnt = Math.min(pv ? 4 : 700, Math.round(F.den * area)), dots = new Path2D();
        let nd = 0;
        for (let i = 0; i < cnt * 2; i++) {
          const X = R() * w, Y = yA + R() * (yB - yA), zz = Math.max(0.01, (Y - hz) / G), pz = CM * zz;
          if (DAY.fbm(((X - w / 2) / (pz * 100)) * 0.12 + ti * 7.3, (1.5 / zz) * 0.12, 50 + ti, 2) < 0.5) continue;
          const s = F.cm * pz, st = (F.s0 + R() * (F.s1 - F.s0)) * pz, hx = X + (R() - 0.4) * 0.25 * st, hy = Y - st;
          if (s < 1.3) { const ds = Math.max(0.6, s); dots.rect(hx - ds / 2, hy - ds / 2, ds, ds); nd++; continue; }
          stalks.moveTo(X, Y); stalks.quadraticCurveTo(X, Y - st * 0.5, hx, hy + s * 0.3);
          drawn.push([F.k, hx, hy, s]);
        }
        if (nd) { x.fillStyle = rgba(tone(F.dot), clamp(F.cm * pc / 1.3, 0.35, 1).toFixed(3)); x.fill(dots); }
      }
      x.strokeStyle = rgba(tone([92, 132, 58]), 0.85); x.lineWidth = Math.max(0.35, 0.28 * pc); x.stroke(stalks);
      for (const [k, hx, hy, s] of drawn) {
        let si = 0; while (si < FSIZES.length - 1 && FSIZES[si] < s * 0.9) si++;
        const L = spr[k][si]; x.drawImage(L.c, hx - s / 2, hy - s / 2, s, s);
      }
      if (!pv) yield;
      paint(1);
      // the grasses in flower above the rest: timothy's slim spikes, sorrel's rusty ones, the purplish haze of bent and fescue
      if (heads.length) {
        const st = new Path2D(), tim = new Path2D(), sor = new Path2D(), pan = new Path2D();
        for (const [X, Y, pz, v] of heads) {
          const ht = (24 + 22 * ((v * 7.13) % 1)) * pz, lean = (v - 0.4) * 0.2 * ht, tx = X + lean, ty = Y - ht; // (below the eye: they stay in the meadow)
          st.moveTo(X, Y); st.quadraticCurveTo(X, Y - ht * 0.5, tx, ty);
          const hl = (v < 0.6 ? 7 : 9) * pz;
          if (v < 0.6) { tim.moveTo(tx, ty); tim.lineTo(tx + lean * 0.12, ty - hl); }
          else if (v < 0.7) { sor.moveTo(tx, ty); sor.lineTo(tx + lean * 0.1, ty - hl); sor.moveTo(tx, ty - hl * 0.4); sor.lineTo(tx + hl * 0.25, ty - hl * 0.75); }
          else { for (let k = 0; k < 4; k++) { const s = k % 2 ? 1 : -1, l = hl * (0.35 + 0.15 * k); pan.moveTo(tx, ty - k * hl * 0.15); pan.quadraticCurveTo(tx + s * l * 0.7, ty - k * hl * 0.15 - l * 0.3, tx + s * l, ty - k * hl * 0.15 + l * 0.3); } }
        }
        x.strokeStyle = rgba(tone([110, 142, 66]), 0.7); x.lineWidth = Math.max(0.3, 0.16 * pc); x.stroke(st);
        x.strokeStyle = rgba(tone([168, 166, 116]), 0.75); x.lineWidth = Math.max(0.5, 0.5 * pc); x.stroke(tim);
        x.strokeStyle = rgba(tone([146, 98, 72]), 0.75); x.lineWidth = Math.max(0.45, 0.38 * pc); x.stroke(sor);
        x.strokeStyle = rgba(tone([156, 124, 128]), 0.8); x.lineWidth = Math.max(0.3, 0.18 * pc); x.stroke(pan);
      }
      yield;
    }
  }

  /* ---------- the nearest grass, drawn every frame so it bends with the breeze ---------- */

  /** A timothy head: a slim cylinder of packed spikelets, purple anthers hanging out of it. Pivot at its foot. */
  function timothySpr(R, hl, hw) {
    const W = Math.ceil(hw * 2.4) + 2, H = Math.ceil(hl) + 3, cx = W / 2;
    const L = fine(W, H, (x) => {
      const g = x.createLinearGradient(cx - hw / 2, 0, cx + hw / 2, 0);
      g.addColorStop(0, '#d2cc98'); g.addColorStop(0.5, '#aeaa72'); g.addColorStop(1, '#7c7c50');
      x.fillStyle = g; x.beginPath(); x.moveTo(cx - hw * 0.4, H - 1); x.lineTo(cx - hw / 2, H - 1 - hl * 0.15); x.lineTo(cx - hw / 2, 2 + hw * 0.4); x.quadraticCurveTo(cx, 0.5, cx + hw / 2, 2 + hw * 0.4); x.lineTo(cx + hw / 2, H - 1 - hl * 0.15); x.lineTo(cx + hw * 0.4, H - 1); x.closePath(); x.fill();
      x.fillStyle = 'rgba(96,92,60,0.35)';
      for (let i = 0; i < hl * 1.5; i++) x.fillRect(cx - hw / 2 + R() * hw, 2 + R() * (hl - 2), 0.5, 0.5);
      x.fillStyle = 'rgba(150,112,150,0.8)';
      for (let i = 0; i < hl * 0.5; i++) { const s = R() < 0.5 ? -1 : 1; x.fillRect(cx + s * (hw / 2 + 0.2 + R() * 0.5) - 0.3, 2 + R() * (hl - 3), 0.6, 0.9); }
    });
    return { c: L.c, w: W, h: H, px: cx, py: H - 1 };
  }
  /** A wild carrot umbel: rays up from the stalk's tip to a flat-topped, slightly domed head of tiny white flowers. */
  function umbelSpr(R, rw) {
    const W = Math.ceil(rw * 2.4) + 2, H = Math.ceil(rw * 1.4) + 2, cx = W / 2, by = H - 1, hy = by - rw * 0.75;
    const L = fine(W, H, (x) => {
      x.strokeStyle = '#6a8e44'; x.lineWidth = Math.max(0.45, rw * 0.05); x.lineCap = 'round'; x.beginPath();
      for (let j = 0; j < 9; j++) { const ex = cx + (j / 8 - 0.5) * rw * 1.8; x.moveTo(cx, by); x.quadraticCurveTo((cx + ex) / 2, by - rw * 0.3, ex, hy + rw * 0.12); }
      x.stroke();
      x.fillStyle = 'rgba(150,156,130,0.8)'; x.beginPath(); x.ellipse(cx, hy + rw * 0.1, rw * 0.92, rw * 0.16, 0, 0, TAU); x.fill();
      for (let j = 0; j < rw * 14; j++) {
        const dx = (R() * 2 - 1) * rw * 0.95, dome = rw * 0.22 * (1 - (dx / rw) ** 2), yy = hy - dome * R();
        x.fillStyle = dx < rw * 0.2 ? '#fbfaf3' : '#e6e6dc'; x.beginPath(); x.arc(cx + dx, yy, rw * (0.07 + R() * 0.05), 0, TAU); x.fill();
      }
      x.fillStyle = '#5a2a4a'; x.beginPath(); x.arc(cx + rw * 0.05, hy - rw * 0.15, rw * 0.06, 0, TAU); x.fill(); // the one dark floret in the middle
    });
    return { c: L.c, w: W, h: H, px: cx, py: by };
  }
  /** A grass panicle: side branches drooping off the top of the stem, spikelets along them. */
  function panicleSpr(R, l) {
    const W = Math.ceil(l * 2.2) + 4, H = Math.ceil(l * 1.8) + 4, cx = W / 2, by = H - 2;
    const L = fine(W, H, (x) => {
      x.lineCap = 'round'; x.strokeStyle = '#8c8a5c'; x.lineWidth = Math.max(0.3, l * 0.025);
      x.beginPath(); x.moveTo(cx, by); x.lineTo(cx, by - l * 1.5); x.stroke();
      for (let j = 0; j < 7; j++) {
        const yy = by - l * (0.2 + j * 0.19), s = j % 2 ? 1 : -1, bl = l * (0.75 - j * 0.07) * (0.8 + R() * 0.3);
        x.strokeStyle = '#8c8a5c'; x.beginPath(); x.moveTo(cx, yy); x.quadraticCurveTo(cx + s * bl * 0.6, yy - bl * 0.25, cx + s * bl, yy + bl * 0.35); x.stroke();
        for (let k = 0; k < 4; k++) { const t = 0.4 + k * 0.2, ex = cx + s * bl * t, ey = yy - bl * 0.2 * t + bl * 0.55 * t * t; x.fillStyle = k % 2 ? '#b3a27e' : '#9c7f86'; x.beginPath(); x.ellipse(ex, ey, Math.max(0.4, l * 0.04), Math.max(0.6, l * 0.07), s * 0.6, 0, TAU); x.fill(); }
      }
    });
    return { c: L.c, w: W, h: H, px: cx, py: by };
  }

  const FG = ['#3d7826', '#4e8a2e', '#2d6220', '#629f38', '#78ad44'];

  function makeFront(d) {
    const { w, h, u, pv } = d, R = DAY.rng(4242), zf = pv ? 0.5 : 1, blades = [], stems = [];
    for (let X = -4; X < w + 4; X += (2.2 + R() * 2.4) * zf) {
      blades.push({ x: X, hg: pv ? h * (0.04 + 0.1 * R() ** 2) : u * (0.03 + 0.09 * R() ** 2), lean: (R() - 0.35) * 0.35, bw: (1.4 + 2 * R()) * zf, ph: R() * TAU, st: 0.6 + R() * 0.6, c: (R() * FG.length) | 0, hl: R() < 0.42 });
    }
    for (let i = 0, n = Math.round(w / (pv ? 70 : 36)); i < n; i++) {
      const X = R() * w, ht = pv ? h * (0.16 + 0.16 * R()) : u * (0.12 + R() * 0.16), kind = R();
      const s = { x: X, ht, lean: (R() - 0.4) * 0.16, ph: R() * TAU, st: 0.5 + R() * 0.5, lw: (0.9 + R() * 0.6) * zf };
      if (kind < 0.55) s.head = timothySpr(R, ht * (0.12 + R() * 0.06), (2.6 + R()) * zf);
      else if (kind < 0.72) { s.head = umbelSpr(R, pv ? h * 0.05 : u * (0.009 + R() * 0.007)); s.flat = 1; }
      else s.head = panicleSpr(R, ht * (0.1 + R() * 0.06));
      stems.push(s);
    }
    d.blades = blades; d.stems = stems;
  }

  function drawFront(ctx, d, T) {
    const { h, blades, stems } = d, yb = h + 2;
    for (const b of blades) {
      const g = gust(T, b.x), a = b.lean + (0.08 + 0.26 * g) * b.st + 0.06 * Math.sin(T * 0.09 + b.ph) * (0.5 + g);
      b.tx = b.x + Math.sin(a) * b.hg; b.ty = yb - Math.cos(a) * b.hg; b.cx = b.x + Math.sin(a * 0.45) * b.hg * 0.5; b.cy = yb - b.hg * 0.55;
    }
    for (let ci = 0; ci < FG.length; ci++) {
      ctx.fillStyle = FG[ci]; ctx.beginPath();
      for (const b of blades) {
        if (b.c !== ci) continue;
        ctx.moveTo(b.x - b.bw / 2, yb); ctx.quadraticCurveTo(b.cx - b.bw * 0.25, b.cy, b.tx, b.ty); ctx.quadraticCurveTo(b.cx + b.bw * 0.25, b.cy, b.x + b.bw / 2, yb);
      }
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(200,228,136,0.6)'; ctx.lineWidth = 0.8; ctx.lineCap = 'round'; ctx.beginPath(); // their sunlit upper edges
    for (const b of blades) {
      if (!b.hl) continue;
      const mx = 0.25 * b.x + 0.5 * b.cx + 0.25 * b.tx - b.bw * 0.22, my = 0.25 * yb + 0.5 * b.cy + 0.25 * b.ty;
      ctx.moveTo(mx, my); ctx.quadraticCurveTo((b.cx + b.tx) / 2 - b.bw * 0.15, (b.cy + b.ty) / 2, b.tx, b.ty);
    }
    ctx.stroke();
    // the tall stems and their heads
    ctx.strokeStyle = '#557f36'; ctx.lineWidth = d.pv ? 0.7 : 1.3; ctx.beginPath();
    for (const s of stems) {
      const g = gust(T, s.x), a = s.lean + (0.06 + 0.2 * g) * s.st + 0.05 * Math.sin(T * 0.07 + s.ph) * (0.5 + g);
      s.tx = s.x + Math.sin(a) * s.ht; s.ty = yb - Math.cos(a) * s.ht; s.cx = s.x + Math.sin(a * 0.4) * s.ht * 0.5; s.cy = yb - s.ht * 0.55;
      ctx.moveTo(s.x, yb); ctx.quadraticCurveTo(s.cx, s.cy, s.tx, s.ty);
    }
    ctx.stroke();
    for (const s of stems) {
      const H = s.head;
      ctx.save(); ctx.translate(s.tx, s.ty); ctx.rotate(Math.atan2(s.tx - s.cx, s.cy - s.ty) * (s.flat ? 0.35 : 1)); // (an umbel's flat top stays nearly level)
      ctx.drawImage(H.c, -H.px, -H.py, H.w, H.h);
      ctx.restore();
    }
  }

  /* ---------- the scene ---------- */

  function buildSky(w, h, hz) {
    const L = DAY.layer(w, hz + 2), x = L.x, g = x.createLinearGradient(0, 0, 0, hz + 2);
    for (const [o, c] of SKY) g.addColorStop(o, c);
    x.fillStyle = g; x.fillRect(0, 0, w, hz + 2);
    // the sun's glow coming in from high on the left
    const sr = Math.max(w, h) * 0.7, sg = x.createRadialGradient(w * 0.02, -h * 0.1, 0, w * 0.02, -h * 0.1, sr);
    sg.addColorStop(0, 'rgba(255,250,228,0.85)'); sg.addColorStop(0.2, 'rgba(255,246,218,0.38)'); sg.addColorStop(1, 'rgba(255,246,218,0)');
    x.fillStyle = sg; x.fillRect(0, 0, w, hz + 2);
    return L;
  }

  /** Everything that is drawn once, a step at a time: the land (then shown), then the clouds one by one. */
  function* build(d) {
    const { w, h, hz, G, r } = d, L = DAY.layer(w, h - d.y0), x = L.x;
    x.translate(0, -d.y0);
    for (const p of d.plants) if (p.kind !== 'clock') (p.kind === 'flower' ? drawFlower : drawBud)(p); // drawn once; a clock is drawn again as it loses seeds
    yield;
    // the seeds' sprites: a few sizes, each seen from a little above (below the eye) and from below (above it); the first seeds
    d.cls = [1.9, 2.6, 3.5, 4.7, 6.2].map((rh, i) => { const rho = Math.max(1.4, (rh * d.CM) / 4.5); return [seedSprite(31 + i, rho, 0.4), seedSprite(57 + i, rho, -0.5)]; });
    for (let i = 0; i < d.target; i++) { const s = spawn(d, w, h, r() * w, 0); s.y = h * 0.04 + r() * (hz + G * Math.min(1, s.z) * 0.85 - h * 0.04); }
    yield;
    makeFront(d);
    yield;
    yield* meadowBase(d, x);
    yield* woodLayer(d, x);
    yield* meadowStrokes(d, x);
    d.land = L; d.ready = true;
    for (const c of d.clouds.slice().sort((a, b) => a.size - b.size)) { // (the small ones first)
      yield;
      c.spr = DAY.cloud(c.seed, c.size, c.far ? { shade: 'rgba(170,186,206,0.55)', lit: '#fbfcfd' } : {});
      if (c.far) c.y = c.yb - c.spr.h * c.sy * 0.85;
    }
  }

  function make(w, h, sc) {
    const pv = h < 90, r = DAY.rng(20260617), k = Math.max(0.3, sc);
    const hz = Math.round(h * (pv ? 0.56 : 0.7)), G = h - hz, u = pv ? Math.min(w, h * 1.7) * 0.7 : Math.min(w, h);
    // px per cm at the bottom edge (the grass there ~1.5 m off, the eye ~0.55 m up), and nearer things in proportion
    const CM = pv ? 0.065 * h : (4.5 * G) / 240;
    const d = { w, h, hz, G, u, CM, GM: pv ? CM * 0.4 : CM, pv, k, r, T: 0, air: [], ready: false, fade: 0, y0: Math.floor(hz - u * 0.32) }; // (a preview's grass at less than its dandelions' scale)
    d.sky = buildSky(w, h, hz);
    d.clouds = [];
    for (let i = 0; i < (pv ? 1 : 4); i++) {
      const size = (pv ? 40 : 130 + r() * 150) * Math.max(0.4, sc) * (i === 3 ? 0.55 : 1);
      d.clouds.push({ seed: 910 + i * 31, size, x: r() * (w + size) - size, y: h * (0.03 + r() * 0.24), v: (0.08 + r() * 0.08) * k * (i === 3 ? 0.6 : 1), a: 0, a0: 0.92, sy: 1 });
    }
    if (!pv) { // small far ones low over the trees, seen nearly edge-on
      for (let i = 0; i < 3; i++) {
        const size = (55 + 40 * r()) * Math.max(0.4, sc);
        d.clouds.push({ seed: 960 + i * 29, size, x: ((i + r() * 0.7) / 3) * (w + size) - size, yb: hz - u * (0.1 + 0.13 * r()), y: 0, v: 0.025 * k, a: 0, a0: 0.62, sy: 0.6, far: true });
      }
    }
    // the near dandelions: across the width (x), how near (z: 1 is the grass at the bottom edge), what they are, how
    // much of a clock is left, the stalk's length in cm
    const SPOTS = pv ? [[0.3, 0.9, 'flower', 0, 7], [0.7, 1, 'clock', 1, 9]] : [
      [0.05, 1.06, 'clock', 1, 30], [0.13, 0.62, 'flower', 0, 12], [0.2, 0.84, 'clock', 0.6, 27], [0.27, 0.46, 'clock', 1, 24],
      [0.34, 0.95, 'flower', 0, 14], [0.41, 0.7, 'bud', 0, 15], [0.5, 1.1, 'clock', 0.9, 33], [0.57, 0.52, 'flower', 0, 11],
      [0.63, 0.78, 'clock', 0.08, 26], [0.7, 0.4, 'clock', 1, 22], [0.77, 0.98, 'flower', 0, 13], [0.84, 0.66, 'clock', 0.45, 28],
      [0.9, 1.02, 'clock', 1, 31], [0.96, 0.56, 'bud', 0, 14]];
    d.plants = SPOTS.map(([fx, z, kind, full, lcm], i) => {
      const pc = CM * z, p = { x: w * (fx + (r() - 0.5) * 0.03), z, kind, ph: r() * TAU, i };
      p.R = pc * (kind === 'clock' ? 1.85 : kind === 'flower' ? 1.9 : 2.4) * (0.92 + r() * 0.16);
      p.yb = d.hz + G * z;
      p.L = lcm * pc * (0.9 + r() * 0.2);
      p.om = clamp(0.07 * Math.sqrt((h * 0.3) / p.L), 0.05, 0.16); // a long stalk swings slower
      p.sw = Math.max(0.7, 0.4 * pc);
      p.lean = (r() - 0.35) * 0.14; p.cv = (r() - 0.5) * 0.14; // each leans and bends its own way
      p.col = r() < 0.35 ? '#a8a464' : '#9cbb6c'; // (some stalks reddish-brown in the sun)
      if (kind === 'clock') {
        p.all = clockSeeds(DAY.rng(700 + i * 17), Math.round(pv ? 70 : 110 + 50 * Math.min(1, z)));
        p.seeds = p.all.slice();
        if (full < 1) { // blown already: the downwind side first
          const keep = Math.round(p.seeds.length * full);
          p.seeds.sort((a, b) => a.score - b.score); p.seeds.length = keep;
        }
        p.bare = 0; p.fade = 1; p.dirty = true;
      }
      return p;
    });
    const glow = DAY.layer(32, 32), gg = glow.x.createRadialGradient(16, 16, 0, 16, 16, 16);
    gg.addColorStop(0, 'rgba(255,255,248,0.95)'); gg.addColorStop(0.3, 'rgba(255,255,240,0.4)'); gg.addColorStop(1, 'rgba(255,255,240,0)');
    glow.x.fillStyle = gg; glow.x.fillRect(0, 0, 32, 32);
    d.glow = glow;
    const sheen = DAY.layer(64, 32), shg = sheen.x.createRadialGradient(32, 32, 0, 32, 32, 32); // (squashed to half height below)
    shg.addColorStop(0, 'rgba(228,242,196,0.95)'); shg.addColorStop(0.6, 'rgba(228,242,196,0.5)'); shg.addColorStop(1, 'rgba(228,242,196,0)');
    sheen.x.save(); sheen.x.scale(1, 0.5); sheen.x.fillStyle = shg; sheen.x.fillRect(0, 0, 64, 64); sheen.x.restore();
    d.sheen = sheen;
    d.target = pv ? 5 : Math.round(36 + 24 * Math.min(1.6, (w * h) / 800000));
    d.job = build(d);
    if (pv) { while (!d.job.next().done); d.job = null; }
    return d;
  }

  /** A seed comes into the air: from upwind (x, y given), or off a clock (o: its place, its tilt and how near it is). */
  function spawn(d, w, h, x, y, o) {
    const r = d.r, z = o ? o.z : 0.06 + 1.3 * r() ** 2, rho = Math.max(1.4, ((1.8 + 3.2 * z ** 1.1) * d.CM) / 4.5), zs = 0.35 + 0.65 * Math.min(1.3, z);
    let c = 0; for (let i = 1; i < d.cls.length; i++) if (Math.abs(d.cls[i][0].rho - rho) < Math.abs(d.cls[c][0].rho - rho)) c = i;
    const s = { x, y, z, zs, rho, c, spr: d.cls[c][0], vx: (0.3 + 0.8 * gust(d.T, x)) * zs * d.k, vy: 0, th: o ? o.th : (r() - 0.5) * 0.3, wob: r() * TAU, wsp: 0.02 + r() * 0.025, gl: r() < 0.45 ? r() * TAU : -1, land: 0 };
    if (o) { s.x = o.x - Math.sin(s.th) * (s.spr.py - s.spr.cy) * (rho / s.spr.rho); s.y = o.y + Math.cos(s.th) * (s.spr.py - s.spr.cy) * (rho / s.spr.rho); s.vx *= 0.4; s.vy = (o.vy || -0.2) * d.k; }
    d.air.push(s);
    return s;
  }

  function drawSeed(ctx, d, s, F) {
    const sp = d.cls[s.c][s.y < d.hz ? 1 : 0], f = s.rho / sp.rho; // above the eye seen from below, its parasol's underside
    let a = (0.86 + 0.14 * Math.min(1, s.z * 1.5)) * (s.land ? s.land : 1) * F;
    ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.th); ctx.scale(f, f);
    if (s.gl >= 0) { // its hairs catch the sun
      const gl = Math.max(0, Math.sin(s.gl)) ** 14;
      if (gl > 0.02) { const gs = sp.rho * 3.4; ctx.globalAlpha = gl * 0.85 * a; ctx.drawImage(d.glow.c, -gs / 2, sp.cy - sp.py - gs / 2, gs, gs); a = Math.min(1, a + gl * 0.3); }
    }
    ctx.globalAlpha = a;
    ctx.drawImage(sp.c, -sp.cx, -sp.py, sp.w, sp.h);
    ctx.restore();
  }

  function frame(d, ctx) {
    const { w, h, hz, G, k, r } = d, T = ++d.T;
    ctx.drawImage(d.sky.c, 0, 0, w, hz + 2);
    for (const c of d.clouds) {
      if (!c.spr) continue;
      c.a = Math.min(c.a0, c.a + 0.03);
      c.x += c.v * (0.7 + 0.4 * gust(T, c.x));
      if (c.x > w + 10) { c.x = -c.spr.w - 10 - r() * 80; if (!c.far) c.y = h * (0.03 + r() * 0.24); }
      ctx.globalAlpha = c.a; ctx.drawImage(c.spr.c, c.x, c.y, c.spr.w, c.spr.h * c.sy);
    }
    ctx.globalAlpha = 1;
    if (!d.ready) return;
    const F = d.fade = Math.min(1, d.fade + (d.pv ? 1 : 0.08));
    ctx.globalAlpha = F;
    ctx.drawImage(d.land.c, 0, d.y0, w, h - d.y0);
    // a gust's front sweeping over the meadow: the grass bows and shows its pale side
    const cols = d.pv ? 5 : 12, cw = w / cols;
    for (let i = 0; i < cols; i++) {
      const X = (i + 0.5) * cw, a = clamp((gust(T, X) - 0.8) * 0.3, 0, 0.2);
      if (a < 0.02) continue;
      ctx.globalAlpha = a * F; ctx.drawImage(d.sheen.c, X - cw * 1.2, hz + G * 0.12, cw * 2.4, G * 0.8);
    }
    ctx.globalAlpha = 1;

    // the seeds in the air: the breeze carries them, thermals and gusts lift them, in the lulls they sink a little
    const air = d.air;
    for (let i = air.length - 1; i >= 0; i--) {
      const s = air[i], zk = s.zs * k;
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
      const ground = hz + G * clamp(s.z, 0.02, 1);
      if (s.y > ground) { s.land = 1; continue; } // it settles in the grass
      if (s.x > w + 40 || s.y < -60 || s.x < -80) air.splice(i, 1);
    }
    if (air.length < d.target && r() < 0.12 * (0.4 + gust(T, 0))) spawn(d, w, h, -20, h * 0.06 + (hz - h * 0.06) * Math.sqrt(r()));
    { // a gust lifts seeds off the dandelions all over the meadow
      const X = r() * w, g = gust(T, X);
      if (g > 0.7 && air.length < d.target * 1.4 && r() < 0.01 + 0.07 * (g - 0.7)) {
        const z = 0.06 + 0.9 * r() ** 1.6;
        spawn(d, w, h, 0, 0, { x: X, y: hz + G * z - 22 * d.CM * z, z, th: (r() - 0.5) * 1.2, vy: -0.8 - 0.8 * g });
      }
    }
    for (const s of air) if (s.z < 0.95) drawSeed(ctx, d, s, F);

    // the dandelions: each stalk bends from its foot, the head nodding along
    for (const p of d.plants) {
      const g = gust(T, p.x), sway = Math.sin(T * p.om + p.ph) * (0.35 + 0.6 * g) + 0.4 * Math.sin(T * p.om * 2.3 + p.ph * 1.7) * g;
      const bend = p.L * clamp(p.lean + 0.04 + 0.12 * g + 0.035 * sway, -0.3, 0.45);
      const tx = p.x + bend, ty = p.yb - Math.sqrt(Math.max(0, p.L * p.L - bend * bend)) * 0.99;
      const cx = p.x + bend * 0.15 + p.cv * p.L, cy = p.yb - p.L * 0.58;
      ctx.globalAlpha = F; ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(40,70,28,0.45)'; ctx.lineWidth = p.sw * 1.7;
      ctx.beginPath(); ctx.moveTo(p.x, p.yb); ctx.quadraticCurveTo(cx, cy, tx, ty); ctx.stroke();
      ctx.strokeStyle = p.col; ctx.lineWidth = p.sw; ctx.stroke();
      ctx.strokeStyle = 'rgba(214,234,176,0.6)'; ctx.lineWidth = Math.max(0.35, p.sw * 0.35); // its sunlit side
      ctx.beginPath(); ctx.moveTo(p.x - p.sw * 0.28, p.yb); ctx.quadraticCurveTo(cx - p.sw * 0.28, cy, tx - p.sw * 0.22, ty); ctx.stroke();
      const ang = Math.atan2(tx - cx, cy - ty);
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
      const S = p.S;
      ctx.save(); ctx.translate(tx, ty); ctx.rotate(ang);
      ctx.globalAlpha = F * (p.kind === 'clock' ? p.fade : 1);
      ctx.drawImage(p.lay.c, -S / 2, -S / 2, S, S);
      ctx.restore();
    }
    ctx.globalAlpha = F;
    drawFront(ctx, d, T);
    ctx.globalAlpha = 1;
    for (const s of air) if (s.z >= 0.95) drawSeed(ctx, d, s, F);
    ctx.globalAlpha = 1;
  }

  // the last finished scene of each background: while a new size is being built (a window being dragged larger) that
  // one is drawn stretched instead
  const PREV = new WeakMap();

  window.BG_DAY.fireflies = (bg, ctx, w, h) => {
    const d = DAY.state(bg, make);
    if (d.job) { // the land is drawn a little at a time
      const t0 = performance.now();
      while (d.job && performance.now() - t0 < 4) if (d.job.next().done) d.job = null;
    }
    if (!d.ready) {
      const p = PREV.get(bg);
      if (p && p !== d && p.ready) { ctx.save(); ctx.scale(w / p.w, h / p.h); frame(p, ctx); ctx.restore(); return; }
    } else if (PREV.get(bg) !== d) PREV.set(bg, d);
    frame(d, ctx);
  };
})();
