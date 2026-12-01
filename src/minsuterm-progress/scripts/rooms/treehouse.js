'use strict';
// 방 스타일: 숲속 트리하우스 — 나무 몸통이 방을 뚫고 지나가는 나무 위 오두막 (MinsuTerm 진행도, 꾸미기 → 진행도 → 방 스타일)
// 낮엔 둥근 창으로 잎 사이 햇살 기둥이 비스듬히 들어와 이끼 러그에 볕이 고이고, 창밖 가지에서 다람쥐가 도토리를 먹는다.
// 해질녘엔 잎이 노을에 비치고 햇살이 낮게 누우며 반딧불 병에 하나둘 불이 든다. 밤엔 가지에 부엉이가 앉고
// 반딧불이 창밖과 방 안을 떠다니며 통나무 화분의 작은 버섯이 은은히 빛난다. 잘 때는 해먹이 몸무게만큼 처져
// 잎이 몸을 감싸고, 병 속 반딧불도 몇 마리만 깜빡인다.
(() => {
  const R = '#room[data-room="treehouse"]';
  const f = (n) => +n.toFixed(2);
  let seed = 23;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const stops = (st) => st.map(([o, c, op]) => `<stop offset="${o}" stop-color="${c}"${op == null ? '' : ` stop-opacity="${op}"`}/>`).join('');
  const lg = (id, st, a = 'x2="0" y2="1"') => `<linearGradient id="rs-treehouse-${id}" ${a}>${stops(st)}</linearGradient>`;
  const rg = (id, a, st) => `<radialGradient id="rs-treehouse-${id}" ${a}>${stops(st)}</radialGradient>`;
  const U = 'gradientUnits="userSpaceOnUse"';
  const P = (d, c, x = '') => `<path d="${d}" fill="${c}"${x}/>`; // 채운 모양
  const L = (d, c, w, x = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"${x}/>`; // 선
  const E = (cx, cy, rx, ry, c, x = '') => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"${c ? ` fill="${c}"` : ''}${x}/>`;
  const op = (v) => ` opacity="${v}"`;
  const C = (cx, cy, r, c) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${c}"/>`;
  // 닫힌 곡선(캣멀롬 → 베지어)과 그 위에 결을 준 덩어리
  const smooth = (pts) => {
    let d = `M${pts[0][0]} ${pts[0][1]}`;
    for (let i = 0; i < pts.length; i++) {
      const p0 = pts[(i - 1 + pts.length) % pts.length], p1 = pts[i], p2 = pts[(i + 1) % pts.length], p3 = pts[(i + 2) % pts.length];
      d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${p2[0]} ${p2[1]}`;
    }
    return d + 'Z';
  };
  const blob = (cx, cy, rx, ry, n, amp, ph) => smooth(Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2, w = 1 + amp * (Math.sin(3 * t + ph) * .5 + Math.sin(7 * t + ph * 2) * .3 + (rnd() - .5) * .5);
    return [f(cx + rx * w * Math.cos(t)), f(cy + ry * w * Math.sin(t))];
  }));
  // 이끼: 타원 안에 작은 봉오리를 흩뿌린다(밝은 것·중간·그늘). 색은 시간대 class가 준다
  const moss = (cx, cy, rx, ry, n) => {
    const d = ['', '', ''];
    for (let i = 0; i < n; i++) {
      const t = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * .94, w = .9 + rnd() * 1.5, h = .45 + rnd() * .55, k = rnd();
      d[k < .45 ? 0 : k < .76 ? 1 : 2] += `M${f(cx + Math.cos(t) * r * rx)} ${f(cy + Math.sin(t) * r * ry)}q${f(w / 2)} ${f(-h * 2)} ${f(w)} 0`;
    }
    return d.map((s, i) => `<path class="th-m${i + 1}" d="${s}"/>`).join('');
  };
  // 잎 하나(밑동 0,0 → 끝 0,-7). 색은 쓰는 쪽 class가 준다. a=0이면 위, 180이면 아래를 향한다
  const leaf = (x, y, a, s, c) => `<use href="#rs-treehouse-leaf" class="th-${c}" transform="translate(${f(x)} ${f(y)}) rotate(${f(a)}) scale(${f(s)})"/>`;
  const cluster = (x, y, n, dir, spread, s0, s1, cls) => {
    let o = '';
    for (let i = 0; i < n; i++) {
      const a = dir + (rnd() - .5) * 2 * spread, r = rnd() * 2.6, rad = (a * Math.PI) / 180;
      o += leaf(x + Math.sin(rad) * r, y - Math.cos(rad) * r, a, s0 + rnd() * (s1 - s0), cls[i % cls.length]);
    }
    return o;
  };
  const sway = (x, y, d, inner) => `<g class="th-sway" style="transform-origin:${x}px ${y}px;animation-delay:${d}s">${inner}</g>`;
  const acorn = (x, y, s = 1, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">${E(0, 1.1, 1.25, 1.6, '#b9824a')}${P('M-1.45 .2Q0-1.7 1.45 .2Z', '#6b4426')}${L('M0-.9V-1.6', '#5a381f', .4)}${E(-.45, 1, .3, .7, '#fff', op(.22))}</g>`;
  const C3 = ['c1', 'c2', 'c3'];

  // ---------- 벽: 세로 널벽, 들보 위로 늘어진 잎, 방을 뚫고 지나가는 나무 몸통과 구멍 선반, 나이테 원판 ----------
  seed = 31;
  let boards = '', seams = '', knots = '';
  for (let x = 0, i = 0; x < 400; i++) {
    const w = 18 + rnd() * 6;
    boards += `<rect x="${f(x)}" y="7" width="${f(w)}" height="109" fill="${i % 2 ? '#fff' : '#000'}"${op(i % 2 ? .035 : .05)}/>`;
    seams += `M${f(x + w)} 7V116`;
    if (i % 3 === 1) { const ky = 30 + rnd() * 70, kx = x + 5 + rnd() * (w - 10); knots += `${E(f(kx), f(ky), 1, 1.6, '#5a3a22')}<ellipse cx="${f(kx)}" cy="${f(ky)}" rx="2" ry="3.2"/>`; }
    x += w;
  }
  // 몸통 껍질 결
  let ridges = '', ridgeHi = '';
  for (let i = 0; i < 10; i++) {
    const x0 = 11 + i * 5.9 + (rnd() - .5) * 2;
    let y = -2 + rnd() * 18, d = `M${f(x0)} ${f(y)}`, dh = `M${f(x0 + 1.1)} ${f(y + 3)}`;
    const end = Math.min(120, y + 50 + rnd() * 70);
    while (y < end) { const dy = 7 + rnd() * 7; d += `q${f((rnd() - .5) * 2.4)} ${f(dy / 2)} ${f((rnd() - .5) * 1.4)} ${f(dy)}`; dh += `q${f((rnd() - .5) * 1.6)} ${f(dy / 2)} ${f((rnd() - .5) * 1)} ${f(dy)}`; y += dy; }
    ridges += d; ridgeHi += dh;
  }
  const hollow = blob(38.6, 37.6, 18.4, 15.2, 16, .12, 1.3), hollowIn = blob(38.6, 38, 15.6, 12.6, 16, .08, 2.1);
  // 나무 구멍 선반: 도토리 유리병, 꿀단지, 솔방울, 도토리 하나, 구멍 가장자리에 돋은 버섯
  const shelf = `${P(hollow, '#7c614a')}${L(hollow, '#4d3a2b', .7)}${P(hollowIn, 'url(#rs-treehouse-hol)')}
    <rect x="22.4" y="44.6" width="32.6" height="2" rx=".6" fill="#8a6040"/><rect x="22.4" y="44.6" width="32.6" height=".5" fill="#c49a6a"${op(.6)}/>
    <rect x="23.6" y="33.6" width="7.2" height="11" rx="1.8" fill="#e4f2ec"${op(.22)}/>
    ${acorn(25.6, 41, .95, -20)}${acorn(28.6, 41.4, .95, 15)}${acorn(27, 38.2, .95, 5)}${acorn(25.4, 35.6, .9, -30)}${acorn(28.8, 35.8, .9, 20)}
    <rect x="23.6" y="33.6" width="7.2" height="11" rx="1.8" fill="none" stroke="#e8f4ee" stroke-width=".4"${op(.7)}/>${L('M24.6 35v8', '#fff', .6, op(.45))}
    <rect x="24" y="31.8" width="6.4" height="2.2" rx=".6" fill="#c9a06a"/>${L('M24 32.6h6.4', '#a87e4e', .35)}
    ${P('M32.6 39.4Q32.6 37.6 34.2 37.6H37Q38.6 37.6 38.6 39.4V43.6Q38.6 44.6 37.6 44.6H33.6Q32.6 44.6 32.6 43.6Z', '#e5a332', op(.88))}
    ${L('M33.4 40.4v3.2', '#fff', .55, op(.5))}${P('M32.4 37.4Q35.6 35.6 38.8 37.4L38.4 38.4H32.8Z', '#e8dcc0')}${L('M32.8 38.2h5.6', '#b5523a', .45)}
    <g transform="translate(43.8 41.6) rotate(-8)">${E(0, 0, 2.1, 3.1, '#7a5232')}${L('M-1.9-2q1.9 1 3.8 0M-1.9-.6q1.9 1 3.8 0M-1.9.8q1.9 1 3.8 0M-1.9 2.2q1.9 1 3.8 0', '#4e321c', .45)}</g>
    ${acorn(50.2, 42.4, 1, 70)}${L('M22 26.6Q38.6 20.8 55.2 26.6', '#1a0f08', 2.4, op(.35))}
    <g transform="translate(54.4 49.6)">${P('M-.3 0V-2.2h.9V0Z', '#efe3c8')}${P('M-1.8-2Q.15-4.4 2.1-2Z', '#c99a5a')}</g>`;
  // 액자 자리: 노끈에 건 나이테 원판(가장자리에서 안쪽으로 갈라진 틈)
  const ring = `${L('M94 24.4L88.8 29.6M94 24.4L99.2 29.6', '#cdb88a', .5)}<circle cx="94" cy="24.4" r=".7" fill="#3e2716"/>
    ${E(94.6, 38.6, 11.8, 11.6, '#000', op(.16))}<circle cx="94" cy="37.6" r="11.6" fill="#5a4130"/><circle cx="94" cy="37.6" r="10.4" fill="#dcb787"/><circle cx="93.7" cy="37.8" r="7" fill="#cf9f6a"/>
    <g fill="none" stroke="#b07f4c" stroke-width=".38">${[1.9, 3.4, 4.9, 6.2, 8.2, 9.4].map((a, i) => `<ellipse cx="${f(93.5 + i * .09)}" cy="${f(37.9 - i * .05)}" rx="${a}" ry="${f(a - .1)}"/>`).join('')}</g>
    <circle cx="93.5" cy="37.9" r=".6" fill="#8a5a32"/>${P('M102.6 43.4L97.6 40.6L102.2 44.6Z', '#5e3f24', op(.7))}${L('M85.2 31.4A11.4 11.4 0 0 1 95 26.1', '#8a6a4e', .8)}`;
  // 창 오른쪽 나무못에 건 밧줄 타래
  const rope = `<rect x="260.4" y="22.6" width="3.2" height="2.6" rx=".6" fill="#4e321c"/>
    <g fill="none" stroke="#c9a66b" stroke-width="1.05"><ellipse cx="262" cy="33.4" rx="4.6" ry="8"/><ellipse cx="261.4" cy="33.8" rx="3.6" ry="7.4"/><ellipse cx="262.6" cy="33.6" rx="5.4" ry="8.2"/></g>
    ${L('M259 25.4Q262 27.6 265 25.4', '#a8834e', 1.3)}${L('M258.6 40.6Q257.6 45 259.4 48.6', '#c9a66b', 1)}`;
  seed = 57;
  // 들보 너머로 늘어진 잎(창 위는 성기게)과 창 왼쪽 덩굴
  const canopy = [[6, 10], [30, 12], [56, 9], [84, 11], [110, 10], [136, 9], [182, 5], [206, 4], [232, 5], [258, 9], [284, 11], [310, 9], [336, 12], [362, 10], [388, 11]]
    .map(([x, n], i) => { const y = 3 + (i % 3) * 1.2, c = cluster(x, y, n, 180, 80, .75, 1.15, C3); return i % 3 ? c : sway(x, y, -i * 1.1, c); }).join('');
  const vine = sway(150, 6, -2, L('M150 6C148 14 153 22 150 30C148.6 34 149.6 37 150.6 39', 'currentColor', .7, ' class="th-vs"')
    + [[149.4, 12, 120], [151.6, 17, -110], [149.6, 23, 125], [151.4, 28.6, -120], [149.8, 34, 130], [150.6, 39, 180]].map(([x, y, a], i) => leaf(x, y, a, .52 + (i % 3) * .06, C3[i % 3])).join(''));
  const wall = `<defs>
    ${lg('ao', [[0, '#1a0f08', .3], [1, '#1a0f08', 0]])}${lg('bark', [[0, '#4d3a2b'], [.28, '#614835'], [.72, '#6e543f'], [1, '#86684f']], 'x2="1" y2="0"')}
    ${rg('hol', 'cx=".5" cy=".75" r=".75"', [[0, '#3e2817'], [.7, '#24160c'], [1, '#160d07']])}
    <path id="rs-treehouse-leaf" d="M0 0C-2.1-1.3-2.7-4.6-.1-7.2C2.5-4.7 2.1-1.3 0 0Z"/>
  </defs>
    <path class="th-seam" d="${seams}" fill="none" stroke-width=".7"/>${boards}<g class="th-knot">${knots}</g>
    <rect x="0" y="7" width="400" height="7" fill="url(#rs-treehouse-ao)"/>
    <rect class="th-beam" x="0" y="0" width="400" height="7.2"/><rect x="0" y="5.9" width="400" height=".7" fill="#000"${op(.25)}/><rect x="0" y=".8" width="400" height=".6" fill="#fff"${op(.08)}/>
    ${P('M66 22C80 17 92 10 99.6-1H109C100 12 86 23 70.4 29Z', 'url(#rs-treehouse-bark)')}${L('M70 24.6C82 20.4 92 13 100.6 2', '#3f2d20', .7, op(.7))}
    ${P('M8-2C9.4 30 6 64 8.4 96C9 106 6 113 1.6 118.2L0 120H78C73.6 114 70.4 107.6 70.8 98C71.4 66 73.8 30 71.2-2Z', 'url(#rs-treehouse-bark)')}
    ${L(ridges, '#3a2a1d', 1.1, op(.75) + ' stroke-linecap="round"')}${L(ridgeHi, '#a0805f', .45, op(.55) + ' stroke-linecap="round"')}
    ${L('M70.6 6V112', '#000', 2.4, op(.1))}${L('M6.6 0H72.4', '#1a0f08', 2, op(.5))}
    ${shelf}${ring}${rope}${canopy}${vine}`;

  // ---------- 창: 둥근 통나무 틀 너머 숲. 낮엔 햇살과 다람쥐, 해질녘엔 낮은 해, 밤엔 달과 부엉이 ----------
  const WIN = 'M178 12H232Q246 12 246 26V50Q246 64 232 64H178Q164 64 164 50V26Q164 12 178 12Z';
  seed = 77;
  const squirrel = `<g transform="translate(225.6 50.2)">
      <path class="th-tail th-sq2" d="M1.4-1C5.2-1.2 6.6-4.4 5.2-7.2C4.2-9.2 5.6-11.2 7.4-10.6C9.4-10 9.6-7 8.2-5.2C9.8-3 8.6.5 4.4.7C3 .8 1.9.2 1.4-1Z"/>
      <ellipse class="th-sq1" cx=".3" cy="-2.9" rx="2.3" ry="3.1" transform="rotate(-12 .3 -2.9)"/>${E(-.7, -2.5, 1.05, 1.9, '#ecc89a')}
      <circle class="th-sq1" cx="-1.1" cy="-6.5" r="1.9"/><ellipse class="th-sq1" cx="-2.7" cy="-6" rx="1" ry=".8"/>
      <path class="th-sq2" d="M-.5-8.1L.1-10L.8-7.9Z"/><circle cx="-1.7" cy="-6.9" r=".38" fill="#1a120c"/><circle cx="-3.5" cy="-6.1" r=".25" fill="#2a1a12"/>
      ${E(-2.5, -3.9, .75, .95, '#c8954a')}${P('M-3.3-4.4Q-2.5-5.5-1.7-4.4Z', '#6b4426')}<ellipse class="th-sq1" cx=".7" cy="-.3" rx="1.4" ry=".5"/></g>`;
  const owl = `<g transform="translate(221.6 50.6)">
      ${P('M-2.8-7.4L-2.6-10.6L-1-8.4ZM2.8-7.4L2.6-10.6L1-8.4Z', '#4e4034')}${E(0, -4.6, 3.4, 4.5, '#5d4c3c')}${L('M-3.1-3.4Q-3.5 0-1.4.4M3.1-3.4Q3.5 0 1.4.4', '#43362b', .6)}
      <g fill="#8a7660"><circle cx="-1.25" cy="-6.5" r="1.55"/><circle cx="1.25" cy="-6.5" r="1.55"/></g><g fill="#f4c13a"><circle cx="-1.25" cy="-6.5" r=".9"/><circle cx="1.25" cy="-6.5" r=".9"/></g>
      <g fill="#1a120c"><circle cx="-1.2" cy="-6.5" r=".42"/><circle cx="1.2" cy="-6.5" r=".42"/></g><g class="th-lid" fill="#5d4c3c"><circle cx="-1.25" cy="-6.5" r="1"/><circle cx="1.25" cy="-6.5" r="1"/></g>
      ${P('M0-6L-.45-5.1L0-4.5L.45-5.1Z', '#c9a24a')}${L('M-1.4 0h1M.6 0h1', '#c9a24a', .55)}${L('M-3.3-6A4 4.4 0 0 1-1.4-8.9', '#b8c8e8', .4, op(.6))}</g>`;
  // 창밖: 높은 나무 위에서 내다본 숲. 잎 사이로 하늘 조각(낮: 파란 하늘과 구름, 해질녘: 노을, 밤: 달과 별)과 멀리 숲 지붕이 보인다
  const cloud = (x, y, s) => `<path d="M${x} ${y}h${f(11 * s)}a${f(3 * s)} ${f(3 * s)} 0 0 0-${f(2.6 * s)}-${f(4.2 * s)}a${f(4 * s)} ${f(4 * s)} 0 0 0-${f(7.2 * s)} ${f(.6 * s)}a${f(2.6 * s)} ${f(2.6 * s)} 0 0 0-${f(1.2 * s)} ${f(3.6 * s)}Z"/>`;
  let nstars = '';
  for (let i = 0; i < 18; i++) nstars += `<circle cx="${f(168 + rnd() * 74)}" cy="${f(15 + rnd() * 32)}" r="${f(.25 + rnd() * .35)}"${i % 3 ? '' : ' class="th-tw"'}/>`;
  const view = `<defs>
    <clipPath id="rs-treehouse-win"><path d="${WIN}"/></clipPath>
    ${lg('sky', [[0, '#5fb0e8'], [.6, '#a4d6f2'], [1, '#d6eef4']])}${lg('sky-k', [[0, '#5d4a8a'], [.4, '#e0788a'], [.75, '#f8ae6e'], [1, '#fcd79a']])}${lg('sky-n', [[0, '#0b1430'], [1, '#22305a']])}
    ${rg('sun', `${U} cx="240" cy="18" r="24"`, [[0, '#fffdf0'], [.16, '#fff8d8', .95], [.5, '#fff4c0', .35], [1, '#fff4c0', 0]])}
    ${rg('dsun', `${U} cx="208" cy="53" r="24"`, [[0, '#fff1c2'], [.2, '#ffc46a', .9], [.6, '#ff8a4a', .35], [1, '#ff8a4a', 0]])}
    ${rg('moon', `${U} cx="184" cy="25" r="14"`, [[0, '#e6ecff', .5], [1, '#e6ecff', 0]])}${lg('log', [[0, '#8a6644'], [.5, '#6a4a30'], [1, '#4a3220']])}
  </defs>
    <g clip-path="url(#rs-treehouse-win)">
      <rect class="th-sky" x="162" y="10" width="86" height="56"/>
      <g class="th-dd"><rect x="162" y="10" width="86" height="56" fill="url(#rs-treehouse-sun)"/><g fill="#fff"${op(.9)}>${cloud(180, 28, 1)}${cloud(206, 21, .7)}</g>
        ${L('M240 18L204 62M236 16L180 54', '#fffbe0', 1.6, op(.35) + ' stroke-linecap="round"')}</g>
      <g class="th-dk">${C(208, 53, 24, 'url(#rs-treehouse-dsun)')}${C(208, 53, 5, '#ffe3a0')}${L('M176 30h18M214 24h14', '#ffc8a0', .9, op(.55) + ' stroke-linecap="round"')}</g>
      <g class="th-dn">${C(184, 25, 14, 'url(#rs-treehouse-moon)')}<path d="M184 21.2A3.8 3.8 0 1 0 184 28.8A4.6 4.6 0 0 1 184 21.2Z" fill="#f3efd9"/><g fill="#fff">${nstars}</g></g>
      <path class="th-far" d="M162 54C166 50.6 171 50.4 174 53C177 49 183 48.6 186 52.4C189 50 194 50.2 196.4 53.2C200 49.4 206 49 209.4 52.8C212.4 50.4 217.4 50.6 219.6 53.8C223 49.8 229 49.4 232 53.2C235 50.8 240.4 50.8 248 53.6V66H162Z"/>
      <path class="th-far2" d="M162 59.6C166 56.4 171.4 56.4 174.6 59.4C178 56 184 56 187 59.4C191 56.6 196 57 198.6 60C202.6 56.8 208 57 211 60.2C215 57.4 220.4 57.8 222.6 60.6C226 57.6 232 57.4 235 60.4C238.6 58 244 58.2 248 60.4V66H162Z"/>
      <path class="th-br" d="M248 41.6C238 43.4 230 46.6 222 48C214 49.4 206 49 194 51.4L193.6 50.2C205 47.6 213 47.6 221 46.4C229 45 237 41.8 248 39.4ZM223.4 47.4C223 43 225 39.4 229 36.4L229.6 37C226.4 40 224.8 43.4 224.8 47.2Z"/>
      ${sway(194, 51, -3.6, cluster(194, 51, 8, 280, 50, .8, 1.1, ['w2', 'w1']))}${sway(229.4, 36.6, -1.8, cluster(229.4, 36.6, 6, 15, 45, .75, 1.05, ['w1', 'w2']))}
      <g class="th-dk-not" transform="translate(.4 -4.2)">${squirrel}</g><g class="th-dn" transform="translate(-.4 -3.4)">${owl}</g>
      ${sway(172, 14, -1, cluster(172, 14, 14, 158, 48, .95, 1.4, ['w1', 'w3', 'w2']))}${sway(239, 14, -5, cluster(239, 14, 14, 202, 48, .95, 1.4, ['w1', 'w2', 'w3']))}
      ${sway(206, 12, -3, cluster(206, 12, 5, 180, 45, .8, 1.05, ['w2', 'w1']))}${sway(169, 60, -6, cluster(169, 60, 8, 40, 40, .95, 1.3, ['w3', 'w1', 'w2']))}
      <rect class="th-dk" x="162" y="10" width="86" height="56" fill="#ff9a50"${op(.1)}/>
    </g>
    ${L(WIN, '#000', 2.4, op(.18) + ' transform="translate(.8 1.2)"')}<path class="th-frame" d="${WIN}" fill="none" stroke-width="4.4"/>
    <path class="th-frame-hi" d="M178.4 14.6H231.6Q243.4 14.6 243.4 26.4" fill="none" stroke-width=".7"/>
    <path class="th-vs" d="M163.6 20C160 16 156.4 14.6 153 15M246.6 58C250 57 253 55 254.6 52.4" fill="none" stroke-width=".9"/>
    ${leaf(153.4, 15, -80, .7, 'c2')}${leaf(156.6, 15.4, -40, .6, 'c1')}${leaf(159.4, 16.6, -110, .62, 'c3')}${leaf(254.6, 52.6, 30, .62, 'c1')}${leaf(251.6, 55.6, 80, .55, 'c2')}
    <rect x="157.4" y="64.4" width="95.2" height="5.4" rx="2.6" fill="url(#rs-treehouse-log)"/>
    ${L('M161 65.4H249', '#b08a60', .5, op(.7))}${L('M166 67.6h18M194 68.2h24M228 67.4h16', '#3e2a1a', .4, op(.7))}
    ${E(158.4, 67.1, 1.5, 2.6, '#d2a874')}${E(251.6, 67.1, 1.5, 2.6, '#c49a68')}
    <rect x="155" y="69.8" width="100" height="2.4" fill="url(#rs-treehouse-ao)"/>`;

  // ---------- 바닥: 넓은 마루널, 몸통이 지나가는 바닥 구멍, 이끼 러그, 들창, 떨어진 잎 ----------
  const SEAMS = [124.6, 130, 136.2, 143.4, 151.6, 161, 171.6, 183.6, 197, 212];
  const JOINTS = [[96, 0], [250, 0], [150, 1], [330, 1], [44, 2], [212, 2], [372, 2], [128, 3], [296, 3], [60, 4], [236, 4], [180, 5], [356, 5], [24, 6], [272, 6], [132, 7], [338, 7], [92, 8], [250, 8], [180, 9], [360, 9], [70, 10], [286, 10]];
  const YS = [120, ...SEAMS, 230];
  seed = 101;
  const MOSS = blob(200, 166, 160, 17.6, 30, .06, .4), MOSS2 = blob(200, 165.6, 147, 13.8, 26, .07, 2.2);
  let sprigs = '';
  for (let i = 0; i < 16; i++) {
    const t = rnd() * Math.PI * 2, x = f(200 + Math.cos(t) * 150 * (.9 + rnd() * .1)), y = f(166 + Math.sin(t) * 16.4);
    sprigs += `M${x} ${y}q-.6-1.6-1.6-2.2M${x} ${y}q.2-1.8 1.2-2.6M${x} ${y}v-2`;
  }
  const flowers = [[128, 163], [168, 172.4], [238, 160.8], [276, 170], [96, 168.6], [310, 164.4], [205, 174.6], [150, 157.8]]
    .map(([x, y], i) => `<circle cx="${x}" cy="${y}" r=".85" fill="${i % 3 ? '#f4f1dc' : '#f2d35a'}"/><circle cx="${x}" cy="${y}" r=".32" fill="${i % 3 ? '#f2c94a' : '#c8902a'}"/>`).join('');
  const floorLeaf = (x, y, a, c) => `<g transform="translate(${x} ${y}) rotate(${a})">${P('M0 0C-2.2-1.2-2.8-4.8-.1-7.4C2.6-4.8 2.2-1.2 0 0Z', c)}${L('M0-.2V-6.6', '#000', .35, op(.25))}</g>`;
  const floor = `<defs>${rg('mlit', `${U} cx="190" cy="184" r="64"`, [[0, '#e4f8a0', .3], [1, '#e4f8a0', 0]])}${rg('mlit-k', `${U} cx="112" cy="174" r="56"`, [[0, '#ffc47a', .3], [1, '#ffc47a', 0]])}</defs>
    <g class="th-fl" fill="none">${SEAMS.map((y, i) => `<path d="M0 ${y}H400" stroke-width="${f(.6 + i * .06)}"/>`).join('')}<path stroke-width=".7" d="${JOINTS.map(([x, i]) => `M${x} ${YS[i]}V${YS[i + 1]}`).join('')}"/></g>
    ${E(37, 125, 40.6, 4.4, '#1a110a')}${P('M0 118H78C79 121 79.6 123 79.2 124.6C60 126.8 18 126.8-1 124.6Z', 'url(#rs-treehouse-bark)')}
    ${L('M10 119.6q1 3 .2 6M26 119.6q-.8 3.2.4 6.4M44 119.8q1.2 3-.2 6.6M60 119.6q-.6 3 .6 6', '#3a2a1d', .9, op(.7))}${L('M-3.6 127.4Q37 132.6 79.6 127.4', '#c09868', .6, op(.5))}
    ${P(MOSS, '#000', op(.22) + ' transform="translate(0 1.4)"')}<path class="th-moss" d="${MOSS}"/><path class="th-moss2" d="${MOSS2}"/>
    ${moss(200, 165.4, 154, 16.2, 260)}
    <path class="th-dd" d="${MOSS2}" fill="url(#rs-treehouse-mlit)"/><path class="th-dk" d="${MOSS}" fill="url(#rs-treehouse-mlit-k)"/>
    <path class="th-sprig" d="${sprigs}" fill="none" stroke-width=".55" stroke-linecap="round"/>${flowers}
    ${P('M33.4 196.4H80.6L84.6 217.2H29.4Z', '#1a110a')}<path class="th-hatch" d="M34.6 197.6H79.4L83 216H30.8Z"/>
    ${L('M49.4 197.6L48.6 216M64.6 197.6L65.4 216', '#3e2a1a', .7)}${L('M35 198.4H79', '#fff', .4, op(.12))}${L('M39 198.6V203.4M75 198.6V203.4', '#2e2a28', 2, ' stroke-linecap="round"')}
    ${L('M53.6 214.6Q57 220.6 60.4 214.6', '#c9a66b', 1)}<g fill="#3e2a1a"><circle cx="53.6" cy="214.4" r=".7"/><circle cx="60.4" cy="214.4" r=".7"/></g>
    ${floorLeaf(118, 133, 64, '#c9a23a')}${floorLeaf(326, 204, -58, '#b8642e')}${floorLeaf(276, 141.6, 104, '#6aa846')}${floorLeaf(372, 182, 22, '#d08a34')}`;

  // ---------- 가구 위: 통판 책상, 통나무 버섯 화분, 잔가지 의자, 그루터기 의자, 나이테 탁자와 도토리 컵, 반딧불 병, 나뭇잎 해먹 ----------
  const stick = (d, w) => `<path class="th-stick" d="${d}" fill="none" stroke-width="${w}" stroke-linecap="round"/>`;
  const desk = `<rect x="40.4" y="99.4" width="31.2" height="12.6" rx=".8" fill="#6b4a2e"/>${L('M40.4 103.6H71.6M40.4 107.8H71.6', '#4e3420', .5)}
    <rect x="40.4" y="99.4" width="31.2" height="1.2" fill="#000"${op(.22)}/><circle cx="56" cy="105.8" r="1.4" fill="#8a6342"/><circle cx="55.6" cy="105.4" r=".5" fill="#b08a60"/>
    ${stick('M34.6 99.6C34 108 35.6 116 33.6 124C32.8 128 33.2 132 32.6 136.4M145.6 99.6C146.4 108 144.8 118 146.2 126C146.8 130 146.4 133 146.8 136.4', 3.4)}${stick('M34 128.2C70 126.6 110 129.6 146 127.8', 1.5)}
    ${P('M26.6 95.4Q26.6 94.2 27.8 94.2H152.6Q153.8 94.2 153.8 95.4V99.2Q140 100.6 124 99.8T90 100.4T56 99.6T26.6 99.8Z', '#9a6c44')}${L('M27.6 94.8H152.8', '#dcae78', .6, op(.75))}
    ${P('M26.6 98.2Q40 99.2 56 98.6T90 99.3T124 98.7T153.8 98.3V99.2Q140 100.6 124 99.8T90 100.4T56 99.6T26.6 99.8Z', '#4a3020')}${L('M32 96.4Q58 95.6 86 96.6T140 96.2', '#6e4a2c', .35, op(.8))}`;
  // 통나무 토막 화분: 광대버섯 둘과, 밤에 빛나는 작은 흰 버섯
  const pot = `${P('M33.4 88.2V93.6Q33.4 94.8 38.9 94.8Q44.4 94.8 44.4 93.6V88.2Z', '#5a4030')}${L('M35.2 89V94.2M37.7 89.3V94.6M40.4 89.3V94.6M42.9 89V94.2', '#3e2a1d', .45)}
    ${E(38.9, 88.2, 5.5, 1.5, '#c9a06a')}${E(38.9, 88.25, 4.4, 1.05, '#4c6e2c')}
    ${P('M36.4 88.4L36.7 84.4H38.1L38.4 88.4Z', '#efe6d0')}${P('M33.8 84.6Q34.4 80.4 37.4 80.2Q40.4 80.4 41 84.6Q37.4 85.4 33.8 84.6Z', '#d24f3a')}${L('M34.3 84.7Q37.4 85.6 40.5 84.7', '#eadcc0', .55)}
    <g fill="#fff8ea"><circle cx="35.7" cy="83.2" r=".45"/><circle cx="37.5" cy="81.5" r=".5"/><circle cx="39.3" cy="83.1" r=".42"/><circle cx="37.2" cy="83.9" r=".32"/><circle cx="35.9" cy="81.9" r=".3"/></g>
    ${P('M41.6 88.3L41.8 85.9H42.6L42.8 88.3Z', '#efe6d0')}${P('M40.1 86.2Q40.5 83.6 42.2 83.5Q43.9 83.6 44.2 86.2Q42.2 86.7 40.1 86.2Z', '#e07a3c')}
    <g class="th-pale"><path d="M34.9 88.2v-1.5M35.9 88.2v-2.1" stroke-width=".35"/><path d="M34.1 86.8Q34.9 85.7 35.7 86.8ZM35.1 86.2Q35.9 85 36.7 86.2Z"/></g>${L('M33.6 88.4q1.4-1.4 2.8 0q1.6-1.2 2.8 0', '#6aa846', .8)}`;
  const chair = `${stick('M139.4 136.6C139.8 126 138.6 116 139.6 106C140.4 98 139 90 139.8 84.6', 3.6)}${stick('M139.8 85C139.4 82.6 140.2 81 141.6 80', 1)}${stick('M112.4 114.6C112.8 122 111.6 129 112.6 136.6', 2.6)}${stick('M113 128.4Q126 127.4 139.2 128.6', 1.3)}
    ${leaf(141.6, 80, 40, .5, 'c1')}${leaf(141.4, 80.4, -25, .42, 'c2')}
    ${P('M107.8 111.6Q107.8 110.6 108.8 110.6H142.6V114.6Q125 116.6 107.8 114.8Z', '#9a6c44')}${P('M107.8 113.4Q125 115.2 142.6 113.4V114.6Q125 116.6 107.8 114.8Z', '#4a3020')}${L('M108.6 111.2H142', '#dcae78', .5, op(.7))}`;
  // 그루터기 의자: 뒤쪽 몸통을 남겨 등받이로 깎고, 앉는 자리엔 이끼 방석
  seed = 131;
  let stumpBark = '';
  for (let i = 0; i < 9; i++) { const x = 184 + i * 5.4 + (rnd() - .5) * 1.6; stumpBark += `M${f(x)} ${f(109 + rnd() * 2)}q${f((rnd() - .5) * 2)} 6 ${f((rnd() - .5) * 1.4)} ${f(13 + rnd() * 3)}`; }
  const BACK = 'M185.4 107V90C185.4 86 186.6 83.6 188 82.4L190.6 85.4L193.4 80.2L197.4 84L201.2 78.8L205.4 83.2L209.4 79.2L213.4 83.6L217.4 80.4L221 84.6L223.4 82C225.2 84 226.6 86.6 226.6 90V107Z';
  const SEAT = 'M187.6 105.6C188.6 101.8 196 100.2 206 100.2C216 100.2 223.4 101.8 224.4 105.6C222.4 107.8 214 108.6 206 108.6C198 108.6 189.6 107.8 187.6 105.6Z';
  const stump = `${E(206, 128.4, 37, 2.6, '#000', op(.2))}${P(BACK, '#b88a58')}${P(BACK, 'url(#rs-treehouse-cave)')}
    ${L('M193.6 106Q194.2 94 196.8 85M200.4 106Q200.8 94 201.4 81.4M210.2 106Q210 95 209.6 82M218.4 106Q217.8 95 216.4 83.4M205.4 106V86', '#a37848', .45)}
    ${P('M185.4 107V90C185.4 86 186.6 83.6 188 82.4L188.8 107ZM226.6 107V90C226.6 86.6 225.2 84 223.4 82L223 107Z', '#5a4130')}
    <path class="th-moss" d="M187.6 83.6Q190.4 84 193.4 80.2Q197.4 83 201.2 78.8Q205.4 82.4 209.4 79.2Q213.4 82.8 217.4 80.4L218 82.4Q213.6 84.6 209.4 81.8Q205.4 84.8 201.2 81.6Q197.2 85 193.4 82.8Q190.6 86 187.8 85.6Z"/>
    ${leaf(201.2, 79, -20, .42, 'c1')}${leaf(201.4, 79.2, 35, .36, 'c2')}
    ${P('M180.4 106C180.6 114 179.6 120 175.6 125.4C174.4 127 172.6 127.8 170.6 128.2H241.4C239.4 127.8 237.6 127 236.4 125.4C232.4 120 231.4 114 231.6 106Z', 'url(#rs-treehouse-sbark)')}
    ${L(stumpBark, '#3a2a1d', .9, op(.75) + ' stroke-linecap="round"')}${L('M198 128.2C200 124.6 203.6 123.4 207 122.8C210 124 212.2 126 213.4 128.2', '#3a2a1d', .8, op(.6))}${L('M230.4 108.4C230.6 116 231.4 121 235 125.6', '#a0805f', .7, op(.6))}
    ${E(206, 106.2, 25.6, 4.4, '#4e3826')}${E(206, 106, 24, 3.7, '#d2a874')}<g fill="none" stroke="#b48654" stroke-width=".35"><ellipse cx="206.4" cy="106.1" rx="19" ry="2.9"/><ellipse cx="206.6" cy="106.1" rx="13" ry="2"/></g>
    ${L('M187 104.8Q206 98.4 225 104.8', '#000', 1.6, op(.2))}<path class="th-moss" d="${SEAT}"/>${moss(206, 104.4, 16.6, 3.2, 70)}
    ${L('M189.6 106.8Q206 110 222.6 106.8', '#000', 1.2, op(.18))}
    <g transform="translate(232.6 125.6)">${P('M-.3 0V-2.6h.9V0ZM2.6 1.2V-1h.7v2.2Z', '#e8dcc4')}${P('M-2.2-2.4Q.15-5.2 2.4-2.4Z', '#9a6a3c')}${P('M1.5-.9Q2.95-2.8 4.4-.9Z', '#b07a46')}</g>
`;
  const table = `${E(258, 135.8, 11.6, 1.5, '#000', op(.2))}${stick('M257.6 104C257 112 258.8 120 257.8 128C257.6 130.4 257.8 132 258 134', 3.6)}${stick('M257.4 131.4C255 133.4 252.6 134.6 249.6 135.2M258.6 131.4C261 133.4 263.4 134.6 266.4 135.2', 1.6)}
    ${P('M244.4 101.4V103.2Q244.4 105.6 258 105.6Q271.6 105.6 271.6 103.2V101.4Z', '#4e3826')}${E(258, 101.4, 13.6, 2.6, '#d2a874')}
    <g fill="none" stroke="#b48654" stroke-width=".35"><ellipse cx="258.4" cy="101.5" rx="10" ry="1.8"/><ellipse cx="258.6" cy="101.5" rx="6" ry="1.1"/><ellipse cx="258.7" cy="101.5" rx="2.4" ry=".45"/></g>
    ${L('M262.6 101.8L269.4 102.6', '#7a5232', .4)}${acorn(266, 98.6, 1.05, 80)}`;
  // 도토리 깍정이 모양 찻잔(자루가 굽이 된다)
  const cup = `<g class="table-mug"><path class="steam s1" d="M252.6 91.8q-1.4-1.6 0-3.2t0-3.2"/><path class="steam s2" d="M255.4 91.8q-1.4-1.6 0-3.2t0-3.2"/>
      ${L('M259.2 94.6Q262.6 94.6 262.2 97.1Q261.8 99.1 258.6 98.9', '#6b4426', .95)}${P('M248.8 93.4Q249 100.4 254.2 100.6Q259.4 100.4 259.6 93.4Z', '#8a5a30')}
      ${L('M249.6 95.3q.6.7 1.2 0t1.2 0t1.2 0t1.2 0t1.2 0t1.2 0t1.2 0M250.2 97.3q.6.7 1.2 0t1.2 0t1.2 0t1.2 0t1.2 0t1.2 0', '#5a381f', .38)}
      ${E(254.2, 93.4, 5.4, 1.25, '#a7743f')}${E(254.2, 93.55, 4.5, .85, '#b9733a')}${E(253, 93.4, 1.4, .3, '#e8b27a', op(.6))}${P('M253.6 100.4h1.2l-.2 1.1h-.8Z', '#5a381f')}</g>`;
  // 반딧불 병: 굽은 가지 걸이에 노끈으로 매단 유리병(낮엔 반딧불이 풀잎에 앉아 쉰다)
  const jar = `${stick('M290.8 136.6C291.6 120 289.8 104 291 88C292 74 290.2 60 290.8 46C291 40.4 289.6 37.8 286.2 37.2', 2.6)}${stick('M290.8 135C289 136.6 286.8 137.4 284.6 137.6M290.8 135C292.6 136.6 294.8 137.4 297 137.6', 1.3)}${stick('M291 72C293 69.6 294.6 68.6 296.6 68.4', .9)}
    ${leaf(296.6, 68.4, 70, .5, 'c1')}${leaf(296, 68.8, 120, .42, 'c2')}${L('M285.6 37.6V46.4', '#d9c49a', .5)}${L('M280.8 47.6Q285.2 42.4 289.6 47.6', '#9a9a92', .45)}
    <rect class="th-glass" x="279.8" y="48.4" width="10.8" height="14.6" rx="2.8"/>${L('M282.4 61.6C283 58 284 55.4 285.6 53.4M285.6 61.6C285.6 59 286.6 57 288 55.6', '#6a8a3a', .5)}
    <g class="th-bugs" fill="#3a3324"><circle cx="283.6" cy="56.6" r=".5"/><circle cx="286.6" cy="54.2" r=".45"/><circle cx="284.8" cy="59.6" r=".45"/></g>
    <rect x="279.8" y="48.4" width="10.8" height="14.6" rx="2.8" fill="none" stroke="#e9f3ea" stroke-width=".45"${op(.75)}/>${L('M281.4 50.6v9.6', '#fff', .8, op(.45) + ' stroke-linecap="round"')}
    <rect x="280.6" y="46.4" width="9.2" height="2.4" rx=".6" fill="#8a6a40"/>${L('M280.6 47.6h9.2', '#6a4e2c', .4)}`;
  // 나뭇잎 해먹: 천장 들보에서 마른 덩굴 두 가닥으로 매단다. 빈 해먹은 얕고, 누우면 몸무게만큼 처져 앞자락이 몸을 감싼다
  // (누운 모습의 앞자락은 캐릭터 위 #blanketOver에도 그린다: 아래 CSS의 d: path)
  const OF = 'M316 90C327 98.6 336 104.6 346 105.4C356 106.2 370 105.6 380 103.6C386.4 101.4 389.8 97 392 92';
  const LIP = `${OF}Q356 166 316 90Z`;
  const ribs = (x0, y0, cx, cy, x1, y1, up, dn) => `M${x0} ${y0}Q${cx} ${cy} ${x1} ${y1}` + [.18, .32, .46, .6, .74, .86].map((t) => {
    const x = (1 - t) ** 2 * x0 + 2 * t * (1 - t) * cx + t * t * x1, y = (1 - t) ** 2 * y0 + 2 * t * (1 - t) * cy + t * t * y1, s = Math.sin(Math.PI * t);
    return `M${f(x)} ${f(y)}l3 ${f(-(1 + up * s))}M${f(x)} ${f(y)}l3 ${f(1 + dn * s)}`;
  }).join('');
  const RIB_E = ribs(317, 90.8, 352.5, 125.4, 391, 92.6, 2.4, 2.2), RIB_O = ribs(318, 91.6, 355, 142, 390.6, 93.4, 8.4, 7.6);
  const hang = (back, front, lip, rib, cls) => `<g class="${cls}"><path class="th-hin" d="${back}${front}Z"/>${L(back, '#4f8b38', .45, op(.5))}
      <path class="th-hout" d="${lip}"/>${L(rib, '#2f5a25', .4, op(.85))}</g>`;
  const hammock = `${stick('M312.2 6C310.4 30 315 52 313 70C312.4 78 314 85 316 90M313.4 6C315.4 28 311 50 314.6 72C315.4 80 315 86 316.6 90M396 6C397.6 30 393.6 54 395.4 72C396 80 393.6 87 392 92M394.8 6C393 30 397.4 52 394.4 74C393.8 82 393.2 88 391.6 92', .7)}
    ${leaf(313.4, 30, -100, .5, 'c1')}${leaf(313.2, 52, 100, .46, 'c2')}${leaf(395.2, 40, 95, .5, 'c3')}${leaf(394.8, 64, -100, .46, 'c1')}
    ${hang('M316 90Q354 100 392 92', 'Q352 118 316 90', 'M316 90Q352 118 392 92Q353 132 316 90Z', RIB_E, 'th-hm-e')}
    ${hang('M316 90Q354 104 392 92', 'C389.8 97 386.4 101.4 380 103.6C370 105.6 356 106.2 346 105.4C336 104.6 327 98.6 316 90', LIP, RIB_O, 'th-hm-o')}
    ${P('M391.2 92.6C393.8 91 394.6 88.6 394 86.2C392.6 88.4 391.2 90.2 389.6 91.6Z', '#4f8b38')}${L('M316 90C313.2 89.8 311.4 91 310.8 93', '#3f6a28', .9, ' stroke-linecap="round"')}
    <g fill="#c4ad74"><ellipse cx="315.6" cy="89" rx="1.6" ry="1.1"/><ellipse cx="392.2" cy="91" rx="1.6" ry="1.1"/></g>`;
  // 창으로 든 햇살 기둥(낮: 비스듬, 해질녘: 낮고 길게, 밤: 희미한 달빛)
  const shaft = (pts) => `M${pts.map((p) => p.join(' ')).join('L')}Z`;
  const beams = `<path class="th-dd" fill="url(#rs-treehouse-shaft)" d="${shaft([[186, 64], [198, 64], [170, 196], [138, 196]])}${shaft([[206.5, 64], [217.6, 64], [212, 200], [184, 200]])}${shaft([[226.3, 64], [234, 64], [246, 192], [228, 192]])}"/>
    <path class="th-dk" fill="url(#rs-treehouse-shaft-k)" d="${shaft([[181, 64], [196, 64], [124, 176], [84, 176]])}${shaft([[204.6, 64], [215, 64], [168, 186], [140, 186]])}"/>
    <path class="th-dn th-moonbeam" fill="url(#rs-treehouse-shaft-n)" d="${shaft([[190, 64], [201, 64], [244, 186], [222, 186]])}${shaft([[204.7, 64], [211, 64], [272, 178], [258, 178]])}"/>`;
  const props = `<defs>
    ${lg('sbark', [[0, '#4a3627'], [.35, '#5e4532'], [.75, '#6c523d'], [1, '#7e6149']], 'x2="1" y2="0"')}${lg('cave', [[0, '#3a2414', .5], [.25, '#3a2414', .08], [.6, '#3a2414', 0], [1, '#3a2414', .4]], 'x2="1" y2="0"')}
    ${lg('shaft', [[0, '#fff6c4', .4], [.5, '#fff6c4', .14], [1, '#fff6c4', 0]], `${U} x1="0" y1="62" x2="0" y2="200"`)}
    ${lg('shaft-k', [[0, '#ffb86a', .46], [.6, '#ffa860', .14], [1, '#ffa860', 0]], `${U} x1="0" y1="62" x2="0" y2="186"`)}
    ${lg('shaft-n', [[0, '#cfdcff', .14], [1, '#cfdcff', 0]], `${U} x1="0" y1="62" x2="0" y2="186"`)}
  </defs>${desk}${pot}${chair}${stump}${table}${cup}${jar}${hammock}${beams}
    <path class="th-dim" fill-rule="evenodd" d="M0 0H400V230H0Z${WIN}"/><rect class="th-warm" x="0" y="0" width="400" height="230"/>`;

  // ---------- 빛: 병 속 반딧불, 창밖과 방 안을 떠다니는 반딧불, 밤에 빛나는 작은 버섯 ----------
  const ff = (x, y, t, d, cls = '') => `<g transform="translate(${x} ${y})"><g class="th-ff ${cls}" style="--t:${t}s;--d:${d}s"><circle r="2.8" fill="url(#rs-treehouse-ffh)"/><circle r=".55" fill="#f6ffc4"/></g></g>`;
  const glow = `<defs>
    ${rg('ffh', '', [[0, '#e8ff8a', .75], [.35, '#d6f56a', .3], [1, '#d6f56a', 0]])}${rg('jar', `${U} cx="285.2" cy="56" r="9"`, [[0, '#f4ffb8', .95], [.5, '#d8f070', .55], [1, '#c8e860', .15]])}
    ${rg('halo', `${U} cx="285.2" cy="56" r="28"`, [[0, '#e0ff8a', .32], [1, '#e0ff8a', 0]])}${rg('shroom', '', [[0, '#a8ffe0', .7], [1, '#a8ffe0', 0]])}
    <clipPath id="rs-treehouse-wclip"><path d="${WIN}"/></clipPath>
  </defs>
    <g class="th-lit"><circle cx="285.2" cy="56" r="28" fill="url(#rs-treehouse-halo)"/><rect x="279.8" y="48.4" width="10.8" height="14.6" rx="2.8" fill="url(#rs-treehouse-jar)"/>
      ${L('M281.4 50.6v9.6', '#fff', .8, op(.5) + ' stroke-linecap="round"')}<rect x="280.6" y="46.4" width="9.2" height="2.4" rx=".6" fill="#8a6a40"/>
      ${ff(283.6, 56.6, 2.6, -.4, 'th-in')}${ff(286.6, 53.4, 3.1, -1.6, 'th-in')}${ff(284.6, 60, 2.9, -2.2, 'th-in')}${ff(287.6, 58.4, 3.4, -.9, 'th-in th-x')}${ff(282.6, 52.6, 2.4, -1.3, 'th-in th-x')}</g>
    <g class="th-out" clip-path="url(#rs-treehouse-wclip)">${ff(172, 40, 3.6, -.6)}${ff(186, 52, 4.2, -2.1)}${ff(199, 31, 3.8, -1.2, 'th-x')}${ff(214, 44, 4.6, -3)}${ff(236, 33, 3.3, -1.8, 'th-x')}${ff(205, 59, 4, -.2)}${ff(227, 56, 3.9, -2.6)}${ff(242, 47, 4.4, -1.4, 'th-x')}</g>
    <g class="th-room">${ff(158, 78, 4.4, -1)}${ff(252, 72, 5.2, -2.6)}${ff(330, 58, 4.8, -.4)}${ff(96, 66, 5.6, -3.3, 'th-x')}${ff(236, 130, 5, -1.9, 'th-x')}</g>
    <g class="th-glowshroom"><circle cx="35.4" cy="86.2" r="4" fill="url(#rs-treehouse-shroom)"/>${P('M34.1 86.8Q34.9 85.7 35.7 86.8ZM35.1 86.2Q35.9 85 36.7 86.2Z', '#d6fff0')}</g>`;

  // 시간대별 채움색 [낮, 해질녘, 밤]
  const TONE = { c1: ['#4f8b38', '#5f7d30', '#2f4c2e'], c2: ['#6aa846', '#7d9a38', '#3a5a36'], c3: ['#3f7a2e', '#4c6a28', '#253f26'],
    w1: ['#4f8f3a', '#4a3e2c', '#132230'], w2: ['#6aac48', '#5e4c32', '#1a2e3c'], w3: ['#2f6a26', '#2e2820', '#0c1822'],
    far: ['#9ecbb6', '#9a5e7c', '#1a2848'], far2: ['#76ad84', '#6a3e5c', '#111b34'], br: ['#5b3f2a', '#4a2e26', '#121820'], sq1: ['#b5652e', '#8a4a2a', '#8a4a2a'], sq2: ['#a5552a', '#7a3e24', '#7a3e24'],
    moss: ['#4f7a33', '#567232', '#2f4a2c'], moss2: ['#5d8b3c', '#67823a', '#385a33'], m1: ['#86bb56', '#93b452', '#4c7440'], m2: ['#6e9f45', '#7a9840', '#3e6234'], m3: ['#3c6627', '#46602a', '#22381f'],
    hin: ['#7ab955', '#86b04e', '#4e7a3e'], hout: ['#4f8b38', '#5a8434', '#355e2c'], hatch: ['#6e4c2e', '#74502e', '#4a3424'], beam: ['#563822', '#5a3820', '#3a2718'] };
  const LINE = { stick: ['#5a3b22', '#5a3a20', '#46301e'], vs: ['#4a7a34', '#56702e', '#2e4a2c'], frame: ['#5a3a22', '#5a3820', '#3a2616'], 'frame-hi': ['#8a6342', '#94643c', '#5a4230'], sprig: ['#7aae4a', '#86a848', '#4a6e3a'] };
  const tone = (map, prop) => Object.entries(map).map(([k, [d, e, n]]) => `${R} .th-${k} { ${prop}: ${d}; } ${R}.sky-dusk .th-${k} { ${prop}: ${e}; } ${R}.sky-night .th-${k} { ${prop}: ${n}; }`).join('\n  ');
  const css = `
  ${R}[id] { --wall: #94704c; --wall-line: #4a301c; --floor: #7d5636; --floor-line: #5e3f25; --wood: #8a6040; --wood-dark: #5c3c25; --metal: #5c3f28; --frame: #5a3a22; --sky: #cfe8a4;
    --sheet: #e9e2c8; --pillow: #f2ecd8; --blanket: #5f9a3c; --blanket-dark: #3f7a2e; --mug: #9a6a3a; --lamp: #d8f070; --shade: #eef8d8; --screen: #1a2230; --laptop: #b8ae9c;
    --rug: #567f36; --rug-line: #6f9a45; --arm: #8a6a44; --arm-dark: #6c4b2f; --cushion: #a8743e; }
  ${R}[id].sky-dusk { --wall: #9a6642; --floor: #82532f; --floor-line: #613d22; }
  ${R}[id].sky-night, ${R}[id].night { --wall: #6c5442; --wall-line: #3a2617; --floor: #5c4331; --floor-line: #45311f; --cushion: #7a5634; }
  ${R} .floor-line, ${R} .rug, ${R} .rug-line, ${R} .poster, ${R} .poster-sky, ${R} .hill1, ${R} .hill2, ${R} .win-bar, ${R} .frame, ${R} .sky, ${R} .sun, ${R} .cloud, ${R} .moon, ${R} .moon-cut, ${R} .star,
  ${R} .shade, ${R} .metal, ${R} .book1, ${R} .book2, ${R} .book3, ${R} .book4, ${R} .pot, ${R} .leaf, ${R} #scene > .table-mug, ${R} .arm, ${R} .arm-dark, ${R} .pillow, ${R} .sheet, ${R} #scene .blanket, ${R} #scene .fold,
  ${[14, 28, 52, 108, 245, 300, 388].map((x) => `${R} rect.wood[x="${x}"]`).join(', ')},
  ${[32, 144, 40, 137, 111, 179, 229, 256, 250, 300, 389].map((x) => `${R} rect.wood-dark[x="${x}"]`).join(', ')} { display: none; }
  ${R} #blanketOver .blanket { d: path("${LIP}"); fill: #3f6e30; }
  ${R} #blanketOver .fold { d: path("${RIB_O}"); stroke: #24481d; stroke-width: .4; }
  ${tone(TONE, 'fill')}
  ${tone(LINE, 'stroke')}
  ${R} .th-seam { stroke: #2c1a0e; opacity: .45; } ${R} .th-knot { fill: none; stroke: #5a3a22; stroke-width: .35; opacity: .4; }
  ${R} .th-sky { fill: url(#rs-treehouse-sky); } ${R}.sky-dusk .th-sky { fill: url(#rs-treehouse-sky-k); } ${R}.sky-night .th-sky { fill: url(#rs-treehouse-sky-n); }
  ${R} .th-frame-hi { opacity: .7; }
  ${R} .th-fl { stroke: var(--floor-line); }
  /* 해먹은 누가 누워 있을 때(#blanketOver가 보일 때) 처진다 */
  ${R} .th-hm-o, ${R}:has(#blanketOver:not([style*="none"])) .th-hm-e { display: none; } ${R}:has(#blanketOver:not([style*="none"])) .th-hm-o { display: inline; }
  ${R} .th-glass { fill: #e6f4ea; opacity: .3; } ${R} .th-pale { fill: #e6efe2; stroke: #e6efe2; } ${R}.sky-night .th-glass { opacity: .2; }
  ${R} .th-dk, ${R} .th-dn, ${R}.sky-dusk .th-dd, ${R}.sky-night .th-dd, ${R}.sky-night .th-dk-not { display: none; }
  ${R}.sky-dusk .th-dk, ${R}.sky-night .th-dn { display: inline; } ${R}.night .th-moonbeam { opacity: .5; }
  ${R} .th-dim { fill: #0c1530; opacity: 0; } ${R}.sky-night .th-dim { opacity: .2; }
  ${R} .th-warm { fill: #ff9a4a; opacity: 0; } ${R}.sky-dusk .th-warm { opacity: .06; }
  ${R} #lampGlow { opacity: 0; } ${R}.sky-dusk #lampGlow { opacity: .55; } ${R}.sky-night #lampGlow { opacity: .9; } ${R}.night #lampGlow { opacity: .35; }
  ${R} .th-lit, ${R} .th-out, ${R} .th-room, ${R} .th-glowshroom, ${R}.sky-dusk .th-bugs, ${R}.sky-night .th-bugs { display: none; }
  ${R}.sky-dusk .th-lit, ${R}.sky-night .th-lit, ${R}.sky-dusk .th-out, ${R}.sky-night .th-out, ${R}.sky-night .th-room, ${R}.sky-night .th-glowshroom { display: inline; }
  ${R}.sky-dusk .th-lit { opacity: .7; } ${R}.sky-dusk .th-lit .th-x, ${R}.sky-dusk .th-out .th-x, ${R}.night .th-lit .th-x, ${R}.night .th-room .th-x { display: none; }
  ${R}.night .th-lit { opacity: .5; } ${R}.night .th-out { opacity: .7; } ${R}.sky-dusk .th-out { opacity: .8; }
  ${R} .th-ff { animation: rs-treehouse-blink var(--t) ease-in-out var(--d) infinite, rs-treehouse-drift calc(var(--t) * 2.3) ease-in-out var(--d) infinite alternate; }
  ${R} .th-ff.th-in { animation: rs-treehouse-blink var(--t) ease-in-out var(--d) infinite; }
  ${R}.night .th-ff { animation-duration: calc(var(--t) * 1.6), calc(var(--t) * 3); }
  ${R} .th-sway { animation: rs-treehouse-sway 6.4s ease-in-out infinite alternate; }
  ${R} .th-tw { animation: rs-treehouse-tw 3.6s ease-in-out infinite; } ${R} .th-tw:nth-child(6n+3) { animation-delay: -1.8s; }
  ${R} .th-tail { transform-box: fill-box; transform-origin: 0% 100%; animation: rs-treehouse-flick 5.2s ease-in-out infinite; }
  ${R} .th-lid { transform-box: fill-box; transform-origin: 50% 0; transform: scaleY(0); animation: rs-treehouse-wink 6.6s ease-in-out infinite; }
  @keyframes rs-treehouse-blink { 0%, 100% { opacity: 0; } 12% { opacity: 1; } 34% { opacity: .85; } 50% { opacity: 0; } }
  @keyframes rs-treehouse-drift { from { transform: translate(-2px, 1px); } to { transform: translate(2.4px, -2px); } }
  @keyframes rs-treehouse-tw { 50% { opacity: .3; } }
  @keyframes rs-treehouse-sway { from { transform: rotate(-1.4deg); } to { transform: rotate(1.4deg); } }
  @keyframes rs-treehouse-flick { 0%, 70%, 100% { transform: rotate(0); } 76% { transform: rotate(-9deg); } 82% { transform: rotate(5deg); } 88% { transform: rotate(0); } }
  @keyframes rs-treehouse-wink { 0%, 90%, 100% { transform: scaleY(0); } 93%, 96% { transform: scaleY(1); } }`;

  (window.MT_ROOMS = window.MT_ROOMS || {})['treehouse'] = { css, wall, view, floor, props, glow };
})();
