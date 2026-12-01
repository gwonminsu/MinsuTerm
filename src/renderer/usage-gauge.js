'use strict';
/*
 * 사용량 게이지: the floating button at the bottom right of an agent tab that opens upward into context, 5-hour
 * limit, weekly limit (small rings, only the ones known) and model and effort (꾸미기 → 에이전트 화면).
 * The app gives the numbers (app.js); this file only draws them, in the style picked (settings.usageStyle).
 * The owner approved the look in a mockup of these styles (2026-11-25); each has a dark and a light version
 * (usage-gauge.css, by the app theme).
 *
 * Moods by percentage: calm < 50 <= mid < 80 <= warn < 95 <= hot. Each ring wrapper and the button carry
 * data-lv; the root carries the highest one. CSS does the rest.
 */
const USAGE_STYLES = [
  ['glass', '글래스', '반투명 유리판, 얇고 매끈한 링'],
  ['neon', '네온 튜브', '빛나는 분홍·하늘색 관'],
  ['gauge', '계기판', '눈금 40칸이 차오르는 금속 계기'],
  ['lcd', '레트로 LCD', '액정 화면에 12칸 마디'],
  ['paper', '종이 카드', '종이에 잉크로 그린 링, 명조 글씨'],
  ['pixel', '8비트', '네모 픽셀이 한 칸씩, 계단식으로 열림'],
  ['aurora', '오로라', '청록에서 보라로 흐르는 그라데이션 링'],
  ['chrono', '크로노그래프', '시계 보조 다이얼과 바늘'],
  ['blue', '블루프린트', '모눈 도면에 가는 선과 치수'],
  ['candy', '파스텔 캔디', '말랑한 파스텔 판, 굵고 둥근 링'],
  ['holo', '홀로그램', '무지갯빛 테두리가 천천히 돌아감'],
  ['brutal', '브루탈', '굵은 테두리와 노란 박스'],
  ['mono', '터미널', '초록 터미널 글씨, 점 12개 링'],
  ['orbit', '행성 궤도', '궤도를 도는 작은 행성이 진행 위치'],
  ['ink', '수묵', '먹과 붓으로 그은 링과 낙관'],
  ['hourglass', '모래시계', '쓴 만큼 모래가 아래로 쌓임'],
  ['hoop', '자수틀', '나무 자수틀에 십자수가 한 땀씩'],
  ['rose', '장미창', '스테인드글라스 조각에 차례로 빛이 듦'],
  ['candle', '촛불', '쓴 만큼 초가 타 들어감'],
  ['stamp', '도장 카드', '적립 카드 10칸에 도장이 찍힘'],
  ['gumball', '껌볼 머신', '유리구에 껌볼이 차오름'],
  ['toast', '토스터', '빵이 점점 짙게 구워지고 가끔 톡 튀어 오름'],
];
const USAGE_RINGS = [
  ['ctx', '컨텍스트', '컨텍스트가 찬 정도'],
  ['h5', '5시간 한도', '5시간 사용 한도'],
  ['wk', '주간 한도', '주간 사용 한도'],
  ['max', '가장 높은 것', '셋 중 가장 많이 찬 것'],
  ['none', '링 없음', '아이콘만, 80%를 넘으면 알립니다'],
];

/* the ring each style draws: kind and its options */
const UG_KIND = {
  glass: ['arc', { w: 3 }],
  neon: ['arc', { w: 2.5, grad: true }],
  gauge: ['seg', { n: 40, w: 4, ptr: true }],
  lcd: ['seg', { n: 12, w: 4.5, tip: true, glo: true }],
  paper: ['arc', { w: 3 }],
  pixel: ['pixel', {}],
  aurora: ['conic', {}],
  chrono: ['dial', {}],
  blue: ['arc', { w: 1.5 }],
  candy: ['arc', { w: 5, grad: true }],
  holo: ['conic', {}],
  brutal: ['arc', { w: 5, square: true }],
  mono: ['dots', { n: 12 }],
  orbit: ['orbit', {}],
  ink: ['arc', { w: 3.2, brush: true }],
  hourglass: ['pic', {}],
  hoop: ['pic', {}],
  rose: ['pic', {}],
  candle: ['pic', {}],
  stamp: ['pic', {}],
  gumball: ['pic', {}],
  toast: ['pic', {}],
};
const UG_KEYS = ['ctx', 'h5', 'wk'];
const UG_NAME = { ctx: '컨텍스트', h5: '5시간 한도', wk: '주간 한도' };
const UG_TITLE = '사용량'; // the button tooltip, kept as its own literal so the phrase extractor sees it
const UG_ICON = '<svg class="ug-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M2.5 11a5.5 5.5 0 0 1 11 0"/><path d="M8 11l2.6-3.2"/></svg>';
let ugSeq = 0; // svg ids (gradients, brush filters) are unique per drawing

