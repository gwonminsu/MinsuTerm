'use strict';
// 방 스타일: 북극 이글루 — 눈 벽돌을 둥글게 쌓아 올린 방 (MinsuTerm 진행도, 꾸미기 → 진행도 → 방 스타일)
// 낮엔 햇빛이 눈 지붕을 뚫고 스며 둥근 천장이 희푸르게 빛나고, 얼음 창 너머로 낮은 해와 무리해, 이누크슈크가 보인다.
// 해질녘엔 눈벽이 분홍·라일락빛으로 물들고 해가 설원 끝에 걸려 돌무더기 그림자가 길어진다.
// 밤엔 고래기름 등잔(쿨리크)의 불꽃 줄이 벽을 호박색으로 데우고 천장은 어둑해지며, 얼음 창 너머로 오로라가 일렁인다.
// 잘 때는 심지를 낮춰 불꽃 두 개만 남긴다.
(() => {
  const R = '#room[data-room="igloo"]';
  const K = `${R}.sky-dusk`, N = `${R}.sky-night`, Z = `${R}.night`;
  const f = (v) => +v.toFixed(2);
  let seed = 11;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const stops = (st) => st.map(([o, c, op]) => `<stop offset="${o}" stop-color="${c}"${op == null ? '' : ` stop-opacity="${op}"`}/>`).join('');
  const lg = (id, st, a = 'x2="0" y2="1"') => `<linearGradient id="rs-igloo-${id}" ${a}>${stops(st)}</linearGradient>`;
  const rg = (id, a, st) => `<radialGradient id="rs-igloo-${id}" ${a}>${stops(st)}</radialGradient>`;
  const U = 'gradientUnits="userSpaceOnUse"';
  // 닫힌 곡선(캣멀롬 → 베지어)
  const smooth = (pts) => {
    let d = `M${pts[0][0]} ${pts[0][1]}`;
    for (let i = 0; i < pts.length; i++) {
      const p0 = pts[(i - 1 + pts.length) % pts.length], p1 = pts[i], p2 = pts[(i + 1) % pts.length], p3 = pts[(i + 2) % pts.length];
      d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${p2[0]} ${p2[1]}`;
    }
    return d + 'Z';
  };

  // 눈 벽돌: 줄(가로 이음)은 눈높이보다 위에선 양끝이 들리고(돔이 머리 위로 휜다) 아래에선 살짝 처진다.
  // 세로 이음은 가장자리로 갈수록 촘촘하고(옆벽은 비스듬히 보인다) 위로 갈수록 천장 꼭대기 쪽으로 모인다
  const CC = [1, 14, 27, 40, 53, 66, 79, 92, 105, 116];
  const bend = (c) => (c < 80 ? (80 - c) * 0.42 : (80 - c) * 0.16);
  const cy = (c, x) => c - bend(c) * ((x - 200) / 200) ** 2;
  const conv = (x0, y) => 200 + (x0 - 200) * (1 - 0.0012 * (116 - y));
  let seams = '', tones = '';
  for (const c of CC.slice(1, -1)) seams += `M0 ${f(cy(c, 0))}Q200 ${f(c + bend(c))} 400 ${f(cy(c, 400))}`;
  for (let k = 0; k < CC.length - 1; k++) {
    const xs = [];
    for (let j = -10; j <= 10; j++) { const t = (j + (k % 2 ? 0.5 : 0)) * 8; if (Math.abs(t) < 80) xs.push(200 + 212 * Math.sin((t * Math.PI) / 180)); }
    for (const x0 of xs) {
      const yb = cy(CC[k + 1], x0), yt = cy(CC[k], x0);
      if (yb > 0) seams += `M${f(conv(x0, yb))} ${f(yb)}L${f(conv(x0, yt))} ${f(yt)}`;
    }
    for (let i = 0; i < xs.length - 1; i++) {
      const r = rnd();
      if (r > 0.46) continue;
      const q = [[xs[i], CC[k]], [xs[i + 1], CC[k]], [xs[i + 1], CC[k + 1]], [xs[i], CC[k + 1]]].map(([x0, c]) => { const y = cy(c, x0); return [conv(x0, y), y]; });
      const mx = q.reduce((s, p) => s + p[0], 0) / 4, my = q.reduce((s, p) => s + p[1], 0) / 4;
      tones += `<path class="${r < 0.3 ? 'ig-bl' : 'ig-bd'}" d="M${q.map(([x, y]) => `${f(x + (mx - x) * 0.09)} ${f(y + (my - y) * 0.16)}`).join('L')}Z"/>`;
    }
  }

  // 털 무늬(짧은 털이 결 따라 눕는다), 얼음 덩어리
  const fur = (id, base, lite, dark) => `<pattern id="rs-igloo-${id}" width="9" height="5.6" patternUnits="userSpaceOnUse"><rect width="9" height="5.6" fill="${base}"/>`
    + `<path d="M.8 4.6q.8-1.6 2.2-2.2M5.2 5.4q.7-1.4 1.9-1.9M3.4 2.2q.6-1.1 1.5-1.5M7.6 2.8q.5-1 1.3-1.3" stroke="${lite}" stroke-width=".5" fill="none" stroke-linecap="round" opacity=".5"/>`
    + `<path d="M2.6 5.3q.6-1.2 1.6-1.6M6.2 1.7q.5-.9 1.3-1.2M.4 1.9q.5-.8 1.2-1.1M8.2 5.2q.4-.8 1-1" stroke="${dark}" stroke-width=".45" fill="none" stroke-linecap="round" opacity=".4"/></pattern>`;
  const blk = (x, y, w, h, gloss) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1.4" fill="url(#rs-igloo-ice)" stroke="#8fbcda" stroke-width=".5"/>`
    + `<path d="M${f(x + 1.2)} ${f(y + 0.75)}H${f(x + w - 1.2)}" stroke="#fff" stroke-width=".7" opacity=".75"/>`
    + `<rect x="${f(x + w - 2.4)}" y="${f(y + 1.2)}" width="1.6" height="${f(h - 2.4)}" rx=".6" fill="#6f9fc4" opacity=".14"/>`
    + (gloss ? `<path d="M${f(x + 2.2)} ${f(y + h * 0.7)}L${f(x + Math.min(w * 0.36, 9))} ${f(y + 2.2)}" stroke="#fff" stroke-width=".8" opacity=".38" stroke-linecap="round"/>` : '');
  const shadow = (cx, cy0, rx, ry) => `<ellipse cx="${cx}" cy="${cy0}" rx="${rx}" ry="${ry}" fill="url(#rs-igloo-sh)"/>`;

  // 북극 곤들매기(등은 어두운 녹갈색, 배는 주황): 가운데가 0,0, 길이 약 21
  const char = (tr, belly = '#e0703c') => `<g transform="${tr}">
      <path d="M-8.4 0L-11.6-2.5Q-11 0-11.6 2.5Z" fill="#4e6460"/>
      <path d="M-9 0C-6-2.7 2-3.3 6.5-1.5C8.3-.8 9.2 0 9.2.3C8.6 1.1 7 1.9 5.5 2.2C1 2.9-5 2.3-9 0Z" fill="#a9b7b3"/>
      <path d="M-9 0C-6-2.7 2-3.3 6.5-1.5C8.3-.8 9.2 0 9.2.3C6 -.6 1-1 -9 0Z" fill="#4f6560"/>
      <path d="M-7 .9C-3 2.3 3 2.5 6.6 1.6C3 2.9-3 2.8-7 .9Z" fill="${belly}"/>
      <path d="M-2.6-2.4L-.4-4.2L1.4-2.7Z" fill="#4e6460"/><path d="M2.4 1.4L.6 3.3L3.6 2Z" fill="${belly}" opacity=".8"/>
      <g fill="#f1dcc8" opacity=".85"><circle cx="-4.4" cy="-.5" r=".38"/><circle cx="-1.2" cy="-1.1" r=".34"/><circle cx="1.8" cy="-.6" r=".36"/><circle cx="-2.6" cy=".5" r=".3"/></g>
      <circle cx="6.5" cy="-.4" r=".5" fill="#1d2626"/><path d="M5 -1.6Q5.6 0 5 1.6" stroke="#3d4f4c" stroke-width=".35" fill="none"/>
      <path d="M-6-1.6Q0-2.8 5.4-1.6" stroke="#fff" stroke-width=".4" opacity=".45" fill="none"/></g>`;

  const defs = `<defs>
    ${lg('ice', [[0, '#e6f5fc'], [0.5, '#c9e5f5'], [1, '#a6cfe8']])}${lg('ice-n', [[0, '#7d8a96'], [0.5, '#6a7480'], [1, '#59647a']])}
    ${rg('sh', '', [[0, '#3d5a78', 0.24], [1, '#3d5a78', 0]])}
    <radialGradient id="rs-igloo-ceil" ${U} cx="200" cy="72" r="212" gradientTransform="translate(200 72) scale(1 .35) translate(-200 -72)"><stop offset=".78" class="ig-c0"/><stop offset=".96" class="ig-c1"/><stop offset="1" class="ig-c2"/></radialGradient>
    <linearGradient id="rs-igloo-low" ${U} x1="0" y1="62" x2="0" y2="119"><stop offset="0" class="ig-l0"/><stop offset="1" class="ig-l1"/></linearGradient>
    ${rg('skin', 'cx=".42" cy=".4" r=".62"', [[0, '#f5ead3'], [0.7, '#e5d2b0'], [1, '#c9ad85']])}
    ${lg('niche', [[0, '#2c4a66', 0.42], [1, '#2c4a66', 0.16]])}
    ${fur('fur-s', '#c6a47b', '#dcc29c', '#a6845f')}${fur('fur-sd', '#a98661', '#c4a47c', '#8a6a4c')}${fur('fur-sdn', '#4f423e', '#5e5049', '#3f3430')}
    ${fur('fur-b', '#7a5c45', '#957357', '#5e4535')}${fur('fur-bn', '#3d3131', '#4b3d3b', '#2e2526')}
    ${lg('hsh', [[0, '#5a3e28', 0], [1, '#5a3e28', 0.22]])}${rg('mnd', '', [[0, '#fff', 0.6], [1, '#fff', 0]])}${rg('hol', '', [[0, '#6f93b4', 0.22], [1, '#6f93b4', 0]])}
    ${fur('fur-p', '#ebe1cf', '#fbf6ec', '#d4c6ae')}${fur('fur-a', '#b48f69', '#ceb08a', '#94724f')}
    <path id="rs-igloo-seams" d="${seams}"/>
  </defs>`;

  // 벽: 눈 벽돌, 머리 위로 휘는 천장, 벽을 파낸 선반(얼린 곤들매기와 울루), 걸어 둔 물고기, 북(키라우트), 눈 고글,
  // 등잔 위 건조대와 장갑, 침상 옆 나무못에 건 털 파카(모자 둘레에 흰 털, 밑단에 무늬 띠)
  const PK = 'M-6 13.4Q-10.8 14.6-12.4 19L-13.6 41H13.6L12.4 19Q10.8 14.6 6 13.4Z';
  const SLV = 'M-12.2 18.6Q-14.8 19.8-15.2 23.6L-15.6 38.2H-12.2ZM12.2 18.6Q14.8 19.8 15.2 23.6L15.6 38.2H12.2Z';
  const parka = `<g transform="translate(328 47.6) scale(.84)">
      <g fill="#5f86a6" opacity=".15" transform="translate(1.2 1.4)"><path d="${PK}"/><path d="${SLV}"/><ellipse cx="0" cy="7.4" rx="5.8" ry="7.4"/></g>
      <path d="${SLV}" fill="#98714d"/><rect x="-16" y="37" width="4.4" height="2.4" rx=".8" fill="#f1e9da"/><rect x="11.6" y="37" width="4.4" height="2.4" rx=".8" fill="#f1e9da"/>
      <path d="${PK}" fill="#a8805a"/><path d="M-6 13.4Q-10.8 14.6-12.4 19L-12.3 21.6Q0 24.4 12.3 21.6L12.4 19Q10.8 14.6 6 13.4Z" fill="#94704d"/>
      <path d="M0 24V39.6" stroke="#8a6446" stroke-width=".5"/><path d="M-8.6 26Q-9.4 32-9 39M8.6 26Q9.4 32 9 39" stroke="#c09a72" stroke-width=".45" fill="none"/>
      <rect x="-13.5" y="34" width="27" height="2.6" fill="#5a3d2a"/><path d="M-13.2 35.3H13.2" stroke="#efe6d6" stroke-width="1.2" stroke-dasharray="1.6 1.6"/>
      <rect x="-14.1" y="39.6" width="28.2" height="3" rx="1" fill="#f1e9da"/><path d="M-13.6 42.6H13.6" stroke="#f1e9da" stroke-width="1.4" stroke-dasharray=".5 .7"/>
      <ellipse cx="0" cy="7.6" rx="5.8" ry="7.4" fill="#a07650"/>
      <ellipse cx="0" cy="8.6" rx="2.6" ry="4.6" fill="#3a2a20"/><ellipse cx="0" cy="8.6" rx="3.2" ry="5.2" fill="none" stroke="#f1e9da" stroke-width="2.2"/>
      <ellipse cx="0" cy="8.6" rx="3.5" ry="5.5" fill="none" stroke="#fffaf0" stroke-width="2.4" stroke-dasharray=".5 .8"/>
      <path d="M-1.4 .6Q0-1.6 1.4.6" stroke="#6b5440" stroke-width=".5" fill="none"/><circle cx="0" cy="-1.2" r="1" fill="#e6dccb"/></g>`;
  const mitt = (x, flip) => `<g transform="translate(${x} 33.6)${flip ? ' scale(-1 1)' : ''}">
      <path d="M.3 1.8H4.3V6.6Q4.3 8.8 2.3 8.8Q.3 8.8 .3 6.6Z" fill="#7a5c44"/><path d="M.3 4Q-1.5 4.2-1.3 5.9Q-1.1 7 .3 6.5" fill="#6c503b"/>
      <rect x="-.1" y=".2" width="4.8" height="2" rx=".9" fill="#efe7d8"/><path d="M1.2 .2Q2.3-1.4 3.4.2" stroke="#4a3626" stroke-width=".4" fill="none"/>
      <path d="M1 3.4Q1.4 6.6 2.4 8.2" stroke="#93735a" stroke-width=".35" fill="none"/></g>`;
  const wall = `${defs}
    <g>${tones}</g>
    <use href="#rs-igloo-seams" class="ig-seam"/><use href="#rs-igloo-seams" class="ig-seam-hi" transform="translate(.55 .75)"/>
    <rect x="0" y="0" width="400" height="120" fill="url(#rs-igloo-low)"/>
    <rect x="0" y="0" width="400" height="120" fill="url(#rs-igloo-ceil)"/>
    <ellipse class="ig-dk" cx="200" cy="-6" rx="170" ry="40" fill="url(#rs-igloo-mnd)" opacity=".75"/>
    <path d="M12 57V44.5Q12 36.2 20.4 36.2H62Q70.4 36.2 70.4 44.5V57Z" fill="url(#rs-igloo-niche)"/>
    <path d="M12.6 44.5Q12.6 36.8 20.4 36.8H62Q69.8 36.8 69.8 44.5" stroke="#2c4a66" stroke-width="1.6" fill="none" opacity=".3"/>
    ${char('translate(24.6 52.4) rotate(-3)')}${char('translate(26 48.6) rotate(4) scale(-.92 .92)', '#d9663a')}
    <g transform="translate(43.6 0)"><path d="M-4.4 52.6Q0 56.6 4.4 52.6L3.4 50.2H-3.4Z" fill="#c3ccd4"/><path d="M-4 53Q0 56.4 4 53" stroke="#f2f6f8" stroke-width=".45" fill="none"/>
      <rect x="-.7" y="48.6" width="1.4" height="1.8" fill="#9aa3ab"/><rect x="-3.6" y="46.6" width="7.2" height="2.2" rx="1" fill="#e9dfc8"/><rect x="-3.6" y="46.6" width="7.2" height=".7" rx=".35" fill="#fff" opacity=".5"/></g>
    <g transform="translate(55.4 0)"><path d="M-4.6 56.4Q-5 51.6 0 51.2Q5 51.6 4.6 56.4Z" fill="#7a8682"/><ellipse cx="0" cy="51.4" rx="4.2" ry=".9" fill="#5e6a67"/><path d="M-3.6 53Q-3.4 55.4-2.4 56" stroke="#a3aeaa" stroke-width=".5" fill="none"/>
      <path d="M-1.4 51.2L-2.6 45.6M.6 51.2L1.6 46.2" stroke="#d8ccb4" stroke-width=".7" stroke-linecap="round"/></g>
    <path d="M11 57.2H71.4" stroke="#e9f5fc" stroke-width="1.4"/><path d="M11 58.4H71.4" stroke="#7ea4c3" stroke-width=".7" opacity=".55"/>
    <rect x="11" y="58.8" width="60.4" height="3" fill="#5f86a6" opacity=".1"/>
    <circle cx="77" cy="30.6" r="1" fill="#e6dccb"/><path d="M77 31.4V34.4" stroke="#6b5440" stroke-width=".45"/>
    ${char('translate(77 44.6) rotate(90) scale(.78)', '#d46a3c')}
    <g><circle cx="97" cy="22.6" r="1" fill="#e6dccb"/><path d="M93.8 26.6L97 23.2L100.2 26.6" stroke="#6b5440" stroke-width=".45" fill="none"/>
      <ellipse cx="97.6" cy="37.2" rx="11.4" ry="11.4" fill="#5f86a6" opacity=".12"/>
      <circle cx="97" cy="36.4" r="10.4" fill="url(#rs-igloo-skin)"/>
      <path d="M90 30.4Q94 27.4 99 27.6" stroke="#fff" stroke-width=".7" opacity=".5" fill="none" stroke-linecap="round"/>
      <circle cx="97" cy="36.4" r="10.4" fill="none" stroke="#8b6a4a" stroke-width="1.8"/><circle cx="97" cy="36.4" r="10.4" fill="none" stroke="#5a4230" stroke-width="2.6" stroke-dasharray=".5 5.6"/>
      <circle cx="97" cy="36.4" r="9.3" fill="none" stroke="#b39673" stroke-width=".4" opacity=".7"/>
      <path d="M96 46.6L94.6 54.6" stroke="#e5dcc6" stroke-width="2.4" stroke-linecap="round"/><path d="M95.6 47.6L94.4 54" stroke="#bfb39a" stroke-width=".6"/>
      <path d="M112.4 28.6V31.6" stroke="#6b5440" stroke-width=".45"/><circle cx="112.4" cy="28" r=".9" fill="#e6dccb"/>
      <path d="M112.4 31.6L111.2 50.4" stroke="#8a6a48" stroke-width="1" stroke-linecap="round"/><ellipse cx="111.1" cy="51" rx="1.1" ry="1.4" fill="#e9dfc8"/></g>
    <g><circle cx="138" cy="35" r=".9" fill="#e6dccb"/><path d="M130.6 46.2Q131.6 37.6 138 35.6Q144.4 37.6 145.4 46.2" stroke="#6b5440" stroke-width=".45" fill="none"/>
      <path d="M129 45.6Q131 43.6 138 44Q145 43.6 147 45.6Q147.4 48.6 145 49.4Q141.6 50 139.4 48.4Q138 47.6 136.6 48.4Q134.4 50 131 49.4Q128.6 48.6 129 45.6Z" fill="#8a6a4c"/>
      <path d="M131.6 46.9H136.2M139.8 46.9H144.4" stroke="#241c16" stroke-width=".75" stroke-linecap="round"/><path d="M130 45.2Q138 43.4 146 45.2" stroke="#b38f6a" stroke-width=".45" fill="none"/></g>
    <g><path d="M270.6 30.6L276 5.4M299.4 30.6L294 5.4" stroke="#6b5440" stroke-width=".45"/><circle cx="276" cy="5" r=".9" fill="#e6dccb"/><circle cx="294" cy="5" r=".9" fill="#e6dccb"/>
      <rect x="266.6" y="29.8" width="36.8" height="1.4" rx=".6" fill="#8a6a48"/><rect x="267.6" y="33" width="34.8" height="1.1" rx=".5" fill="#7a5c3e"/>
      <path d="M270.6 29.6V34.4M285 29.6V34.4M299.4 29.6V34.4" stroke="#5a4230" stroke-width=".8"/>
      ${mitt(273.2, false)}${mitt(296.8, true)}
      <path d="M281.4 34.1Q282 39.4 284.6 41.4Q287.6 39.6 288.4 34.1" fill="#e8dfcd"/><path d="M282.6 35.4Q284.8 37 287.2 35.4" stroke="#cbbca2" stroke-width=".4" fill="none"/></g>
    ${parka}`;

  // 창: 눈 벽돌에 끼운 맑은 얼음판. 낮엔 낮은 해와 무리해, 해질녘엔 설원 끝의 해와 긴 그림자, 밤엔 오로라
  const PANE = 'M182 16.4Q205 15 228.6 16.2Q237.8 16.8 237.8 25.4L238.2 52.6Q238 61.8 228.8 62Q205 63 181.4 61.8Q172.2 61.4 172.2 52.6L171.8 25.6Q172 16.6 182 16.4Z';
  const RIM = 'M180 10.8Q205 9.6 230.6 10.8Q243.4 11.4 243.2 24L243.6 54Q243.4 67.2 230.6 67.4Q205 68.4 179.6 67.2Q166.8 66.8 166.8 54L166.4 24.2Q166.8 11.2 180 10.8Z';
  const RIMJ = 'M188 10.4L188.6 15.8M205 9.9V15.2M222 10.4L221.4 15.9M192 62.4L191.4 67.6M218 62.4L218.6 67.6M166.5 31H172M166.6 47.4H172.2M238 33.4H243.4M238.2 49.2H243.5';
  const curA = 'M168 41C178 34 186 39 195 35C204 31 212 36 221 31C228 27 234 30 242 27';
  const curB = 'M194 43.4C202 39.6 210 41.4 218 38.4C226 35.4 233 37.4 242 34.8';
  const STARS = [[176, 20, .42], [183, 27, .32], [190, 19, .38], [198, 24, .3], [206, 18.6, .45], [214, 22.6, .3], [222, 18, .36], [230, 21.4, .42], [235, 26, .3], [178, 33, .3], [226, 25.6, .28], [210, 27.6, .26], [186, 22.6, .26], [233, 17.6, .3]];
  const stars = STARS.map(([x, y, r], i) => `<circle cx="${x}" cy="${y}" r="${r}"${i % 4 === 0 ? ` class="ig-tw" style="animation-delay:-${(i * 0.7).toFixed(1)}s"` : ''}/>`).join('');
  const flakes = [[178, 0], [191, -3.4], [203, -6.8], [217, -1.6], [229, -5.2], [235, -8.4]].map(([x, d]) => `<circle cx="${x}" cy="14" r=".55" style="animation-delay:${d}s"/>`).join('');
  const aurora = (cur, id, k, rays) => `<g class="ig-cur ig-${id}">
      <use href="#rs-igloo-${id}" transform="translate(0 -${k * 0.8})" stroke="url(#rs-igloo-g${id})" stroke-width="${k * 1.4}" opacity=".42" stroke-linecap="round"/>
      <use href="#rs-igloo-${id}" class="ig-rays" transform="translate(0 -${k / 2})" stroke="url(#rs-igloo-g${id})" stroke-width="${k}" stroke-dasharray="${rays}" opacity=".5"/>
      <use href="#rs-igloo-${id}" stroke="#58ffb4" stroke-width="2.6" opacity=".35"/><use href="#rs-igloo-${id}" stroke="#e2fff1" stroke-width=".8" opacity=".85"/></g>`;
  const view = `<defs>
      <clipPath id="rs-igloo-pane"><path d="${PANE}"/></clipPath>
      <path id="rs-igloo-a" d="${curA}" fill="none"/><path id="rs-igloo-b" d="${curB}" fill="none"/>
      ${lg('ga', [[0, '#7dffc4', 0.95], [0.38, '#3cf29c', 0.6], [0.72, '#8a6dff', 0.22], [1, '#8a6dff', 0]], `${U} x1="205" y1="34.4" x2="201.6" y2="16.2"`)}
      ${lg('gb', [[0, '#9dffd2', 0.8], [0.5, '#3ce8a0', 0.4], [1, '#b06cff', 0]], `${U} x1="220" y1="38.8" x2="218.3" y2="29"`)}
      ${lg('skyd', [[0, '#9ccbea'], [0.6, '#cfe6f5'], [1, '#eaf5fb']], `${U} x1="0" y1="16" x2="0" y2="47"`)}
      ${lg('skyk', [[0, '#625f9e'], [0.45, '#c9869f'], [0.8, '#f6a989'], [1, '#ffd29a']], `${U} x1="0" y1="16" x2="0" y2="47"`)}
      ${lg('skyn', [[0, '#040b1f'], [0.7, '#0d1d3e'], [1, '#18305a']], `${U} x1="0" y1="16" x2="0" y2="47"`)}
      ${rg('sun', '', [[0, '#fffbe8', 0.95], [0.35, '#fff4d0', 0.45], [1, '#fff4d0', 0]])}${rg('sunk', '', [[0, '#ffe2a6', 0.95], [0.4, '#ff9f6e', 0.45], [1, '#ff8a6a', 0]])}
      <radialGradient id="rs-igloo-frost" ${U} cx="205" cy="39" r="40" gradientTransform="translate(205 39) scale(1 .7) translate(-205 -39)">${stops([[0.55, '#fff', 0], [0.86, '#fff', 0.26], [1, '#fff', 0.6]])}</radialGradient>
      ${lg('pshade', [[0, '#1d3b5c', 0.3], [1, '#1d3b5c', 0]], `${U} x1="0" y1="15" x2="0" y2="22"`)}
    </defs>
    <path d="${RIM}" fill="#5f86a6" opacity=".16" transform="translate(.8 1.4)"/>
    <path class="ig-rim" d="${RIM}"/><path d="${RIMJ}" class="ig-seam" stroke-width=".7"/><path d="${RIMJ}" class="ig-seam-hi" stroke-width=".5" transform="translate(.5 .6)"/>
    <path d="M180 11.4Q205 10.2 230.6 11.4" stroke="#fff" stroke-width=".8" opacity=".7" fill="none"/>
    <g clip-path="url(#rs-igloo-pane)">
      <rect class="ig-d" x="170" y="14" width="70" height="50" fill="url(#rs-igloo-skyd)"/>
      <rect class="ig-k" x="170" y="14" width="70" height="50" fill="url(#rs-igloo-skyk)"/>
      <rect class="ig-n" x="170" y="14" width="70" height="50" fill="url(#rs-igloo-skyn)"/>
      <g class="ig-d"><circle cx="226" cy="27.4" r="14" fill="url(#rs-igloo-sun)"/><circle cx="226" cy="27.4" r="9" fill="none" stroke="#fff" stroke-width=".45" opacity=".4"/>
        <ellipse cx="216.8" cy="27.6" rx=".7" ry="1.3" fill="#fff6dc" opacity=".85"/><ellipse cx="235.2" cy="27.6" rx=".7" ry="1.3" fill="#fff6dc" opacity=".85"/><circle cx="226" cy="27.4" r="3.1" fill="#fffcee"/></g>
      <g class="ig-k"><circle cx="187" cy="45.4" r="17" fill="url(#rs-igloo-sunk)"/><circle cx="187" cy="45.6" r="3.6" fill="#ffe4b0"/></g>
      <g class="ig-n"><g fill="#fff">${stars}</g>${aurora(curB, 'b', 10, '.4 1.5 .8 2.2 .3 1.2')}${aurora(curA, 'a', 14, '.5 1.3 .9 2.1 .4 1.6 1.1 2.6')}</g>
      <path class="ig-ridge" d="M171 45.6C175 44.2 178 43.2 181.6 44C184 44.6 185.6 43.4 188.6 43.6C191.6 43.8 193 44.6 196.4 44.2C199.8 43.8 201.6 41.2 205.6 41C209.6 40.8 211 43.6 214.6 43.4C218.6 43.2 220 40.4 224.4 40.6C228.4 40.8 230 43.2 233.4 43.4C235.6 43.6 237.4 43 239 43.4V50H171Z"/>
      <path class="ig-ridge-hi" d="M201.6 42.6C203 41.4 204.4 41 205.6 41M218.4 42.4C220.4 41 222.4 40.5 224.4 40.6M183.6 44C185 43.6 186.6 43.5 188.6 43.6" fill="none" stroke-width=".7" stroke-linecap="round"/>
      <path class="ig-snow" d="M171 47.2C186 45.8 200 46.4 214 46C224 45.8 232 46.2 239 46.8V63H171Z"/>
      <path class="ig-sas" d="M176 52.6q4-1 8 .2M188 55.4q5-1.2 10 .2M203 51.4q3.4-.8 6.6 0M214 58.4q6-1.4 12 .2M226.6 52.2q3-.7 6 .1M178 59.6q6-1.2 11 .3M196 48.8q3-.6 6 0" fill="none" stroke-width=".6" stroke-linecap="round"/>
      <path class="ig-k" d="M210.8 55.6L237 59.8L237.6 61.4L210.4 56.2ZM215.6 55.6L239 58.2V59.4L215.4 56.2Z" fill="#a690c4" opacity=".55"/>
      <ellipse class="ig-d" cx="212.6" cy="56" rx="4.6" ry=".8" fill="#9db9cf" opacity=".7"/>
      <g class="ig-inuk"><rect x="210.4" y="52.2" width="2.2" height="3.6" rx=".4"/><rect x="215.4" y="52.2" width="2.2" height="3.6" rx=".4"/><rect x="209.4" y="51" width="9.2" height="1.5" rx=".4"/>
        <rect x="211.6" y="48.4" width="4.8" height="2.8" rx=".5"/><rect x="207.6" y="47.2" width="12.8" height="1.4" rx=".4"/><rect x="212.6" y="45" width="2.8" height="2.4" rx=".8"/></g>
      <path class="ig-d" d="M207.8 47.2H220.2M209.6 51H218.4M213.1 45.2H214.9" stroke="#fff" stroke-width=".45" opacity=".9"/>
      <g class="ig-dk ig-flakes" fill="#fff">${flakes}</g>
      <rect x="170" y="14" width="70" height="8" fill="url(#rs-igloo-pshade)"/>
      <rect class="ig-frost" x="170" y="14" width="70" height="50" fill="url(#rs-igloo-frost)"/>
      <path class="ig-glint" d="M177 30.4L187.4 20M181.2 32.6L186.6 27.2M227 59L233.4 52.6" stroke="#fff" stroke-width="1" stroke-linecap="round"/>
      <g fill="#fff" opacity=".45"><circle cx="175.6" cy="55.4" r=".5"/><circle cx="178.2" cy="58.2" r=".35"/><circle cx="234" cy="20.6" r=".4"/><circle cx="231.4" cy="23.2" r=".3"/></g>
    </g>
    <path d="${PANE}" fill="none" stroke="#9cc3dd" stroke-width=".9"/><path d="M182 17.2Q205 15.8 228.6 17" stroke="#3f6a8e" stroke-width=".6" opacity=".35" fill="none"/>`;

  // 바닥: 다져진 눈(벽 밑은 그늘, 얕은 굴곡), 책상을 받치는 얼음 덩어리, 둥근 순록 털 깔개(무늬 띠, 앞쪽 가장자리의 술)
  const rugD = smooth(Array.from({ length: 28 }, (_, i) => {
    const t = (i / 28) * Math.PI * 2, w = 1 + 0.02 * Math.sin(5 * t) + 0.012 * Math.sin(9 * t + 1);
    return [f(200 + 124 * w * Math.cos(t)), f(167 + 15.2 * w * Math.sin(t))];
  }));
  let tassels = '', knots = '';
  for (let a = 14; a <= 166; a += 5.2) {
    const t = (a * Math.PI) / 180, x = 200 + 124.6 * Math.cos(t), y = 167 + 15.6 * Math.sin(t);
    tassels += `M${f(x)} ${f(y)}l${f(3.4 * Math.cos(t))} ${f(2.6 * Math.sin(t) + 1.2)}`;
    knots += `<circle cx="${f(x)}" cy="${f(y)}" r=".5"/>`;
  }
  const floor = `<defs>
      ${lg('fl', [[0, '#5f84a6', 0.32], [1, '#5f84a6', 0]], `${U} x1="0" y1="120" x2="0" y2="148"`)}
      ${fur('fur-r', '#977c62', '#b59a7c', '#7a624c')}
      ${rg('rugc', '', [[0, '#6f5844', 0.55], [1, '#6f5844', 0]])}
    </defs>
    <rect x="0" y="120" width="400" height="30" fill="url(#rs-igloo-fl)"/>
    <g fill="url(#rs-igloo-mnd)"><ellipse cx="66" cy="206" rx="70" ry="10"/><ellipse cx="334" cy="219" rx="84" ry="11"/><ellipse cx="200" cy="141" rx="60" ry="6"/><ellipse cx="248" cy="203" rx="50" ry="6"/></g>
    <g fill="url(#rs-igloo-hol)"><ellipse cx="132" cy="214" rx="64" ry="7"/><ellipse cx="302" cy="194" rx="44" ry="5"/><ellipse cx="30" cy="147" rx="40" ry="4.4"/></g>
    ${shadow(47, 135.6, 22, 2.6)}${shadow(135, 135.6, 19, 2.4)}
    ${blk(31, 117.5, 32, 18)}${blk(31, 99.5, 32, 18.2, true)}
    <path d="M36 112.8V107.4Q36 103.4 40 103.4H54Q58 103.4 58 107.4V112.8Z" fill="#6f95b6"/><path d="M36.4 107.6Q36.4 104 40 104H54Q57.6 104 57.6 107.6" stroke="#4f7394" stroke-width=".8" fill="none" opacity=".5"/>
    <path d="M37.6 112.8Q37.6 108.2 42 108.2H52Q56.4 108.2 56.4 112.8Z" fill="url(#rs-igloo-fur-b)"/><path d="M40.6 109.4Q39 111 40.6 112.6" stroke="#5e4535" stroke-width=".6" fill="none"/>
    ${blk(120, 117.5, 30, 18)}${blk(120, 99.5, 30, 18.2)}
    <path d="${rugD}" fill="#4a5f78" opacity=".16" transform="translate(1.4 2.4)"/>
    <path d="${tassels}" stroke="#cdb894" stroke-width=".75" stroke-linecap="round"/>
    <path d="${rugD}" fill="url(#rs-igloo-fur-r)"/>
    <ellipse cx="200" cy="167.2" rx="84" ry="8.6" fill="url(#rs-igloo-rugc)"/>
    <ellipse cx="200" cy="167" rx="101" ry="12" fill="none" stroke="#e4d6bf" stroke-width="3.4"/>
    <ellipse cx="200" cy="167" rx="101" ry="12" fill="none" stroke="#7d6450" stroke-width="1.6" stroke-dasharray="1.4 2.8"/>
    <ellipse cx="200" cy="167" rx="93" ry="10.6" fill="none" stroke="#e4d6bf" stroke-width=".6" opacity=".8"/>
    <path d="${rugD}" fill="none" stroke="#e0d2bb" stroke-width="3.2" opacity=".9"/>
    <path d="${rugD}" fill="none" stroke="#f3eadb" stroke-width="2.6" stroke-dasharray=".55 .9"/>
    <g fill="#8a6f55">${knots}</g>`;

  // 소품(가구 위, 캐릭터 아래): 털가죽 침상, 쿨리크와 얼음 기둥, 수프 그릇, 털을 덮은 얼음 의자, 물범 가죽 방석의 얼음 걸상,
  // 이끼 낀 돌, 시각별 빛(곱하기)
  const props = `
    ${shadow(206, 125.6, 36, 3.4)}${shadow(258, 135.4, 16, 2.2)}${shadow(285, 136.2, 14, 2.2)}${shadow(352, 138.4, 52, 3)}${shadow(125.6, 136.2, 19, 2.4)}
    ${blk(300, 118, 33, 20)}${blk(333, 118, 33, 20, true)}${blk(366, 118, 34, 20)}
    <path d="M304 103.4Q330 100.6 360 101.4Q385 100.8 400 102.2V118.6H304Z" fill="url(#rs-igloo-fur-s)"/>
    <path d="M304 103.4Q330 100.6 360 101.4Q385 100.8 400 102.2V118.6H304Z" fill="url(#rs-igloo-hsh)"/>
    <path d="M304 103.4Q330 100.6 360 101.4Q385 100.8 400 102.2" stroke="#e2cba6" stroke-width="1.2" fill="none" stroke-dasharray=".6 .8"/>
    <rect x="300" y="100" width="6" height="38" rx="1.5" fill="url(#rs-igloo-ice)" stroke="#8fbcda" stroke-width=".5"/><path d="M301.2 101H304.8" stroke="#fff" stroke-width=".7" opacity=".75"/>
    <path d="M352 98.8Q352 93.4 358 93.2H382Q388 93.4 388 98.8Q388 104.6 382 105H358Q352 104.6 352 98.8Z" fill="url(#rs-igloo-fur-p)"/>
    <path d="M357.6 93.6Q354.6 99 357.6 104.6M357.6 96.4Q356.4 99 357.6 101.8" stroke="#c9b99d" stroke-width=".6" fill="none"/>
    <path d="M305 106.6H349.6Q356.4 106.8 356.4 112.4L355.6 114.2L356.6 116L355.4 118L356.2 120H305Z" fill="url(#rs-igloo-fur-b)"/>
    <path d="M305 110.4H355" stroke="#5e4535" stroke-width="1.3"/><path d="M305 107.2H350" stroke="#9c7b5e" stroke-width=".6"/>
    <rect x="300" y="118" width="96" height="7" fill="url(#rs-igloo-fur-sd)"/><path d="M300.4 118.5H395.6" stroke="#dcc29c" stroke-width=".7" opacity=".7"/>
    <path d="M301 125.2H395.6" stroke="#a9875f" stroke-width="2.2" stroke-dasharray=".7 1.1"/>
    ${blk(276, 111.6, 18, 24.4)}${blk(276, 87.4, 18, 24.2, true)}${blk(276, 63.4, 18, 24)}
    <path d="M271 58.2Q272 63.6 285 63.8Q298 63.6 299 58.2Z" fill="#6c7a76"/><path d="M272.6 61Q285 63.4 297.4 61" stroke="#56635f" stroke-width=".6" fill="none"/>
    <ellipse cx="285" cy="58.2" rx="14" ry="2.5" fill="#8e9c97"/><ellipse class="ig-oil" cx="285" cy="58" rx="12.3" ry="1.7"/>
    <path d="M274.6 59.4Q285 60.8 295.4 59.4" stroke="#4d3f26" stroke-width=".9" fill="none"/>
    ${blk(246, 117.4, 24, 18)}${blk(246, 100, 24, 17.6, true)}
    <g class="table-mug ig-bowl">
      <path class="steam s1" d="M255 92.6q-1.4-2 0-4t0-4"/><path class="steam s2" d="M258.8 92.6q-1.4-2 0-4t0-4"/>
      <path d="M249.6 95.2Q250.4 100.4 257 100.4Q263.6 100.4 264.4 95.2Z" fill="#7a5a40"/><path d="M251 97.6Q257 100 263 97.6" stroke="#5e4532" stroke-width=".5" fill="none"/>
      <ellipse cx="257" cy="95.2" rx="7.4" ry="1.5" fill="#a07a58"/><ellipse cx="257" cy="95.3" rx="6.4" ry="1.05" fill="#dfa25c"/>
      <circle cx="254.8" cy="95.1" r=".65" fill="#f5dfc8"/><circle cx="257.6" cy="95.5" r=".5" fill="#f2d2b6"/><circle cx="259.6" cy="95.1" r=".45" fill="#6f9a4c"/>
      <path d="M261.2 95.2L265.6 89.6" stroke="#e9dfc8" stroke-width=".9" stroke-linecap="round"/><ellipse cx="265.9" cy="89.2" rx=".9" ry="1.3" transform="rotate(38 265.9 89.2)" fill="#e9dfc8"/>
    </g>
    ${blk(173, 96, 13, 27, true)}${blk(226, 96, 13, 27)}
    ${blk(181, 78, 50, 15.4)}${blk(181, 93.2, 50, 15)}${blk(185.6, 108, 40.8, 15)}
    <path d="M206 78.6V93.2M193.4 93.4V108M218.6 93.4V108" stroke="#9fc6e0" stroke-width=".6"/>
    <path d="M186 80.4Q186 75.6 191 75.8Q206 74.6 221 75.8Q226 75.6 226 80.4L225.6 85Q206 88.2 186.4 85Z" fill="url(#rs-igloo-fur-p)"/>
    <path d="M186.8 85.2Q206 88.4 225.2 85.2" stroke="#ebe1cf" stroke-width="1.8" stroke-dasharray=".55 .75" fill="none"/>
    <path d="M188.6 76.6Q206 75.2 223.4 76.6" stroke="#fff" stroke-width=".8" fill="none" opacity=".8" stroke-linecap="round"/>
    <path d="M185.4 104.6Q185.6 100.4 190.4 100.2Q206 99 221.6 100.2Q226.6 100.4 226.6 104.6L226.2 111.8Q206 114.6 185.8 111.8Z" fill="url(#rs-igloo-fur-a)"/>
    <path d="M185.6 105.4Q206 107.8 226.4 105.4L226.2 111.8Q206 114.6 185.8 111.8Z" fill="#5a3e28" opacity=".16"/>
    <path d="M186.4 112Q206 114.8 225.6 112" stroke="#b48f69" stroke-width="2.2" stroke-dasharray=".6 .8" fill="none"/>
    <path d="M188.4 101Q206 99.8 223.6 101" stroke="#dcc29c" stroke-width=".9" fill="none" stroke-linecap="round"/>
    ${blk(111.6, 115, 28, 21.2, true)}
    <path d="M109.6 112.6Q109.6 108.6 115.8 108.2Q125.6 107.2 135.4 108.2Q141.6 108.6 141.6 112.6Q141.6 116.4 135.4 116.8H115.8Q109.6 116.4 109.6 112.6Z" fill="url(#rs-igloo-fur-p)"/>
    <path d="M110.4 114.2Q125.6 118 140.8 114.2" stroke="#c9b99d" stroke-width="1" fill="none" opacity=".55"/>
    <path d="M111 115.6Q125.6 118.6 140.2 115.6" stroke="#ebe1cf" stroke-width="1.6" stroke-dasharray=".5 .7" fill="none"/>
    <path d="M114 109.4Q125.6 107.8 137.2 109.4" stroke="#fff" stroke-width=".8" fill="none" opacity=".85" stroke-linecap="round"/>
    <path d="M29.6 98.4H150.4" stroke="#fff" stroke-width=".55" opacity=".55"/><path d="M29.6 95.2H70M110 95.2H150.4" stroke="#fff" stroke-width=".7" opacity=".8"/>
    <path d="M31.4 92Q32 94.6 38.8 94.6Q45.6 94.6 46.2 92Z" fill="#6c7a76"/><ellipse cx="38.8" cy="92" rx="7.4" ry="1.2" fill="#8e9c97"/>
    <path d="M32.8 92.3Q32 86.2 37.6 85Q42.6 84.2 44.8 88.2Q45.8 90.6 45 92.3Z" fill="#8e959d"/><path d="M41 92.3Q44.4 90.4 44.2 86.8Q45.8 89.4 45 92.3Z" fill="#70777f"/>
    <path d="M33.4 88.8Q33.6 85.4 36.4 85.2Q37.6 83.6 39.8 84.2Q42 83.4 43.4 85.6Q45 86.4 44.6 88.4Q42.6 87.2 40.6 88Q38.4 86.8 36.4 88.2Q34.8 87.6 33.4 88.8Z" fill="#6f9a4c"/>
    <g fill="#9cc26a"><circle cx="35.6" cy="86.4" r=".5"/><circle cx="38.4" cy="85.2" r=".5"/><circle cx="41.2" cy="85.6" r=".45"/><circle cx="43.2" cy="86.8" r=".4"/></g>
    <g fill="#557c3c"><circle cx="37" cy="87.4" r=".45"/><circle cx="40.2" cy="87.2" r=".4"/><circle cx="42.8" cy="87.8" r=".35"/></g>
    <g fill="#e0a040"><circle cx="35" cy="90.6" r=".45"/><circle cx="36.2" cy="91.4" r=".3"/></g>
    <g fill="#b267c4"><circle cx="36.8" cy="84.4" r=".75"/><circle cx="41.4" cy="83.6" r=".75"/><circle cx="43.8" cy="85.4" r=".65"/></g><g fill="#f4d7f6"><circle cx="36.8" cy="84.4" r=".25"/><circle cx="41.4" cy="83.6" r=".25"/><circle cx="43.8" cy="85.4" r=".22"/></g>
    <path class="ig-tint" fill-rule="evenodd" d="M0 0H400V230H0Z${PANE}"/>`;

  // 빛(밤 그늘 위): 쿨리크 불꽃 줄과 불빛, 창으로 스미는 오로라 빛, 등잔빛에 반짝이는 눈 결정
  const FL = [277, 281, 285, 289, 293];
  const flames = FL.map((x, i) => `<g class="ig-fl ig-fl${i}" style="animation-delay:-${(i * 0.53).toFixed(2)}s"><path d="M${x} 59.6c-.9-.1-1.5-.8-1.4-1.7.1-1 .8-1.7 1.4-3.2.6 1.5 1.3 2.2 1.4 3.2.1.9-.5 1.6-1.4 1.7z" fill="#ffae45"/>`
    + `<path d="M${x} 59.3c-.45 0-.75-.4-.7-.9.05-.5.4-.9.7-1.7.3.8.65 1.2.7 1.7.05.5-.25.9-.7.9z" fill="#fff4cf"/></g>`).join('');
  const SPARK = [[254, 21], [306, 20], [318, 58.6], [252, 80], [262.6, 48], [313, 36]];
  const glow = `<defs>
      ${rg('halo', '', [[0, '#ffc46e', 0.55], [0.35, '#ffb055', 0.22], [1, '#ffb055', 0]])}
      ${rg('spill', '', [[0, '#62ffba', 0.2], [1, '#62ffba', 0]])}
      ${rg('wick', '', [[0, '#ffe0a0', 0.8], [1, '#ffcf7a', 0]])}
    </defs>
    <g class="ig-spill"><ellipse cx="205" cy="42" rx="64" ry="46" fill="url(#rs-igloo-spill)"/></g>
    <g class="ig-halo"><circle cx="285" cy="55" r="74" fill="url(#rs-igloo-halo)"/></g>
    <ellipse class="ig-wick" cx="285" cy="58.4" rx="14" ry="3.4" fill="url(#rs-igloo-wick)"/>
    <g class="ig-flames">${flames}</g>
    <g class="ig-sparks" fill="#fff6e2">${SPARK.map(([x, y], i) => `<path class="ig-spark" style="animation-delay:-${(i * 0.9).toFixed(1)}s" d="M${x} ${f(y - 1.5)}L${f(x + 0.32)} ${f(y - 0.32)}L${f(x + 1.5)} ${y}L${f(x + 0.32)} ${f(y + 0.32)}L${x} ${f(y + 1.5)}L${f(x - 0.32)} ${f(y + 0.32)}L${f(x - 1.5)} ${y}L${f(x - 0.32)} ${f(y - 0.32)}Z"/>`).join('')}</g>`;

  const css = `
  ${R}[id] { --wall: #d6e7f3; --wall-line: #b9d2e4; --floor: #e6eef6; --floor-line: #d0deea; --wood: #d8edf8; --wood-dark: #a9cbe2; --metal: #6c7a76; --frame: #e8f3fa; --sky: #9ccbea;
    --sheet: #c6a47b; --pillow: #ebe1cf; --blanket: #7a5c45; --blanket-dark: #5e4535; --mug: #8a6648; --lamp: #ffb653; --shade: #6c7a76;
    --rug: #977c62; --rug-line: #e0d2bb; --arm: #d8edf8; --arm-dark: #a9cbe2; --cushion: #959ca3; --laptop: #c9d0db;
    --ig-seam: #a8c6dc; --ig-seamhi: #f1f8fc; --ig-ceil: #a9cbe6; --ig-c1: .42; --ig-c2: .7; --ig-low: #7c9fbe; --ig-low-o: .26;
    --ig-rim: #e9f4fb; }
  ${K}[id] { --wall: #ddd5e9; --wall-line: #c4bad9; --floor: #ece2ea; --floor-line: #d9c9d9; --ig-seam: #b4a8c9; --ig-seamhi: #f7f1f8; --ig-ceil: #ffd9c8; --ig-c1: .45; --ig-c2: .7;
    --ig-low: #8a7cae; --ig-rim: #efe6f0; }
  ${N}[id] { --wall: #eadfd0; --wall-line: #d3c3ae; --floor: #e6dccd; --floor-line: #d2c4b0; --ig-seam: #c6b39b; --ig-seamhi: #fbf4ea; --ig-ceil: #142038; --ig-c1: .5; --ig-c2: .78;
    --ig-low: #3a4664; --ig-low-o: .18; --ig-rim: #efe5d8; }
  ${R} .floor-line, ${R} .rug, ${R} .rug-line, ${R} .book1, ${R} .book2, ${R} .book3, ${R} .book4, ${R} .pot, ${R} .leaf, ${R} rect.wood[x="14"][y="44"],
  ${R} .poster, ${R} .poster-sky, ${R} .hill1, ${R} .hill2, ${R} .frame, ${R} .sky, ${R} .win-bar, ${R} .sun, ${R} .cloud, ${R} .moon, ${R} .moon-cut, ${R} .star,
  ${R} #scene > .table-mug, ${R} rect.wood[x="245"], ${R} rect.wood-dark[x="256"], ${R} rect.wood-dark[x="250"], ${R} .metal, ${R} .shade,
  ${R} .arm, ${R} .arm-dark, ${R} rect.wood-dark[x="179"], ${R} rect.wood-dark[x="229"],
  ${R} rect.wood-dark[x="32"], ${R} rect.wood-dark[x="144"], ${R} rect.wood-dark[x="40"], ${R} rect.wood[x="52"], ${R} rect.wood-dark[x="137"], ${R} rect.wood[x="108"], ${R} rect.wood-dark[x="111"],
  ${R} #scene > .pillow, ${R} #scene > .sheet, ${R} #scene > .blanket, ${R} #scene > .fold, ${R} #scene > rect.wood[x="388"], ${R} #scene > rect.wood[x="300"],
  ${R} #scene > rect.wood-dark[x="300"], ${R} rect.wood-dark[x="389"] { display: none; }
  ${R} rect.wood[x="28"][y="94.5"] { fill: url(#rs-igloo-ice); stroke: #8fbcda; stroke-width: .5px; }
  ${R} #blanketOver .blanket { fill: url(#rs-igloo-fur-bn); } ${R} #blanketOver .fold { stroke: #31262c; stroke-width: 1.3px; }
  ${R} #blanketOver .wood { fill: url(#rs-igloo-ice-n); } ${R} #blanketOver .wood-dark { fill: url(#rs-igloo-fur-sdn); }
  ${R} .ig-k, ${R} .ig-n { display: none; }
  ${K} .ig-k, ${N} .ig-n { display: inline; } ${K} .ig-d, ${N} .ig-d, ${N} .ig-dk { display: none; }
  ${R} .ig-bl { fill: #fff; opacity: .26; } ${R} .ig-bd { fill: #5f86a6; opacity: .07; }
  ${K} .ig-bl { opacity: .22; } ${K} .ig-bd { fill: #7a6aa0; } ${N} .ig-bl { fill: #fffaf0; opacity: .2; } ${N} .ig-bd { fill: #6a5640; opacity: .07; }
  ${R} .ig-seam { stroke: var(--ig-seam); stroke-width: .75px; fill: none; stroke-linecap: round; } ${R} .ig-seam-hi { stroke: var(--ig-seamhi); stroke-width: .55px; fill: none; stroke-linecap: round; }
  ${R} .ig-c0 { stop-color: var(--ig-ceil); stop-opacity: 0; } ${R} .ig-c1 { stop-color: var(--ig-ceil); stop-opacity: var(--ig-c1); } ${R} .ig-c2 { stop-color: var(--ig-ceil); stop-opacity: var(--ig-c2); }
  ${R} .ig-l0 { stop-color: var(--ig-low); stop-opacity: 0; } ${R} .ig-l1 { stop-color: var(--ig-low); stop-opacity: var(--ig-low-o); }
  ${R} .ig-rim { fill: var(--ig-rim); stroke: #b4d0e3; stroke-width: .6px; }
  ${R} .ig-ridge { fill: #b9d1e4; } ${K} .ig-ridge { fill: #9e8cb8; } ${N} .ig-ridge { fill: #1d3253; }
  ${R} .ig-ridge-hi { stroke: #f2f8fc; } ${K} .ig-ridge-hi { stroke: #f6c6b6; } ${N} .ig-ridge-hi { stroke: #3d6a72; }
  ${R} .ig-snow { fill: #f3f8fc; } ${K} .ig-snow { fill: #f2d6dc; } ${N} .ig-snow { fill: #2c4868; }
  ${R} .ig-sas { stroke: #cddff0; } ${K} .ig-sas { stroke: #d6b3c8; } ${N} .ig-sas { stroke: #3e6a7a; }
  ${R} .ig-inuk { fill: #7c8691; } ${K} .ig-inuk { fill: #574b66; } ${N} .ig-inuk { fill: #0e1a30; }
  ${R} .ig-frost { opacity: 1; } ${N} .ig-frost { opacity: .32; } ${R} .ig-glint { opacity: .3; } ${N} .ig-glint { opacity: .12; }
  ${R} .ig-oil { fill: #b98a3c; } ${N} .ig-oil { fill: #e0a24a; }
  ${R} .ig-bowl .steam { stroke: #f6fafc; }
  ${R} .ig-tint { display: none; mix-blend-mode: multiply; pointer-events: none; }
  ${K} .ig-tint { display: inline; fill: url(#rs-igloo-tk); } ${N} .ig-tint { display: inline; fill: url(#rs-igloo-tn); } ${Z} .ig-tint { fill: url(#rs-igloo-tz); }
  ${R} #lampGlow { opacity: .2; } ${K} #lampGlow { opacity: .7; } ${N} #lampGlow { opacity: .95; } ${Z} #lampGlow { opacity: .4; }
  ${R} .ig-halo, ${R} .ig-spill, ${R} .ig-sparks, ${R} .ig-wick { display: none; }
  ${K} .ig-halo { display: inline; opacity: .55; } ${N} .ig-halo, ${N} .ig-spill, ${N} .ig-sparks, ${N} .ig-wick { display: inline; } ${Z} .ig-halo { opacity: .5; } ${Z} .ig-spill { opacity: .55; } ${Z} .ig-sparks { display: none; }
  ${R} .ig-fl { transform-box: fill-box; transform-origin: 50% 100%; animation: rs-igloo-flick 2.2s ease-in-out infinite; }
  ${R} .ig-fl0, ${R} .ig-fl4 { display: none; } ${R} .ig-flames { scale: 1 .8; transform-origin: 285px 59.6px; }
  ${K} .ig-fl0, ${K} .ig-fl4, ${N} .ig-fl0, ${N} .ig-fl4 { display: inline; } ${K} .ig-flames { scale: 1 .92; } ${N} .ig-flames { scale: 1 1.12; }
  ${Z} .ig-fl0, ${Z} .ig-fl2, ${Z} .ig-fl4 { display: none; } ${Z} .ig-flames { scale: .9 .75; } ${Z} .ig-fl { animation-duration: 3.4s; }
  ${R} .ig-cur { animation: rs-igloo-drift 17s ease-in-out infinite alternate; } ${R} .ig-b { animation-duration: 23s; animation-direction: alternate-reverse; }
  ${R} .ig-rays { animation: rs-igloo-rays 9s linear infinite; } ${R} .ig-b .ig-rays { animation-duration: 13s; }
  ${R} .ig-a { animation-name: rs-igloo-drift, rs-igloo-pulse; animation-duration: 17s, 6s; animation-timing-function: ease-in-out; animation-iteration-count: infinite; animation-direction: alternate; }
  ${Z} .ig-cur, ${Z} .ig-rays { animation-duration: 30s; }
  ${R} .ig-tw { animation: rs-igloo-tw 3.6s ease-in-out infinite; } ${R} .ig-spark { animation: rs-igloo-tw 4.2s ease-in-out infinite; }
  ${R} .ig-flakes circle { animation: rs-igloo-fall 9s linear infinite; }
  @keyframes rs-igloo-flick { 0%, 100% { transform: scale(1, 1); opacity: 1; } 30% { transform: scale(.86, 1.12); opacity: .9; } 55% { transform: scale(1.08, .9); } 80% { transform: scale(.94, 1.05); opacity: .95; } }
  @keyframes rs-igloo-drift { from { transform: translateX(-2.6px); } to { transform: translateX(2.6px); } }
  @keyframes rs-igloo-pulse { from { opacity: .78; } to { opacity: 1; } }
  @keyframes rs-igloo-rays { to { stroke-dashoffset: -21; } }
  @keyframes rs-igloo-tw { 0%, 100% { opacity: .95; } 50% { opacity: .2; } }
  @keyframes rs-igloo-fall { 0% { transform: translate(0, 0); opacity: 0; } 10% { opacity: .9; } 90% { opacity: .9; } 100% { transform: translate(-4px, 50px); opacity: 0; } }`;

  // 시각별 빛(곱하기): 해질녘은 창빛이 고르게 번지는 분홍, 밤은 등잔 둘레만 따뜻하고 멀수록 푸르게 가라앉는다
  const tints = `<defs>
    <radialGradient id="rs-igloo-tk" ${U} cx="205" cy="40" r="300">${stops([[0, '#fff6ee'], [0.5, '#f2e3ea'], [1, '#d6c4dc']])}</radialGradient>
    <radialGradient id="rs-igloo-tn" ${U} cx="285" cy="58" r="300">${stops([[0, '#fff3df'], [0.14, '#ffe2bd'], [0.42, '#c7b8b8'], [0.75, '#7f89a8'], [1, '#5c678a']])}</radialGradient>
    <radialGradient id="rs-igloo-tz" ${U} cx="285" cy="58" r="300">${stops([[0, '#f4dcc0'], [0.1, '#dcc4ae'], [0.35, '#a3a5b8'], [1, '#6a7393']])}</radialGradient></defs>`;

  (window.MT_ROOMS = window.MT_ROOMS || {})['igloo'] = { css, wall, view, floor, props: tints + props, glow };
})();
