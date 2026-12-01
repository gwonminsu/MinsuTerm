'use strict';
// 방 스타일: 시계탑 기계실 — 커다란 시계판이 창인 벽돌 방 (MinsuTerm 진행도, 꾸미기 → 진행도 → 방 스타일)
// 창은 안에서 본 시계판 뒷면이다. 투명 유리 너머로 마을 지붕이 보이고, 바깥의 바늘은 안에서 보니 거꾸로(반시계 방향으로)
// 돌며 지금 시각을 가리킨다. 숫자도 뒤집혀 보인다. 옆 벽의 무브먼트는 1초마다 탈진기가 째깍 넘어가고 진자가 흔들린다.
// 낮엔 시계판으로 든 햇빛이 바닥에 둥글게 떨어지며 바늘 그림자가 함께 돈다. 해질녘엔 빛이 길게 눕고 가스등을 켜며
// 마을 창에 불이 들어온다. 밤엔 별과 달, 불 켜진 마을. 잘 때는 가스등을 파란 불씨만 남기고 주전자도 식는다.
(() => {
  const R = '#room[data-room="clocktower"]';
  const f = (n) => +n.toFixed(2);
  // 짧은 SVG 도우미 (m은 덧붙일 속성)
  const A = (k, v) => (v == null || v === '' || v === 0 ? '' : ` ${k}="${v}"`);
  const Rc = (x, y, w, h, fl, rx, m = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}"${A('rx', rx)}${A('fill', fl)}${m}/>`;
  const Ci = (cx, cy, r, fl, m = '') => `<circle cx="${cx}" cy="${cy}" r="${r}"${A('fill', fl)}${m}/>`;
  const El = (cx, cy, rx, ry, fl, m = '') => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"${A('fill', fl)}${m}/>`;
  const Pa = (d, fl, m = '') => `<path d="${d}"${A('fill', fl)}${m}/>`;
  const Sk = (d, s, w, m = '') => `<path d="${d}" stroke="${s}" stroke-width="${w}"${m}/>`;
  const Ln = (d, s, w, m = '') => Sk(d, s, w, ` fill="none"${m}`);
  let seed = 41;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const stops = (st) => st.map(([o, c, op]) => `<stop offset="${o}" stop-color="${c}"${op == null ? '' : ` stop-opacity="${op}"`}/>`).join('');
  const lg = (id, st, a = 'x2="0" y2="1"') => `<linearGradient id="rs-clocktower-${id}" ${a}>${stops(st)}</linearGradient>`;
  const rg = (id, st, a = '') => `<radialGradient id="rs-clocktower-${id}" ${a}>${stops(st)}</radialGradient>`;
  const fade = (id, c, o) => rg(id, [[0, c, o], [1, c, 0]]);
  const B = '#c9963e', IRON = '#2a2622'; // 황동, 무쇠

  // 톱니바퀴: 이 끝 반지름 r, 이 n개, 테 안쪽을 뚫고(살 k개) 가운데 축. saw면 탈진기 바퀴의 톱니
  function gear(cx, cy, r, n, k = 0, saw = false) {
    const ri = r - Math.max(1, r * .14), P = (rr, a) => `${f(cx + rr * Math.cos(a))} ${f(cy + rr * Math.sin(a))}`;
    let d = '';
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, s = (Math.PI * 2) / n;
      d += (i ? 'L' : 'M') + (saw ? `${P(ri, a)}L${P(r, a + s * .18)}L${P(ri, a + s * .35)}` : `${P(ri, a)}L${P(r, a + s * .2)}L${P(r, a + s * .48)}L${P(ri, a + s * .68)}`);
    }
    d += 'Z';
    if (k) {
      const h = ri - Math.max(1.2, r * .16);
      d += `M${f(cx + h)} ${cy}A${f(h)} ${f(h)} 0 1 0 ${f(cx - h)} ${cy}A${f(h)} ${f(h)} 0 1 0 ${f(cx + h)} ${cy}Z`;
      const spokes = Array.from({ length: k }, (_, i) => { const a = (i / k) * Math.PI * 2; return `M${P(h * .3, a)}L${P(h + .3, a)}`; }).join('');
      return `${Pa(d, 0, ' fill-rule="evenodd"')}${Sk(spokes, 'currentColor', f(Math.max(.7, r * .1)))}${Ci(cx, cy, f(Math.max(1, r * .2)))}`;
    }
    return `${Pa(d)}`;
  }

  // 시계판: 가운데 (205, 39.5), 유리 반지름 26.6
  const CX = 205, CY = 39.5, GR = 26.6;
  const DISC = `M${CX - GR} ${CY}a${GR} ${GR} 0 1 0 ${GR * 2} 0a${GR} ${GR} 0 1 0 ${-GR * 2} 0Z`;
  const NUM = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  // 안에서 보니 좌우가 뒤집힌다: n시 자리가 거울 쪽에 오고 글자도 뒤집힌다
  const numerals = NUM.map((t, i) => { const a = (i / 12) * Math.PI * 2; return `<text transform="translate(${f(CX - 20.7 * Math.sin(a))} ${f(CY - 20.7 * Math.cos(a))}) scale(-1 1)">${t}</text>`; }).join('');
  const spokes = Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2 + Math.PI / 12; return `M${f(CX + 4.6 * Math.cos(a))} ${f(CY + 4.6 * Math.sin(a))}L${f(CX + 17.6 * Math.cos(a))} ${f(CY + 17.6 * Math.sin(a))}`; }).join('');
  const iron = `<g fill="none">${Ci(CX, CY, 17.6, 0, ' stroke-width=".8"')}${Ci(CX, CY, 23.6, 0, ' stroke-width=".6"')}${Ci(CX, CY, 4.6, 0, ' stroke-width=".7"')}
  ${Pa(spokes, 0, ' stroke-width=".55"')}${Ci(CX, CY, 25, 0, ' stroke-width="2.2" stroke-dasharray=".45 2.168" stroke-dashoffset=".22"')}
  ${Ci(CX, CY, 25, 0, ' stroke-width="2.8" stroke-dasharray="1.1 11.99" stroke-dashoffset=".55"')}</g>
  <g class="ct-num" stroke="none">${numerals}</g>`;
  // 바늘 (위를 가리킬 때): 반시계로 도는 건 CSS가, 지금 시각은 그릴 때마다 animation-delay가 맞춘다
  const HANDS_DEF = `${Pa(`M${CX - .55} ${CY + 4}L${CX - .4} ${CY - 18}L${CX} ${CY - 22.4}L${CX + .4} ${CY - 18}L${CX + .55} ${CY + 4}ZM${CX} ${CY - 19.6}l1.3 2.2-1.3 2.2-1.3-2.2Z`, 0, ' id="rs-clocktower-mh"')}
  ${Pa(`M${CX - .8} ${CY + 3}L${CX - .6} ${CY - 11}Q${CX - 2.4} ${CY - 12.8} ${CX} ${CY - 15.6}Q${CX + 2.4} ${CY - 12.8} ${CX + .6} ${CY - 11}L${CX + .8} ${CY + 3}Z`, 0, ' id="rs-clocktower-hh"')}`;
  const hands = () => {
    const d = new Date(), m = d.getMinutes() * 60 + d.getSeconds() + d.getMilliseconds() / 1000, h = (d.getHours() % 12) * 3600 + m;
    return `<g class="ct-hh" style="animation-delay:-${f(h)}s"><use href="#rs-clocktower-hh"/></g><g class="ct-mh" style="animation-delay:-${f(m)}s"><use href="#rs-clocktower-mh"/></g>`;
  };

  // 벽돌: 무늬 한 칸(26×11)에 두 줄, 그 위에 군데군데 색이 다른 벽돌
  let odd = ['', ''];
  for (let i = 0; i < 46; i++) {
    const row = Math.floor(rnd() * 19), y = 8 + row * 5.5, x = Math.floor(rnd() * 32) * 13 - (row % 2 ? 6.5 : 0);
    if (x > 166 && x < 234 && y < 72) continue;
    odd[i % 2] += `M${f(x + .3)} ${f(y + .3)}h12.4v4.9h-12.4Z`;
  }
  const defs = `<defs>
  <pattern id="rs-clocktower-brick" width="26" height="11" patternUnits="userSpaceOnUse" y="8">
  ${Rc(.3, .3, 12.4, 4.9, 0, 0, ' class="ct-b1"')}${Rc(13.3, .3, 12.4, 4.9, 0, 0, ' class="ct-b2"')}
  ${Rc(-6.2, 5.8, 12.4, 4.9, 0, 0, ' class="ct-b2"')}${Rc(6.8, 5.8, 12.4, 4.9, 0, 0, ' class="ct-b3"')}${Rc(19.8, 5.8, 12.4, 4.9, 0, 0, ' class="ct-b2"')}
  ${Pa('M.8 .8h11.4M13.8 .8h11.4M0 6.3h5.7M7.3 6.3h11.4M20.3 6.3h5.7', 0, ' class="ct-bh"')}
  </pattern>
  <pattern id="rs-clocktower-tartan" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="#2f4a3a"/>${Sk('M0 2h8M2 0v8', '#8a2f2a', 1.6, ' opacity=".8"')}${Sk('M0 6h8M6 0v8', '#d9b45a', .4)}</pattern>
  ${lg('ao', [[0, '#1a0f08', .45], [1, '#1a0f08', 0]])}${lg('timber', [[0, '#5a3a24'], [1, '#3e2717']], 'x1="0" x2="1"')}
  ${lg('sd', [[0, '#8cc0ea'], [1, '#dcedf6']])}${lg('sk', [[0, '#4a3f7a'], [.5, '#d9705a'], [1, '#f8c27a']])}${lg('sn', [[0, '#0b1430'], [1, '#27315e']])}
  ${lg('copper', [[0, '#e09a5a'], [.5, '#b8693a'], [1, '#7a4024']], 'x1="0" x2="1"')}${rg('bell', [[0, '#d9a85a'], [.6, '#9a6a32'], [1, '#5e3e1c']], 'cx=".35" cy=".3" r=".8"')}
  ${rg('lit', [[0, '#fff6dc'], [.5, '#ffd690'], [1, '#e8a050']], 'cy=".6"')}${rg('halo', [[0, '#ffcf7a', .6], [.15, '#ffcf7a', .38], [.35, '#ffcf7a', .14], [.6, '#ffcf7a', .05], [.85, '#ffcf7a', .012], [1, '#ffcf7a', 0]])}${fade('blue', '#7aa8ff', .55)}${fade('sun', '#ffd27a', .8)}
  <g id="rs-clocktower-glass">${iron}</g>${HANDS_DEF}
  </defs>`;

  // 무브먼트: 무쇠 틀에 대륜(반시계로 천천히), 탈진기 바퀴(30개 톱니, 1초마다), 베벨 상자로 가는 바퀴, 진자(2초에 한 번 왕복)
  const movement = `<g fill="#332c26">${Ci(142, 29.7, 16.2)}${Ci(156, 21.6, 8.6)}${Ci(159, 39.5, 8)}${Pa('M142 13.5L156 13L167 39.5L159 47.5L142 45.9Z')}</g>
  ${Ln('M128.4 22.6A16.2 16.2 0 0 1 147.4 14.4M149.6 16.2A8.6 8.6 0 0 1 163.6 17.4', '#5a4e42', .7)}
  <g fill="#6a5a48">${[[131, 20], [131, 39.4], [161.4, 14.8], [164, 44.6]].map(([x, y]) => `${Ci(x, y, .8)}`).join('')}</g>
  <g class="ct-w1" fill="${B}" color="${B}">${gear(142, 29.7, 13.5, 40, 5)}</g>
  <g class="ct-w2" fill="#b8862e" color="#b8862e">${gear(158.5, 39.5, 5.7, 14, 0)}${Ci(158.5, 39.5, 1.3, IRON)}</g>
  <g class="ct-w3" fill="#d9a84a" color="#d9a84a">${gear(156, 22, 6.2, 30, 4, true)}</g>
  ${Ci(142, 29.7, 1.4, IRON)}${Ci(156, 22, 1, IRON)}
  ${Rc(160.8, 36.4, 6.6, 6.2, '#3a332c', .8)}${Rc(160.8, 36.4, 6.6, 1, '#fff', 0, ' opacity=".1"')}
  <g class="ct-pend">
  ${Ln('M151.6 19.8L156 14.8L160.4 19.8', IRON, 1.2, ' stroke-linejoin="round"')}${Ci(156, 14.6, 1.3, '#4a3e32')}
  ${Rc(155.5, 15, 1, 54, '#3a3028')}${Ci(156, 72.4, 4.4, B)}${Ci(156, 72.4, 4.4, 'none', ' stroke="#8a6424" stroke-width=".5"')}
  ${El(154.6, 71, 1.5, 1, '#f4d68a', ' opacity=".7"')}</g>`;

  // 선반: 태엽 스프링, 세워 둔 톱니, 회중시계, 기름통, 걸어 둔 태엽 열쇠
  const shelf = `${Ln('M18 47.6Q18 52.4 22.4 53.6M62 47.6Q62 52.4 57.6 53.6', IRON, 1.1, ' stroke-linecap="round"')}
  <path d="M20.6 40.2${Array.from({ length: 34 }, (_, i) => { const a = (i + 1) * .62, r = .5 + a * .19; return `L${f(20.6 + r * Math.cos(a))} ${f(40.2 + r * Math.sin(a))}`; }).join('')}" stroke="#9aa0a6" stroke-width=".55" fill="none"/>${Rc(16.4, 44.2, 8.4, .7, '#4a3020')}
  <g fill="${B}" color="${B}">${gear(31.6, 38.6, 5.8, 16, 4)}</g><g fill="#d9a84a" color="#d9a84a">${gear(41.4, 41, 3.6, 10, 0)}${Ci(41.4, 41, 1, '#6a4a20')}</g>
  ${Pa('M50.4 44.8H56.4L55.2 43.4H51.6Z', '#4a3020')}${Ci(53.4, 39.6, 3.4, '#d9a84a')}${Ci(53.4, 39.6, 2.6, '#f6efdc')}
  ${Sk('M53.4 39.6V37.6M53.4 39.6L54.8 40.2', '#2a2220', .35)}${Ci(53.4, 35.8, .8, 'none', ' stroke="#d9a84a" stroke-width=".45"')}
  ${Pa('M58.6 45L59.4 40.4H64L64.8 45Z', '#5e6a6a')}${Pa('M59.6 40.4Q61.6 38.4 63.8 40.4Z', '#4a5454')}${Sk('M60 41.6L55.6 35.4', '#5e6a6a', .7)}
  ${Rc(12.6, 44.8, 55, 2.8, '#4a3020', .7)}${Rc(12.6, 44.8, 55, .6, '#fff', 0, ' opacity=".12"')}${Rc(12.6, 47.6, 55, 2.4, 'url(#rs-clocktower-ao)')}
  ${Ln('M30 47.6V50M30 50Q31.6 50 31.6 51.6V56.6', '#5a4a3a', .6)}${Rc(29.4, 56.4, 4.4, 2.4, '#7a6a58', .8)}${Sk('M28.4 52.6H34.8', '#7a6a58', 1.1, ' stroke-linecap="round"')}`;

  // 설계도 (액자 자리): 톱니와 진자 그림
  const blueprint = `${Rc(76.8, 22.8, 34.4, 30.4, '#3a2414', 1)}${Rc(78.4, 24.4, 31.2, 27.2, '#2d5d93')}
  <path d="${[82.4, 86.4, 90.4, 94.4, 98.4, 102.4, 106.4].map((x) => `M${x} 24.4V51.6`).join('')}${[28.4, 32.4, 36.4, 40.4, 44.4, 48.4].map((y) => `M78.4 ${y}H109.6`).join('')}" stroke="#4a7ab0" stroke-width=".25"/>
  <g fill="none" stroke="#e8f1ff" stroke-width=".42">${Ci(89, 36, 7)}${Ci(89, 36, 7.9, 0, ' stroke-dasharray=".7 .7"')}${Ci(89, 36, 1.4)}
  ${Ci(101, 31, 3.6)}${Ci(101, 31, 4.3, 0, ' stroke-dasharray=".6 .6"')}${Pa('M101 31V45.4')}${Ci(101, 46.6, 1.6)}
  ${Pa('M81.4 48.6H96.4M81.4 47.6V49.6M96.4 47.6V49.6M89 36L94.4 30.6')}</g>
  ${Rc(99.2, 48, 9, 2.6, 'none', 0, ' stroke="#e8f1ff" stroke-width=".3"')}`;

  // 종 (오른쪽 위 들보에 매단 작은 종)과 망치
  const bell = `${Rc(332, 6, 28, 3, '#3e2717', .8)}${Rc(343.6, 8.6, 4.8, 4.6, IRON)}
  ${Pa('M346 12.6C340.4 12.6 338.8 16 338.4 22.4C338 30 336.2 34.6 331.6 38.4Q331 40 332.8 40.4H359.2Q361 40 360.4 38.4C355.8 34.6 354 30 353.6 22.4C353.2 16 351.6 12.6 346 12.6Z', 'url(#rs-clocktower-bell)')}
  ${Sk('M332.6 38.6H359.4', '#e8b866', .6, ' opacity=".7"')}${Ln('M340 20.4Q346 19.4 352 20.4M339.4 23.6Q346 22.6 352.6 23.6', '#6a4420', .5)}
  ${Ln('M341.2 16.6Q340 22 339.8 28', '#f4d08a', .9, ' opacity=".45" stroke-linecap="round"')}
  ${Ln('M368.6 16.4V30.6L362.6 35.2', IRON, 1)}${Rc(359.4, 33.6, 4.6, 3.4, '#3a332c', .8, ' transform="rotate(-36 361.7 35.3)"')}${Ci(368.6, 16.4, 1.1, IRON)}`;

  const wall = `${defs}
  ${Rc(0, 0, 400, 116, 'url(#rs-clocktower-brick)')}
  ${Pa(odd[0], 0, ' class="ct-b4"')}${Pa(odd[1], 0, ' class="ct-b5"')}
  ${Rc(0, 8, 400, 5, 'url(#rs-clocktower-ao)')}
  <g fill="url(#rs-clocktower-timber)">${Rc(68, 0, 7, 116)}${Rc(266, 0, 7, 116)}</g>
  ${Pa('M75 17L92 6.4H86L75 13.2ZM266 17L249 6.4H255L266 13.2Z', '#4a3020')}
  ${Rc(0, 0, 400, 8, 0, 0, ' class="ct-beam"')}${Rc(0, 6.8, 400, 1.2, '#000', 0, ' opacity=".25"')}
  <g fill="#6a5a48">${[71.5, 269.5].map((x) => `${Ci(x, 12, .7)}${Ci(x, 60, .7)}${Ci(x, 108, .7)}`).join('')}</g>
  ${Rc(0, 111.6, 400, 4.4, 0, 0, ' class="ct-plinth"')}${Rc(0, 111.6, 400, .6, '#fff', 0, ' opacity=".08"')}
  ${shelf}${blueprint}${movement}${bell}`;

  // 창(시계판 뒷면): 하늘과 마을, 무쇠 테·살·숫자, 바늘, 가운데 축 상자와 무브먼트에서 오는 축대
  const roofs = 'M178 56.4L181.6 52.2L185.2 56.4V58.4H186.4V51.6L188.2 49.6V44.6L189.2 41.4L190.2 44.6V49.6L192 51.6V55.2L196.4 51.2L200.8 55.2H202.4L206 51.4L209.6 55.2V53H211V55.4L215.2 51L219.6 55.4L222.6 52.8L226 55.8L229.4 52.4L233 55.6L234 66H178Z';
  const WIN = [[181, 57.2], [183.4, 57.2], [187.4, 52.4], [195.2, 56], [197.6, 56], [204.6, 56.4], [207.2, 56.4], [213.4, 56], [216.8, 56], [221.6, 57.4], [227.8, 57], [230.6, 57.6], [199.4, 60.6], [210.6, 61], [219, 61.4]];
  const view = () => `<defs><clipPath id="rs-clocktower-dial">${Pa(DISC)}</clipPath></defs>
  ${Ci(CX, CY, 31.4, '#8a7462')}${Ci(CX, CY, 31.4, 'none', ' stroke="#5e4a3a" stroke-width=".6"')}
  <path d="${Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2; return `M${f(CX + 28.6 * Math.cos(a))} ${f(CY + 28.6 * Math.sin(a))}L${f(CX + 31.4 * Math.cos(a))} ${f(CY + 31.4 * Math.sin(a))}`; }).join('')}" stroke="#5e4a3a" stroke-width=".55"/>
  <g clip-path="url(#rs-clocktower-dial)">
  ${Rc(178, 12, 54, 56, 0, 0, ' class="ct-sky"')}
  <g class="ct-day"><g class="ct-drift" fill="#fff" opacity=".85">${Pa('M184 30a3 3 0 0 1 3.4-2.6a4 4 0 0 1 7.4.6a2.6 2.6 0 0 1 .6 5H185a2 2 0 0 1-1-3Z')}${Pa('M212 22.4a2 2 0 0 1 2.4-1.8a3 3 0 0 1 5.6.4a2 2 0 0 1 .4 3.6H213a1.6 1.6 0 0 1-1-2.2Z', 0, ' opacity=".7"')}</g></g>
  <g class="ct-dusk">${Ci(222, 53, 12, 'url(#rs-clocktower-sun)')}${Ci(222, 53, 4, '#ffe6b0')}</g>
  <g class="ct-nite">${Ci(219.6, 22.6, 9, 'url(#rs-clocktower-halo)', ' opacity=".5"')}${Ci(219.6, 22.6, 3.8, '#f4ecd0')}${Pa('M216.4 23.4a3.8 3.8 0 0 0 6.4 1.6a4 4 0 0 1-6.4-1.6Z', '#cfc4a0')}
  <g fill="#fff">${Array.from({ length: 18 }, () => `${Ci(f(182 + rnd() * 46), f(16 + rnd() * 30), f(.3 + rnd() * .4))}`).join('')}</g></g>
  ${Pa(roofs, 0, ' class="ct-town"')}${Pa('M178 62Q196 59.6 214 61.4Q226 62.6 234 60.6V68H178Z', 0, ' class="ct-town2"')}
  <g class="ct-win" fill="#ffd27a">${WIN.map(([x, y], i) => `<rect x="${x}" y="${y}" width=".9" height="1.1"${i % 3 === 1 ? ' class="ct-late"' : ''}/>`).join('')}</g>
  <g class="ct-hands">${hands()}</g>
  <use href="#rs-clocktower-glass" class="ct-iron"/>
  </g>
  ${Ci(CX, CY, 27.9, 'none', ` stroke="${IRON}" stroke-width="2.8"`)}${Ci(CX, CY, 26.6, 'none', ' stroke="#4a3e32" stroke-width=".5"')}
  <g fill="#6a5a48">${Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2 + .26; return `${Ci(f(CX + 27.9 * Math.cos(a)), f(CY + 27.9 * Math.sin(a)), .55)}`; }).join('')}</g>
  ${Rc(167.4, 38.3, 32, 2.4, '#8e9398')}${Rc(167.4, 38.5, 32, .6, '#e4e8ec', 0, ' opacity=".7"')}${Rc(168.6, 36.8, 3.4, 5.4, '#5e6266', .8)}${Rc(186, 37.4, 2.4, 4.2, '#5e6266', .6)}
  ${Rc(199.6, 34.4, 10.8, 10.2, '#8a6424', 1.6)}${Rc(200.8, 35.6, 8.4, 7.8, '#b8862e', 1)}${Ci(CX, CY, 2.6, '#8a6424')}${Ci(CX, CY, 1, IRON)}
  <g fill="#6a4a20">${[[200.8, 35.6], [209.2, 35.6], [200.8, 43.4], [209.2, 43.4]].map(([x, y]) => `${Ci(x, y, .4)}`).join('')}</g>${Rc(199.6, 34.4, 10.8, .7, '#fff', .35, ' opacity=".2"')}`;

  // 바닥: 두꺼운 참나무 널, 다락문, 가구 그림자, 톱니 무늬 러그, 시계판으로 든 빛(바늘 그림자째)
  const SEAMS = [125, 130.6, 137, 144.4, 152.8, 162.4, 173.2, 185.4, 199, 214];
  const JOINTS = [[70, 120, 125], [250, 120, 125], [150, 125, 130.6], [330, 125, 130.6], [40, 130.6, 137], [210, 130.6, 137], [110, 137, 144.4], [290, 137, 144.4], [180, 144.4, 152.8], [360, 144.4, 152.8],
    [60, 152.8, 162.4], [260, 152.8, 162.4], [140, 162.4, 173.2], [330, 162.4, 173.2], [230, 173.2, 185.4], [150, 185.4, 199], [320, 185.4, 199], [240, 199, 214], [190, 214, 230], [360, 214, 230]];
  const SQZ = (inner) => `<g transform="translate(200 166) scale(1 .109)">${inner}</g>`;
  const rug = `${El(200, 166, 162, 18, '#4a1c18')}${El(200, 165.7, 159, 17.3, '#6a2a24')}
  <g fill="none" vector-effect="non-scaling-stroke" stroke="${B}">${SQZ(`<circle r="150" stroke-width="1"/><circle r="143" stroke-width=".5" stroke-dasharray="3 3"/>`)}</g>
  <g fill="#7a3a2c" stroke="${B}" stroke-width=".6" vector-effect="non-scaling-stroke">${SQZ(gear(0, 0, 66, 24, 0))}${SQZ(gear(-108, 0, 22, 12, 0))}${SQZ(gear(108, 0, 22, 12, 0))}</g>
  <g fill="#4a1c18">${SQZ('<circle r="34"/><circle cx="-108" r="9"/><circle cx="108" r="9"/>')}</g><g fill="${B}">${SQZ('<circle r="8"/>')}</g>`;
  // 시계판을 바닥으로 옮기는 행렬: 해가 높은 낮은 짧게, 해질녘은 길게 왼쪽 앞으로
  const patch = (cls, m) => `<g class="${cls}" transform="matrix(${m})">${Rc(175, 9, 60, 61, 0, 0, ' mask="url(#rs-clocktower-pm)"')}</g>`;
  const floor = () => `<defs><mask id="rs-clocktower-pm" maskUnits="userSpaceOnUse" x="170" y="5" width="70" height="70">${Pa(DISC, '#fff')}
  <g stroke="#000" fill="none">${Ci(CX, CY, 17.6, 0, ' stroke-width="1"')}${Ci(CX, CY, 23.6, 0, ' stroke-width=".8"')}${Pa(spokes, 0, ' stroke-width=".8"')}${Ci(CX, CY, 26.6, 0, ' stroke-width="1.6"')}</g>
  <g fill="#000">${hands()}${Rc(199.6, 34.4, 10.8, 10.2)}</g></mask></defs>
  <g stroke="var(--floor-line)" fill="none">${SEAMS.map((y, i) => `${Pa(`M0 ${y}H400`, 0, ` stroke-width="${f(.6 + i * .07)}"`)}`).join('')}<path stroke-width=".8" d="${JOINTS.map(([x, a, b]) => `M${x} ${a}V${b}`).join('')}"/></g>
  <g fill="#2a1a10" opacity=".5">${JOINTS.map(([x, a, b]) => `${Ci(x - 2, f(a + (b - a) / 2), .45)}${Ci(x + 2, f(a + (b - a) / 2), .45)}`).join('')}</g>
  ${Rc(0, 120, 400, 6, 'url(#rs-clocktower-ao)')}
  ${Pa('M30 194H98L103 222H22Z', '#4a3020')}${Ln('M30 194H98L103 222H22Z', '#2a1a10', .9)}${Sk('M64 194V222M28 199H99.6M25 215.6H101.8', '#2a1a10', .6)}
  ${Sk('M36 198.6H58M34.4 213H56.8M70 198.6H92M71.2 213H94', IRON, 1.5)}${El(64, 208, 3, 1.3, 'none', ' stroke="#6a5a48" stroke-width=".7"')}
  <g fill="#000" opacity=".22">${El(90, 136, 62, 2.6)}${El(206, 129, 34, 2.4)}${El(258, 135.6, 12, 1.6)}${El(285, 137.6, 9, 1.5)}${El(349, 138.4, 50, 2)}${El(352, 131, 30, 2.4, 0, ' opacity=".6"')}${El(125, 137, 18, 1.6)}</g>
  ${rug}${patch('ct-pd', '1 0 -.26 -.42 16.6 155')}${patch('ct-pk', '1 0 .95 -.7 -65 175')}`;

  // 소품: 황동 화분, 시계 수리 도구, 가죽 의자, 무쇠 탁자와 구리 주전자, 가스등, 기계 해먹
  const planter = `<g fill="none" stroke-linecap="round">${Sk('M38.8 87.6C36 84 32.6 83 29.6 84.4M38.8 87.6C37.6 82.6 38.6 78.4 41.6 75.6M39 87.6C41.4 83.6 45 82.4 48.4 83.6M38.9 87.6C36.8 82 34.4 79.6 31.4 79', '#4f8a4a', .8)}
  ${Sk('M31.6 84.2l-.4-1.4M33.4 83.6l-.2-1.6M35.4 84l.2-1.4M40 80l-1.4-.6M40.6 78l-1.4-.4M43 83.4l.4-1.4M45 83l.6-1.2M46.8 83.4l.8-1M33 79.2l-.2-1.4M35 80l.2-1.4', '#6aa85e', .6)}</g>
  ${Pa('M34.6 87.4H43.2L42.4 94.6H35.4Z', B)}${Rc(34, 86.8, 9.8, 1.6, '#e0b25a', .5)}${Sk('M35 90.6H42.8', '#8a6424', .6)}
  <g fill="#8a6424">${Ci(36.6, 90.6, .35)}${Ci(38.9, 90.6, .35)}${Ci(41.2, 90.6, .35)}</g>${Sk('M36 88.4V94', '#f0d08a', .6, ' opacity=".6"')}`;
  const tools = `${El(51.6, 94, 3, .9, B)}${El(51.6, 94, 1, .3, '#6a4a20')}
  ${Rc(55.6, 89.4, 3.6, 5, '#26221e', .8)}${El(57.4, 89.4, 1.8, .5, '#8ab0c8')}
  ${Sk('M60.4 94.2L68.2 92.6M60.4 94.2L68 93.6', '#9aa4a8', .45)}${Ci(64, 94.1, .7, '#d9a84a')}`;
  const chair = `${Pa('M108.6 111.4Q108.6 108.4 111.6 108.4H139.6Q142.6 108.4 142.6 111.4Z', '#6e2c20')}${Sk('M110 109.2H141', '#9a4a36', .5)}<g fill="${B}">${[112, 118, 124, 130, 136].map((x) => `${Ci(x, 110.8, .35)}`).join('')}</g>`;
  const TUFT = [190, 198, 206, 214, 222].flatMap((x, i) => [[x, 85], [x + 4, 91], [x, 97]].filter(([xx]) => xx < 226));
  const arm = `${Sk('M186 82L226 82M186 88H226M186 94H226M190 82L198 97M198 82L206 97M206 82L214 97M214 82L222 97M198 82L190 97M206 82L198 97M214 82L206 97M222 82L214 97', '#5a2018', .35, ' opacity=".55"')}
  <g fill="#3e140e">${TUFT.map(([x, y]) => `${Ci(x, y, .55)}`).join('')}</g>
  ${Ln('M184 79.6Q206 77.2 228 79.6', '#b8604a', .9, ' opacity=".6" stroke-linecap="round"')}
  ${Ln('M175 96.6Q179 95 183 96.6M229 96.6Q233 95 237 96.6M181 104.4H231', '#b8604a', .8, ' opacity=".55" stroke-linecap="round"')}
  <g fill="${B}">${[174.6, 176.6, 178.6, 180.6, 182.6, 228.6, 230.6, 232.6, 234.6, 236.6].map((x) => `${Ci(x, 99, .42)}`).join('')}${[183, 189, 195, 201, 207, 213, 219, 225, 231].map((x) => `${Ci(x, 114.4, .42)}`).join('')}</g>
  ${Ci(181, 128.6, 1.4, B)}${Ci(231, 128.6, 1.4, B)}`;
  const table = `${Rc(257.2, 103, 1.6, 28, IRON)}${Rc(256.4, 110, 3.2, 1.4, '#4a4038', .5)}${Rc(256.4, 124, 3.2, 1.4, '#4a4038', .5)}
  <g fill="${IRON}" stroke="${B}" stroke-width=".5" vector-effect="non-scaling-stroke"><g transform="translate(258 133.2) scale(1 .3)">${gear(0, 0, 8.6, 12, 0)}</g></g>
  ${Pa('M245 101.2V103.2Q258 106 271 103.2V101.2Z', '#3a2414')}${El(258, 101.2, 13, 2.3, '#5a3a24', ` stroke="${B}" stroke-width=".45"`)}`;
  const kettle = `<g class="table-mug">
  <g class="ct-steam" fill="#fff">${[0, 1, 2].map((i) => `${Ci(245.6, 91.4, [1.2, 1.5, 1][i], 0, ` class="ct-puff ct-p${i}"`)}`).join('')}</g>
  ${Pa('M251.8 97.6L246.6 92.8L245.8 93.4L251 99.2Z', '#a0582e')}
  ${Pa('M251.4 99.8Q250.2 94.8 254 92.6H262Q265.8 94.8 264.6 99.8Z', 'url(#rs-clocktower-copper)')}${Sk('M251.6 98.4H264.4', '#7a4024', .5)}
  ${El(258, 92.6, 4.2, 1, '#c9783e')}${Ci(258, 91.4, .9, IRON)}
  ${Ln('M253.6 92.8Q253.6 87.6 258 87.6Q262.4 87.6 262.4 92.8', B, 1)}${Ln('M253.8 95.6Q253.8 94 255.6 93.6', '#ffd2a0', .6, ' opacity=".7"')}
  ${Sk('M249.8 100.4H266.2', IRON, .8)}</g>`;
  const lamp = `${Rc(281.6, 63.4, 7.2, 1.1, IRON, .5)}${Rc(283.4, 74, 5.6, 1.6, IRON, .6)}${Rc(283.4, 100, 5.6, 1.6, IRON, .6)}
  ${Pa('M280.6 137.6L281.6 129.6H289L290 137.6Z', IRON)}${Sk('M282 131.6H288.6', '#4a4038', .5)}
  ${Pa('M281.6 60.6L285.2 64.4L288.8 60.6Z', IRON)}${Rc(278.4, 58.8, 13.6, 2, IRON, .6)}
  ${Rc(279.2, 48.6, 12, 10.4, 0, 0, ' class="ct-glass"')}${Rc(284.2, 51.8, 2, 4.4, '#f4eee0', .6)}${Pa('M284.6 56.2H285.8V58.8H284.6Z', '#6a5a48')}
  ${Sk('M279.2 48.6V59M285.2 48.6V51.6M291.2 48.6V59', IRON, .9)}${Sk('M279.6 49.6L281.6 57.6', '#fff', .5, ' opacity=".25"')}
  ${Rc(277.6, 47.2, 15.2, 1.8, IRON, .5)}${Pa('M278.2 47.4L285.2 42.2L292.2 47.4Z', '#3a332c')}${Ci(285.2, 41.4, 1, IRON)}`;
  const HAMMOCK = 'M316 96C330 118 374 126 386 96L386 99.4C374 135 330 127 316 99.4Z';
  const hammock = `${[[304.2, 302.4], [392.8, 391]].map(([cx, x]) => `${Rc(x, 74, 3.6, 63, IRON)}${Rc(f(x - 1.4), 135.6, 6.4, 2.6, IRON, .6)}${Rc(f(x + .6), 74, .8, 61, '#fff', 0, ' opacity=".08"')}
  <g class="ct-fin" fill="${B}" color="${B}" style="transform-origin:${cx}px 71.6px">${gear(cx, 71.6, 4.8, 10, 0)}</g>${Ci(cx, 71.6, 1.2, IRON)}`).join('')}
  <g fill="#d9a84a" color="#d9a84a">${gear(392.8, 90, 3.2, 9, 0)}</g>${Ci(392.8, 90, .8, IRON)}${Ln('M394.6 86.4L396.6 88.4L394.2 88.8', IRON, .6)}
  ${Sk('M306 79L316 96M306 79L318.4 99.4M391 79L386 96M391 79L384 99.6', '#5a5048', .7, ' stroke-dasharray="1 .5"')}
  ${Pa(HAMMOCK, '#c9b07a')}${Ln('M316.4 97.6C330 121 374 129.6 385.8 97.6M316.4 98.6C330 123.6 374 132.6 385.8 98.6', '#8a2f2a', .5, ' opacity=".7"')}
  ${Ln('M316 96C330 118 374 126 386 96', '#e8d6a8', .6)}
  ${Rc(370.4, 97.8, 15, 6, '#ece2cc', 3, ' transform="rotate(-38 377.9 100.8)"')}`;
  const DIM = `M0 0H400V230H0Z${DISC}`;
  const props = `${planter}${tools}${chair}${arm}${table}${kettle}${lamp}${hammock}${Pa(DIM, 0, ' class="ct-dim" fill-rule="evenodd"')}`;

  // 빛: 가스등 (해질녘·밤엔 환하게, 잘 때는 파란 불씨만)
  const glow = `<g class="ct-lit">${El(285.2, 139, 34, 6, 'url(#rs-clocktower-halo)')}${Ci(285.2, 54, 40, 'url(#rs-clocktower-halo)')}${Rc(279.2, 48.6, 12, 10.4, 'url(#rs-clocktower-lit)')}
  ${El(285.2, 54, 1.6, 2.6, '#fff8e4', ' class="ct-mantle"')}${Sk('M279.2 48.6V59M285.2 48.6V51.6M291.2 48.6V59', IRON, .9)}</g>
  <g class="ct-pilot">${Ci(285.2, 57, 5, 'url(#rs-clocktower-blue)')}${Pa('M285.2 55.2Q284.4 56.4 284.5 57.1Q284.7 57.7 285.2 57.7Q285.7 57.7 285.9 57.1Q286 56.4 285.2 55.2Z', '#7ab0ff', ' class="ct-flame"')}</g>`;

  // 시간: d 낮, k 해질녘, n 밤(깨어 있음), s 잘 때 (잘 때는 늘 sky-night도 붙는다)
  const ST = { d: ':not(.sky-dusk):not(.sky-night)', k: '.sky-dusk', n: '.sky-night:not(.night)', s: '.night' };
  const when = (st, sel, body) => `${[...st].map((k) => `${R}${ST[k]} ${sel}`).join(', ')} { ${body} }`;
  const only = (m) => Object.entries(m).map(([c, st]) => `${R} .${c} { display: none; } ${when(st, `.${c}`, 'display: inline;')}`).join('\n  ');
  const opac = (sel, vals) => [...'dkns'].map((k, i) => (vals[i] == null ? '' : when(k, sel, `opacity: ${vals[i]};`))).join(' ');
  const T = { // 낮, 해질녘, 밤의 채움색
    b1: ['#9a5e46', '#a35e46', '#58382e'], b2: ['#8f5640', '#975440', '#503229'], b3: ['#a5694f', '#ad6a4e', '#603e33'], b4: ['#7a4634', '#7e4232', '#432a22'], b5: ['#b0785c', '#b87458', '#68463a'],
    beam: ['#3e2717', '#3e2414', '#261810'], plinth: ['#4a3426', '#4a3024', '#2a1e18'],
    town: ['#7a8aa0', '#5a3e5e', '#141a36'], town2: ['#5e6e86', '#4a3050', '#0e1228'],
  };
  const css = `
  ${R}:not(#rs) { --wall: #6a4838; --wall-line: #4a3426; --floor: #6e4c34; --floor-line: #4e3424; --wood: #6a4630; --wood-dark: #4a3020; --metal: ${IRON}; --frame: #4a3020;
    --blanket: url(#rs-clocktower-tartan); --blanket-dark: #d9b45a; --mug: #b8693a; --lamp: #ffd9a0; --laptop: #6a6258; --arm: #7a3426; --arm-dark: #5e271c; --rug: #6a2a24; --rug-line: #6a2a24; }
  ${R}.sky-dusk:not(#rs) { --wall: #6a4236; --floor: #6e4830; }
  ${R}.sky-night:not(#rs) { --wall: #3a2a24; --floor: #3e2c20; --floor-line: #2e2018; --wood: #4a3020; --wood-dark: #33211a; --arm: #5a261c; --arm-dark: #461d15; }
  ${R}.night:not(#rs) { --lamp: #8fb0ff; }
  ${R} .floor-line, ${R} .rug, ${R} .rug-line, ${R} .poster, ${R} .poster-sky, ${R} .hill1, ${R} .hill2, ${R} .win-bar, ${R} .sun, ${R} .cloud, ${R} .moon, ${R} .moon-cut, ${R} .star,
  ${R} .sky, ${R} .frame, ${R} .shade, ${R} .book1, ${R} .book2, ${R} .book3, ${R} .book4, ${R} .pot, ${R} .leaf, ${R} rect.wood[x="14"][y="44"], ${R} #scene > .table-mug,
  ${R} rect.wood[x="245"], ${R} rect.wood-dark[x="256"], ${R} rect.wood-dark[x="250"], ${R} rect.wood[x="388"], ${R} .pillow, ${R} .sheet, ${R} #scene > .blanket, ${R} #scene > .fold,
  ${R} #scene > rect.wood[x="300"], ${R} #scene > rect.wood-dark[x="300"], ${R} rect.wood-dark[x="389"], ${R} #blanketOver rect { display: none; }
  ${R} #blanketOver .blanket { d: path('M331 104.4Q356 113.6 384.4 99.4L386.4 103Q382 114 372 120.6Q360 126.4 346 124.4Q336 122.6 331 117.6Z'); }
  ${R} #blanketOver .fold { d: path('M331.4 105.6Q356 114.8 384.6 100.6'); stroke-width: 1; }
  ${Object.entries(T).map(([k, [d, e, n]]) => `${R} .ct-${k} { fill: ${d}; } ${R}.sky-dusk .ct-${k} { fill: ${e}; } ${R}.sky-night .ct-${k} { fill: ${n}; }`).join('\n  ')}
  ${R} .ct-bh { stroke: #c08066; stroke-width: .5; opacity: .45; } ${R}.sky-night .ct-bh { stroke: #6a4a3e; }
  ${R} .ct-sky { fill: url(#rs-clocktower-sd); } ${R}.sky-dusk .ct-sky { fill: url(#rs-clocktower-sk); } ${R}.sky-night .ct-sky { fill: url(#rs-clocktower-sn); }
  ${only({ 'ct-day': 'd', 'ct-dusk': 'k', 'ct-nite': 'ns', 'ct-win': 'kns', 'ct-late': 'ns', 'ct-pilot': 'ds', 'ct-lit': 'kn' })}
  ${R} .ct-iron { stroke: ${IRON}; fill: ${IRON}; } ${R} .ct-num { font: 600 4.3px 'Times New Roman', Times, serif; text-anchor: middle; dominant-baseline: central; }
  ${R} .ct-hands { fill: #1e1a16; } ${R}.sky-night .ct-hands { fill: #0c0f1e; stroke: #9aa6d0; stroke-width: .35; }
  ${R} .ct-hh, ${R} .ct-mh { transform-origin: ${CX}px ${CY}px; animation: rs-clocktower-ccw 43200s steps(1440) infinite; } ${R} .ct-mh { animation-duration: 3600s; animation-timing-function: steps(120); }
  ${R} .ct-pd, ${R} .ct-pk { visibility: hidden; } ${when('d', '.ct-pd', 'visibility: visible;')} ${when('k', '.ct-pk', 'visibility: visible;')}
  ${R} .ct-pd rect { fill: #ffe6a8; opacity: .3; } ${R} .ct-pk rect { fill: #ff9a50; opacity: .3; }
  ${R} .ct-glass { fill: #8a9aa0; opacity: .55; } ${R}.sky-night .ct-glass { fill: #2a3040; }
  ${R} .ct-dim { fill: #120a18; opacity: 0; } ${when('k', '.ct-dim', 'fill: #3a160c;')} ${opac('.ct-dim', [0, .12, .32, .12])}
  ${R} #lampGlow { cy: 54px; opacity: 0; } ${opac('#lampGlow', [null, null, null, .3])}
  ${R}.night .ct-steam { display: none; }
  ${R} .ct-w1 { transform-origin: 142px 29.7px; animation: rs-clocktower-ccw 390s steps(390) infinite; }
  ${R} .ct-w2 { transform-origin: 158.5px 39.5px; animation: rs-clocktower-cw 164.7s steps(165) infinite; }
  ${R} .ct-w3 { transform-origin: 156px 22px; animation: rs-clocktower-cw 60s steps(60) infinite; }
  ${R} .ct-pend { transform-origin: 156px 14.6px; animation: rs-clocktower-swing 1s ease-in-out infinite alternate; }
  ${R} .ct-drift { animation: rs-clocktower-drift 50s ease-in-out infinite alternate; }
  ${R} .ct-puff { opacity: 0; animation: rs-clocktower-puff 3s ease-out infinite; } ${R} .ct-p1 { animation-delay: -1s; } ${R} .ct-p2 { animation-delay: -2s; }
  ${R} .ct-mantle { animation: rs-clocktower-hiss 3s ease-in-out infinite; } ${R} .ct-flame { transform-box: fill-box; transform-origin: 50% 100%; animation: rs-clocktower-hiss 2.4s ease-in-out infinite; }
  @keyframes rs-clocktower-ccw { to { transform: rotate(-360deg); } }
  @keyframes rs-clocktower-cw { to { transform: rotate(360deg); } }
  @keyframes rs-clocktower-swing { from { transform: rotate(-3.2deg); } to { transform: rotate(3.2deg); } }
  @keyframes rs-clocktower-drift { from { transform: translateX(-3px); } to { transform: translateX(4px); } }
  @keyframes rs-clocktower-puff { 0% { opacity: 0; transform: translate(0, 0) scale(.6); } 20% { opacity: .6; } 100% { opacity: 0; transform: translate(-3px, -11px) scale(1.8); } }
  @keyframes rs-clocktower-hiss { 0%, 100% { opacity: 1; transform: scale(1); } 50% { opacity: .85; transform: scale(.94, 1.05); } }`;

  // 시계판(창)과 바닥 빛의 바늘은 그릴 때마다 지금 시각으로 맞춘다
  (window.MT_ROOMS = window.MT_ROOMS || {})['clocktower'] = { css, wall, get view() { return view(); }, get floor() { return floor(); }, props, glow };
})();