const ugEsc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c] || '&quot;');
const ugMood = (p) => (p == null ? 'calm' : p >= 95 ? 'hot' : p >= 80 ? 'warn' : p >= 50 ? 'mid' : 'calm');
const ugF = (n) => Math.round(n * 100) / 100;

/**
 * A ring of the style's kind, s px square, filled p (0-100; null = no numbers yet: a dim empty ring).
 * uid names its svg ids (stable per gauge and item, so an unchanged gauge draws the same markup); none = a fresh one.
 * Lit parts sit in one <g class="ug-on"> and the track in <g class="ug-off"> so a mood animates one element.
 */
function ugRing(style, p, s, uid) {
  const id0 = uid || `n${++ugSeq}`;
  const [kind, o] = UG_KIND[style] || UG_KIND.glass;
  const has = p != null;
  const q = has ? Math.max(0, Math.min(100, p)) / 100 : 0;
  const cls = `ug-ring k-${kind}${has ? '' : ' ug-empty'}`;
  const c = s / 2;
  const k = s >= 38 ? 1.05 : s >= 30 ? 0.9 : s / 38; // stroke scale by size
  if (kind === 'pic') return ugPic(style, p, id0);
  if (kind === 'conic') return `<span class="${cls} ug-cring" style="--p:${ugF(q * 100)};--w:${ugF(s >= 38 ? 3.2 : s >= 30 ? 3 : Math.max(2, s / 11))}px"></span>`;
  const r = c - (s >= 30 ? 3 : (3 * s) / 34);
  const pt = (a, rr) => `${ugF(c + rr * Math.cos(a))} ${ugF(c + rr * Math.sin(a))}`;
  let off = '';
  let on = '';
  let defs = '';
  let onAttr = '';
  let after = '';
  let fill = false;
  if (kind === 'arc') {
    const w = ugF(o.w * k);
    const C = 2 * Math.PI * r;
    off = `<circle cx="${c}" cy="${c}" r="${ugF(r)}" stroke-width="${w}"/>`;
    if (q > 0.004) on = `<circle cx="${c}" cy="${c}" r="${ugF(r)}" stroke-width="${w}" stroke-linecap="${o.square ? 'butt' : 'round'}" stroke-dasharray="${ugF(C * q)} ${ugF(C)}" transform="rotate(-90 ${c} ${c})"/>`;
    if (o.grad) {
      const id = `ugg${id0}`;
      defs = `<defs><linearGradient id="${id}" x1="0" x2="1" y1="0" y2="1"><stop offset="0" class="ug-s1"/><stop offset="1" class="ug-s2"/></linearGradient></defs>`;
      onAttr = ` style="stroke:url(#${id})"`;
    }
    if (o.brush) {
      const id = `ugb${id0}`;
      defs = `<defs><filter id="${id}" x="-20%" y="-20%" width="140%" height="140%"><feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="2" seed="${([...id0].reduce((a, ch) => a + ch.charCodeAt(0), 0) % 7) + 1}"/><feDisplacementMap in="SourceGraphic" scale="${ugF(2.6 * Math.min(1, s / 34))}"/></filter></defs>`;
      onAttr = ` filter="url(#${id})"`;
    }
  } else if (kind === 'seg') {
    const n = o.n;
    const lit = Math.round(n * q);
    const w = ugF(o.w * (s >= 38 ? 1 : 0.85) * Math.min(1, s / 34));
    const gap = (360 / n) * 0.18;
    let glo = '';
    for (let i = 0; i < n; i++) {
      const a0 = (((i / n) * 360 - 90 + gap) * Math.PI) / 180;
      const a1 = ((((i + 1) / n) * 360 - 90 - gap) * Math.PI) / 180;
      const tip = o.tip && i === lit - 1 ? ' class="ug-tip"' : '';
      const d = `<path${tip} d="M${pt(a0, r)}A${ugF(r)} ${ugF(r)} 0 0 1 ${pt(a1, r)}" stroke-width="${w}"/>`;
      if (i < lit) { on += d; if (o.glo) glo += d.replace(`stroke-width="${w}"`, `stroke-width="${ugF(w + 3)}"`); } else off += d;
    }
    if (glo) defs = `<g class="ug-glo">${glo}</g>`; // a soft halo under the lit segments (backlit LCD)
    if (o.ptr && has) { // a small pointer just inside the ticks, at the fill end (trembles when it runs high)
      const a = ((q * 360 - 90) * Math.PI) / 180;
      const r0 = r - w / 2 - 0.7;
      const r1 = r0 - 2.8 * Math.min(1, s / 34);
      const sp = 0.16;
      after = `<g class="ug-nd" style="transform-origin:${c}px ${c}px"><path d="M${pt(a, r0)}L${pt(a - sp, r1)}L${pt(a + sp, r1)}Z"/></g>`;
    }
  } else if (kind === 'dots') {
    fill = true;
    const n = o.n;
    const lit = Math.round(n * q);
    const dr = ugF(s >= 38 ? 2 : s >= 30 ? 1.8 : Math.max(1, s / 19));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 2 * Math.PI - Math.PI / 2;
      const [x, y] = pt(a, r).split(' ');
      const d = `<circle${i === lit - 1 ? ' class="ug-tip"' : ''} cx="${x}" cy="${y}" r="${dr}"/>`;
      if (i < lit) on += d; else off += d;
    }
  } else if (kind === 'pixel') {
    fill = true;
    const g = 7;
    const cell = s / g;
    const cells = [];
    for (let x = 3; x < g; x++) cells.push([x, 0]);
    for (let y = 1; y < g; y++) cells.push([g - 1, y]);
    for (let x = g - 2; x >= 0; x--) cells.push([x, g - 1]);
    for (let y = g - 2; y >= 0; y--) cells.push([0, y]);
    for (let x = 1; x < 3; x++) cells.push([x, 0]);
    const lit = Math.round(cells.length * q);
    const pad = Math.max(0.6, cell * 0.12);
    cells.forEach(([x, y], i) => {
      const d = `<rect${i === lit - 1 ? ' class="ug-tip"' : ''} x="${ugF(x * cell + pad)}" y="${ugF(y * cell + pad)}" width="${ugF(cell - pad * 2)}" height="${ugF(cell - pad * 2)}"/>`;
      if (i < lit) on += d; else off += d;
    });
    return `<svg class="${cls} k-fill" viewBox="0 0 ${s} ${s}" shape-rendering="crispEdges" aria-hidden="true"><g class="ug-off">${off}</g>${has ? `<g class="ug-on">${on}</g>` : ''}</svg>`;
  } else if (kind === 'dial') {
    const rr = r + 1.5;
    const C = 2 * Math.PI * rr;
    const arc = C * 0.75;
    const sw = ugF(Math.max(1, 1.6 * k));
    off = `<circle cx="${c}" cy="${c}" r="${ugF(rr)}" stroke-width="1" stroke-dasharray="${ugF(arc)} ${ugF(C)}" transform="rotate(135 ${c} ${c})"/>`;
    for (let i = 0; i <= 10; i++) {
      const a = ((-225 + i * 27) * Math.PI) / 180;
      off += `<line x1="${pt(a, r).split(' ')[0]}" y1="${pt(a, r).split(' ')[1]}" x2="${pt(a, r - (i % 5 ? 1.8 : 3) * Math.min(1, s / 34)).split(' ')[0]}" y2="${pt(a, r - (i % 5 ? 1.8 : 3) * Math.min(1, s / 34)).split(' ')[1]}" stroke-width="1"/>`;
    }
    if (q > 0.004) on = `<circle cx="${c}" cy="${c}" r="${ugF(rr)}" stroke-width="${sw}" stroke-dasharray="${ugF(arc * q)} ${ugF(C)}" transform="rotate(135 ${c} ${c})"/>`;
    if (has) {
      const a = ((-225 + 270 * q) * Math.PI) / 180;
      const [x2, y2] = pt(a, r - 4 * Math.min(1, s / 34)).split(' ');
      after = `<g class="ug-nd" style="transform-origin:${c}px ${c}px"><line x1="${c}" y1="${c}" x2="${x2}" y2="${y2}" stroke-width="${ugF(Math.max(1, 1.4 * k))}" stroke-linecap="round"/></g><circle class="ug-hub" cx="${c}" cy="${c}" r="${ugF(Math.max(1, 1.6 * k))}"/>`;
    }
  } else if (kind === 'orbit') {
    const C = 2 * Math.PI * r;
    const a = ((-90 + 360 * q) * Math.PI) / 180;
    const [x, y] = pt(a, r).split(' ');
    const pr = ugF(s >= 38 ? 3.2 : s >= 30 ? 2.8 : Math.max(1.6, s / 12));
    off = `<circle cx="${c}" cy="${c}" r="${ugF(r)}" stroke-width="1"/>`;
    if (q > 0.004) on = `<circle class="ug-trail" cx="${c}" cy="${c}" r="${ugF(r)}" stroke-width="${ugF(Math.max(1, 1.4 * k))}" stroke-dasharray="${ugF(C * q)} ${ugF(C)}" transform="rotate(-90 ${c} ${c})"/>`;
    if (has) after = `<circle class="ug-halo" cx="${x}" cy="${y}" r="${pr}"/><circle class="ug-pl" cx="${x}" cy="${y}" r="${pr}"/>`;
  }
  return `<svg class="${cls}${fill ? ' k-fill' : ''}" viewBox="0 0 ${s} ${s}" aria-hidden="true">${defs}<g class="ug-off">${off}</g>${has ? `<g class="ug-on"${onAttr}>${on}</g>` : ''}${after}</svg>`;
}

