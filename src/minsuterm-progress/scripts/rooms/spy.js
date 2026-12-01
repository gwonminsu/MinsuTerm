'use strict';
// 방 스타일: 비밀 요원 은신처 — 세계 시계가 걸린 은밀한 작전실 (MinsuTerm 진행도, 꾸미기 → 진행도 → 방 스타일)
// 벽의 세계 시계 셋(서울·런던·뉴욕)은 늘 그 도시의 실제 시각을 가리킨다. 창은 세로 블라인드 너머 도시다.
// 낮엔 블라인드를 반쯤 돌려 두어 햇빛이 바닥에 줄무늬로 들고, 해질녘엔 블라인드를 열어 노을 속 도시의 창이 하나둘 켜지며 은행원 등을 켠다.
// 밤엔 서치라이트가 하늘을 쓸고 그 빛이 블라인드 틈으로 바닥을 스쳐 가며, 탑 꼭대기 항공등이 깜박인다.
// 잘 때는 블라인드를 닫고 등을 끈다. 어둠 속에서 가짜 화분 속 카메라의 빨간 녹화등과 금고의 초록 잠금등만 깜박인다.
(() => {
  const R = '#room[data-room="spy"]';
  const K = `${R}.sky-dusk`, N = `${R}.sky-night`, Z = `${R}.night`, W = `${R}.sky-night:not(.night)`;
  const f = (v) => +v.toFixed(2);
  let seed = 9;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  // 짧게 쓰는 도형: 사각형, 칠한 길, 선, 원 (색을 비우면 CSS나 감싼 묶음의 색을 따른다)
  const r = (x, y, w, h, c, a = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}"${c ? ` fill="${c}"` : ''}${a && ' ' + a}/>`;
  const p = (d, c, a = '') => `<path d="${d}"${c ? ` fill="${c}"` : ''}${a && ' ' + a}/>`;
  const s = (d, c, w, a = '') => `<path d="${d}"${c ? ` stroke="${c}"` : ''} stroke-width="${w}" fill="none"${a && ' ' + a}/>`;
  const ci = (x, y, rr, c, a = '') => `<circle cx="${x}" cy="${y}" r="${rr}"${c ? ` fill="${c}"` : ''}${a && ' ' + a}/>`;
  const o = (v) => `opacity="${v}"`;
  // 잘 때 덮는 이불(#blanketOver)은 밤 그늘 위에 그려지므로 그늘(#0a1330, .34)만큼 미리 어둡게 칠한다
  const shade = (hex) => '#' + [0, 1, 2].map((i) => Math.round(parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) * .66 + [10, 19, 48][i] * .34).toString(16).padStart(2, '0')).join('');
  const stops = (st) => st.map(([q, c, op]) => `<stop offset="${q}" stop-color="${c}"${op == null ? '' : ` stop-opacity="${op}"`}/>`).join('');
  const lg = (id, st, a = 'x2="0" y2="1"') => `<linearGradient id="rs-spy-${id}" ${a}>${stops(st)}</linearGradient>`;
  const rg = (id, a, st) => `<radialGradient id="rs-spy-${id}" ${a}>${stops(st)}</radialGradient>`;
  const U = 'gradientUnits="userSpaceOnUse"', H = 'x2="1" y2="0"';

  // 세계 시계: 그 도시의 지금 시각(초)을 구해 바늘을 그 각도에서부터 실제 속도로 돌린다. 방을 그릴 때마다 다시 구한다
  const CLOCKS = [[90, 30, 'SEOUL', 'Asia/Seoul'], [117, 30, 'LONDON', 'Europe/London'], [144, 30, 'NEW YORK', 'America/New_York']];
  const secsIn = (tz) => {
    try {
      const pt = new Intl.DateTimeFormat('en-US', { timeZone: tz, hour: 'numeric', minute: 'numeric', second: 'numeric', hourCycle: 'h23' }).formatToParts(new Date());
      const g = (t) => +(pt.find((x) => x.type === t) || { value: 0 }).value;
      return (g('hour') % 24) * 3600 + g('minute') * 60 + g('second');
    } catch { const d = new Date(); return d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds(); }
  };
  const hand = (cls, cx, cy, len, w, c, period, sec) => {
    const t = sec % period;
    return `<path class="${cls}" d="M${cx} ${f(cy + len * .18)}V${f(cy - len)}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" transform="rotate(${f(t / period * 360)})" style="transform-origin:${cx}px ${cy}px;animation-delay:-${t}s"/>`;
  };
  const ticks = (cx, cy) => Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6, q = i % 3 ? 7.4 : 6.6; return `M${f(cx + q * Math.sin(a))} ${f(cy - q * Math.cos(a))}L${f(cx + 8.2 * Math.sin(a))} ${f(cy - 8.2 * Math.cos(a))}`; }).join('');
  const clocks = () => `${r(74, 15.4, 86, 36.4, 'url(#rs-spy-walnut)', 'rx="1.2"')}${r(74, 15.4, 86, .8, '#fff', o(.12))}
    ${CLOCKS.map(([x, y, name, tz]) => { const sec = secsIn(tz); return ci(x, y, 10.6, '#15181d') + ci(x, y, 9.3, '#ece8dc') + s(ticks(x, y), '#2a2d33', .6)
      + hand('sp-hh', x, y, 4.6, 1.6, '#15181d', 43200, sec) + hand('sp-mh', x, y, 8, .7, '#2a2d33', 3600, sec) + hand('sp-sh', x, y, 8, .35, '#c8282e', 60, sec) + ci(x, y, .9, '#c8282e')
      + r(x - 9.4, 43.2, 18.8, 4.6, '#c9a24a', 'rx=".5"') + `<text x="${x}" y="46.6" text-anchor="middle" font-family="system-ui, sans-serif" font-size="2.9" font-weight="800" letter-spacing=".25" fill="#2a1e12">${name}</text>`; }).join('')}`;

  // 창(171..239 × 15..63): 세로 블라인드 12장(간격 5.67). 넓이(돌린 정도)는 시간마다 CSS가 정한다
  const PX = 68 / 12;
  const louD = Array.from({ length: 12 }, (_, k) => `M${f(171 + PX * (k + .5))} 18.6V60.4`).join('');
  const gapD = Array.from({ length: 11 }, (_, k) => `M${f(171 + PX * (k + 1))} 18.6V60.4`).join('');

  const defs = `<defs>
    ${lg('walnut', [[0, '#5a4030'], [1, '#3e2c22']])}${lg('steel', [[0, '#6f7680'], [.4, '#d9dee3'], [.7, '#9aa2ab'], [1, '#5f666f']], H)}
    ${lg('green', [[0, '#3fa070'], [1, '#13452e']])}${lg('trench', [[0, '#c9ab78'], [.6, '#b4955f'], [1, '#937544']], H)}
    ${lg('sky-d', [[0, '#9fc3dc'], [1, '#dfe9ec']])}${lg('sky-k', [[0, '#3e3a6a'], [.5, '#c0607a'], [.82, '#f39a5e'], [1, '#fbc47e']])}${lg('sky-n', [[0, '#070a16'], [1, '#1a2242']])}
    ${lg('beam', [[0, '#e6f0ff', .0], [1, '#e6f0ff', .55]])}${lg('cone', [[0, '#ffe3a0', .55], [1, '#ffe3a0', 0]])}
    ${rg('lamp', `${U} cx="285" cy="66" r="44"`, [[0, '#ffd98a', .32], [1, '#ffd98a', 0]])}${rg('dot', 'r=".5"', [[0, '#ff3030', .9], [1, '#ff3030', 0]])}${rg('gdot', 'r=".5"', [[0, '#40ff90', .8], [1, '#40ff90', 0]])}
    <pattern id="rs-spy-cork" width="5" height="4" patternUnits="userSpaceOnUse"><rect width="5" height="4" fill="#a8845a"/>${ci(1.2, 1, .35, '#8a6840')}${ci(3.6, 2.8, .3, '#c49c6c')}${ci(4.4, .6, .25, '#7a5a36')}</pattern>
    <filter id="rs-spy-soft" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation=".4"/></filter>
    <clipPath id="rs-spy-win"><rect x="171" y="15" width="68" height="48"/></clipPath>
  </defs>`;

  // 벽: 위는 짙은 청회색, 아래는 호두나무 판벽. 서류철과 금고 선반, 세계 시계, 트렌치코트와 중절모, 단서판
  const wains = `${r(0, 76, 400, 40.4, '', 'class="sp-wain"')}${s(Array.from({ length: 13 }, (_, i) => `M${f(14 + i * 31)} 80V116`).join(''), '#000', .8, o(.25))}
    ${r(0, 74.6, 400, 3, 'url(#rs-spy-walnut)')}${r(0, 74.6, 400, .6, '#fff', o(.15))}${r(0, 77.6, 400, 1.2, '#000', o(.2))}`;
  const BIND = [['#34507e', 26], ['#7e3434', 25], ['#4a4f58', 26.6], ['#8a7a3a', 25.4], ['#3f5f4a', 26]];
  const shelf = `${BIND.map(([c, y], i) => { const x = 14 + i * 6; return r(x, y, 5.6, 46.6 - y, c, 'rx=".5"') + r(x + 1, y + 4, 3.6, 4.4, '#ece8dc') + ci(x + 2.8, 42.6, .9, '#1a1a1a', o(.6)) + r(x, y, .8, 46.6 - y, '#fff', o(.15)); }).join('')}
    ${r(46.6, 27.4, 20.6, 19.2, '#3d4148', 'rx="1.2"')}${r(48.2, 29, 17.4, 16, '#4c5159', 'rx=".8"')}${r(46.6, 27.4, 20.6, .7, '#fff', o(.2))}
    ${ci(55.6, 37, 4.2, '#2a2d33')}${ci(55.6, 37, 3.2, '#9aa2ab')}${s(Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4; return `M${f(55.6 + 2.4 * Math.cos(a))} ${f(37 + 2.4 * Math.sin(a))}L${f(55.6 + 3.1 * Math.cos(a))} ${f(37 + 3.1 * Math.sin(a))}`; }).join(''), '#2a2d33', .35)}
    ${ci(55.6, 37, 1.1, '#2a2d33')}${r(61.4, 33.4, 1.6, 7.2, '#b7bec6', 'rx=".6"')}${ci(63.8, 30.6, .7, '#1e4a2a', 'class="sp-safe"')}
    ${r(50.4, 23.4, 5.2, 4, '#26292e', 'rx="1.4"')}${r(57.4, 23.4, 5.2, 4, '#26292e', 'rx="1.4"')}${r(55, 24.4, 3, 1.8, '#3a3e44')}<g fill="#7a9ab8" ${o(.8)}>${ci(53, 25.4, 1)}${ci(60, 25.4, 1)}</g>
    ${r(12, 46.6, 56, 2.4, 'url(#rs-spy-walnut)', 'rx=".5"')}${p('M16 49H20L16 53ZM64 49H60L64 53Z', '#2e241e')}`;
  const coat = `${s('M258.2 19.4Q259 15.6 259.8 19.4', '#b8954a', .8)}
    ${p('M253.2 21.6L249.6 25.2L245.4 30.6L244.6 55L248.2 55.6L249.4 34Z', '#a88a56')}${p('M264.8 21.6L268.4 25.2L272.6 30.6L273.4 55L269.8 55.6L268.6 34Z', '#8f7444')}
    ${p('M259 20.4L253.2 21.6L249.6 25.2L248 38L248.4 71.4H269.6L270 38L268.4 25.2L264.8 21.6Z', 'url(#rs-spy-trench)', 'stroke="#7c6238" stroke-width=".4"')}
    ${p('M254 22.6L251.2 29.6L259 37.6ZM264 22.6L266.8 29.6L259 37.6Z', '#a5874f', 'stroke="#7c6238" stroke-width=".35"')}${s('M259 37.6V71.4', '#7c6238', .45)}
    ${r(248.2, 43.8, 21.6, 2.6, '#8a6c3c')}${r(257.4, 43.4, 3.4, 3.4, 'none', 'stroke="#d9c08a" stroke-width=".6"')}${s('M262 46.4L263.6 52', '#8a6c3c', 1)}
    <g fill="#5e4a2a">${[[255.4, 40], [262.6, 40], [255.4, 51], [262.6, 51], [255.4, 58], [262.6, 58]].map(([x, y]) => ci(x, y, .55)).join('')}</g>
    ${p('M251.2 19.8Q259 21.6 266.8 19.8Q265 18.6 263.6 18.6Q263.6 13 259 13.4Q254.4 13 254.4 18.6Q253 18.6 251.2 19.8Z', '#3a3530')}${r(254.4, 16.8, 9.2, 1.6, '#1a1716')}${s('M256.6 14.6Q259 16.4 261.4 14.6', '#2a2522', .5)}`;
  // 단서판: 사진, 지도 조각, 쪽지, 신문 오린 것, 압정과 붉은 실
  const PIN = [[314, 19.6], [338, 21.4], [368, 19.4], [386, 35.2], [317, 41], [351, 43], [331, 39]];
  const photo = (x, y, a) => `<g transform="rotate(${a} ${x + 6} ${y + 7})">${r(x, y, 12, 14, '#f4f2ea')}${r(x + 1, y + 1, 10, 9.4, '#5a6470')}${ci(x + 6, y + 4.6, 2, '#2a2e36')}${p(`M${x + 2} ${y + 10.4}Q${x + 6} ${y + 5.6} ${x + 10} ${y + 10.4}Z`, '#2a2e36')}</g>`;
  const board = `${r(302, 14, 92, 49, '#5a3e28', 'rx="1"')}${r(304, 16, 88, 45, 'url(#rs-spy-cork)')}
    ${photo(308, 19.6, -4)}${photo(332, 21.4, 3)}${photo(362, 19.4, -2)}
    <g transform="rotate(4 386 41)">${r(379.6, 35.2, 12.6, 12, '#cfe0e4')}${s('M380.4 39Q384 37.6 386 40T391.6 41M382 44.6L386 42.4L390.6 45.2', '#6d8ea0', .4)}${ci(386.4, 41, 1.6, 'none', 'stroke="#c8282e" stroke-width=".5"')}</g>
    ${r(324, 38.6, 15, 17, '#e4e1d6', 'transform="rotate(-2 331 47)"')}${s('M325.6 42h11.4M325.6 44h11.4M325.6 46h11.4M325.6 48h8M325.6 50h11.4M325.6 52h7', '#8a8a86', .5)}
    ${r(312, 41, 10, 9, '#f2d45c', 'transform="rotate(5 317 45)"')}${r(346, 43, 10, 9.4, '#f2d45c', 'transform="rotate(-6 351 47)"')}${s('M313.6 44.6h6M313.6 46.6h4.4M347.6 46.6h6M347.6 48.6h4', '#8a6a2a', .45)}
    ${s(`M${PIN.slice(0, 4).map((q) => q.join(' ')).join('L')}M338 21.4L351 43L368 19.4M317 41L331 39L351 43`, '#d22a2a', .5)}
    <g fill="#d22a2a">${PIN.map(([x, y]) => ci(x, y, .9)).join('')}</g>`;
  const wallFor = () => `${defs}${wains}${shelf}${clocks()}${coat}${board}`;

  // 창밖: 도시 스카이라인. 낮엔 맑음, 해질녘엔 노을과 하나둘 켜지는 창, 밤엔 서치라이트 두 줄기와 탑의 항공등, 잘 때는 늦은 밤
  const city = (() => {
    let far = '', near = '', w1 = '', w2 = '', x = 171;
    const bld = [];
    while (x < 239) { const w = 5 + rnd() * 6, top = 30 + rnd() * 16; bld.push([x, w, top]); x += w + .6; }
    bld.forEach(([bx, w, top], i) => {
      const nearOne = i % 2 === 1;
      const d = `M${f(bx)} 63V${f(top + (nearOne ? 6 : 0))}H${f(bx + w)}V63Z`;
      if (nearOne) near += d; else far += d;
      for (let yy = top + (nearOne ? 8 : 2); yy < 60; yy += 2.6) for (let xx = bx + 1; xx < bx + w - 1.4; xx += 2) {
        const q = rnd();
        if (q < .32) w1 += `M${f(xx)} ${f(yy)}h1v1.2h-1z`; else if (q < .6) w2 += `M${f(xx)} ${f(yy)}h1v1.2h-1z`;
      }
    });
    return { far, near, w1, w2 };
  })();
  const sky = (k) => r(171, 15, 68, 48, `url(#rs-spy-sky-${k})`, `class="sp-sk sp-sk-${k}"`);
  const beam = (x, cls) => `<g class="sp-sl ${cls}" style="transform-origin:${x}px 63px">${p(`M${x - .8} 63L${x + .8} 63L${x + 6} 4L${x - 6} 4Z`, 'url(#rs-spy-beam)')}</g>`;
  const view = `<g clip-path="url(#rs-spy-win)">${sky('d')}${sky('k')}${sky('n')}
      <g class="sp-v-d">${p('M176 26a3 3 0 0 1 3.2-3 4.2 4.2 0 0 1 7.6-.6 3 3 0 0 1 4.4 2.4 2.2 2.2 0 0 1-.4 4.4H177.4A1.9 1.9 0 0 1 176 26z', '#fff', o(.85))}</g>
      <g class="sp-v-k">${ci(222, 44, 8, '#ffd28a', o(.35))}${ci(222, 44, 4, '#ffe2a6')}</g>
      <g class="sp-v-n">${ci(226, 22, 3.4, '#f2f0e4')}${ci(227.4, 21, 3, '#0d1220')}${beam(188, 'b1')}${beam(222, 'b2')}</g>
      ${p(city.far, '', 'class="sp-far"')}${p(city.near, '', 'class="sp-near"')}
      ${r(206, 26, 1.2, 8, '', 'class="sp-near"')}${p(city.w1, '', 'class="sp-w1"')}${p(city.w2, '', 'class="sp-w2"')}${ci(206.6, 25.6, .8, '#ff3a3a', 'class="sp-air"')}
    </g>
    <g class="sp-blinds">${s(louD, '', 3, 'class="sp-lou"')}${s(louD, '', .5, 'class="sp-lou-sh"')}${s(louD.replace(/V60.4/g, 'V61.6').replace(/18.6V/g, '60V'), '#2a2e36', 1.6, 'class="sp-wt"')}
      ${s('M171 61.2H239', '#8a909a', .3, o(.8))}</g>
    ${r(170.6, 15, 68.8, 3.6, '#3a3f48', 'rx=".6"')}${r(170.6, 15, 68.8, .7, '#fff', o(.15))}${s('M237.4 18.6V50', '#9aa2ab', .5)}${ci(237.4, 50.4, .7, '#9aa2ab')}`;

  // 바닥: 앞뒤로 놓인 짙은 마룻널, 세계지도 러그(서울·런던·뉴욕을 잇는 붉은 항로), 블라인드로 든 빛
  const VX = (x0, y) => f(200 + (x0 - 200) * (y + 38.9) / 158.9);
  const boards = Array.from({ length: 21 }, (_, i) => 200 + (i - 10) * 21).map((x0) => `M${VX(x0, 120)} 120L${VX(x0, 230)} 230`).join('')
    + [[2, 131], [5, 148], [8, 128], [11, 166], [14, 140], [17, 158], [4, 196], [9, 212], [13, 188], [16, 205], [7, 175], [19, 190]].map(([i, y]) => { const x0 = 200 + (i - 10) * 21, x1 = x0 + 21; return `M${VX(x0, y)} ${y}L${VX(x1, y)} ${y}`; }).join('');
  const LANDS = 'M86 156Q100 152 122 154Q132 157 126 161Q116 163 110 166Q100 165 92 161Q84 159 86 156ZM114 167Q124 166 128 170Q126 176 120 180Q115 177 114 172ZM146 152.4Q154 151.4 156 154Q150 156 146 154Z'
    + 'M190 156Q200 152.6 212 155Q214 158 206 160Q198 160 192 159ZM192 162Q206 160 214 163Q216 170 208 177Q202 178 198 172Q192 168 192 162Z'
    + 'M214 154Q240 150 272 153Q290 156 284 161Q270 164 258 163Q246 167 236 164Q224 162 216 159ZM270 172Q280 170 288 172Q288 176 280 177Q272 176 270 172Z';
  const lp = (cls, m, inner) => `<g class="sp-lp ${cls}" transform="matrix(${m})">${inner}</g>`;
  const floor = `${s(boards, 'var(--floor-line)', .6)}${r(0, 120, 400, 5, '#000', o(.15))}
    <ellipse cx="201.4" cy="168.4" rx="152" ry="18.6" fill="#000" ${o(.25)}/><ellipse cx="200" cy="167" rx="152" ry="18" class="sp-ocean"/>
    <ellipse cx="200" cy="167" rx="145" ry="15.6" fill="none" stroke="#c9a24a" stroke-width="1"/><ellipse cx="200" cy="167" rx="152" ry="18" fill="none" stroke="#14334a" stroke-width="1.2"/>
    <g fill="none" stroke="#9fc4dc" stroke-width=".35" ${o(.35)}><path d="M56 167H344"/><ellipse cx="200" cy="167" rx="48" ry="15.4"/><ellipse cx="200" cy="167" rx="98" ry="15.4"/></g>
    ${p(LANDS, '', 'class="sp-land"')}
    ${s('M262 157.6Q232 148 201 155.6Q160 148 118 158', '#d22a2a', .7, 'stroke-dasharray="1.6 1"')}<g fill="#d22a2a">${ci(262, 157.6, 1.2)}${ci(201, 155.6, 1.2)}${ci(118, 158, 1.2)}</g>
    <g filter="url(#rs-spy-soft)">${lp('sp-lp-d', '1 0 -.25 -.95 15.75 183.85', s(gapD, '', 2.6, 'class="sp-lp-g"'))}${lp('sp-lp-k', '1 0 .8 -1.5 -50.4 218.5', s(gapD, '', 4, 'class="sp-lp-g"'))}
      <g class="sp-sweep">${lp('sp-lp-n', '1 0 -.1 -.85 6.3 177.55', s(gapD, '', 4, 'class="sp-lp-g"'))}</g></g>
    <g fill="#000" ${o(.18)}><ellipse cx="348" cy="138" rx="50" ry="2.6"/><ellipse cx="258" cy="136.6" rx="14" ry="1.4"/><ellipse cx="206" cy="133.8" rx="27" ry="1.8"/><ellipse cx="125" cy="136.6" rx="15" ry="1.4"/><ellipse cx="285" cy="137.6" rx="16" ry="1.4"/></g>`;

  // 소품: 카메라 숨긴 가짜 화분, 일급비밀 서류와 돋보기, 빨간 다이얼 전화, 서류 가방, 접이식 철제 의자, 회전 가죽 의자, 보온병, 서류 캐비닛과 은행원 등, 간이침대
  const LEAVES = [[34.4, 80.6, -40, 4.6], [44, 79.6, 38, 4.6], [36.6, 74.6, -18, 4.2], [42.6, 73.6, 22, 4.4], [39.4, 69.8, 2, 4], [32.6, 86, -64, 3.8], [46.2, 85.4, 60, 3.8]];
  const plant = `${s('M39.2 86.4V70.4M39 82L35 79M39.4 79.6L43.6 76.2M39.2 76L37 74', '#4a3a2a', .7)}
    ${LEAVES.map(([x, y, a, l]) => `<ellipse cx="${x}" cy="${y}" rx="${f(l * .5)}" ry="${f(l)}" transform="rotate(${a} ${x} ${y})" fill="#2f6a3e"/><path d="M${x} ${f(y - l * .9)}V${f(y + l * .9)}" stroke="#4f8a5a" stroke-width=".3" transform="rotate(${a} ${x} ${y})"/>`).join('')}
    ${ci(40.4, 80.2, 1.7, '#15181d')}${ci(40.4, 80.2, 1, '#2e4a6a')}${ci(40, 79.8, .35, '#cfe0ff')}${ci(42.2, 78.8, .45, '#5a1414', 'class="sp-rec"')}
    ${p('M33.6 86.2H44.4L43.4 94.5H34.6Z', '#2a2e36')}${r(33.2, 85.6, 11.6, 1.4, '#3a3f48', 'rx=".5"')}${r(34.6, 86.6, 1, 7, '#fff', o(.12))}`;
  const desk = `${p('M46.4 94.4L49.6 90.6H70.2L72.8 94.4Z', '#d8b878')}${p('M48 94.4L50.6 91.2H69.4L71.4 94.4Z', '#e6c98e')}${s('M53.4 93.4L63.4 92.2', '#c8282e', .9)}${r(64.6, 91.6, 3.6, 2.4, '#5a6470')}
    ${ci(58.4, 89.4, 2.2, '#cfe6f0', 'fill-opacity=".35" stroke="#2a2d33" stroke-width=".6"')}${s('M60 90.8L63.6 93.6', '#2a2d33', .9, 'stroke-linecap="round"')}
    ${p('M140.4 94.5L141.8 89.8H150.2L151.6 94.5Z', '#b8282e')}${p('M139.8 89.6Q139.8 87 142.2 87.4H149.8Q152.2 87 152.2 89.6L150.8 90Q150 88.8 149 89H143Q142 88.8 141.2 90Z', '#a0222a')}
    ${ci(146, 92.2, 1.9, '#f2ece0')}${ci(146, 92.2, .7, '#b8282e')}<g fill="#7a1a1e">${[0, 1, 2, 3, 4, 5, 6].map((i) => { const a = -2.4 + i * .62; return ci(f(146 + 1.35 * Math.cos(a)), f(92.2 + 1.35 * Math.sin(a)), .22); }).join('')}</g>
    ${s('M151.4 92.6Q153.4 93 152.2 95.4Q151 97.6 152.8 98.8', '#7a1a1e', .5)}${s('M28.4 94.9H151.6', '#fff', .4, o(.14))}
    ${r(79.6, 119, 22.4, 16.8, '#23252b', 'rx="1.6"')}${s('M86.6 119V116.8Q90.8 115 95 116.8V119', '#23252b', 1)}${r(79.6, 119, 22.4, .7, '#fff', o(.12))}${r(83.2, 120.4, 2.6, 1.4, '#c4cbd2')}${r(95.8, 120.4, 2.6, 1.4, '#c4cbd2')}${s('M80.2 127.4H101.4', '#15171b', .5)}`;
  // 책상 의자 자리: 접이식 철제 의자
  const chair = `${s('M113.2 90L111.4 136.4M136.8 90L138.6 136.4', '#6a717b', 1.4, 'stroke-linecap="round"')}${s('M112.6 128.6H137.4', '#5a6069', 1)}
    ${r(112.2, 88, 25.6, 8.6, '#4a515b', 'rx="1.8"')}${r(113, 88.6, 24, 1, '#fff', 'rx=".5" opacity=".14"')}
    ${s('M114.4 114L110.6 136.8M135.6 114L139.4 136.8', '#7a818b', 1.4, 'stroke-linecap="round"')}${p('M110.4 110.8Q110.4 109.2 112 109.2H138Q139.6 109.2 139.6 110.8V113Q139.6 114.4 138 114.4H112Q110.4 114.4 110.4 113Z', '#4a515b')}${s('M111.4 109.9H138.6', '#fff', .5, o(.16))}
    <g fill="#15171b">${ci(110.6, 137, .9)}${ci(139.4, 137, .9)}</g>`;
  // 창가 안락의자 자리: 단추로 누빈 검은 가죽 회전의자
  const TUFT = [[198, 73], [206, 73], [214, 73], [202, 80], [210, 80], [198, 87], [206, 87], [214, 87], [202, 94], [210, 94]];
  const exec = `${r(204.4, 100, 3.2, 6, '#2a2d33')}${p('M190.4 74.6Q190.4 63.4 206 63.4Q221.6 63.4 221.6 74.6L222.6 101Q222.6 104 219.6 104H192.4Q189.4 104 189.4 101Z', '#1f2228')}
    ${s('M194 69.6L198 73L202 69.6M202 69.6L206 73L210 69.6M210 69.6L214 73L218 69.6M198 73L202 80L206 73L210 80L214 73M198 87L202 80L206 87L210 80L214 87M198 87L202 94L206 87L210 94L214 87M194 76.4L198 73M194 76.4L198 87M218 76.4L214 73M218 76.4L214 87', '#30343c', .5)}
    <g fill="#0f1114">${TUFT.map(([x, y]) => ci(x, y, .7)).join('')}</g>${s('M193.6 66.6Q206 61.6 218.4 66.6', '#fff', .7, o(.12))}
    ${s('M184.4 110V99.4M227.6 110V99.4', '#a9b2b8', 1.2)}${r(176.6, 94.4, 14.4, 5.2, '#1f2228', 'rx="2.6"')}${r(221, 94.4, 14.4, 5.2, '#1f2228', 'rx="2.6"')}${s('M178 95.4H189.6M222.4 95.4H234', '#fff', .5, o(.12))}
    ${p('M182.4 103.6Q182.4 101.4 185 101.4H227Q229.6 101.4 229.6 103.6V109.2Q229.6 112.2 226.6 112.2H185.4Q182.4 112.2 182.4 109.2Z', '#23262d')}${s('M184 102.6H228', '#fff', .6, o(.14))}${s('M183 108.6H229', '#15171b', .6)}
    ${r(204.3, 112.2, 3.4, 13, 'url(#rs-spy-steel)')}${s('M206 125.4L183 130.4M206 125.4L229 130.4M206 125.6L196 133M206 125.6L216 133', '#a9b2b8', 1.8, 'stroke-linecap="round"')}
    <g fill="#15171b">${[[182.6, 131.8], [229.4, 131.8], [195.6, 134.4], [216.4, 134.4]].map(([x, y]) => ci(x, y, 1.9)).join('')}</g>`;
  // 작은 탁자 자리: 호두나무 보조 탁자, 보온병과 컵, 여러 나라 여권
  const table = `${s('M248.4 103L245.4 136.6M267.6 103L270.6 136.6', '#3a2a20', 1.6, 'stroke-linecap="round"')}${r(247, 118.6, 22, 2, '#4a3628')}${r(244.6, 100, 26.8, 3.4, 'url(#rs-spy-walnut)', 'rx=".6"')}${r(244.6, 100, 26.8, .6, '#fff', o(.15))}
    <g transform="rotate(-4 267 99)">${r(263.4, 98.4, 7.6, 1.6, '#7a2a30', 'rx=".3"')}${r(263.8, 97, 7.2, 1.4, '#24365e', 'rx=".3"')}${r(264.2, 95.8, 7, 1.2, '#2f5a3a', 'rx=".3"')}</g>
    <g class="table-mug"><path class="steam s1" d="M258.6 92q-1.6-2.2 0-4.4t0-4.4"/><path class="steam s2" d="M261 92q-1.6-2.2 0-4.4t0-4.4"/>
      ${r(249.8, 84, 6.8, 16, 'url(#rs-spy-steel)', 'rx="1.4"')}${r(250.6, 82.4, 5.2, 2, '#23252b', 'rx=".6"')}${r(249.8, 90, 6.8, 1.2, '#4a515b')}
      ${p('M257.6 95H262.6L262.2 99.4Q262 100 261.4 100H258.8Q258.2 100 258 99.4Z', 'url(#rs-spy-steel)')}<ellipse cx="260.1" cy="95.1" rx="2.5" ry=".6" fill="#3a2214"/></g>`;
  // 스탠드 자리: 네 칸짜리 서류 캐비닛 위의 초록 유리 은행원 등
  const cab = `${r(271.4, 74, 27.2, 63, '#5a616b', 'rx=".8"')}${r(271.4, 74, 27.2, 1, '#fff', o(.18))}
    ${[75.6, 90.4, 105.2, 120].map((y, i) => r(273.2, y, 23.6, 13.6, '#666e78', 'rx=".6"') + r(278.6, y + 3.2, 12.8, 2.2, '#c4cbd2', 'rx="1"') + r(281.4, y + 7.4, 7.2, 3, '#ece8dc', 'stroke="#9aa2ab" stroke-width=".3"') + (i === 2 ? p(`M276 ${y}l1.4-2.6h8l1 2.6Z`, '#d8b878') : '')).join('')}
    ${r(272.6, 136.2, 3, 1.4, '#2a2d33')}${r(294.4, 136.2, 3, 1.4, '#2a2d33')}
    ${r(280.6, 71.6, 8.8, 2.2, '#b8954a', 'rx=".6"')}<ellipse cx="285" cy="73.8" rx="6.4" ry="1" fill="#9a7a3a"/>${r(284.4, 62, 1.2, 9.8, '#c9a24a')}
    ${p('M274.4 62.8Q274.4 56.6 285 56.6Q295.6 56.6 295.6 62.8Z', 'url(#rs-spy-green)')}${r(273.8, 62.2, 22.4, 1.3, '#c9a24a', 'rx=".6"')}${s('M277 60.2Q285 57.2 293 60.2', '#9fe0bd', .5, o(.5))}
    ${s('M292 63.5V68', '#c9a24a', .35)}${ci(292, 68.4, .55, '#c9a24a')}`;
  // 침대 자리: 접이식 철제 간이침대, 줄무늬 매트리스, 회색 모포, 밑에 더플백
  const cot = `${r(354, 128.4, 30, 9, '#1f2228', 'rx="4.4"')}${s('M358 128.6V137M380 128.6V137', '#33373e', .7)}${s('M356 131.4H382', '#3e434b', .4)}${s('M362 128.6Q369 124 376 128.6', '#1f2228', 1)}
    ${s('M303 125V137.2M309 125V137.2M387 125V137.2M393 125V137.2M346 125L343.6 137.2M350 125L352.4 137.2M303 133H309M387 133H393', '#4a515b', 1.3)}
    <g fill="#15171b">${[[303, 137.6], [309, 137.6], [387, 137.6], [393, 137.6], [343.6, 137.6], [352.4, 137.6]].map(([x, y]) => ci(x, y, .9)).join('')}</g>
    ${p('M302.6 118.4V109Q302.6 106.2 305.4 106.2H390.6Q393.4 106.2 393.4 109V118.4Z', '#d9d6cc')}${s(Array.from({ length: 22 }, (_, i) => `M${f(306 + i * 4)} 106.6V118`).join(''), '#6a7a9a', .45, o(.55))}
    ${p('M354 106.4C352.4 106.4 351.6 105 352.2 103C352.8 100.2 354.6 98.6 357.8 98.4H381C384.2 98.6 385.8 100.2 386.4 102.8C386.8 105 386 106.4 384.4 106.4Z', '#eceae4')}${s('M356.6 100.4Q369 101.6 382.4 100.4', '#fff', .6, o(.7))}
    ${p('M303.4 118V110.8Q303.4 108.4 305.8 108.4H327.6Q330 108.4 330 110.8V118Z', '#4a5260')}${s('M303.6 112.6H329.8M303.6 115.4H329.8', '#3a404c', .5)}${s('M322 108.6V118M324.4 108.6V118', '#c9ccd2', .5, o(.7))}
    ${r(300, 118, 96, 7, '#3a3f48', 'rx="1"')}${r(300, 118, 96, .8, '#fff', o(.14))}${s('M301 123.6H395', '#23262d', .6)}`;
  const props = `${plant}${desk}${chair}${exec}${table}${cab}${cot}${p('M0 0H400V230H0ZM171 15V63H239V15Z', '', 'class="sp-dim" fill-rule="evenodd"')}`;

  // 빛: 은행원 등의 원뿔빛과 초록 갓, 녹화등, 금고 잠금등
  const glow = `<g class="sp-lamp"><rect x="230" y="20" width="110" height="110" fill="url(#rs-spy-lamp)"/>${p('M275 63.5H295L300.6 74.2H269.4Z', 'url(#rs-spy-cone)')}
      ${p('M274.4 62.8Q274.4 56.6 285 56.6Q295.6 56.6 295.6 62.8Z', '#5ad69a', o(.4))}<ellipse cx="285" cy="63.4" rx="9.6" ry="1" fill="#fff2c8"/></g>
    <g class="sp-recl">${ci(42.2, 78.8, 3.2, 'url(#rs-spy-dot)')}${ci(42.2, 78.8, .45, '#ff4040')}</g>
    <g class="sp-safel">${ci(63.8, 30.6, 2.2, 'url(#rs-spy-gdot)')}${ci(63.8, 30.6, .7, '#50ff98')}</g>`;

  // 바깥 색: [낮, 해질녘, 밤(잘 때 포함)]
  const PAL = { far: ['#9fb0c0', '#5e4a6e', '#141a2c'], near: ['#7b8a9a', '#3e3350', '#0c1020'], land: ['#4f8a5e', '#4f7f58', '#2f5a42'], ocean: ['#24557a', '#22506f', '#16344c'] };
  const none = ['.floor-line', '.rug', '.rug-line', '.poster', '.poster-sky', '.hill1', '.hill2', '.win-bar', '.sky', '.sun', '.cloud', '.moon', '.moon-cut', '.star', '.shade', '.book1', '.book2', '.book3', '.book4',
    '.pot', '.leaf', 'rect.wood[x="14"][y="44"]', '#scene > .table-mug', 'rect.metal[x="284"]', 'ellipse.metal', 'rect.wood-dark[x="137"]', 'rect.wood[x="108"]', 'rect.wood-dark[x="111"]',
    '#scene > .arm', '#scene > .arm-dark', 'rect.wood-dark[x="179"]', 'rect.wood-dark[x="229"]', 'rect.wood[x="245"]', 'rect.wood-dark[x="256"]', 'rect.wood-dark[x="250"]',
    '#scene > rect.wood[x="388"]', '#scene > .pillow', '#scene > .sheet', '#scene > .blanket', '#scene > .fold', '#scene > rect.wood[x="300"]', '#scene > rect.wood-dark[x="300"]',
    '#scene > rect.wood-dark[x="389"]', '#blanketOver .wood', '.sp-sk', '.sp-v-k', '.sp-v-n', '.sp-w1', '.sp-w2', '.sp-air', '.sp-lp-k', '.sp-lp-n', '.sp-lamp', '.sp-recl', '.sp-safel', '.sp-dim'];
  const css = `
  ${R}[viewBox][role] { --wall: #66717f; --wall-line: #241c18; --floor: #54453b; --floor-line: #3f332b; --wood: #4a3a30; --wood-dark: #2e241e; --frame: #2a2e36; --lamp: #ffd98a;
    --mug: #b9c0c8; --laptop: #9aa2ab; --screen: #0c1a14; }
  ${K}[viewBox][role] { --wall: #6c6576; --floor: #514036; --floor-line: #3c2f28; }
  ${N}[viewBox][role] { --wall: #2e3441; --wall-line: #15110f; --floor: #3a322d; --floor-line: #2a2420; --wood: #3a2e26; --wood-dark: #241c17; --laptop: #7d858e; }
  ${none.map((k) => `${R} ${k}`).join(', ')} { display: none; }
  ${R} #blanketOver .blanket { fill: ${shade('#4a5260')}; } ${R} #blanketOver .fold { stroke: ${shade('#3a404c')}; } ${R} #blanketOver .wood-dark { fill: ${shade('#3a3f48')}; }
  ${R} .frame { fill: #2a2e36; }
  ${R} .sp-wain { fill: #4e3a2e; } ${K} .sp-wain { fill: #4a362c; } ${N} .sp-wain { fill: #2e2420; }
  ${Object.entries(PAL).map(([k, [d, e, n]]) => `${R} .sp-${k} { fill: ${d}; } ${K} .sp-${k} { fill: ${e}; } ${N} .sp-${k} { fill: ${n}; }`).join(' ')}
  ${R} .sp-w1, ${R} .sp-w2 { fill: #ffd27a; }
  ${R} .sp-sk-d, ${K} .sp-sk-k, ${K} .sp-v-k, ${K} .sp-w1, ${N} .sp-sk-n, ${N} .sp-v-n, ${N} .sp-w1, ${W} .sp-w2, ${N} .sp-air, ${K} .sp-lp-k, ${W} .sp-lp-n,
  ${K} .sp-lamp, ${W} .sp-lamp, ${N} .sp-recl, ${Z} .sp-safel, ${W} .sp-dim, ${Z} .sp-dim, ${K} .sp-dim { display: inline; }
  ${K} .sp-sk-d, ${N} .sp-sk-d, ${K} .sp-v-d, ${N} .sp-v-d, ${K} .sp-lp-d, ${N} .sp-lp-d { display: none; }
  ${R} .sp-lou { stroke: #8c939c; } ${R} .sp-lou-sh { stroke: #5f666f; transform: translateX(1.25px); }
  ${K} .sp-lou, ${W} .sp-lou { stroke-width: 1.6; } ${K} .sp-lou-sh, ${W} .sp-lou-sh { transform: translateX(.55px); } ${K} .sp-lou { stroke: #9a8e96; }
  ${N} .sp-lou { stroke: #3e444e; } ${N} .sp-lou-sh { stroke: #2a2f37; } ${Z} .sp-lou { stroke-width: 5.5; } ${Z} .sp-lou-sh { transform: translateX(2.5px); }
  ${R} .sp-lp-d .sp-lp-g { stroke: #fff6da; opacity: .38; } ${R} .sp-lp-k .sp-lp-g { stroke: #ffa458; opacity: .24; } ${R} .sp-lp-n .sp-lp-g { stroke: #dce8ff; opacity: .3; }
  ${R} .sp-sweep { animation: rs-spy-sweep 11s ease-in-out infinite; }
  ${R} .sp-sl { animation: rs-spy-sl 11s ease-in-out infinite; } ${R} .sp-sl.b2 { animation: rs-spy-sl2 14s ease-in-out infinite; } ${Z} .sp-sl.b1 { display: none; }
  ${R} .sp-air { animation: rs-spy-blink 1.8s steps(1) infinite; }
  ${R} .sp-hh { animation: rs-spy-turn 43200s linear infinite; } ${R} .sp-mh { animation: rs-spy-turn 3600s linear infinite; } ${R} .sp-sh { animation: rs-spy-turn 60s steps(60) infinite; }
  ${R} .sp-recl { animation: rs-spy-rec 2s steps(1) infinite; } ${R} .sp-safel { animation: rs-spy-rec 3.4s steps(1) infinite; }
  ${R} .sp-dim { fill: #070b18; } ${W} .sp-dim { opacity: .2; } ${Z} .sp-dim { opacity: .14; } ${K} .sp-dim { fill: #3a2236; opacity: .08; }
  ${R} #lampGlow { opacity: 0; } ${K} #lampGlow { opacity: .55; } ${W} #lampGlow { opacity: .85; }
  @keyframes rs-spy-turn { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
  @keyframes rs-spy-sl { 0%, 100% { transform: rotate(-26deg); } 50% { transform: rotate(18deg); } }
  @keyframes rs-spy-sl2 { 0%, 100% { transform: rotate(24deg); } 50% { transform: rotate(-20deg); } }
  @keyframes rs-spy-sweep { 0%, 100% { transform: translateX(-46px); opacity: 0; } 35% { opacity: 1; } 50% { transform: translateX(10px); opacity: 1; } 65% { opacity: 0; } }
  @keyframes rs-spy-blink { 50% { opacity: .15; } }
  @keyframes rs-spy-rec { 0%, 55% { opacity: 1; } 56%, 100% { opacity: .15; } }`;

  (window.MT_ROOMS = window.MT_ROOMS || {})['spy'] = { css, get wall() { return wallFor(); }, view, floor, props, glow };
})();
