'use strict';
// 방 스타일: 발명가의 실험실 — 테슬라 코일이 번쩍이는 연구실 (MinsuTerm 진행도, 꾸미기 → 진행도 → 방 스타일)
// 낮엔 블라인드를 내리고 슬랫만 열어 두어, 틈으로 든 햇빛이 바닥에 줄무늬로 눕는다. 코일은 약하게 돌아 가끔 작은 불꽃이 튄다.
// 해질녘엔 블라인드를 걷어 올려 노을과 몰려오는 먹구름을 본다. 코일이 충전되며 불꽃이 잦아지고 계기 바늘이 오른다.
// 밤엔 블라인드를 다시 내린 틈으로 비와 번개가 번쩍이고, 코일이 한껏 방전되어 푸른 빛이 방을 채운다. 확대경 등을 켠다.
// 잘 때는 나이프 스위치를 내려 코일을 끄고(빨간 대기등만 남는다) 슬랫을 닫는다. 비 갠 뒤 달빛이 블라인드에 번진다.
(() => {
  const R = '#room[data-room="lab"]';
  const K = `${R}.sky-dusk`, N = `${R}.sky-night`, Z = `${R}.night`, W = `${R}.sky-night:not(.night)`;
  const f = (v) => +v.toFixed(2);
  let seed = 5;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  // 짧게 쓰는 도형: 사각형, 칠한 길, 선 (색을 비우면 CSS나 감싼 묶음의 색을 따른다)
  const r = (x, y, w, h, c, a = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}"${c ? ` fill="${c}"` : ''}${a && ' ' + a}/>`;
  const p = (d, c, a = '') => `<path d="${d}"${c ? ` fill="${c}"` : ''}${a && ' ' + a}/>`;
  const s = (d, c, w, a = '') => `<path d="${d}"${c ? ` stroke="${c}"` : ''} stroke-width="${w}" fill="none"${a && ' ' + a}/>`;
  const o = (v) => `opacity="${v}"`;
  // 잘 때 덮는 이불(#blanketOver)은 밤 그늘 위에 그려지므로 그늘(#0a1330, .34)만큼 미리 어둡게 칠한다
  const shade = (hex) => '#' + [0, 1, 2].map((i) => Math.round(parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) * .66 + [10, 19, 48][i] * .34).toString(16).padStart(2, '0')).join('');
  const stops = (st) => st.map(([q, c, op]) => `<stop offset="${q}" stop-color="${c}"${op == null ? '' : ` stop-opacity="${op}"`}/>`).join('');
  const lg = (id, st, a = 'x2="0" y2="1"') => `<linearGradient id="rs-lab-${id}" ${a}>${stops(st)}</linearGradient>`;
  const rg = (id, a, st) => `<radialGradient id="rs-lab-${id}" ${a}>${stops(st)}</radialGradient>`;
  const U = 'gradientUnits="userSpaceOnUse"', H = 'x2="1" y2="0"';
  const glass = 'fill="#dff3f0" fill-opacity=".3" stroke="#eaf7f5" stroke-width=".4"';

  // 창(171..239 × 15..63)의 블라인드: 슬랫 12장(간격 3.4). 굵기(기울기)는 시간마다 CSS가 정한다
  const slatD = Array.from({ length: 12 }, (_, k) => `M171 ${f(20.5 + 3.4 * k)}H239`).join('');
  const gapD = Array.from({ length: 11 }, (_, k) => `M171 ${f(22.2 + 3.4 * k)}H239`).join('');

  const defs = `<defs>
    <pattern id="rs-lab-tile" width="8" height="8" patternUnits="userSpaceOnUse" y="72.6"><rect class="lb-tile" width="8" height="8"/><path class="lb-grout" d="M0 .2H8M0 4.2H8M.2 0V4.2M4.2 4.2V8"/>${s('M1.2 1.3H3.4M5.2 5.3H7.4', '#fff', .45, o(.3))}</pattern>
    <pattern id="rs-lab-turns" width="4" height=".75" patternUnits="userSpaceOnUse">${s('M0 .65H4', '#4a230c', .22, o(.6))}</pattern>
    <pattern id="rs-lab-speck" width="7" height="5" patternUnits="userSpaceOnUse"><circle cx="1.2" cy="1.4" r=".28" fill="#fff" ${o(.18)}/><circle cx="4.6" cy="3.6" r=".3" fill="#000" ${o(.12)}/></pattern>
    ${lg('cu', [[0, '#eab27a'], [.4, '#c47d40'], [1, '#7a421d']])}
    ${lg('wind', [[0, '#6a3414'], [.2, '#b5662c'], [.48, '#f2b47c'], [.68, '#cc7d3e'], [1, '#5e2e10']], H)}
    ${lg('tor', [[0, '#f6f8fa'], [.42, '#c9d0d6'], [1, '#6c7780']])}
    ${lg('chrome', [[0, '#7c868d'], [.35, '#e9eef1'], [.6, '#a9b2b8'], [1, '#6a737a']], H)}
    ${lg('coat', [[0, '#eef3f2'], [.55, '#dde5e3'], [1, '#b7c3c0']], H)}
    ${lg('pil', [[0, '#f1eee2'], [1, '#cfcab8']])}
    ${lg('sky-d', [[0, '#cfe6f3'], [1, '#f4f8f5']])}${lg('sky-k', [[0, '#4d4a78'], [.45, '#b8607a'], [.78, '#f08f5c'], [1, '#fbc27c']])}
    ${lg('sky-n', [[0, '#121629'], [1, '#283050']])}${lg('sky-z', [[0, '#16203f'], [1, '#2b3a66']])}
    ${rg('cglow', `${U} cx="285" cy="60" r="38"`, [[0, '#b9d6ff', .75], [.35, '#8fb4ff', .32], [1, '#8f9cff', 0]])}
    ${rg('green', 'r=".5"', [[0, '#7cffae', .6], [1, '#7cffae', 0]])}
    ${rg('moon', `${U} cx="223" cy="28" r="22"`, [[0, '#eef3ff', .55], [.4, '#c9d6f4', .22], [1, '#c9d6f4', 0]])}
    ${lg('cone', [[0, '#fff2c8', .5], [1, '#fff2c8', 0]])}
    <filter id="rs-lab-soft" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation=".3"/></filter>
    <clipPath id="rs-lab-win"><rect x="171" y="15" width="68" height="48"/></clipPath>
    <clipPath id="rs-lab-rbf"><circle cx="31" cy="41.6" r="4.4"/></clipPath>
  </defs>`;

  // 벽: 위는 칠한 회반죽, 아래는 유약 바른 타일. 천장 밑 구리관과 밸브, 전선관
  const pipes = `${r(0, 8.4, 400, 2.2, '#000', o(.1))}${r(0, 4.4, 400, 4, 'url(#rs-lab-cu)')}
    ${[96, 238, 352].map((x) => r(x, 3.9, 4.4, 5, '#a9652f', 'rx=".6"')).join('')}
    ${[40, 170, 300].map((x) => r(x, 0, 1.3, 4.6, '#4a4f53') + r(x - .9, 4, 3.1, 4.8, 'none', 'rx=".5" stroke="#4a4f53" stroke-width=".7"')).join('')}
    ${r(125.6, 2.6, 4.8, 7.6, '#8a5a2c', 'rx="1"')}<g fill="none" stroke="#b8352c"><circle cx="128" cy="6.4" r="3.7" stroke-width="1.1"/><path d="M124.3 6.4H131.7M128 2.7V10.1M125.4 3.8L130.6 9M130.6 3.8L125.4 9" stroke-width=".5"/></g><circle cx="128" cy="6.4" r=".9" fill="#7c241d"/>
    ${r(244, 11.4, 156, 1.6, '#8c959b', 'rx=".8"')}${r(310, 9.4, 12, 6.2, '#7b858b', 'rx=".8"')}${r(311, 10.4, 10, 4.2, '#8f999f', 'rx=".5"')}${r(315.2, 15.6, 1.6, 5.6, '#8c959b')}`;
  // 왼쪽 벽 선반 두 칸: 시약병, 상자, 구리선 실패, 막자사발, 현미경 / 삼각 플라스크, 둥근 플라스크, 눈금 실린더, 시험관 꽂이
  const tubes = [[47.4, 39.2, '#e2564a'], [51, 37.4, '#f2c94c'], [54.6, 40.4, '#a36be0'], [58.2, 46, ''], [61.8, 38.6, '#3cc4b4']].map(([x, lv, c]) =>
    `<path d="M${x} 35.4h2.2v9.1a1.1 1.1 0 0 1-2.2 0Z" ${glass}/>${c ? p(`M${f(x + .25)} ${lv}h1.7v${f(44.5 - lv)}a.85 .85 0 0 1-1.7 0Z`, c, o(.9)) : ''}`).join('');
  const shelf = `<g fill="#6f7a82">${r(14.4, 14, 1.3, 36, '')}${r(64.4, 14, 1.3, 36, '')}</g>
    ${r(14.6, 20.4, 6, 9.8, '#6e3d1c', 'rx=".9"')}${r(16.4, 18.6, 2.4, 2.4, '#5e3216')}${r(16, 17.6, 3.2, 1.4, '#2b2b2b', 'rx=".3"')}${r(15.2, 23.6, 4.8, 3.6, '#f1ece0')}
    ${r(22.2, 23.6, 5.2, 6.6, '', `rx=".9" ${glass}`)}${r(22.6, 26.2, 4.4, 3.6, '#3a8ed8', 'rx=".6"')}${r(23.9, 21.4, 1.8, 2.4, '#dfeeed', 'rx=".4"')}
    ${r(29.4, 25.4, 8.4, 4.8, '#cfd8dc', 'rx=".6"')}${r(29.4, 25.4, 8.4, 1.2, '#2f5ea8', 'rx=".4"')}
    ${r(39.8, 22.4, 8, 1, '#5a3a24', 'rx=".3"')}${r(40.6, 23.4, 6.4, 5.8, 'url(#rs-lab-wind)')}${r(40.6, 23.4, 6.4, 5.8, 'url(#rs-lab-turns)')}${r(39.8, 29.2, 8, 1, '#5a3a24', 'rx=".3"')}
    ${p('M51 26.6H59.4C59.4 29 57.6 30.2 55.2 30.2C52.8 30.2 51 29 51 26.6Z', '#e9e6de')}${s('M55.4 27L59.6 22.4', '#d9d4c8', 1.3, 'stroke-linecap="round"')}
    ${r(61.2, 29, 6.4, 1.2, '#2f3336', 'rx=".4"')}${s('M65.6 29V26C65.6 24.2 64.6 23 63.4 22.2', '#2f3336', 1.2)}${r(61.6, 25.6, 4.4, .8, '#2f3336')}
    ${s('M61.8 24.6L64.6 18.4', '#c9a24a', 1.9, 'stroke-linecap="round"')}${s('M64.2 19.2L65 17.4', '#2f3336', 1.6, 'stroke-linecap="round"')}
    <path d="M17.2 33.6H20.8V37.6L24.6 45.4Q25.2 46.6 23.8 46.6H14.2Q12.8 46.6 13.4 45.4L17.2 37.6Z" ${glass}/>${p('M15.3 41.6H22.7L24.6 45.4Q25.2 46.6 23.8 46.6H14.2Q12.8 46.6 13.4 45.4Z', '#4fd486', o(.9))}
    <g class="lb-bub" fill="#d9ffe8"><circle cx="18.2" cy="45.2" r=".45"/><circle cx="20.4" cy="45.6" r=".35"/></g>
    ${r(30, 33.6, 2, 4.4, '', glass)}<circle cx="31" cy="41.6" r="4.4" ${glass}/><g clip-path="url(#rs-lab-rbf)">${r(26, 42.2, 10, 5, '#f39a3c', o(.9))}</g>${r(27, 45.2, 8, 1.4, '#b98c5a', 'rx=".6"')}
    ${r(37.6, 45.6, 5.8, 1, '#cfe3e0')}${r(38.8, 33.2, 3.4, 12.4, '', glass)}${r(39.1, 38.6, 2.8, 7, '#4aa8e0', o(.85))}
    ${tubes}${r(45.6, 40.8, 19.4, 1.5, '#b98c5a')}${r(45.6, 45.2, 19.4, 1.4, '#9f7547')}${r(45.6, 40.8, 1, 5.8, '#9f7547')}${r(64, 40.8, 1, 5.8, '#9f7547')}
    <g fill="#7e888f">${r(11.4, 30.2, 57.2, 1.6, '', 'rx=".4"')}${r(11.4, 46.6, 57.2, 1.8, '', 'rx=".4"')}</g>${s('M11.8 30.5H68.2M11.8 46.9H68.2', '#fff', .35, o(.3))}
    ${p('M14.4 31.8H18.4L14.4 35.4ZM65.7 31.8H61.7L65.7 35.4ZM14.4 48.4H18.4L14.4 52ZM65.7 48.4H61.7L65.7 52Z', '#5d676e')}`;
  // 액자 자리: 압정으로 꽂은 테슬라 코일 설계도(청사진)
  const blueprint = `<g transform="rotate(-1.4 95 37)">${r(77, 21.4, 37, 33, '#000', o(.12))}${r(76.4, 20.6, 37, 33, '#3266a5')}
      ${s(Array.from({ length: 8 }, (_, i) => `M${f(80.4 + i * 4.2)} 21V53.2`).join('') + Array.from({ length: 7 }, (_, i) => `M76.8 ${f(24.6 + i * 4.2)}H113`).join(''), '#cfe0f4', .18, o(.4))}
      <g fill="none" stroke="#eaf2fb" stroke-width=".45"><rect x="83.4" y="44.6" width="15" height="4"/><path d="M85.4 44.6V40.2H96.4V44.6"/><rect x="88" y="29.2" width="5.8" height="11"/>
        <path d="M88 31.4h5.8M88 33.6h5.8M88 35.8h5.8M88 38h5.8M101.4 27.4h2M101.4 48.6h2M102.4 27.4V48.6M84 34H88" stroke-width=".25"/><ellipse cx="90.9" cy="27.4" rx="6.6" ry="2"/><circle cx="81.6" cy="34" r="2.4"/>
        <rect x="104.6" y="47.6" width="7.6" height="4.6" stroke-width=".35"/></g>
      ${p('M113.4 48.6V53.6H108.2Z', '#9fbfe4')}<g fill="#d8342c"><circle cx="79.4" cy="23.2" r="1.2"/><circle cx="110.6" cy="23.2" r="1.2"/></g></g>`;
  // 벽 고리에 건 실험복: 깃, 앞섶, 가슴 주머니의 펜
  const coat = `${s('M144.4 21Q145.5 17.2 146.6 21', '#a88a4a', .8)}
    ${p('M139.6 22.8L135.4 26.6L131.4 31.2L130.4 53.2L134.4 53.8L135.6 33.6Z', '#c6d0ce', 'stroke="#93a19e" stroke-width=".45"')}${p('M151.4 22.8L155.6 26.6L159.6 31.2L160.6 53.2L156.6 53.8L155.4 33.6Z', '#a3b1ae', 'stroke="#8a9895" stroke-width=".45"')}
    ${p('M145.5 20.8L139.6 22.8L135.6 26.6L134 38.4L134.6 66.6H156.4L157 38.4L155.4 26.6L151.4 22.8Z', 'url(#rs-lab-coat)', 'stroke="#93a19e" stroke-width=".45"')}
    ${p('M141.4 23.4Q145.5 21.6 149.6 23.4L145.5 32.4Z', '#7f8d8a')}${p('M141.4 23.4L139.2 27.6L145.5 34.4ZM149.6 23.4L151.8 27.6L145.5 34.4Z', '#d2dbd9', 'stroke="#9aa7a4" stroke-width=".35"')}
    ${p('M140.4 22.6Q145.5 19.4 150.6 22.6L149.6 23.6Q145.5 21.4 141.4 23.6Z', '#e9efed')}
    ${s('M145.5 34.4V66.4M135.6 33.6L134.6 52.6M155.4 33.6L156.4 52.6M148.6 47.4H154.2V51.6H148.6Z', '#98a6a3', .5)}${r(149.4, 36.2, 4.6, 4.2, 'none', 'stroke="#98a6a3" stroke-width=".45"')}
    ${s('M150.6 36.4V33.8', '#2f5ea8', .8)}${s('M152.2 36.4V34.6', '#c0392b', .8)}<g fill="#98a6a3"><circle cx="146.8" cy="40" r=".6"/><circle cx="146.8" cy="48" r=".6"/><circle cx="146.8" cy="56" r=".6"/></g>`;
  // 오른쪽 벽: 고압 경고판, 나이프 스위치 패널(깨어 있는 동안 올려 두고 잘 때 내린다), 표시등, 주기율표
  const PT = { h: '#8fbfe6', a: '#ef8f78', e: '#f4b870', t: '#f1d98c', p: '#a8d29c', m: '#8ccfbf', n: '#94c4ea', x: '#b8a8e6', g: '#dca6d6', l: '#f3b4c2', c: '#e9a3b6', u: '#d5d2c8' };
  const PT_ROWS = ['1h18g', '1a2e13m14-16n17x18g', '1a2e13p14m15-16n17x18g', '1a2e3-12t13p14-15m16n17x18g', '1a2e3-12t13-14p15-16m17x18g', '1a2e3l4-12t13-16p17x18g', '1a2e3c4-12t13-18u', '3-17l', '3-17c'];
  const ptCells = PT_ROWS.map((row, i) => [...row.matchAll(/(\d+)(?:-(\d+))?([a-z])/g)].map(([, a, b, k]) =>
    r(f(338.2 + (a - 1) * 3), f(23.4 + i * 2.85 + (i > 6 ? 1.2 : 0)), f(((b || a) - a + 1) * 3), 2.85, PT[k])).join('')).join('');
  const rightWall = `${p('M255 23.4L262.6 36.6H247.4Z', '#f2c230', 'stroke="#2a2a2a" stroke-width=".8" stroke-linejoin="round"')}${p('M255.8 26.6L253 31.6H255.2L254.2 35.2L257.4 29.8H255.2Z', '#1e1e1e')}
    ${s('M316.8 52.4C317 70 304 74 302.6 96S299.6 120 297.6 124.4', '#1d2023', 1.6, 'stroke-linecap="round"')}
    ${r(305, 21, 22, 32, '#2c3134', 'rx=".9"')}${r(305.6, 21.6, 20.8, 30.8, 'none', 'rx=".6" stroke="#454c51" stroke-width=".5"')}
    <g fill="#b3954e"><circle cx="307" cy="23" r=".7"/><circle cx="325" cy="23" r=".7"/><circle cx="307" cy="51" r=".7"/><circle cx="325" cy="51" r=".7"/></g>
    ${[311, 321].map((x) => r(x - 2.2, 23.8, 4.4, 1.8, '#8a5228') + r(x - 1.7, 25.4, .7, 4.6, '#c98a4c') + r(x + 1, 25.4, .7, 4.6, '#c98a4c') + r(x - 2.2, 45, 4.4, 3, '#8a5228')).join('')}
    <g class="lb-knife">${[311, 321].map((x) => r(x - .75, 26, 1.5, 20.4, '#e2a464') + r(x - .75, 26, .5, 20.4, '#fff', o(.3))).join('')}
      ${r(308.4, 32.2, 15.2, 2.4, '#1d1f21', 'rx="1"')}<circle cx="316" cy="33.4" r="2.4" fill="#1d1f21"/><circle cx="315.3" cy="32.6" r=".8" fill="#fff" ${o(.28)}/></g>
    <circle cx="331.4" cy="26" r="2.1" fill="#2a2e31"/><circle class="lb-ind" cx="331.4" cy="26" r="1.35"/>
    ${r(336, 18, 58, 34.4, '#f4f1e6', 'rx=".5" stroke="#c9c2ad" stroke-width=".4"')}${r(345, 19.6, 40, 1.5, '#3c4a5a', 'rx=".4"')}${ptCells}
    ${s(Array.from({ length: 17 }, (_, i) => `M${f(341.2 + i * 3)} 23.4V50.5`).join('') + Array.from({ length: 6 }, (_, i) => `M338.2 ${f(26.25 + i * 2.85)}H392.2`).join('') + 'M338.2 47.4H392.2', '#f4f1e6', .42)}`;
  const wall = `${defs}${r(0, 72.6, 400, 43.6, 'url(#rs-lab-tile)')}
    ${r(0, 70.4, 400, 2.4, '', 'class="lb-trim"')}${r(0, 70.4, 400, .5, '#fff', o(.22))}${r(0, 72.8, 400, 1.2, '#000', o(.1))}
    ${pipes}${shelf}${blueprint}${coat}${rightWall}`;

  // 창밖: 공장 톱날 지붕과 굴뚝, 급수탑, 옆 건물 옥상. 낮엔 맑음, 해질녘엔 노을과 먹구름, 밤엔 비와 번개, 잘 때는 비 갠 달밤
  const cloud = (x, y, k, c) => p('M0 4a3 3 0 0 1 3.2-3 4.2 4.2 0 0 1 7.6-.6 3 3 0 0 1 4.4 2.4 2.2 2.2 0 0 1-.4 4.4H1.4A1.9 1.9 0 0 1 0 4z', c, `transform="translate(${x} ${y}) scale(${k})"`);
  const rain = (() => {
    const base = Array.from({ length: 7 }, (_, i) => [172 + i * 10 + rnd() * 6, rnd() * 12]);
    let d = '';
    for (let b = -1; b < 6; b++) for (const [x, y] of base) d += `M${f(x - 3 * b)} ${f(y + 12 * b)}l-.9 3.4`;
    return d;
  })();
  const LIT = [[174.2, 49.6], [178.4, 49.6], [184.6, 49.6], [197.6, 49.6], [212.4, 51.6], [216.6, 51.6], [216.6, 55.6], [233.2, 51.6], [229, 55.6]];
  const sky = (k) => r(171, 15, 68, 48, `url(#rs-lab-sky-${k})`, `class="lb-sk lb-sk-${k}"`);
  const view = `<g clip-path="url(#rs-lab-win)">${sky('d')}${sky('k')}${sky('n')}${sky('z')}
      <g class="lb-v-d">${cloud(176, 21, 1, '#fff')}${cloud(214, 28, .75, '#fff')}</g>
      <g class="lb-v-k"><circle cx="183" cy="40.4" r="7" fill="#ffd28a" ${o(.35)}/><circle cx="183" cy="40.4" r="3.6" fill="#ffe2a6"/>
        ${p('M206 15H239V30C236 31.6 232.6 30.4 230.4 31.6C228 33 224.6 32.2 222.4 30.4C219.6 31.2 216.6 30.4 215 28.4C211.6 29 208.4 27.4 207.6 24.6C205.4 23.4 205 20 206 15Z', '#433d5e')}
        ${s('M207.6 24.6C208.4 27.4 211.6 29 215 28.4C216.6 30.4 219.6 31.2 222.4 30.4C224.6 32.2 228 33 230.4 31.6C232.6 30.4 236 31.6 239 30', '#f0976a', .7, o(.8))}</g>
      <g class="lb-v-n">${p('M171 15H239V25C234 27 230 24.6 225.6 26.4C221 28.2 216.6 25.4 212.4 27C207.4 28.8 203 25.6 198.6 27.2C193.6 29 189.4 26 184.6 27.6C180 29 175.4 27 171 28Z', '#30375a')}
        ${s('M214.6 25.6L211.2 33.4L214.2 33.2L209.6 42.4L212.6 42L208.4 50.6M211.2 33.4L207.4 36.4M209.6 42.4L206 43.2', '#f2f7ff', .9, 'class="lb-bolt" stroke-linejoin="round"')}
        ${s(rain, '#a9bde0', .35, 'class="lb-rain" opacity=".5"')}</g>
      <g class="lb-v-z"><circle cx="223" cy="28" r="4.6" fill="#f2f4ea"/>${cloud(200, 31, .9, '#3a4672')}</g>
      ${p('M171 63V42.6L177 47V42.6L183 47V42.6L189 47V42.6L195 47V42.6L201 47V63Z', '', 'class="lb-far"')}
      ${s('M171.4 43.2V46.6M177.4 43.2V46.6M183.4 43.2V46.6M189.4 43.2V46.6M195.4 43.2V46.6', '', .7, 'class="lb-glaze-s"')}
      ${r(192, 24.6, 4.8, 22, '', 'class="lb-brick"')}${r(191.2, 23.6, 6.4, 1.6, '', 'class="lb-brick"')}${s('M192 28.4H196.8M192 30.2H196.8', '', .5, 'class="lb-band-s"')}
      <g class="lb-smoke"><circle cx="196.4" cy="21.6" r="1.6" ${o(.55)}/><circle cx="199.4" cy="19.8" r="2.1" ${o(.4)}/><circle cx="203.2" cy="18.6" r="2.4" ${o(.25)}/></g>
      ${p('M207 63V48.2H239V63Z', '', 'class="lb-far"')}${p('M220.4 36.4H232.6V43.6H220.4ZM219.6 36.6L226.5 32.6L233.4 36.6Z', '', 'class="lb-tank"')}
      ${s('M221.6 43.6L221 48.4M226.5 43.6V48.4M231.4 43.6L232 48.4', '', .7, 'class="lb-tank-s"')}${s('M220.4 39H232.6M220.4 41.4H232.6', '', .5, 'class="lb-band-s"')}
      ${p('M171 63V52.6H190.4V51.2H193.2V52.6H239V63Z', '', 'class="lb-near"')}${r(203, 49.2, 5, 3.6, '', 'class="lb-near"')}${s('M228.8 52.6V45.6M226.6 46.6H231', '', .5, 'class="lb-near-s"')}
      <g class="lb-lit">${LIT.map(([x, y]) => r(x, y, 1.8, 1.6, '')).join('')}</g>
      ${r(171, 15, 68, 48, '#dfe9ff', 'class="lb-flash" fill-opacity=".55"')}
    </g>
    <g class="lb-blinds">${s(slatD, '', 1.8, 'class="lb-slat"')}${s(slatD, '', .5, 'class="lb-slat-sh"')}${s('M186 18.6V59.8M224 18.6V59.8', '#8f8a7b', .4, o(.6))}
      ${r(170.6, 59.8, 68.8, 1.9, '', 'class="lb-slat-r" rx=".5"')}${r(171, 15, 68, 48, 'url(#rs-lab-moon)', 'class="lb-moonglow"')}</g>
    <g class="lb-raised">${r(171, 18.4, 68, 10.4, '', 'class="lb-slat-r"')}${s(Array.from({ length: 12 }, (_, i) => `M171 ${f(19.2 + i * .82)}H239`).join(''), '#000', .25, o(.18))}
      ${r(170.6, 28.8, 68.8, 1.9, '', 'class="lb-slat-r" rx=".5"')}${r(171, 30.7, 68, 1, '#000', o(.1))}</g>
    ${r(170.6, 15, 68.8, 3.6, '#d6d2c4', 'rx=".6"')}${r(170.6, 17.8, 68.8, .8, '#000', o(.14))}${s('M173.6 18.6V47', '#e8f2f2', .8, 'stroke-linecap="round" opacity=".55"')}`;

  // 바닥: 원근 줄눈의 비닐 타일, 체크무늬 고무 매트, 블라인드로 든 빛, 코일 둘레 경고 테이프, 바닥에 떨어진 설계도
  const VX = (x0, y) => f(200 + (x0 - 200) * (y + 38.9) / 158.9);
  const seams = [127.5, 136.5, 147, 159.5, 174, 191, 211].map((y) => `M0 ${y}H400`).join('') + Array.from({ length: 17 }, (_, i) => 200 + (i - 8) * 26).map((x0) => `M${VX(x0, 120)} 120L${VX(x0, 230)} 230`).join('');
  const mat = (() => {
    const X = (i, y) => f(70 - 14 * (y - 150) / 32 + (260 + 28 * (y - 150) / 32) * i / 16);
    let d = '';
    for (let j = 0; j < 4; j++) for (let i = 0; i < 16; i++) if ((i + j) % 2) { const a = 150 + 8 * j, b = a + 8; d += `M${X(i, a)} ${a}H${X(i + 1, a)}L${X(i + 1, b)} ${b}H${X(i, b)}Z`; }
    return d;
  })();
  // 창(171..239 × 15..63)으로 든 빛이 바닥에 떨어진 자리: 낮엔 슬랫 틈의 줄무늬, 해질녘엔 걷어 올린 아래쪽으로 길고 붉게, 밤엔 번개 때만
  const lp = (cls, m, inner) => `<g class="lb-lp ${cls}" transform="matrix(${m})">${inner}</g>`;
  const MAT = 'M70 150H330L344 182H56Z';
  const floor = `${r(0, 120, 400, 110, 'url(#rs-lab-speck)')}${s(seams, 'var(--floor-line)', .55)}${r(0, 120, 400, 5, '#000', o(.12))}
    ${p('M62 148H338L352 184.6H48Z', '#000', 'opacity=".18" transform="translate(1.6 1.4)"')}${p(MAT, '', 'class="lb-mat"')}${p(mat, '', 'class="lb-mat2"')}
    ${s(MAT, '#1d1f22', 1.1)}${s('M70.4 150.5H329.6', '#fff', .4, o(.16))}
    <g filter="url(#rs-lab-soft)">${lp('lb-lp-d', '1 0 -.2 -.95 12.6 183.85', s(gapD, '', 1.6, 'class="lb-lp-g"'))}
      ${lp('lb-lp-k', '1 0 .95 -1.55 -59.85 221.65', r(171, 30.6, 68, 32.4, ''))}${lp('lb-lp-n', '1 0 -.12 -.8 7.56 174.4', s(gapD, '', .9, 'class="lb-lp-g"'))}</g>
    ${s('M266.4 130.6H303.6L307 140.4H263Z', '#e8b923', 2)}${s('M266.4 130.6H303.6L307 140.4H263Z', '#24262a', 2, 'stroke-dasharray="2 2"')}
    <g fill="#000" ${o(.15)}><ellipse cx="348" cy="138" rx="50" ry="2.6"/><ellipse cx="258" cy="136.7" rx="12" ry="1.4"/><ellipse cx="206" cy="133.6" rx="26" ry="1.8"/><ellipse cx="125" cy="136.4" rx="15" ry="1.4"/></g>
    ${p('M322.4 141.6L356.6 139.4L362.4 151.4L326 153.8Z', '#2e5f9c')}
    <g fill="none" stroke="#dbe7f5" stroke-width=".35" ${o(.8)}><path d="M330 145.2L346 144.2L347.8 149L331.6 150.1ZM350 143.6L354.4 143.3M350.6 145.4L355 145.1M351.4 147.3L356 147"/><ellipse cx="338.6" cy="147.1" rx="3.4" ry="1.3"/></g>`;

  // 소품: 비커 화분의 파리지옥과 사라세니아, 확대경 등, 바퀴 의자 둘, 실험실 보조 탁자와 비커 머그, 테슬라 코일, 간이침대
  const trap = (x, y, a) => `<g transform="translate(${x} ${y}) rotate(${a})">${p('M0 0C1-2.6 4-3.4 6-2.2C4.4-1.4 2.2-.6 0 0Z', '#7fae46')}${p('M.5-.25C1.6-1.9 3.8-2.6 5.4-2C3.9-1.3 2.1-.7.5-.25Z', '#c8402e')}
      ${p('M0 0C1 2.3 3.8 3 5.6 2C4.2 1.3 2.1.6 0 0Z', '#6d9a3a')}${p('M.5.2C1.6 1.6 3.6 2.2 5 1.8C3.7 1.2 2 .6.5.2Z', '#b8392a')}${s('M6-2.2l1-.7M5-2.9l.6-.9M3.6-3.3l.3-1M5.6 2l1 .6M4.6 2.6l.6.9', '#a8c95a', .3)}</g>`;
  const plant = `<path d="M33.6 85.4H44.2V93.4Q44.2 94.5 43.1 94.5H34.7Q33.6 94.5 33.6 93.4Z" ${glass}/>${p('M34 88H43.8V93.2Q43.8 94.1 42.9 94.1H34.9Q34 94.1 34 93.2Z', '#3a2a1e')}
    ${p('M34 88.4C35 87 36.4 87.8 37.4 87C38.6 86.2 39.8 87.6 41 86.8C42 86.2 43 87 43.8 87.4V88.8H34Z', '#6f8f3e')}${s('M34.3 86V93.4', '#fff', .45, o(.45))}
    ${p('M37.2 87C36.8 82 35.4 77 35 72.6C36 72 37.8 72 38.8 72.8C38.6 77 38.4 82 38.2 87Z', '#9bb84c')}${s('M36.8 85C36.4 81 35.8 77 35.6 73.6M37.6 85C37.6 81 37.8 77 38.2 73.4', '#b5452e', .3)}
    ${p('M34.6 73C34.4 70.8 36.2 69.6 38 70.2C39.2 70.6 39.6 71.8 39 73C37.6 72.4 36 72.4 34.6 73Z', '#b23a2e')}
    ${p('M41 87C40.8 83.6 40.8 80.4 41.2 77.4C42 77 43.2 77.2 43.8 77.8C43.2 80.6 42.6 83.6 42.2 87Z', '#8fae44')}${p('M41 77.6C41 76 42.4 75.2 43.8 75.8C44.6 76.2 44.8 77.2 44.2 78C43.2 77.4 42 77.4 41 77.6Z', '#a83a2c')}
    ${s('M37 87.2L31.8 84.2M39.6 87L46.2 83.8M39 86.8L41.8 80.6', '#6d9a3a', 1, 'stroke-linecap="round"')}
    ${trap(31.6, 84, 160)}${trap(46.4, 83.6, -20)}<g class="lb-trapc">${trap(41.9, 80.4, -70)}</g>`;
  const lens = `${r(57.4, 92.4, 5.8, 2.2, '#3a4044', 'rx=".6"')}${s('M60.2 92.6L55.4 80.6L65.4 72.6', '#c4ccd2', 1, 'stroke-linejoin="round"')}<g fill="#3a4044"><circle cx="55.4" cy="80.6" r=".9"/><circle cx="65.4" cy="72.6" r=".8"/></g>
    <g transform="rotate(-14 69 73.6)"><ellipse cx="69" cy="73.6" rx="4.8" ry="1.9" fill="#cfe8ef" fill-opacity=".35" stroke="#3a4044" stroke-width="1.1"/>${s('M64.6 72.8Q69 70.6 73.4 72.8', '#545c61', .8)}</g>`;
  const wheels = (pts, rr) => `<g fill="#1e2124">${pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${rr}"/>`).join('')}</g>`;
  // 책상 의자 자리: 둥근 좌판과 작은 등받이, 발 링, 다섯 갈래 다리에 바퀴
  const stool = `${s('M138.8 110V97.6', '#6f7a82', 1.6, 'stroke-linecap="round"')}${r(133.4, 86, 11.4, 11.4, '#2d3236', 'rx="3.4"')}${r(134.4, 87, 9.4, 1.2, '#fff', 'rx=".6" opacity=".1"')}
    ${r(123.6, 115, 3.4, 13, 'url(#rs-lab-chrome)')}<ellipse cx="125.3" cy="123.6" rx="8.8" ry="1.5" fill="none" stroke="#a9b2b8" stroke-width=".8"/>
    ${s('M125.3 128.2L111.4 133.4M125.3 128.2L139.2 133.4M125.3 128.4V134.6', '#8b949b', 1.6, 'stroke-linecap="round"')}${wheels([[111.2, 134.8], [139.4, 134.8], [125.3, 136]], 1.6)}
    ${p('M109.2 111.6Q109.2 109.6 111.4 109.6H139.6Q141.8 109.6 141.8 111.6V113.4Q141.8 115.4 139.6 115.4H111.4Q109.2 115.4 109.2 113.4Z', '#2d3236')}${s('M110.6 110.4H140.4', '#fff', .5, o(.14))}`;
  // 창가 안락의자 자리: 바퀴 달린 사무용 의자
  const office = `${r(204.4, 100, 3.2, 6, '#3a3f44')}${p('M190 72.4Q190 69.6 193 69.6H219Q222 69.6 222 72.4L223.2 100.6Q223.2 103.4 220.2 103.4H191.8Q188.8 103.4 188.8 100.6Z', 'var(--arm-dark)')}
    ${p('M192.6 73.2Q192.6 72 194 72H218Q219.4 72 219.4 73.2L220.4 99.4Q220.4 100.8 219 100.8H193Q191.6 100.8 191.6 99.4Z', 'var(--arm)')}
    ${s('M193.4 86.6Q206 90.6 218.6 86.6', 'var(--arm-dark)', .8)}${s('M194 74.4H218', '#fff', .7, o(.14))}
    ${s('M182.6 110.4V98.4M229.4 110.4V98.4', '#2b2f33', 2.2)}${r(176, 95.4, 13.6, 3.4, '#2b2f33', 'rx="1.7"')}${r(222.4, 95.4, 13.6, 3.4, '#2b2f33', 'rx="1.7"')}
    ${p('M182.4 103.4Q182.4 101.6 184.6 101.6H227.4Q229.6 101.6 229.6 103.4V108.8Q229.6 111.6 226.6 111.6H185.4Q182.4 111.6 182.4 108.8Z', 'var(--arm)')}${s('M184 102.8H228', '#fff', .6, o(.16))}
    ${s('M184 110.4H228', 'var(--arm-dark)', 1.2)}${r(198.6, 111.6, 14.8, 3, '#2b2f33', 'rx=".6"')}${r(204.3, 114.6, 3.4, 11, 'url(#rs-lab-chrome)')}${r(203.6, 114.6, 4.8, 4.4, '#2b2f33', 'rx=".6"')}
    ${s('M206 125.4L183 130.4M206 125.4L229 130.4M206 125.6L196 133M206 125.6L216 133', '#3a3f44', 2, 'stroke-linecap="round"')}${wheels([[182.6, 131.8], [229.4, 131.8], [195.6, 134.4], [216.4, 134.4]], 2)}`;
  // 작은 탁자 자리: 둥근 상판의 실험실 보조 탁자, 비커 머그, 각설탕 담은 페트리 접시
  const table = `${r(257.1, 103, 1.8, 26, 'url(#rs-lab-chrome)')}${s('M258 128.4L247.6 135.4M258 128.4L268.4 135.4M258 128.6V136.4', '#8c959c', 1.3, 'stroke-linecap="round"')}
    ${r(244.8, 100.4, 26.4, 2.8, '#2a2e32', 'rx=".9"')}<ellipse cx="258" cy="100.5" rx="13.2" ry="1.4" fill="#40464b"/>
    <ellipse cx="265.6" cy="99.6" rx="3.8" ry=".9" fill="#e6f2f0" fill-opacity=".5" stroke="#cfe3e0" stroke-width=".3"/>${r(263.8, 97.9, 1.5, 1.5, '#fbfaf6')}${r(265.8, 98.1, 1.4, 1.4, '#fbfaf6')}
    <g class="table-mug"><path class="steam s1" d="M253.4 88q-1.6-2.2 0-4.4t0-4.4"/><path class="steam s2" d="M256.6 88q-1.6-2.2 0-4.4t0-4.4"/>
      ${p('M251.2 90.6H259.4V98.8Q259.4 100 258.2 100H252.4Q251.2 100 251.2 98.8Z', '#d9efec', 'fill-opacity=".35"')}${p('M251.7 93.4H258.9V98.6Q258.9 99.5 258 99.5H252.6Q251.7 99.5 251.7 98.6Z', '#6b3b1f')}
      ${s('M251.7 93.5H258.9', '#b07a4e', .55)}${s('M255 99.2L257.8 86.6', '#eef8f6', .55, o(.75))}${s('M250.4 90.2L251.2 91V98.8Q251.2 100 252.4 100H258.2Q259.4 100 259.4 98.8V90.6', '#e8f6f4', .45)}
      ${s('M259.4 92.2Q262.6 92.2 262.6 95.2Q262.6 98.2 259.4 98.2', '#e8f6f4', .9, o(.85))}${s('M252.3 92.2h1.4M252.3 94.8h2.2M252.3 97.2h1.4', '#fff', .3, o(.85))}</g>`;
  // 스탠드 자리: 테슬라 코일. 나무 받침함과 계기, 1차 코일(구리관 나선), 2차 코일(감은 구리선), 알루미늄 토로이드
  const prim = (front) => [[7.2, 1.5], [9.6, 1.95], [12, 2.4]].map(([rx, ry]) => s(`M${f(285 - rx)} 116.6A${rx} ${ry} 0 0 ${front ? 0 : 1} ${f(285 + rx)} 116.6`, '#c77b3e', .9) + s(`M${f(285 - rx)} 116.3A${rx} ${ry} 0 0 ${front ? 0 : 1} ${f(285 + rx)} 116.3`, '#f0b57e', .3)).join('');
  const coil = `${r(269.6, 117.4, 30.8, 2.6, '#4a3222', 'rx=".6"')}${r(271, 120, 28, 15.6, '#5d3f2b')}${r(272.8, 121.6, 24.4, 12.4, '#25282b', 'rx=".6"')}${r(272.4, 135.6, 3, 1.8, '#2e2018')}${r(294.6, 135.6, 3, 1.8, '#2e2018')}
    <circle cx="279.4" cy="127.8" r="4.5" fill="#3a3e42"/><circle cx="279.4" cy="127.8" r="3.7" fill="#f1ecdc"/>${s('M281.4 125.4A3.2 3.2 0 0 1 282.2 129.6', '#c0392b', .55)}
    <g class="lb-needle">${s('M279.4 127.8V124.8', '#1e1e1e', .45, 'stroke-linecap="round"')}</g><circle cx="279.4" cy="127.8" r=".55" fill="#1e1e1e"/>
    <circle cx="291.4" cy="124.8" r="1.6" fill="#6b6f72"/><circle class="lb-pilot" cx="291.4" cy="124.8" r="1.05"/>${r(288.2, 128.4, 6.4, 3.6, '#b89a5a', 'rx=".4"')}${s('M289 129.6h4.8M289 130.8h3.2', '#6b5530', .35)}
    ${prim(false)}${r(280.4, 64.4, 9.2, 50.8, 'url(#rs-lab-wind)')}${r(280.4, 64.4, 9.2, 50.8, 'url(#rs-lab-turns)')}${r(279.8, 63.2, 10.4, 2, '#3a3e42', 'rx=".4"')}${r(279.2, 114.2, 11.6, 2.8, '#3a3e42', 'rx=".5"')}
    ${prim(true)}${r(283.9, 61.4, 2.2, 2.2, '#8a939a')}<ellipse cx="285" cy="59.6" rx="12.6" ry="4.3" fill="url(#rs-lab-tor)"/>${s('M272.6 60.2A12.6 4.3 0 0 0 297.4 60.2', '#59636b', .5)}
    <ellipse cx="284.4" cy="58.2" rx="8.6" ry="1.7" fill="none" stroke="#fff" stroke-width=".55" ${o(.6)}/>`;
  // 침대 자리: 알루미늄 X자 다리의 간이침대, 국방색 캔버스, 베개, 접은 모포, 둘둘 만 청사진, 밑에 공구함
  const cot = `${r(355.6, 128.4, 22.8, 2, '#c94a3e', 'rx=".5"')}${r(356, 130.2, 22, 6.8, '#b8392f', 'rx=".8"')}${s('M362.6 128.4V127.2H371.4V128.4', '#2b2e30', .8)}${r(365.8, 130.4, 2.4, 1.4, '#d8d8d8')}
    ${[311, 348, 385].map((c) => s(`M${c - 6.5} 125L${c + 6.5} 137.4M${c + 6.5} 125L${c - 6.5} 137.4`, '#8b949b', 1.5, 'stroke-linecap="round"')).join('')}
    ${s('M301.8 113.2H394.2', '#6f787e', 1.1)}${p('M301.8 113.6Q348 116.8 394.2 113.6V118.4H301.8Z', '#7c8754')}
    ${p('M303.4 117.6H327.2V111.4Q327.2 109.6 325.4 109.6H305.2Q303.4 109.6 303.4 111.4Z', '#6d7457')}${s('M303.6 112.4H327M303.6 115H327', '#565c44', .5)}${r(319.4, 109.6, 1.4, 8, '#7d3a30', o(.7))}
    ${r(331, 108.4, 20, 2.8, '#2f5f9e', 'rx="1.4"')}${r(329, 110.8, 20.6, 3, '#3b6db0', 'rx="1.5"')}<g fill="#8fb3e0"><circle cx="349.6" cy="112.3" r="1.5"/><circle cx="351" cy="109.8" r="1.4"/></g>${s('M338 108.4V113.8', '#c0392b', .6)}
    ${p('M354.6 113.6C352.6 113.6 351.8 112.2 352.4 110C353 107 354.8 105.2 358.2 105H379.8C383.2 105.2 385 107 385.6 109.8C386.2 112.2 385.4 113.6 383.4 113.6Z', 'url(#rs-lab-pil)')}
    ${s('M356.4 106.8Q369 108.4 382.2 106.8', '#fff', .7, o(.55))}${s('M360 112.2Q369 110.8 378.6 112.2', '#a8a28e', .5, o(.6))}
    ${r(300, 118, 96, 7, '#5f6a3e', 'rx="1"')}${s('M300.6 118.6H395.4', '#a1ab72', .6)}${s('M300.4 124.4H395.6', '#46502c', .7)}
    ${r(300.2, 112.4, 2.4, 13, '#8b949b', 'rx="1"')}${r(393.4, 112.4, 2.4, 13, '#8b949b', 'rx="1"')}`;
  // 블라인드 줄: 걷어 올리면 길게, 내리면 짧게 늘어진다
  const cord = (cls, y) => `<g class="${cls}">${s(`M237 18.4V${y}`, '#d8d4c6', .4)}${p(`M236.2 ${y}h1.6l.4 3.2h-2.4Z`, '#e7e2d4')}</g>`;
  const props = `${plant}${lens}${stool}${office}${table}${coil}${cot}${cord('lb-cord-dn', 51.6)}${cord('lb-cord-up', 75.4)}
    ${s('M28.4 94.9H151.6', '#fff', .4, o(.16))}${p('M0 0H400V230H0ZM171 15V63H239V15Z', '', 'class="lb-dim" fill-rule="evenodd"')}`;

  // 빛: 코일 둘레 푸른 빛, 방전 불꽃, 번개 때 방을 스치는 빛, 확대경 등 원뿔, 형광 시약, 표시등
  const zap = (x, y, a, L, n) => {
    let d = `M${f(x)} ${f(y)}`, px = x, py = y;
    for (let i = 1; i <= n; i++) {
      a += (rnd() - .5) * .7;
      const st = L / n, j = (rnd() - .5) * 3.2;
      px += Math.cos(a) * st - Math.sin(a) * j; py += Math.sin(a) * st + Math.cos(a) * j;
      d += `L${f(px)} ${f(py)}`;
      if (i === 2 || i === n - 1) { // 곁가지
        let bx = px, by = py;
        const b = a + (rnd() < .5 ? -.8 : .8);
        d += `M${f(px)} ${f(py)}`;
        for (let k = 0; k < 2; k++) { bx += Math.cos(b) * st * .7 + (rnd() - .5) * 1.4; by += Math.sin(b) * st * .7 + (rnd() - .5) * 1.4; d += `L${f(bx)} ${f(by)}`; }
        d += `M${f(px)} ${f(py)}`;
      }
    }
    return d;
  };
  const ARCS = [[272.8, 59.8, -2.8, 25, 7], [297.2, 59.6, -.45, 21, 6], [278, 56.4, -2.25, 22, 6], [285.6, 55.4, -1.6, 24, 7], [292.4, 56, -.95, 22, 6]];
  const arcs = ARCS.map(([x, y, a, L, n], i) => { const d = zap(x, y, a, L, n); return `<g class="lb-zap z${i + 1}">${s(d, '#8a8cff', 2.6, o(.3))}${s(d, '#bcd0ff', 1.1, o(.75))}${s(d, '#fbfdff', .45)}</g>`; }).join('');
  const glow = `<circle class="lb-cglow" cx="285" cy="60" r="38" fill="url(#rs-lab-cglow)"/><g stroke-linecap="round" stroke-linejoin="round">${arcs}</g>
    ${p('M64.4 74.4L73.4 72.6L82 94.4H57.4Z', 'url(#rs-lab-cone)', 'class="lb-cone"')}<ellipse class="lb-cone" cx="69" cy="73.6" rx="3.6" ry="1.1" fill="#fff6d8" transform="rotate(-14 69 73.6)"/>
    <ellipse class="lb-gflask" cx="19" cy="43" rx="9" ry="7" fill="url(#rs-lab-green)"/><circle class="lb-ind-g" cx="331.4" cy="26" r="3.6" fill="url(#rs-lab-green)"/>
    <circle class="lb-ind lb-lit2" cx="331.4" cy="26" r="1.35"/><circle class="lb-pilot lb-lit2" cx="291.4" cy="124.8" r="1.05"/>${r(0, 0, 400, 230, '#dfe8ff', 'class="lb-wash" fill-opacity=".09"')}`;

  // 시간마다 바뀌는 바깥 색: [낮, 해질녘, 밤(잘 때 포함)]
  const PAL = { far: ['#c2d0d7', '#6f5a78', '#1a2034'], near: ['#98a6b0', '#463a52', '#10152a'], brick: ['#b9958a', '#6a4250', '#181d2e'], tank: ['#a8998a', '#594858', '#141a2c'],
    glaze: ['#eef5f7', '#f6b27c', '#222a42'], band: ['#8f6a5e', '#4f3040', '#121626'] };
  const none = ['.floor-line', '.rug', '.rug-line', '.poster', '.poster-sky', '.hill1', '.hill2', '.win-bar', '.sky', '.sun', '.cloud', '.moon', '.moon-cut', '.star', '.shade', '.book1', '.book2', '.book3', '.book4',
    '.pot', '.leaf', 'rect.wood[x="14"][y="44"]', '#scene > .table-mug', 'rect.metal[x="284"]', 'ellipse.metal', 'rect.wood-dark[x="137"]', 'rect.wood[x="108"]', 'rect.wood-dark[x="111"]',
    '#scene > .arm', '#scene > .arm-dark', 'rect.wood-dark[x="179"]', 'rect.wood-dark[x="229"]', 'rect.wood[x="245"]', 'rect.wood-dark[x="256"]', 'rect.wood-dark[x="250"]',
    '#scene > rect.wood[x="388"]', '#scene > .pillow', '#scene > .sheet', '#scene > .blanket', '#scene > .fold', '#scene > rect.wood[x="300"]', '#scene > rect.wood-dark[x="300"]',
    '#scene > rect.wood-dark[x="389"]', '#blanketOver .wood', '.lb-sk', '.lb-v-k', '.lb-v-n', '.lb-v-z', '.lb-flash', '.lb-moonglow', '.lb-raised', '.lb-cord-up', '.lb-lp-k', '.lb-lp-n',
    '.lb-lit', '.lb-lit2', '.lb-ind-g', '.lb-cone', '.lb-gflask', '.lb-wash', '.lb-dim', '.lb-zap.z2', '.lb-zap.z3', '.lb-zap.z4', '.lb-zap.z5'];
  const css = `
  ${R}[viewBox][role] { --wall: #a9c3ba; --wall-line: #3a4a46; --floor: #8e9997; --floor-line: #7b8684; --wood: #34393e; --wood-dark: #76828a; --metal: #8b949b; --frame: #87939a;
    --mug: #cfe7e3; --lamp: #a8ccff; --arm: #33677f; --arm-dark: #285467; --laptop: #b3bac0; --screen: #121c26; }
  ${K}[viewBox][role] { --wall: #b2b09a; --floor: #918c83; --floor-line: #7f7a71; --arm: #3b6474; --arm-dark: #2f5262; }
  ${N}[viewBox][role] { --wall: #3d5755; --wall-line: #243230; --floor: #3a4244; --floor-line: #30373a; --wood: #26292d; --wood-dark: #4e5960; --frame: #56626a; --laptop: #8d969e;
    --arm: #275063; --arm-dark: #1e4152; }
  ${none.map((k) => `${R} ${k}`).join(', ')} { display: none; }
  ${R} #blanketOver .blanket { fill: ${shade('#6d7457')}; } ${R} #blanketOver .fold { stroke: ${shade('#565c44')}; } ${R} #blanketOver .wood-dark { fill: ${shade('#5f6a3e')}; }
  ${R} .lb-tile { fill: #d4e2db; } ${R} .lb-grout { stroke: #a5b9b1; stroke-width: .4; fill: none; } ${R} .lb-trim { fill: #7d998f; }
  ${K} .lb-tile { fill: #d8d4c1; } ${K} .lb-grout { stroke: #b0aa97; } ${K} .lb-trim { fill: #8d8a75; }
  ${N} .lb-tile { fill: #4a6562; } ${N} .lb-grout { stroke: #3a504e; } ${N} .lb-trim { fill: #2f4341; }
  ${R} .lb-mat { fill: #43474d; } ${R} .lb-mat2 { fill: #2b2e33; } ${N} .lb-mat { fill: #2c2f34; } ${N} .lb-mat2 { fill: #1d1f23; }
  ${Object.entries(PAL).map(([k, [d, e, n]]) => `${R} .lb-${k} { fill: ${d}; } ${K} .lb-${k} { fill: ${e}; } ${N} .lb-${k} { fill: ${n}; } ${R} .lb-${k}-s { stroke: ${d}; } ${K} .lb-${k}-s { stroke: ${e}; } ${N} .lb-${k}-s { stroke: ${n}; }`).join(' ')}
  ${R} .lb-lit { fill: #ffd27a; } ${W} .lb-lit rect:nth-child(3n) { display: none; } ${R} .lb-smoke { fill: #f2f4f4; } ${K} .lb-smoke { fill: #c9a6a8; }
  ${R} .lb-sk-d, ${K} .lb-sk-k, ${K} .lb-v-k, ${K} .lb-raised, ${K} .lb-cord-up, ${K} .lb-lp-k, ${K} .lb-lit, ${W} .lb-lit, ${W} .lb-sk-n, ${W} .lb-v-n, ${W} .lb-flash, ${W} .lb-lp-n,
  ${W} .lb-wash, ${Z} .lb-sk-z, ${Z} .lb-v-z, ${Z} .lb-moonglow, ${N} .lb-lit2, ${W} .lb-ind-g, ${K} .lb-cone, ${W} .lb-cone, ${N} .lb-gflask, ${W} .lb-dim, ${Z} .lb-dim, ${K} .lb-dim { display: inline; }
  ${K} .lb-sk-d, ${N} .lb-sk-d, ${K} .lb-v-d, ${N} .lb-v-d, ${N} .lb-smoke, ${K} .lb-blinds, ${K} .lb-cord-dn, ${K} .lb-lp-d, ${N} .lb-lp-d { display: none; }
  ${R} .lb-slat { stroke: #bdb7a6; } ${R} .lb-slat-sh { stroke: #8f897a; transform: translateY(.65px); } ${R} .lb-slat-r { fill: #b3ad9c; }
  ${W} .lb-slat { stroke: #6e7486; stroke-width: 2.5; } ${W} .lb-slat-sh { stroke: #4b5060; transform: translateY(1px); } ${W} .lb-slat-r { fill: #62687a; }
  ${Z} .lb-slat { stroke: #5c6478; stroke-width: 3.25; } ${Z} .lb-slat-sh { stroke: #434a5c; transform: translateY(1.4px); } ${Z} .lb-slat-r { fill: #545b6e; }
  ${K} .lb-slat-r { fill: #d8cbb4; }
  ${R} .lb-lp-d .lb-lp-g { stroke: #fff8de; opacity: .55; } ${R} .lb-lp-k rect { fill: #ff9a48; opacity: .32; } ${R} .lb-lp-n .lb-lp-g { stroke: #dfe9ff; opacity: .55; }
  ${R} .lb-dim { fill: #0b1530; } ${W} .lb-dim { opacity: .22; } ${Z} .lb-dim { opacity: .1; } ${K} .lb-dim { fill: #4a2a3a; opacity: .07; }
  ${R} .lb-knife { transform-origin: 316px 46.2px; transition: transform .6s; } ${Z} .lb-knife { transform: scale(1, -.42); }
  ${R} .lb-ind { fill: #46e07a; } ${Z} .lb-ind { fill: #ff4a3a; } ${R} .lb-pilot { fill: #ffb43a; } ${Z} .lb-pilot { fill: #ff4a3a; }
  ${R} .lb-needle { transform-origin: 279.4px 127.8px; transform: rotate(-48deg); transition: transform .8s; } ${K} .lb-needle { transform: rotate(8deg); }
  ${W} .lb-needle { animation: rs-lab-needle 1.6s ease-in-out infinite alternate; } ${Z} .lb-needle { transform: rotate(-118deg); }
  ${R} #lampGlow { opacity: .18; } ${K} #lampGlow { opacity: .4; } ${W} #lampGlow { opacity: .85; } ${Z} #lampGlow { opacity: 0; }
  ${R} .lb-cglow { opacity: .22; } ${K} .lb-cglow { opacity: .4; } ${W} .lb-cglow { opacity: .75; animation: rs-lab-hum 2.8s ease-in-out infinite; } ${Z} .lb-cglow, ${Z} .lb-zap { display: none; }
  ${R} .lb-zap { opacity: 0; } ${R} .lb-zap.z1 { animation: rs-lab-zap 6.5s linear infinite; } ${K} .lb-zap.z3, ${K} .lb-zap.z4, ${W} .lb-zap { display: inline; }
  ${K} .lb-zap.z1 { animation-duration: 3.4s; } ${K} .lb-zap.z3 { animation: rs-lab-zap 4.6s linear -1.7s infinite; } ${K} .lb-zap.z4 { animation: rs-lab-zap 5.3s linear -3.1s infinite; }
  ${W} .lb-zap.z1 { animation: rs-lab-zap2 2.3s linear infinite; } ${W} .lb-zap.z2 { animation: rs-lab-zap2 2.9s linear -1.1s infinite; } ${W} .lb-zap.z3 { animation: rs-lab-zap2 2.1s linear -.6s infinite; }
  ${W} .lb-zap.z4 { animation: rs-lab-zap2 3.3s linear -2s infinite; } ${W} .lb-zap.z5 { animation: rs-lab-zap2 2.6s linear -1.5s infinite; }
  ${R} .lb-bolt, ${R} .lb-flash, ${R} .lb-lp-n, ${R} .lb-wash { animation: rs-lab-bolt 8.5s linear infinite; } ${R} .lb-rain { animation: rs-lab-rain .9s linear infinite; }
  ${K} .lb-cone { opacity: .6; } ${Z} .lb-gflask { opacity: .55; }
  ${R} .lb-bub circle { animation: rs-lab-bub 3.2s ease-in infinite; } ${R} .lb-bub circle + circle { animation-delay: -1.7s; } ${Z} .lb-bub circle { animation-duration: 6s; }
  ${R} .lb-trapc { transform-origin: 41.9px 80.4px; animation: rs-lab-trap 7s ease-in-out infinite; }
  @keyframes rs-lab-zap { 0%, 84%, 100% { opacity: 0; } 85% { opacity: 1; } 87% { opacity: .25; } 88.5% { opacity: 1; } 92% { opacity: 0; } }
  @keyframes rs-lab-zap2 { 0%, 100% { opacity: 0; } 5% { opacity: 1; } 13% { opacity: .35; } 19% { opacity: 1; } 27% { opacity: .5; } 34% { opacity: 0; } }
  @keyframes rs-lab-bolt { 0%, 80%, 100% { opacity: 0; } 81% { opacity: 1; } 82.5% { opacity: .15; } 84% { opacity: 1; } 88% { opacity: 0; } }
  @keyframes rs-lab-rain { to { transform: translate(-3px, 12px); } }
  @keyframes rs-lab-hum { 50% { opacity: .6; } }
  @keyframes rs-lab-needle { from { transform: rotate(44deg); } to { transform: rotate(52deg); } }
  @keyframes rs-lab-bub { 0% { transform: translateY(0); opacity: 0; } 15% { opacity: .9; } 100% { transform: translateY(-4.6px); opacity: 0; } }
  @keyframes rs-lab-trap { 50% { transform: rotate(-5deg); } }`;

  (window.MT_ROOMS = window.MT_ROOMS || {})['lab'] = { css, wall, view, floor, props, glow };
})();
