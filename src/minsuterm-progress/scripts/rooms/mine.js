'use strict';
// 방 스타일: 수정 동굴 광산 — 수정이 은은히 빛나는 갱도 속 방 (MinsuTerm 진행도, 꾸미기 → 진행도 → 방 스타일)
// 땅속이라 해가 직접 들지 않는다. 천장 바위의 작은 틈(채광 구멍)이 시간을 알린다: 낮엔 하얀 빛기둥이 바닥까지 내려와
// 먼지가 떠다니고, 해질녘엔 빛기둥이 주황으로 길게 기울며, 밤엔 틈으로 별이 보이고 천장의 반딧불이 애벌레(글로웜)가
// 반짝이며 수정과 버섯이 더 밝게 빛난다. 벽 틈 너머 수정 동굴에도 같은 빛이 든다. 잘 때는 광산 랜턴을 줄인다.
(() => {
  const R = '#room[data-room="mine"]';
  const f = (n) => +n.toFixed(1);
  // 짧은 SVG 도우미 (m은 덧붙일 속성)
  const A = (k, v) => (v == null || v === '' || v === 0 ? '' : ` ${k}="${v}"`);
  const Rc = (x, y, w, h, fl, rx, m = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}"${A('rx', rx)}${A('fill', fl)}${m}/>`;
  const Ci = (cx, cy, r, fl, m = '') => `<circle cx="${cx}" cy="${cy}" r="${r}"${A('fill', fl)}${m}/>`;
  const El = (cx, cy, rx, ry, fl, m = '') => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"${A('fill', fl)}${m}/>`;
  const Pa = (d, fl, m = '') => `<path d="${d}"${A('fill', fl)}${m}/>`;
  const Sk = (d, s, w, m = '') => `<path d="${d}" stroke="${s}" stroke-width="${w}"${m}/>`;
  const Ln = (d, s, w, m = '') => Sk(d, s, w, ` fill="none"${m}`);
  let seed = 61;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const stops = (st) => st.map(([o, c, op]) => `<stop offset="${o}" stop-color="${c}"${op == null ? '' : ` stop-opacity="${op}"`}/>`).join('');
  const lg = (id, st, a = 'x2="0" y2="1"') => `<linearGradient id="rs-mine-${id}" ${a}>${stops(st)}</linearGradient>`;
  const rg = (id, st, a = '') => `<radialGradient id="rs-mine-${id}" ${a}>${stops(st)}</radialGradient>`;
  const soft = (id, c, o) => rg(id, [[0, c, o], [.2, c, o * .62], [.45, c, o * .25], [.75, c, o * .06], [1, c, 0]]);
  // 둥근 덩어리(캣멀롬 → 베지어)
  const smooth = (pts) => {
    let d = `M${pts[0][0]} ${pts[0][1]}`;
    for (let i = 0; i < pts.length; i++) {
      const p0 = pts[(i - 1 + pts.length) % pts.length], p1 = pts[i], p2 = pts[(i + 1) % pts.length], p3 = pts[(i + 2) % pts.length];
      d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${p2[0]} ${p2[1]}`;
    }
    return d + 'Z';
  };
  const blob = (cx, cy, rx, ry, k = 7, j = .22) => smooth(Array.from({ length: k }, (_, i) => { const a = (i / k) * Math.PI * 2, w = 1 - j + rnd() * j * 2; return [f(cx + rx * w * Math.cos(a)), f(cy + ry * w * Math.sin(a))]; }));
  // 수정 기둥: 밑동 (x, y)에서 길이 h, 폭 w, 기울기 r. 왼쪽 면은 밝게, 오른쪽 면은 어둡게
  const xtal = (x, y, h, w, r, c) => `<g transform="translate(${x} ${y}) rotate(${r})">${Pa(`M${-w / 2} 0V${f(-h)}L0 ${f(-h - w * .9)}L${w / 2} ${f(-h)}V0Z`, 0, ` class="mi-${c}"`)}${Pa(`M${-w / 2} 0V${f(-h)}L0 ${f(-h - w * .9)}V0Z`, 0, ` class="mi-${c}l"`)}${Pa(`M${f(w * .18)} 0V${f(-h + 1)}`, 0, ` class="mi-${c}e"`)}</g>`;

  // 바위 벽: 두세 겹의 지층 띠와 그늘진 바위 덩어리, 잔금. 벽 틈(창) 뒤는 건너뛴다
  let lumps = ['', ''], lumpSh = '', lumpHi = '', cracks = '';
  for (let i = 0; i < 34; i++) {
    const x = rnd() * 400, y = 14 + rnd() * 96, rx = 7 + rnd() * 13, ry = 5 + rnd() * 8;
    if (x > 166 && x < 244 && y < 72) continue;
    const s0 = seed;
    lumpSh += blob(f(x + 1.2), f(y + 1.4), rx, ry);
    seed = s0; lumpHi += blob(f(x - .8), f(y - .9), rx, ry);
    seed = s0; lumps[i % 2] += blob(f(x), f(y), rx, ry);
  }
  for (let i = 0; i < 22; i++) {
    let x = rnd() * 400, y = 16 + rnd() * 92;
    if (x > 166 && x < 244 && y < 72) continue;
    cracks += `M${f(x)} ${f(y)}`;
    for (let k = 0; k < 3; k++) { x += 2 + rnd() * 4; y += (rnd() - .4) * 4; cracks += `L${f(x)} ${f(y)}`; }
  }
  const strata = [[30, 3.5], [58, 4], [88, 3]].map(([y0, a], i) => {
    let d = `M0 ${y0}`;
    for (let x = 20; x <= 420; x += 20) d += `Q${x - 10} ${f(y0 + (rnd() - .5) * a * 2)} ${x} ${f(y0 + Math.sin(x / 37 + i) * a)}`;
    return `${Pa(`${d}V116H0Z`, 0, ` class="mi-st${i}"`)}`;
  }).join('');
  // 천장 반딧불이 애벌레: 실에 매달린 작은 빛
  const WORMS = Array.from({ length: 24 }, () => [f(20 + rnd() * 360), f(10 + rnd() * 9), f(1.5 + rnd() * 4)]).filter(([x]) => x < 290 || x > 335);

  const defs = `<defs>
  ${lg('ao', [[0, '#08060c', .55], [1, '#08060c', 0]])}${lg('cave', [[0, '#0c1c2a'], [1, '#173547']])}${lg('steel', [[0, '#6e757e'], [.5, '#59606a'], [1, '#41474f']])}
  ${lg('beam', [[0, '#fff6d8', .5], [.7, '#fff6d8', .12], [1, '#fff6d8', 0]])}${lg('beamk', [[0, '#ff9840', .55], [.7, '#ff9840', .16], [1, '#ff9840', 0]])}
  ${lg('gshaft', [[0, '#e8fbff', .55], [1, '#e8fbff', 0]])}${lg('gshaftk', [[0, '#ffb878', .5], [1, '#ffb878', 0]])}
  ${lg('sd', [[0, '#9cc8ec'], [1, '#d4e8f4']])}${lg('sk', [[0, '#c86a5a'], [1, '#f6b878']])}${lg('sn', [[0, '#0c1430'], [1, '#1e2a52']])}
  ${soft('cy', '#7fe8ff', .6)}${soft('vi', '#c49cff', .55)}${soft('lamp', '#ffc070', .6)}${soft('pool', '#fff2c8', .5)}${soft('poolk', '#ff9a50', .5)}${soft('mush', '#7dffcf', .55)}
  <pattern id="rs-mine-straw" width="5" height="1.8" patternUnits="userSpaceOnUse"><rect width="5" height="1.8" fill="#c9a659"/>${Sk('M0 1.4H5', '#a8863e', .55)}${Sk('M2.5 0V1.4', '#b8964a', .35)}</pattern>
  <pattern id="rs-mine-ticking" width="3" height="3" patternUnits="userSpaceOnUse"><rect width="3" height="3" fill="#efe6d4"/>${Sk('M.75 0V3', '#b8463a', .6)}</pattern>
  <pattern id="rs-mine-cart" x="300" y="101" width="100" height="40" patternUnits="userSpaceOnUse">
  <rect width="100" height="40" fill="url(#rs-mine-steel)"/>${Rc(0, 3, 100, 3.4, '#3a3f46')}${Rc(0, 3, 100, .7, '#9aa2ac', 0, ' opacity=".6"')}
  ${Sk('M22 6.4V34M50 6.4V34M78 6.4V34', '#4a5058', 2.2)}${Sk('M21.4 6.4V34M49.4 6.4V34M77.4 6.4V34', '#8a929c', .5)}
  <g fill="#2e3238">${[8, 15, 29, 36, 43, 57, 64, 71, 85, 92].map((x) => `${Ci(x, 8.6, .55)}`).join('')}</g>
  ${Rc(35, 15, 30, 7, '#8a3a2a', 1, ' opacity=".85"')}${Pa('M47 18.5l3-2.6 3 2.6-3 2.6z', '#e8d6a8')}
  ${Ln('M8 26Q30 30 60 25', '#7a4a2e', 1.6, ' opacity=".35"')}
  </pattern>
  </defs>`;

  // 버팀목(갱목): 양쪽 기둥과 짧은 들보, 빗장
  const timber = `<g class="mi-wood">${Rc(1, 2, 8, 114)}${Rc(391, 2, 8, 114)}${Rc(0, 0, 64, 7.4)}${Rc(330, 0, 70, 7.4)}
  ${Pa('M9 30L34 7.4H40L9 36ZM391 30L366 7.4H360L391 36Z')}</g>
  <g fill="#000" opacity=".22">${Rc(7, 7.4, 2, 108.6)}${Rc(397, 7.4, 2, 108.6)}${Rc(0, 6.2, 64, 1.2)}${Rc(330, 6.2, 70, 1.2)}</g>
  <g fill="#fff" opacity=".08">${Rc(1, 2, 1.4, 114)}${Rc(391, 2, 1.4, 114)}</g>
  ${Ln('M4 40q1.4 2 0 4M5 76q-1.4 2 0 4M394 50q1.4 2 0 4M395 88q-1.4 2 0 4M20 3.4q2 1.2 4 0M356 3.4q2 1.2 4 0', '#3a2416', .6)}
  <g fill="#8a8f96">${[[5, 8], [395, 8], [5, 112], [395, 112]].map(([x, y]) => `${Ci(x, y, .8)}`).join('')}</g>`;
  // 천장: 바위 끝, 종유석, 채광 구멍(시간마다 하늘색), 매달린 수정
  const ceiling = `<path class="mi-ceil" d="M0 0H400V10${Array.from({ length: 20 }, (_, i) => { const x = 400 - (i + 1) * 20; return `Q${x + 10} ${f(13 + rnd() * 5)} ${x} ${f(9 + rnd() * 3)}`; }).join('')}Z"/>
  <path class="mi-ceil" d="${[[76, 10, 2.6, 7], [92, 11, 1.6, 4], [262, 10, 2.2, 6], [286, 11, 1.4, 3.6], [318, 10, 2.4, 6.4], [52, 11, 1.4, 4]].map(([x, y, w, h]) => `M${x - w} ${y}Q${x} ${y + h * 1.4} ${x + w} ${y}Z`).join('')}"/>
  ${Pa('M140.6 0Q143 6.4 148.6 7.2Q155 7.8 160 4.2Q162.4 2 162.6 0Z', 0, ' class="mi-hole"')}${Ln('M140.6 0Q143 6.4 148.6 7.2Q155 7.8 160 4.2Q162.4 2 162.6 0', '#1a1420', .8)}
  <g class="mi-nite">${Ci(150, 3, .45, '#fff')}${Ci(156.4, 2.2, .35, '#fff', ' class="mi-tw"')}</g>
  <g>${xtal(104, 10, 8, 3.4, 172, 'c')}${xtal(109, 10, 12, 4, 184, 'c')}${xtal(114.4, 10, 6.6, 3, 196, 'v')}${xtal(240, 9, 7, 3, 168, 'v')}${xtal(245, 9, 10, 3.6, 182, 'c')}${xtal(250, 9, 5.6, 2.6, 198, 'c')}</g>`;
  // 벽 수정 덩이 (왼쪽 아래 구석, 오른쪽 기둥 옆)
  const wallXtals = `${xtal(14, 116, 8, 4, -24, 'v')}${xtal(19, 116, 13, 5, -8, 'c')}${xtal(25, 116, 9, 4, 10, 'c')}${xtal(30, 116, 5, 3, 26, 'v')}
  ${xtal(380, 60, 5, 2.6, -30, 'c')}${xtal(384, 61, 8, 3.2, -12, 'v')}${xtal(388.4, 61.4, 5, 2.4, 14, 'c')}`;
  // 광석 선반: 바위에 박은 쇠못 위 널, 자수정 정동, 금덩이, 공작석, 반짝이 병, 석탄, 석영
  const shelf = `${Sk('M18 48.4L15 52.6M62 48.4L65 52.6', '#5a5e64', 1.4, ' stroke-linecap="round"')}
  ${Pa('M15.4 45.6Q15 37.6 21.6 36.6Q28 37.6 27.6 45.6Z', '#4a4652')}${Pa('M17.2 45.6Q17 39.6 21.6 38.8Q26.2 39.6 26 45.6Z', '#6a3f9a')}
  ${Pa('M18.4 45.6L19.4 41.4L20.4 45.6M20.6 45.6L21.6 40.4L22.6 45.6M22.8 45.6L23.8 41.8L24.8 45.6', '#c9a6ff')}${Sk('M17.4 45.6H26', '#e8dcff', .4)}
  ${Pa('M29.4 45.6Q29 42.6 31 42Q32.4 40.6 34 42Q35.8 42.8 35.2 45.6Z', '#e2b33a')}${Ln('M30.4 43.4Q31.2 42.4 32.2 42.6', '#fff1b0', .5)}${Ci(36.8, 44.9, .9, '#d9a830')}
  ${Pa('M38.4 45.6Q37.8 41.2 41 40.6Q44.6 40.6 44.6 45.6Z', '#2f8a62')}${Ln('M39.4 44.4Q40.6 42.6 43 42.4M39.6 43Q41 41.6 42.6 41.6', '#6fd6a0', .45)}
  ${Rc(46.4, 39.4, 4.6, 6.2, '#cfe6e8', 1, ' opacity=".55"')}${Rc(46.8, 41.6, 3.8, 3.8, '#e8c860', .8, ' opacity=".8"')}${Rc(46.2, 38.4, 5, 1.4, '#7a5a3a', .4)}
  ${Pa('M52.6 45.6Q52.4 42.8 54.6 42.4Q57.2 42.6 57.4 45.6Z', '#1e1c22')}${Sk('M53.6 43.6L54.8 43', '#5a5862', .4)}
  ${xtal(60.2, 45.6, 4, 2, -14, 'q')}${xtal(62.6, 45.6, 6, 2.4, 2, 'q')}${xtal(65, 45.6, 3.4, 1.8, 18, 'q')}
  ${Pa('M12.6 45.6H67.6L67 48.6H13.2Z', '#6a4a30')}${Sk('M12.6 45.6H67.6', '#9a744e', .6)}${Sk('M13 50H67', '#08060c', 2.4, ' opacity=".25"')}`;
  // 표지판 (액자 자리): 엇갈린 곡괭이와 갱도 번호
  const pick = (r) => `<g transform="rotate(${r} 94 33)">${Rc(93.3, 22.4, 1.4, 20.6, '#c08a56', .6)}${Pa('M88.4 25.4Q94 21.2 99.6 25.4L99 26.2Q94 23.2 89 26.2Z', '#c8d0d8')}${Rc(92.8, 22, 2.4, 2.8, '#5e646c', .5)}</g>`;
  const sign = `${Ln('M94 14.6L84 21M94 14.6L104 21', '#c9a66a', .5)}${Ci(94, 14.4, .9, '#8a8f96')}
  ${Pa('M79.6 21.4H108.4L109 44.6H79Z', '#7a5434')}${Sk('M79.6 29H108.6M79.4 37H108.8', '#5a3a22', .6)}${Ln('M79.6 21.4H108.4L109 44.6H79Z', '#4a2e1a', .9)}
  ${pick(-40)}${pick(40)}
  ${Rc(87, 46.4, 14, 6.2, '#2e3238', .6)}<text x="94" y="51.2" fill="#f0e0b0" font-size="4.4" font-family="ui-monospace, Consolas, monospace" font-weight="700" text-anchor="middle">B-3</text>
  ${Sk('M90.4 44.6V46.6M97.6 44.6V46.6', '#8a8f96', .4)}`;
  // 벽에 기댄 곡괭이와 삽 (왼쪽 버팀목 옆)
  const tools = `${Sk('M15.6 115.6L22.4 72', '#7a5030', 1.5, ' stroke-linecap="round"')}${Pa('M14.6 75.6Q21.6 69.6 30.4 72.6L30 73.8Q22 71.4 15.4 76.8Z', '#8a929c')}
  ${Sk('M27 115.8L26.4 84', '#8a5a34', 1.4)}${Ln('M24.2 84.6H28.6M24.6 82.6Q26.4 79.6 28.2 82.6', '#5a3a22', .9)}${Pa('M23.6 98Q26.2 94 29 98L28.6 104Q26.2 107 24 104Z', '#7a8088', ' transform="rotate(180 26.3 100.5) translate(0 -14)"')}`;

  // 박쥐: 낮엔 천장에 거꾸로 매달려 자고, 해질녘엔 채광 구멍으로 날아 나가며, 밤엔 사냥하러 나가 없다
  const BAT = 'M-4.6 -2.8Q-2.6 -.6 -.8 -.6L-.5 -1.4L0 -.8L.5 -1.4L.8 -.6Q2.6 -.6 4.6 -2.8Q3.4 .6 1.8 1.4Q.8 .8 0 1.8Q-.8 .8 -1.8 1.4Q-3.4 .6 -4.6 -2.8Z';
  const bats = `<g class="mi-bats" fill="#463c54">${[[137.2, 8.8, 1], [166.2, 8, -1]].map(([x, y, k]) => `<g transform="translate(${x} ${y}) scale(${1.45 * k} 1.45)">${Sk('M0 0v1.2', '#463c54', .4)}`
    + '<path d="M-1.5 1.4Q0 .8 1.5 1.4L1.2 5.2Q0 6.4 -1.2 5.2Z"/><path d="M1.5 1.4L1.2 5.2Q.6 5.8 0 6" stroke="#8a7e9c" stroke-width=".35" fill="none"/><path d="M-1 5.6l-.3 1.1.9-.5ZM1 5.6l.3 1.1-.9-.5Z"/><path d="M-.9 2.2Q-1.6 3.6 -.8 4.9M.9 2.2Q1.6 3.6 .8 4.9" stroke="#251e2c" stroke-width=".3" fill="none"/></g>').join('')}</g>`;
  const flyers = `<g class="mi-fly" fill="#1a1420">${[0, 1, 2].map((i) => `<g class="mi-bat mi-bat${i}">${Pa(BAT, 0, ' class="mi-wing"')}</g>`).join('')}</g>`;
  const wall = `${defs}
  ${strata}${Pa(lumpSh, 0, ' class="mi-lsh"')}${Pa(lumpHi, 0, ' class="mi-lhi"')}${Pa(lumps[0], 0, ' class="mi-lump"')}${Pa(lumps[1], 0, ' class="mi-lump2"')}${Pa(cracks, 0, ' class="mi-crack"')}
  ${Rc(0, 0, 400, 116, 'url(#rs-mine-ao)', 0, ' opacity=".8" transform="matrix(1 0 0 .3 0 8)"')}
  ${Pa('M0 112C60 110 120 113.6 200 111.4S340 113 400 111.6V116H0Z', 0, ' class="mi-sill"')}
  ${timber}${ceiling}${wallXtals}${shelf}${sign}${tools}
  ${bats}
  <g class="mi-worm">${WORMS.map(([x, y, h]) => `${Sk(`M${x} ${f(y - h)}V${y}`, '#9adbd0', .18, ' opacity=".5"')}`).join('')}</g>`;

  // 창(벽 틈): 너머 수정 동굴. 위쪽 틈으로 시간마다 다른 빛이 들고, 아래엔 고인 물이 수정을 비춘다
  const CRACK = 'M181 64L176.6 54L179.4 42.6L175.6 31L182.6 20.4L191 15.6L200.4 18L209.6 12.6L219.6 16.4L228.4 22.8L234.6 33.6L231.6 45L236 55L230.4 64Z';
  const view = `<defs><clipPath id="rs-mine-crack">${Pa(CRACK)}</clipPath></defs>
  <g clip-path="url(#rs-mine-crack)">
  ${Rc(174, 10, 64, 56, 'url(#rs-mine-cave)')}
  ${Pa('M174 10H238V24Q226 30 214 22Q206 16 198 23Q188 30 174 24Z', '#081420')}
  ${Rc(211, 10, 7, 4, 0, 0, ' class="mi-gsky"')}
  ${Pa('M211.4 10H217.4L226 60H200Z', 0, ' class="mi-gsh"')}
  ${Pa('M174 58Q205 54 238 58V66H174Z', '#0a1824')}${El(207, 60.6, 20, 2.6, 0, ' class="mi-pool"')}
  ${xtal(186, 59, 13, 5, -14, 'c')}${xtal(192, 59, 19, 6, -3, 'c')}${xtal(198, 59.4, 9, 4, 12, 'v')}${xtal(214, 59.6, 15, 5.4, -8, 'v')}${xtal(220.4, 59.6, 22, 6.4, 4, 'c')}${xtal(227, 59, 11, 4, 18, 'c')}
  ${xtal(190, 23, 6, 3, 160, 'v')}${xtal(205, 22, 7, 3, 186, 'c')}${xtal(226, 26, 5, 2.6, 196, 'c')}
  <g class="mi-gglow"><g class="mi-br">${Ci(192, 44, 16, 'url(#rs-mine-cy)')}${Ci(217, 42, 15, 'url(#rs-mine-vi)')}${Ci(221, 36, 14, 'url(#rs-mine-cy)')}</g></g>
  ${Sk('M190 61.4h6M214 61.8h9M200 62.4h3', '#bdf4ff', .5, ' opacity=".5"')}
  </g>
  ${Ln(CRACK, '#1a1420', 2.6, ' stroke-linejoin="round"')}${Ln('M181 64L176.6 54L179.4 42.6L175.6 31L182.6 20.4', '#5a4f6a', .8, ' stroke-linejoin="round"')}
  ${Pa('M178 64.6Q205 61.4 233 64.6L234 67Q205 64.6 177 67Z', '#4a4058')}`;

  // 바닥: 다진 흙과 자갈, 레일과 침목, 짚 매트(술 달린 타원)
  const PEB = Array.from({ length: 48 }, () => { const y = 124 + rnd() ** 1.4 * 104; return [f(rnd() * 400), f(y), f(.5 + (y - 120) * .016 + rnd() * .6)]; }).filter(([x, y]) => !(y > 145 && y < 187 && Math.abs(x - 200) < 158));
  const FR = Array.from({ length: 64 }, (_, i) => { const a = (i / 64) * Math.PI * 2, x = 200 + 150 * Math.cos(a), y = 166 + 16.4 * Math.sin(a); return `M${f(x)} ${f(y)}l${f(Math.cos(a) * 2.6)} ${f(Math.sin(a) * 1.2 + .4)}`; }).join('');
  const floor = `
  ${Pa('M0 120H400V134Q300 130 200 133Q100 136 0 131Z', 0, ' class="mi-dirt"')}${Rc(0, 120, 400, 8, 'url(#rs-mine-ao)')}
  ${Pa(`${blob(70, 200, 46, 8)}${blob(330, 214, 54, 9)}${blob(260, 194, 30, 5)}`, 0, ' class="mi-dirt2"')}
  <g class="mi-peb">${PEB.map(([x, y, r]) => `${El(x, y, f(r * 1.6), r)}`).join('')}</g>
  ${Ln('M24 150l8 3 6-1M352 156l7 3 9-2M120 210l10 4 7-2M290 222l9-3', '#2a2228', .6)}
  <g fill="#000" opacity=".25">${El(90, 136, 62, 2.6)}${El(206, 129, 32, 2.4)}${El(258, 136, 13, 1.8)}${El(125, 137, 18, 1.8)}${El(285, 138.4, 8, 1.4)}</g>
  <g fill="#4a3424">${Array.from({ length: 10 }, (_, i) => `${Pa(`M${296 + i * 11} 135.6H${303 + i * 11}L${304.4 + i * 11} 143H${294.6 + i * 11}Z`)}`).join('')}</g>
  ${Sk('M294 137.4H400M294 141.6H400', '#2a2c30', 1.6)}${Sk('M294 136.9H400M294 141.1H400', '#9aa0a8', .5)}
  ${Rc(290, 132.6, 5, 10, '#5a3a22', .8)}${Rc(288.6, 134, 7.8, 2, '#7a5030')}
  ${El(200, 166.6, 152, 17.2, '#8a6a34')}${El(200, 166, 150, 16.4, 'url(#rs-mine-straw)')}
  ${El(200, 166, 138, 14.6, 'none', ' stroke="#9a7a3a" stroke-width=".8"')}${El(200, 166, 132, 13.8, 'none', ' stroke="#7a3a2a" stroke-width=".6" stroke-dasharray="2 1.4"')}
  ${Sk(FR, '#b8964a', .7)}`;

  // 소품: 빛나는 버섯, 돌과 망치, 나무 상자 의자 둘(자루 방석), 술통 탁자와 양철 컵, 버팀목에 건 광산 랜턴, 광차 침대
  const MUSH = [[36.4, 88.8, 2.6, 'a'], [40.6, 86.6, 3.4, 'b'], [44.6, 89.4, 2, 'a'], [38.6, 90.2, 1.6, 'b']];
  const mush = `${Pa('M33.6 94.6L34.4 90.2H45.6L46.4 94.6Z', '#7a8088')}${Sk('M33.4 90.4H46.6', '#a8aeb6', .9)}${Sk('M34 92.6H46', '#5e646c', .4)}
  ${MUSH.map(([x, y, r, k]) => `${Rc(f(x - r * .18), y, f(r * .36), f(92 - y), '#e8e2d0')}${Pa(`M${f(x - r)} ${y}Q${f(x - r)} ${f(y - r * 1.1)} ${x} ${f(y - r * 1.1)}Q${f(x + r)} ${f(y - r * 1.1)} ${f(x + r)} ${y}Z`, 0, ` class="mi-cap mi-${k}"`)}`
      + `${Ci(f(x - r * .35), f(y - r * .6), f(r * .16), '#fff', ' opacity=".7"')}`).join('')}`;
  const desk = `${Sk('M28 96.8H152', '#4a3020', .4)}${Sk('M60 94.5v5M100 94.5v5', '#4a3020', .4)}
  ${Pa('M51 94.6Q50.6 91.4 53.4 91Q56.4 91 56.8 94.6Z', '#6a6474')}${Sk('M52 92.6L53 91.8M54.6 92.2L55.4 93', '#c49cff', .6)}
  ${Sk('M59 94.3L67.6 92.8', '#7a5030', .9, ' stroke-linecap="round"')}${Rc(65.4, 91.4, 3.6, 2.2, '#5e646c', .4, ' transform="rotate(-10 67.2 92.5)"')}`;
  const crate = (x0, y0, x1, y1, k) => `${Rc(x0, y0, f(x1 - x0), f(y1 - y0), '#8a6038')}
  ${Array.from({ length: k - 1 }, (_, i) => `${Sk(`M${x0} ${f(y0 + ((i + 1) * (y1 - y0)) / k)}H${x1}`, '#5a3a22', .6)}`).join('')}
  ${Sk(`M${f(x0 + 2.4)} ${f(y1 - 1.6)}L${f(x1 - 2.4)} ${f(y0 + 1.6)}`, '#6e4a2a', 2)}
  <g fill="#6a4628">${Rc(x0, y0, 3, f(y1 - y0))}${Rc(f(x1 - 3), y0, 3, f(y1 - y0))}</g>
  ${Rc(x0, y0, f(x1 - x0), 1, '#b8865a', 0, ' opacity=".6"')}
  <g fill="#3a3a3e">${[[x0 + 1.5, y0 + 2], [x1 - 1.5, y0 + 2], [x0 + 1.5, y1 - 2], [x1 - 1.5, y1 - 2]].map(([x, y]) => `${Ci(f(x), f(y), .5)}`).join('')}</g>`;
  const seats = `${crate(110, 108.6, 141, 136.6, 3)}${Pa('M112 108.6Q112 106 115 106H136Q139 106 139 108.6Z', '#b89a6a')}${Sk('M114 107.4H137', '#8a6a42', .4, ' stroke-dasharray="1 .8"')}
  ${crate(185, 70, 227, 104, 4)}${Rc(195, 79.6, 22, 8, '#8a3a2a', 1, ' opacity=".85"')}${Pa('M203 83.6l3-2.8 3 2.8-3 2.8z', '#e8d6a8')}
  ${crate(178, 103, 234, 128.6, 3)}
  ${Pa('M181 106Q180 98 186 97.4Q206 95.6 226 97.4Q232 98 231 106Q206 108.4 181 106Z', '#b89a6a')}${Ln('M184 99.6Q206 97.8 228 99.6', '#d8c08e', .7)}
  ${Ln('M186 104.4Q206 106 226 104.4', '#8a6a42', .45, ' stroke-dasharray="1.2 .9"')}${Sk('M181.6 101.4L178.6 99.4M230.4 101.4L233.4 99.2', '#b89a6a', 1.6, ' stroke-linecap="round"')}`;
  const barrel = `${Pa('M249 102Q247 118 249 134.6H267Q269 118 267 102Z', '#7a5030')}
  ${Sk('M253 102.4Q251.8 118 253 134.4M258 102.4V134.4M263 102.4Q264.2 118 263 134.4', '#5a3a22', .5)}
  ${Ln('M248.4 107.4Q258 108.6 267.6 107.4M247.8 118.4Q258 119.6 268.2 118.4M248.4 129.6Q258 130.8 267.6 129.6', '#3a3a3e', 1.4)}
  ${El(258, 102, 9.2, 2, '#9a6a40')}${El(258, 102, 7.6, 1.4, '#8a5a34')}${Sk('M251 101.6H265', '#6a4428', .35)}
  ${Ln('M250.4 103Q250 110 250.6 116', '#b8865a', .6, ' opacity=".5"')}`;
  const cup = `<g class="table-mug">${Ln('M257 92q-1.4-1.8 0-3.6t0-3.6M259.6 92.4q-1.4-1.8 0-3.6t0-3.6', '#cfd6de', .7, ' class="mi-steam" stroke-linecap="round"')}
  ${Pa('M254.2 94.6H261.8L261.2 101.4H254.8Z', '#e8ecef')}${El(258, 94.6, 3.8, .8, '#3a4a6a')}${El(258, 94.7, 3.2, .5, '#6a4a30')}
  ${Ln('M261.6 96Q264.4 96 264 98.2Q263.6 100 261.2 99.8', '#3a4a6a', .8)}${Sk('M254.8 101H261.2', '#3a4a6a', .7)}
  <g fill="#3a4a6a">${Ci(256, 97.4, .25)}${Ci(259.4, 96.8, .22)}${Ci(257.8, 99.4, .25)}${Ci(260.4, 99.6, .2)}</g></g>`;
  const lantern = `${Rc(281.6, 8, 7.2, 130, '#6a4a30')}${Rc(281.6, 8, 1.2, 130, '#fff', 0, ' opacity=".08"')}${Rc(287.4, 8, 1.4, 130, '#000', 0, ' opacity=".2"')}
  ${Ln('M284 30q1.4 2 0 4M286 96q-1.4 2 0 4', '#4a3020', .6)}
  ${Ln('M288.8 40.6H294.6V42.4', '#3a3a3e', 1)}${Ln('M290 45.4Q294.6 40.6 299.2 45.4', '#3a3a3e', .55)}
  ${Rc(290.6, 45.2, 8.2, 2, '#4a5058', .8)}${Rc(291.2, 47.2, 7, 1, '#2e3238')}
  ${Pa('M291.4 48.2Q290.2 53.6 291.6 58.4H297.8Q299.2 53.6 298 48.2Z', 0, ' class="mi-glass"')}${Sk('M294.7 48.2V58.4', '#2e3238', .4)}
  ${Ln('M291.2 50.4Q294.7 51.4 298.2 50.4M291 56Q294.7 57 298.4 56', '#2e3238', .45)}
  ${Rc(290, 58.4, 9.4, 3.2, '#8a3a2a', 1)}${Rc(290, 58.4, 9.4, .7, '#fff', 0, ' opacity=".2"')}`;
  const cart = `${Rc(364, 96.4, 26, 9, 'url(#rs-mine-ticking)', 4, ' transform="rotate(-6 377 100.9)"')}
  ${Pa('M302 104H394L389 128H307Z', 'url(#rs-mine-cart)')}
  ${Pa('M304.6 103.8Q330 100 352 103V104.4H304.6Z', '#9a3a2c')}${Pa('M304 105Q304.4 109.6 308 111.6L309.4 105.2Z', '#9a3a2c')}
  ${Sk('M302 104H394', '#2e3238', 1.2)}
  ${Rc(306, 128, 84, 2.6, '#2e3238')}
  ${[322, 376].map((x) => `${Rc(x - 3, 128, 6, 4.4, '#3a3f46', .8)}${Ci(x, 135.8, 5.4, '#2e3238')}${Ci(x, 135.8, 3.6, '#4a5058')}${Ci(x, 135.8, 1.2, '#8a929c')}`).join('')}`;
  const DIM = `M0 0H400V230H0Z${CRACK}`;
  const props = `${mush}${desk}${seats}${barrel}${cup}${lantern}${cart}
  <g class="mi-shaft">${Ci(168, 120, 120, 'url(#rs-mine-pool)', ' opacity=".35"')}${Pa('M143 4H160L188 147H150Z', 0, ' class="mi-bm"')}${El(169, 146, 22, 4.6, 0, ' class="mi-spot"')}
  <g class="mi-dust" fill="#fff8e0">${Array.from({ length: 7 }, (_, i) => `${Ci(f(152 + rnd() * 18), f(30 + i * 15), f(.3 + rnd() * .3), 0, ` class="mi-d${i % 3}"`)}`).join('')}</g></g>
  <g class="mi-shaftk">${Ci(196, 118, 110, 'url(#rs-mine-poolk)', ' opacity=".3"')}${Pa('M143 4H160L226 140H178Z', 0, ' class="mi-bm"')}${El(202, 140, 28, 5, 0, ' class="mi-spot"')}</g>
  ${flyers}${Pa(DIM, 0, ' class="mi-dim" fill-rule="evenodd"')}`;

  // 빛: 수정·버섯·애벌레(밤에 더), 랜턴 (잘 때는 줄인다)
  const glow = `<g class="mi-xg"><g class="mi-br">${Ci(109, 22, 14, 'url(#rs-mine-cy)')}${Ci(245, 20, 12, 'url(#rs-mine-cy)')}${Ci(21, 104, 16, 'url(#rs-mine-vi)')}${Ci(384, 54, 11, 'url(#rs-mine-cy)')}</g></g>
  <g class="mi-mg">${Ci(40, 86, 12, 'url(#rs-mine-mush)')}</g>
  <g class="mi-worms" fill="#b8fff4">${WORMS.map(([x, y], i) => `${i % 3 ? '' : `${Ci(x, y, 3, 'url(#rs-mine-cy)')}`}<circle cx="${x}" cy="${y}" r="${i % 3 ? .55 : .75}"${i % 4 ? '' : ' class="mi-tw"'}/>`).join('')}</g>
  <g class="mi-lit">${Ci(294.7, 53.6, 38, 'url(#rs-mine-lamp)')}${Pa('M291.4 48.2Q290.2 53.6 291.6 58.4H297.8Q299.2 53.6 298 48.2Z', '#ffd690', ' opacity=".55"')}
  ${Pa('M294.7 50.6Q293.4 53.4 293.6 54.8Q293.9 56.2 294.7 56.2Q295.5 56.2 295.8 54.8Q296 53.4 294.7 50.6Z', '#fff0c0', ' class="mi-flame"')}
  ${Ln('M294.7 48.2V50.6M291.2 50.4Q294.7 51.4 298.2 50.4M291 56Q294.7 57 298.4 56', '#2e3238', .45)}</g>`;

  // 시간: d 낮, k 해질녘, n 밤(깨어 있음), s 잘 때 (잘 때는 늘 sky-night도 붙는다)
  const ST = { d: ':not(.sky-dusk):not(.sky-night)', k: '.sky-dusk', n: '.sky-night:not(.night)', s: '.night' };
  const when = (st, sel, body) => `${[...st].map((k) => `${R}${ST[k]} ${sel}`).join(', ')} { ${body} }`;
  const only = (m) => Object.entries(m).map(([c, st]) => `${R} .${c} { display: none; } ${when(st, `.${c}`, 'display: inline;')}`).join('\n  ');
  const opac = (sel, vals) => [...'dkns'].map((k, i) => (vals[i] == null ? '' : when(k, sel, `opacity: ${vals[i]};`))).join(' ');
  const XC = { c: ['#7fdcf6', '#c8f4ff', '#4fb0d8'], v: ['#b48cf0', '#e0ccff', '#7a54c8'], q: ['#e6eef2', '#ffffff', '#a8b8c4'] }; // 수정 면 색: 바탕, 밝은 면, 결
  const css = `
  ${R}:not(#rs) { --wall: #3a3244; --wall-line: #2a2430; --floor: #4e423e; --floor-line: #4e423e; --wood: #7a5434; --wood-dark: #5a3a22; --metal: #6a4a30; --frame: #5a3a22;
    --blanket: url(#rs-mine-cart); --blanket-dark: #9a3a2c; --mug: #e8ecef; --lamp: #ffc070; --laptop: #6e6a72; --rug: #c9a659; --rug-line: #c9a659; }
  ${R}.sky-night:not(#rs) { --wall: #2a2432; --floor: #3a302e; --wood: #5a3e26; --wood-dark: #44301c; }
  ${R} .floor-line, ${R} .rug, ${R} .rug-line, ${R} .poster, ${R} .poster-sky, ${R} .hill1, ${R} .hill2, ${R} .win-bar, ${R} .sun, ${R} .cloud, ${R} .moon, ${R} .moon-cut, ${R} .star,
  ${R} .sky, ${R} .frame, ${R} .shade, ${R} .metal, ${R} .book1, ${R} .book2, ${R} .book3, ${R} .book4, ${R} .pot, ${R} .leaf, ${R} rect.wood[x="14"][y="44"], ${R} #scene > .table-mug,
  ${R} .arm, ${R} .arm-dark, ${R} rect.wood-dark[x="179"][y="120"], ${R} rect.wood-dark[x="229"][y="120"], ${R} rect.wood[x="245"], ${R} rect.wood-dark[x="256"], ${R} rect.wood-dark[x="250"],
  ${R} rect.wood-dark[x="137"][y="84"], ${R} rect.wood[x="108"][y="111"], ${R} rect.wood-dark[x="111"][y="115.5"], ${R} rect.wood-dark[x="137"][y="115.5"],
  ${R} rect.wood[x="388"], ${R} .pillow, ${R} .sheet, ${R} #scene > .blanket, ${R} #scene > .fold, ${R} #scene > rect.wood[x="300"], ${R} #scene > rect.wood-dark[x="300"], ${R} rect.wood-dark[x="389"],
  ${R} #blanketOver rect { display: none; }
  ${R} #blanketOver .blanket { d: path('M302 104H394L389 128H307Z'); animation: none; }
  ${R} #blanketOver .fold { d: path('M331 103.6Q350 101.6 373 103.4'); stroke: #9a3a2c; stroke-width: 2.4; stroke-linecap: round; }
  ${Object.entries(XC).map(([k, [b, l, e]]) => `${R} .mi-${k} { fill: ${b}; } ${R} .mi-${k}l { fill: ${l}; opacity: .55; } ${R} .mi-${k}e { stroke: ${e}; stroke-width: .4; opacity: .7; }`).join(' ')}
  ${R} .mi-st0 { fill: #40374c; } ${R} .mi-st1 { fill: #3c3346; } ${R} .mi-st2 { fill: #352d3e; } ${R} .mi-lsh { fill: #221c2a; } ${R} .mi-lhi { fill: #5e5370; } ${R} .mi-lump { fill: #463c56; } ${R} .mi-lump2 { fill: #4c4260; } ${R} .mi-crack { stroke: #1e1824; stroke-width: .5; fill: none; }
  ${R} .mi-ceil { fill: #2a2432; } ${R} .mi-sill { fill: #2e2836; } ${R} .mi-wood { fill: #6a4a30; }
  ${R} .mi-dirt { fill: #3e3430; } ${R} .mi-dirt2 { fill: #574a44; opacity: .7; } ${R} .mi-peb { fill: #6a5e58; } ${R}.sky-night .mi-peb { fill: #4e4440; }
  ${R} .mi-hole { fill: url(#rs-mine-sd); } ${R}.sky-dusk .mi-hole { fill: url(#rs-mine-sk); } ${R}.sky-night .mi-hole { fill: url(#rs-mine-sn); }
  ${R} .mi-gsky { fill: #e8f6ff; } ${R}.sky-dusk .mi-gsky { fill: #ffc890; } ${R}.sky-night .mi-gsky { fill: #1a2650; }
  ${R} .mi-gsh { fill: url(#rs-mine-gshaft); } ${R}.sky-dusk .mi-gsh { fill: url(#rs-mine-gshaftk); }
  ${R} .mi-pool { fill: #2a6a8a; opacity: .7; } ${R}.sky-night .mi-pool { fill: #1a4a6a; }
  ${only({ 'mi-nite': 'ns', 'mi-shaft': 'd', 'mi-shaftk': 'k', 'mi-gsh': 'dk', 'mi-worms': 'ns', 'mi-lit': 'dkn', 'mi-bats': 'd', 'mi-fly': 'k' })}
  ${R} .mi-shaft .mi-bm { fill: url(#rs-mine-beam); } ${R} .mi-shaftk .mi-bm { fill: url(#rs-mine-beamk); } ${R} .mi-spot { fill: #fff4d0; opacity: .22; } ${R} .mi-shaftk .mi-spot { fill: #ff9040; opacity: .26; }
  ${R} .mi-cap.mi-a { fill: #5fe0c0; } ${R} .mi-cap.mi-b { fill: #3cc4b0; } ${R}.sky-night .mi-cap.mi-a { fill: #8affe0; } ${R}.sky-night .mi-cap.mi-b { fill: #5ff0d0; }
  ${R} .mi-glass { fill: #c8b890; opacity: .5; }
  ${R} .mi-worm { opacity: 0; } ${when('ns', '.mi-worm', 'opacity: 1;')}
  ${R} .mi-dim { fill: #0a0612; } ${when('k', '.mi-dim', 'fill: #2a1008;')} ${opac('.mi-dim', [.1, .18, .34, .12])}
  ${opac('.mi-xg', [.35, .55, 1, .7])} ${opac('.mi-gglow', [.45, .6, 1, .8])} ${opac('.mi-mg', [.3, .55, 1, .75])}
  ${R} #lampGlow { opacity: 0; } ${R}.night .mi-lit { display: inline; opacity: .4; } ${R}.night .mi-flame { transform: scale(.6); }
  ${R} .mi-br { animation: rs-mine-breathe 7s ease-in-out infinite; } ${R}.night .mi-br { animation-duration: 11s; }
  ${R} .mi-tw { animation: rs-mine-tw 3.4s ease-in-out infinite; } ${R} .mi-worms circle:nth-child(3n) { animation-delay: -1.6s; }
  ${R} .mi-flame { transform-box: fill-box; transform-origin: 50% 100%; animation: rs-mine-flick 2.2s ease-in-out infinite; }
  ${R} .mi-dust circle { animation: rs-mine-dust 9s ease-in-out infinite alternate; } ${R} .mi-d1 { animation-delay: -3s; animation-duration: 11s; } ${R} .mi-d2 { animation-delay: -6s; animation-duration: 13s; }
  ${R} .mi-steam { opacity: .5; animation: rs-mine-steam 3s ease-in-out infinite; } ${R}.night .mi-steam { display: none; }
  ${R} .mi-bat { opacity: 0; offset-path: path('M196 118C190 96 176 60 166 36S154 8 151 2'); offset-rotate: 0deg; animation: rs-mine-out 7s ease-in infinite; }
  ${R} .mi-bat1 { animation-delay: -2.4s; offset-path: path('M212 128C198 100 186 70 172 48S156 12 152 2'); } ${R} .mi-bat2 { animation-delay: -4.8s; offset-path: path('M186 96C184 80 170 56 162 34S152 10 150 2'); }
  ${R} .mi-wing { transform-box: fill-box; transform-origin: 50% 60%; animation: rs-mine-flap .22s ease-in-out infinite alternate; }
  @keyframes rs-mine-out { 0% { offset-distance: 0%; opacity: 0; } 12% { opacity: 1; } 80% { opacity: 1; } 100% { offset-distance: 100%; opacity: 0; } }
  @keyframes rs-mine-flap { from { transform: scaleY(1); } to { transform: scaleY(-.6); } }
  @keyframes rs-mine-breathe { 50% { opacity: .72; } }
  @keyframes rs-mine-tw { 50% { opacity: .3; } }
  @keyframes rs-mine-flick { 0%, 100% { transform: scale(1, 1); } 30% { transform: scale(.88, 1.1); } 60% { transform: scale(1.06, .93); } }
  @keyframes rs-mine-dust { from { transform: translate(-2px, -3px); } to { transform: translate(3px, 4px); } }
  @keyframes rs-mine-steam { 0% { opacity: 0; transform: translateY(1px); } 40% { opacity: .55; } 100% { opacity: 0; transform: translateY(-3px); } }`;

  (window.MT_ROOMS = window.MT_ROOMS || {})['mine'] = { css, wall, view, floor, props, glow };
})();