/* ---------- picture styles: a small drawing in place of the ring (viewBox 100), the number as a badge or inside ---------- */
// (picked from the concept round of 2026-12-01: 모래시계, 자수틀, 장미창, 촛불, 도장 카드, 껌볼 머신, 토스터)
const UG_TAU = Math.PI * 2;
const ugHex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const ugMixHex = (a, b, t) => `#${ugHex(a).map((v, i) => Math.round(v + (ugHex(b)[i] - v) * t).toString(16).padStart(2, '0')).join('')}`;
/** A colour along stops [[at 0-1, '#hex'], …] (continuous, not in steps). */
const ugRamp = (stops, t) => {
  if (t <= stops[0][0]) return stops[0][1];
  for (let i = 1; i < stops.length; i++) if (t <= stops[i][0]) return ugMixHex(stops[i - 1][1], stops[i][1], (t - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0]));
  return stops[stops.length - 1][1];
};
const ugAt = (r, a) => [ugF(50 + r * Math.sin(a)), ugF(50 - r * Math.cos(a))]; // a: from the top, clockwise
// the gumballs' places in the globe, bottom row first (filled from the bottom up)
const UG_BALLS = (() => {
  const out = [];
  for (let row = 0; row < 7; row++) {
    const y = 66 - 5.4 - row * 9.2;
    for (let k = -4; k <= 4; k++) { const x = 50 + k * 10.6 + (row % 2) * 5.3; if (Math.hypot(x - 50, y - 40) < 31 - 5) out.push([x, y]); }
  }
  return out;
})();

