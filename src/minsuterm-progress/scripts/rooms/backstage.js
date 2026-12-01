'use strict';
// 방 스타일: 무대 분장실 — 전구 거울 앞에서 공연을 기다리는 방 (MinsuTerm 진행도, 꾸미기 → 진행도 → 방 스타일)
// 창 자리는 무대로 나가는 문이다. 살짝 열린 문틈으로 무대 쪽 빛이 새어 들어와 바닥에 가늘게 눕는다.
// 낮(리허설 날)엔 거울 전구를 끄고 문틈으로 하얀 작업등 빛이 든다. 해질녘(공연 30분 전)엔 거울 전구를 모두 켜고 문틈이 호박빛이 된다.
// 밤(공연 중)엔 문 위의 붉은 ON STAGE 램프가 켜지고, 문틈으로 무대 조명이 자홍·파랑·호박빛으로 바뀌며, 스포트라이트가 바닥을 비춘다.
// 잘 때(공연이 끝난 뒤)는 모든 불을 끄고, 빈 무대에 켜 두는 고스트 라이트의 희미한 빛만 문틈으로 샌다.
(() => {
  const R = '#room[data-room="backstage"]';
  const K = `${R}.sky-dusk`, N = `${R}.sky-night`, Z = `${R}.night`, W = `${R}.sky-night:not(.night)`;
  const f = (v) => +v.toFixed(2);
  // 짧게 쓰는 도형: 사각형, 칠한 길, 선 (색을 비우면 CSS나 감싼 묶음의 색을 따른다)
  const r = (x, y, w, h, c, a = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}"${c ? ` fill="${c}"` : ''}${a && ' ' + a}/>`;
  const p = (d, c, a = '') => `<path d="${d}"${c ? ` fill="${c}"` : ''}${a && ' ' + a}/>`;
  const s = (d, c, w, a = '') => `<path d="${d}"${c ? ` stroke="${c}"` : ''} stroke-width="${w}" fill="none"${a && ' ' + a}/>`;
  const ci = (x, y, rr, c, a = '') => `<circle cx="${x}" cy="${y}" r="${rr}"${c ? ` fill="${c}"` : ''}${a && ' ' + a}/>`;
  const o = (v) => `opacity="${v}"`;
  // 잘 때 덮는 이불(#blanketOver)은 밤 그늘 위에 그려지므로 그늘(#0a1330, .34)만큼 미리 어둡게 칠한다
  const shade = (hex) => '#' + [0, 1, 2].map((i) => Math.round(parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) * .66 + [10, 19, 48][i] * .34).toString(16).padStart(2, '0')).join('');
  const stops = (st) => st.map(([q, c, op]) => `<stop offset="${q}" stop-color="${c}"${op == null ? '' : ` stop-opacity="${op}"`}/>`).join('');
  const lg = (id, st, a = 'x2="0" y2="1"') => `<linearGradient id="rs-backstage-${id}" ${a}>${stops(st)}</linearGradient>`;
  const rg = (id, a, st) => `<radialGradient id="rs-backstage-${id}" ${a}>${stops(st)}</radialGradient>`;
  const U = 'gradientUnits="userSpaceOnUse"';
  const star = (cx, cy, ro, ri) => 'M' + Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? ri : ro; return `${f(cx + q * Math.cos(a))} ${f(cy + q * Math.sin(a))}`; }).join('L') + 'Z';

  // 거울 전구 18개: 위 8, 양옆 5씩
  const BULBS = [...[84, 92, 100, 108, 116, 124, 132, 140].map((x) => [x, 18]), ...[26, 36, 46, 56, 66].flatMap((y) => [[82, y], [144, y]])];

  const defs = `<defs>
    <pattern id="rs-backstage-paper" width="12" height="10" patternUnits="userSpaceOnUse"><rect class="bs-strb" width="6" height="10"/>${s('M6.4 0V10', '#e8c24a', .3, o(.3))}<path class="bs-dam" d="M9 2.2l.9 1.6-.9 1.6-.9-1.6zM3 7.2l.9 1.6-.9 1.6-.9-1.6z"/></pattern>
    ${lg('glass', [[0, '#a9bccb'], [.55, '#d8e1e7'], [1, '#b7c5cf']], 'x1="0" y1="0" x2="1" y2="1"')}
    ${lg('gold', [[0, '#f3d27a'], [.5, '#c9a24a'], [1, '#8a6a2a']])}
    ${lg('vel', [[0, '#b8323f'], [1, '#7c1a28']])}
    ${lg('leather', [[0, '#8a5530'], [1, '#5e3519']])}
    ${lg('gown', [[0, '#2a9184'], [1, '#155a52']], 'x2="1" y2="0"')}
    ${lg('carpet', [[0, '#6a1420'], [1, '#9c2434']])}
    ${lg('beam', [[0, '#fff4d6', .5], [1, '#fff4d6', .06]], `${U} x1="280" y1="60" x2="205" y2="152"`)}
    ${lg('spill', [[0, '#fff', .6], [1, '#fff', 0]], `${U} x1="0" y1="120" x2="0" y2="184"`)}
    ${rg('halo', 'r=".5"', [[0, '#fff3c8', .85], [.45, '#ffd98a', .3], [1, '#ffd98a', 0]])}
    ${rg('red', 'r=".5"', [[0, '#ff3a3a', .6], [1, '#ff3a3a', 0]])}
    ${rg('pool', 'r=".5"', [[0, '#fff4d6', .55], [.7, '#fff4d6', .25], [1, '#fff4d6', 0]])}
    ${rg('warm', `${U} cx="113" cy="44" r="78"`, [[0, '#ffd9a0', .3], [1, '#ffd9a0', 0]])}
    ${rg('ghost', 'r=".5"', [[0, '#fff1cc', .5], [1, '#fff1cc', 0]])}
    <clipPath id="rs-backstage-mir"><rect x="86" y="22" width="54" height="48" rx="1.5"/></clipPath>
  </defs>`;

  // 벽: 줄무늬 벽지, 금빛 의자 띠, 아래쪽 판벽. 왼쪽부터 가발 선반, 전구 거울, 무대 문, 의상, 가면 장식, 공연 포스터
  const panels = Array.from({ length: 10 }, (_, i) => r(4 + i * 40, 88, 34, 23, '', 'class="bs-pan" rx=".8"')).join('');
  const shelf = `${p('M12 48.4C16 53 20 50 24 53.6C28 50.4 32 53.4 36 51C40 54 44 50.6 48 53.2C52 50.4 56 53.6 60 50.8C63 52.6 66 51 68 48.4Z', '#f08ab2')}
    ${s('M14 50.6l1.4 1.4M19 51.6l1.2 1.4M25 52.6l1 1.4M31 51.8l1.2 1.4M37 52.4l1.2 1.4M43 52.2l1 1.4M49 52.4l1.2 1.4M55 52.6l1 1.4M61 51.6l1.2 1.4', '#f6b3cc', .8, 'stroke-linecap="round"')}
    ${r(12, 45.8, 56, 2.6, '#8a5a34', 'rx=".6"')}${r(12, 45.8, 56, .6, '#fff', o(.22))}
    ${r(19.6, 39.6, 4.8, 6.2, '#efe6dc')}${r(17.6, 44.6, 8.8, 1.2, '#d9cdbd', 'rx=".5"')}<ellipse cx="22" cy="34" rx="5.2" ry="6.2" fill="#efe6dc"/>
    <g fill="#e8b04a">${[[17.4, 31, 3], [19.8, 27.6, 3.2], [23.8, 27.2, 3.3], [26.8, 30.2, 3], [16.8, 35.2, 2.6], [27.4, 35, 2.6], [17.6, 38.8, 2.2], [26.6, 38.8, 2.2]].map(([x, y, q]) => ci(x, y, q, '')).join('')}</g>
    <g fill="#c98f2e" ${o(.7)}>${[[18.6, 32, 1.4], [22, 28.6, 1.5], [25.6, 31.2, 1.4], [17.8, 36.4, 1.1], [26.2, 36.2, 1.1]].map(([x, y, q]) => ci(x, y, q, '')).join('')}</g>
    ${r(37.6, 39.6, 4.8, 6.2, '#efe6dc')}${r(35.6, 44.6, 8.8, 1.2, '#d9cdbd', 'rx=".5"')}<ellipse cx="40" cy="34" rx="5.2" ry="6.2" fill="#efe6dc"/>
    ${p('M33.4 39C32.8 31 35.4 26.6 40 26.6C44.6 26.6 47.2 31 46.6 39L44.2 39C44.6 35.2 43.6 32.6 41.8 31.6H38.2C36.4 32.6 35.4 35.2 35.8 39Z', '#2a2430')}${s('M34.6 30.6Q40 27.4 45.4 30.6', '#e8e4ee', .8)}
    ${p('M52.2 39.8H58.2L57.6 45.8H52.8Z', '#e9c7cf')}${s('M53.4 40L52 33.4M55 40V32.6M56.6 40L58 34', '#3a2a2a', .7)}
    ${ci(51.9, 33, .9, '#f2b8c8')}${ci(55, 32, .8, '#7a4a3a')}${ci(58.1, 33.6, .9, '#d08a6a')}${ci(63.4, 43.8, 2.4, '#f6c6d2')}${ci(63, 43.2, .9, '#fff', o(.6))}`;
  const mirror = `${r(78, 14, 70, 60, '#efe2cc', 'rx="3"')}${r(78.6, 14.6, 68.8, 58.8, 'none', 'rx="2.6" stroke="#c9b79b" stroke-width=".6"')}
    ${r(86, 22, 54, 48, '', 'class="bs-glass" rx="1.5"')}
    <g clip-path="url(#rs-backstage-mir)">${p('M98 22H110L90 70H86V50Z', '#fff', o(.22))}${p('M114 22H118L96 70H92Z', '#fff', o(.15))}
      ${r(118, 46, 26, 26, '#000', 'opacity=".06"')}${s('M122 48V70M128 48V70M134 48V70', '#000', .6, o(.08))}</g>
    ${r(86, 22, 54, 48, 'none', 'rx="1.5" stroke="#b9a587" stroke-width=".7"')}
    <g transform="rotate(-8 92 62)">${r(88.4, 57, 7.4, 8.6, '#fbfaf4')}${r(89.2, 57.8, 5.8, 5.4, '#6a8aa8')}${ci(92.1, 60.2, 1.3, '#f3c9a8')}</g>
    <g transform="rotate(7 135 29)">${r(131.4, 24.6, 8, 6, '#ffe58a')}${s('M132.4 26.6h5.4M132.4 28.4h3.6', '#a8323a', .45)}</g>
    ${BULBS.map(([x, y]) => ci(x, y, 2.3, '#c9a24a') + ci(x, y, 1.75, '', 'class="bs-bulb"')).join('')}`;
  // 무대 문: 금별과 이름판, 손잡이, 경첩. 오른쪽 문틈으로 빛이 샌다. 위에 ON STAGE 램프
  const door = `${r(165.4, 12, 79.2, 108, '#3a2420')}${r(167.4, 14, 75.2, 106, '#2a1814')}
    ${r(171.4, 17, 66.2, 103, '#6a2a30')}${r(171.4, 17, 66.2, 1.2, '#fff', o(.1))}${r(235.4, 17, 2.2, 103, '#000', o(.28))}
    <g fill="none" stroke="#4e1a20" stroke-width=".9">${r(177, 24, 55, 34, '', 'rx="1"')}${r(177, 64, 26.2, 50, '', 'rx="1"')}${r(205.8, 64, 26.2, 50, '', 'rx="1"')}</g>
    ${s('M177.6 58.6H232.6M177.6 114.6H203.8M206.4 114.6H232.6', '#8a3a40', .6)}
    ${p(star(204.5, 36, 8, 3.4), 'url(#rs-backstage-gold)')}${p(star(204.5, 36, 8, 3.4), 'none', 'stroke="#8a6a2a" stroke-width=".4"')}${r(196.6, 46.2, 15.8, 4.4, '#c9a24a', 'rx=".6"')}${s('M199.4 48.4h10.2', '#5a3a1a', .5)}
    ${r(231.4, 68.6, 2.4, 7.4, '#b38b3a', 'rx=".8"')}${ci(232.6, 71.6, 1.6, '#e2be62')}${ci(232.2, 71.1, .5, '#fff', o(.6))}
    ${r(170.6, 26, 2, 4.4, '#b38b3a')}${r(170.6, 100, 2, 4.4, '#b38b3a')}
    ${r(237.6, 17, 1.8, 103, '', 'class="bs-crack"')}
    ${s('M205 0V2.6', '#1e1a1c', .8)}${r(185, 2.6, 40, 8.6, '#1e1a1c', 'rx="1"')}${r(186.6, 4, 36.8, 5.8, '#4a1a1e', 'rx=".6"')}
    <text x="205" y="8.55" text-anchor="middle" font-family="system-ui, sans-serif" font-size="4.4" font-weight="800" letter-spacing=".5" fill="#2a0d10">ON STAGE</text>`;
  // 의상 걸이: 스팽글 드레스
  const gown = `${s('M260 14.6Q261.6 14.6 261.6 16.2T260 17.8L260 19.4', '#9a9fa6', .6)}${s('M251.6 23.6L260 19.4L268.4 23.6Z', '#9a9fa6', .7)}
    ${p('M255.4 23.4Q257.4 26 260 26Q262.6 26 264.6 23.4L264.8 34.6Q262.6 36 260 36Q257.4 36 255.2 34.6Z', 'url(#rs-backstage-gown)')}
    ${p('M255.2 34.4Q260 36.6 264.8 34.4Q270.4 50 273 70Q260 73 247 70Q249.6 50 255.2 34.4Z', 'url(#rs-backstage-gown)')}
    ${s('M257.6 37L254 69.6M260 37.4V71M262.4 37L266 69.6', '#0f4640', .45, o(.6))}${s('M255.2 34.6Q260 36.8 264.8 34.6', '#e8c24a', .8)}
    <g class="bs-seq" fill="#bff3e8">${[[257, 29], [262, 30.6], [253.6, 50], [258.4, 46], [263, 54], [266.6, 61], [251.6, 63], [259.6, 64.6], [255.4, 57]].map(([x, y]) => ci(x, y, .5, '')).join('')}</g>`;
  // 희극·비극 가면과 공연 포스터(백조)
  const mask = (x, y, a, c, happy) => `<g transform="translate(${x} ${y}) rotate(${a})">${p('M-6-6.6Q0-9.4 6-6.6Q6.8 2 3.8 6.6Q0 9.4-3.8 6.6Q-6.8 2-6-6.6Z', c, 'stroke="#8a6a2a" stroke-width=".4"')}
      ${p(happy ? 'M-4.4-2.4Q-2.8-4.6-1.2-2.4Q-2.8-3.2-4.4-2.4ZM1.2-2.4Q2.8-4.6 4.4-2.4Q2.8-3.2 1.2-2.4Z' : 'M-4.4-3.6Q-2.8-1.6-1.2-3Q-2.8-2.2-4.4-3.6ZM1.2-3Q2.8-1.6 4.4-3.6Q2.8-2.2 1.2-3Z', '#2a1a1a', 'stroke="#2a1a1a" stroke-width=".7" stroke-linejoin="round"')}
      ${p(happy ? 'M-3.4 2Q0 6.4 3.4 2Q0 3.6-3.4 2Z' : 'M-3 4.6Q0 1 3 4.6Q0 3.2-3 4.6Z', '#2a1a1a')}</g>`;
  const deco = `${s('M306 30Q312 26 318 31T330 32T342 28', '#a8283a', 1.4, 'stroke-linecap="round"')}${mask(318, 36, -12, '#e8c24a', true)}${mask(331, 40, 12, '#ece6dc', false)}
    ${r(347, 15.4, 46, 49.6, 'url(#rs-backstage-gold)', 'rx=".8"')}${r(349.6, 18, 40.8, 44.4, '#1d2a5a')}
    ${p('M386 24.4A5 5 0 1 1 380.4 20.2A4 4 0 1 0 386 24.4Z', '#f3d27a')}${p(star(357, 24, 1.6, .6), '#f3d27a')}${p(star(364.6, 30, 1.1, .4), '#f3d27a')}
    ${p('M356 47.4C358 42 363.4 41 368 43.4C370.6 39.4 371.6 34.6 369.6 31.6C368.6 30 366.4 30.2 365.6 31.8L364.2 31.4C365.4 28.6 369.2 28.2 371.4 30.6C374.2 33.8 373.4 39.6 370.6 44.2C374.4 44.4 378.4 42.6 381.4 40C380.6 45.4 375.6 49.6 368 49.8C362.6 50 358.4 49.4 356 47.4Z', '#f4f2ee')}
    ${s('M352 50.6Q370 48.6 388 50.6', '#6f86c8', .6, o(.7))}${r(349.6, 53, 40.8, 6.4, '#a8283a')}${s('M356 55.4h28M360 57.4h20', '#f3d27a', .6)}`;
  const wall = `${defs}${r(0, 5, 400, 74, 'url(#rs-backstage-paper)')}${r(0, 0, 400, 5.4, '#2e1520')}${r(0, 4.6, 400, .8, '#c9a24a')}${r(0, 5.4, 400, 2, '#000', o(.12))}
    ${r(0, 82.6, 400, 34, '', 'class="bs-wain"')}${panels}${r(0, 78.6, 400, 4.4, 'url(#rs-backstage-gold)')}${r(0, 83, 400, 1.2, '#000', o(.15))}
    ${shelf}${mirror}${door}${gown}${deco}`;

  // 바닥: 짙게 칠한 무대 마루, 문에서 앞으로 깔린 붉은 카펫, 문틈 빛, 스포트라이트 빛 웅덩이
  const SEAMS = [124.6, 129.8, 135.8, 142.8, 151, 160.6, 171.8, 185, 200.4, 218];
  const JOINTS = [[60, 0, 1], [262, 0, 1], [140, 1, 2], [330, 1, 2], [30, 2, 3], [232, 2, 3], [118, 3, 4], [372, 3, 4], [64, 4, 5], [300, 4, 5], [150, 5, 6], [24, 6, 7], [338, 6, 7], [96, 7, 8], [290, 7, 8], [180, 8, 9], [44, 9, 10], [362, 9, 10]];
  const floor = `${s(SEAMS.map((y) => `M0 ${y}H400`).join('') + JOINTS.map(([x, a, b]) => `M${x} ${[120, ...SEAMS][a]}V${[120, ...SEAMS, 230][b]}`).join(''), 'var(--floor-line)', .7)}
    ${s('M20 127.4q40-.6 80 0M240 139.4q50-.6 100 0M60 156q60-.8 120 0M260 178q60-.8 120 0M30 192.6q50-.8 100 0M220 209q70-.9 140 0', '#fff', .5, o(.07))}
    ${p('M184 120.4H226L282 230H118Z', 'url(#rs-backstage-carpet)', 'class="bs-carpet"')}${s('M188.6 120.6L127.6 230M221.4 120.6L272.4 230', '#e8c24a', 1.1)}${s('M184 120.4L118 230M226 120.4L282 230', '#5e1018', .8)}
    ${p('M237.4 120.4H239.6L268 184H247Z', 'url(#rs-backstage-spill)', 'class="bs-spill"')}
    <ellipse class="bs-pool" cx="205" cy="152" rx="32" ry="7.4" fill="url(#rs-backstage-pool)"/>
    <g fill="#000" ${o(.18)}><ellipse cx="348" cy="138.2" rx="50" ry="2.6"/><ellipse cx="258" cy="135.6" rx="15" ry="1.6"/><ellipse cx="206" cy="131.6" rx="27" ry="2"/><ellipse cx="125.4" cy="136.4" rx="15" ry="1.5"/><ellipse cx="286" cy="137.6" rx="14" ry="1.4"/></g>`;

  // 소품: 꽃다발, 화장 도구, 벨벳 화장 의자, STAR 감독 의자, 벨벳 천 덮은 탁자와 찻잔·목캔디, 스포트라이트, 의상 트렁크 소파
  const ROSES = [[33.6, 76.6, 2.4, '#c8283a'], [38.6, 73.4, 2.6, '#e0405a'], [43.6, 76.2, 2.4, '#c8283a'], [36, 80.4, 2.2, '#f28aa0'], [41.4, 80.6, 2.2, '#f5b3c2'], [38.8, 77.8, 2.1, '#fff0f0']];
  const bouquet = `${s('M37.4 86L34.4 77M38.8 86L38.6 74M40.2 86L43.4 77M38.2 86L36.2 81M39.6 86L41.4 81', '#3f7a3e', .7)}
    <g fill="#4f8a44">${[[33, 81, -30], [45, 80.4, 30], [36.4, 84.2, -50], [42.6, 84, 50]].map(([x, y, a]) => `<ellipse cx="${x}" cy="${y}" rx="2.6" ry="1.1" transform="rotate(${a} ${x} ${y})"/>`).join('')}</g>
    ${ROSES.map(([x, y, q, c]) => ci(x, y, q, c) + s(`M${f(x - q * .5)} ${f(y)}a${f(q * .5)} ${f(q * .5)} 0 1 1 ${f(q * .6)} ${f(q * .3)}`, '#000', .35, o(.3))).join('')}
    <g fill="#fff">${[[31.6, 73.6], [35.6, 71.4], [42.2, 71.8], [46, 73.2], [31, 79], [46.4, 79.6], [37, 70.6]].map(([x, y]) => ci(x, y, .55, '')).join('')}</g>
    ${r(35.2, 83.6, 7.6, 10.9, '#dfeef0', 'fill-opacity=".35" stroke="#eef6f6" stroke-width=".4" rx=".8"')}${r(35.6, 88, 6.8, 6.1, '#bfe0ea', o(.45))}
    ${p('M36.2 86.4L39 87.6L41.8 86.4L41.8 88.6L39 87.6L36.2 88.6Z', '#e8c24a')}${s('M44.2 86V75.6', '#6a8a5a', .4)}${r(43, 72.2, 5.2, 3.6, '#fbf7ee', 'transform="rotate(8 45.6 74)"')}`;
  const makeup = `${r(47.4, 88, 6, 6.5, '#e9a8b8', 'rx=".8"')}${s('M48.6 88.2L47 81.6M50.4 88.2V80.6M52.2 88.2L54 82', '#2b2228', .7)}${s('M47 81.6l-.3-1.6M50.4 80.6V79M54 82l.4-1.6', '#d9b48a', 1.1, 'stroke-linecap="round"')}
    ${p('M57 89.6H62.4L63 94.5H56.4Z', '#f2b8c8', 'stroke="#e9a0b4" stroke-width=".3"')}${r(58.4, 87.6, 2.6, 2.2, '#c9a24a', 'rx=".4"')}${r(57.6, 90.6, 1, 3.2, '#fff', o(.45))}
    <ellipse cx="144.4" cy="93.8" rx="4" ry="1" fill="#d9a48a"/><ellipse cx="144.4" cy="93.4" rx="3.2" ry=".7" fill="#f2d0bc"/>${p('M141 93.4Q141.4 89 144.4 88.6Q147.4 89 147.8 93.4Z', '#c78a74', o(.85))}
    ${r(148.8, 89.2, 2.2, 5.3, '#c9a24a', 'rx=".3"')}${p('M149 89.2V87Q149.9 85.8 150.8 87V89.2Z', '#c8283a')}
    ${ci(56, 105.5, 1.3, 'url(#rs-backstage-gold)')}${s('M28.4 94.9H151.6', '#fff', .4, o(.3))}`;
  // 책상 의자 자리: 단추로 누빈 둥근 벨벳 의자, 금빛 다리
  const stool = `${s('M113.6 116L112 135.6M137.4 116L139 135.6M120 116.4L119.6 133.4M131 116.4L131.4 133.4', '#c9a24a', 1.3, 'stroke-linecap="round"')}${s('M113.2 127.4H137.8', '#b38b3a', .8)}
    ${r(110.2, 110.2, 30.6, 6.4, 'url(#rs-backstage-vel)', 'rx="2.8"')}<ellipse cx="125.5" cy="110.4" rx="15.2" ry="2.4" fill="#c8404c"/>
    <g fill="#7c1a28">${ci(118, 110.4, .55, '')}${ci(125.5, 110.6, .55, '')}${ci(133, 110.4, .55, '')}</g>${s('M110.8 115.6H140.2', '#e8c24a', .8, 'stroke-dasharray=".7 .6"')}`;
  // 창가 안락의자 자리: 높은 감독 의자(분장 의자). 검은 캔버스 등받이에 STAR
  const director = `${s('M182 108L230 131M230 108L182 131', '#3a2a24', 2, 'stroke-linecap="round"')}${s('M180.6 94.6V131.4M231.4 94.6V131.4M181 121H231', '#4a3428', 2.2, 'stroke-linecap="round"')}
    ${s('M184.6 104V66.4M227.4 104V66.4', '#4a3428', 2.6, 'stroke-linecap="round"')}${r(185.8, 70, 40.4, 15, '#1e1e24')}${r(185.8, 70, 40.4, 1.2, '#fff', o(.1))}
    <text x="206" y="80.2" text-anchor="middle" font-family="system-ui, sans-serif" font-size="7" font-weight="800" letter-spacing="1.2" fill="#e8c24a">STAR</text>
    ${r(177.4, 93, 57.2, 2.8, '#5a4030', 'rx="1.4"')}${r(177.4, 93, 57.2, .7, '#fff', o(.15))}${p('M182.8 101.4H229.2V104.6Q206 109 182.8 104.6Z', '#1e1e24')}${s('M183.4 101.8H228.6', '#3a3a44', .6)}`;
  // 작은 탁자 자리: 금술 단 벨벳 천을 덮은 둥근 탁자, 찻잔과 받침, 뚜껑 연 목캔디 통
  const table = `${r(254.4, 127.4, 7.2, 6, 'url(#rs-backstage-gold)')}<ellipse cx="258" cy="134.4" rx="7" ry="1.6" fill="#b38b3a"/>
    ${p('M244.6 100.6Q243.6 115 242.4 128.4Q246 129.6 249.4 128.2Q252.4 129.8 255.6 128.4Q258.8 129.8 262 128.4Q265.2 129.8 268.4 128.2Q271.4 129.4 273.6 128.4Q272.4 115 271.4 100.6Z', 'url(#rs-backstage-vel)')}
    ${s('M249 102.4Q248 115 247.4 128.6M256 102.6V128.8M263.4 102.4Q264 115 264.8 128.6', '#5e1220', .6, o(.6))}${s('M242.6 128.6Q258 131 273.4 128.6', '#e8c24a', 1.1, 'stroke-dasharray=".8 .6"')}
    <ellipse cx="258" cy="100.6" rx="13.6" ry="2" fill="#c8404c"/>
    <ellipse cx="266.4" cy="96.2" rx="3.6" ry="2.6" fill="#3aa88a" stroke="#e8c24a" stroke-width=".4"/><ellipse cx="266" cy="99.6" rx="3.8" ry="1.2" fill="#2f8a72"/><ellipse cx="266" cy="99.3" rx="3" ry=".8" fill="#f2c04a"/>
    <g fill="#e89a2a">${ci(265, 99.2, .55, '')}${ci(266.6, 99, .55, '')}</g>
    <g class="table-mug"><path class="steam s1" d="M253 90q-1.6-2.2 0-4.4t0-4.4"/><path class="steam s2" d="M256 90q-1.6-2.2 0-4.4t0-4.4"/>
      <ellipse cx="254.6" cy="99.8" rx="5.6" ry="1.1" fill="#fbf7f2" stroke="#e0d4c4" stroke-width=".3"/>${s('M258.6 94.4Q261.4 94.2 261 96.2Q260.6 97.8 258 97.6', '#fbf7f2', .9)}
      ${p('M250.4 93.2H258.8Q258.6 98.4 254.6 98.9Q250.6 98.4 250.4 93.2Z', '#fbf7f2')}<ellipse cx="254.6" cy="93.3" rx="4.2" ry=".8" fill="#c8823a"/>${s('M250.6 94.2Q254.6 95 258.6 94.2', '#d9b04a', .45)}${ci(254.6, 96.4, .7, '#e8708a')}</g>`;
  // 스탠드 자리: 삼각대 위의 무대용 스포트라이트. 낮엔 아래로 돌려 두고, 공연 중엔 켜서 바닥을 비춘다
  const spot = `${s('M286 121L274.4 137.2M286 121L297.6 137.2M286 121.4V136.6', '#26242a', 1.4, 'stroke-linecap="round"')}${r(285, 64, 2, 58, '#3a383e')}${r(283.6, 96, 4.8, 1.6, '#3a383e', 'rx=".6"')}
    ${s('M286 64V60.8M280.6 56.4Q280.6 62.2 286 62.2Q291.4 62.2 291.4 56.4', '#3a383e', 1.4)}
    <g transform="rotate(-48 286 55)">${r(277, 49.6, 19, 10.8, '#2a292e', 'rx="2"')}${s('M282 49.8V60.2M285.4 49.8V60.2M288.8 49.8V60.2M292.2 49.8V60.2', '#1a191d', .6)}
      ${r(274.6, 48.6, 3, 12.8, '#38363c', 'rx=".6"')}${p('M274.6 48.6L269.6 46.2V47.8L274.6 50Z', '#38363c')}${p('M274.6 61.4L269.6 63.8V62.2L274.6 60Z', '#38363c')}
      <ellipse class="bs-lens" cx="274.4" cy="55" rx="1" ry="5.4"/>${r(277, 49.6, 19, 1.2, '#fff', 'opacity=".12" rx=".6"')}</g>`;
  // 침대 자리: 바퀴 달린 의상 트렁크에 벨벳 방석을 얹은 소파. 금빛 띠와 모서리, 여행 스티커
  const trunk = `${ci(303.4, 137.6, 1.4, '#b38b3a')}${ci(392.6, 137.6, 1.4, '#b38b3a')}${r(300, 124, 96, 13, 'url(#rs-backstage-leather)', 'rx="1"')}
    ${[314, 378].map((x) => r(x, 124, 4, 13, '#c9a24a') + r(x, 124, 1, 13, '#fff', o(.25))).join('')}
    ${p('M300 131.6V137H305.4V135.4H301.6V131.6ZM396 131.6V137H390.6V135.4H394.4V131.6Z', '#c9a24a')}${r(344.6, 126.4, 6.8, 6.4, '#c9a24a', 'rx=".6"')}${ci(348, 129.4, .9, '#5e3519')}
    <g transform="rotate(-8 333 130)">${r(325.6, 127, 14.8, 6, '#ece0c4', 'rx=".5"')}<text x="333" y="131.4" text-anchor="middle" font-family="Georgia, serif" font-size="3.6" font-weight="700" fill="#7a2a20">PARIS</text></g>
    ${ci(366, 130.2, 3.6, '#3a6ac8')}<text x="366" y="131.5" text-anchor="middle" font-family="system-ui, sans-serif" font-size="3.4" font-weight="800" fill="#fff">NY</text>
    ${p('M303 118V108.4Q303 104.4 307 104.4H389Q393 104.4 393 108.4V118Z', 'url(#rs-backstage-vel)')}${s('M305 105.6H391', '#e05866', .6, o(.6))}
    <g fill="#5e1220">${[316, 332, 348, 364, 380].map((x) => ci(x, 111.2, .55, '')).join('')}</g>
    ${p('M354.6 105.4C352.6 105.4 351.8 104 352.4 101.8C353 98.8 354.8 97 358.2 96.8H380.8C384.2 97 386 98.8 386.6 101.6C387.2 104 386.4 105.4 384.4 105.4Z', '#f4e8e6')}${s('M357 98.8Q370 100.2 383 98.8', '#fff', .7, o(.7))}
    ${p('M306.4 105.8Q304.4 98.6 308.4 91.8Q315.6 89.4 322.2 92.6Q323.6 100.4 320.2 107.4Q313.4 108.8 306.4 105.8Z', '#e2b23e')}${p('M314 106.8Q320 105.6 321.6 99Q322.2 104 320.2 107.4Q317 108.2 314 106.8Z', '#b8862a', o(.6))}${s('M309.6 93.6Q314 97 313.8 100.4Q318 101.6 320.4 98.4', '#f6d886', .5, o(.7))}<g fill="#a8283a">${ci(308.4, 91.8, .9, '')}${ci(322.2, 92.6, .9, '')}${ci(306.4, 105.8, .9, '')}${ci(320.2, 107.4, .9, '')}</g>${ci(314.2, 99.4, .7, '#b8862a')}
    ${p('M323 104.4H343V125.6L340.6 123.6L338 126L335.4 123.6L332.8 126L330.2 123.6L327.6 126L325 123.6L323 125.6Z', '#eaa4b6')}${s('M323 104.6H343', '#f6c6d2', .8)}${s('M323.4 125.8L325 123.6L327.6 126L330.2 123.6L332.8 126L335.4 123.6L338 126L340.6 123.6L342.8 125.8', '#e8c24a', .6)}
    ${r(300, 118, 96, 7, '#4a2a1c', 'rx="1"')}${r(300, 118, 96, .8, '#fff', o(.15))}<g fill="#e2be62">${Array.from({ length: 12 }, (_, i) => ci(304 + i * 8, 121.5, .55, '')).join('')}</g>`;
  const props = `${bouquet}${makeup}${stool}${director}${table}${spot}${trunk}
    ${p('M0 0H400V230H0Z', '', 'class="bs-dim"')}`;

  // 빛: 거울 전구와 벽에 번진 따뜻한 빛, ON STAGE 램프, 문틈 빛, 스포트라이트 빛줄기, 고스트 라이트, 반짝이는 스팽글
  const glow = `<rect class="bs-warm" x="20" y="0" width="190" height="120" fill="url(#rs-backstage-warm)"/>
    <g class="bs-lit">${BULBS.map(([x, y], i) => ci(x, y, 6, 'url(#rs-backstage-halo)', i === 13 ? 'class="bs-flk"' : '') + ci(x, y, 1.75, '#fff8e2', i === 13 ? 'class="bs-flk"' : '')).join('')}</g>
    <g class="bs-onair"><ellipse cx="205" cy="7" rx="34" ry="12" fill="url(#rs-backstage-red)"/>${r(186.6, 4, 36.8, 5.8, '#ff3b3b', 'rx=".6"')}
      <text x="205" y="8.55" text-anchor="middle" font-family="system-ui, sans-serif" font-size="4.4" font-weight="800" letter-spacing=".5" fill="#fff">ON STAGE</text></g>
    <g class="bs-crackl">${r(237.6, 17, 1.8, 103, '', 'class="bs-crack"')}<ellipse cx="238.5" cy="70" rx="4" ry="52" class="bs-crack" opacity=".18"/></g>
    <g class="bs-beam">${p('M276.2 57.4L283.6 64.2L238 158H173Z', 'url(#rs-backstage-beam)')}<ellipse cx="279.2" cy="60.4" rx="4" ry="4" fill="url(#rs-backstage-halo)"/></g>
    <ellipse class="bs-ghost" cx="238.5" cy="104" rx="10" ry="26" fill="url(#rs-backstage-ghost)"/>
    <g class="bs-seq bs-spk" fill="#fff">${[[262, 30.6], [258.4, 46], [266.6, 61], [251.6, 63]].map(([x, y]) => ci(x, y, .7, '')).join('')}</g>`;

  const none = ['.floor-line', '.rug', '.rug-line', '.poster', '.poster-sky', '.hill1', '.hill2', '.frame', '.win-bar', '.sky', '.sun', '.cloud', '.moon', '.moon-cut', '.star', '.shade', '.book1', '.book2', '.book3', '.book4',
    '.pot', '.leaf', 'rect.wood[x="14"][y="44"]', '#scene > .table-mug', 'rect.metal[x="284"]', 'ellipse.metal', 'rect.wood-dark[x="137"]', 'rect.wood[x="108"]', 'rect.wood-dark[x="111"]',
    '#scene > .arm', '#scene > .arm-dark', 'rect.wood-dark[x="179"]', 'rect.wood-dark[x="229"]', 'rect.wood[x="245"]', 'rect.wood-dark[x="256"]', 'rect.wood-dark[x="250"]',
    '#scene > rect.wood[x="388"]', '#scene > .pillow', '#scene > .sheet', '#scene > .blanket', '#scene > .fold', '#scene > rect.wood[x="300"]', '#scene > rect.wood-dark[x="300"]',
    '#scene > rect.wood-dark[x="389"]', '#blanketOver .wood', '.bs-lit', '.bs-warm', '.bs-onair', '.bs-beam', '.bs-pool', '.bs-ghost', '.bs-spk', '.bs-dim'];
  const css = `
  ${R}[viewBox][role] { --wall: #b98597; --wall-line: #3a1a24; --floor: #6b4a3c; --floor-line: #4e3329; --wood: #efe2cc; --wood-dark: #cbb79b; --lamp: #fff0c8;
    --mug: #fbf7f2; --laptop: #c9bfb4; --screen: #1d1a24; }
  ${K}[viewBox][role] { --wall: #b9797e; --floor: #6a4436; --floor-line: #4c3026; }
  ${N}[viewBox][role] { --wall: #5e3144; --wall-line: #24101a; --floor: #3e2a2a; --floor-line: #2a1c1c; --wood: #c9b89c; --wood-dark: #a89678; --laptop: #9e958c; }
  ${none.map((k) => `${R} ${k}`).join(', ')} { display: none; }
  ${R} #blanketOver .blanket { fill: ${shade('#eaa4b6')}; } ${R} #blanketOver .fold { stroke: ${shade('#d98ca0')}; } ${R} #blanketOver .wood-dark { fill: ${shade('#4a2a1c')}; }
  ${R} .bs-strb { fill: #ad778a; } ${K} .bs-strb { fill: #ac6b71; } ${N} .bs-strb { fill: #55293a; }
  ${R} .bs-dam { fill: #fff; opacity: .1; } ${N} .bs-dam { fill: #e8c24a; opacity: .12; }
  ${R} .bs-wain { fill: #74404f; } ${K} .bs-wain { fill: #6e3a44; } ${N} .bs-wain { fill: #3e1f2c; }
  ${R} .bs-pan { fill: none; stroke: #5a2c3a; stroke-width: .9; } ${N} .bs-pan { stroke: #2e1520; }
  ${R} .bs-glass { fill: url(#rs-backstage-glass); } ${K} .bs-glass { fill: #d9bfae; } ${N} .bs-glass { fill: #7d7f96; }
  ${R} .bs-bulb { fill: #ece6d8; } ${N} .bs-bulb { fill: #a7a196; }
  ${R} .bs-crack { fill: #e9f1ff; } ${K} .bs-crack { fill: #ffc06a; } ${W} .bs-crack { animation: rs-backstage-stage 9s ease-in-out infinite; } ${Z} .bs-crack { fill: #fff1cc; }
  ${R} .bs-spill { opacity: .3; } ${K} .bs-spill { fill: #ffb24a; opacity: .42; } ${W} .bs-spill { fill: #ff7ab8; opacity: .4; animation: rs-backstage-stage 9s ease-in-out infinite; } ${Z} .bs-spill { opacity: .16; }
  ${R} .bs-crackl { opacity: .55; } ${K} .bs-crackl { opacity: .85; } ${W} .bs-crackl { opacity: 1; } ${Z} .bs-crackl { opacity: .45; }
  ${R} .bs-carpet { opacity: 1; } ${N} .bs-carpet { opacity: .8; }
  ${K} .bs-lit, ${W} .bs-lit, ${K} .bs-warm, ${W} .bs-warm, ${W} .bs-onair, ${W} .bs-beam, ${W} .bs-pool, ${Z} .bs-ghost, ${W} .bs-spk, ${W} .bs-dim, ${Z} .bs-dim { display: inline; }
  ${R} .bs-lens { fill: #6a6870; } ${W} .bs-lens { fill: #fff6dc; }
  ${R} .bs-dim { fill: #160818; } ${W} .bs-dim { opacity: .2; } ${Z} .bs-dim { opacity: .12; }
  ${R} #lampGlow { opacity: 0; } ${W} #lampGlow { opacity: .55; }
  ${R} .bs-onair { animation: rs-backstage-pulse 3.2s ease-in-out infinite; } ${R} .bs-flk { animation: rs-backstage-flk 6.4s steps(1) infinite; }
  ${R} .bs-spk circle { animation: rs-backstage-tw 2.6s ease-in-out infinite; } ${R} .bs-spk circle:nth-child(2) { animation-delay: -.9s; } ${R} .bs-spk circle:nth-child(3) { animation-delay: -1.7s; } ${R} .bs-spk circle:nth-child(4) { animation-delay: -2.2s; }
  ${R} .bs-ghost { animation: rs-backstage-ghost 5s ease-in-out infinite; }
  @keyframes rs-backstage-stage { 0%, 100% { fill: #ff6fb0; } 33% { fill: #7c8cff; } 66% { fill: #ffb24a; } }
  @keyframes rs-backstage-pulse { 50% { opacity: .82; } }
  @keyframes rs-backstage-flk { 0%, 100% { opacity: 1; } 91% { opacity: .35; } 92.5% { opacity: 1; } 94% { opacity: .5; } 95% { opacity: 1; } }
  @keyframes rs-backstage-tw { 0%, 100% { opacity: .1; } 50% { opacity: 1; } }
  @keyframes rs-backstage-ghost { 50% { opacity: .75; } }`;

  (window.MT_ROOMS = window.MT_ROOMS || {})['backstage'] = { css, wall, view: '', floor, props, glow };
})();
