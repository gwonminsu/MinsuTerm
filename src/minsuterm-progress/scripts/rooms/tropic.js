'use strict';
// 방 스타일: 열대 해변 오두막 — 야자잎 지붕 아래 바다가 보이는 대나무 방 (MinsuTerm 진행도, 꾸미기 → 진행도 → 방 스타일)
// 낮엔 대나무 창 너머 청록 바다에 돛단배가 떠 있고 갈매기가 난다. 해질녘엔 해가 수평선에 걸려 물 위로 금빛 길이 놓이고
// 티키 횃불에 불을 붙인다. 밤엔 달빛 길 아래 해변 횃불이 일렁이고 밀려오는 파도가 푸르게 빛나며(야광 플랑크톤),
// 횃불 옆 벽에 도마뱀붙이가 나와 앉는다. 잘 때는 말아 둔 대나무 발을 내리고 횃불을 줄인다.
(() => {
  const R = '#room[data-room="tropic"]';
  const f = (n) => +n.toFixed(2);
  let seed = 17;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const stops = (st) => st.map(([o, c, op]) => `<stop offset="${o}" stop-color="${c}"${op == null ? '' : ` stop-opacity="${op}"`}/>`).join('');
  const lg = (id, st, a = 'x2="0" y2="1"') => `<linearGradient id="rs-tropic-${id}" ${a}>${stops(st)}</linearGradient>`;
  const rg = (id, a, st) => `<radialGradient id="rs-tropic-${id}" ${a}>${stops(st)}</radialGradient>`;
  const U = 'gradientUnits="userSpaceOnUse"';
  const P = (d, c, x = '') => `<path d="${d}"${c ? ` fill="${c}"` : ''}${x}/>`;
  const L = (d, c, w, x = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"${x}/>`;
  const E = (cx, cy, rx, ry, c, x = '') => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"${c ? ` fill="${c}"` : ''}${x}/>`;
  const C = (cx, cy, r, c, x = '') => `<circle cx="${cx}" cy="${cy}" r="${r}"${c ? ` fill="${c}"` : ''}${x}/>`;
  const op = (v) => ` opacity="${v}"`;
  const K = (c) => ` class="tr-${c}"`;
  // 대나무 토막(가로 또는 세로): 마디 테와 윤
  const bambooV = (x, y0, y1, w, nodes) => `<rect x="${x}" y="${y0}" width="${w}" height="${y1 - y0}" rx="${w / 2}" fill="url(#rs-tropic-bv)"/>${L(nodes.map((y) => `M${x} ${y}h${w}`).join(''), '#7a5a26', .6)}${L(nodes.map((y) => `M${x} ${f(y + .8)}h${w}`).join(''), '#f0d8a0', .4, op(.7))}`;
  const bambooH = (x0, x1, y, w, nodes) => `<rect x="${x0}" y="${y}" width="${x1 - x0}" height="${w}" rx="${w / 2}" fill="url(#rs-tropic-bh)"/>${L(nodes.map((x) => `M${x} ${y}v${w}`).join(''), '#7a5a26', .6)}${L(nodes.map((x) => `M${f(x + .8)} ${y}v${w}`).join(''), '#f0d8a0', .4, op(.7))}`;
  const lash = (x, y) => L(`M${f(x - 2.4)} ${f(y - 1.6)}l4.8 3.2M${f(x - 2.4)} ${f(y + 1.6)}l4.8-3.2M${f(x - 2.4)} ${y}h4.8`, '#5a3a1c', .7);

  // ---------- 벽: 대나무 장대 벽, 야자잎 이엉 처마, 유목 선반, 서핑보드, 우쿨렐레 ----------
  seed = 23;
  let odd = '', shade = '', hi = '', nodes = '';
  for (let x = 0, i = 0; x < 400; i++) {
    const w = 8 + rnd() * 1.6;
    if (i % 2) odd += `M${f(x)} 0h${f(w)}v116h${f(-w)}Z`;
    shade += `M${f(x + w - .6)} 0V116`; hi += `M${f(x + 1.4)} 0V116`;
    for (let k = 0; k < 3; k++) { const y = 26 + k * 34 + rnd() * 18; nodes += `M${f(x + .4)} ${f(y)}h${f(w - .8)}`; }
    x += w;
  }
  // 이엉: 뒤쪽 짙은 층과 앞쪽 밝은 층, 마른 잎 가닥
  let thatchB = 'M0 0H400V12', thatchF = 'M0 0H400V15', strands = '';
  for (let x = 400; x > 0; x -= 6) thatchB += `L${x - 3} ${f(15 + rnd() * 4)}L${x - 6} ${f(11 + rnd() * 2)}`;
  for (let x = 400; x > 0; x -= 5) thatchF += `L${f(x - 2.5)} ${f(18 + rnd() * 4.4)}L${x - 5} ${f(14 + rnd() * 2)}`;
  for (let x = 2; x < 400; x += 3.2) strands += `M${f(x)} ${f(2 + rnd() * 6)}l${f((rnd() - .5) * 1.6)} ${f(9 + rnd() * 8)}`;
  // 유목 선반: 소라, 서핑 왁스 두 덩이, 불가사리, 가리비
  const starfish = (x, y, r, rot) => `<path transform="translate(${x} ${y}) rotate(${rot})" d="${Array.from({ length: 5 }, (_, i) => { const a = (i * 72 - 90) * Math.PI / 180, b = a + Math.PI / 5; return `${i ? 'L' : 'M'}${f(Math.cos(a) * r)} ${f(Math.sin(a) * r)}L${f(Math.cos(b) * r * .42)} ${f(Math.sin(b) * r * .42)}`; }).join('')}Z" fill="#ec7a4a" stroke="#c85a30" stroke-width=".4" stroke-linejoin="round"/>`;
  const shelf = `${L('M18 46V36L40 27.6L62 36V46', '#c9a66b', .6)}${C(40, 27.4, .7, '#5a3a1c')}
    ${P('M14 45.6Q26 44.4 40 45.2T66.4 45.4V48.4Q52 49.6 40 48.6T14 48.6Z', '#a89878')}${L('M17 46.8Q30 46 44 46.8T64 46.6', '#7a6a52', .4)}
    ${P('M17 45.6C16 42.4 17.6 38.6 21.6 37.6C24.6 36.8 27.6 38 29.4 40.4L31 45.6Z', '#f2c6aa')}${L('M20 39.6Q23 38.4 26 40.4M18.6 42.6Q22.6 41.2 27.6 43.4', '#d89a80', .5)}${P('M27 41.6Q30.6 39.4 31.6 36.6Q31.4 40.6 29.8 43Z', '#e8a888')}
    <rect x="32.6" y="41.6" width="7.4" height="4" rx="1" fill="#7fd0e8"/><rect x="33.2" y="38" width="6.4" height="3.6" rx="1" fill="#f2c04a"/>${L('M34.2 43.6h5.2M34.6 39.8h3.6', '#3a6a8a', .5)}
    ${starfish(46, 41.2, 4.4, 12)}
    ${P('M53 45.6L50.4 40C50.2 37.4 52.6 35.6 55.8 35.6C59 35.6 61.4 37.4 61.2 40L58.6 45.6Z', '#f4e2cc')}${L('M55.8 45.4L52 38.4M55.8 45.4L54.4 36.6M55.8 45.4L57.2 36.6M55.8 45.4L59.6 38.4', '#d8b896', .45)}`;
  // 액자 자리: 나무못 둘에 걸친 서핑보드
  const board = `<g transform="rotate(-14 94 38)">${E(95.4, 39.8, 25, 5.6, '#000', op(.16))}
      ${P('M70 38C70 35.4 74 33.6 82 33.2C96 32.6 110 34 118.6 37.4Q120.6 38.4 118.6 39.4C110 42.6 96 44 82 43.2C74 42.8 70 40.8 70 38Z', '#f6f0e2')}
      ${P('M71 37.2H118.8V39H71Z', '#2fb0b8')}${L('M71 36.4H118M71 39.8H117', '#e8503a', .45)}${P('M74 43.2L72.4 46.4L77 43.4Z', '#2f6a8a')}
      ${P('M70 38C70 35.4 74 33.6 82 33.2C96 32.6 110 34 118.6 37.4', 'none', ' stroke="#fff" stroke-width=".7"' + op(.7))}</g>
    <rect x="76.4" y="43.6" width="3" height="2.2" rx=".5" fill="#6a4a26"/><rect x="108" y="35.8" width="3" height="2.2" rx=".5" fill="#6a4a26"/>`;
  const uke = `${C(262, 21.6, .7, '#5a3a1c')}${L('M262 21.6V25.4', '#d8c28a', .5)}
    ${P('M260.6 24.6H263.4L263.8 30H260.2Z', '#4a2c16')}${L('M261.2 25.6h1.6M261.2 27.4h1.6', '#e8dcc0', .35)}<rect x="261" y="30" width="2" height="15" fill="#5a3418"/>${L('M261.4 33h1.2M261.4 36h1.2M261.4 39h1.2M261.4 42h1.2', '#c8b890', .3)}
    ${P('M262 44.4C258.4 44.4 257.2 46.6 257.8 48.6C258.2 50 258 51 257 52.4C255.6 54.6 256.6 58.6 262 58.6C267.4 58.6 268.4 54.6 267 52.4C266 51 265.8 50 266.2 48.6C266.8 46.6 265.6 44.4 262 44.4Z', 'url(#rs-tropic-koa)')}
    ${C(262, 50.4, 1.6, '#2a1a0e')}<rect x="260" y="54.8" width="4" height="1" rx=".3" fill="#2a1a0e"/>${L('M261.4 30v24.8M262 30v24.8M262.6 30v24.8', '#efe6d0', .16)}`;
  const wall = `<defs>
    ${lg('bv', [[0, '#a07a3a'], [.3, '#e8c88a'], [.7, '#cfa45e'], [1, '#8a6428']], 'x2="1" y2="0"')}${lg('bh', [[0, '#e8c88a'], [.6, '#cfa45e'], [1, '#8a6428']])}
    ${lg('koa', [[0, '#d0884a'], [1, '#8a4a22']], 'x2="1" y2="1"')}${lg('ao', [[0, '#2a1606', .35], [1, '#2a1606', 0]])}
  </defs>
    <path class="tr-odd" d="${odd}"/><path d="${shade}" fill="none" stroke="#4a2e10" stroke-width="1.2"${op(.3)}/><path d="${hi}" fill="none" stroke="#fff4d0" stroke-width=".8"${op(.28)}/>
    <path d="${nodes}" fill="none" stroke="#6a4a1c" stroke-width=".7"${op(.55)}/>
    <rect x="0" y="12" width="400" height="12" fill="url(#rs-tropic-ao)"/>
    ${shelf}${board}${uke}
    <path class="tr-thb" d="${thatchB}Z"/><path class="tr-thf" d="${thatchF}Z"/><path class="tr-strand" d="${strands}" fill="none" stroke-width=".5"/>
    ${bambooH(-2, 402, 1.6, 3, [40, 120, 200, 280, 360])}`;

  // ---------- 창: 대나무 틀 너머 바다. 낮엔 돛단배와 갈매기, 해질녘엔 노을 길, 밤엔 달빛 길과 해변 횃불, 빛나는 파도 ----------
  const OPEN = 'M170 22H240V64H170Z';
  seed = 5;
  let stars = '';
  for (let i = 0; i < 20; i++) stars += C(f(172 + rnd() * 66), f(28 + rnd() * 16), f(.22 + rnd() * .3), '', i % 4 ? '' : K('tw'));
  const glitter = (cx, n, cls, sw) => { let d = ''; for (let i = 0; i < n; i++) { const y = 47.4 + i * 1.3, w = 1.6 + i * 1.1 + rnd() * 1.4; d += `M${f(cx - w / 2 + (rnd() - .5) * 2)} ${f(y)}h${f(w)}`; } return L(d, '', sw, K(cls) + ' stroke-linecap="round"'); };
  const palmFronds = (x, y) => [[-150, 15], [-120, 13], [-80, 11], [-40, 13], [-10, 15], [20, 12], [170, 12]].map(([a, l]) => {
    const r = (a * Math.PI) / 180, ex = x + Math.cos(r) * l, ey = y + Math.sin(r) * l * .6 + l * .35, mx = x + Math.cos(r) * l * .5, my = y + Math.sin(r) * l * .6 - 1;
    return `M${x} ${y}Q${f(mx)} ${f(my - 1.4)} ${f(ex)} ${f(ey)}Q${f(mx)} ${f(my + 1.6)} ${x} ${y}Z`;
  }).join('');
  const torch = (x, y) => `<rect x="${x - .5}" y="${y - 7}" width="1" height="7" fill="#2a1a10"/>${P(`M${x - 1.1} ${y - 7}h2.2l-.4 1.6h-1.4Z`, '#3a2414')}`;
  const view = `<defs>
    <clipPath id="rs-tropic-open"><path d="${OPEN}"/></clipPath>
    ${lg('sky', [[0, '#4aa8e0'], [.7, '#9ad4ee'], [1, '#d4eef2']], `${U} x1="0" y1="22" x2="0" y2="47"`)}${lg('sky-k', [[0, '#5a4a8c'], [.45, '#e0708a'], [.8, '#f8a060'], [1, '#ffd08a']], `${U} x1="0" y1="22" x2="0" y2="47"`)}
    ${lg('sky-n', [[0, '#0a1230'], [1, '#26305c']], `${U} x1="0" y1="22" x2="0" y2="47"`)}
    ${lg('sea', [[0, '#1f78b0'], [.5, '#2aa6c0'], [1, '#5fd4cc']], `${U} x1="0" y1="46" x2="0" y2="60"`)}${lg('sea-k', [[0, '#6a4a7a'], [.5, '#b0607a'], [1, '#e89a78']], `${U} x1="0" y1="46" x2="0" y2="60"`)}
    ${lg('sea-n', [[0, '#0c1838'], [1, '#18305a']], `${U} x1="0" y1="46" x2="0" y2="60"`)}
    ${rg('sun', `${U} cx="222" cy="29" r="14"`, [[0, '#fffdf2'], [.25, '#fff6d0', .8], [1, '#fff6d0', 0]])}${rg('dsun', `${U} cx="204" cy="46.4" r="20"`, [[0, '#fff0c0'], [.25, '#ffb868', .85], [1, '#ff8a50', 0]])}
    ${rg('moon', `${U} cx="188" cy="31" r="10"`, [[0, '#e8ecff', .5], [1, '#e8ecff', 0]])}${rg('fire', '', [[0, '#ffd27a', .9], [.4, '#ff8a3a', .4], [1, '#ff6a2a', 0]])}
    ${lg('blind', [[0, '#d8b878'], [1, '#b8904e']])}
  </defs>
    <g clip-path="url(#rs-tropic-open)">
      <rect class="tr-sky" x="170" y="22" width="70" height="26"/>
      <g class="tr-dd">${C(222, 29, 14, 'url(#rs-tropic-sun)')}${C(222, 29, 2.8, '#fffef6')}
        <g fill="#fff"${op(.9)}><path d="M178 34h9a2.4 2.4 0 0 0-2.2-3 3.2 3.2 0 0 0-5.6.4 2 2 0 0 0-1.2 2.6Z"/><path d="M200 29.6h6.4a1.8 1.8 0 0 0-1.6-2.2 2.4 2.4 0 0 0-4 .3 1.4 1.4 0 0 0-.8 1.9Z"/></g></g>
      <g class="tr-dk">${C(204, 46.4, 20, 'url(#rs-tropic-dsun)')}${C(204, 46.4, 4.8, '#ffe2a6')}</g>
      <g class="tr-dn">${C(188, 31, 10, 'url(#rs-tropic-moon)')}${C(188, 31, 2.8, '#f4eed4')}${C(187.2, 30.4, .6, '#ddd6bc')}<g fill="#fff">${stars}</g></g>
      <rect class="tr-sea" x="170" y="46" width="70" height="18"/>
      <path class="tr-far" d="M170 46.4C178 45.6 184 45.2 190 45.8L194 46.4Z"/>
      ${L('M174 50h6M190 49.2h8M206 51h7M222 50.4h6M180 53.6h9M200 54.4h8M214 53h6', '#fff', .45, op(.35) + ' stroke-linecap="round"')}
      ${glitter(204, 9, 'glk', .55)}${glitter(188, 8, 'gln', .32)}
      <g class="tr-dd"><g class="tr-sail"><path d="M191 45.6h7.4l-1.4 1.4h-4.8Z" fill="#7a4a2a"/><path d="M194.6 45.4V38.6L198.4 45.2Z" fill="#fff"/><path d="M194.2 45.4V40L191.8 45.2Z" fill="#f4ece0"/></g>
        <g class="tr-gull">${L('M182 30.4q1.4-1.2 2.6 0q1.2-1.2 2.6 0M188.6 27.6q1-.9 2-0q.9-.9 2 0', '#fff', .55, ' stroke-linecap="round"')}</g></g>
      <path class="tr-sand" d="M170 64V59.6C180 58.4 190 59.6 200 58.8C212 57.8 226 58.6 240 57.6V64Z"/>
      <path class="tr-foam" d="M170 59.6C180 58.4 190 59.6 200 58.8C212 57.8 226 58.6 240 57.6" fill="none" stroke-width="1"/>
      <g class="tr-dn">${torch(182, 60.4)}${torch(212, 59.6)}<g class="tr-flame">${C(182, 52.6, 5, 'url(#rs-tropic-fire)')}${P('M181 53.6C180.8 52.4 181.6 51.6 182 50.4C182.8 51.4 183.4 52.4 183 53.6Z', '#ffd27a')}</g>
        <g class="tr-flame tr-f2">${C(212, 51.8, 5, 'url(#rs-tropic-fire)')}${P('M211 52.8C210.8 51.6 211.6 50.8 212 49.6C212.8 50.6 213.4 51.6 213 52.8Z', '#ffd27a')}</g>
        <path class="tr-bio" d="M170 59.2C180 58 190 59.2 200 58.4C212 57.4 226 58.2 240 57.2" fill="none" stroke="#6ef0ff" stroke-width="1.1"/></g>
      ${P('M241 66C238 56 236 46 230.6 36.4L232.4 35.8C237.6 45.4 240.4 55.6 243.6 66Z', '', K('palm-t'))}<path class="tr-palm" d="${palmFronds(231.4, 36.4)}"/>
      ${E(234.4, 38.4, 1.2, 1, '#6a4a22', K('nut'))}${E(232.2, 38.8, 1.1, .9, '#6a4a22', K('nut'))}
    </g>
    <g class="tr-blind"><g clip-path="url(#rs-tropic-open)"><rect x="170" y="22" width="70" height="42" fill="url(#rs-tropic-blind)"/>
      ${L(Array.from({ length: 26 }, (_, i) => `M170 ${f(23.4 + i * 1.6)}H240`).join(''), '#8a6430', .45)}${L(Array.from({ length: 26 }, (_, i) => `M170 ${f(24.2 + i * 1.6)}H240`).join(''), '#c8dcff', .3, op(.35))}
      ${L('M186 22V64M224 22V64', '#5a3a1c', .6)}</g></g>
    <g class="tr-rolled"><rect x="170" y="21.6" width="70" height="5.4" rx="2.7" fill="url(#rs-tropic-blind)"/>${L('M171 23.4H239M171 25.2H239', '#8a6430', .45)}
      ${L('M186 21.6V30.6M224 21.6V30.6', '#5a3a1c', .6)}</g>
    ${bambooV(166.6, 16, 70, 3.4, [30, 52])}${bambooV(240, 16, 70, 3.4, [36, 58])}${bambooH(162, 248, 18.6, 3.4, [184, 212, 234])}${bambooH(162, 248, 63.8, 3.6, [178, 204, 228])}
    ${lash(168.3, 20.3)}${lash(241.7, 20.3)}${lash(168.3, 65.6)}${lash(241.7, 65.6)}
    <rect x="160" y="67.6" width="90" height="2.6" fill="url(#rs-tropic-ao)"/>`;

  // ---------- 바닥: 마루널과 흩어진 모래, 땋은 라피아 매트, 조리 한 켤레 ----------
  const SEAMS = [125, 130.6, 137, 144.4, 152.8, 162.4, 173.2, 185.4, 199, 214];
  seed = 77;
  let joints = '', sand = '';
  [120, ...SEAMS].forEach((y, i, a) => { const y1 = a[i + 1] || 230; for (let k = 0; k < 3; k++) joints += `M${f(rnd() * 400)} ${y}V${y1}`; });
  for (let i = 0; i < 90; i++) sand += `M${f(rnd() * 400)} ${f(121 + Math.pow(rnd(), .8) * 108)}h.7`;
  let mat = '';
  for (let k = 0; k < 9; k++) { const t = 1 - k * .105; mat += `<ellipse cx="200" cy="166" rx="${f(158 * t)}" ry="${f(17 * t)}" fill="none" stroke="${k % 3 === 1 ? '#b8924e' : k % 3 === 2 ? '#d8b878' : '#c8a464'}" stroke-width="${f(1.9 * t + .4)}" stroke-dasharray="${f(1.4 * t + .4)} ${f(.6 * t + .2)}"/>`; }
  const flop = (x, y, r, c) => `<g transform="translate(${x} ${y}) rotate(${r})">${P('M-2.4-6.6C-2.6-8.6-.8-9.6.6-9.4C2.4-9.2 2.8-7.6 2.6-5.6L2.2 4.4C2 6.4-.2 7-1.6 6.2C-2.6 5.6-2.8 4.4-2.6 3Z', c)}${L('M0-6.2L-2.2-1.6M0-6.2L2.2-1.4', '#2a6a8a', .8, ' stroke-linecap="round"')}</g>`;
  const floor = `<defs>${lg('door', [[0, '#fff8e0', .3], [1, '#fff8e0', 0]], `${U} x1="0" y1="121" x2="0" y2="160"`)}${lg('door-k', [[0, '#ffb070', .4], [1, '#ffb070', 0]], `${U} x1="0" y1="121" x2="0" y2="160"`)}</defs>
    <g class="tr-fl" fill="none">${SEAMS.map((y, i) => `<path d="M0 ${y}H400" stroke-width="${f(.7 + i * .07)}"/>`).join('')}<path stroke-width=".7" d="${joints}"/></g>
    <path class="tr-grain" d="${sand}" stroke-width=".6" stroke-linecap="round"/>
    <path class="tr-dd" d="M172 121H240L226 160H150Z" fill="url(#rs-tropic-door)"/><path class="tr-dk" d="M172 121H240L170 156H112Z" fill="url(#rs-tropic-door-k)"/>
    ${E(200, 167.6, 160, 17.6, '#000', op(.16))}${E(200, 166, 159, 17.4, '#cfa968')}<g class="tr-mat">${mat}</g>${E(200, 166, 14, 1.6, '#b8924e')}
    ${flop(330, 204, -18, '#f07a8a')}${flop(342, 206, 8, '#f07a8a')}`;

  // ---------- 가구 위: 대나무 책상, 바나나 화분, 대나무 의자, 라탄 피콕 체어, 코코넛 음료, 티키 횃불, 줄무늬 해먹 ----------
  const desk = `${bambooV(31.4, 98, 136.6, 3.6, [112, 126])}${bambooV(144.8, 98, 136.6, 3.6, [110, 124])}${bambooH(33, 146.6, 127.6, 2.2, [70, 110])}
    <rect x="40" y="99.6" width="32" height="10.6" rx="1" fill="#b98a4a"/>${L('M40 103.2H72M40 106.8H72', '#8a6430', .5)}${L('M56 104.4v1.6', '#4a2e10', 1.2, ' stroke-linecap="round"')}
    ${bambooH(27, 153, 94, 2.4, [60, 100, 140])}${bambooH(28, 152, 96.4, 3.2, [44, 84, 124])}${lash(33.2, 97.6)}${lash(146.6, 97.6)}`;
  // 바나나 화분: 줄기 끝마다 결이 찢어진 긴 잎(한쪽은 밝고 한쪽은 그늘), 엮은 바구니 화분
  const blade = (x0, y0, x1, y1, w, c, c2) => {
    const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy), nx = -dy / l * w, ny = dx / l * w, mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    const veins = [.2, .34, .48, .62, .76].map((t) => { const x = x0 + dx * t, y = y0 + dy * t; return `M${f(x)} ${f(y)}l${f(nx * .5 + dx * .07)} ${f(ny * .5 + dy * .07)}M${f(x)} ${f(y)}l${f(-nx * .5 + dx * .07)} ${f(-ny * .5 + dy * .07)}`; }).join('');
    return `${P(`M${x0} ${y0}Q${f(mx + nx)} ${f(my + ny)} ${x1} ${y1}L${f(mx)} ${f(my)}Z`, c)}${P(`M${x0} ${y0}Q${f(mx - nx)} ${f(my - ny)} ${x1} ${y1}L${f(mx)} ${f(my)}Z`, c2)}
      ${P(`M${x0} ${y0}Q${f(mx + nx)} ${f(my + ny)} ${x1} ${y1}Q${f(mx - nx)} ${f(my - ny)} ${x0} ${y0}Z`, c2)}${P(`M${x0} ${y0}Q${f(mx + nx)} ${f(my + ny)} ${x1} ${y1}Q${f(mx + nx * .1)} ${f(my + ny * .1)} ${x0} ${y0}Z`, c)}
      ${L(veins, '#2f6a2a', .35, op(.6))}${L(`M${x0} ${y0}L${x1} ${y1}`, '#c8e898', .5)}`;
  };
  const banana = `${L('M38.4 88C36 82 33 77 29.6 73.4M40 88C41 81 42.6 75 45 69.6M39.2 88C38.6 81 38 74 37 67', '#4c8a34', 1.1, ' stroke-linecap="round"')}
    ${blade(29.6, 73.4, 11.6, 70.6, 7.6, '#6abc52', '#4c9a3a')}${blade(37, 67, 30.6, 50.4, 7, '#5fae4a', '#3f8a32')}${blade(45, 69.6, 60.4, 55.6, 7.4, '#6abc52', '#4c9a3a')}
    ${P('M34.6 87.6H43.8L42.8 94.6H35.6Z', '#c8a064')}${L('M35 89.4h8.6M35.2 91.4h8.2M35.4 93.2h7.6', '#9a7038', .5)}${L('M36.6 87.8l.8 6.6M39.2 87.8v6.8M41.8 87.8l-.6 6.6', '#9a7038', .4)}`;
  const chair = `${bambooV(137.6, 82, 136.6, 3.6, [96, 118])}${bambooV(110.6, 113, 136.6, 3, [124])}${bambooH(108, 143, 109.8, 2.4, [120, 132])}${bambooH(108, 143, 112, 2.6, [116, 128])}
    ${bambooH(112, 139, 126, 1.8, [126])}${lash(139.4, 111.6)}${C(139.4, 82.2, 1.8, '#8a6428')}`;
  // 라탄 피콕 체어: 부채꼴 등받이, 모래시계 받침, 히비스커스 무늬 방석
  let weave = '';
  for (let i = 0; i <= 12; i++) { const a = Math.PI + (i / 12) * Math.PI, x = 206 + Math.cos(a) * 28, y = 104 + Math.sin(a) * 31; weave += `M206 103L${f(x)} ${f(y)}`; }
  for (const r of [.35, .55, .75, .92]) weave += `M${f(206 - 28 * r)} 104A${f(28 * r)} ${f(31 * r)} 0 0 1 ${f(206 + 28 * r)} 104`;
  const hib = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">${[0, 72, 144, 216, 288].map((a) => E(0, -1.4, 1, 1.5, '#f8e0a0', ` transform="rotate(${a})"`)).join('')}${C(0, 0, .5, '#e8503a')}</g>`;
  const peacock = `${E(206, 128.6, 22, 2, '#000', op(.2))}
    ${P('M178 104A28 31 0 0 1 234 104Z', '#c89a58')}${L(weave, '#8a6430', .7)}${P('M178 104A28 31 0 0 1 234 104Z', 'url(#rs-tropic-fan)')}${L('M178 104A28 31 0 0 1 234 104', '#9a6e34', 2.2)}
    ${P('M196 108H216L211 116.6L216 126.4H196L201 116.6Z', '#c89a58')}${L('M197.6 110.4H214.4M200 113.6H212M200 119.6H212M197.6 123.6H214.4M201 116.6H211', '#8a6430', .6)}${L('M196 126.4H216', '#9a6e34', 1.8)}
    ${P('M182 104.4C182 101.6 192 100.4 206 100.4C220 100.4 230 101.6 230 104.4C230 107.6 220 108.8 206 108.8C192 108.8 182 107.6 182 104.4Z', '#e0503a')}
    ${hib(190, 104.6, .9)}${hib(204, 103, .8)}${hib(219, 105, .9)}${hib(212, 107, .6)}${hib(197, 107.4, .6)}${L('M184 106.6Q206 110.6 228 106.6', '#a8301e', .8, op(.6))}`;
  const table = `${E(258, 135.6, 12, 1.4, '#000', op(.2))}${bambooV(247.4, 101.6, 135.6, 2.6, [118])}${bambooV(266.2, 101.6, 135.6, 2.6, [120])}${bambooV(256.8, 103, 134.6, 2.4, [116])}
    ${bambooH(249, 268, 124, 1.6, [258])}${E(258, 101.6, 14.6, 3, '#9a6e34')}${E(258, 101.2, 13.6, 2.5, '#c89a58')}${E(258, 101.2, 9, 1.6, 'none', ' stroke="#9a6e34" stroke-width=".5" stroke-dasharray="1 .6"')}${E(258, 101.2, 4.4, .8, 'none', ' stroke="#9a6e34" stroke-width=".5" stroke-dasharray="1 .6"')}`;
  // 코코넛 음료: 반 가른 야자 열매에 줄무늬 빨대와 종이 우산, 히비스커스 한 송이
  const coco = `<g class="table-mug">      ${P('M248.4 94.6C248.4 99 251 101.2 255 101.2C259 101.2 261.6 99 261.6 94.6Z', '#6e4422')}${L('M250 96.6l1.2 2.4M253 97.4l.6 2.6M256.4 97.4l-.4 2.6M259.6 96.6l-1 2.4', '#4a2c14', .45)}
      ${E(255, 94.6, 6.6, 1.5, '#f4eedc')}${E(255, 94.7, 5.2, 1, '#e8dcc0')}
      ${L('M256.2 94.6L259.8 84.6', '#f4f0e8', 1.1)}${L('M256.6 93.4l.5-1.4M257.6 90.6l.5-1.4M258.6 87.8l.5-1.4', '#e8503a', 1.1)}
      ${L('M252.6 94.4L250.6 87.2', '#c8a060', .5)}${P('M246.6 88.4Q250.4 84.6 254.6 88Q252.6 87.2 250.6 87.4Q248.6 87.4 246.6 88.4Z', '#f06a9a')}${L('M248.4 87.6L250.6 85.6M252.6 87.4L250.6 85.6', '#c8406a', .35)}
      ${hib(260.6, 94.2, .7)}</g>`;
  // 티키 횃불: 대나무 장대에 새긴 티키 얼굴, 꼭대기 심지 통
  const tiki = `${bambooV(283.6, 66, 137, 3.4, [84, 104, 122])}${E(285.3, 137, 5.6, 1.4, '#6a4a26')}
    <path d="M280.2 50.8H290.4L290 67H280.6Z" fill="url(#rs-tropic-tiki)"/>
    ${P('M280.6 54.6H290M280.6 63.4H290', 'none', ' stroke="#3a2210" stroke-width=".6"')}${P('M281.6 56.4H284.6V58.6H281.6ZM286 56.4H289V58.6H286Z', '#2a160a')}${C(283.1, 57.6, .5, '#e8c070')}${C(287.5, 57.6, .5, '#e8c070')}
    ${P('M282.4 60.2H288.2V62.4H282.4Z', '#2a160a')}${L('M283.4 60.2v2.2M284.6 60.2v2.2M285.8 60.2v2.2M287 60.2v2.2', '#e8d8b0', .4)}${P('M284.6 58.8h1.4l-.2 1.2h-1Z', '#5a3418')}
    ${P('M279.4 52.2L281.6 50.8M291.2 52.2L289 50.8', 'none', ' stroke="#5a3418" stroke-width=".8"')}${lash(285.3, 49.6)}
    ${P('M281.8 41.6H288.8L288 49.2H282.6Z', '#4a4a48')}${L('M282 43.4H288.6M282.2 47.4H288.2', '#2a2a28', .5)}${L('M285.3 41.6V39.8', '#2a1a10', .9)}`;
  const gecko = `<g transform="translate(300.6 44) rotate(-8)"${K('gecko')}>
      ${P('M0-6.4C1-6.4 1.6-5.4 1.4-4.2C1.2-2.4 1.2 0 1 2.6C.8 4.8-.8 4.8-1 2.6C-1.2 0-1.2-2.4-1.4-4.2C-1.6-5.4-1-6.4 0-6.4Z', '#7ab04a')}
      ${L('M0 4C.2 6.6-.8 8.6-2.4 9.6', '#7ab04a', 1, ' stroke-linecap="round"')}${L('M-1.2-2.6l-2.4-1.4M1.2-2.6l2.4-1.6M-1 1.6l-2.4 1.6M1 1.6l2.4 1.8', '#7ab04a', .7, ' stroke-linecap="round"')}
      <g fill="#7ab04a">${C(-3.6, -4, .5)}${C(3.6, -4.2, .5)}${C(-3.4, 3.2, .5)}${C(3.4, 3.4, .5)}</g><g fill="#1a2a10">${C(-.8, -5.2, .35)}${C(.8, -5.2, .35)}</g>${L('M0-3.6V2', '#c8e090', .5, op(.5) + ' stroke-dasharray=".6 .8"')}</g>`;
  // 줄무늬 해먹: 지붕 들보에서 밧줄로 매단다. 줄무늬는 모아 묶은 두 끝으로 모인다(누우면 몸무게만큼 처져 앞자락이 몸을 감싼다:
  // 그 앞자락은 캐릭터 위 #blanketOver에도 그린다)
  const OF = 'M316 90C327 98.6 336 104.6 346 105.4C356 106.2 370 105.6 380 103.6C386.4 101.4 389.8 97 392 92';
  const LIP = `${OF}Q356 166 316 90Z`;
  const COLS = ['#e8503a', '#f2a03a', '#f2d04a', '#3ab8a8', '#2f7ac8'];
  const bands = (c0, c1, n, cx) => Array.from({ length: n }, (_, i) => { const a = f(c0 - (c0 - c1) * i / n), b = f(c0 - (c0 - c1) * (i + 1) / n); return P(`M316 90Q${cx} ${a} 392 92Q${cx} ${b} 316 90Z`, COLS[i % 5]); }).join('');
  const hm = (inner, lip, cls) => `<g class="tr-${cls}"><path d="${inner}" fill="url(#rs-tropic-${cls})"/><path d="${inner}" fill="#000"${op(.22)}/><path d="${lip}" fill="url(#rs-tropic-${cls})"/>${L(lip.split('Q').slice(0, -1).join('Q').replace(/Z$/, ''), '#f4ecd8', 1.1)}</g>`;
  const hammock = `${L('M312.4 18C313 40 314.6 66 316 90M313.6 18C314.6 42 315.6 66 316.6 90M395.6 18C394.6 42 393.4 68 392 92M394.4 18C393.6 42 392.8 68 391.6 92', '#d8c28a', .6)}
    ${hm('M316 90Q354 100 392 92Q352 118 316 90Z', 'M316 90Q352 118 392 92Q353 132 316 90Z', 'hme')}
    ${hm('M316 90Q354 104 392 92C389.8 97 386.4 101.4 380 103.6C370 105.6 356 106.2 346 105.4C336 104.6 327 98.6 316 90Z', `${LIP}`, 'hmo')}
    <g fill="#c8a868">${E(315.8, 89.2, 1.8, 1.2)}${E(392.2, 91.2, 1.8, 1.2)}</g>${L('M314.6 90.4l-1 4.6M316 90.6l-.2 4.8M393.4 92.4l1 4.4M392 92.6l.2 4.6', '#e8d8a8', .5)}`;
  const props = `<defs>
    ${lg('fan', [[0, '#fff', .16], [.6, '#fff', 0], [1, '#000', .18]])}${lg('tiki', [[0, '#a8743e'], [.5, '#8a5a2a'], [1, '#5a3418']], 'x2="1" y2="0"')}
    <pattern id="rs-tropic-hme" width="400" height="230" patternUnits="userSpaceOnUse">${bands(134, 98, 6, 352.6)}</pattern>
    <pattern id="rs-tropic-hmo" width="400" height="230" patternUnits="userSpaceOnUse">${bands(168, 102, 10, 355)}</pattern>
  </defs>${desk}${banana}${chair}${peacock}${table}${coco}${tiki}${hammock}${gecko}
    <path class="tr-dim" fill-rule="evenodd" d="M0 0H400V230H0Z${OPEN}"/><rect class="tr-warm" x="0" y="0" width="400" height="230"/>`;

  // ---------- 빛: 티키 횃불 불꽃 ----------
  const glow = `<defs>${rg('halo', `${U} cx="285.3" cy="38" r="34"`, [[0, '#ffb04a', .38], [.5, '#ff9a3a', .12], [1, '#ff9a3a', 0]])}${rg('core', '', [[0, '#fff2c0'], [.5, '#ffc860', .8], [1, '#ff8a2a', 0]])}</defs>
    <g class="tr-lit">${C(285.3, 38, 34, 'url(#rs-tropic-halo)')}
      <g class="tr-tflame">${C(285.3, 37.6, 5.4, 'url(#rs-tropic-core)')}${P('M282.6 41.8C281.8 38.4 283.6 36 285.3 31.6C287.2 36 288.8 38.4 288 41.8Z', '#ff9a3a')}${P('M283.8 41.8C283.4 39.4 284.4 37.6 285.3 35.2C286.4 37.6 287.2 39.4 286.8 41.8Z', '#ffe08a')}</g>
      ${P('M281.8 41.6H288.8L288 43H282.6Z', '#4a4a48')}</g>`;

  // 시간대별 채움색 [낮, 해질녘, 밤]
  const TONE = { odd: ['#b88a48', '#b0703e', '#4a3420'], thb: ['#8a6a2e', '#7a5428', '#3a2a16'], thf: ['#c8a050', '#c08a48', '#6a5430'], sea: ['url(#rs-tropic-sea)', 'url(#rs-tropic-sea-k)', 'url(#rs-tropic-sea-n)'],
    sky: ['url(#rs-tropic-sky)', 'url(#rs-tropic-sky-k)', 'url(#rs-tropic-sky-n)'], far: ['#5a9a6a', '#4a3048', '#0c1428'], sand: ['#f4e4c0', '#e8b088', '#3a4058'],
    palm: ['#3f8a3a', '#2a1a24', '#0a1020'], 'palm-t': ['#8a6a44', '#2a1a24', '#0a1020'], nut: ['#6a4a22', '#2a1a24', '#0a1020'], grain: ['none', 'none', 'none'] };
  const LINE = { strand: ['#9a7a3a', '#8a6230', '#4a3a20'], foam: ['#fff', '#ffe0c8', '#8ea0c8'], fl: ['#9a7448', '#946840', '#4a3826'], grain: ['#e8d0a0', '#e0b888', '#7a6448'],
    glk: ['none', '#ffe2a0', 'none'], gln: ['none', 'none', '#e8ecff'] };
  const tone = (map, prop) => Object.entries(map).map(([k, [d, e, n]]) => `${R} .tr-${k} { ${prop}: ${d}; } ${R}.sky-dusk .tr-${k} { ${prop}: ${e}; } ${R}.sky-night .tr-${k} { ${prop}: ${n}; }`).join('\n  ');
  const css = `
  ${R}[id] { --wall: #d9b36e; --wall-line: #8a6428; --floor: #c8a06a; --floor-line: #9a7448; --wood: #b98a4a; --wood-dark: #8a6428; --metal: #6a4a26; --frame: #9a6e34; --sky: #9ad4ee;
    --sheet: #f4ecd8; --pillow: #f4ecd8; --blanket: #e8503a; --blanket-dark: #a8301e; --mug: #6e4422; --lamp: #ffa84a; --shade: #c89a58; --screen: #1c2433; --laptop: #c9c2b2;
    --rug: #cfa968; --rug-line: #b8924e; --arm: #c89a58; --arm-dark: #9a6e34; --cushion: #e0503a; }
  ${R}[id].sky-dusk { --wall: #d8a064; --floor: #c08a58; --floor-line: #946840; }
  ${R}[id].sky-night, ${R}[id].night { --wall: #7a5e40; --wall-line: #4a3620; --floor: #6e5440; --floor-line: #4a3826; --cushion: #a83a2c; }
  ${R} .floor-line, ${R} .rug, ${R} .rug-line, ${R} .poster, ${R} .poster-sky, ${R} .hill1, ${R} .hill2, ${R} .win-bar, ${R} .frame, ${R} .sky, ${R} .sun, ${R} .cloud, ${R} .moon, ${R} .moon-cut, ${R} .star,
  ${R} .shade, ${R} .metal, ${R} .book1, ${R} .book2, ${R} .book3, ${R} .book4, ${R} .pot, ${R} .leaf, ${R} #scene > .table-mug, ${R} .arm, ${R} .arm-dark, ${R} .pillow, ${R} .sheet, ${R} #scene .blanket, ${R} #scene .fold,
  ${[14, 28, 52, 108, 245, 300, 388].map((x) => `${R} rect.wood[x="${x}"]`).join(', ')},
  ${[32, 144, 40, 137, 111, 179, 229, 256, 250, 300, 389].map((x) => `${R} rect.wood-dark[x="${x}"]`).join(', ')} { display: none; }
  ${R} #blanketOver .blanket { d: path("${LIP}"); fill: url(#rs-tropic-hmo); } ${R}.night #blanketOver .blanket { filter: brightness(.72); }
  ${R} #blanketOver .fold { d: path("${OF}"); stroke: #b8b0a0; stroke-width: 1.1; }
  /* 해먹은 누가 누워 있을 때(#blanketOver가 보일 때) 처진다 */
  ${R} .tr-hmo, ${R}:has(#blanketOver:not([style*="none"])) .tr-hme { display: none; } ${R}:has(#blanketOver:not([style*="none"])) .tr-hmo { display: inline; }
  ${tone(TONE, 'fill')}
  ${tone(LINE, 'stroke')}
  ${R} .tr-dk, ${R} .tr-dn, ${R} .tr-blind, ${R} .tr-gecko, ${R}.sky-dusk .tr-dd, ${R}.sky-night .tr-dd { display: none; }
  ${R}.sky-dusk .tr-dk, ${R}.sky-night .tr-dn, ${R}.sky-night .tr-gecko, ${R}.night .tr-blind { display: inline; } ${R}.night .tr-rolled { display: none; }
  ${R}.sky-night .tr-foam { opacity: .5; }
  ${R} .tr-dim { fill: #0a1028; opacity: 0; } ${R}.sky-night .tr-dim { opacity: .24; } ${R}.night .tr-dim { opacity: .14; }
  ${R} .tr-warm { fill: #ff8a3a; opacity: 0; pointer-events: none; } ${R}.sky-dusk .tr-warm { opacity: .08; }
  ${R} #lampGlow { opacity: 0; } ${R}.sky-dusk #lampGlow { opacity: .5; } ${R}.sky-night #lampGlow { opacity: .85; } ${R}.night #lampGlow { opacity: .35; }
  ${R} .tr-lit { display: none; } ${R}.sky-dusk .tr-lit, ${R}.sky-night .tr-lit { display: inline; } ${R}.night .tr-lit { opacity: .6; } ${R}.night .tr-tflame { scale: .7; }
  ${R} .tr-tflame, ${R} .tr-flame { transform-box: fill-box; transform-origin: 50% 85%; animation: rs-tropic-flick 1.6s ease-in-out infinite; } ${R} .tr-f2 { animation-delay: -.7s; }
  ${R} .tr-bio { animation: rs-tropic-bio 5.4s ease-in-out infinite; }
  ${R} .tr-glk, ${R} .tr-gln { animation: rs-tropic-tw 2.6s ease-in-out infinite; }
  ${R} .tr-tw { animation: rs-tropic-tw 3.4s ease-in-out infinite; } ${R} .tr-tw:nth-child(8n+3) { animation-delay: -1.6s; }
  ${R} .tr-sail { animation: rs-tropic-sail 7s ease-in-out infinite alternate; } ${R} .tr-gull { animation: rs-tropic-gull 16s ease-in-out infinite alternate; }
  ${R} .tr-palm { transform-box: fill-box; transform-origin: 30% 20%; animation: rs-tropic-sway 5.4s ease-in-out infinite alternate; }
  @keyframes rs-tropic-flick { 0%, 100% { transform: scale(1, 1); } 30% { transform: scale(.9, 1.12); } 60% { transform: scale(1.08, .92); } 80% { transform: scale(.96, 1.05); } }
  @keyframes rs-tropic-bio { 0%, 100% { opacity: .15; } 45% { opacity: .9; } 70% { opacity: .4; } }
  @keyframes rs-tropic-tw { 50% { opacity: .35; } }
  @keyframes rs-tropic-sail { from { transform: translate(0, 0); } to { transform: translate(2px, .3px); } }
  @keyframes rs-tropic-gull { from { transform: translate(0, 0); } to { transform: translate(14px, -2px); } }
  @keyframes rs-tropic-sway { from { transform: rotate(-2deg); } to { transform: rotate(2.4deg); } }`;

  (window.MT_ROOMS = window.MT_ROOMS || {})['tropic'] = { css, wall, view, floor, props, glow };
})();