/** The stamp card's strip of ten under each panel row: one stamp per 10 %, FULL at 100. */
function ugStamps(p) {
  const n = Math.floor(p / 10);
  let h = '';
  for (let i = 0; i < 10; i++) {
    const x = 7.5 + i * 15;
    h += `<circle class="ug-slot" cx="${x}" cy="8" r="6.2"/>`;
    if (i < n) h += `<g class="ug-ink" transform="rotate(${((i * 47) % 40) - 20} ${x} 8)"><circle cx="${x}" cy="8" r="5.1"/><path d="M${x} 4.4l1.05 2.2 2.4.25-1.8 1.65.5 2.4-2.15-1.25-2.15 1.25.5-2.4-1.8-1.65 2.4-.25z"/></g>`;
  }
  if (n >= 10) h += '<g class="ug-full" transform="rotate(-10 75 8)"><rect x="52" y="0.5" width="46" height="15" rx="2"/><text x="75" y="12">FULL</text></g>';
  return `<svg class="ug-stamps" data-lv="${ugMood(p)}" viewBox="0 0 150 16" aria-hidden="true">${h}</svg>`;
}

/** The drawing of a picture style, filled p (0-100, null: the empty picture). */
function ugPic(style, p, uid) {
  const has = p != null;
  const q = has ? Math.max(0, Math.min(100, p)) / 100 : 0;
  const id = `p${uid}`;
  let g = '';
  if (style === 'hourglass') { // sand runs from the top bulb into a heap in the bottom one
    const top = 'M24 13L76 13Q74 36 53 48L47 48Q26 36 24 13Z';
    const bot = 'M47 52L53 52Q74 64 76 87L24 87Q26 64 47 52Z';
    const yt = 48 - 31 * (1 - q) ** 0.8;
    const yb = 87 - 30 * q ** 0.85;
    g = `<defs><clipPath id="ht${id}"><path d="${top}"/></clipPath><clipPath id="hb${id}"><path d="${bot}"/></clipPath></defs>`
      + `<path class="ug-bulb" d="${top}"/><path class="ug-bulb" d="${bot}"/>`
      + `<g class="ug-sand"><g clip-path="url(#ht${id})"><rect x="0" y="${ugF(yt)}" width="100" height="60"/></g>`
      + (q > 0.01 ? `<g clip-path="url(#hb${id})"><path d="M18 92L18 87Q50 ${ugF(yb - 7)} 82 87L82 92Z"/></g>` : '') + '</g>'
      + (q > 0.005 && q < 0.995 ? `<line class="ug-stream" x1="50" y1="47" x2="50" y2="${ugF(yb - 4)}"/>` : '')
      + `<path class="ug-glass" d="${top}"/><path class="ug-glass" d="${bot}"/>`
      + '<rect class="ug-wood" x="17" y="12" width="4" height="76" rx="1.6"/><rect class="ug-wood" x="79" y="12" width="4" height="76" rx="1.6"/>'
      + '<rect class="ug-wood" x="13" y="5" width="74" height="8.5" rx="3"/><rect class="ug-wood" x="13" y="86.5" width="74" height="8.5" rx="3"/>';
  } else if (style === 'hoop') { // a wooden embroidery hoop on aida cloth: cross stitches round it, one by one
    const N = 20;
    const n = Math.round(q * N);
    let st = '';
    for (let i = 0; i < N; i++) {
      const [x, y] = ugAt(27, (i / N) * UG_TAU);
      const k = 4.1;
      st += i < n
        ? `<path class="ug-st1" d="M${ugF(x - k)} ${ugF(y + k)}L${ugF(x + k)} ${ugF(y - k)}"/><path class="ug-st2" d="M${ugF(x - k)} ${ugF(y - k)}L${ugF(x + k)} ${ugF(y + k)}"/><path class="ug-sheen" d="M${ugF(x - k * 0.55)} ${ugF(y - k * 0.85)}L${ugF(x + k * 0.35)} ${ugF(y + k * 0.05)}"/>`
        : `<path class="ug-mark" d="M${ugF(x - k * 0.6)} ${ugF(y - k * 0.6)}L${ugF(x + k * 0.6)} ${ugF(y + k * 0.6)}M${ugF(x + k * 0.6)} ${ugF(y - k * 0.6)}L${ugF(x - k * 0.6)} ${ugF(y + k * 0.6)}"/>`;
    }
    let needle = '';
    if (n > 0 && n < N) { // the needle where the next stitch goes, its thread back to the last one
      const a = (n / N) * UG_TAU;
      const [x, y] = ugAt(27, a);
      const [lx, ly] = ugAt(27, ((n - 1) / N) * UG_TAU);
      const dx = Math.sin(a + 0.9) * 20, dy = -Math.cos(a + 0.9) * 20;
      needle = `<path class="ug-thread" d="M${lx} ${ly}Q${ugF((x + lx) / 2 + dx * 0.5)} ${ugF((y + ly) / 2 + dy * 0.5)} ${ugF(x + dx)} ${ugF(y + dy)}"/>`
        + `<line class="ug-needle" x1="${x}" y1="${y}" x2="${ugF(x + dx * 1.05)}" y2="${ugF(y + dy * 1.05)}"/><circle class="ug-eye" cx="${ugF(x + dx * 0.92)}" cy="${ugF(y + dy * 0.92)}" r="1"/>`;
    }
    g = `<defs><linearGradient id="hw${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" class="ug-w1"/><stop offset="1" class="ug-w2"/></linearGradient>`
      + `<pattern id="ha${id}" width="5" height="5" patternUnits="userSpaceOnUse"><circle class="ug-hole" cx="2.5" cy="2.5" r=".75"/></pattern></defs>`
      + `<circle class="ug-cloth" cx="50" cy="50" r="41"/><circle cx="50" cy="50" r="41" fill="url(#ha${id})"/>${st}${needle}`
      + `<circle cx="50" cy="50" r="44.5" fill="none" stroke="url(#hw${id})" stroke-width="8"/><circle class="ug-seam" cx="50" cy="50" r="44.5"/><circle class="ug-rim" cx="50" cy="50" r="40.4"/>`
      + '<rect class="ug-brass" x="41" y="-1.5" width="18" height="10" rx="2.5"/><circle class="ug-screw" cx="50" cy="3.5" r="2.6"/>';
  } else if (style === 'rose') { // a rose window: its panes light one by one round the boss
    const N = 12;
    const n = Math.round(q * N);
    let w = '';
    for (let i = 0; i < N; i++) {
      const a0 = (i / N) * UG_TAU + 0.035, a1 = ((i + 1) / N) * UG_TAU - 0.035, am = (a0 + a1) / 2;
      const pts = [ugAt(15, a0), ugAt(37, a0), ugAt(43.5, am), ugAt(37, a1), ugAt(15, a1)];
      w += `<path class="ug-pane${i < n ? ` on g${i % 3}` : ''}" d="M${pts.map((x) => x.join(' ')).join('L')}Z"/>`;
    }
    g = `<circle class="ug-stone" cx="50" cy="50" r="47"/>${w}<circle class="ug-boss${n ? ' on' : ''}" cx="50" cy="50" r="12.5"/><circle class="ug-flare" cx="50" cy="50" r="46"/>`;
  } else if (style === 'candle') { // a candle burning down; drips once it runs high
    const h = 6 + 58 * (1 - q), top = 87 - h;
    g = `<ellipse class="ug-fglow" cx="50" cy="${ugF(top - 15)}" rx="20" ry="24"/>`
      + '<ellipse class="ug-dish" cx="50" cy="89" rx="35" ry="7"/><ellipse class="ug-dish2" cx="50" cy="87.5" rx="24" ry="4.2"/>'
      + `<rect class="ug-wax" x="37" y="${ugF(top)}" width="26" height="${ugF(h + 1)}" rx="3"/><rect class="ug-waxlit" x="40" y="${ugF(top + 2)}" width="5" height="${ugF(Math.max(0, h - 4))}" rx="2"/>`
      + (p >= 80 ? `<path class="ug-drip" d="M39 ${ugF(top + 1)}q-1 7 1 ${ugF(Math.min(14, h - 2))}"/><path class="ug-drip d2" d="M60 ${ugF(top + 1)}q1 4 0 ${ugF(Math.min(8, h - 2))}"/>` : '')
      + `<line class="ug-wick" x1="50" y1="${ugF(top)}" x2="50" y2="${ugF(top - 6)}"/>`
      + `<g class="ug-flame" style="transform-origin:50px ${ugF(top - 3)}px"><path class="ug-fl" d="M50 ${ugF(top - 31)}Q60 ${ugF(top - 14)} 50 ${ugF(top - 3)}Q40 ${ugF(top - 14)} 50 ${ugF(top - 31)}Z"/>`
      + `<path class="ug-core" d="M50 ${ugF(top - 18)}Q54 ${ugF(top - 9)} 50 ${ugF(top - 4)}Q46 ${ugF(top - 9)} 50 ${ugF(top - 18)}Z"/></g>`;
  } else if (style === 'stamp') { // one slot of the card, stamped once it has started
    g = '<circle class="ug-slot" cx="50" cy="50" r="44"/>' + (q > 0 ? '<g class="ug-ink" transform="rotate(-14 50 50)"><circle cx="50" cy="50" r="35"/><circle class="thin" cx="50" cy="50" r="29"/></g>' : '');
  } else if (style === 'gumball') { // a globe filling with gumballs from the bottom
    const n = Math.round(UG_BALLS.length * q);
    const balls = UG_BALLS.slice(0, n).map(([x, y], i) => `<circle class="ug-gb c${(i * 5) % 6}" cx="${ugF(x)}" cy="${ugF(y)}" r="5"/>`).join('');
    g = `<circle class="ug-globe" cx="50" cy="40" r="31"/>${balls}<circle class="ug-globe-rim" cx="50" cy="40" r="31"/>`
      + '<ellipse class="ug-shine" cx="37" cy="26" rx="7" ry="3.6" transform="rotate(-35 37 26)"/>'
      + '<rect class="ug-cap" x="42" y="5" width="16" height="6" rx="2"/>'
      + '<path class="ug-base" d="M28 70L72 70L80 96L20 96Z"/><rect class="ug-slotm" x="43" y="76" width="14" height="9" rx="2"/><circle class="ug-knob" cx="50" cy="80.5" r="2.4"/>';
  } else if (style === 'toast') { // a slice toasting darker and darker; it pops up now and then; smoke from 85, alarm from 95
    const bread = p >= 100 ? '#120f0e' : ugRamp([[0, '#f6ead0'], [0.3, '#efce8c'], [0.55, '#d9994a'], [0.75, '#a8662c'], [0.88, '#5e3a1f'], [0.97, '#2a1c14'], [1, '#120f0e']], q);
    const crust = ugMixHex(bread, '#1a0f08', 0.45);
    let smoke = '';
    if (has && p >= 85) {
      const k = Math.min(1, (p - 85) / 15), puffs = 1 + Math.round(k * 4);
      for (let i = 0; i < puffs; i++) smoke += `<circle class="ug-smoke s${i}" cx="${ugF(40 + (i % 3) * 9 + (i > 2 ? 4 : 0))}" cy="14" r="${ugF(5 + k * 3)}" style="opacity:${ugF(0.35 + 0.5 * k)}"/>`;
    }
    g = `<g class="ug-bread"><path d="M28 56L28 22Q28 11 40 12Q50 6 60 12Q72 11 72 22L72 56Z" fill="${bread}" stroke="${crust}" stroke-width="2.2"/></g>`
      + '<g class="ug-tbody"><rect class="ug-chrome" x="9" y="44" width="82" height="45" rx="13"/><rect class="ug-chrome-top" x="9" y="44" width="82" height="12" rx="6"/>'
      + '<rect class="ug-slotb" x="25" y="45" width="50" height="5" rx="2"/><circle class="ug-dial" cx="28" cy="72" r="5.5"/>'
      + `<rect class="ug-lever" x="86" y="${ugF(58 + 14 * q)}" width="9" height="6" rx="2"/><rect class="ug-alarm" x="9" y="44" width="82" height="45" rx="13"/>`
      + '<rect class="ug-foot2" x="16" y="88" width="10" height="5" rx="1.5"/><rect class="ug-foot2" x="74" y="88" width="10" height="5" rx="1.5"/></g>' + smoke;
  }
  return `<svg class="ug-ring k-pic k-${style}${has ? '' : ' ug-empty'}${has && p >= 95 ? ' ug-hi' : ''}" viewBox="0 0 100 100" aria-hidden="true">${g}</svg>`;
}

