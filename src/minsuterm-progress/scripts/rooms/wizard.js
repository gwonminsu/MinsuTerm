'use strict';
// 방 스타일: 마법사의 탑 — 둥근 돌벽의 높은 탑 꼭대기 방 (MinsuTerm 진행도, 꾸미기 → 진행도 → 방 스타일)
// 낮엔 아치창으로 맑은 하늘과 눈 덮인 산이 보이고 빛이 바닥에 창 모양으로 떨어진다. 떠 있는 초는 꺼져 있고 부엉이와
// 맨드레이크는 잔다. 해질녘엔 노을 속에 초가 저절로 켜지고 부엉이가 한쪽 눈을 뜬다. 밤엔 두 개의 달과 별이 뜨고
// 수정구가 보랏빛으로, 러그의 마법진과 별자리 지도가 푸르게 빛나며 부엉이 눈이 반짝인다. 잘 때는 초가 모두 꺼지고
// 수정구만 밤등처럼 느리게 숨쉬며 캐노피의 별이 은은히 빛난다.
(() => {
  const R = '#room[data-room="wizard"]';
  const f = (n) => +n.toFixed(1);
  // 짧은 SVG 도우미 (m은 덧붙일 속성)
  const A = (k, v) => (v == null || v === '' || v === 0 ? '' : ` ${k}="${v}"`);
  const Rc = (x, y, w, h, fl, rx, m = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}"${A('rx', rx)}${A('fill', fl)}${m}/>`;
  const Ci = (cx, cy, r, fl, m = '') => `<circle cx="${cx}" cy="${cy}" r="${r}"${A('fill', fl)}${m}/>`;
  const El = (cx, cy, rx, ry, fl, m = '') => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"${A('fill', fl)}${m}/>`;
  const Pa = (d, fl, m = '') => `<path d="${d}"${A('fill', fl)}${m}/>`;
  const Sk = (d, s, w, m = '') => `<path d="${d}" stroke="${s}" stroke-width="${w}"${m}/>`;
  const Ln = (d, s, w, m = '') => Sk(d, s, w, ` fill="none"${m}`);
  let seed = 23;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const stops = (st) => st.map(([o, c, op]) => `<stop offset="${o}" stop-color="${c}"${op == null ? '' : ` stop-opacity="${op}"`}/>`).join('');
  const lg = (id, st, a = 'x2="0" y2="1"') => `<linearGradient id="rs-wizard-${id}" ${a}>${stops(st)}</linearGradient>`;
  const rg = (id, st, a = '') => `<radialGradient id="rs-wizard-${id}" ${a}>${stops(st)}</radialGradient>`;
  const fade = (id, c, o) => rg(id, [[0, c, o], [1, c, 0]]);
  const star4 = (x, y, s) => `M${f(x)} ${f(y - s)}Q${f(x)} ${f(y)} ${f(x + s)} ${f(y)}Q${f(x)} ${f(y)} ${f(x)} ${f(y + s)}Q${f(x)} ${f(y)} ${f(x - s)} ${f(y)}Q${f(x)} ${f(y)} ${f(x)} ${f(y - s)}Z`;
  const G = '#d4af5a'; // 금박

  // 아치창: 안쪽 (178..232, 아치 꼭대기 13, 아치 시작 42, 창턱 64), 바깥 돌테는 6 바깥
  const ARCH = 'M178 64V42A29.07 29.07 0 0 1 205 13A29.07 29.07 0 0 1 232 42V64Z';
  const ARCH_O = 'M172 68V42A35.07 35.07 0 0 1 205 7A35.07 35.07 0 0 1 238 42V68Z';

  // 둥근 벽: 돌 줄이 눈높이(106)보다 위에선 양끝으로 갈수록 살짝 올라간다. 창·휘장·지도에 가려지는 돌은 건너뛴다
  const by = (x, y) => y - (106 - y) * .055 * ((x - 200) / 200) ** 2;
  const hidden = (a, b, y0, y1) => (a > 168 && b < 242 && y1 < 70) || (a > 304 && y0 > 60 && y1 < 118) || (a > 79 && b < 109 && y0 > 22 && y1 < 56);
  const stone = ['', '', ''];
  let stoneHi = '';
  for (let k = 0; k < 10; k++) {
    const y0 = 6.5 + k * 10.95, y1 = y0 + 10.95;
    let x = -rnd() * 24;
    while (x < 400) {
      const a = x, b = x + 20 + rnd() * 16;
      x = b;
      if (hidden(a, b, y0, y1)) continue;
      stone[rnd() < .38 ? 0 : rnd() < .55 ? 1 : 2] += `M${f(a + 1)} ${f(by(a, y0) + 1)}L${f(b - 1)} ${f(by(b, y0) + 1)}L${f(b - 1)} ${f(by(b, y1) - 1)}L${f(a + 1)} ${f(by(a, y1) - 1)}Z`;
      stoneHi += `M${f(a + 2)} ${f(by(a, y0) + 1.7)}L${f(b - 2)} ${f(by(b, y0) + 1.7)}`;
    }
  }
  // 바닥 판석: 앞으로 올수록 넓고, 이음은 소실점(200, 30)으로 모인다
  const FROWS = [120, 125.6, 132.2, 140.2, 149.6, 161, 174.8, 191.6, 211.6, 234];
  const flag = ['', '', ''];
  for (let i = 0; i < FROWS.length - 1; i++) {
    const yt = FROWS[i], yb = FROWS[i + 1], X = (u, y) => 200 + u * (y - 30);
    for (let u = -200 / (yt - 30) - rnd() * .4, v; X(u, yt) < 400; u = v) {
      v = u + .3 + rnd() * .22;
      flag[Math.floor(rnd() * 3)] += `M${f(X(u, yt) + .7)} ${f(yt + .7)}L${f(X(v, yt) - .7)} ${f(yt + .7)}L${f(X(v, yb) - .7)} ${f(yb - .7)}L${f(X(u, yb) + .7)} ${f(yb - .7)}Z`;
    }
  }

  // 별무늬 천 (캐노피, 이불: CSS 변수 --blanket이 이 무늬를 쓴다), 초, 룬 글자
  const defs = `<defs>
  <pattern id="rs-wizard-cloth" width="9" height="7.4" patternUnits="userSpaceOnUse"><rect width="9" height="7.4" fill="#2c2f6e"/>${Pa(`${star4(2.4, 2, 1.1)}${star4(6.9, 5.7, .8)}`, '#e2bd5c')}${Ci(6.6, 1.6, .32, '#cfd3ff')}${Ci(2, 6, .3, '#cfd3ff')}</pattern>
  ${lg('round', [[0, '#120d24', .55], [.2, '#120d24', 0], [.8, '#120d24', 0], [1, '#120d24', .55]], 'x1="0" x2="1"')}${lg('ao', [[0, '#0e0a1c', .45], [1, '#0e0a1c', 0]])}
  ${lg('drape', [[0, '#252860'], [.5, '#2f3372'], [1, '#22255a']], 'x1="0" x2="1"')}${lg('velvet', [[0, '#7a4296'], [1, '#55296a']])}
  ${lg('sd', [[0, '#7aaee6'], [1, '#d2e6f4']])}${lg('sk', [[0, '#3d3570'], [.4, '#b8608a'], [.75, '#f39a5e'], [1, '#fcd28c']])}${lg('sn', [[0, '#0b0d2a'], [1, '#2a2a66']])}
  ${rg('orb', [[0, '#fff'], [.35, '#e3d8ff'], [.75, '#9d82f0'], [1, '#5b3db5']], 'cx=".38" cy=".34" r=".72"')}${rg('orbd', [[0, '#fff'], [.5, '#eceaf4'], [1, '#b4b0cc']], 'cx=".38" cy=".34" r=".72"')}
  ${rg('flask', [[0, '#c8ffd8'], [.5, '#5fdc8c'], [1, '#2a9a5a']], 'cx=".4" cy=".35" r=".7"')}${rg('vio', [[0, '#b99cff', .6], [.4, '#9a7dff', .22], [1, '#9a7dff', 0]])}
  ${fade('halo', '#ffd27a', .55)}${fade('grn', '#9cff8a', .5)}${fade('cyan', '#7ff0ff', .45)}${fade('amber', '#ffc83a', .7)}
  <g id="rs-wizard-candle">${El(2.6, -3.6, 2.6, 5.6, '#120d24', ' opacity=".16"')}
  ${Pa('M-2.1 0V-8.8Q-2.1 -9.7 -1.2 -9.9Q-.4 -9.3 .3 -10Q1.4 -9.8 2.1 -9.2V0Q0 .8 -2.1 0Z', '#f2e9d3')}${Pa('M1.4 -2.4V-9.6Q2.1 -9.4 2.1 -8.6V-.3Z', '#d9ccae')}
  ${Pa('M-1.4 -9.6V-6.4Q-1.4 -5.6 -.9 -5.6Q-.4 -5.6 -.4 -6.6V-9.4', '#fffaf0')}${Sk('M0 -9.8V-11.2', '#2a2220', .55, ' stroke-linecap="round"')}</g>
  ${['M-.6 1.4V-1.4M-.6 -.4L.6 -1.2M-.6 .4L.6 -.4', 'M-.6 1.4V-1.4L.5 -.7L-.6 0L.6 1.4', 'M0 1.4V-1.4M-.8 -1.2L0 -.2L.8 -1.2', 'M-.8 1.4L.6 -.1L0 -1.4L-.6 -.1L.8 1.4', 'M-.8 -1.2V1.2L.8 -1.2V1.2', 'M-.5 1.4V-1.4M-.5 -.8L.6 -1.4M-.5 0L.6 -.6']
    .map((d, i) => `${Pa(d, 0, ` id="rs-wizard-r${i}"`)}`).join('')}
  </defs>`;

  // 떠 있는 초: [x, 아래 y, 크기, 박자]. 불꽃(빛 자리)도 같은 박자로 떠다닌다
  const CANDLES = [[121, 29, 1.15, 0], [258, 32, 1, 1], [331, 25, 1.2, 2], [364, 36, .95, 3]];
  const candles = CANDLES.map(([x, y, s, i]) => `<g class="wz-bob wz-b${i}"><use href="#rs-wizard-candle" transform="translate(${x} ${y}) scale(${s})"/></g>`).join('');
  const flames = CANDLES.map(([x, y, s, i]) => `<g class="wz-bob wz-b${i}">${Ci(x, f(y - 12.6 * s), f(14 * s), 'url(#rs-wizard-halo)')}`
    + `<g transform="translate(${x} ${f(y - 11 * s)}) scale(${s})">${Pa('M0 -4.6Q-1.6 -2 -1.4 -.9Q-1.2 .2 0 .3Q1.2 .2 1.4 -.9Q1.6 -2 0 -4.6Z', '#ffcf6a', ' class="wz-flame"')}${Pa('M0 -2.5Q-.6 -1.2 -.5 -.6Q-.3 0 0 0Q.3 0 .5 -.6Q.6 -1.2 0 -2.5Z', '#fff6d8')}</g></g>`).join('');

  // 선반: 마법서와 물약 병 (초록 플라스크엔 거품이 오른다)
  const shelf = `${Ln('M18 49.4Q18 54 22.6 55.6M62 49.4Q62 54 57.4 55.6', '#2a2230', 1.1, ' stroke-linecap="round"')}
  ${Rc(15, 30.4, 5.4, 15.8, '#6a2f4a', .6)}${Sk('M15 33h5.4M15 43.4h5.4', G, .6)}${Rc(16.2, 36.6, 3, 3.4, '#4e2236', .4)}
  ${Rc(20.8, 32.6, 4.6, 13.6, '#2f5a6a', .6)}${Sk('M20.8 35h4.6M20.8 44h4.6', '#c9a24a', .5)}
  ${Rc(25.8, 29.4, 6.2, 16.8, '#7a5530', .7)}${Sk('M25.8 32.2h6.2M25.8 43.6h6.2', G, .6)}${Ci(28.9, 38, 1.3, 'none', ' stroke="#e2bd5c" stroke-width=".45"')}
  ${Pa('M32.6 46.2L36.4 31.6L40.6 32.6L36.8 47Z', '#43305e')}${Sk('M33.6 42.4l4.2 1.1M35.8 34.2l4.2 1.1', '#c9a24a', .5)}
  ${Rc(35.4, 43.6, 9.2, 2.6, '#5d3a2a', .4)}${Rc(36, 41.2, 8, 2.4, '#3f4f6e', .4)}${Sk('M36 42.3h8M35.4 44.8h9.2', G, .35)}
  ${Rc(38.6, 37.6, 2.6, 3.6, '#ece1c6', .4)}${Sk('M39.9 37.6v-1.1', '#2a2220', .35)}
  ${Ci(49.4, 41.8, 4.2, 'url(#rs-wizard-flask)')}${Rc(48.2, 34.6, 2.4, 4, '#cfe6e0', 0, ' opacity=".7"')}${Rc(48, 33.2, 2.8, 1.8, '#9a6a44', .5)}
  ${Ln('M46.8 40.4Q47.6 38.8 49 38.6', '#fff', .5, ' opacity=".7"')}
  <g class="wz-bub" fill="#e8fff0">${Ci(48.6, 43, .4)}${Ci(50.4, 44, .3)}${Ci(49.6, 44.6, .35)}</g>
  ${Pa('M55.4 46.2L56.8 37.6H59.4L60.8 46.2Z', '#ff7ac8', ' opacity=".9"')}${Pa('M56.3 40.6H59.9L60.8 46.2H55.4Z', '#d94fa6')}${Rc(57, 34.4, 2.2, 3.4, '#e9d6ea', 0, ' opacity=".75"')}${Rc(56.8, 33, 2.6, 1.7, '#8a5a3a', .5)}
  ${Sk('M57.4 38.4L56.6 44', '#fff', .45, ' opacity=".6"')}
  ${Rc(62.4, 40.2, 3.4, 6, '#7fa8ff', 1.3, ' opacity=".9"')}${Rc(62.4, 42.4, 3.4, 3.8, '#4f74e0', 1.2)}${Rc(62.7, 38.6, 2.8, 1.8, '#9a6a44', .5)}
  ${Rc(12.6, 46.2, 55, 3.2, '#5b3d2e', .8)}${Rc(12.6, 46.2, 55, .7, '#fff', 0, ' opacity=".12"')}${Rc(12.6, 49.4, 55, 2.4, 'url(#rs-wizard-ao)')}`;

  // 별자리 지도 (액자 자리): 두루마리 양피지에 별자리와 달의 모양. 밤엔 별이 빛난다
  const SC = [[85, 31.6], [89.4, 29.4], [93.6, 31], [97.2, 29], [101.8, 30.8], [99.4, 35.2], [104.2, 36.8], [86.4, 44.4], [90.6, 40.8], [95.2, 43.6], [99.2, 41.2]];
  const chart = `${Ln('M94 15.4L82.4 21.6M94 15.4L105.6 21.6', '#2a2230', .45)}${Ci(94, 15.4, .9, '#3a3040')}
  ${Pa('M80.4 22.4H107.6V52.4Q100.6 54.2 94 52.8Q87.4 51.4 80.4 53Z', '#e6d6b0')}${Pa('M80.4 22.4H107.6V25H80.4Z', '#cbb78c')}
  ${Pa('M80.4 49Q87.4 47.4 94 48.8Q100.6 50.2 107.6 48.4V52.4Q100.6 54.2 94 52.8Q87.4 51.4 80.4 53Z', '#d3c095')}
  <path d="M${SC.slice(0, 7).join('L')}M${SC.slice(7).join('L')}" stroke="#5a4a8a" stroke-width=".42" fill="none"/>
  <g fill="#4a3a7a">${SC.map(([x, y]) => `${Ci(x, y, .75)}`).join('')}</g>
  ${Ln('M83 37.6A11 11 0 0 1 105 37.6', '#b39d6c', .4, ' stroke-dasharray="1 .8"')}
  ${Pa('M84.2 47.4a1.3 1.3 0 1 0 0 .01ZM89.4 47.4m-1.3 0a1.3 1.3 0 0 0 2.6 0ZM94 46.1a1.3 1.3 0 1 0 0 2.6a.7 1.3 0 0 1 0-2.6Z', '#5a4a8a')}
  ${Ci(98.6, 47.4, 1.3, 'none', ' stroke="#5a4a8a" stroke-width=".4"')}${Ci(103.6, 47.4, 1.3, '#5a4a8a')}
  ${Rc(79.4, 21.2, 29.2, 1.8, '#5b3d2e', .9)}${Ci(79.4, 22.1, 1.1, G)}${Ci(108.6, 22.1, 1.1, G)}`;

  // 부엉이 (횃대째 1.35배): 낮엔 자고 해질녘엔 한쪽 눈을 뜨고 밤엔 두 눈을 뜬다
  const OWL = 'translate(156 47) scale(1.35) translate(-153 -52)';
  const eyes = (r, pupil) => [151.4, 154.8].map((x, i) => `<g${i ? ' class="wz-eye-r"' : ''}>${Ci(x, 41.6, r, '#ffc83a')}${Ci(f(x + (i ? -.1 : .1)), 41.7, pupil, '#1c1410')}</g>`).join('');
  const owl = `<g transform="${OWL}">
  ${Sk('M147.6 53.6L150.6 51.4M158.4 53.6L155.4 51.4', '#2a2230', 1, ' stroke-linecap="round"')}${Rc(144.6, 50.4, 17, 1.9, '#5b3d2e', .9)}
  <g class="wz-owl">
  ${Pa('M156.6 47.6Q160.4 50.6 158.6 51.6Q156.8 51 155.6 49Z', '#6a4a32')}
  ${El(153.1, 45.2, 4.7, 5.9, '#7a5a3e')}${El(153.1, 47, 3.1, 3.9, '#c9ab84')}
  ${Ln('M151.6 46.4l.6.5.6-.5M153.4 46.4l.6.5.6-.5M152.4 48.4l.6.5.6-.5M154.2 48.4l.4.4', '#8a6a48', .35)}
  ${Pa('M149 40.6L148.4 36.8L151 39.4ZM157.2 40.6L157.8 36.8L155.2 39.4Z', '#6a4a32')}
  ${El(151.4, 41.6, 2, 1.9, '#e2cfa8')}${El(154.8, 41.6, 2, 1.9, '#e2cfa8')}
  <g class="wz-eye-c" stroke="#4a3020" stroke-width=".45" fill="none" stroke-linecap="round">${Pa('M150.4 41.8q1 .7 2 0')}${Pa('M153.8 41.8q1 .7 2 0', 0, ' class="wz-eye-r"')}</g>
  <g class="wz-eye-o">${eyes(1.25, .6)}</g>
  ${Pa('M152.6 42.8L153.6 42.8L153.1 44Z', '#d9a03a')}
  ${Sk('M151.4 50.8v1.4M152.4 50.8v1.4M153.8 50.8v1.4M154.8 50.8v1.4', '#d9a03a', .5, ' stroke-linecap="round"')}
  </g></g>`;

  // 캐노피 뒤 휘장(침대 뒤 벽)과 앞 기둥에 묶은 휘장
  const CSTAR = [[312, 70], [340, 72], [368, 76], [326, 84], [382, 92], [318, 98], [351, 90], [374, 64]];
  const drape = `${Rc(305, 60, 92, 59, 'url(#rs-wizard-drape)')}
  <path d="${[316, 328, 341, 354, 366, 379].map((x) => `M${x} 61V119`).join('')}" stroke="#1b1d4a" stroke-width="2.2" opacity=".55"/>
  <path d="${[321, 334, 347, 360, 372, 385].map((x) => `M${x} 61V119`).join('')}" stroke="#4a4f98" stroke-width="1" opacity=".35"/>
  <path d="${CSTAR.map(([x, y]) => star4(x, y, 1)).join('')}" fill="#e2bd5c" opacity=".8"/>
  ${Pa('M296.4 62H313Q309 76 305.6 87.6L301.2 88Q298.4 76 296.4 62ZM301.4 88.4Q296 102 291.6 117.6H312.6Q309 102 305.4 88.4Z', '#2f3372')}
  ${Ln('M301 64Q302.2 76 303.2 87.6M303.2 89.4Q300.4 104 297.4 117.6M307.4 64Q306 76 304.4 87.6M304 89.4Q305.8 104 307.6 117.6', '#1b1d4a', .8, ' opacity=".7"')}
  ${Sk('M291.6 117.6H312.6', G, .8)}`;

  const wall = `${defs}
  ${Pa(stone[0], 0, ' class="wz-s0"')}${Pa(stone[1], 0, ' class="wz-s1"')}${Pa(stone[2], 0, ' class="wz-s2"')}${Pa(stoneHi, 0, ' class="wz-shi"')}
  ${Rc(0, 0, 400, 120, 'url(#rs-wizard-round)')}${Rc(0, 6.5, 400, 6, 'url(#rs-wizard-ao)')}
  <g class="wz-beam">${Rc(0, 0, 400, 6.5)}${Array.from({ length: 13 }, (_, i) => `${Rc(6 + i * 32, 5.4, 7, 4.6, 0, .6)}`).join('')}</g>${Rc(0, 5.6, 400, .9, '#000', 0, ' opacity=".25"')}
  ${Rc(0, 112.4, 400, 4, 0, 0, ' class="wz-plinth"')}${Rc(0, 112.4, 400, .7, '#fff', 0, ' opacity=".08"')}
  ${drape}${shelf}${chart}${owl}${candles}`;

  // 창: 하늘(시간마다), 먼 산과 탑, 낮의 구름과 흰 낮달, 해질녘의 해, 밤의 두 달과 별과 별똥별, 납 격자
  const STARS = Array.from({ length: 26 }, () => [f(180 + rnd() * 50), f(15 + rnd() * 30), f(.3 + rnd() * .45)]).filter(([x, y]) => Math.abs(x - 205) < (y - 11) * 1.2 + 2);
  let lead = '';
  for (let k = -9; k <= 9; k++) { const x = 205 + k * 7; lead += `M${x - 30} 66L${x + 30} 14M${x + 30} 66L${x - 30} 14`; }
  const view = `<defs><clipPath id="rs-wizard-glass">${Pa('M179.6 64V42A27.6 27.6 0 0 1 205.4 14.8A27.6 27.6 0 0 1 232 42V64Z')}</clipPath></defs>
  ${Pa(ARCH, '#2a2438')}
  <g clip-path="url(#rs-wizard-glass)">
  ${Rc(178, 12, 56, 54, 0, 0, ' class="wz-sky"')}
  <g class="wz-day">${Ci(219, 24, 5.6, '#f4f6ff', ' opacity=".45"')}${Ln('M216 21.6a4.6 4.6 0 0 0 3.6 7.6', '#dfe6f6', 1.6, ' opacity=".35"')}
  <g class="wz-drift" fill="#fff" opacity=".9">${Pa('M183 33.4a3 3 0 0 1 3.4-2.6a4 4 0 0 1 7.4.6a2.6 2.6 0 0 1 .6 5H184a2 2 0 0 1-1-3Z')}${Pa('M211 41.4a2 2 0 0 1 2.4-1.8a3 3 0 0 1 5.6.4a2 2 0 0 1 .4 3.6H212a1.6 1.6 0 0 1-1-2.2Z', 0, ' opacity=".75"')}</g></g>
  <g class="wz-dusk">${Ci(229.4, 45.4, 11, 'url(#rs-wizard-amber)')}${Ci(229.4, 45.4, 3.2, '#ffe2a0')}${Ci(196, 21, .5, '#fff')}${Ci(224, 18, .4, '#fff')}
  ${Sk('M181 30.4h14M198 33.4h12M184 36.8h10', '#ffc0a0', 1, ' stroke-linecap="round" opacity=".55"')}</g>
  <g class="wz-nite">
  <g fill="#fff">${STARS.map(([x, y, r], i) => `<circle cx="${x}" cy="${y}" r="${r}"${i % 4 === 0 ? ' class="wz-tw"' : ''}/>`).join('')}</g>
  ${Ci(219, 25, 11, 'url(#rs-wizard-halo)', ' opacity=".5"')}
  ${Ci(219, 25, 5.8, '#f6eecb')}${Ci(217.4, 23.6, 1.2, '#e1d6ae')}${Ci(220.8, 27, .9, '#e1d6ae')}${Ci(221, 22.8, .55, '#e1d6ae')}
  ${Pa('M213.4 25a5.8 5.8 0 0 0 8 5.4a6.4 6.4 0 0 1-8-5.4Z', '#c9bb8c', ' opacity=".5"')}
  ${Ci(190.4, 33.4, 5, '#f0b8c8', ' opacity=".14"')}${Ci(190.4, 33.4, 2.6, '#f0b8c8')}${Pa('M188.4 34.6a2.6 2.6 0 0 0 4 .6a2.4 2.4 0 0 1-4-.6Z', '#c98aa0')}
  ${Sk('M0 0L-8 3.4', '#fff', .6, ' class="wz-meteor" stroke-linecap="round"')}
  </g>
  ${Pa('M178 50L183 45L187 47L194 37.5L199.5 44L203 42L208 46L216 39L222 44.5L226 42.5L234 47V66H178Z', 0, ' class="wz-mt1"')}
  ${Pa('M190.8 41.4L194 37.5L197.2 41.2L195.8 40.6L194.8 42L193.6 40.6L192.2 41.8ZM212.6 42.6L216 39L219.4 42.2L218 41.6L216.8 42.8L215.6 41.4L214.2 42.6Z', 0, ' class="wz-snow"')}
  ${Pa('M178 55Q186 50 193 52.4Q200 54.6 207 51.8Q215 49 223 52.6Q229 55 234 53.4V66H178ZM186.2 52V47.4L187.6 45L189 47.4V52Z', 0, ' class="wz-mt2"')}${Pa('M185.8 47.6L187.6 43L189.4 47.6Z', 0, ' class="wz-roof"')}
  ${Rc(187.2, 48.6, .8, 1, '#ffd27a', 0, ' class="wz-twin"')}
  ${Pa('M178 60Q190 57 202 58.6Q216 60.6 234 57.8V66H178Z', 0, ' class="wz-mt3"')}
  ${Sk(lead, '#2a2438', .38, ' opacity=".55"')}
  </g>
  ${Pa('M178 64V42A29.07 29.07 0 0 1 205 13L205.4 14.8A27.6 27.6 0 0 0 179.6 42V64Z', '#3a3348')}
  ${Pa(`${ARCH_O}${ARCH}`, 0, ' class="wz-arch" fill-rule="evenodd"')}${Pa('M201.4 13.8L200.8 6.2H209.2L208.6 13.8Q205 12.2 201.4 13.8Z', 0, ' class="wz-arch"')}
  ${Ln('M178 42H172M232 42H238M178 53.4H172M232 49H238M178 60H172M232 58.4H238M181.4 27.4L176.2 24.6M186.8 19.6L183 15.4M196.2 14.4L194.8 9M228.6 27.4L233.8 24.6M223.2 19.6L227 15.4M213.8 14.4L215.2 9M201.4 13.8L200.8 6.2H209.2L208.6 13.8Q205 12.2 201.4 13.8Z', '#3b3550', .8)}
  ${Pa('M166 63.6H244L242.6 68.6H167.4Z', 0, ' class="wz-sill"')}${Rc(166, 63.6, 78, .8, '#fff', 0, ' opacity=".15"')}${Rc(168, 68.6, 74, 2.4, 'url(#rs-wizard-ao)')}`;

  // 바닥: 판석, 가구 그림자, 마법진 러그(두 원, 겹친 두 네모, 룬 고리), 창으로 든 빛
  const RUNES = Array.from({ length: 22 }, (_, i) => {
    const a = (i / 22) * Math.PI * 2 + .1;
    return `<use href="#rs-wizard-r${i % 6}" transform="translate(${f(200 + 137 * Math.cos(a))} ${f(166 + 15 * Math.sin(a))}) scale(${f(1.05 + .4 * Math.max(0, Math.sin(a)))})"/>`;
  }).join('');
  const SQ = (r, a0) => 'M' + [0, 1, 2, 3].map((k) => `${f(r * Math.cos(a0 + k * Math.PI / 2))} ${f(r * Math.sin(a0 + k * Math.PI / 2))}`).join('L') + 'Z';
  const circle = `<g transform="translate(200 166) scale(1 .109)"><circle r="146"/><circle r="127"/>${Pa(`${SQ(118, 0)}${SQ(118, Math.PI / 4)}`)}<circle r="72"/><circle r="30"/></g>`;
  const lit = (cls, m) => `${Pa(ARCH, 0, ` class="${cls}" transform="matrix(${m})"`)}`;
  const floor = `
  ${Pa(flag[0], 0, ' class="wz-f0"')}${Pa(flag[1], 0, ' class="wz-f1"')}${Pa(flag[2], 0, ' class="wz-f2"')}
  ${Rc(0, 120, 400, 7, 'url(#rs-wizard-ao)')}
  <g fill="#000" opacity=".2">${El(90, 136, 62, 2.6)}${El(206, 128.6, 34, 2.4)}${El(258, 135.6, 12, 1.6)}${El(285, 137.6, 9, 1.5)}${El(348, 138.6, 52, 2.4)}${El(125, 137, 18, 1.6)}</g>
  ${El(200, 166, 163, 18.4, '#1d1934')}${El(200, 165.6, 160, 17.6, '#2b2650')}
  <g class="wz-ink" fill="none" vector-effect="non-scaling-stroke">${circle}</g><g class="wz-runes">${RUNES}</g>
  ${Ln('M37 166.4a163 18.4 0 0 0 326 0', G, .6, ' stroke-dasharray="1.4 2.2" opacity=".6"')}
  ${lit('wz-pd', '1 0 -.26 -.42 16.6 155')}${lit('wz-pk', '1 0 .95 -.7 -60.8 172')}${lit('wz-pn', '1 0 .2 -.38 -12.8 152.3')}`;

  // 소품: 높은 등받이 의자, 고딕 안락의자, 탁자와 별빛 찻잔, 떠 있는 수정구, 맨드레이크, 잉크병과 깃펜, 캐노피
  const chairHi = `${Pa('M136.6 118V67Q136.6 60.6 139.6 56.4Q142.6 60.6 142.6 67V118Z', '#41291e')}${Pa('M137.8 106V68Q137.8 63.4 139.6 60.6Q141.4 63.4 141.4 68V106Z', 'url(#rs-wizard-velvet)')}
  <g fill="${G}">${Ci(139.6, 55.6, 1.1)}${Ci(139.6, 70, .4)}${Ci(139.6, 80, .4)}${Ci(139.6, 90, .4)}${Ci(139.6, 100, .4)}</g>
  ${Pa('M108.6 111.4Q108.6 108.2 111.6 108.2H139.6Q142.6 108.2 142.6 111.4Z', 'url(#rs-wizard-velvet)')}${Sk('M108 111H143.2', G, .5)}`;
  const BACK = 'M186.4 104V81Q186.4 73 194 69.6Q201 66.8 206 60.4Q211 66.8 218 69.6Q225.6 73 225.6 81';
  const TUFT = [[196, 73], [206, 69], [216, 73], [201, 81], [211, 81]];
  const arm = `${Pa('M183 105V80Q183 70 192 66Q200 63 206 55Q212 63 220 66Q229 70 229 80V105Z', '#41291e')}
  ${Pa(`${BACK}V104Z`, 'url(#rs-wizard-velvet)')}
  <path d="${TUFT.map(([x, y]) => `M${x} ${y}l3 3-3 3-3-3z`).join('')}M191 83l2.6 3-2.6 3M221 83l-2.6 3 2.6 3" stroke="#4a2260" stroke-width=".45" fill="none"/>
  <g fill="${G}">${TUFT.map(([x, y]) => `${Ci(x, y + 3, .45)}`).join('')}</g>
  ${Ln(BACK, G, .55)}
  ${Pa('M206 55.6L204.4 52.8L206 49.6L207.6 52.8Z', G)}${Ci(206, 49.4, .9, '#e9cf7a')}
  ${Rc(178.6, 101.4, 54.8, 11.6, '#6a3584', 4.4)}${Rc(180, 102, 52, 2.4, '#8a52a8', 1.2, ' opacity=".6"')}
  ${Pa('M179 111.6H233V117.4Q228 115.8 223 117.4Q218 115.8 213 117.4Q206 115.4 199 117.4Q194 115.8 189 117.4Q184 115.8 179 117.4Z', '#4a2f22')}${Sk('M179 112.2H233', G, .5)}
  ${[[171.8, 185.8], [226.2, 240.2]].map(([a, b]) => `${Pa(`M${a} 120V99.6Q${a} 94.8 ${f(a + 4.4)} 94.6H${f(b - 4.4)}Q${b} 94.8 ${b} 99.6V120Z`, '#4a2f22')}${Rc(f(a - .4), 94, f(b - a + .8), 4.6, '#7a4296', 2.3)}${Ci(f(a + 2.6), 96.3, 1.5, G, ' opacity=".85"')}`).join('')}
  ${Pa('M179.2 117.4H183.4L183 126.4L184.8 128.4H178L179.6 126.4ZM228.6 117.4H232.8L232.4 126.4L234.2 128.4H227.4L229 126.4Z', '#2f1e16')}`;
  const table = `<clipPath id="rs-wizard-twist">${Rc(256, 103, 4, 28.6)}</clipPath>
  ${Rc(256, 103, 4, 28.6, '#41291e')}
  <path clip-path="url(#rs-wizard-twist)" d="${Array.from({ length: 9 }, (_, i) => `M255 ${f(105 + i * 3.4)}l6-3`).join('')}" stroke="#6b4a36" stroke-width="1.1"/>
  ${Pa('M258 130.6Q252 133 248 135.8H251.6Q255 133.6 258 133.2Q261 133.6 264.4 135.8H268Q264 133 258 130.6Z', '#41291e')}
  ${Pa('M244.4 101.2V103.2Q258 106.4 271.6 103.2V101.2Z', '#41291e')}${El(258, 101.2, 13.6, 2.4, '#6b4a36', ` stroke="${G}" stroke-width=".4"`)}`;
  const tea = `<g class="table-mug">
  ${El(258, 99.9, 6.4, 1.3, '#d9d2ea')}${El(258, 99.6, 5, .8, '#ece8f6')}
  ${Ln('M262.2 95.2Q265.2 95.2 264.8 97.2Q264.4 98.6 261.8 98.4', '#ece8f6', .9)}
  ${Pa('M253.2 94.2H262.8L262.2 97.2Q261.6 99.2 258 99.2Q254.4 99.2 253.8 97.2Z', '#f4f1fb')}
  ${El(258, 94.2, 4.8, .95, G)}${El(258, 94.3, 4.1, .62, '#5a3a5e')}
  ${Pa(star4(258, 96.8, 1), '#8a6ad8')}${Ln('M254.2 95.4Q254.4 97.6 256 98.4', '#fff', .45, ' opacity=".7"')}</g>`;
  const orbStand = `${Ln('M283.6 137.2C283 128 285.8 120 284.8 110C283.8 100 286.6 92 285.4 82C284.8 74 286 69 285.2 63.6M284.4 72.6Q282.4 73.8 281.6 76', '#4a3024', 2.8, ' stroke-linecap="round"')}
  ${Ln('M283 128C282.8 120 284.6 114 284 108M284.6 96C284 90 285.4 86 284.8 80', '#7a5640', .7, ' stroke-linecap="round"')}${Ci(281.4, 76.6, .9, '#5fb06a')}
  ${Ln('M285.2 64.2C282.6 63.6 279.6 61.8 279.4 57.4M285.2 64.2C287.8 63.6 290.8 61.8 291 57.4M285.2 64.2V60.6', '#4a3024', 1.3, ' stroke-linecap="round"')}
  ${Ln('M283.8 135.6Q280 136.4 276.4 138.4M286.4 135.6Q290 136.4 293.8 138.4M285 136.4V138.6', '#4a3024', 1.6, ' stroke-linecap="round"')}
  <g class="wz-float">${El(285.2, 60.4, 3.2, .7, '#9a7dff', ' opacity=".25"')}${Ci(285.2, 52, 6.8, 0, ' class="wz-orb"')}
  ${Ln('M281 52.6Q283 48.6 287 50Q290 51.4 288.4 54.4M282.6 55Q285.4 57 288 55.6', '#fff', .6, ' class="wz-swirl" opacity=".55" stroke-linecap="round"')}
  ${El(282.8, 49, 2, 1.3, '#fff', ' transform="rotate(-30 282.8 49)" opacity=".75"')}</g>`;
  const mandrake = `<g class="wz-leaves">${Pa('M38.9 84.4C35.4 82.6 32 79.4 31.4 75.6C34.4 76.4 37.4 79.4 38.9 84.4Z', '#4fae5e')}${Pa('M39 84.2C38.4 79.6 39.4 75.2 42.2 72.4C43.4 76.4 42 80.6 39 84.2Z', '#6ad86a')}
  ${Pa('M39.2 84.4C41.6 80.8 45 78.8 48.4 79C47 82 43.6 84 39.2 84.4Z', '#58c060')}${Sk('M38.9 84.4L33 77.2M39 84L41.6 74M39.2 84.4L46.6 79.6', '#2f7a3e', .3)}</g>
  ${Pa('M35.4 88.6Q35.2 84 38.8 83.6Q42.4 84 42.2 88.6Z', '#e3c9a0')}
  ${Ln('M37 86.4q.5.4 1 0M39.6 86.4q.5.4 1 0', '#5a3a24', .35, ' class="wz-mk-c"')}
  <g class="wz-mk-o" fill="#3a2418">${Ci(37.5, 86.3, .45)}${Ci(40.1, 86.3, .45)}</g>${El(38.8, 87.7, .5, .3, '#7a4a34')}
  ${Pa('M34.2 88.2H43.4L42.4 94.6H35.2Z', '#6a4a7a')}${Rc(33.6, 87.2, 10.4, 2, '#7d5c8e', .7)}${Ln('M37.8 90.6l1 2.2 1-2.2', G, .4)}`;
  const ink = `${Pa('M53.6 94.4Q53.4 91.2 55.4 90.6H58.2Q60.2 91.2 60 94.4Z', '#1f1d34')}${Rc(55, 89.2, 3.6, 1.6, '#c9a24a', .5)}
  ${Sk('M57 90.4L66.6 76.2', '#ddd6c6', .35)}${Pa('M58.6 88.2Q60 82 66.8 75.8Q65.4 82.6 59.2 88.6Z', '#efeae0')}${Ln('M60 86.4Q62.6 81.4 66.4 76.6', '#b9b0a0', .3)}`;
  const desk = `${Sk('M28 96.9H152', G, .45)}${Ci(56, 106.6, 1.4, 'none', ` stroke="${G}" stroke-width=".55"`)}${Ci(56, 105, .55, G)}
  ${Sk('M44 102.4H68M44 109.6H68', '#2f1e16', .4)}
  ${[31.4, 143.4].map((x) => `${Rc(x, 104, 5.2, 1.6, '#5b3d2e', .8)}${Rc(x, 126, 5.2, 1.6, '#5b3d2e', .8)}${Rc(f(x - .2), 133.6, 5.6, 2.2, '#2f1e16', 1)}`).join('')}`;
  const SCAL = Array.from({ length: 13 }, (_, i) => `Q${396 - i * 8} 67.4 ${392 - i * 8} 62.6`).join('');
  const canopy = `${Rc(300.4, 54, 5.6, 47, '#41291e')}${Rc(389, 54, 7, 27, '#41291e')}
  ${Pa('M299.9 70h6.6v1.8h-6.6zM299.9 84h6.6v1.8h-6.6zM388.5 70h8v1.8h-8z', '#5b3d2e')}
  ${Pa(`M296 53.2H400V62.6${SCAL}Z`, 'url(#rs-wizard-cloth)')}${Ln(`M400 62.6${SCAL}`, G, .7)}
  ${Rc(294.6, 51, 105.4, 3, '#5b3d2e', 1)}${Sk('M296 55.4H400', G, .5)}
  ${Ci(303.2, 49.6, 2.2, G)}${Ci(302.6, 49, .7, '#fff', ' opacity=".4"')}
  ${Pa('M299.8 88.2Q303.2 86.6 306.8 88.2V90.6Q303.2 89 299.8 90.6Z', G)}${Sk('M302.6 90.4L301.6 95M304 90.4L305 95.4', G, .6)}${Ci(301.5, 95.6, .8, G)}${Ci(305.1, 96, .8, G)}`;
  const props = `${desk}${mandrake}${ink}${chairHi}${arm}${table}${tea}${orbStand}${canopy}
  ${Pa(`M0 0H400V230H0Z${ARCH}`, 0, ' class="wz-dim" fill-rule="evenodd"')}`;

  // 빛: 초의 불꽃, 수정구, 물약과 맨드레이크, 마법진, 별자리 지도의 별, 부엉이 눈, 찻잔의 별빛 김, 캐노피의 별
  const glow = `
  <g class="wz-fl">${flames}</g>
  <g class="wz-eyeglow" transform="${OWL}">${Ci(151.4, 41.6, 3, 'url(#rs-wizard-amber)')}${Ci(154.8, 41.6, 3, 'url(#rs-wizard-amber)')}<g class="wz-owl">${eyes(1.25, .6).replace(/#ffc83a/g, '#ffd34a')}</g></g>
  <g class="wz-nglow">
  ${Ci(49.4, 41.8, 11, 'url(#rs-wizard-grn)')}${Ci(58, 41, 9, 'url(#rs-wizard-vio)', ' opacity=".7"')}${Ci(64, 43, 7, 'url(#rs-wizard-cyan)')}
  <g fill="#fff6c8">${SC.map(([x, y], i) => `${Ci(x, y, i % 3 ? .55 : .75)}`).join('')}</g>
  <g class="wz-circle"><g stroke="#7ff0ff" fill="none" opacity=".22" stroke-width="2.4" vector-effect="non-scaling-stroke">${circle}</g><g stroke="#aef6ff" fill="none" stroke-width=".55" vector-effect="non-scaling-stroke">${circle}</g>
  <g stroke="#bff8ff" stroke-width=".5" fill="none" stroke-linecap="round">${RUNES}</g></g>
  </g>
  ${Ci(39, 80, 13, 'url(#rs-wizard-grn)', ' class="wz-mglow"')}
  <g class="wz-float">${Ci(285.2, 52, 24, 'url(#rs-wizard-vio)', ' class="wz-oglow"')}</g>
  <g class="table-mug">${[256.8, 259.4, 257.8].map((x, i) => `${Pa(star4(x, 91.4, [1.1, .9, .75][i]), '#fff6c8', ` class="wz-sp wz-sp${i}"`)}`).join('')}</g>
  <path class="wz-zz" d="${CSTAR.slice(0, 6).map(([x, y]) => star4(x, y, 1)).join('')}" fill="#ffe7a0" opacity=".8"/>`;

  // 시간: d 낮, k 해질녘, n 밤(깨어 있음), s 잘 때 (잘 때는 늘 sky-night도 붙는다)
  const ST = { d: ':not(.sky-dusk):not(.sky-night)', k: '.sky-dusk', n: '.sky-night:not(.night)', s: '.night' };
  const when = (st, sel, body) => `${[...st].map((k) => `${R}${ST[k]} ${sel}`).join(', ')} { ${body} }`;
  const only = (m) => Object.entries(m).map(([c, st]) => `${R} .${c} { display: none; } ${when(st, `.${c}`, 'display: inline;')}`).join('\n  ');
  const opac = (sel, vals) => [...'dkns'].map((k, i) => vals[i] == null ? '' : when(k, sel, `opacity: ${vals[i]};`)).join(' ');
  const T = { // 낮, 해질녘, 밤의 채움색
    s0: ['#7a7490', '#86717f', '#4e4866'], s1: ['#716b87', '#7c6876', '#48425f'], s2: ['#837d98', '#907a86', '#544e6d'],
    f0: ['#5a5470', '#5e4c5c', '#37324a'], f1: ['#534d68', '#574654', '#322d44'], f2: ['#625c78', '#665262', '#3c3750'],
    arch: ['#8b85a0', '#957f8e', '#575170'], sill: ['#9690aa', '#a08894', '#5e5878'],
    mt1: ['#8093ba', '#9a6a8a', '#26285a'], mt2: ['#62806e', '#6d4a70', '#1c1d48'], mt3: ['#4c6a58', '#4c3458', '#14153a'], snow: ['#f4f8ff', '#ffd0bc', '#5a5f94'], roof: ['#7a4a5a', '#5a3554', '#1c1d48'],
  };
  const css = `
  ${R}:not(#rs) { --wall: #4c4660; --wall-line: #3b3550; --floor: #3a344c; --floor-line: #3a344c; --wood: #5b3d2e; --wood-dark: #41291e; --metal: #41291e; --frame: #5b3d2e;
    --sheet: #e6e0f2; --pillow: #f3effa; --blanket: url(#rs-wizard-cloth); --blanket-dark: ${G}; --mug: #f1edf8; --lamp: #b49cff; --laptop: #514a68; --rug: #2b2650; --rug-line: #2b2650; }
  ${R}.sky-dusk:not(#rs) { --wall: #4e3f52; }
  ${R}.sky-night:not(#rs), ${R}.night:not(#rs) { --wall: #2e2a40; --floor: #262236; --wood: #4a3226; --wood-dark: #33211a; }
  ${R} .floor-line, ${R} .rug, ${R} .rug-line, ${R} .poster, ${R} .poster-sky, ${R} .hill1, ${R} .hill2, ${R} .win-bar, ${R} .sun, ${R} .cloud, ${R} .moon, ${R} .moon-cut, ${R} .star,
  ${R} .sky, ${R} .frame, ${R} .shade, ${R} .metal, ${R} .book1, ${R} .book2, ${R} .book3, ${R} .book4, ${R} .pot, ${R} .leaf, ${R} rect.wood[x="14"][y="44"], ${R} #scene > .table-mug,
  ${R} .arm, ${R} .arm-dark, ${R} rect.wood-dark[x="179"][y="120"], ${R} rect.wood-dark[x="229"][y="120"], ${R} rect.wood[x="245"], ${R} rect.wood-dark[x="256"], ${R} rect.wood-dark[x="250"] { display: none; }
  ${Object.entries(T).map(([k, [d, e, n]]) => { const p = (c) => (/^[sf]\d/.test(k) ? `fill: ${c}; stroke: ${c};` : `fill: ${c};`); return `${R} .wz-${k} { ${p(d)} } ${R}.sky-dusk .wz-${k} { ${p(e)} } ${R}.sky-night .wz-${k} { ${p(n)} }`; }).join('\n  ')}
  ${R} .wz-s0, ${R} .wz-s1, ${R} .wz-s2, ${R} .wz-f0, ${R} .wz-f1, ${R} .wz-f2 { stroke-linejoin: round; stroke-width: .9; }
  ${R} .wz-shi { fill: none; stroke: #a49eb8; stroke-width: .6; opacity: .35; } ${R}.sky-dusk .wz-shi { stroke: #c4a0a0; } ${R}.sky-night .wz-shi { stroke: #6e6890; opacity: .3; }
  ${R} .wz-beam { fill: #33241c; } ${R} .wz-plinth { fill: #3b3550; }
  ${R} .wz-sky { fill: url(#rs-wizard-sd); } ${R}.sky-dusk .wz-sky { fill: url(#rs-wizard-sk); } ${R}.sky-night .wz-sky { fill: url(#rs-wizard-sn); }
  ${only({ 'wz-day': 'd', 'wz-dusk': 'k', 'wz-nite': 'ns', 'wz-pd': 'd', 'wz-pk': 'k', 'wz-pn': 'ns', 'wz-nglow': 'n', 'wz-eyeglow': 'ns', 'wz-zz': 's', 'wz-mglow': 'kn',
    'wz-eye-o': 'kns', 'wz-eye-c': 'dk', 'wz-mk-o': 'kns', 'wz-mk-c': 'd', 'wz-twin': 'kn' })}
  ${when('k', '.wz-eye-c > :not(.wz-eye-r)', 'display: none;')} ${when('k', '.wz-eye-o .wz-eye-r', 'display: none;')}
  ${R} .wz-fl { visibility: hidden; } ${when('kn', '.wz-fl', 'visibility: visible;')}
  ${R} .wz-ink { stroke: #8a7ab8; stroke-width: .5; opacity: .75; } ${R} .wz-runes { stroke: #b49cdc; stroke-width: .45; fill: none; opacity: .8; } ${R}.sky-night .wz-ink { stroke: #5a6a9a; }
  ${R} .wz-pd { fill: #fff6dc; opacity: .2; } ${R} .wz-pk { fill: #ffb070; opacity: .22; } ${R} .wz-pn { fill: #c9c0ff; opacity: .08; }
  ${R} .wz-orb { fill: url(#rs-wizard-orb); } ${when('d', '.wz-orb', 'fill: url(#rs-wizard-orbd);')}
  ${R} .wz-dim { fill: #120c2a; opacity: 0; } ${when('k', '.wz-dim', 'fill: #2a1030;')} ${opac('.wz-dim', [0, .1, .3, .1])}
  ${R} #lampGlow { cy: 52px; } ${opac('#lampGlow', [0, .55, .85, .4])} ${opac('.wz-oglow', [.25, .7, 1])}
  ${R}.night .wz-oglow { animation: rs-wizard-breathe 6s ease-in-out infinite; }
  ${R} .wz-bob { animation: rs-wizard-bob 5.2s ease-in-out infinite alternate; } ${R} .wz-b1 { animation-delay: -1.7s; } ${R} .wz-b2 { animation-delay: -3.1s; animation-duration: 6s; } ${R} .wz-b3 { animation-delay: -.8s; animation-duration: 4.6s; }
  ${R}.night .wz-bob { animation: none; }
  ${R} .wz-flame { transform-box: fill-box; transform-origin: 50% 100%; animation: rs-wizard-flick 2.2s ease-in-out infinite; }
  ${R} .wz-float { animation: rs-wizard-float 4.8s ease-in-out infinite alternate; }
  ${R} .wz-swirl { transform-origin: 285.2px 52px; animation: rs-wizard-spin 14s linear infinite; }
  ${R} .wz-drift { animation: rs-wizard-drift 40s ease-in-out infinite alternate; }
  ${R} .wz-tw { animation: rs-wizard-tw 3.2s ease-in-out infinite; } ${R} .wz-tw:nth-child(8n+4) { animation-delay: -1.4s; }
  ${R} .wz-meteor { opacity: 0; animation: rs-wizard-meteor 13s linear infinite; }
  ${R} .wz-circle { animation: rs-wizard-breathe 7s ease-in-out infinite; }
  ${R} .wz-sp { opacity: 0; transform-box: fill-box; transform-origin: 50% 50%; animation: rs-wizard-rise 3.3s ease-out infinite; } ${R} .wz-sp1 { animation-delay: -1.1s; } ${R} .wz-sp2 { animation-delay: -2.2s; }
  ${R} .wz-bub circle { animation: rs-wizard-bub 2.6s ease-in infinite; } ${R} .wz-bub circle:nth-child(2) { animation-delay: -.9s; } ${R} .wz-bub circle:nth-child(3) { animation-delay: -1.7s; }
  ${R} .wz-leaves { transform-origin: 39px 84.4px; animation: rs-wizard-sway 5s ease-in-out infinite alternate; }
  ${R} .wz-owl { transform-origin: 153px 51px; } ${R}.sky-night .wz-owl { animation: rs-wizard-look 9s ease-in-out infinite; }
  @keyframes rs-wizard-bob { from { transform: translateY(-.8px); } to { transform: translateY(.9px); } }
  @keyframes rs-wizard-float { from { transform: translateY(-.9px); } to { transform: translateY(.9px); } }
  @keyframes rs-wizard-flick { 0%, 100% { transform: scale(1, 1); } 30% { transform: scale(.86, 1.12); } 60% { transform: scale(1.08, .92); } 80% { transform: scale(.95, 1.05); } }
  @keyframes rs-wizard-spin { to { transform: rotate(360deg); } }
  @keyframes rs-wizard-drift { from { transform: translateX(-3px); } to { transform: translateX(4px); } }
  @keyframes rs-wizard-tw { 50% { opacity: .25; } }
  @keyframes rs-wizard-meteor { 0%, 90% { opacity: 0; transform: translate(230px, 16px); } 91% { opacity: .9; } 96% { opacity: 0; transform: translate(206px, 26px); } 100% { opacity: 0; } }
  @keyframes rs-wizard-breathe { 0%, 100% { opacity: .55; } 50% { opacity: 1; } }
  @keyframes rs-wizard-rise { 0% { opacity: 0; transform: translateY(0) scale(.6); } 25% { opacity: .95; } 100% { opacity: 0; transform: translateY(-10px) scale(1.1); } }
  @keyframes rs-wizard-bub { 0% { transform: translateY(0); opacity: 0; } 20% { opacity: .9; } 100% { transform: translateY(-4px); opacity: 0; } }
  @keyframes rs-wizard-sway { from { transform: rotate(-3deg); } to { transform: rotate(3deg); } }
  @keyframes rs-wizard-look { 0%, 40%, 100% { transform: rotate(0deg); } 48%, 62% { transform: rotate(-9deg); } 70%, 82% { transform: rotate(6deg); } }`;

  (window.MT_ROOMS = window.MT_ROOMS || {})['wizard'] = { css, wall, view, floor, props, glow };
})();
