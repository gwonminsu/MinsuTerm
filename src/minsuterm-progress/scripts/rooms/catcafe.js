'use strict';
// 방 스타일: 고양이 카페 — 가구마다 고양이가 올라가 있는 분홍 벽지의 작은 카페 (MinsuTerm 진행도, 꾸미기 → 진행도 → 방 스타일)
// 낮엔 OPEN 팻말을 걸고, 창턱의 치즈 고양이가 배를 드러내고 햇볕을 쬐며 바닥 햇살 자리에 그 그림자가 진다.
// 고양이들은 깨어 있다(캣타워 위 검은 고양이는 꼬리를 살랑, 상자 속 턱시도는 고개를 내밀고, 아기 고양이는 털실을 친다).
// 해질녘엔 창턱 고양이가 앉아서 노을을 바라보고 꼬마전구와 고양이 스탠드를 켠다.
// 밤엔 팻말을 CLOSED로 뒤집고 고양이들이 모두 몸을 동그랗게 말고 잠든다. 잘 때는 꼬마전구를 끄고 스탠드만 낮게 켠다.
(() => {
  const R = '#room[data-room="catcafe"]';
  const K = `${R}.sky-dusk`, N = `${R}.sky-night`, Z = `${R}.night`;
  const f = (v) => +v.toFixed(2);
  const stops = (st) => st.map(([o, c, op]) => `<stop offset="${o}" stop-color="${c}"${op == null ? '' : ` stop-opacity="${op}"`}/>`).join('');
  const lg = (id, st, a = 'x2="0" y2="1"') => `<linearGradient id="rs-catcafe-${id}" ${a}>${stops(st)}</linearGradient>`;
  const rg = (id, a, st) => `<radialGradient id="rs-catcafe-${id}" ${a}>${stops(st)}</radialGradient>`;
  const U = 'gradientUnits="userSpaceOnUse"';

  // 고양이 털색: b 몸, d 그늘, t 줄무늬, w 흰 가슴·주둥이·발, e 귓속, eye 눈, n 코, lid 감은 눈
  const C = {
    blk: { b: '#38333b', d: '#25212a', e: '#7c5a66', eye: '#d9d46e', n: '#8a6472', lid: '#9a909c' },
    org: { b: '#f2a560', d: '#d6803f', t: '#d6803f', w: '#fdf1e4', e: '#f4a9a4', eye: '#3a2a22', n: '#e07f86', lid: '#7a4a2c' },
    wht: { b: '#fdfaf6', d: '#e4dbd2', e: '#f6b9bd', eye: '#4a3a34', n: '#ef9aa4', lid: '#a08c82' },
    gry: { b: '#a5a4ad', d: '#83828c', t: '#86858f', w: '#eeecf0', e: '#e7a9ae', eye: '#3c3b2c', n: '#d98a96', lid: '#55535e' },
    tux: { b: '#302c33', d: '#1f1c22', w: '#f7f4ef', e: '#7c5a66', eye: '#cfe07a', n: '#e39aa6', lid: '#9a909c' },
    cal: { b: '#fdf8f2', d: '#e6ddd2', e: '#f4b4b8', eye: '#3a2a22', n: '#ef9aa4', lid: '#9c8a80', p1: '#eb9a4e', p2: '#3d3638' },
  };
  // 얼굴(정면): (x, y) 가운데, 반지름 r. open이면 눈을 뜨고 깜빡인다
  const head = (x, y, r, c, open, rot = 0) => {
    const ear = (s) => `<path d="M${f(x + s * r * 0.95)} ${f(y - r * 0.15)}L${f(x + s * r * 0.82)} ${f(y - r * 1.45)}L${f(x + s * r * 0.12)} ${f(y - r * 0.9)}Z" fill="${c.b}"/>`
      + `<path d="M${f(x + s * r * 0.74)} ${f(y - r * 0.45)}L${f(x + s * r * 0.72)} ${f(y - r * 1.12)}L${f(x + s * r * 0.34)} ${f(y - r * 0.82)}Z" fill="${c.e}"/>`;
    const ex = r * 0.42, ey = y - r * 0.02;
    let s = ear(-1) + ear(1) + `<ellipse cx="${x}" cy="${y}" rx="${f(r * 1.1)}" ry="${r}" fill="${c.b}"/>`;
    if (c.p2) s += `<path d="M${f(x - r * 1.05)} ${f(y - r * 0.2)}Q${f(x - r * 0.9)} ${f(y - r * 0.95)} ${f(x - r * 0.1)} ${f(y - r * 0.98)}Q${f(x - r * 0.2)} ${f(y - r * 0.3)} ${f(x - r * 1.05)} ${f(y - r * 0.2)}Z" fill="${c.p2}"/>`;
    if (c.t) s += `<path d="M${f(x - r * 0.32)} ${f(y - r * 0.94)}l${f(r * 0.1)} ${f(r * 0.38)}M${x} ${f(y - r)}v${f(r * 0.4)}M${f(x + r * 0.32)} ${f(y - r * 0.94)}l${f(-r * 0.1)} ${f(r * 0.38)}" stroke="${c.t}" stroke-width="${f(r * 0.15)}" stroke-linecap="round"/>`;
    if (c.w) s += `<ellipse cx="${x}" cy="${f(y + r * 0.45)}" rx="${f(r * 0.6)}" ry="${f(r * 0.46)}" fill="${c.w}"/>`;
    s += open
      ? `<g class="cc-eyes"><ellipse cx="${f(x - ex)}" cy="${f(ey)}" rx="${f(r * 0.17)}" ry="${f(r * 0.25)}" fill="${c.eye}"/><ellipse cx="${f(x + ex)}" cy="${f(ey)}" rx="${f(r * 0.17)}" ry="${f(r * 0.25)}" fill="${c.eye}"/></g>`
      : `<path d="M${f(x - ex - r * 0.22)} ${f(ey)}q${f(r * 0.22)} ${f(r * 0.2)} ${f(r * 0.44)} 0M${f(x + ex - r * 0.22)} ${f(ey)}q${f(r * 0.22)} ${f(r * 0.2)} ${f(r * 0.44)} 0" stroke="${c.lid}" stroke-width="${f(r * 0.13)}" fill="none" stroke-linecap="round"/>`;
    s += `<path d="M${f(x - r * 0.13)} ${f(y + r * 0.22)}h${f(r * 0.26)}l${f(-r * 0.13)} ${f(r * 0.16)}z" fill="${c.n}"/>`;
    return rot ? `<g transform="rotate(${rot} ${x} ${y})">${s}</g>` : s;
  };
  const tailS = (d, c, w, cls = '') => `<path${cls ? ` class="${cls}"` : ''} d="${d}" stroke="${c.d}" stroke-width="${f(w + 0.5)}" stroke-linecap="round" fill="none"/><path${cls ? ` class="${cls}"` : ''} d="${d}" stroke="${c.b}" stroke-width="${w}" stroke-linecap="round" fill="none"/>`;
  const at = (x, y, k, body, flip) => `<g transform="translate(${x} ${y}) scale(${flip ? -k : k} ${k})">${body}</g>`;
  // 식빵 자세(옆모습, 오른쪽을 본다)
  const loaf = (c, open) => `<path d="M-8 0C-8.6-4.8-6-7.4-1.4-7.4H1.6C4.6-7.4 6.2-5.6 6.2-2.8V0Z" fill="${c.b}"/>`
    + `<path d="M-8 0C-8.2-1.4-8.1-2.4-7.8-3.2C-4-2 1-2 6.2-2.8V0Z" fill="${c.d}" opacity=".35"/>`
    + (c.t ? `<path d="M-5.2-6.6q.7 1.4.3 2.8M-2.6-7.2q.7 1.6.3 3M0-7.3q.6 1.4.2 2.8" stroke="${c.t}" stroke-width=".7" stroke-linecap="round" fill="none"/>` : '')
    + `<ellipse cx="3.4" cy="-.55" rx="1.25" ry=".62" fill="${c.w || c.b}"/><ellipse cx="5.3" cy="-.55" rx="1.15" ry=".62" fill="${c.w || c.b}"/>`
    + tailS('M-7.6-.9Q-3.2.1 1.2-.9', c, 1.7) + head(5.2, -6.9, 3.3, c, open);
  // 몸을 동그랗게 말고 자는 자세
  const curl = (c) => `<g class="cc-br"><path d="M-7.4-1C-8.6-5.6-4.6-8-.4-7.8C4-7.6 7.4-5.6 7.2-2.2C7.1-.9 6.2 0 4.8 0H-5.6C-6.6 0-7.2-.4-7.4-1Z" fill="${c.b}"/>`
    + `<path d="M-7.4-1C-7.6-2-7.6-2.8-7.3-3.6C-3-2.2 2-2.4 7.1-3C7.3-1 6.3 0 4.8 0H-5.6C-6.6 0-7.2-.4-7.4-1Z" fill="${c.d}" opacity=".3"/>`
    + (c.t ? `<path d="M-5-7q.8 1.6.2 3.2M-2-7.7q.7 1.7.1 3.4M1-7.7q.6 1.6 0 3.2" stroke="${c.t}" stroke-width=".7" stroke-linecap="round" fill="none"/>` : '')
    + (c.p1 ? `<path d="M-6.6-4.6Q-5.4-7.4-1.8-7.6Q-1-5.6-3-3.8Q-5-3-6.6-4.6Z" fill="${c.p1}"/><path d="M1.6-7.6Q4.4-7.2 5.6-5.4Q3.4-4.6 1.6-7.6Z" fill="${c.p2}"/>` : '')
    + tailS('M6.6-.8C2.4.2-3 .2-7-1.2', c, 1.6) + head(3.8, -3.3, 2.9, c, false, -10) + '</g>';
  // 앉은 자세(정면). tcls는 꼬리 움직임
  const sit = (c, open, tcls = '') => tailS('M3.4-.8C7-1 8.4-3 7.6-6.2', c, 1.6, tcls)
    + `<path d="M-4.6 0C-5-4.4-3.6-8.4-2.2-10.2H2.2C3.6-8.4 5-4.4 4.6 0Z" fill="${c.b}"/>`
    + `<path d="M2.2-10.2C3.6-8.4 5-4.4 4.6 0H2.6C3.2-3.6 2.8-7.6 1.4-10.2Z" fill="${c.d}" opacity=".35"/>`
    + (c.p1 ? `<path d="M-4.6 0C-5-3-4.6-5.4-3.6-7Q-1.4-5-2 0Z" fill="${c.p1}"/>` : '')
    + (c.w ? `<ellipse cx="0" cy="-6.4" rx="1.9" ry="2.8" fill="${c.w}"/>` : '')
    + `<path d="M-1.5-4.4V-.6M1.5-4.4V-.6" stroke="${c.d}" stroke-width=".45" opacity=".55"/>`
    + `<ellipse cx="-1.6" cy="-.5" rx="1.3" ry=".7" fill="${c.w || c.b}"/><ellipse cx="1.6" cy="-.5" rx="1.3" ry=".7" fill="${c.w || c.b}"/>`
    + head(0, -12.4, 3.7, c, open);
  // 옆으로 길게 누워 햇볕 쬐기(머리는 오른쪽, 눈은 감았다)
  const sprawl = (c, noTail) => (noTail ? '' : tailS('M-9.4-2.6Q-13.4-3.6-15.2-1.2', c, 1.5))
    + `<path d="M-6.4-1.6L-10.4-.4M-4.8-1.2L-8.6.1" stroke="${c.b}" stroke-width="1.7" stroke-linecap="round"/>`
    + `<ellipse cx="-.4" cy="-3.3" rx="9.8" ry="3.4" fill="${c.b}"/>`
    + `<path d="M-7.6-1.4Q0 .6 7.4-1.6" stroke="${c.w || c.d}" stroke-width="1.5" opacity="${c.w ? 0.9 : 0.4}" stroke-linecap="round" fill="none"/>`
    + (c.t ? `<path d="M-6.4-6.4q.5 1.3.1 2.4M-3.4-6.7q.5 1.4.1 2.6M-.4-6.7q.5 1.4.1 2.6M2.6-6.4q.4 1.2 0 2.3" stroke="${c.t}" stroke-width=".7" stroke-linecap="round" fill="none"/>` : '')
    + `<path d="M6-2.4L11-1.4M5.2-1.6L10.2-.4" stroke="${c.b}" stroke-width="1.6" stroke-linecap="round"/><circle cx="11.2" cy="-1.4" r=".8" fill="${c.w || c.b}"/><circle cx="10.4" cy="-.4" r=".8" fill="${c.w || c.b}"/>`
    + head(9.4, -5.4, 3.2, c, false, -16);
  // 뒷모습으로 앉아 창밖 보기
  const back = (c) => tailS('M3.8-.6C7.4-.2 9.8-1.2 9.4-3.6', c, 1.6, 'cc-twitch')
    + `<path d="M-4.8 0C-5.2-4.4-3.8-8.6-2.4-10.4H2.4C3.8-8.6 5.2-4.4 4.8 0Z" fill="${c.b}"/>`
    + `<path d="M-3.8-3.4q3.8 1.1 7.6 0M-3.9-6.2q3.9 1 7.8 0M-2.9-8.8q2.9.8 5.8 0" stroke="${c.t || c.d}" stroke-width=".7" fill="none" stroke-linecap="round"/>`
    + `<path d="M-3.7-12.4L-3.4-17.4L-.9-15.2ZM3.7-12.4L3.4-17.4L.9-15.2Z" fill="${c.b}"/><ellipse cx="0" cy="-12.6" rx="4" ry="3.6" fill="${c.b}"/>`
    + `<path d="M-1.4-15.4q.4 1.2.1 2.2M0-15.9v2.4M1.4-15.4q-.4 1.2-.1 2.2" stroke="${c.t || c.d}" stroke-width=".55" stroke-linecap="round" fill="none"/>`;
  const PAW = '<ellipse cy="1" rx="1.7" ry="1.35"/><circle cx="-1.9" cy="-1" r=".62"/><circle cx="-.7" cy="-2" r=".62"/><circle cx=".7" cy="-2" r=".62"/><circle cx="1.9" cy="-1" r=".62"/>';

  // 벽: 발자국 무늬 벽지, 민트 징두리 판벽, 꼬마전구, 벽걸이 캣 스텝(선반·숨숨집·폼폼), 고양이 초상화, 메뉴 칠판, OPEN/CLOSED 팻말, 걸이 화분(접란)
  const BULB = ['#fff1c9', '#ffc4cf', '#c8f0dc', '#ffd48a'];
  const ANCH = [0, 58, 124, 200, 276, 342, 400];
  let wire = '', bulbs = [];
  for (let i = 0; i < ANCH.length - 1; i++) {
    const x0 = ANCH[i], x1 = ANCH[i + 1], cx = (x0 + x1) / 2;
    wire += `M${x0} 2.6Q${cx} 14.6 ${x1} 2.6`;
    for (const t of [0.2, 0.4, 0.6, 0.8]) bulbs.push([f((1 - t) ** 2 * x0 + 2 * t * (1 - t) * cx + t * t * x1), f(2.6 + 2 * t * (1 - t) * 12 + 0.9)]);
  }
  const bulbSvg = bulbs.map(([x, y], i) => `<rect x="${f(x - 0.45)}" y="${f(y - 1.4)}" width=".9" height=".8" fill="#6f6a6a"/><ellipse class="cc-bulb" cx="${x}" cy="${f(y + 0.2)}" rx=".8" ry="1.05" fill="${BULB[i % 4]}"/>`).join('');
  const wall = `<defs>
      <pattern id="rs-catcafe-paw" width="30" height="26" patternUnits="userSpaceOnUse"><g fill="#efc6be"><g transform="translate(7 7) rotate(-14)">${PAW}</g><g transform="translate(22 20) rotate(12)">${PAW}</g></g></pattern>
      <pattern id="rs-catcafe-bead" width="5" height="10" patternUnits="userSpaceOnUse"><rect width="5" height="10" fill="#d2e9db"/><rect x="4.2" width=".8" height="10" fill="#b9d6c5"/><rect x="3.8" width=".4" height="10" fill="#e8f5ed"/></pattern>
      <pattern id="rs-catcafe-sisal" width="4" height="1.3" patternUnits="userSpaceOnUse"><rect width="4" height="1.3" fill="#dcc29a"/><path d="M0 1.1H4" stroke="#b69868" stroke-width=".45"/><path d="M0 .3Q2 .7 4 .3" stroke="#ecd9b6" stroke-width=".3" fill="none"/></pattern>
      ${lg('ao', [[0, '#7a4a3a', 0.12], [1, '#7a4a3a', 0]])}
    </defs>
    <rect x="0" y="0" width="400" height="82" fill="url(#rs-catcafe-paw)"/>
    <rect x="0" y="84.6" width="400" height="31.4" fill="url(#rs-catcafe-bead)"/>
    <rect x="0" y="80.8" width="400" height="3.8" rx=".6" fill="#fffaf4"/><rect x="0" y="80.8" width="400" height=".7" fill="#fff"/><rect x="0" y="84.6" width="400" height="2.4" fill="url(#rs-catcafe-ao)"/>
    <rect x="0" y="0" width="400" height="7" fill="url(#rs-catcafe-ao)"/>
    <path d="${wire}" stroke="#6f6a6a" stroke-width=".4" fill="none"/>${ANCH.map((x) => `<circle cx="${x}" cy="2.6" r=".7" fill="#8a7f7a"/>`).join('')}${bulbSvg}
    <g fill="#d9ad78"><path d="M12 32.6h2.4l-2.4 4.2z"/><path d="M38 32.6h-2.4l2.4 4.2z"/><path d="M44 48.6h2.4l-2.4 4.2z"/><path d="M68 48.6h-2.4l2.4 4.2z"/><path d="M14 66.6h2.4l-2.4 4.2z"/><path d="M40 66.6h-2.4l2.4 4.2z"/></g>
    ${[[8, 30, 34], [40, 46, 32], [10, 64, 34]].map(([x, y, w]) => `<rect x="${x}" y="${f(y + 2.2)}" width="${w}" height="1.2" fill="#7a4a3a" opacity=".12"/><rect x="${x}" y="${y}" width="${w}" height="2.8" rx=".7" fill="#e6c08e"/><rect x="${x}" y="${f(y + 1.9)}" width="${w}" height=".9" rx=".4" fill="#c99d68"/><rect x="${f(x + 0.6)}" y="${f(y + 0.3)}" width="${w - 1.2}" height=".5" fill="#fff" opacity=".4"/>`).join('')}
    <rect x="44" y="31.6" width="22" height="14.4" rx="1.6" fill="#ecd3ad"/><rect x="44" y="31.6" width="22" height="1.6" rx=".8" fill="#f6e4c8"/><rect x="62.6" y="32.4" width="2.6" height="13.2" fill="#d4b58a" opacity=".6"/>
    <circle cx="54.4" cy="39.4" r="3.7" fill="#6a4a36"/><path d="M51.2 37.8a3.7 3.7 0 0 1 6.4 0" stroke="#4e3527" stroke-width=".8" fill="none"/>
    <path d="M55 42.2Q57.4 45.6 56.6 50Q56 53.4 58.2 54.6" stroke="#9a7a60" stroke-width="1.8" stroke-linecap="round" fill="none"/><path d="M55 42.2Q57.4 45.6 56.6 50Q56 53.4 58.2 54.6" stroke="#5e4535" stroke-width="1.9" stroke-dasharray=".7 1.4" stroke-dashoffset="-.6" fill="none"/>
    <path d="M68.6 48.8V57.4" stroke="#9a8a84" stroke-width=".35"/><g class="cc-pom"><circle cx="68.6" cy="59.2" r="2" fill="#f49ab0"/><circle cx="68" cy="58.6" r=".6" fill="#fff" opacity=".5"/></g>
    <path d="M13.6 64Q13.6 60.4 17 60.4H31Q34.4 60.4 34.4 64Z" fill="#f6b8c4"/><path d="M15 61.8Q24 60.4 33 61.8" stroke="#fde0e6" stroke-width=".7" fill="none"/>
    <g transform="translate(29 62.6)"><ellipse cx="0" cy="-1" rx="2.4" ry="1.3" fill="#a7a6ae"/><circle cx="2" cy="-1.6" r=".8" fill="#a7a6ae"/><circle cx="2.6" cy="-1.3" r=".2" fill="#333"/><path d="M-2.2-.8q-2 .8-3.4-.4" stroke="#f08a9e" stroke-width=".45" fill="none"/></g>
    <g><circle cx="93.5" cy="19.8" r=".8" fill="#9a7a5a"/><path d="M86 23.2L93.5 20.4L101 23.2" stroke="#9a7a5a" stroke-width=".4" fill="none"/>
      <rect x="80" y="23" width="27" height="30" rx="1" fill="#d9b48a"/><rect x="81.6" y="24.6" width="23.8" height="26.8" fill="#fbeee6"/><rect x="83.4" y="26.4" width="20.2" height="23.2" fill="#cfe3f2"/>
      <rect x="83.4" y="43.6" width="20.2" height="6" fill="#e9c7cf"/>${at(93.5, 47.6, 0.84, sit(C.org, true))}
      <path d="M90.6 37.4l2.9.9 2.9-.9-.2 1.8-2.7-.6-2.7.6z" fill="#d9475e"/>
      <rect x="80" y="23" width="27" height="1" fill="#fff" opacity=".3"/></g>
    <g><circle cx="136" cy="18.4" r=".8" fill="#9a7a5a"/><path d="M125 22.2L136 19L147 22.2" stroke="#9a7a5a" stroke-width=".4" fill="none"/>
      <rect x="117" y="22" width="38" height="27" rx="1.2" fill="#b98d5e"/><rect x="119" y="24" width="34" height="23" fill="#34423c"/><rect x="119" y="24" width="34" height="23" fill="#fff" opacity=".04"/>
      <text x="136" y="29.6" text-anchor="middle" font-family="system-ui, sans-serif" font-size="4.2" font-weight="700" letter-spacing=".5" fill="#f3f6f1">MENU</text>
      <g stroke="#eef2ec" stroke-linecap="round" fill="none" opacity=".82"><path d="M129 31.2h14" stroke-width=".35"/>
        <path d="M121.8 34.6h8.4M121.8 38h6.6M121.8 41.4h9.2" stroke-width=".7"/><path d="M131.6 34.6h8M129.8 38h9.8M132.4 41.4h7.4" stroke-width=".4" stroke-dasharray=".2 .9"/><path d="M141.2 34.6h2.6M141.2 38h2.6M141.2 41.4h2.6" stroke-width=".7"/>
        <path d="M145.8 36.4h4.4v2.6q0 1.8-2.2 1.8t-2.2-1.8zM150.2 37.2q1.4 0 1.4 1t-1.4 1M147 35.2q-.4-.8 0-1.6M149 35.2q-.4-.8 0-1.6" stroke-width=".45"/>
        <path d="M145 45.2q0-2.4 2.6-2.4t2.6 2.4M145 43.4l.3-1.6 1 .9M150.2 43.4l-.3-1.6-1 .9" stroke-width=".45"/><path d="M121.6 44.6h18" stroke-width=".3" stroke-dasharray=".6 .8"/></g>
      <rect x="117" y="46.6" width="38" height="2.4" rx=".6" fill="#a47a4e"/><rect x="138" y="45.6" width="3.4" height="1.2" rx=".4" fill="#f3f6f1" opacity=".9"/></g>
    <g><circle cx="261" cy="14.6" r=".8" fill="#9a7a5a"/><path d="M252.4 22.6L261 15.2L269.6 22.6" stroke="#9a7a5a" stroke-width=".4" fill="none"/>
      <path d="M250.6 22.4L251.8 18.2L255.6 21.8ZM271.4 22.4L270.2 18.2L266.4 21.8Z" class="cc-sign"/>
      <rect x="249" y="21.6" width="24" height="13.4" rx="2" class="cc-sign"/><rect x="249" y="21.6" width="24" height="13.4" rx="2" fill="none" stroke="#c49a6c" stroke-width=".7"/>
      <g class="cc-dk"><text x="261" y="30.4" text-anchor="middle" font-family="system-ui, sans-serif" font-size="5.6" font-weight="800" letter-spacing=".3" fill="#3f9a6e">OPEN</text><circle cx="261" cy="32.9" r=".55" fill="#f08aa0"/></g>
      <g class="cc-n"><text x="261" y="30" text-anchor="middle" font-family="system-ui, sans-serif" font-size="4.5" font-weight="800" letter-spacing=".2" fill="#ff9d8e">CLOSED</text><path d="M258.6 32.6q.8.6 1.6 0M261.8 32.6q.8.6 1.6 0" stroke="#d7c9cf" stroke-width=".4" fill="none" stroke-linecap="round"/></g></g>
    <g><path d="M322 0V22M322 22L315.8 30.6M322 22L322 30.6M322 22L328.2 30.6" stroke="#efe4d2" stroke-width=".55"/><circle cx="322" cy="22" r="1" fill="#e6d8c2"/>
      <path d="M318.4 26.2h7.2M316.6 28.6h10.8" stroke="#e6d8c2" stroke-width=".5" stroke-dasharray=".7 .5"/>
      <g fill="none" stroke-linecap="round"><path d="M322 31Q312 24 307.4 36.4M322 31Q316 29 312.6 40.2M322 31Q330 25 335.4 35.8M322 31Q328 30 331 41M322 31Q320 24 317.4 22.4M322 31Q325 24 327.6 23.4M322 31Q318.6 34 318 44" stroke="#6aa95a" stroke-width="1.05"/>
        <path d="M322 31Q312 24 307.4 36.4M322 31Q330 25 335.4 35.8M322 31Q318.6 34 318 44" stroke="#eaf3cf" stroke-width=".35"/><path d="M331 41Q333 46 333.4 52" stroke="#8ab06a" stroke-width=".45"/>
        <path d="M333.4 52l-2-1.4M333.4 52l2.2-1M333.4 52l-.6-2.4M333.4 52l1.2-2.2" stroke="#6aa95a" stroke-width=".7"/></g>
      <path d="M315.6 30.4H328.4L327.2 36.6Q326.6 38.6 324.4 38.6H319.6Q317.4 38.6 316.8 36.6Z" fill="#fbf7f1"/><rect x="315.2" y="30" width="13.6" height="1.6" rx=".6" fill="#ece4d8"/><path d="M317 33.4h10" stroke="#f2b6c2" stroke-width=".8"/></g>`;

  // 창: 하늘과 나무(낮엔 해·뭉게구름·가지 위 참새, 해질녘 노을, 밤엔 달과 별, 건너편 집 창에 불)
  const view = `<defs>
      <clipPath id="rs-catcafe-win"><rect x="171" y="15" width="68" height="48" rx="1.5"/></clipPath>
      ${lg('sd', [[0, '#8fcdf2'], [1, '#dff2fb']], `${U} x1="0" y1="15" x2="0" y2="58"`)}
      ${lg('sk', [[0, '#7b6fb0'], [0.45, '#f39a8e'], [1, '#ffd99a']], `${U} x1="0" y1="15" x2="0" y2="58"`)}
      ${lg('sn', [[0, '#141d42'], [1, '#2e3d6e']], `${U} x1="0" y1="15" x2="0" y2="58"`)}
      ${rg('sun', '', [[0, '#fffbe6', 1], [0.35, '#fff3c0', 0.55], [1, '#fff3c0', 0]])}${rg('sunk', '', [[0, '#ffe8b0', 1], [0.4, '#ffae78', 0.5], [1, '#ff9070', 0]])}
    </defs>
    <g clip-path="url(#rs-catcafe-win)">
      <rect class="cc-d" x="170" y="14" width="70" height="50" fill="url(#rs-catcafe-sd)"/><rect class="cc-k" x="170" y="14" width="70" height="50" fill="url(#rs-catcafe-sk)"/><rect class="cc-n" x="170" y="14" width="70" height="50" fill="url(#rs-catcafe-sn)"/>
      <g class="cc-d"><circle cx="228" cy="25" r="12" fill="url(#rs-catcafe-sun)"/><circle cx="228" cy="25" r="4.2" fill="#fff8d8"/>
        <path class="cc-cloud" d="M177 31.4a2.6 2.6 0 0 1 2.8-2.4 3.6 3.6 0 0 1 6.8.6 2.2 2.2 0 0 1 .8 4.2h-9.2a1.6 1.6 0 0 1-1.2-2.4z" fill="#fff" opacity=".95"/>
        <path class="cc-cloud c2" d="M205 22.6a1.8 1.8 0 0 1 2-1.6 2.6 2.6 0 0 1 4.8.4 1.5 1.5 0 0 1 .5 3h-6.6a1.1 1.1 0 0 1-.7-1.8z" fill="#fff" opacity=".85"/></g>
      <g class="cc-k"><circle cx="224" cy="47" r="15" fill="url(#rs-catcafe-sunk)"/><circle cx="224" cy="47" r="4.4" fill="#ffe6b0"/>
        <path d="M178 26.6h14M181 28.4h8M209 22.4h12M212 24h7" stroke="#ffc6b0" stroke-width="1.1" stroke-linecap="round" opacity=".8"/></g>
      <g class="cc-n"><path d="M229 20.4a5 5 0 1 0 4 8.4a4 4 0 1 1-4-8.4z" fill="#fbf1c8"/>
        <g fill="#fff">${[[178, 21], [186, 26.4], [194, 19.4], [202, 24.6], [214, 20.2], [219, 30], [236, 34], [190, 32]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 3 ? 0.35 : 0.5}"${i % 3 === 0 ? ' class="cc-tw"' : ''}/>`).join('')}</g></g>
      <g class="cc-house"><path d="M209 46.6L216 41.6L223 46.6V58H209Z"/><rect x="219.4" y="40.4" width="1.8" height="3.4"/></g>
      <rect class="cc-hwin" x="213.6" y="48.6" width="4.6" height="3.8" rx=".3"/>
      <path class="cc-t2" d="M171 52Q176 47.4 182 49Q186 45.6 191 48.4Q196 46 200 49.4Q205 47.6 209 50.2Q216 48.4 224 51Q231 48.6 239 50.6V63H171Z"/>
      <path class="cc-t1" d="M171 30Q174 25.6 178.6 27.6Q181 23.4 185.4 26.6Q189.6 26 189.4 31Q193.4 33.4 190.8 37.6Q192.6 42 188 43.6Q186.4 47.6 181.4 46Q177.6 49 174 45.6Q171.4 45.4 171 43Z"/>
      <path class="cc-trunk" d="M180.4 63V47.4Q180 44 177.6 42.4L178.4 41.4Q180.6 42.6 181.6 44.4Q182.6 41.6 185 40.6L185.6 41.6Q183 43.4 182.8 47.4V63Z"/>
      <path class="cc-t1" d="M171 63V55.6Q176 51.6 182 54Q188 50.4 194 54.4Q199 52 204 55.6Q207 54.6 209 56.4V63Z"/>
      <path class="cc-branch" d="M239 36.6Q231 37.4 226 40.4Q224 41.6 221.4 41.4" stroke-width="1" fill="none" stroke-linecap="round"/>
      <g class="cc-d cc-leafy" fill="#7cbf6a"><ellipse cx="231" cy="35.8" rx="2" ry=".9" transform="rotate(-20 231 35.8)"/><ellipse cx="236" cy="38.6" rx="1.8" ry=".8" transform="rotate(24 236 38.6)"/><ellipse cx="226.6" cy="38.4" rx="1.6" ry=".8" transform="rotate(30 226.6 38.4)"/></g>
      <g class="cc-d cc-bird"><g transform="translate(229.6 38.2)"><path d="M-2.4-.4Q-2-2.4 0-2.4Q1.6-2.4 2-1.2L3.2-1.1L2-.6Q1.4.8-.6.8Q-2 .8-2.4-.4Z" fill="#a0785a"/><path d="M-.6-1.2Q.6-.6 1.4-1" stroke="#6e5038" stroke-width=".4" fill="none"/>
        <path d="M-2.2-.6L-4.2-.2L-2.4.2Z" fill="#6e5038"/><circle cx="1" cy="-1.6" r=".3" fill="#222"/><ellipse cx="-.2" cy="0" rx="1.2" ry=".6" fill="#efe3cf"/><path d="M-.4.8V1.8M.4.8V1.8" stroke="#6e5038" stroke-width=".25"/></g></g>
    </g>`;

  // 바닥: 밝은 원목 마루, 발자국이 가로지르는 분홍 러그, 창으로 든 햇살(창살과 창턱 고양이의 그림자)
  const SEAMS = [124.6, 129.8, 135.6, 142.2, 149.6, 158, 167.4, 178, 190, 203.4, 218];
  const JOINTS = [[70, 0], [262, 0], [24, 1], [180, 1], [330, 1], [120, 2], [290, 2], [56, 3], [226, 3], [376, 3], [150, 4], [318, 4], [30, 5], [246, 5], [100, 6], [360, 6], [200, 7], [52, 8], [300, 8], [146, 9], [384, 9], [230, 10]];
  const PAWS = [[86, 172.6, -8], [104, 167.4, -4], [122, 174, -6], [142, 168, -2], [162, 174.4, 0], [182, 168.4, 4], [218, 175, 6], [238, 168.6, 4], [258, 174.6, 8], [278, 168.2, 10], [298, 174, 10], [316, 167.8, 12]];
  const catShadowD = 'M196 135.2Q206 134 216 135.4Q220 136.4 218 137.6Q207 138.4 197 137.4Q194.6 136.4 196 135.2Z';
  const floor = `<defs>
      <mask id="rs-catcafe-pd"><path d="M171 133.6H237L222.6 157.4H148.6Z" fill="#fff"/><path d="M203.4 133.6L185.6 157.4M161 145.4H229.8" stroke="#000" stroke-width="2.6"/><path d="${catShadowD}" fill="#000"/></mask>
      <mask id="rs-catcafe-pk"><path d="M171 133.6H237L196 180H118Z" fill="#fff"/><path d="M203.4 133.6L157 180M146 155.6H218" stroke="#000" stroke-width="3"/><path d="M211 134.2Q216 133.6 217.2 135.4L208 150.6Q204.6 152 203.2 150Z" fill="#000"/></mask>
      <filter id="rs-catcafe-soft" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation=".6"/></filter>
    </defs>
    <g stroke="var(--floor-line)" fill="none">${SEAMS.map((y, i) => `<path d="M0 ${y}H400" stroke-width="${f(0.5 + i * 0.06)}"/>`).join('')}
      <path stroke-width=".6" d="${JOINTS.map(([x, i]) => `M${x} ${SEAMS[i] ?? 120}V${SEAMS[i + 1] ?? 230}`).join('')}"/></g>
    <g class="cc-grain" fill="none" stroke-width=".45" stroke-linecap="round">${[[14, 127, 60], [160, 132.6, 80], [300, 139, 70], [40, 145.8, 100], [250, 153.6, 90], [96, 162.6, 110], [320, 172.6, 70], [20, 183.8, 90], [180, 196.6, 120], [262, 210.6, 100], [70, 224, 130]].map(([x, y, w]) => `<path d="M${x} ${y}q${w / 2} -.6 ${w} 0"/>`).join('')}</g>
    <ellipse cx="200" cy="167" rx="166" ry="17.6" fill="#7a4a3a" opacity=".1"/>
    <ellipse cx="200" cy="166" rx="165" ry="17" fill="#f6b9c4"/><ellipse cx="200" cy="165.4" rx="158" ry="14.2" fill="#f9c8d1"/>
    <ellipse cx="200" cy="166" rx="152" ry="12.6" fill="none" stroke="#fde8ec" stroke-width="1.6"/><ellipse cx="200" cy="166" rx="147" ry="11.2" fill="none" stroke="#efa3b3" stroke-width=".6" stroke-dasharray="2 1.6"/>
    <ellipse cx="200" cy="166" rx="165" ry="17" fill="none" stroke="#ec9fb1" stroke-width="1.4" stroke-dasharray=".8 1"/>
    <g fill="#e98ba0" opacity=".85">${PAWS.map(([x, y, a]) => `<g transform="translate(${x} ${y}) scale(1 .5) rotate(${a + 90})">${PAW}</g>`).join('')}</g>
    <g filter="url(#rs-catcafe-soft)"><rect class="cc-lp cc-d" x="140" y="130" width="100" height="30" mask="url(#rs-catcafe-pd)"/><rect class="cc-lp cc-k" x="110" y="130" width="130" height="52" mask="url(#rs-catcafe-pk)"/></g>`;

  // 소품(가구 위, 캐릭터 아래): 고양이들, 캣그라스 화분, 의자 방석, 책상 밑 상자, 스크래처 팔걸이, 대리석 카페 탁자와 고양이 발 머그,
  // 고양이 얼굴 스탠드 갓, 침대 머리판 귀, 창 위 깅엄 커튼, 아기 고양이와 털실, 시각별 빛(곱하기)
  const grass = Array.from({ length: 15 }, (_, i) => {
    const a = -62 + i * 8.6, l = 12 + ((i * 7) % 5) * 1.6, r = (a * Math.PI) / 180, x0 = 36.6 + i * 0.4;
    const x1 = x0 + Math.sin(r) * l, y1 = 87.4 - Math.cos(r) * l;
    return `<path d="M${f(x0)} 87.4Q${f(x0 + Math.sin(r) * l * 0.3)} ${f(87.4 - l * 0.6)} ${f(x1)} ${f(y1)}" stroke="${i % 3 ? '#6dbb5a' : '#88cc6c'}" stroke-width="${i % 4 ? 0.7 : 0.85}"/>`;
  }).join('');
  const scallop = Array.from({ length: 10 }, (_, i) => `${i ? '' : 'M171 15V19.6'}q3.4 3 6.8 0`).join('') + 'V15Z';
  const tint = `<path class="cc-tint" fill-rule="evenodd" d="M0 0H400V230H0ZM171 15H239V54H171Z"/>`;
  const props = `<defs>
      <pattern id="rs-catcafe-ging" width="2.4" height="2.4" patternUnits="userSpaceOnUse"><rect width="2.4" height="2.4" fill="#fff4f6"/><rect width="1.2" height="2.4" fill="#f7b9c6" opacity=".6"/><rect width="2.4" height="1.2" fill="#f7b9c6" opacity=".6"/></pattern>
      ${lg('mug', [[0, '#f8c4ce'], [1, '#ee9fb0']], 'x2="1" y2="0"')}
      ${lg('marble', [[0, '#fbfaf8'], [1, '#e8e4e0']])}
      ${lg('shadeoff', [[0, '#fff7e8'], [1, '#f1e0c4']])}
      <radialGradient id="rs-catcafe-tk" ${U} cx="205" cy="40" r="320">${stops([[0, '#fff2e4'], [0.5, '#ffdcc4'], [1, '#eab8a8']])}</radialGradient>
      <radialGradient id="rs-catcafe-tn" ${U} cx="285" cy="54" r="300">${stops([[0, '#fff4dc'], [0.16, '#f2dcc2'], [0.5, '#a4a0bc'], [1, '#686c92']])}</radialGradient>
      <radialGradient id="rs-catcafe-tz" ${U} cx="285" cy="54" r="300">${stops([[0, '#e9d4c0'], [0.14, '#cbb9b2'], [0.5, '#9193ad'], [1, '#62678a']])}</radialGradient>
    </defs>
    <path d="M33.8 87.2H44.2L43 93.8Q42.7 94.6 41.8 94.6H36.2Q35.3 94.6 35 93.8Z" fill="#f6b3c0"/><rect x="33.2" y="86.4" width="11.6" height="1.8" rx=".7" fill="#f9c8d1"/>
    <g transform="translate(39 91.2)"><g fill="#fff" opacity=".9" transform="scale(.42)">${PAW}</g></g>
    <g fill="none" stroke-linecap="round">${grass}</g><path d="M34.4 87H43.6" stroke="#8a6a52" stroke-width=".9"/>
    <g class="cc-dk">${at(59.6, 94.5, 0.92, loaf(C.wht, true))}</g><g class="cc-n">${at(59.4, 94.5, 0.86, curl(C.wht))}</g>
    <rect x="110" y="108.4" width="31.2" height="3.4" rx="1.7" fill="#f4b3c0"/><rect x="111" y="108.6" width="29" height="1" rx=".5" fill="#fbd5dc"/>
    <g transform="translate(91 135.6)"><ellipse cx="0" cy=".2" rx="15" ry="1.8" fill="#7a4a3a" opacity=".14"/>
      <path d="M-12.4-13L-10.6-17.4H10.6L12.4-13Z" fill="#dcae72"/><rect x="-12" y="-13.2" width="24" height="2.4" fill="#8a5f33"/>
      <g class="cc-dk">${head(0, -14.6, 4, C.tux, true)}</g><g class="cc-n">${head(-.4, -12.8, 3.9, C.tux, false, -14)}</g>
      <rect x="-13" y="-13" width="26" height="13" rx=".6" fill="#d39e62"/><rect x="9.6" y="-13" width="3.4" height="13" fill="#b98448" opacity=".6"/><rect x="-1.7" y="-13" width="3.4" height="5.4" fill="#e9c48e"/>
      <path d="M-13-13L-11.4-9.4H11.4L13-13Z" fill="#c58e52"/><path d="M-10-5.4h5M-10-3.6h3.4" stroke="#8a5f33" stroke-width=".5" opacity=".5"/>
      <g class="cc-dk"><ellipse cx="-2.6" cy="-13.1" rx="1.4" ry=".9" fill="#f7f4ef"/><ellipse cx="2.6" cy="-13.1" rx="1.4" ry=".9" fill="#f7f4ef"/></g></g>
    ${[173, 227].map((x) => `<rect x="${f(x + 0.6)}" y="97" width="10.8" height="20.6" rx="2.6" fill="url(#rs-catcafe-sisal)"/><rect x="${f(x + 0.6)}" y="97" width="10.8" height="20.6" rx="2.6" fill="none" stroke="#c4a576" stroke-width=".4"/>
      <path d="M${f(x + 1.4)} 103.4l-1.2-.6M${f(x + 11.2)} 106.6l1.3-.4M${f(x + 1.2)} 110.6l-1.1.3M${f(x + 11)} 113.2l1.2.5" stroke="#cdb184" stroke-width=".4" stroke-linecap="round"/>`).join('')}
    <path d="M184 92.6Q206 94.4 228 92.6" stroke="#df8495" stroke-width=".7" fill="none"/><path d="M187 79.4Q206 78 225 79.4" stroke="#f9c6cf" stroke-width=".9" fill="none" stroke-linecap="round"/><path d="M181.4 109.6H230.6" stroke="#d77d8f" stroke-width=".6"/>
    <g class="cc-dk">${at(191, 78.8, 0.94, loaf(C.gry, true))}</g><g class="cc-n">${at(191, 78.6, 0.9, curl(C.gry))}</g>
    <g transform="translate(258 0)"><ellipse cx="0" cy="134.6" rx="11" ry="1.8" fill="#7a4a3a" opacity=".16"/>
      <path d="M-.9 102.6V129.6M.9 102.6V129.6" stroke="#3b3536" stroke-width="1.4"/><path d="M0 128.6Q-5 129.4-8.6 133.8M0 128.6Q5 129.4 8.6 133.8M0 128.6V134" stroke="#3b3536" stroke-width="1.2" fill="none" stroke-linecap="round"/>
      <ellipse cx="0" cy="102.4" rx="4.6" ry="1" fill="#3b3536"/>
      <path d="M-14 100.4V101.8Q-14 103.2 0 103.2Q14 103.2 14 101.8V100.4Z" fill="#d9d4cf"/><ellipse cx="0" cy="100.4" rx="14" ry="2.3" fill="url(#rs-catcafe-marble)"/>
      <path d="M-9 100.8q3-.8 5 .1t4.6-.5M4 99.6q2.6.6 5.4-.2" stroke="#cfc8c2" stroke-width=".35" fill="none"/></g>
    <g class="table-mug">
      <path class="steam s1" d="M253.4 87.6q-1.6-2.2 0-4.4t0-4.4"/><path class="steam s2" d="M257 87.6q-1.6-2.2 0-4.4t0-4.4"/>
      <ellipse cx="256.4" cy="100" rx="7.6" ry="1.3" fill="#fffdfb"/><ellipse cx="256.4" cy="99.8" rx="5.2" ry=".8" fill="#efe9e4"/>
      <path d="M259.8 92.6q3.4 0 3.4 2.9t-3.4 2.9" stroke="#f0a7b6" stroke-width="1.4" fill="none"/>
      <path d="M251.2 89.6L252 87.4L253.8 89.4ZM258.8 89.6L258 87.4L256.2 89.4Z" fill="#f3b3c0"/>
      <rect x="250.6" y="89.4" width="9.6" height="10" rx="1.8" fill="url(#rs-catcafe-mug)"/><ellipse cx="255.4" cy="89.6" rx="4.6" ry=".7" fill="#8a5a3a"/>
      <g transform="translate(255.4 95.2) scale(.62)" fill="#e2788f">${PAW}</g>
      <path d="M262.4 99.2Q263.6 97.8 265.4 98.2L266.6 97.4V99.6L265.4 98.8Q263.6 100.4 262.4 99.2Z" fill="#e3b071"/><circle cx="263.4" cy="98.6" r=".2" fill="#7a4a2a"/></g>
    <path d="M276.4 61Q275.4 52.6 279 49.8L278 44L283 47.6Q285.2 47 287.4 47.6L292.4 44L291.4 49.8Q295 52.6 294 61Z" fill="url(#rs-catcafe-shadeoff)"/>
    <path d="M279 49.8L278 44L283 47.6M291.4 49.8L292.4 44L287.4 47.6" stroke="#ecd6b4" stroke-width=".4" fill="none"/><path d="M279.4 47.2L279 45.6L281 47ZM291 47.2L291.4 45.6L289.4 47Z" fill="#f6b9c4"/>
    <g class="cc-face"><path d="M280.4 54.2q1.2 1 2.4 0M287.6 54.2q1.2 1 2.4 0" stroke="#9a7a62" stroke-width=".5" fill="none" stroke-linecap="round"/><path d="M284.6 56h1.2l-.6.7z" fill="#e88a98"/>
      <path d="M279 56.4l-3-.4M279 57.4l-2.8.6M291.4 56.4l3-.4M291.4 57.4l2.8.6" stroke="#c9ae92" stroke-width=".3"/></g>
    <path d="M388 80.4L389.4 75.6L392 79.6ZM396 80.4L394.6 75.6L392 79.6Z" fill="var(--wood)"/>
    <g class="cc-dk">${at(328, 104.4, 1, sprawl(C.wht), true)}</g><g class="cc-n">${at(320, 104.4, 0.9, curl(C.wht), true)}</g>
    <path d="${scallop}" fill="url(#rs-catcafe-ging)"/><path d="M171 15.6H239" stroke="#e98ea1" stroke-width="1.2"/><rect x="169.4" y="13.6" width="71.2" height="1.8" rx=".9" fill="#c9a072"/>
    <g class="cc-d"><path class="cc-swing" d="M215.4 64.4Q217 68.6 216 73.2Q215.4 75.6 213.8 75.8" stroke="#d6803f" stroke-width="2" stroke-linecap="round" fill="none"/><path class="cc-swing" d="M215.4 64.4Q217 68.6 216 73.2Q215.4 75.6 213.8 75.8" stroke="#f2a560" stroke-width="1.5" stroke-linecap="round" fill="none"/><path class="cc-swing" d="M215.4 64.4Q217 68.6 216 73.2Q215.4 75.6 213.8 75.8" stroke="#d6803f" stroke-width="1.6" stroke-dasharray=".6 1.6" fill="none"/>${at(206, 65.2, 0.95, sprawl(C.org, true), true)}</g>
    <g class="cc-k">${at(214, 65.2, 0.95, back(C.org))}</g><g class="cc-n">${at(211, 65.2, 0.92, curl(C.org))}</g>
    <g transform="translate(370 185) scale(1.2)"><ellipse cx="0" cy=".4" rx="11" ry="2" fill="#7a4a3a" opacity=".14"/><ellipse cx="0" cy="-1.6" rx="10" ry="3.6" fill="#f4aebc"/><ellipse cx="0" cy="-2.4" rx="7.2" ry="2.2" fill="#fcdbe1"/>
      <g class="cc-dk">${at(-1.4, -1.6, 0.74, sit(C.cal, true))}<g class="cc-bat"><path d="M1.2-5Q4-7.2 5.8-7.6" stroke="#fdf8f2" stroke-width="1.2" stroke-linecap="round" fill="none"/><circle cx="6" cy="-7.6" r=".8" fill="#fdf8f2"/></g>
        <g class="cc-yarn"><circle cx="10.6" cy="-2.6" r="2.8" fill="#f08fa6"/><path d="M8.4-3.4q2.2-1.6 4.4.2M8.2-1.8q2.6 1.4 4.8-.6M9.6-4.6q1.6 2.2.6 4.6" stroke="#d46e88" stroke-width=".4" fill="none"/></g>
        <path d="M12.6-1.2Q16 .6 14 1.6T18 2.4" stroke="#f08fa6" stroke-width=".4" fill="none"/></g>
      <g class="cc-n">${at(0, -1.4, 0.66, curl(C.cal))}<circle cx="11" cy="-1.6" r="2.2" fill="#f08fa6"/><path d="M9.2-2.4q1.8-1.2 3.6.2M9.2-1q2 1 3.8-.4" stroke="#d46e88" stroke-width=".35" fill="none"/></g></g>
    <g class="cc-dk">${at(25.4, 30, 0.94, sit(C.blk, true, 'cc-swish'))}</g><g class="cc-n">${at(25, 30, 0.95, curl(C.blk))}</g>
    ${tint}`;

  // 빛(밤 그늘 위): 고양이 얼굴 갓에 불이 들어오고, 꼬마전구가 반짝인다
  const glow = `<defs>
      ${rg('bg', '', [[0, '#ffe9b0', 0.85], [0.35, '#ffd98a', 0.3], [1, '#ffd98a', 0]])}
      ${lg('lit', [[0, '#fff6dc'], [1, '#ffcf7e']])}
      ${rg('pool', '', [[0, '#ffcf7e', 0.45], [1, '#ffcf7e', 0]])}
    </defs>
    <g class="cc-lights">${bulbs.map(([x, y], i) => `<circle class="cc-gl" style="animation-delay:-${((i * 1.37) % 4).toFixed(2)}s" cx="${x}" cy="${f(y + 0.2)}" r="3.6" fill="url(#rs-catcafe-bg)"/><ellipse cx="${x}" cy="${f(y + 0.2)}" rx=".8" ry="1.05" fill="${BULB[i % 4]}"/>`).join('')}</g>
    <g class="cc-lamp"><ellipse cx="285" cy="76" rx="36" ry="30" fill="url(#rs-catcafe-pool)"/>
      <path d="M276.4 61Q275.4 52.6 279 49.8L278 44L283 47.6Q285.2 47 287.4 47.6L292.4 44L291.4 49.8Q295 52.6 294 61Z" fill="url(#rs-catcafe-lit)"/>
      <path d="M280.4 54.2q1.2 1 2.4 0M287.6 54.2q1.2 1 2.4 0" stroke="#b07a4a" stroke-width=".5" fill="none" stroke-linecap="round"/><path d="M284.6 56h1.2l-.6.7z" fill="#e88a98"/>
      <path d="M279 56.4l-3-.4M279 57.4l-2.8.6M291.4 56.4l3-.4M291.4 57.4l2.8.6" stroke="#d6a870" stroke-width=".3"/></g>
    <g class="cc-hwin-glow"><rect x="213.6" y="48.6" width="4.6" height="3.8" rx=".3" fill="#ffd77a"/><circle cx="215.9" cy="50.5" r="5" fill="url(#rs-catcafe-bg)"/></g>`;

  const css = `
  ${R}[id] { --wall: #f8e0da; --wall-line: #fffaf4; --floor: #ddb083; --floor-line: #c7955f; --wood: #e6c69c; --wood-dark: #c79d6f; --metal: #c9a46e; --frame: #fffaf4; --sky: #9fd3f2;
    --sheet: #fffaf6; --pillow: #fbd3da; --blanket: #a9cbe9; --blanket-dark: #86aed8; --screen: #263149; --laptop: #d8d2ce; --mug: #f4b0bd; --lamp: #ffd98a; --shade: #fff2dc;
    --rug: #f6b9c4; --rug-line: #fde6ea; --arm: #f2a7b4; --arm-dark: #e48e9e; --cushion: #f6c3cc; }
  ${R} .floor-line, ${R} .rug, ${R} .rug-line, ${R} .book1, ${R} .book2, ${R} .book3, ${R} .book4, ${R} .pot, ${R} .leaf, ${R} rect.wood[x="14"][y="44"],
  ${R} .poster, ${R} .poster-sky, ${R} .hill1, ${R} .hill2, ${R} .sky, ${R} .sun, ${R} .cloud, ${R} .moon, ${R} .moon-cut, ${R} .star, ${R} .shade,
  ${R} #scene > .table-mug, ${R} rect.wood[x="245"], ${R} rect.wood-dark[x="256"], ${R} rect.wood-dark[x="250"] { display: none; }
  ${R} .blanket { fill: url(#rs-catcafe-blk); } ${R} #blanketOver .blanket { fill: url(#rs-catcafe-blkn); } ${R} #blanketOver .fold { stroke: #4e5f7e; }
  ${R} #blanketOver .wood { fill: #8f7a6a; } ${R} #blanketOver .wood-dark { fill: #6e5a4c; }
  ${R} .cc-k, ${R} .cc-n { display: none; }
  ${K} .cc-k, ${N} .cc-n { display: inline; } ${K} .cc-d, ${N} .cc-d, ${N} .cc-dk { display: none; }
  ${R} .cc-sign { fill: #fffaf2; } ${N} .cc-sign { fill: #463b40; }
  ${R} .cc-grain { stroke: #ecc597; opacity: .55; }
  ${R} .cc-lp { fill: #fff6d6; opacity: .42; } ${R} .cc-lp.cc-k { fill: #ffb36e; opacity: .4; }
  ${R} .cc-house { fill: #c7d7e2; } ${K} .cc-house { fill: #b7849a; } ${N} .cc-house { fill: #223055; }
  ${R} .cc-hwin { fill: #9fb6c8; } ${K} .cc-hwin { fill: #ffd38a; } ${N} .cc-hwin { fill: #ffd77a; }
  ${R} .cc-t1 { fill: #74b965; } ${R} .cc-t2 { fill: #5fa257; } ${R} .cc-trunk { fill: #7a5a42; } ${R} .cc-branch { stroke: #7a5a42; }
  ${K} .cc-t1 { fill: #7c7a58; } ${K} .cc-t2 { fill: #6a6150; } ${K} .cc-trunk { fill: #5a4038; } ${K} .cc-branch { stroke: #5a4038; }
  ${N} .cc-t1 { fill: #1f3330; } ${N} .cc-t2 { fill: #18282a; } ${N} .cc-trunk { fill: #1a2226; } ${N} .cc-branch { stroke: #1a2226; }
  ${R} .cc-tint { display: none; mix-blend-mode: multiply; pointer-events: none; }
  ${K} .cc-tint { display: inline; fill: url(#rs-catcafe-tk); } ${N} .cc-tint { display: inline; fill: url(#rs-catcafe-tn); } ${Z} .cc-tint { fill: url(#rs-catcafe-tz); }
  ${R} #lampGlow { opacity: 0; } ${K} #lampGlow { opacity: .7; } ${N} #lampGlow { opacity: .95; } ${Z} #lampGlow { opacity: .4; }
  ${R} .cc-lights, ${R} .cc-lamp, ${R} .cc-hwin-glow { display: none; } ${R} .cc-bulb { opacity: .75; }
  ${K} .cc-lights, ${N} .cc-lights, ${K} .cc-lamp, ${N} .cc-lamp, ${N} .cc-hwin-glow { display: inline; } ${Z} .cc-lights { display: none; } ${Z} .cc-lamp { opacity: .6; } ${Z} .cc-hwin-glow { opacity: .5; }
  ${R} .cc-gl { animation: rs-catcafe-tw 4s ease-in-out infinite; } ${R} .cc-tw { animation: rs-catcafe-tw 3.4s ease-in-out infinite; }
  ${R} .cc-br { transform-box: fill-box; transform-origin: 50% 100%; animation: rs-catcafe-breathe 3.8s ease-in-out infinite; }
  ${R} .cc-eyes { transform-box: fill-box; transform-origin: 50% 50%; animation: rs-catcafe-blink 5.2s infinite; }
  ${R} .cc-swish { transform-box: fill-box; transform-origin: 0% 100%; animation: rs-catcafe-swish 2.6s ease-in-out infinite alternate; }
  ${R} .cc-twitch { transform-box: fill-box; transform-origin: 0% 100%; animation: rs-catcafe-twitch 3.2s ease-in-out infinite; }
  ${R} .cc-swing { transform-box: fill-box; transform-origin: 50% 0%; animation: rs-catcafe-swing 3s ease-in-out infinite alternate; }
  ${R} .cc-bat { transform-box: fill-box; transform-origin: 0% 100%; animation: rs-catcafe-bat 1.6s ease-in-out infinite; }
  ${R} .cc-yarn { transform-box: fill-box; transform-origin: 50% 50%; animation: rs-catcafe-roll 1.6s ease-in-out infinite; }
  ${R} .cc-pom { transform-origin: 68.6px 48.8px; animation: rs-catcafe-pom 4s ease-in-out infinite alternate; }
  ${R} .cc-bird { animation: rs-catcafe-hop 6s ease-in-out infinite; } ${R} .cc-cloud { animation: rs-catcafe-cloud 40s linear infinite alternate; } ${R} .cc-cloud.c2 { animation-duration: 55s; }
  @keyframes rs-catcafe-tw { 0%, 100% { opacity: 1; } 50% { opacity: .45; } }
  @keyframes rs-catcafe-breathe { 0%, 100% { transform: scale(1, 1); } 50% { transform: scale(1.015, 1.045); } }
  @keyframes rs-catcafe-blink { 0%, 92%, 100% { transform: scaleY(1); } 95% { transform: scaleY(.1); } }
  @keyframes rs-catcafe-swish { from { transform: rotate(-10deg); } to { transform: rotate(12deg); } }
  @keyframes rs-catcafe-twitch { 0%, 70%, 100% { transform: rotate(0deg); } 80% { transform: rotate(-14deg); } 90% { transform: rotate(6deg); } }
  @keyframes rs-catcafe-swing { from { transform: rotate(-5deg); } to { transform: rotate(6deg); } }
  @keyframes rs-catcafe-bat { 0%, 55%, 100% { transform: rotate(0deg); } 70% { transform: rotate(-28deg); } 82% { transform: rotate(6deg); } }
  @keyframes rs-catcafe-roll { 0%, 60%, 100% { transform: translateX(0) rotate(0deg); } 80% { transform: translateX(.9px) rotate(40deg); } }
  @keyframes rs-catcafe-pom { from { transform: rotate(-4deg); } to { transform: rotate(4deg); } }
  @keyframes rs-catcafe-hop { 0%, 40%, 48%, 100% { transform: translateY(0); } 44% { transform: translateY(-1.2px); } }
  @keyframes rs-catcafe-cloud { from { transform: translateX(-3px); } to { transform: translateX(5px); } }`;

  // 이불 무늬: 하늘색 바탕에 흰 발자국 (잘 때 덮는 이불은 밤 그늘만큼 어둡게)
  const blk = (id, base, paw) => `<pattern id="rs-catcafe-${id}" width="9" height="7" patternUnits="userSpaceOnUse"><rect width="9" height="7" fill="${base}"/><g fill="${paw}" transform="translate(2.6 2.4) scale(.42)">${PAW}</g><g fill="${paw}" transform="translate(7 5.6) scale(.36) rotate(20)">${PAW}</g></pattern>`;
  const bdefs = `<defs>${blk('blk', '#a9cbe9', '#eef6fd')}${blk('blkn', '#5e6f92', '#8592b0')}</defs>`;

  (window.MT_ROOMS = window.MT_ROOMS || {})['catcafe'] = { css, wall: bdefs + wall, view, floor, props, glow };
})();