/** Percentages of the three items, rounded (null = not known). */
function ugPcts(d) {
  const pc = {};
  for (const k of UG_KEYS) {
    const v = d && d[k];
    const n = v && v.pct != null ? Number(v.pct) : NaN;
    pc[k] = Number.isFinite(n) ? Math.max(0, Math.min(100, Math.round(n))) : null;
  }
  return pc;
}
/** Which item the collapsed button shows: ring choice, max picks the fullest, an unknown item falls back to ctx. */
function ugPick(pc, ring) {
  const known = UG_KEYS.filter((k) => pc[k] != null);
  let rk = ring || 'ctx';
  if (rk === 'max') rk = known.length ? known.reduce((m, k) => (pc[k] > pc[m] ? k : m)) : 'ctx';
  if (rk !== 'none' && (!UG_KEYS.includes(rk) || pc[rk] == null)) rk = 'ctx';
  return rk;
}
/** The collapsed button: inner html, its mood and the label under it. */
function ugButton(style, pc, rk, s, uid) {
  const known = UG_KEYS.filter((k) => pc[k] != null);
  const top = known.length ? Math.max(...known.map((k) => pc[k])) : null;
  if (rk === 'none') {
    const m = ugMood(top);
    const hi = m === 'warn' || m === 'hot';
    return { html: UG_ICON + (hi ? '<i class="ug-dot"></i>' : ''), lv: hi ? m : 'calm', label: '' }; // a dot once anything runs high
  }
  const p = pc[rk];
  const html = ugRing(style, p, s, uid) + (p == null ? UG_ICON : `<span class="ug-val">${p}</span>`);
  return { html, lv: p == null ? 'calm' : ugMood(p), label: UG_NAME[rk] };
}

