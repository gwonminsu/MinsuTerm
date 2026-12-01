'use strict';
// 방 스타일: 사막 오아시스 텐트 — 모래언덕을 바라보는 베두인 천막 안 (MinsuTerm 진행도, 꾸미기 → 진행도 → 방 스타일)
// 낮엔 걷어 묶은 천막 입구 너머로 금빛 모래언덕과 대추야자 오아시스가 보이고 낙타 대상이 능선을 따라 지나간다.
// 해질녘엔 해가 언덕 너머로 지며 그림자가 길어지고, 모로코 등과 선반의 놋쇠 등에 불을 붙인다.
// 밤엔 은하수 아래 오아시스에 모닥불이 피고 낙타들이 무릎 꿇고 쉬며, 구멍 뚫린 놋쇠 등이 천막 벽에 별무늬 빛을 뿌린다.
// 잘 때는 입구 휘장을 내려 닫고 등불을 낮춘다.
(() => {
  const R = '#room[data-room="desert"]';
  const f = (n) => +n.toFixed(2);
  let seed = 41;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const stops = (st) => st.map(([o, c, op]) => `<stop offset="${o}" stop-color="${c}"${op == null ? '' : ` stop-opacity="${op}"`}/>`).join('');
  const lg = (id, st, a = 'x2="0" y2="1"') => `<linearGradient id="rs-desert-${id}" ${a}>${stops(st)}</linearGradient>`;
  const rg = (id, a, st) => `<radialGradient id="rs-desert-${id}" ${a}>${stops(st)}</radialGradient>`;
  const U = 'gradientUnits="userSpaceOnUse"';
  const P = (d, c, x = '') => `<path d="${d}"${c ? ` fill="${c}"` : ''}${x}/>`;
  const L = (d, c, w, x = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"${x}/>`;
  const E = (cx, cy, rx, ry, c, x = '') => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"${c ? ` fill="${c}"` : ''}${x}/>`;
  const C = (cx, cy, r, c, x = '') => `<circle cx="${cx}" cy="${cy}" r="${r}"${c ? ` fill="${c}"` : ''}${x}/>`;
  const op = (v) => ` opacity="${v}"`;
  const K = (c) => ` class="ds-${c}"`;
  const star4 = (x, y, s) => `M${f(x)} ${f(y - s)}L${f(x + s * .28)} ${f(y - s * .28)}L${f(x + s)} ${f(y)}L${f(x + s * .28)} ${f(y + s * .28)}L${f(x)} ${f(y + s)}L${f(x - s * .28)} ${f(y + s * .28)}L${f(x - s)} ${f(y)}L${f(x - s * .28)} ${f(y - s * .28)}Z`;

  // ---------- 벽: 줄무늬 천막 천, 술 달린 차양, 천막 기둥, 천막 띠, 두루마리 선반, 벽걸이 융단 ----------
  let stripes = '', seams = '', scallop = 'M0 0H400V8', trim = 'M400 8', tassels = '';
  for (let x = 0; x < 400; x += 24) { stripes += `M${x} 0h12v116h-12Z`; seams += `M${x} 0V116M${x + 12} 0V116`; }
  for (let x = 400; x > 0; x -= 20) { scallop += `Q${x - 10} 17 ${x - 20} 8`; trim += `Q${x - 10} 17 ${x - 20} 8`; tassels += `M${x - 10} 12.4v2.6`; }
  // 천막 띠(입구 아래 높이를 따라 두른 짠 띠): 붉은 바탕에 검정·크림 삼각 무늬
  let band = '';
  for (let x = 0; x < 400; x += 8) band += `M${x} 77.4l4-3.4 4 3.4Z`;
  const pole = (x) => `<rect x="${x}" y="0" width="4.4" height="121" fill="url(#rs-desert-pole)"/><rect x="${x - .4}" y="30" width="5.2" height="2.2" rx=".6" fill="#c8963a"/><rect x="${x - .4}" y="98" width="5.2" height="2.2" rx=".6" fill="#c8963a"/>`;
  const scroll = (x, y, w, c, tie) => `<rect x="${x}" y="${y}" width="${w}" height="3.4" rx="1.6" fill="${c}"/>${E(x + .4, y + 1.7, .9, 1.7, '#d9c494')}${C(x + .4, y + 1.7, .45, '#b59a64')}<rect x="${f(x + w * .56)}" y="${y}" width="1.1" height="3.4" fill="${tie}"/><rect x="${x + 1.4}" y="${f(y + .5)}" width="${w - 2}" height=".6" rx=".3" fill="#fff"${op(.3)}/>`;
  const shelf = `<path d="M18 46.6l4 6.2h2l-2.4-6.2ZM62 46.6l-4 6.2h-2l2.4-6.2Z" fill="#6a4226"/>
    ${scroll(16, 40.8, 22, '#f1e2bd', '#b5523a')}${scroll(17.6, 37.4, 19, '#e6d2a4', '#2f5d7a')}${scroll(19.4, 34, 15, '#ecdcb2', '#b5523a')}
    ${L('M47 23.4V28.2', '#8a6a3a', .5)}${C(47, 23, .9, 'none', ' stroke="#8a6a3a" stroke-width=".45"')}
    <path d="M47 28L51.6 32.6V43.2H42.4V32.6Z" fill="#b8862e"/><rect x="43.6" y="33.4" width="6.8" height="8.6" rx=".6" class="ds-glass"/>
    ${L('M47 33.4V42M43.6 37.6H50.4', '#8a5e1e', .45)}<rect x="41.8" y="43" width="10.4" height="1.6" rx=".4" fill="#8a5e1e"/>${P('M44.6 28.8L47 26.4L49.4 28.8Z', '#9a6e22')}
    ${P('M55.6 44.6C55 42.6 55.4 40.4 57.6 39.6V37.6H59.6V39.6C61.8 40.4 62.2 42.6 61.6 44.6Z', '#c99a3a')}${P('M59.6 38.4C61.6 37.6 63 36.4 63.6 34.8', 'none', ' stroke="#c99a3a" stroke-width=".7"')}${E(58.6, 37.4, 1.6, .5, '#a87a2a')}
    ${L('M56.4 42.2H61', '#8a5e1e', .4)}<rect x="14.4" y="44.6" width="51.2" height="2.4" rx=".6" fill="#7a4c2c"/><rect x="14.4" y="44.6" width="51.2" height=".6" fill="#c08a58"${op(.6)}/>`;
  // 액자 자리: 나무 막대에 건 벽걸이 융단(가운데 마름모, 아래 술)
  const rug = `${L('M94 15.6L80 19.6M94 15.6L108 19.6', '#8a6a3a', .45)}<rect x="76.4" y="18.6" width="35.2" height="1.8" rx=".9" fill="#6a4226"/>${C(76.4, 19.5, 1.1, '#8a5a32')}${C(111.6, 19.5, 1.1, '#8a5a32')}
    <rect x="78.6" y="20.4" width="30.8" height="34" fill="#2f5d7a"/><rect x="78.6" y="20.4" width="30.8" height="3.6" fill="#a8432f"/><rect x="78.6" y="50.8" width="30.8" height="3.6" fill="#a8432f"/>
    ${L('M78.6 24.6H109.4M78.6 50.2H109.4', '#e3b04a', .6)}${P('M80 23.6l2-2.4 2 2.4 2-2.4 2 2.4 2-2.4 2 2.4 2-2.4 2 2.4 2-2.4 2 2.4 2-2.4 2 2.4 2-2.4 2 2.4M80 51.2l2 2.4 2-2.4 2 2.4 2-2.4 2 2.4 2-2.4 2 2.4 2-2.4 2 2.4 2-2.4 2 2.4 2-2.4 2 2.4 2-2.4', 'none', ' stroke="#efe0c0" stroke-width=".5"')}
    ${P('M94 26.6L104.6 37.4L94 48.2L83.4 37.4Z', '#d9a54a')}${P('M94 30L101.2 37.4L94 44.8L86.8 37.4Z', '#a8432f')}${P('M94 33.4L97.8 37.4L94 41.4L90.2 37.4Z', '#efe0c0')}${C(94, 37.4, 1.2, '#2f5d7a')}
    <g fill="#e3b04a">${C(82.2, 28.4, .8)}${C(105.8, 28.4, .8)}${C(82.2, 46.4, .8)}${C(105.8, 46.4, .8)}</g>
    ${L('M80.6 54.4v4.2M83.4 54.4v4.6M86.2 54.4v4.2M89 54.4v4.6M91.8 54.4v4.2M94.6 54.4v4.6M97.4 54.4v4.2M100.2 54.4v4.6M103 54.4v4.2M105.8 54.4v4.6M108.6 54.4v4.2', '#e3b04a', .7)}
    <rect x="78.6" y="20.4" width="30.8" height="34" fill="url(#rs-desert-cloth)"/>`;
  const wall = `<defs>
    ${lg('pole', [[0, '#5e3a20'], [.45, '#8a5a34'], [1, '#4e301a']], 'x2="1" y2="0"')}${lg('sag', [[0, '#7a4a1a', .18], [1, '#7a4a1a', 0]])}
    ${lg('cloth', [[0, '#fff', .12], [.5, '#fff', 0], [1, '#000', .18]], 'x2="1" y2="0"')}
  </defs>
    <path d="${stripes}" class="ds-stripe"/><path d="${seams}" fill="none" class="ds-seam" stroke-width=".45" stroke-dasharray="1.4 1"/>
    <rect x="0" y="8" width="400" height="22" fill="url(#rs-desert-sag)"/>
    ${L('M0 18Q77 30 152 18M156.4 18Q203 30 250 18M254.4 18Q330 30 400 18', '#7a4a1a', 1.6, op(.12))}${L('M0 40Q77 50 152 40M156.4 40Q203 50 250 40M254.4 40Q330 50 400 40', '#fff', 1.2, op(.12))}
    <rect x="0" y="74" width="400" height="5.6" fill="#7a2a22"/>${P(band, '#1e1a1a', op(.75))}${L('M0 74.6H400M0 79H400', '#efe0c0', .5)}${L('M2 76.6h396', '#e3b04a', .4, ' stroke-dasharray="1 3"')}
    ${pole(152)}${pole(250)}
    ${shelf}${rug}
    <path d="${scallop}Z" fill="#a8432f"/>${L(trim, '#e3b04a', 1)}${L('M0 3.6H400', '#7a2a22', 1.2)}${L(tassels, '#e3b04a', 1.1, ' stroke-linecap="round"')}
    <path d="${scallop.replace('M0 0H400V8', 'M0 8')}" fill="none" stroke="#5a1a12" stroke-width="2.4"${op(.15)} transform="translate(0 2)"/>`;

  // ---------- 창: 걷어 묶은 천막 입구. 너머로 모래언덕과 오아시스, 낙타 대상 ----------
  const OPEN = 'M205 14C197 25 183 37 178 49L176 70H234L232 49C227 37 213 25 205 14Z';
  const FLAP = 'M205 11C194 22.6 180 34 174.6 47L172.4 72H162L164 52C164.2 47.8 166.6 44.6 168.6 41.6C177 28.6 192 17.4 205 11Z';
  const mirror = (d) => d.replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g, (m, x, y) => `${f(410 - +x)} ${y}`).replace(/H(\d+(?:\.\d+)?)/g, (m, x) => `H${f(410 - +x)}`);
  const camel = 'M-3.6-3.2C-3.4-4.4-2.4-5-1.4-4.9C-.8-6.4.8-6.6 1.4-5C2.2-4.8 2.8-4.4 3-3.6C3.6-3.8 4.2-5 4.4-6.2C4.5-6.8 5.2-7 5.6-6.8L6.4-6.3C6.6-6 6.3-5.7 5.9-5.8C5.5-5 5-3.6 4-2.4C3.6-2 3-1.9 2.6-2.1L-3-2.2C-3.6-2.4-3.8-2.8-3.6-3.2ZM-2.8-2.4L-3.1 0H-2.5L-2.2-2.4ZM-1.9-2.4L-1.5 0H-.9L-1.3-2.4ZM1.6-2.4L1.3 0H1.9L2.2-2.4ZM2.4-2.4L2.9 0H3.5L3-2.4ZM-3.6-3.4C-4.2-3.2-4.4-2.4-4.2-1.6';
  const kneel = 'M-3.6 0C-3.8-1.6-2.8-2.6-1.6-2.6C-1-4.2.6-4.4 1.2-2.8C2-2.6 2.6-2.2 3-1.4C3.4-2.2 3.6-3.6 3.8-4.6C4-5.2 4.6-5.4 5-5.2L5.8-4.8C6-4.5 5.7-4.2 5.3-4.3C5-3.4 4.6-1.6 3.8 0Z';
  // 대추야자: 휜 줄기에 처진 잎
  const palm = (x, y, h, lean) => {
    const tx = x + lean, ty = y - h;
    let fr = '';
    for (const [a, l] of [[-168, 6.4], [-140, 6], [-112, 5], [-80, 4.4], [-48, 5.2], [-18, 6.2], [8, 6]]) {
      const r = (a * Math.PI) / 180, ex = tx + Math.cos(r) * l, ey = ty + Math.sin(r) * l * .7 + l * .55;
      fr += `M${f(tx)} ${f(ty)}Q${f(tx + Math.cos(r) * l * .55)} ${f(ty + Math.sin(r) * l * .9 - .6)} ${f(ex)} ${f(ey)}Q${f(tx + Math.cos(r) * l * .5)} ${f(ty + Math.sin(r) * l * .6 + .6)} ${f(tx)} ${f(ty)}Z`;
    }
    return `<path class="ds-palm-t" d="M${f(x - .7)} ${y}Q${f(x + lean * .2)} ${f(y - h * .5)} ${f(tx - .4)} ${f(ty)}H${f(tx + .4)}Q${f(x + lean * .2 + 1)} ${f(y - h * .5)} ${f(x + .7)} ${y}Z"/><path class="ds-palm" d="${fr}"/>`;
  };
  seed = 9;
  let stars = '';
  for (let i = 0; i < 26; i++) stars += C(f(178 + rnd() * 54), f(15 + rnd() * 36), f(.22 + rnd() * .3), '', i % 4 ? '' : K('tw'));
  const view = `<defs>
    <clipPath id="rs-desert-open"><path d="${OPEN}"/></clipPath>
    ${lg('sky', [[0, '#5aa8de'], [.55, '#a9d6ec'], [1, '#f4e4bc']], `${U} x1="0" y1="14" x2="0" y2="58"`)}${lg('sky-k', [[0, '#5b4a8a'], [.45, '#e0708a'], [.8, '#f8a868'], [1, '#ffd49a']], `${U} x1="0" y1="14" x2="0" y2="60"`)}
    ${lg('sky-n', [[0, '#090f26'], [1, '#232c56']], `${U} x1="0" y1="14" x2="0" y2="60"`)}
    ${rg('sun', `${U} cx="219" cy="27" r="13"`, [[0, '#fffdf2'], [.25, '#fff6d0', .8], [1, '#fff6d0', 0]])}${rg('dsun', `${U} cx="201" cy="47.6" r="20"`, [[0, '#fff0c0'], [.25, '#ffb868', .8], [1, '#ff8a50', 0]])}
    ${rg('fire', `${U} cx="223" cy="65.6" r="7"`, [[0, '#ffcf6a', .9], [.4, '#ff8a3a', .45], [1, '#ff6a2a', 0]])}${rg('mw', '', [[0, '#c8d4ff', .2], [1, '#c8d4ff', 0]])}
    ${rg('flapglow', `${U} cx="214" cy="34" r="26"`, [[0, '#c8d0f0', .22], [1, '#c8d0f0', 0]])}${rg('moonh', '', [[0, '#e8ecff', .45], [1, '#e8ecff', 0]])}
  </defs>
    <g clip-path="url(#rs-desert-open)">
      <rect class="ds-sky" x="170" y="12" width="70" height="60"/>
      <g class="ds-dd">${C(219, 27, 13, 'url(#rs-desert-sun)')}${C(219, 27, 2.8, '#fffef6')}</g>
      <g class="ds-dk">${C(201, 47.6, 20, 'url(#rs-desert-dsun)')}${C(201, 47.6, 5.2, '#ffe2a6')}</g>
      <g class="ds-dn"><ellipse cx="204" cy="34" rx="34" ry="5" transform="rotate(-28 204 34)" fill="url(#rs-desert-mw)"/><g fill="#fff">${stars}</g>
        ${C(215.6, 31.6, 7, 'url(#rs-desert-moonh)')}<path d="M215.6 28.2A3.4 3.4 0 1 0 215.6 35A4.2 4.2 0 0 1 215.6 28.2Z" fill="#f4ecce"/></g>
      <path class="ds-d1" d="M170 50C180 46.6 190 45.8 198 47.6C206 49.4 214 44.6 224 43.8C230 43.4 236 45 242 47V72H170Z"/>
      <path class="ds-d2" d="M170 57.4C180 54.6 190 53.6 199 54.6C207 55.6 213 57.4 220 57.2C228 57 235 55 242 54V72H170Z"/>
      <path class="ds-ds" d="M199 54.6C207 55.6 213 57.4 220 57.2C228 57 235 55 242 54V57.4C234 58.6 226 60.4 218 60C210 59.6 204 57.6 199 54.6Z"/>
      <path class="ds-d3" d="M170 61.6C178 59.4 188 59.2 196 62C200.6 63.6 204 66.8 206.4 72H170Z"/><path class="ds-ds" d="M196 62C200.6 63.6 204 66.8 206.4 72H202C200.4 68 198.6 64.6 196 62Z"/>
      <path class="ds-ground" d="M204 66C212 65 228 64.6 242 65V72H206Z"/>${E(222, 67.6, 9.4, 1.5, '', K('pond'))}${L('M215 67.4h5M224 67.8h4', '#fff', .35, op(.5))}
      ${palm(226.6, 66.4, 15.6, -1.4)}${palm(232.2, 66.6, 12, 1.6)}${palm(219.4, 67, 8.4, -.8)}
      <g class="ds-cam">${[0, 1, 2].map((i) => `<g class="ds-walk" style="animation-delay:${-i * 4.2 - 2}s"><g class="ds-bob" style="animation-delay:${-i * .37}s"><path d="${camel}" stroke-width=".35"/></g></g>`).join('')}</g>
      <g class="ds-dn"><path class="ds-cam" d="${kneel}" transform="translate(212.6 67)"/><path class="ds-cam" d="${kneel}" transform="translate(229.6 67.4) scale(-.9 .9)"/>
        ${C(223, 65.6, 7, 'url(#rs-desert-fire)')}<path class="ds-flame" d="M221.8 66.6C221.6 65 222.4 64.4 222.6 62.8C223.6 63.8 224.6 65 224.2 66.6Z" fill="#ffd27a"/>${L('M221.4 66.8l3.2-.6M221.6 66.2l3 .8', '#3a2414', .5)}</g>
      <rect class="ds-dk" x="170" y="12" width="70" height="60" fill="#ff7a4a"${op(.1)}/>
    </g>
    <g class="ds-closed"><path d="${OPEN}" fill="#76583e"/><g clip-path="url(#rs-desert-open)"><path d="${stripes}" fill="#3a2614"${op(.22)}/></g><path d="${OPEN}" fill="url(#rs-desert-flapglow)"/>
      ${L('M205 14V70', '#2e1c10', 1)}${L('M205 12.4C194.8 23.6 181.4 34.6 176.2 47.6L174 71M205 12.4C215.2 23.6 228.6 34.6 233.8 47.6L236 71', '#a8432f', 1.6)}${L('M198 24Q197 46 196.4 70M212 24Q213 46 213.6 70M188 38Q187 54 186.4 70M222 38Q223 54 223.6 70', '#3a2614', .5, op(.5))}
      ${L('M203.2 40h3.6M203.2 52h3.6M203.2 64h3.6', '#c8963a', .8)}${L('M177 68.6H233', '#a8432f', 1.4)}</g>
    <g class="ds-open">
      <path d="${FLAP}" class="ds-flap"/><path d="${mirror(FLAP)}" class="ds-flap"/>
      ${L('M205 12.4C194.8 23.6 181.4 34.6 176.2 47.6L174 71M205 12.4C215.2 23.6 228.6 34.6 233.8 47.6L236 71', '#a8432f', 1.6)}
      ${L('M205 13.6C195.4 24.6 182.4 35.4 177.4 48L175.4 70.6M205 13.6C214.6 24.6 227.6 35.4 232.6 48L234.6 70.6', '#e3b04a', .5)}
      ${L('M167 48.6C170 46.6 171 51.4 174 49.4M171.6 50.4L170.6 56M243 48.6C240 46.6 239 51.4 236 49.4M238.4 50.4L239.4 56', '#e3b04a', .9, ' stroke-linecap="round"')}
      ${L('M164.4 58Q167 64 168 72M245.6 58Q243 64 242 72M171 36Q170 41 169.6 44M239 36Q240 41 240.4 44', '#7a4a1a', .5, op(.35))}
    </g>
    <path d="M205 11L162 72" fill="none" stroke="#000" stroke-width="2"${op(0)}/>`;

  // ---------- 바닥: 모래 바닥(바람 결), 기둥 밑동, 입구로 든 빛, 무늬 카펫 ----------
  seed = 61;
  let ripples = '', grains = '';
  for (let i = 0; i < 46; i++) {
    const y = 123 + Math.pow(rnd(), 1.3) * 104, w = 14 + (y - 120) * .35 + rnd() * 16, x = rnd() * 420 - 20, a = .5 + rnd() * .7;
    ripples += `M${f(x)} ${f(y)}q${f(w * .25)} ${f(-a)} ${f(w * .5)} 0t${f(w * .5)} 0`;
  }
  for (let i = 0; i < 150; i++) grains += `M${f(rnd() * 400)} ${f(121 + rnd() * rnd() * 108)}h.6`;
  // 카펫: 뒤 (62,151)-(338,151), 앞 (34,181)-(366,181)의 사다리꼴. t(0..1)로 안쪽 띠를 잡는다
  const rugPt = (u, v) => [f(62 - 28 * v + (276 + 56 * v) * u), f(151 + 30 * v)];
  const quad = (u0, v0, u1, v1) => { const a = rugPt(u0, v0), b = rugPt(u1, v0), c = rugPt(u1, v1), d = rugPt(u0, v1); return `M${a}L${b}L${c}L${d}Z`.replace(/,/g, ' '); };
  const diamond = (u, v, du, dv) => { const t = rugPt(u, v - dv), r = rugPt(u + du, v), b = rugPt(u, v + dv), l = rugPt(u - du, v); return `M${t}L${r}L${b}L${l}Z`.replace(/,/g, ' '); };
  let border = '', fringe = '';
  for (let u = .045; u < .96; u += .045) border += diamond(u, .07, .012, .035) + diamond(u, .93, .012, .035);
  for (let v = .18; v < .84; v += .12) border += diamond(.025, v, .007, .045) + diamond(.975, v, .007, .045);
  for (let u = 0; u <= 1.001; u += .025) { const [x0, y0] = rugPt(u, 0), [x1, y1] = rugPt(u, 1); fringe += `M${x0} ${y0}l${f(-.4 + u * .8)} -2.2M${x1} ${y1}l${f(-1 + u * 2)} 3.2`; }
  const carpet = `${P(quad(0, 0, 1, 1), '#000', op(.18) + ' transform="translate(0 1.6)"')}${L(fringe, '#efe0c0', .5)}
    ${P(quad(0, 0, 1, 1), '', K('rug'))}${P(quad(.012, .02, .988, .98), 'none', ' stroke="#e3b04a" stroke-width=".7"')}
    ${P(quad(.04, .12, .96, .88), '', K('rug-in'))}${P(border, '', K('rug-d'))}
    ${P(quad(.04, .12, .96, .88), 'none', ' stroke="#e3b04a" stroke-width=".6"')}
    ${P(diamond(.5, .5, .2, .36), '#d9a54a')}${P(diamond(.5, .5, .15, .28), '#233f5c')}${P(diamond(.5, .5, .1, .19), '#a8432f')}${P(diamond(.5, .5, .045, .1), '#efe0c0')}
    ${P(diamond(.2, .5, .06, .26) + diamond(.8, .5, .06, .26), '#d9a54a')}${P(diamond(.2, .5, .035, .16) + diamond(.8, .5, .035, .16), '#233f5c')}
    ${P([[.07, .2], [.93, .2], [.07, .8], [.93, .8]].map(([u, v]) => diamond(u, v, .018, .07)).join(''), '#d9a54a')}
    ${P(quad(0, .55, 1, 1), '#fff', op(.05))}`;
  const floor = `<defs>${lg('door', [[0, '#fff8e0', .4], [1, '#fff8e0', 0]], `${U} x1="0" y1="121" x2="0" y2="150"`)}${lg('door-k', [[0, '#ffb070', .45], [1, '#ffb070', 0]], `${U} x1="0" y1="121" x2="0" y2="150"`)}
    ${lg('door-n', [[0, '#b8c4f0', .2], [1, '#b8c4f0', 0]], `${U} x1="0" y1="121" x2="0" y2="150"`)}</defs>
    <path class="ds-rip" d="${ripples}" fill="none" stroke-width=".7" stroke-linecap="round"/><path class="ds-grain" d="${grains}" stroke-width=".55" stroke-linecap="round"/>
    ${E(154.2, 121.2, 6, 1.4, '#8a6a40', op(.35))}${E(252.2, 121.2, 6, 1.4, '#8a6a40', op(.35))}
    <path class="ds-dd" d="M176 121H234L220 150H160Z" fill="url(#rs-desert-door)"/><path class="ds-dk" d="M176 121H234L178 146H118Z" fill="url(#rs-desert-door-k)"/>
    <path class="ds-dn ds-nz" d="M176 121H234L246 150H196Z" fill="url(#rs-desert-door-n)"/>
    ${carpet}`;

  // ---------- 가구 위: 상감 책상, 선인장 화분, 가죽 푸프 둘, 놋쇠 쟁반 탁자와 민트차, 모로코 등, 쿠션 더미 침상 ----------
  const desk = `<rect x="31.2" y="99" width="4.6" height="37.4" fill="#5e3a20"/><rect x="144.2" y="99" width="4.6" height="37.4" fill="#5e3a20"/>
    <g fill="#6e4426">${E(33.5, 112, 3.2, 1.6)}${E(146.5, 112, 3.2, 1.6)}${E(33.5, 125, 2.8, 1.4)}${E(146.5, 125, 2.8, 1.4)}${E(33.5, 136, 3.4, 1)}${E(146.5, 136, 3.4, 1)}</g>
    ${L('M35.8 129H144.2', '#5e3a20', 1.6)}
    <path d="M29.6 99.4H150.4V107H29.6Z" fill="#6a4226"/>
    ${[[44, 0], [62, 0], [118, 0], [136, 0]].map(([x]) => P(`M${x - 6.6} 107V104C${x - 6.6} 101.6 ${x - 4} 100.8 ${x} 100.8C${x + 4} 100.8 ${x + 6.6} 101.6 ${x + 6.6} 104V107Z`, '#2e1a0e')).join('')}
    ${C(90, 103.2, 3, '#c8963a')}${C(90, 103.2, 1.8, '#a8742a')}${C(89.4, 102.6, .6, '#f0d080')}
    <rect x="27" y="94" width="126" height="2" rx=".6" fill="#a06a3e"/><rect x="27" y="95.8" width="126" height="3.8" fill="#6a4226"/>
    ${L('M29 97.7H151', '#efe0c0', .7, ' stroke-dasharray=".7 2"')}${L('M27.6 94.4H152.4', '#d8a26a', .5, op(.7))}`;
  const cactus = `${P('M37.4 88.4V77.2C37.4 75.6 38.2 74.8 39.1 74.8C40 74.8 40.8 75.6 40.8 77.2V88.4Z', '#5f9a5a')}
    ${P('M37.6 84.4H35.6C34.8 84.4 34.4 83.8 34.4 83V79.8C34.4 79.1 34.9 78.6 35.5 78.6C36.1 78.6 36.6 79.1 36.6 79.8V82.6H37.6Z', '#5f9a5a')}
    ${P('M40.6 82.4H42.4V78.4C42.4 77.7 42.9 77.2 43.5 77.2C44.1 77.2 44.6 77.7 44.6 78.4V82C44.6 83.4 43.8 84.2 42.6 84.2H40.6Z', '#4f8a4c')}
    ${L('M38.4 76.6V88.2M39.8 76.4V88.2M35.5 79.6V83.4M43.5 78.2V82.4', '#3f7240', .4)}
    ${P('M37.4 77.2C37.4 75.6 38.2 74.8 39.1 74.8V88.4H37.4Z', '#fff', op(.12))}
    <g fill="#f4ecd4">${[[37.6, 79], [40.6, 80.6], [37.6, 83], [40.6, 85], [39.1, 77], [35.5, 80.6], [43.5, 79.4], [39.1, 86.6]].map(([x, y]) => C(x, y, .28)).join('')}</g>
    ${P('M37.8 74.8C37.4 73.6 38.2 72.4 39.1 73.2C40 72.4 40.8 73.6 40.4 74.8C39.6 75.4 38.6 75.4 37.8 74.8Z', '#e8608a')}${C(39.1, 74.2, .45, '#f6d04a')}
    ${P('M34.6 88.2H43.6L42.6 94.4Q42.4 95 41.6 95H36.6Q35.8 95 35.6 94.4Z', '#c46a3e')}<rect x="34" y="87.4" width="10.2" height="1.8" rx=".6" fill="#d47a4a"/>
    <rect x="35.1" y="90.6" width="8" height="1.6" fill="#2f5d7a"/>${L('M35.4 91.4l.8-.6.8.6.8-.6.8.6.8-.6.8.6.8-.6.8.6.8-.6', '#efe0c0', .35)}`;
  // 가죽 푸프: 꽃잎처럼 이은 가죽 조각에 수놓은 무늬
  const pouf = (cx, top, rx, bot, c, dark) => {
    const seamsP = [-.66, -.33, 0, .33, .66].map((t) => `M${f(cx + rx * t)} ${f(top + .8)}Q${f(cx + rx * t * 1.14)} ${f((top + bot) / 2)} ${f(cx + rx * t * .9)} ${f(bot - .8)}`).join('');
    // 조각마다 가운데 수놓은 마름모(크림 테두리, 붉은 속)
    const dm = (k) => [-.5, -.17, .17, .5].map((t) => { const x = cx + rx * t * 1.06, y = (top + bot) / 2 + 1; return `M${f(x)} ${f(y - 2.6 * k)}L${f(x + 1.7 * k)} ${f(y)}L${f(x)} ${f(y + 2.6 * k)}L${f(x - 1.7 * k)} ${f(y)}Z`; }).join('');
    return `${E(cx, bot + .6, rx + 2, 1.8, '#000', op(.2))}
      ${P(`M${f(cx - rx)} ${top}C${f(cx - rx - 1.4)} ${f(top + (bot - top) * .35)} ${f(cx - rx - .6)} ${f(top + (bot - top) * .8)} ${f(cx - rx + 4)} ${f(bot - 1.6)}C${f(cx - rx * .4)} ${f(bot + .8)} ${f(cx + rx * .4)} ${f(bot + .8)} ${f(cx + rx - 4)} ${f(bot - 1.6)}C${f(cx + rx + .6)} ${f(top + (bot - top) * .8)} ${f(cx + rx + 1.4)} ${f(top + (bot - top) * .35)} ${f(cx + rx)} ${top}Z`, c)}
      ${L(seamsP, dark, .5)}${P(dm(1), 'none', ' stroke="#efe0c0" stroke-width=".45"' + op(.85))}${P(dm(.45), '#a8432f', op(.85))}
      ${E(cx, top, rx, f(rx * .2), dark)}${E(cx, f(top - .3), rx - 1, f(rx * .17), c)}${E(cx, f(top - .3), f(rx * .34), f(rx * .06), 'none', ` stroke="${dark}" stroke-width=".5"`)}
      ${P(`M${f(cx - rx + 1)} ${f(top + 2)}C${f(cx - rx)} ${f(top + (bot - top) * .4)} ${f(cx - rx + 1)} ${f(top + (bot - top) * .7)} ${f(cx - rx + 4)} ${f(bot - 3)}`, 'none', ` stroke="#fff" stroke-width="1.6"${op(.12)}`)}`;
  };
  const throwCloth = `${P('M216 101.2C222 100.4 228 101.2 230.6 103.4C232.4 108 232 116 230 121.6L224.6 122.4C226 116 226 109 223.6 104.4C221.6 103 218.6 102.4 216 102.6Z', 'url(#rs-desert-stripe)')}
    ${L('M224.6 122.4l-.4 2.6M226.4 122.2l-.2 2.6M228.2 122l.1 2.6M230 121.6l.3 2.4', '#e3b04a', .5)}`;
  const tray = `${E(258, 135.6, 12, 1.4, '#000', op(.2))}
    ${L('M248.4 102.6L267.6 135.2M267.6 102.6L248.4 135.2', '#6a4226', 2.2, ' stroke-linecap="round"')}${C(258, 118.9, 1, '#c8963a')}${L('M249.6 104.8H266.4', '#5e3a20', 1.4)}
    ${P('M243 100.2Q243 103.2 258 103.2Q273 103.2 273 100.2Z', '#9a6a22')}${E(258, 100.2, 15, 3.2, '#c8963a')}${E(258, 100.3, 13.4, 2.5, '#dcae56')}
    ${E(258, 100.3, 9.6, 1.7, 'none', ' stroke="#a8782a" stroke-width=".45"')}${E(258, 100.3, 5, .9, 'none', ' stroke="#a8782a" stroke-width=".35" stroke-dasharray=".6 .6"')}
    ${L('M245.6 99.2Q258 97.2 270.4 99.2', '#fff6d8', .5, op(.6))}`;
  const tea = `<g class="table-mug"><path class="steam s1" d="M263.2 92.6q-1.4-1.6 0-3.2t0-3.2"/><path class="steam s2" d="M265 92.6q-1.4-1.6 0-3.2t0-3.2"/>
      ${P('M250.6 97C248.6 96.6 247.4 94.8 246.4 91.6L247.1 91.3C248.1 93.8 249.1 95.4 250.9 95.7Z', '#b8b4aa')}${L('M257.2 94.4C260.6 94 260.8 98.4 257.4 98.8', '#8a867c', .9)}
      ${P('M250.4 99.8C249 97.6 249.4 94.8 251.6 93.6H256C258.2 94.8 258.6 97.6 257.2 99.8Z', 'url(#rs-desert-silver)')}${L('M250.6 96.6H257.2', '#8a867c', .4)}${L('M251.6 98.4h5', '#8a867c', .3, ' stroke-dasharray=".5 .7"')}
      <rect x="251" y="92.9" width="5.6" height="1" rx=".4" fill="#a8a49a"/>${P('M251.4 93L253.8 89.4L256.2 93Z', 'url(#rs-desert-silver)')}${C(253.8, 89, .65, '#a8a49a')}
      ${P('M261.2 94.6H265.6L265 99.8H261.8Z', '#9cb84a', op(.9))}${P('M261.4 94.6H265.4L265.3 95.8H261.5Z', '#e8f0d0', op(.5))}${L('M261.6 96.6h3.6', '#e3b04a', .55, ' stroke-dasharray=".5 .5"')}
      ${P('M261.2 94.6H265.6L265 99.8H261.8Z', 'none', ' stroke="#f4f8ec" stroke-width=".35"' + op(.8))}${P('M263.2 94.8C262.6 93.2 263.2 92.2 264.4 92C264.6 93.2 264 94.2 263.2 94.8ZM263.6 94.6C264.6 93.8 265.6 93.8 266.2 94.4C265.4 95 264.4 95 263.6 94.6Z', '#4f9a3a')}</g>`;
  // 모로코 등: 놋쇠 기둥 위 양파 꼴 갓, 별·점 구멍으로 빛이 샌다
  seed = 5;
  let holes = '';
  for (const [y, n, w] of [[50.6, 3, 2.4], [53.6, 4, 3.6], [56.8, 4, 3.8], [60, 3, 2.6]]) for (let i = 0; i < n; i++) { const x = 285.2 + (i - (n - 1) / 2) * w; holes += (i + n) % 2 ? star4(x, y, .9) : `M${f(x - .5)} ${y}a.5 .5 0 1 0 1 0a.5 .5 0 1 0-1 0`; }
  const LANT = 'M285.2 64.4C281.8 62.6 278.4 59 278.4 54.6C278.4 50.6 281.4 47.6 285.2 46.4C289 47.6 292 50.6 292 54.6C292 59 288.6 62.6 285.2 64.4Z';
  const lamp = `${E(285.2, 98, 2.4, 1.2, '#c8963a')}${E(285.2, 126, 2, 1, '#c8963a')}${E(285.2, 136.4, 6, 1.6, '#c8963a')}
    ${P(LANT, 'url(#rs-desert-brass)')}<path class="ds-holes" d="${holes}"/>
    ${P('M281.2 47.6C282 44.6 283.8 42.6 285.2 40.4C286.6 42.6 288.4 44.6 289.2 47.6Z', '#a8742a')}${L('M285.2 40.6V36.6', '#a8742a', .7)}${C(285.2, 36.4, .9, '#c8963a')}
    ${E(285.2, 47.8, 4.2, .9, '#8a5e1e')}${E(285.2, 61.8, 3, .7, '#8a5e1e')}${L('M280 52.4C279.4 54.6 279.8 57.4 281.4 59.6', '#fff3c0', .7, op(.4))}`;
  // 침상: 낮은 나무 단 위 요, 벽에 기댄 쿠션들, 머리맡 베개 받침, 발치에 갠 킬림 담요
  const cushion = (x, y, w, h, r, c, pat) => `<g transform="rotate(${r} ${x + w / 2} ${y + h / 2})"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3.4" fill="${c}"/>
      <rect x="${x + .6}" y="${y + .6}" width="${w - 1.2}" height="${h - 1.2}" rx="3" fill="none" stroke="#e3b04a" stroke-width=".55"/>${pat}
      <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3.4" fill="url(#rs-desert-puff)"/>
      <g fill="#e3b04a">${C(x + .6, y + .6, .9)}${C(x + w - .6, y + .6, .9)}</g></g>`;
  const dia = (cx, cy, rx, ry, c) => P(`M${cx} ${cy - ry}L${cx + rx} ${cy}L${cx} ${cy + ry}L${cx - rx} ${cy}Z`, c);
  const divan = `${cushion(305, 80.6, 25, 25, -5, '#2f4f7a', dia(317.5, 93, 6, 7, '#e3b04a') + dia(317.5, 93, 3, 3.6, '#a8432f'))}
    ${cushion(371, 81, 25, 25, 4, '#2f7a6e', L('M374 87h19M374 99h19', '#efe0c0', .8) + dia(383.5, 93, 4, 4.6, '#e3b04a'))}
    ${cushion(327, 77, 26, 28, -2, '#e0a23c', L('M330 84h20M330 90.4h20M330 96.8h20M330 103.2h20', '#a8432f', 1.2))}
    ${cushion(349.4, 79, 26, 27, 3, '#7a3e6e', C(362.4, 92.5, 6, '#e3b04a') + C(362.4, 92.5, 4, '#2f5d7a') + C(362.4, 92.5, 1.6, '#efe0c0'))}
    <rect x="302" y="103.6" width="94" height="14.6" rx="2.4" fill="#a8423a"/><rect x="302" y="103.6" width="94" height="2.2" rx="1.1" fill="#c45a4c"/>
    ${L('M302 113.2H396', '#e3b04a', 1)}${L('M302 115.4H396', '#5a1a14', .5, ' stroke-dasharray="1.6 1.2"')}
    <rect x="380" y="94.4" width="16" height="12.4" rx="6.2" fill="url(#rs-desert-stripe)"/>${E(381.6, 100.6, 2.2, 6.2, '#e0a23c')}${E(381.6, 100.6, 1, 3, '#a8432f')}
    ${P('M304 104.6H334.6Q337.6 104.6 337.6 107.6V112.8H304Z', 'url(#rs-desert-kilim)')}${L('M304 108.6H337.4', '#7a2a22', .6, op(.6))}
    <rect x="300" y="118" width="96" height="7" fill="#5e3a20"/>${L('M300 118.5H396', '#a8743e', .6)}
    <rect x="300" y="125" width="96" height="6" fill="#4e301a"/>${[310, 330, 350, 370, 388].map((x) => P(`M${x - 6} 131V128.4Q${x - 6} 126.4 ${x} 126.2Q${x + 6} 126.4 ${x + 6} 128.4V131Z`, '#2e1a0e')).join('')}
    <g fill="#c8963a">${[303, 320, 340, 360, 380, 393].map((x) => C(x, 121.6, .7)).join('')}</g>
    ${E(348, 137, 50, 1.6, '#000', op(.15))}<rect x="301" y="131" width="5" height="5" rx="1" fill="#4e301a"/><rect x="390" y="131" width="5" height="5" rx="1" fill="#4e301a"/>`;
  const props = `<defs>
    ${lg('brass', [[0, '#e8b85a'], [.4, '#c08a30'], [1, '#7a5216']], 'x1="0" y1="0" x2="1" y2="1"')}${lg('silver', [[0, '#f0ece2'], [.5, '#c8c4b8'], [1, '#8e8a80']], 'x1="0" y1="0" x2="1" y2="1"')}
    ${lg('puff', [[0, '#fff', .14], [.45, '#fff', 0], [1, '#000', .22]], 'x1="0" y1="0" x2=".4" y2="1"')}
    <pattern id="rs-desert-stripe" width="3.2" height="40" patternUnits="userSpaceOnUse"><rect width="3.2" height="40" fill="#a8432f"/><rect width="1" height="40" fill="#e3b04a"/><rect x="1.8" width=".5" height="40" fill="#1e2a40"/></pattern>
    <pattern id="rs-desert-kilim" x="302" y="106" width="8" height="16" patternUnits="userSpaceOnUse"><rect width="8" height="16" fill="#b5523a"/><rect y="1.6" width="8" height="1.4" fill="#e3b04a"/>
      <path d="M0 8L2 5.6L4 8L6 5.6L8 8L6 10.4L4 8L2 10.4Z" fill="#efe0c0"/><path d="M2 7L3 8L2 9L1 8ZM6 7L7 8L6 9L5 8Z" fill="#233f5c"/><rect y="12.8" width="8" height="1.4" fill="#233f5c"/></pattern>
  </defs>${desk}${cactus}${pouf(125, 110.8, 15.6, 135.6, '#b9763c', '#7e4a22')}
    ${pouf(206, 104.6, 25, 128.4, '#a3582c', '#6a3418')}${throwCloth}${tray}${tea}${lamp}${divan}
    <path class="ds-dim" fill-rule="evenodd" d="M0 0H400V230H0Z${OPEN}"/><rect class="ds-warm" x="0" y="0" width="400" height="230"/>`;

  // ---------- 빛: 등불, 선반 등, 벽에 뿌려진 별무늬 빛 ----------
  seed = 13;
  let pattern = '';
  for (const [r, n] of [[20, 8], [31, 12], [43, 16], [56, 20], [70, 24], [85, 28]]) {
    const off = rnd() * Math.PI;
    for (let i = 0; i < n; i++) {
      const a = off + (i / n) * Math.PI * 2, x = 285.2 + Math.cos(a) * r * 1.15, y = 54 + Math.sin(a) * r;
      if (y > 115 || y < 1 || (x > 158 && x < 252 && y < 74)) continue;
      const s = .9 + r * .014;
      pattern += (i % 2 ? star4(x, y, s * 1.3) : `M${f(x - s * .55)} ${f(y)}a${f(s * .55)} ${f(s * .55)} 0 1 0 ${f(s * 1.1)} 0a${f(s * .55)} ${f(s * .55)} 0 1 0 ${f(-s * 1.1)} 0`);
    }
  }
  const glow = `<defs>
    ${rg('lant', `${U} cx="285.2" cy="55" r="9"`, [[0, '#fff2c0'], [.6, '#ffc860', .9], [1, '#e08a2a', .7]])}${rg('halo', `${U} cx="285.2" cy="56" r="30"`, [[0, '#ffc860', .3], [1, '#ffc860', 0]])}
    ${rg('pm', `${U} cx="285.2" cy="54" r="110"`, [[0, '#fff'], [.5, '#fff', .55], [1, '#fff', 0]])}
    <mask id="rs-desert-pmask"><rect x="0" y="0" width="400" height="230" fill="url(#rs-desert-pm)"/></mask>
    ${rg('shl', `${U} cx="47" cy="38" r="14"`, [[0, '#ffc860', .45], [1, '#ffc860', 0]])}
  </defs>
    <g class="ds-lit">
      <g class="ds-pat" mask="url(#rs-desert-pmask)"><path d="${pattern}" fill="#ffd27a"/></g>
      ${C(285.2, 56, 30, 'url(#rs-desert-halo)')}<g class="ds-flick">${P(LANT, 'url(#rs-desert-lant)')}<path d="${holes}" fill="#fff6d0"/></g>
      ${P('M281.2 47.6C282 44.6 283.8 42.6 285.2 40.4C286.6 42.6 288.4 44.6 289.2 47.6Z', '#a8742a')}${E(285.2, 47.8, 4.2, .9, '#8a5e1e')}${E(285.2, 61.8, 3, .7, '#8a5e1e')}
      ${C(47, 38, 14, 'url(#rs-desert-shl)')}<rect x="43.6" y="33.4" width="6.8" height="8.6" rx=".6" fill="#ffd27a"${op(.85)}/>${E(47, 39.6, 1, 1.8, '#fff6d0', K('flick'))}${L('M47 33.4V42M43.6 37.6H50.4', '#8a5e1e', .45)}
    </g>`;

  // 시간대별 채움색 [낮, 해질녘, 밤]
  const TONE = { stripe: ['#7a4a14', '#7a3a14', '#2a1a0a'], d1: ['#f0cf94', '#c47a6e', '#3e4a72'], d2: ['#e6ad66', '#b4604e', '#323c62'], ds: ['#c98a4c', '#7a3a46', '#232a4a'],
    d3: ['#dc9c58', '#a0503e', '#2c3458'], ground: ['#d8a462', '#8e4a3c', '#262e50'], pond: ['#7cc4e0', '#f0a070', '#3a4a80'], palm: ['#4f7a3a', '#3a2a30', '#141a2c'], 'palm-t': ['#7a5a3a', '#3a2a30', '#141a2c'],
    cam: ['#7a4c3a', '#3a2430', '#10142a'], flap: ['#c99862', '#b07848', '#5a4038'], glass: ['#f4e6b8', '#ffd27a', '#ffd27a'], holes: ['#5e3a16', '#ffe0a0', '#ffe0a0'],
    rug: ['#8c2f28', '#8a2c26', '#5a1e1c'], 'rug-in': ['#a3382f', '#a0362c', '#6a2420'], 'rug-d': ['#233f5c', '#233f5c', '#1a2a40'], rip: ['none', 'none', 'none'], grain: ['none', 'none', 'none'] };
  const LINE = { seam: ['#b08850', '#a87a48', '#5a4630'], rip: ['#c39a62', '#b8875a', '#6a5038'], grain: ['#b89060', '#a8805a', '#5e4834'] };
  const tone = (map, prop) => Object.entries(map).map(([k, [d, e, n]]) => `${R} .ds-${k} { ${prop}: ${d}; } ${R}.sky-dusk .ds-${k} { ${prop}: ${e}; } ${R}.sky-night .ds-${k} { ${prop}: ${n}; }`).join('\n  ');
  const css = `
  ${R}[id] { --wall: #ecd5a8; --wall-line: #c9a46e; --floor: #dcb985; --floor-line: #c9a46e; --wood: #8a5a36; --wood-dark: #5e3a20; --metal: #c08a30; --frame: #7a4c2c; --sky: #a9d6ec;
    --sheet: #f1e2bd; --pillow: #efe0c0; --blanket: #b5523a; --blanket-dark: #7a2a22; --mug: #c8963a; --lamp: #ffc860; --shade: #c08a30; --screen: #1c2433; --laptop: #c9c2b2;
    --rug: #8c2f28; --rug-line: #e3b04a; --arm: #a3582c; --arm-dark: #6a3418; --cushion: #2f7a6e; }
  ${R}[id].sky-dusk { --wall: #e8b680; --floor: #d6a370; --wall-line: #b8865a; }
  ${R}[id].sky-night, ${R}[id].night { --wall: #8e6c4e; --wall-line: #5e4630; --floor: #7e6046; --floor-line: #5e4630; --cushion: #24584e; }
  ${R} .floor-line, ${R} .rug, ${R} .rug-line, ${R} .poster, ${R} .poster-sky, ${R} .hill1, ${R} .hill2, ${R} .win-bar, ${R} .frame, ${R} .sky, ${R} .sun, ${R} .cloud, ${R} .moon, ${R} .moon-cut, ${R} .star,
  ${R} .shade, ${R} .book1, ${R} .book2, ${R} .book3, ${R} .book4, ${R} .pot, ${R} .leaf, ${R} #scene > .table-mug, ${R} .arm, ${R} .arm-dark, ${R} .pillow, ${R} .sheet, ${R} #scene .blanket, ${R} #scene .fold, ${R} #blanketOver .fold,
  ${[14, 28, 52, 108, 245, 300, 388].map((x) => `${R} rect.wood[x="${x}"]`).join(', ')},
  ${[32, 144, 40, 137, 111, 179, 229, 256, 250, 389].map((x) => `${R} rect.wood-dark[x="${x}"]`).join(', ')} { display: none; }
  ${R} #blanketOver .blanket { fill: url(#rs-desert-kilim); }
  ${R}.night #blanketOver .blanket { filter: brightness(.78); }
  ${tone(TONE, 'fill')}
  ${tone(LINE, 'stroke')}
  ${R} .ds-stripe { opacity: .13; } ${R}.sky-night .ds-stripe { opacity: .2; } ${R} .ds-rip { opacity: .55; }
  ${R} .ds-sky { fill: url(#rs-desert-sky); } ${R}.sky-dusk .ds-sky { fill: url(#rs-desert-sky-k); } ${R}.sky-night .ds-sky { fill: url(#rs-desert-sky-n); }
  ${R} .ds-cam path { stroke: currentColor; } ${R} .ds-cam { color: #7a4c3a; } ${R}.sky-dusk .ds-cam { color: #3a2430; } ${R}.sky-night .ds-cam { color: #10142a; }
  ${R} .ds-dk, ${R} .ds-dn, ${R} .ds-closed, ${R}.sky-dusk .ds-dd, ${R}.sky-night .ds-dd, ${R}.sky-night .ds-walk { display: none; }
  ${R}.sky-dusk .ds-dk, ${R}.sky-night .ds-dn, ${R}.night .ds-closed { display: inline; } ${R}.night .ds-open, ${R}.night .ds-nz { display: none; }
  ${R} .ds-dim { fill: #10122a; opacity: 0; } ${R}.sky-night .ds-dim { opacity: .24; } ${R}.night .ds-dim { opacity: .14; }
  ${R} .ds-warm { fill: #ff8a3a; opacity: 0; pointer-events: none; } ${R}.sky-dusk .ds-warm { opacity: .07; } ${R}.sky-night .ds-warm { opacity: .05; }
  ${R} #lampGlow { opacity: 0; } ${R}.sky-dusk #lampGlow { opacity: .6; } ${R}.sky-night #lampGlow { opacity: .95; } ${R}.night #lampGlow { opacity: .4; }
  ${R} .ds-lit { display: none; } ${R}.sky-dusk .ds-lit, ${R}.sky-night .ds-lit { display: inline; }
  ${R}.sky-dusk .ds-pat { opacity: .3; } ${R}.sky-night .ds-pat { opacity: .55; } ${R}.night .ds-lit { opacity: .55; } ${R}.night .ds-pat { opacity: .35; }
  ${R} .ds-walk { offset-path: path("M160 55.6C176 54.4 190 53.4 199 54.4C207 55.4 213 57 220 56.8C230 56.6 238 54.6 252 53.4"); offset-rotate: 0deg; animation: rs-desert-walk 26s linear infinite; }
  ${R}.sky-dusk .ds-walk { animation-duration: 34s; }
  ${R} .ds-bob { animation: rs-desert-bob .74s ease-in-out infinite alternate; }
  ${R} .ds-tw { animation: rs-desert-tw 3.4s ease-in-out infinite; } ${R} .ds-tw:nth-child(8n+3) { animation-delay: -1.7s; }
  ${R} .ds-flame { transform-box: fill-box; transform-origin: 50% 100%; animation: rs-desert-flame 1.3s ease-in-out infinite; }
  ${R} .ds-flick { animation: rs-desert-flick 3.2s ease-in-out infinite; }
  @keyframes rs-desert-walk { from { offset-distance: 0%; } to { offset-distance: 100%; } }
  @keyframes rs-desert-bob { from { transform: translateY(0); } to { transform: translateY(-.35px); } }
  @keyframes rs-desert-tw { 50% { opacity: .3; } }
  @keyframes rs-desert-flame { 0%, 100% { transform: scale(1, 1); } 35% { transform: scale(.85, 1.15); } 70% { transform: scale(1.1, .9); } }
  @keyframes rs-desert-flick { 0%, 100% { opacity: 1; } 40% { opacity: .86; } 60% { opacity: .95; } 80% { opacity: .88; } }`;

  (window.MT_ROOMS = window.MT_ROOMS || {})['desert'] = { css, wall, view, floor, props, glow };
})();