/**
 * Draws the gauge into root (a <div class="ug"> in the tab's terminal box). The app toggles .open on root; this keeps
 * it and the button element as they are, and only rewrites what changed, so opening never re-renders.
 */
function usageGaugeRender(root, d, opts = {}) {
  d = d || {};
  const style = UG_KIND[opts.style] ? opts.style : 'glass';
  const pc = ugPcts(d);
  const known = UG_KEYS.filter((k) => pc[k] != null);
  const top = known.length ? Math.max(...known.map((k) => pc[k])) : null;
  const rk = ugPick(pc, opts.ring);
  const uid = root._ugId || (root._ugId = String(++ugSeq));
  const btn = ugButton(style, pc, rk, 40, `${uid}b`);

  const rows = UG_KEYS.filter((k) => k === 'ctx' || pc[k] != null).map((k, i) => {
    const p = pc[k];
    const sub = p == null ? '기록을 기다리는 중' : ugEsc(d[k].text);
    return `<div class="ug-row" style="--i:${i}"><span class="ug-rw" data-lv="${p == null ? 'empty' : ugMood(p)}">${ugRing(style, p, 34, `${uid}${k}`)}<span class="ug-pc">${p == null ? '–' : p}</span></span>`
      + `<span class="ug-tx"><b>${UG_NAME[k]}</b><span>${sub}</span>${style === 'stamp' && p != null ? ugStamps(p) : ''}</span></div>`;
  });
  let i = rows.length;
  const model = String(d.model || '');
  const effort = String(d.effort || '');
  const modelBox = model || effort
    ? `<div class="ug-model" style="--i:${i++}">${model ? `<b>${ugEsc(model)}</b>` : ''}${effort ? `<span>effort ${ugEsc(effort)}</span>` : ''}</div>`
    : '';
  const extra = d.extra ? `<div class="ug-extra" style="--i:${i++}">${d.extra}</div>` : '';
  const head = `<div class="ug-head"><span>${d.agent === 'codex' ? 'Codex 사용량' : 'Claude 사용량'}</span><i class="ug-orn"></i></div>`;
  const panelHtml = head + rows.join('') + modelBox + extra;

  root.classList.add('ug');
  root.dataset.style = style;
  root.dataset.lv = ugMood(top);
  let st = root._ug;
  if (!st || st.panel.parentNode !== root) {
    root.innerHTML = `<div class="ug-panel"></div><div class="ug-foot"><button class="ug-btn" type="button" title="${UG_TITLE}" aria-label="${UG_TITLE}"></button><span class="ug-lbl"></span></div>`;
    st = root._ug = { panel: root.querySelector('.ug-panel'), foot: root.querySelector('.ug-foot'), btn: root.querySelector('.ug-btn'), lbl: root.querySelector('.ug-lbl'), ph: null, bh: null, lb: null };
  }
  const changed = st.ph !== panelHtml || st.bh !== btn.html;
  // animations keep their phase across redraws: every one is delayed by the same wall clock
  if (changed) root.style.setProperty('--ug-t', `${-((Date.now() % 1e7) / 1000).toFixed(3)}s`);
  if (st.ph !== panelHtml) { st.panel.innerHTML = panelHtml; st.ph = panelHtml; }
  if (st.bh !== btn.html) { st.btn.innerHTML = btn.html; st.bh = btn.html; }
  if (st.btn.dataset.lv !== btn.lv) st.btn.dataset.lv = btn.lv;
  if (st.lb !== btn.label) { st.lbl.textContent = btn.label; st.lb = btn.label; st.foot.classList.toggle('lb', !!btn.label); }
}

/* sample numbers for the 꾸미기 pickers */
const UG_SAMPLE = { ctx: 42, h5: 63, wk: 28 };
const ugSmall = (el) => !!(el && el.classList && el.classList.contains('pk-pv'));

/** 꾸미기 picker: a style, still (button box 64x28: two rings on its panel; list item 120x36: panel and button). */
function previewUsageStyle(kind, el) {
  const style = UG_KIND[kind] ? kind : 'glass';
  const ring = (p, s) => `<span class="ug-rw" data-lv="${ugMood(p)}">${ugRing(style, p, s)}${s >= 22 ? `<span class="ug-pc">${p}</span>` : ''}</span>`;
  const small = ugSmall(el);
  const inner = small
    ? `<div class="ug-panel">${ring(42, 20)}${ring(86, 20)}</div>`
    : `<div class="ug-panel">${ring(42, 24)}${ring(86, 24)}</div><div class="ug-foot"><span class="ug-btn">${ugRing(style, 63, 28)}<span class="ug-val">63</span></span></div>`;
  el.innerHTML = `<div class="ug ug-pv still${small ? ' sm' : ''}" data-style="${style}" data-lv="calm">${inner}</div>`;
  return () => {};
}

/** 꾸미기 picker: a ring choice, as the collapsed button in the current style (and its label, in the list). */
function previewUsageRing(kind, el) {
  // eslint-disable-next-line no-undef
  const cur = (typeof S !== 'undefined' && S && S.settings && S.settings.usageStyle) || (window.S && window.S.settings && window.S.settings.usageStyle) || 'glass';
  const style = UG_KIND[cur] ? cur : 'glass';
  const small = ugSmall(el);
  const pc = { ...UG_SAMPLE };
  const rk = ugPick(pc, kind);
  const btn = ugButton(style, pc, rk, small ? 24 : 30);
  const lbl = !small && btn.label ? `<span class="ug-lbl">${btn.label}</span>` : '';
  el.innerHTML = `<div class="ug ug-pv ug-pvr still${small ? ' sm' : ''}" data-style="${style}" data-lv="calm">${lbl}<div class="ug-foot"><span class="ug-btn" data-lv="${btn.lv}">${btn.html}</span></div></div>`;
  return () => {};
}
