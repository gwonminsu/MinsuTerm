'use strict';
/*
 * 에이전트 캐릭터: what every Claude and Codex in 진행도's room wears, other sessions too (꾸미기 → 진행도 →
 * 에이전트 캐릭터, settings.agentOutfit): a room's outfits, 일반 ones, and 다른 세션 표시 marks that tell the
 * characters apart. One source for both windows: the app draws the picker previews from it, and
 * the progress server serves it to 진행도 (/agent-outfits.js), which dresses the characters in the room. Motion lives
 * in agent-outfits.css.
 *
 * Everything is drawn in a character's own coordinates (its body centred on 0,0, as page.html draws it), placed by
 * anchors that differ between the two: a hat's base and scale, the eyes, the neck, the ears, the whole body, the back.
 * Parts with class ao-hat come off while the character sleeps (it wears its nightcap then).
 */
const AGENT_OUTFITS = [
  // [id, name, group]. The picker shows the group as a hashtag: a room's name (outfits from that room's style),
  // 다른 세션 표시 ('session': each character in the room gets its own colour and shape, by its place) or 일반 ('general')
  ['none', '없음', ''],
  ['space-helmet', '우주 헬멧', 'space'],
  ['space-antenna', '안테나 머리띠', 'space'],
  ['space-headset', '교신 헤드셋', 'space'],
  ['hanok-gat', '갓', 'hanok'],
  ['hanok-bokgeon', '복건', 'hanok'],
  ['hanok-jobawi', '조바위', 'hanok'],
  ['neon-visor', 'LED 바이저', 'neon'],
  ['neon-phones', '네온 헤드폰', 'neon'],
  ['neon-cat', '네온 고양이 귀', 'neon'],
  ['sea-goggles', '물안경과 스노클', 'sea'],
  ['sea-jelly', '해파리 모자', 'sea'],
  ['sea-star', '불가사리 핀', 'sea'],
  ['attic-beanie', '니트 비니', 'attic'],
  ['attic-scarf', '빨간 목도리', 'attic'],
  ['attic-muffs', '털 귀마개', 'attic'],
  ['library-glasses', '동그란 안경과 나비넥타이', 'library'],
  ['library-cap', '학사모', 'library'],
  ['library-monocle', '외알 안경', 'library'],
  ['sakura-pin', '벚꽃 머리핀', 'sakura'],
  ['sakura-crown', '꽃 화관', 'sakura'],
  ['sakura-straw', '밀짚모자', 'sakura'],
  ['arcade-cap', '거꾸로 쓴 캡', 'arcade'],
  ['arcade-shades', '땀밴드와 셔터 안경', 'arcade'],
  ['arcade-crown', '8비트 왕관', 'arcade'],
  ['train-conductor', '차장 모자', 'train'],
  ['train-fedora', '중절모', 'train'],
  ['train-beret', '여행 베레모', 'train'],
  ['lighthouse-rainhat', '노란 방수모', 'lighthouse'],
  ['lighthouse-captain', '선장 모자', 'lighthouse'],
  ['lighthouse-sailor', '세일러 칼라', 'lighthouse'],
  ['cloud-band', '구름 머리띠', 'cloud'],
  ['cloud-halo', '천사 링', 'cloud'],
  ['cloud-wings', '작은 날개', 'cloud'],
  ['treehouse-acorn', '도토리 모자', 'treehouse'],
  ['treehouse-leaf', '나뭇잎 우산', 'treehouse'],
  ['treehouse-binocular', '탐험가 쌍안경', 'treehouse'],
  ['desert-goggles', '사막 고글과 스카프', 'desert'],
  ['desert-coins', '금화 이마 장식', 'desert'],
  ['desert-fennec', '사막여우 귀', 'desert'],
  ['wizard-halfmoon', '반달 안경', 'wizard'],
  ['wizard-orbit', '머리 위를 도는 별', 'wizard'],
  ['wizard-crystal', '수정 펜던트', 'wizard'],
  ['lab-goggles', '보안경', 'lab'],
  ['lab-loupe', '확대경 머리띠', 'lab'],
  ['lab-bulb', '아이디어 전구', 'lab'],
  ['tropic-lei', '꽃목걸이 레이', 'tropic'],
  ['tropic-pineapple', '파인애플 모자', 'tropic'],
  ['tropic-shells', '조개 목걸이', 'tropic'],
  ['igloo-ushanka', '털모자 우샨카', 'igloo'],
  ['igloo-icecrown', '고드름 왕관', 'igloo'],
  ['igloo-antlers', '순록 뿔 머리띠', 'igloo'],
  ['catcafe-fishpin', '생선 머리핀', 'catcafe'],
  ['catcafe-bell', '방울 목걸이', 'catcafe'],
  ['catcafe-whiskers', '고양이 수염', 'catcafe'],
  ['clocktower-goggles', '황동 고글', 'clocktower'],
  ['clocktower-tophat', '톱니 실크햇', 'clocktower'],
  ['clocktower-key', '등 뒤 태엽 열쇠', 'clocktower'],
  ['mine-helmet', '램프 달린 광부 헬멧', 'mine'],
  ['mine-pickaxe', '어깨 곡괭이', 'mine'],
  ['mine-crystal', '빛나는 수정 핀', 'mine'],
  ['backstage-rose', '입에 문 장미', 'backstage'],
  ['backstage-bowtie', '반짝이 나비넥타이', 'backstage'],
  ['backstage-stars', '별 모양 선글라스', 'backstage'],
  ['spy-disguise', '가짜 코안경', 'spy'],
  ['spy-nvg', '야간 투시경', 'spy'],
  ['spy-radio', '등에 멘 무전기', 'spy'],
  ['headphones', '헤드폰', 'general'],
  ['bow', '큰 리본', 'general'],
  ['crown', '왕관', 'general'],
  ['wizard', '마법사 모자', 'general'],
  ['santa', '산타 모자', 'general'],
  ['party', '생일 고깔', 'general'],
  ['sunglasses', '선글라스', 'general'],
  ['sprout', '새싹', 'general'],
  ['starpin', '별 머리핀', 'general'],
  ['mark-ribbon', '색 리본', 'session'],
  ['mark-badge', '번호 배지', 'session'],
  ['mark-pin', '모양 머리핀', 'session'],
  ['mark-flag', '작은 깃발', 'session'],
];
const AGENT_MARK_COLORS = ['#ff6fa0', '#5fb3ff', '#7fd35a', '#ffb03b', '#b58cff', '#3fd0c9'];

const AGENT_OUTFIT_DRAW = (() => {
  // where things sit on each character. hy/hs: hat base and scale; ex/ey/er: eye centres and lens size; ny/ns: neck;
  // sx/sy/top/ss: ears, the band over the head and their scale; R: a bubble around the body; wx/wy/ws: wings;
  // mx/my: the mouth (a headset's microphone); chin: from the hat base down to the chin, in hat units
  const A = {
    claude: { hy: -6.6, hs: 1.22, ex: 3.06, ey: -1.3, er: 2.3, ny: 6.4, ns: 1, sx: 8.4, sy: -1.2, top: -9.6, ss: 1, R: 18.5, wx: 6, wy: 0, ws: 1, mx: -2.2, my: 3.8, chin: 12.6 },
    codex: { hy: -16.6, hs: 1.25, ex: 4.4, ey: -9, er: 3, ny: 13.5, ns: 1.3, sx: 17.2, sy: -6.5, top: -19.8, ss: 1.25, R: 23, wx: 13, wy: 2, ws: 1.15, mx: -9.6, my: 2.2, chin: 24 },
  };
  const hat = (a, s) => `<g transform="translate(0 ${a.hy}) scale(${a.hs})">${s}</g>`;
  const neck = (a, s) => `<g transform="translate(0 ${a.ny}) scale(${a.ns})">${s}</g>`;
  const f2 = (n) => Number(n.toFixed(2));
  const flower = (x, y, r, c = '#ffb7cf', m = '#e8608a') => {
    let p = '';
    for (let i = 0; i < 5; i++) {
      const t = ((i * 72 - 90) * Math.PI) / 180;
      p += `<circle cx="${f2(x + Math.cos(t) * r * 0.55)}" cy="${f2(y + Math.sin(t) * r * 0.55)}" r="${f2(r * 0.5)}" fill="${c}"/>`;
    }
    return `${p}<circle cx="${x}" cy="${y}" r="${f2(r * 0.3)}" fill="${m}"/>`;
  };
  const star = (x, y, r, fill, rot = 0) => {
    let d = '';
    for (let i = 0; i < 10; i++) {
      const t = ((i * 36 - 90 + rot) * Math.PI) / 180, rr = i % 2 ? r * 0.45 : r;
      d += `${i ? 'L' : 'M'}${f2(x + Math.cos(t) * rr)} ${f2(y + Math.sin(t) * rr)}`;
    }
    return `<path d="${d}Z" fill="${fill}" stroke-linejoin="round"/>`;
  };
  const band = (a, color, w = 1.6) => `<path d="M${-a.sx} ${a.sy - 1}C${-a.sx} ${f2(a.top - 5 * a.ss)} ${a.sx} ${f2(a.top - 5 * a.ss)} ${a.sx} ${a.sy - 1}" stroke="${color}" stroke-width="${f2(w * a.ss)}" fill="none" stroke-linecap="round"/>`;
  const cups = (a, fn) => fn(-a.sx) + fn(a.sx);
  const lenses = (a, fn) => fn(-a.ex) + fn(a.ex);
  const cupRect = (a, x, w, h, fill) => `<rect x="${f2(x - (w / 2) * a.ss)}" y="${f2(a.sy - (h / 2) * a.ss)}" width="${f2(w * a.ss)}" height="${f2(h * a.ss)}" rx="${f2(2.1 * a.ss)}" fill="${fill}"/>`;
  // (for the second round of room outfits) a group placed at x, y and scaled; the same mirrored; a point on a circle; a gear; where a small friend sits; the forehead
  const at = (x, y, k, s) => `<g transform="translate(${f2(x)} ${f2(y)}) scale(${f2(k)})">${s}</g>`;
  const both = (s) => `${s}<g transform="scale(-1 1)">${s}</g>`;
  const pt = (cx, cy, r, deg) => [f2(cx + Math.cos((deg * Math.PI) / 180) * r), f2(cy + Math.sin((deg * Math.PI) / 180) * r)];
  const gear = (x, y, r, n, fill, hole) => {
    let d = '';
    const ri = r * 0.74, w = Math.PI / n;
    for (let i = 0; i < n; i++) {
      const t = i * 2 * w;
      [[ri, t - w * 0.55], [r, t - w * 0.32], [r, t + w * 0.32], [ri, t + w * 0.55]].forEach(([rr, u], j) => {
        d += `${i || j ? 'L' : 'M'}${f2(x + Math.cos(u) * rr)} ${f2(y + Math.sin(u) * rr)}`;
      });
    }
    return `<path d="${d}Z" fill="${fill}"/><circle cx="${x}" cy="${y}" r="${f2(r * 0.3)}" fill="${hole}"/>`;
  };
  const brow = (a, k = 1.75) => f2(a.ey - a.er * k);

  // id → (anchors) => { front, back }
  const D = {
    'space-helmet': (a) => ({ front: `<g class="ao-hat"><circle r="${a.R}" fill="url(#ao-bubble)" stroke="#dfe9f5" stroke-width="1.5"/><path d="M${f2(-a.R * 0.66)} ${f2(-a.R * 0.42)}A${f2(a.R * 0.8)} ${f2(a.R * 0.8)} 0 0 1 ${f2(-a.R * 0.14)} ${f2(-a.R * 0.8)}" stroke="#fff" stroke-width="2" stroke-linecap="round" fill="none" opacity=".85"/><rect x="${f2(-a.R * 0.6)}" y="${f2(a.R * 0.82)}" width="${f2(a.R * 1.2)}" height="3.6" rx="1.8" fill="#c9d3e0"/><circle cx="${f2(a.R * 0.38)}" cy="${f2(a.R * 0.82 + 1.8)}" r=".9" fill="#6ff" class="ao-blink"/></g>` }),
    'space-antenna': (a) => ({ front: hat(a, '<g class="ao-hat"><path d="M-8.4 3Q0-5.6 8.4 3" stroke="#9aa6b8" stroke-width="1.8" fill="none"/><path d="M-3.6-1.6L-6.6-11.5M3.6-1.6L6.6-11.5" stroke="#9aa6b8" stroke-width="1.1"/><circle cx="-6.8" cy="-12.3" r="1.9" fill="#5ff0ff" class="ao-blink"/><circle cx="6.8" cy="-12.3" r="1.9" fill="#ff7ad9"/></g>') }),
    'space-headset': (a) => ({ front: `<g class="ao-hat">${band(a, '#2b3442', 1.5)}${cups(a, (x) => cupRect(a, x, 4.6, 6.8, '#3a4556'))}<circle cx="${-a.sx}" cy="${a.sy}" r="${a.ss}" fill="#5ff0ff"/><path d="M${-a.sx} ${f2(a.sy + 3 * a.ss)}Q${-a.sx + 1} ${a.my + 2} ${a.mx} ${a.my}" stroke="#2b3442" stroke-width="${f2(0.9 * a.ss)}" fill="none"/><circle cx="${a.mx}" cy="${a.my}" r="${f2(1.2 * a.ss)}" fill="#2b3442"/></g>` }),
    'hanok-gat': (a) => ({ front: hat(a, `<g class="ao-hat"><path d="M-4.6-.4L-4.2-10.6Q0-12.1 4.2-10.6L4.6-.4Z" fill="#1d1d22" opacity=".9"/><ellipse cx="0" cy="0" rx="14.5" ry="2.4" fill="#1d1d22" opacity=".72"/><path d="M-8.6.8Q-8.8 ${f2((a.chin * 0.6) / a.hs)} -3.2 ${f2(a.chin / a.hs)}M8.6.8Q8.8 ${f2((a.chin * 0.6) / a.hs)} 3.2 ${f2(a.chin / a.hs)}" stroke="#e8b04a" stroke-width=".8" stroke-dasharray="1.1 .9" fill="none"/></g>`) }),
    'hanok-bokgeon': (a) => ({ front: hat(a, '<g class="ao-hat"><path d="M7.4-1C12-.2 13.2 5 15.2 8.4L13.4 9C12 5.6 10.2 2 6.8.4Z" fill="#1a2448"/><path d="M-8.6.6C-9-6-6-11.2 0-11.6C6-11.2 9-6 8.6.6Z" fill="#24305a"/><path d="M0-11.6V-1" stroke="#1a2448" stroke-width=".8"/><rect x="-9" y="-2" width="18" height="2.6" rx="1.2" fill="#1a2448"/></g>') }),
    'hanok-jobawi': (a) => ({ front: hat(a, '<g class="ao-hat"><path d="M-9.6 1C-10-6-5-10.2 0-10.2C5-10.2 10-6 9.6 1L6.6 1C7-4 4-6.6 0-6.6C-4-6.6-7-4-6.6 1Z" fill="#1c1a22"/><path d="M-7.4-4.8Q0-10.6 7.4-4.8" stroke="#f1ead8" stroke-width=".7" stroke-dasharray=".8 1" fill="none"/><circle cx="0" cy="-8.4" r="1.6" fill="#d9483b"/><circle cx="0" cy="-8.4" r=".7" fill="#5fb89a"/><path d="M9.2-1.6Q10.4 3 10 8M9.8-1.4Q11.6 3 11.6 7.6" stroke="#d9483b" stroke-width=".9" fill="none"/><path d="M8.8-1.4Q9.6 3 8.6 7" stroke="#3b6ad9" stroke-width=".8" fill="none"/></g>') }),
    'neon-visor': (a) => ({ front: `<g class="ao-hat ao-neonc"><rect x="${f2(-a.ex - a.er - 1.6)}" y="${f2(a.ey - a.er * 0.85)}" width="${f2(2 * (a.ex + a.er + 1.6))}" height="${f2(a.er * 1.7)}" rx="${f2(a.er * 0.85)}" fill="url(#ao-visor)" opacity=".92"/><path d="M${f2(-a.ex - a.er)} ${f2(a.ey - a.er * 0.3)}H${f2(a.ex + a.er)}" stroke="#fff" stroke-width=".5" opacity=".8"/></g>` }),
    'neon-phones': (a) => ({ front: `<g class="ao-hat">${band(a, '#2a2140', 2.2)}<g class="ao-neon">${band(a, '#ff4fd8', 0.6)}</g><g class="ao-neonc">${cups(a, (x) => `<circle cx="${x}" cy="${a.sy}" r="${f2(3.6 * a.ss)}" fill="#2a2140" stroke="#5ff0ff" stroke-width="${f2(0.9 * a.ss)}"/>`)}</g></g>` }),
    'neon-cat': (a) => ({ front: hat(a, '<g class="ao-hat"><path d="M-8.4 2.6Q0-5 8.4 2.6" stroke="#3a3050" stroke-width="1.5" fill="none"/><g class="ao-neon"><path d="M-7.6-.6L-6.4-10.6L-1.6-3.6Z" fill="rgba(255,79,216,.25)" stroke="#ff4fd8" stroke-width="1.2" stroke-linejoin="round"/><path d="M7.6-.6L6.4-10.6L1.6-3.6Z" fill="rgba(255,79,216,.25)" stroke="#ff4fd8" stroke-width="1.2" stroke-linejoin="round"/></g></g>') }),
    'sea-goggles': (a) => ({ front: `<g class="ao-hat"><path d="M${-a.sx} ${a.ey}H${a.sx}" stroke="#ff8a3d" stroke-width="${f2(1.1 * a.ss)}"/>${lenses(a, (x) => `<rect x="${f2(x - a.er - 0.5)}" y="${f2(a.ey - a.er)}" width="${f2(2 * a.er + 1)}" height="${f2(2 * a.er)}" rx="${f2(a.er * 0.8)}" fill="rgba(160,230,255,.42)" stroke="#ff8a3d" stroke-width="${f2(0.9 * a.ss)}"/>`)}<path d="M${a.sx - 1} ${a.ey + 1}Q${f2(a.sx + 2.6 * a.ss)} ${a.ey - 2} ${f2(a.sx + 2 * a.ss)} ${f2(a.top - 6 * a.ss)}" stroke="#ffd43b" stroke-width="${f2(1.8 * a.ss)}" fill="none" stroke-linecap="round"/><rect x="${f2(a.sx + 0.6 * a.ss)}" y="${f2(a.top - 8.4 * a.ss)}" width="${f2(2.8 * a.ss)}" height="${f2(2.4 * a.ss)}" rx=".8" fill="#ff8a3d"/></g>` }),
    'sea-jelly': (a) => ({ front: hat(a, '<g class="ao-hat"><g class="ao-tent"><path d="M-8 .4q-1.2 3 0 6t0 6M-6 .6q-1.2 3 0 6t0 5M6 .6q1.2 3 0 6t0 5M8 .4q1.2 3 0 6t0 6" stroke="#ffb3e3" stroke-width=".8" fill="none" opacity=".85"/></g><path d="M-8.8 .4C-8.8-8-4.2-11.8 0-11.8C4.2-11.8 8.8-8 8.8.4Q6.6 1.8 4.4.4Q2.2 1.8 0 .4Q-2.2 1.8-4.4.4Q-6.6 1.8-8.8.4Z" fill="rgba(255,130,205,.7)" stroke="#ffc4ec" stroke-width=".6"/><circle cx="-3" cy="-6.4" r="1.2" fill="#fff" opacity=".55"/><circle cx="2.6" cy="-8" r=".8" fill="#fff" opacity=".45"/></g>') }),
    'sea-star': (a) => ({ front: hat(a, `<g class="ao-hat">${star(5.6, -2.6, 4.6, '#ff8a5c', 12)}<circle cx="5.6" cy="-2.6" r=".7" fill="#ffd0b8"/><circle cx="1.2" cy="-1" r="1.2" fill="#f4f1ea" stroke="#d9d2c0" stroke-width=".3"/></g>`) }),
    'attic-beanie': (a) => ({ front: hat(a, '<g class="ao-hat"><path d="M-8.6 0C-9-8-5-12 0-12C5-12 9-8 8.6 0Z" fill="#d9a441"/><path d="M-5.6-2V-9.4M-2.8-2V-11M0-2V-11.6M2.8-2V-11M5.6-2V-9.4" stroke="rgba(0,0,0,.14)" stroke-width=".6"/><rect x="-9.4" y="-3.4" width="18.8" height="4.4" rx="1.8" fill="#c48f2f"/><path d="M-7-3V.6M-4.2-3V.6M-1.4-3V.6M1.4-3V.6M4.2-3V.6M7-3V.6" stroke="rgba(0,0,0,.14)" stroke-width=".6"/><circle cx="0" cy="-13" r="3" fill="#f3e3c0"/></g>') }),
    'attic-scarf': (a) => ({ front: neck(a, '<path d="M-8.4-2.4Q0 1.6 8.4-2.4L8.8 1Q0 5.2-8.8 1Z" fill="#c8382f"/><path d="M2.6 1.2L5.6 1L6.8 9.4L3.6 9.8Z" fill="#b02e26"/><path d="M3 4.4L6 4.2M3.3 6.6L6.3 6.4" stroke="#f3e3c0" stroke-width=".7"/><path d="M3.8 9.8v1.4M4.8 9.7v1.4M5.8 9.6v1.4" stroke="#b02e26" stroke-width=".5"/>') }),
    'attic-muffs': (a) => ({ front: `<g class="ao-hat">${band(a, '#e8a0b8', 1.3)}${cups(a, (x) => `<circle cx="${x}" cy="${a.sy}" r="${f2(3.6 * a.ss)}" fill="#ffd1e0" stroke="#fff" stroke-width="${f2(0.8 * a.ss)}" stroke-dasharray=".6 .9"/>`)}</g>` }),
    'library-glasses': (a) => ({ front: `<g class="ao-hat">${lenses(a, (x) => `<circle cx="${x}" cy="${a.ey}" r="${f2(a.er + 0.4)}" fill="rgba(255,255,255,.12)" stroke="#3a2a20" stroke-width="${f2(0.8 * a.ss)}"/>`)}<path d="M${f2(-a.ex + a.er + 0.4)} ${a.ey}Q0 ${f2(a.ey - 1.2)} ${f2(a.ex - a.er - 0.4)} ${a.ey}" stroke="#3a2a20" stroke-width="${f2(0.7 * a.ss)}" fill="none"/></g>${neck(a, '<path d="M0 0L-5-3V3ZM0 0L5-3V3Z" fill="#8a2a2e"/><circle r="1.3" fill="#6e1f22"/>')}` }),
    'library-cap': (a) => ({ front: hat(a, '<g class="ao-hat"><path d="M-6.6 0V-5Q0-6.4 6.6-5V0Q0-1.4-6.6 0Z" fill="#222228"/><path d="M0-10.6L11.4-7L0-3.4L-11.4-7Z" fill="#2c2c33"/><circle cx="0" cy="-7" r=".9" fill="#e9c46a"/><path d="M0-7L8.6-7.6L9.4-1.4" stroke="#e9c46a" stroke-width=".7" fill="none"/><rect x="8.5" y="-1.8" width="1.8" height="3" rx=".5" fill="#e9c46a"/></g>') }),
    'library-monocle': (a) => ({ front: `<g class="ao-hat"><circle cx="${a.ex}" cy="${a.ey}" r="${f2(a.er + 0.8)}" fill="rgba(255,255,255,.14)" stroke="#c9a46a" stroke-width="${f2(0.9 * a.ss)}"/><path d="M${f2(a.ex + a.er * 0.5)} ${f2(a.ey + a.er + 0.7)}Q${f2(a.ex + a.er + 3)} ${f2(a.ey + a.er + 7)} ${f2(a.ex - 1)} ${a.ny + 2}" stroke="#c9a46a" stroke-width=".55" stroke-dasharray=".8 .5" fill="none"/></g>` }),
    'sakura-pin': (a) => ({ front: hat(a, `<g class="ao-hat"><path d="M9.6-.6Q11.4-2.4 10.6-4.6Q8.6-3.6 9.6-.6Z" fill="#7cbf6a"/>${flower(6, -3.4, 2.8)}${flower(8.6, -0.6, 2.3, '#ffd2e0')}${flower(3.4, -0.8, 2.1, '#ffc4d6')}</g>`) }),
    'sakura-crown': (a) => ({ front: hat(a, `<g class="ao-hat"><path d="M-9 1.4Q0-7.4 9 1.4" stroke="#5a9a4a" stroke-width="1.2" fill="none"/><path d="M-6.6-3.2q-2.4-1.6-2.6.6q1.6 1 2.6-.6M6.8-3.2q2.4-1.6 2.6.6q-1.6 1-2.6-.6" fill="#6cb85a"/>${flower(-8, -0.4, 2.2, '#ffffff', '#f2c94c')}${flower(-4.6, -3.6, 2.3)}${flower(0, -5.2, 2.5, '#ffd2e0')}${flower(4.6, -3.6, 2.3)}${flower(8, -0.4, 2.2, '#ffffff', '#f2c94c')}</g>`) }),
    'sakura-straw': (a) => ({ front: hat(a, `<g class="ao-hat"><ellipse cx="0" cy="0" rx="13.4" ry="2.9" fill="#e6c178"/><path d="M-6.6-.4C-6.6-8.4 6.6-8.4 6.6-.4Z" fill="#ecca85"/><path d="M-5.6-5.4Q0-7.4 5.6-5.4M-10-.4Q0 2 10-.4" stroke="rgba(150,110,40,.25)" stroke-width=".5" fill="none"/><path d="M-6.6-3.2Q0-4.4 6.6-3.2L6.6-1.2Q0-2.4-6.6-1.2Z" fill="#f39ab5"/>${flower(5, -2.4, 2.4)}</g>`) }),
    'arcade-cap': (a) => ({ front: hat(a, '<g class="ao-hat"><path d="M4.6-6.6Q11-8.6 13.8-4.4Q10.4-3.6 7-2.6Z" fill="#2fc0a0"/><path d="M-8.6 0C-8.6-8-4.2-10.8 0-10.8C4.2-10.8 8.6-8 8.6 0Z" fill="#ff5ab4"/><path d="M0-10.8V0M-4.6-9.6Q-3-4-4.4 0M4.6-9.6Q3-4 4.4 0" stroke="rgba(0,0,0,.15)" stroke-width=".55" fill="none"/><circle cx="0" cy="-10.8" r="1" fill="#2fc0a0"/><rect x="-3.4" y="-2" width="6.8" height="2" rx=".8" fill="#ffd43b"/></g>') }),
    'arcade-shades': (a) => ({ front: hat(a, '<g class="ao-hat"><rect x="-9.2" y="-2.6" width="18.4" height="3.6" rx="1.5" fill="#fff"/><rect x="-9.2" y="-1.4" width="18.4" height="1.2" fill="#ff3b5c"/></g>') + `<g class="ao-hat">${lenses(a, (x) => `<rect x="${f2(x - a.er - 0.4)}" y="${f2(a.ey - a.er * 0.9)}" width="${f2(2 * a.er + 0.8)}" height="${f2(a.er * 1.8)}" rx="${f2(a.er * 0.4)}" fill="none" stroke="#ffd43b" stroke-width="${f2(0.7 * a.ss)}"/><path d="M${f2(x - a.er)} ${f2(a.ey - a.er * 0.3)}H${f2(x + a.er)}M${f2(x - a.er)} ${f2(a.ey + a.er * 0.3)}H${f2(x + a.er)}" stroke="#ffd43b" stroke-width="${f2(0.55 * a.ss)}"/>`)}</g>` }),
    'arcade-crown': (a) => ({ front: hat(a, '<g class="ao-hat" shape-rendering="crispEdges"><path d="M-7 0V-6H-5V-4H-3V-8H-1V-6H1V-8H3V-4H5V-6H7V0Z" fill="#ffd43b"/><rect x="-7" y="-1.4" width="14" height="1.4" fill="#e0a000"/><rect x="-1" y="-4" width="2" height="2" fill="#ff3b5c"/><rect x="-5.6" y="-3.2" width="1.4" height="1.4" fill="#5ff0ff"/><rect x="4.2" y="-3.2" width="1.4" height="1.4" fill="#5ff0ff"/></g>') }),
    'train-conductor': (a) => ({ front: hat(a, '<g class="ao-hat"><path d="M-9.6-6Q0-10.8 9.6-6L7.6-2L-7.6-2Z" fill="#22305a"/><rect x="-7.8" y="-2.8" width="15.6" height="3" fill="#1a2448"/><path d="M-7.8-1.3H7.8" stroke="#e9c46a" stroke-width=".55"/><path d="M-7.6 0Q0 3.4 7.6 0L7-.7Q0 2-7-.7Z" fill="#111"/><circle cx="0" cy="-4.7" r="1.3" fill="#e9c46a"/><path d="M-1.2-4.8Q-3-5.8-3.6-4.4M1.2-4.8Q3-5.8 3.6-4.4" stroke="#e9c46a" stroke-width=".6" fill="none"/></g>') }),
    'train-fedora': (a) => ({ front: hat(a, '<g class="ao-hat"><path d="M-12.4 0Q-12.4-2.2-8-2.2H8Q12.4-2.2 12.4 0Q0 1.8-12.4 0Z" fill="#5e4230"/><path d="M-7-2.2L-6.4-9Q0-11.8 6.4-9L7-2.2Z" fill="#6a4a32"/><path d="M-3-10.3Q0-8.4 3-10.3" stroke="#4a3424" stroke-width=".7" fill="none"/><rect x="-7" y="-4.2" width="14" height="2" fill="#2a1d14"/><path d="M5.4-4Q9-9.6 10.4-11.4Q9.4-7 6.4-3.6Z" fill="#c8382f"/></g>') }),
    'train-beret': (a) => ({ front: hat(a, '<g class="ao-hat" transform="rotate(-8)"><path d="M-9.2-.8C-11.4-7-3-11.2 3-10.2C9.2-9.2 11.2-5 9.2-.8Q0 1.2-9.2-.8Z" fill="#c8382f"/><path d="M-8.6-1.2Q0 .6 8.6-1.2" stroke="#a52a22" stroke-width=".8" fill="none"/><path d="M1.6-10.4L1.9-12.4" stroke="#a52a22" stroke-width="1.1" stroke-linecap="round"/></g>') }),
    'lighthouse-rainhat': (a) => ({ front: hat(a, `<g class="ao-hat"><path d="M-7.6-1C-7.6-9.4 7.6-9.4 7.6-1Z" fill="#f5c542"/><path d="M-12.2 1.6Q-10-1.6-7.6-1H7.6Q11.2-1.6 13.8 2.8Q0 3.2-12.2 1.6Z" fill="#e9b52f"/><path d="M0-7.4V-1M-4.6-6.2Q-2.6-3-3.4-1M4.6-6.2Q2.6-3 3.4-1" stroke="rgba(120,80,0,.25)" stroke-width=".5" fill="none"/><path d="M-6.6 1.6Q-6 ${f2((a.chin * 0.7) / a.hs)} -1.4 ${f2(a.chin / a.hs)}" stroke="#b78a1e" stroke-width=".6" fill="none"/></g>`) }),
    'lighthouse-captain': (a) => ({ front: hat(a, '<g class="ao-hat"><path d="M-10.2-6.4Q0-11.2 10.2-6.4L7.8-2L-7.8-2Z" fill="#f4f6f8" stroke="#c9cfd6" stroke-width=".5"/><rect x="-7.8" y="-2.8" width="15.6" height="2.8" fill="#1d2330"/><path d="M-7.6 0Q0 3.2 7.6 0L7-.6Q0 2-7-.6Z" fill="#111"/><path d="M-7-.4H7" stroke="#e9c46a" stroke-width=".5"/><path d="M0-7.4V-4M-1.4-4.8Q0-3.4 1.4-4.8M-1-6.8H1" stroke="#e9c46a" stroke-width=".6" fill="none" stroke-linecap="round"/></g>') }),
    'lighthouse-sailor': (a) => ({ front: neck(a, '<path d="M-8.6-2.6L0 3.4L8.6-2.6L8.6 .6L0 6.6L-8.6 .6Z" fill="#2a4f8a"/><path d="M-7.6-.6L0 4.8L7.6-.6" stroke="#fff" stroke-width=".55" fill="none"/><path d="M-1.6 4.8H1.6L2.6 9L0 8L-2.6 9Z" fill="#c8382f"/>') }),
    'cloud-band': (a) => ({ front: hat(a, '<g class="ao-hat"><path d="M-8.6 1.2Q0-6.2 8.6 1.2" stroke="#a9c9f0" stroke-width="1.2" fill="none"/><g class="ao-float"><path d="M-5.4-7A5.4 5.4 0 0 1 5.4-7" stroke="#ff9a9a" stroke-width=".9" fill="none"/><path d="M-4.4-7A4.4 4.4 0 0 1 4.4-7" stroke="#ffe08a" stroke-width=".9" fill="none"/><path d="M-3.4-7A3.4 3.4 0 0 1 3.4-7" stroke="#9fd8a8" stroke-width=".9" fill="none"/><g fill="#fff"><circle cx="-3.2" cy="-5.4" r="2.8"/><circle cx="0" cy="-7.2" r="3.4"/><circle cx="3.4" cy="-5.4" r="2.8"/><rect x="-3.2" y="-5.4" width="6.6" height="2.8"/></g></g></g>') }),
    'cloud-halo': (a) => ({ front: hat(a, '<g class="ao-hat ao-float"><ellipse cx="0" cy="-9.4" rx="7" ry="2" stroke="#ffd86b" stroke-width="1.6" fill="none" class="ao-halo"/></g>') }),
    'cloud-wings': (a) => ({ back: `<g transform="translate(${-a.wx} ${a.wy}) scale(${a.ws})"><path class="ao-flapL" d="M0 0C-6-6-13-5-14-1C-12-1-11 1-12.5 2.5C-10 2.5-9 4-10 6C-6 6-2 4 0 2Z" fill="#fff" stroke="#d9e6f5" stroke-width=".6"/></g><g transform="translate(${a.wx} ${a.wy}) scale(${a.ws})"><path class="ao-flapR" d="M0 0C6-6 13-5 14-1C12-1 11 1 12.5 2.5C10 2.5 9 4 10 6C6 6 2 4 0 2Z" fill="#fff" stroke="#d9e6f5" stroke-width=".6"/></g>` }),
    headphones: (a) => ({ front: `<g class="ao-hat">${band(a, '#3a4150', 2)}${cups(a, (x) => cupRect(a, x, 4.8, 7.2, '#e8ebf0'))}</g>` }),
    bow: (a) => ({ front: hat(a, '<g class="ao-hat"><path d="M4-4.6C-.4-9.4-2-1.6 4-4.6ZM4-4.6C8.4-9.4 10-1.6 4-4.6Z" fill="#ff6fa0"/><path d="M3.4-4L2-.6M4.6-4L6.2-.8" stroke="#ff6fa0" stroke-width="1.2" stroke-linecap="round"/><circle cx="4" cy="-4.6" r="1.4" fill="#e84f86"/></g>') }),
    crown: (a) => ({ front: hat(a, '<g class="ao-hat"><path d="M-6.6 0L-7.6-8L-3.6-4.6L0-10.2L3.6-4.6L7.6-8L6.6 0Z" fill="#ffd43b" stroke="#e0a800" stroke-width=".5" stroke-linejoin="round"/><rect x="-6.6" y="-1.8" width="13.2" height="1.8" fill="#e0a800"/><circle cx="0" cy="-10.2" r=".9" fill="#ff3b5c"/><circle cx="-7.6" cy="-8" r=".8" fill="#5f9bff"/><circle cx="7.6" cy="-8" r=".8" fill="#5f9bff"/></g>') }),
    wizard: (a) => ({ front: hat(a, `<g class="ao-hat"><ellipse cx="0" cy="0" rx="11" ry="2.3" fill="#4b3290"/><path d="M-6.6-.8Q-2-10 2-16.6Q4.2-19.4 6.4-16.4Q4.4-9 6.6-.8Z" fill="#6a4ac8"/><rect x="-6.6" y="-2.6" width="13.2" height="1.9" fill="#ffd43b"/>${star(0, -8, 1.6, '#ffe58a')}${star(3.4, -13.2, 1.1, '#ffe58a')}</g>`) }),
    santa: (a) => ({ front: hat(a, '<g class="ao-hat"><path d="M-8-1C-7-12 4-18 13-12.4C9.6-11 8.6-6.6 8-1Z" fill="#d93a3a"/><rect x="-9" y="-2.8" width="18" height="4" rx="2" fill="#fff"/><circle cx="13" cy="-12.4" r="2.8" fill="#fff"/></g>') }),
    party: (a) => ({ front: hat(a, '<g class="ao-hat" transform="rotate(12)"><path d="M-5.2 0L0-13L5.2 0Z" fill="#5fb3ff"/><path d="M-3.8-3.6L3.2-1.2M-2.4-7.2L2-5.6M-1.2-10.4L.9-9.6" stroke="#ffd43b" stroke-width="1.2"/><circle cx="0" cy="-13.4" r="1.8" fill="#ff6fa0"/></g>') }),
    sunglasses: (a) => ({ front: `<g class="ao-hat">${lenses(a, (x) => `<rect x="${f2(x - a.er - 0.6)}" y="${f2(a.ey - a.er * 0.9)}" width="${f2(2 * a.er + 1.2)}" height="${f2(a.er * 1.8)}" rx="${f2(a.er * 0.7)}" fill="#1d2330"/><path d="M${f2(x - a.er * 0.5)} ${f2(a.ey - a.er * 0.4)}l${f2(a.er * 0.5)} ${f2(-a.er * 0.3)}" stroke="#fff" stroke-width=".5" opacity=".7"/>`)}<path d="M${f2(-a.ex + a.er)} ${f2(a.ey - 0.4)}H${f2(a.ex - a.er)}" stroke="#1d2330" stroke-width="${f2(0.8 * a.ss)}"/></g>` }),
    sprout: (a) => ({ front: hat(a, '<g class="ao-hat"><g class="ao-sway"><path d="M0-.6V-7" stroke="#4fa83a" stroke-width="1.1" stroke-linecap="round"/><path d="M0-6C-4-9.4-7.2-7.4-7.2-5.2C-4.2-4.2-1.6-5 0-6Z" fill="#6cc24a"/><path d="M0-6.4C3.4-11 7.8-9.6 8.4-7C5.6-5.4 2-5.2 0-6.4Z" fill="#7fd35a"/></g></g>') }),
    starpin: (a) => ({ front: hat(a, `<g class="ao-hat">${star(6, -3, 3.4, '#ffd43b', 10)}<path d="M10.4-7.6v2M9.4-6.6h2" stroke="#fff" stroke-width=".5" class="ao-blink"/></g>`) }),
    'treehouse-acorn': (a) => {
      let scales = '';
      [[-1.6, 8.6], [-4.4, 7.8], [-7.2, 5.4]].forEach(([y, w], row) => {
        for (let x = -w + (row % 2) * 1.2; x < w - 1; x += 2.4) scales += `M${f2(x)} ${y}q1.2 1.5 2.4 0`;
      });
      return { front: hat(a, `<g class="ao-hat"><path d="M-.5-9.6Q-1.3-12.2.9-12.9L1.9-12Q.4-11.5.9-9.6Z" fill="#5a3a1c"/><path d="M-9.8.8C-10.2-6.6-5.4-10.2 0-10.2C5.4-10.2 10.2-6.6 9.8.8Q0 2.6-9.8.8Z" fill="#9a6631" stroke="#5e3a18" stroke-width=".6"/><path d="${scales}" stroke="#c9914f" stroke-width=".7" fill="none" stroke-linecap="round"/><path d="M-9.6.6Q0 2.4 9.6.6" stroke="#5e3a18" stroke-width="1.1" fill="none"/><path d="M-6.8-6.2Q-4.6-8.8-1.6-9.2" stroke="#fff" stroke-width=".8" stroke-linecap="round" fill="none" opacity=".3"/></g>`) };
    },
    'treehouse-leaf': (a) => {
      // a big leaf held over the head by its stalk, which comes down beside the face
      const sx = f2(0.4 * a.hs), sy = f2(a.hy - 6.2 * a.hs), ex = f2(a.sx + 1.4 * a.ss), ey = f2(a.sy + 3.4 * a.ss);
      return { front: `<g class="ao-hat"><path d="M${sx} ${sy}Q${f2(ex - 0.5 * a.ss)} ${f2(sy + 1.6 * a.ss)} ${ex} ${ey}" stroke="#6b8f2a" stroke-width="${f2(0.9 * a.ss)}" fill="none" stroke-linecap="round"/>${hat(a, '<path d="M-12.2-5.4C-10.4-11.6 9.4-13.6 12.8-6.2C11-7.2 8.8-6.4 7.4-5.4C5.8-6.8 3.4-7 1.8-6C.2-7-2.2-6.8-3.6-5.6C-5.2-6.8-7.6-6.8-9-5.4C-9.8-6.2-11.2-6.1-12.2-5.4Z" fill="#5aae3c" stroke="#367a24" stroke-width=".55" stroke-linejoin="round"/><path d="M.6-11.6L-10.4-5.8M.6-11.6L-6.2-6M.6-11.6L-.9-6.2M.6-11.6L4.4-6M.6-11.6L9.8-6.2" stroke="#367a24" stroke-width=".5" fill="none"/><path d="M-8.4-9.2Q-4.6-11.6-.4-11.9" stroke="#b6e597" stroke-width=".8" stroke-linecap="round" fill="none"/>')}</g>` };
    },
    'treehouse-binocular': (a) => ({ front: neck(a, '<path d="M-7.8-3.4Q-7.2 1.2-6 3.4M7.8-3.4Q7.2 1.2 6 3.4" stroke="#7a5230" stroke-width="1" fill="none"/><g transform="translate(0 3) scale(1.35) translate(0 -3)"><rect x="-1.6" y="2.6" width="3.2" height="3.6" rx=".6" fill="#23272d"/><circle cy="2.7" r=".9" fill="#8a929e"/><g><circle cx="-2.9" cy="4.8" r="2.9" fill="#5d6e3c" stroke="#3a4624" stroke-width=".4"/><circle cx="-2.9" cy="4.8" r="2" fill="#22262b"/><circle cx="-2.9" cy="4.8" r="1.35" fill="#7cc0e8"/><circle cx="-3.4" cy="4.3" r=".45" fill="#fff"/></g><g><circle cx="2.9" cy="4.8" r="2.9" fill="#5d6e3c" stroke="#3a4624" stroke-width=".4"/><circle cx="2.9" cy="4.8" r="2" fill="#22262b"/><circle cx="2.9" cy="4.8" r="1.35" fill="#7cc0e8"/><circle cx="2.4" cy="4.3" r=".45" fill="#fff"/></g></g>') }),
    'desert-goggles': (a) => ({
      front: `<g class="ao-hat"><path d="M${-a.sx} ${f2(a.ey - 0.4)}H${a.sx}" stroke="#6b4a2b" stroke-width="${f2(1.5 * a.ss)}"/><path d="M${f2(-a.ex + a.er)} ${a.ey}H${f2(a.ex - a.er)}" stroke="#9a6a2a" stroke-width="${f2(1.1 * a.ss)}"/>${lenses(a, (x) => `<circle cx="${x}" cy="${a.ey}" r="${f2(a.er + 0.7 * a.ss)}" fill="#c08a3a" stroke="#6e4a1a" stroke-width="${f2(0.45 * a.ss)}"/><circle cx="${x}" cy="${a.ey}" r="${f2(a.er)}" fill="rgba(255,176,64,.55)"/><path d="M${f2(x - a.er * 0.55)} ${f2(a.ey - a.er * 0.1)}A${f2(a.er * 0.6)} ${f2(a.er * 0.6)} 0 0 1 ${f2(x)} ${f2(a.ey - a.er * 0.62)}" stroke="#fff" stroke-width="${f2(0.45 * a.ss)}" fill="none" opacity=".8"/>`)}</g>${neck(a, '<path d="M-8.8-3Q0 1.4 8.8-3L9.2 1.2Q0 5.8-9.2 1.2Z" fill="#d9a55c" stroke="#9a6a2a" stroke-width=".4"/><path d="M-9-1.3Q0 3.1 9-1.3" stroke="#b5562f" stroke-width=".8" fill="none"/><path d="M-6.2 2.6L-3 3.4L-3.6 8.2L-7 7.4Z" fill="#cf9a52" stroke="#9a6a2a" stroke-width=".4"/><path d="M-6.4 5.2L-3.3 5.8" stroke="#b5562f" stroke-width=".8"/><path d="M-6.8 7.5l-.3 1.1M-5.6 7.8l-.2 1.1M-4.4 8l-.1 1.1" stroke="#9a6a2a" stroke-width=".45"/>')}`,
    }),
    'desert-coins': (a) => {
      // a chain across the forehead, ear to ear, with coins hanging from it and a medallion in the middle
      const y0 = brow(a, 1.7), w = f2(a.sx * 0.86), y1 = f2(y0 + a.er * 0.9), yc = f2(y0 - a.er);
      const q = (t) => [f2((1 - t) * (1 - t) * -w + t * t * w), f2((1 - t) * (1 - t) * y1 + 2 * t * (1 - t) * yc + t * t * y1)];
      const coin = (t, r) => { const [x, y] = q(t), cy = f2(y + r * 1.25); return `<path d="M${x} ${y}V${f2(cy - r)}" stroke="#d9a520" stroke-width="${f2(0.3 * a.ss)}"/><circle cx="${x}" cy="${cy}" r="${f2(r)}" fill="#f2c23a" stroke="#a8780f" stroke-width="${f2(0.28 * a.ss)}"/><circle cx="${f2(x - r * 0.3)}" cy="${f2(cy - r * 0.3)}" r="${f2(r * 0.3)}" fill="#fff4c0"/>`; };
      const [mx, my] = q(0.5), mr = f2(1.75 * a.ss);
      return { front: `<g class="ao-hat"><path d="M${-w} ${y1}Q0 ${yc} ${w} ${y1}" stroke="#d9a520" stroke-width="${f2(0.5 * a.ss)}" fill="none"/>${[0.1, 0.22, 0.34, 0.66, 0.78, 0.9].map((t) => coin(t, 1.05 * a.ss)).join('')}<circle cx="${mx}" cy="${f2(my + mr * 0.9)}" r="${mr}" fill="#f2c23a" stroke="#a8780f" stroke-width="${f2(0.3 * a.ss)}"/><circle cx="${mx}" cy="${f2(my + mr * 0.9)}" r="${f2(mr * 0.45)}" fill="#d9343f"/><circle cx="${f2(mx - mr * 0.15)}" cy="${f2(my + mr * 0.75)}" r="${f2(mr * 0.15)}" fill="#fff" opacity=".85"/></g>` };
    },
    'desert-fennec': (a) => ({ front: hat(a, `<g class="ao-hat"><path d="M-8.4 2.6Q0-5 8.4 2.6" stroke="#b5874a" stroke-width="1.5" fill="none"/>${both('<g transform="translate(-5.6 -2) scale(.9) translate(5.6 2)"><path d="M-7.6.4C-11.6-3.6-13-9.4-12.2-12.6C-8.8-11.8-5-8-3.4-3.6Z" fill="#e6bd84" stroke="#9a6a32" stroke-width=".6" stroke-linejoin="round"/><path d="M-7.2-1.2C-9.8-4.2-10.8-8-10.6-10.4C-8.4-9.4-6.2-7-5-4.2Z" fill="#f6b4a2"/><path d="M-8.4-1.6l1.6.2M-9-3.2l1.8-.1M-9.4-4.8l1.6-.4" stroke="#fff" stroke-width=".55" stroke-linecap="round"/></g>')}</g>`) }),
    'wizard-halfmoon': (a) => {
      const s = a.ss, r = f2(a.er * 1.12), cy = f2(a.ey + a.er * 0.25);
      return { front: `<g class="ao-hat">${lenses(a, (x) => `<path d="M${f2(x - r)} ${cy}A${r} ${r} 0 0 0 ${f2(x + r)} ${cy}Z" fill="rgba(220,235,255,.3)" stroke="#a8740e" stroke-width="${f2(0.85 * s)}" stroke-linejoin="round"/><path d="M${f2(x - r * 0.5)} ${f2(cy + r * 0.25)}l${f2(r * 0.4)} ${f2(r * 0.3)}" stroke="#fff" stroke-width="${f2(0.35 * s)}" opacity=".8"/>`)}<path d="M${f2(-a.ex + r)} ${cy}Q0 ${f2(cy - a.er * 0.6)} ${f2(a.ex - r)} ${cy}" stroke="#a8740e" stroke-width="${f2(0.7 * s)}" fill="none"/>${both(`<path d="M${f2(-a.ex - r)} ${cy}Q${f2(-a.sx - 0.8 * s)} ${f2((cy + a.ny) / 2)} ${f2(-a.sx * 0.45)} ${f2(a.ny + 0.6 * s)}" stroke="#d9a72e" stroke-width="${f2(0.5 * s)}" stroke-dasharray="${f2(0.2 * s)} ${f2(0.6 * s)}" stroke-linecap="round" fill="none"/>`)}</g>` };
    },
    'wizard-orbit': (a) => {
      // three small stars on a tilted ring above the head: the ring turns, each star turns back so it stays upright
      const stars = [[0, '#ffe58a'], [120, '#a9dcff'], [240, '#ffb8e6']].map(([t, c]) => {
        const [x, y] = pt(0, 0, 9, t);
        return `<g transform="translate(${x} ${y})"><g class="ao-unring"><circle r="2" fill="none"/><g transform="scale(1 3.6)">${star(0, 0, 1.9, c)}</g></g></g>`;
      }).join('');
      return { front: hat(a, `<g class="ao-hat"><g transform="translate(0 -7.8) scale(1 .28)"><circle r="9" fill="none" stroke="#c9b8ff" stroke-width="1.4" stroke-dasharray="1.2 2.6" opacity=".7"/><g class="ao-ring"><circle r="17" fill="none"/>${stars}</g></g></g>`) };
    },
    'wizard-crystal': (a) => ({ front: neck(a, '<g transform="translate(0 -.9)"><path d="M-7-3.2Q-3.4 2.2-.6 2.2M7-3.2Q3.4 2.2.6 2.2" stroke="#c9a040" stroke-width=".5" stroke-dasharray=".7 .35" fill="none"/><path d="M-1.1 1.8H1.1L.9 3.1H-.9Z" fill="#d4a94a"/><g class="ao-glowv ao-pulse"><path d="M0 2.8L1.9 4.2L1.9 6.8L0 8.6L-1.9 6.8L-1.9 4.2Z" fill="#9b6bff" stroke="#5d3cc0" stroke-width=".35" stroke-linejoin="round"/></g><path d="M0 2.8L-1.9 4.2L-1.9 6.8L0 8.6Z" fill="#c4a8ff"/><path d="M0 2.8V8.6" stroke="#e8dcff" stroke-width=".3"/><path d="M-1.2 4.6V6.4" stroke="#fff" stroke-width=".35" opacity=".9"/></g>') }),
    'lab-goggles': (a) => {
      const s = a.ss, x0 = f2(-a.ex - a.er - 1.3 * s), x1 = -x0, y0 = f2(a.ey - a.er * 1.05), y1 = f2(a.ey + a.er * 1.05), r = f2(a.er * 0.85), n = f2(1.4 * s);
      return { front: `<g class="ao-hat"><path d="M${f2(-a.sx * 0.92)} ${a.ey}H${x0}M${x1} ${a.ey}H${f2(a.sx * 0.92)}" stroke="#2b2f36" stroke-width="${f2(1.5 * s)}"/><path d="M${f2(x0 + r)} ${y0}H${f2(x1 - r)}Q${x1} ${y0} ${x1} ${f2(y0 + r)}V${f2(y1 - r)}Q${x1} ${y1} ${f2(x1 - r)} ${y1}H${n}Q0 ${f2(y1 - n)} ${-n} ${y1}H${f2(x0 + r)}Q${x0} ${y1} ${x0} ${f2(y1 - r)}V${f2(y0 + r)}Q${x0} ${y0} ${f2(x0 + r)} ${y0}Z" fill="rgba(170,225,255,.32)" stroke="#3f7f6a" stroke-width="${f2(1.1 * s)}" stroke-linejoin="round"/><path d="M${f2(x0 + r * 1.2)} ${f2(y1 - r * 0.6)}L${f2(x0 + r * 2.4)} ${f2(y0 + r * 0.4)}M${f2(x0 + r * 2.2)} ${f2(y1 - r * 0.4)}L${f2(x0 + r * 2.9)} ${f2(y0 + r * 0.9)}" stroke="#fff" stroke-width="${f2(0.45 * s)}" opacity=".75" stroke-linecap="round"/>${[-1, 1].map((k) => `<circle cx="${f2(k * (a.ex + a.er * 0.2))}" cy="${f2(y0 - 0.05 * s)}" r="${f2(0.32 * s)}" fill="#1f4a3c"/><circle cx="${f2(k * (a.ex - a.er * 0.4))}" cy="${f2(y0 - 0.05 * s)}" r="${f2(0.32 * s)}" fill="#1f4a3c"/>`).join('')}</g>` };
    },
    'lab-loupe': (a) => {
      const s = a.ss, y = brow(a, 1.55), lx = -a.ex, ro = f2(a.er * 1.22), ri = f2(a.er * 0.95);
      return { front: `<g class="ao-hat"><path d="M${f2(-a.sx * 0.8)} ${f2(y + 0.8 * s)}Q0 ${f2(y - 1.8 * s)} ${f2(a.sx * 0.8)} ${f2(y + 0.8 * s)}" stroke="#3a4150" stroke-width="${f2(1.5 * s)}" fill="none"/><rect x="${f2(lx - 1.3 * s)}" y="${f2(y - 1.6 * s)}" width="${f2(2.6 * s)}" height="${f2(1.6 * s)}" rx="${f2(0.4 * s)}" fill="#59626f"/><circle cx="${f2(lx + 1.3 * s)}" cy="${f2(y - 0.8 * s)}" r="${f2(0.45 * s)}" fill="#c9a040"/><path d="M${lx} ${f2(y - 0.2 * s)}V${f2(a.ey - ro + 0.2 * s)}" stroke="#59626f" stroke-width="${f2(0.8 * s)}"/><circle cx="${lx}" cy="${a.ey}" r="${ro}" fill="#2b3038"/><circle cx="${lx}" cy="${a.ey}" r="${ri}" fill="rgba(200,235,255,.3)" stroke="#c9a040" stroke-width="${f2(0.35 * s)}"/><path d="M${f2(lx - ri * 0.6)} ${f2(a.ey - ri * 0.1)}A${f2(ri * 0.62)} ${f2(ri * 0.62)} 0 0 1 ${f2(lx - ri * 0.05)} ${f2(a.ey - ri * 0.62)}" stroke="#fff" stroke-width="${f2(0.4 * s)}" fill="none" opacity=".85"/></g>` };
    },
    'lab-bulb': (a) => ({ front: hat(a, '<g class="ao-hat"><g class="ao-float"><g transform="translate(0 1.2)"><g class="ao-pulse" stroke="#ffcf3a" stroke-width=".8" stroke-linecap="round"><path d="M-5.2-8.6H-6.8M5.2-8.6H6.8M-4.4-11.6L-5.6-12.4M4.4-11.6L5.6-12.4M-4.4-5.6L-5.6-4.8M4.4-5.6L5.6-4.8"/></g><path d="M0-12.2C-2.4-12.2-3.5-10.4-3.5-8.9C-3.5-7.4-2.4-6.6-1.9-5.5V-4.6H1.9V-5.5C2.4-6.6 3.5-7.4 3.5-8.9C3.5-10.4 2.4-12.2 0-12.2Z" fill="#fff1a0" stroke="#d9a400" stroke-width=".5" class="ao-glowy"/><path d="M-.9-5.6V-7.8L-.4-8.8L.3-7.8L.9-8.8V-5.6" stroke="#e08a00" stroke-width=".4" fill="none" stroke-linejoin="round"/><path d="M-2.2-9.8Q-2-11-.8-11.4" stroke="#fff" stroke-width=".6" fill="none" stroke-linecap="round"/><rect x="-1.9" y="-4.7" width="3.8" height="2.2" rx=".5" fill="#9aa3ad" stroke="#5e6670" stroke-width=".35"/><path d="M-1.9-4H1.9M-1.9-3.2H1.9" stroke="#5e6670" stroke-width=".3"/><path d="M-.9-2.5H.9L.4-1.9H-.4Z" fill="#5e6670"/></g></g></g>') }),
    'tropic-lei': (a) => {
      const cols = ['#ff6fa0', '#ffd43b', '#ffffff', '#ff8a3d', '#c77dff'];
      let leaves = '', flowers = '';
      for (let i = 0; i < 11; i++) {
        const x = -9 + i * 1.8, y = f2(-3 + 6.6 * (1 - (x / 9) ** 2)), c = cols[i % cols.length];
        if (i % 2) leaves += `<ellipse cx="${f2(x)}" cy="${f2(y + 1.4)}" rx="1.4" ry=".6" fill="#3fa34a" transform="rotate(${f2(-x * 6)} ${f2(x)} ${f2(y + 1.4)})"/>`;
        let p = '';
        for (let k = 0; k < 5; k++) { const [px, py] = pt(x, y, 0.95, k * 72 - 90 + i * 17); p += `<circle cx="${px}" cy="${py}" r=".95" fill="${c}" stroke="rgba(120,40,60,.35)" stroke-width=".25"/>`; }
        flowers += `${p}<circle cx="${f2(x)}" cy="${y}" r=".5" fill="${c === '#ffd43b' ? '#e0781a' : '#ffd43b'}"/>`;
      }
      return { front: neck(a, leaves + flowers) };
    },
    'tropic-pineapple': (a) => {
      let marks = '';
      [[-2.4, [-3.6, -1.2, 1.2, 3.6]], [-4.6, [-4.8, -2.4, 0, 2.4, 4.8]], [-6.8, [-3.6, -1.2, 1.2, 3.6]], [-8.8, [-2.4, 0, 2.4]]].forEach(([y, xs]) => xs.forEach((x) => { marks += `M${f2(x - 0.8)} ${f2(y - 0.6)}L${x} ${y}L${f2(x + 0.8)} ${f2(y - 0.6)}`; }));
      return { front: hat(a, `<g class="ao-hat"><path d="M0-9C-2-11.4-3.6-12.6-5.6-12.2C-4-11.4-2.4-10.2-1.6-8.4ZM0-9C2-11.4 3.6-12.6 5.6-12.2C4-11.4 2.4-10.2 1.6-8.4Z" fill="#3f9a3a" stroke="#256a22" stroke-width=".35"/><path d="M0-8.6C-1-10.8-1.2-12.4 0-13C1.2-12.4 1-10.8 0-8.6ZM-1.2-8.6C-2.6-10-3.2-11.6-2.6-12.6C-1.4-11.8-.8-10.4-.4-8.6ZM1.2-8.6C2.6-10 3.2-11.6 2.6-12.6C1.4-11.8.8-10.4.4-8.6Z" fill="#5cb848" stroke="#256a22" stroke-width=".35"/><path d="M-6.6.4C-7.4-5.2-4.6-9.2 0-9.2C4.6-9.2 7.4-5.2 6.6.4Q0 2-6.6.4Z" fill="#f6b62e" stroke="#b9780c" stroke-width=".5"/><path d="${marks}" stroke="#c9840f" stroke-width=".5" fill="none" stroke-linejoin="round"/><path d="M-5-5.6Q-4.2-7.6-2.6-8.4" stroke="#fff2b0" stroke-width=".7" stroke-linecap="round" fill="none" opacity=".8"/></g>`) };
    },
    'tropic-shells': (a) => {
      const cowrie = (x, y, r) => `<g transform="rotate(${f2(-x * 7)} ${x} ${y})"><ellipse cx="${x}" cy="${y}" rx="1.1" ry="1.55" fill="#fbf3e6" stroke="#b59a7a" stroke-width=".3"/><path d="M${x} ${f2(y - 0.95)}V${f2(y + 0.95)}" stroke="#b59a7a" stroke-width=".35"/></g>`;
      let shells = '';
      [-6.6, -4.2, 4.2, 6.6].forEach((x) => { const y = f2(-3 + 5.6 * (1 - (x / 8.6) ** 2)); shells += cowrie(x, y); });
      return { front: neck(a, `<path d="M-8.6-3Q0 5.6 8.6-3" stroke="#8a6a4a" stroke-width=".5" fill="none"/>${shells}<circle cx="-2" cy="1.9" r=".5" fill="#5fc8d0"/><circle cx="2" cy="1.9" r=".5" fill="#5fc8d0"/><g transform="translate(0 2) scale(1.2)"><path d="M0 0L-3.4 3Q-3.2 4.6-2.4 5Q-1.2 5.8 0 5.4Q1.2 5.8 2.4 5Q3.2 4.6 3.4 3Z" fill="#ffc2a8" stroke="#d07a5a" stroke-width=".35" stroke-linejoin="round"/><path d="M0 .2L-2.4 4.8M0 .2L-1.2 5.3M0 .2V5.4M0 .2L1.2 5.3M0 .2L2.4 4.8" stroke="#e08a6a" stroke-width=".3"/><path d="M-1 0H1L.6.8H-.6Z" fill="#ffb08e"/></g>`) };
    },
    'igloo-ushanka': (a) => {
      // a fur crown on the hat's base, and two flaps hanging from its sides down over the ears
      const cw = 7.8 * a.hs, ty = f2(a.hy - 2.4 * a.hs), w = 5 * a.ss;
      const flap = (k) => { const fx = Math.max(a.sx, cw + w * 0.1), by = f2(a.sy + 4.2 * a.ss); const p = (x) => f2(k * x); return `<path d="M${p(cw - w * 0.5)} ${ty}L${p(cw + w * 0.5)} ${ty}L${p(fx + w * 0.5)} ${f2(by - w * 0.5)}Q${p(fx + w * 0.5)} ${by} ${p(fx)} ${by}Q${p(fx - w * 0.5)} ${by} ${p(fx - w * 0.5)} ${f2(by - w * 0.5)}Z" fill="#7a5a44" stroke="#4a3426" stroke-width="${f2(0.45 * a.ss)}" stroke-linejoin="round"/><path d="M${p(fx - w * 0.45)} ${f2(by - w * 0.4)}Q${p(fx)} ${f2(by + w * 0.05)} ${p(fx + w * 0.45)} ${f2(by - w * 0.4)}" stroke="#efe4d0" stroke-width="${f2(1 * a.ss)}" fill="none" stroke-linecap="round"/>`; };
      return { front: `<g class="ao-hat">${flap(-1)}${flap(1)}${hat(a, `<path d="M-8.2-1.6C-8.6-8.6-4.6-11.2 0-11.2C4.6-11.2 8.6-8.6 8.2-1.6Z" fill="#7a5a44" stroke="#4a3426" stroke-width=".5"/><path d="M-5-9.4l.6 1M-1.6-10.4l.4 1M2-10.2l.2 1M5.2-9l-.4 1M-6.6-6.4l.6.8M6.6-6.2l-.6.8" stroke="#a07a5e" stroke-width=".6" stroke-linecap="round"/><rect x="-9.4" y="-6.2" width="18.8" height="6.4" rx="3" fill="#efe4d0" stroke="#b9a684" stroke-width=".5"/><path d="M-7.6-4.6l.6.6M-5-5l.4.6M5-5l-.4.6M7.6-4.6l-.6.6M-7.4-1.6l.8-.4M7.4-1.6l-.8-.4" stroke="#c9b694" stroke-width=".5" stroke-linecap="round"/><g transform="translate(0 -3)" stroke="#4f93c8" stroke-width=".6" stroke-linecap="round" fill="none"><path d="M0-2V2M-1.73-1L1.73 1M-1.73 1L1.73-1"/><path d="M-.5-1.6L0-1.1L.5-1.6M-.5 1.6L0 1.1L.5 1.6"/></g><circle cx="0" cy="-3" r=".5" fill="#ffd43b"/>`)}</g>` };
    },
    'igloo-icecrown': (a) => {
      const spikes = [[-6.6, 5.6], [-4.4, 8.2], [-2.2, 6.4], [0, 9.8], [2.2, 6.4], [4.4, 8.2], [6.6, 5.6]];
      const ice = spikes.map(([x, h]) => `<path d="M${f2(x - 1.35)} -1.4L${x} ${f2(-1.4 - h)}L${f2(x + 1.35)} -1.4Z" fill="#cdeeff" stroke="#5a9fd0" stroke-width=".45" stroke-linejoin="round"/><path d="M${f2(x - 0.55)} -2.2L${f2(x - 0.1)} ${f2(-1.4 - h * 0.7)}" stroke="#fff" stroke-width=".4" stroke-linecap="round"/>`).join('');
      return { front: hat(a, `<g class="ao-hat ao-ice">${ice}<path d="M-8-2.6Q0-4.2 8-2.6L8.2.4Q0-1.2-8.2.4Z" fill="#9fd6f5" stroke="#5a9fd0" stroke-width=".45"/><path d="M-5.6-.8l.4 1.8.5-1.9M-.6-1.3l.5 2 .5-2M4.4-.9l.4 1.6.5-1.7" fill="#cdeeff" stroke="#5a9fd0" stroke-width=".35" stroke-linejoin="round"/><path d="M-5.4-11.8v2.2M-6.5-10.7h2.2" stroke="#fff" stroke-width=".5" class="ao-blink"/></g>`) };
    },
    'igloo-antlers': (a) => {
      const antler = 'M-4.8-2.2Q-6-6-9.2-12.2M-6.6-6.6Q-5-8.6-4.4-11M-8-9.6Q-10.4-9.8-11.8-8.8M-5.8-4.4Q-8-4.6-9.6-5.8';
      return { front: hat(a, `<g class="ao-hat"><path d="M-8.4 2.6Q0-5 8.4 2.6" stroke="#6b4426" stroke-width="1.5" fill="none"/>${both(`<path d="${antler}" stroke="#5a3520" stroke-width="2.4" stroke-linecap="round" fill="none"/><path d="${antler}" stroke="#a8703f" stroke-width="1.3" stroke-linecap="round" fill="none"/>`)}</g>`) };
    },
    'catcafe-fishpin': (a) => ({ front: hat(a, '<g class="ao-hat"><g transform="translate(6.6 -3) rotate(-24)"><path d="M2.6 0L5.4-2.4Q5-.2 5.4 2.4Z" fill="#4a8ed0" stroke="#2a5f94" stroke-width=".35" stroke-linejoin="round"/><path d="M-4 0C-2.6-2.4 1.6-2.6 3 0C1.6 2.6-2.6 2.4-4 0Z" fill="#6fb4e8" stroke="#2a5f94" stroke-width=".4"/><path d="M-3.4.6C-2 1.8 1.4 1.8 2.6.4C1.2 1.2-2 1.4-3.4.6Z" fill="#d8eefc"/><path d="M-1.6-1.4Q-1 0-1.6 1.4" stroke="#2a5f94" stroke-width=".35" fill="none"/><path d="M0-.8q.5.4 1 0M.6.2q.5.4 1 0M0 1q.4.3.8 0" stroke="#a8d4f5" stroke-width=".3" fill="none"/><circle cx="-2.7" cy="-.4" r=".55" fill="#fff"/><circle cx="-2.8" cy="-.4" r=".3" fill="#16324e"/><path d="M-.6-2.1L.6-3.2L1.4-2" fill="#4a8ed0"/></g></g>') }),
    'catcafe-bell': (a) => ({ front: neck(a, '<path d="M-8.6-3Q0 1.2 8.6-3L8.8-.8Q0 3.6-8.8-.8Z" fill="#e03a4a" stroke="#a02232" stroke-width=".45"/><path d="M-8-1.9Q0 2.2 8-1.9" stroke="#ff8a96" stroke-width=".4" fill="none" stroke-dasharray=".6 .6"/><g class="ao-swing"><circle cx="0" cy="1.7" r=".75" fill="none" stroke="#c99a1a" stroke-width=".5"/><circle cx="0" cy="4.2" r="2.4" fill="#f5c542" stroke="#a8780f" stroke-width=".45"/><path d="M-2.3 3.9H2.3" stroke="#a8780f" stroke-width=".45"/><circle cx="0" cy="5.2" r=".55" fill="#6e4e0a"/><path d="M0 5.6V6.5" stroke="#6e4e0a" stroke-width=".4"/><path d="M-1.4 3.1Q-1 2.3-.2 2.1" stroke="#fff" stroke-width=".5" fill="none" stroke-linecap="round" opacity=".9"/></g>') }),
    'catcafe-whiskers': (a) => {
      const k = a.er / 2.3, y = f2(a.ey + a.er * 1.25), x0 = f2(a.ex + a.er * 0.9);
      const side = `<path d="M${x0} ${f2(y - 0.6 * k)}Q${f2(x0 + 3 * k)} ${f2(y - 1.8 * k)} ${f2(x0 + 5.8 * k)} ${f2(y - 2.2 * k)}M${x0} ${f2(y + 0.2 * k)}Q${f2(x0 + 3 * k)} ${f2(y - 0.1 * k)} ${f2(x0 + 6.2 * k)} ${f2(y + 0.2 * k)}M${x0} ${f2(y + 1 * k)}Q${f2(x0 + 3 * k)} ${f2(y + 1.6 * k)} ${f2(x0 + 5.6 * k)} ${f2(y + 2.6 * k)}" stroke="#3a2a20" stroke-width="${f2(0.42 * k)}" stroke-linecap="round" fill="none" opacity=".85"/>`;
      return { front: `${both(side)}<path d="M${f2(-1.05 * k)} ${f2(y - 0.55 * k)}Q0 ${f2(y - 0.8 * k)} ${f2(1.05 * k)} ${f2(y - 0.55 * k)}L0 ${f2(y + 0.6 * k)}Z" fill="#ff8fb0" stroke="#c85a7e" stroke-width="${f2(0.3 * k)}" stroke-linejoin="round"/>` };
    },
    'clocktower-goggles': (a) => {
      const s = a.ss, y = brow(a, 1.85), r = f2(a.er * 0.92);
      return { front: `<g class="ao-hat"><path d="M${f2(-a.sx * 0.82)} ${f2(y + 0.6 * s)}Q0 ${f2(y - 1.6 * s)} ${f2(a.sx * 0.82)} ${f2(y + 0.6 * s)}" stroke="#5a3a24" stroke-width="${f2(1.7 * s)}" fill="none"/><rect x="${f2(-a.ex + r * 0.6)}" y="${f2(y - 0.6 * s)}" width="${f2(2 * a.ex - r * 1.2)}" height="${f2(1.2 * s)}" fill="#9a6a24"/>${lenses(a, (x) => `<circle cx="${x}" cy="${y}" r="${f2(r + 0.8 * s)}" fill="#c9963a" stroke="#6e4a14" stroke-width="${f2(0.45 * s)}"/><circle cx="${x}" cy="${y}" r="${f2(r * 0.78)}" fill="#e89a2e" stroke="#6e4a14" stroke-width="${f2(0.3 * s)}"/><circle cx="${f2(x - r * 0.25)}" cy="${f2(y - r * 0.25)}" r="${f2(r * 0.28)}" fill="#ffe7a8"/>${[45, 135, 225, 315].map((t) => { const [px, py] = pt(x, y, r + 0.35 * s, t); return `<circle cx="${px}" cy="${py}" r="${f2(0.28 * s)}" fill="#6e4a14"/>`; }).join('')}`)}</g>` };
    },
    'clocktower-tophat': (a) => ({ front: hat(a, `<g class="ao-hat"><path d="M-6.8-1.8L-7.2-11.4Q0-12.4 7.2-11.4L6.8-1.8Z" fill="#2e2630" stroke="#6a5a6e" stroke-width=".45"/><ellipse cx="0" cy="-11.4" rx="7.2" ry=".95" fill="#3e3442" stroke="#6a5a6e" stroke-width=".4"/><path d="M-5.6-10.2V-3.6" stroke="#5a4a5e" stroke-width=".8" stroke-linecap="round"/><path d="M-6.9-5.4H6.9V-2.2H-6.9Z" fill="#8a4a2a"/><path d="M-11.6 0Q-11.8-2.2-7.6-2.2H7.6Q11.8-2.2 11.6 0Q0 2-11.6 0Z" fill="#2e2630" stroke="#6a5a6e" stroke-width=".45"/><g class="ao-spin">${gear(3.6, -4.4, 2.8, 9, '#d9a84a', '#6e4a14')}</g><g class="ao-spin ao-rev">${gear(-0.3, -3.6, 1.7, 7, '#b8743a', '#5a3214')}</g></g>`) }),
    'clocktower-key': (a) => {
      // a wind-up key out of the back, up to the right: the bow turns round the shaft
      const [x, y] = pt(0, 0, a.R - 2.4 * a.ss, -30);
      return { back: `<path d="M0 0L${x} ${y}" stroke="#8a6214" stroke-width="${f2(2.4 * a.ss)}"/><path d="M0 0L${x} ${y}" stroke="#d9a84a" stroke-width="${f2(1.5 * a.ss)}"/><g transform="translate(${x} ${y}) rotate(-30) scale(${f2(1.15 * a.ss)})"><rect x="-1.4" y="-1.1" width="1.6" height="2.2" rx=".4" fill="#c9963a" stroke="#6e4a14" stroke-width=".35"/><g class="ao-turn"><path d="M0-.6C.6-3.4 2.4-5.8 4.4-5.4C6.2-5 5.8-2.2 3.4-1.2C2-.6 1.2-.4 0-.6ZM0 .6C.6 3.4 2.4 5.8 4.4 5.4C6.2 5 5.8 2.2 3.4 1.2C2 .6 1.2.4 0 .6Z" fill="#e0b04a" stroke="#6e4a14" stroke-width=".45" stroke-linejoin="round"/><path d="M1.6-2.6Q2.6-4.2 3.8-4.2M1.6 2.6Q2.6 4.2 3.8 4.2" stroke="#fff3c4" stroke-width=".45" fill="none" stroke-linecap="round"/></g></g>` };
    },
    'mine-helmet': (a) => ({ front: hat(a, '<g class="ao-hat"><path d="M-8.6-.8C-8.6-8.4-4.4-10.8 0-10.8C4.4-10.8 8.6-8.4 8.6-.8Z" fill="#f2c230" stroke="#a87e0c" stroke-width=".5"/><path d="M0-10.8V-7.8M-5.4-9.6Q-4.4-6-4.6-.8M5.4-9.6Q4.4-6 4.6-.8" stroke="#d9a816" stroke-width=".7" fill="none"/><path d="M-11 .4Q0-2.6 11 .4Q0 2.6-11 .4Z" fill="#e0b020" stroke="#a87e0c" stroke-width=".45"/><path d="M-6.6-7.4Q-5-9.6-2.4-10.2" stroke="#fff6c8" stroke-width=".7" stroke-linecap="round" fill="none"/><circle cx="0" cy="-5.2" r="3.4" fill="#fff6b0" opacity=".25" class="ao-pulse"/><rect x="-2.6" y="-7.4" width="5.2" height="4.4" rx="1.4" fill="#3d4248" stroke="#22262b" stroke-width=".4"/><circle cx="0" cy="-5.2" r="1.6" fill="#fff6c0" stroke="#c9ced6" stroke-width=".45" class="ao-glowy"/></g>') }),
    'mine-pickaxe': (a) => {
      // a pickaxe slung across the back: the iron head up past the right shoulder, the handle's end down on the left
      const [x1, y1] = pt(0, 0, a.R * 0.82, 120), [x2, y2] = pt(0, 0, a.R * 1.03, -60);
      return { back: `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="#6e4620" stroke-width="${f2(2.1 * a.ss)}" stroke-linecap="round"/><path d="M${x1} ${y1}L${x2} ${y2}" stroke="#b07a42" stroke-width="${f2(1.2 * a.ss)}" stroke-linecap="round"/><g transform="translate(${x2} ${y2}) rotate(-60) scale(${a.ss})"><path d="M1.2 0C1.2-3-.8-5.6-3.8-7.4C-2-4.8-1.4-2.2-1.4 0C-1.4 2.2-2 4.8-3.8 7.4C-.8 5.6 1.2 3 1.2 0Z" fill="#9aa3ad" stroke="#4a525c" stroke-width=".45" stroke-linejoin="round"/><path d="M.2-1.6Q-.6-4-2.2-5.6" stroke="#e4e8ec" stroke-width=".45" fill="none" stroke-linecap="round"/><rect x="-1.6" y="-1.3" width="2.4" height="2.6" rx=".4" fill="#5e6670"/></g>` };
    },
    'mine-crystal': (a) => ({ front: hat(a, '<g class="ao-hat"><g transform="translate(6.6 -1.6) rotate(14)"><path d="M-3.4.6L-2.8-.6L2.6-.6L3.4.6Z" fill="#6e5a4a"/><g class="ao-glowc ao-pulse"><path d="M-.9-.4L-1.2-5.6L0-7.6L1.2-5.6L.9-.4Z" fill="#5ff0e0" stroke="#1f9aa8" stroke-width=".35" stroke-linejoin="round"/><path d="M-1.6-.4L-3.6-3.6L-3.2-5L-2-3.8L-.9-.4Z" fill="#9b8cff" stroke="#5a4ac0" stroke-width=".35" stroke-linejoin="round"/><path d="M1.2-.4L2.8-2.8L3.6-2.6L3.2-1.2L2.4-.4Z" fill="#7fd8ff" stroke="#2a7ab0" stroke-width=".35" stroke-linejoin="round"/></g><path d="M0-7.6L0-.6L-1.2-5.6Z" fill="#d4fff8" opacity=".75"/></g><path d="M3.4-9.4v1.8M2.5-8.5h1.8" stroke="#fff" stroke-width=".45" class="ao-blink"/></g>') }),
    'backstage-rose': (a) => {
      const k = a.ss, x = a.mx, y = a.my;
      return { front: `<g class="ao-hat">${at(x, y, k, '<path d="M4.4-.2L-3.6.6" stroke="#3f8a3a" stroke-width=".8" stroke-linecap="round"/><path d="M1.6 0l.4-.8M-1 .3l-.3.8" stroke="#3f8a3a" stroke-width=".5" stroke-linecap="round"/><path d="M-1.4.4C-2 1.8-3.4 2.4-4.4 2C-3.8 1-2.8.4-1.4.4Z" fill="#4fa83a" stroke="#2f6e22" stroke-width=".3"/><path d="M-3.4.6L-4.4-.4M-3.4.6L-4.6 1.2M-3.4.6L-4 1.8" stroke="#3f8a3a" stroke-width=".6" stroke-linecap="round"/><circle cx="-5.6" cy="-.2" r="2.3" fill="#d42a3e" stroke="#8a1020" stroke-width=".4"/><path d="M-5.6-.2m-1.2 0a1.2 1.1 0 1 1 1.8 1M-5.6-1.6Q-3.6-1.4-3.8.6M-7.6-.8Q-7.4-2.2-5.8-2.3" stroke="#8a1020" stroke-width=".4" fill="none" stroke-linecap="round"/><path d="M-6.4-1.2Q-6.6-2-5.8-2" stroke="#ff8a96" stroke-width=".4" fill="none" stroke-linecap="round"/>')}</g>` };
    },
    'backstage-bowtie': (a) => {
      let seq = '';
      [[-4.2, -1.2], [-3, .8], [-4.6, 1.2], [-2.2, -.8], [-3.4, -.4], [-1.8, .9]].forEach(([x, y], i) => { seq += `<circle cx="${x}" cy="${y}" r=".45" fill="${i % 2 ? '#fff6c0' : '#c98f10'}"/><circle cx="${-x}" cy="${-y}" r=".45" fill="${i % 2 ? '#c98f10' : '#fff6c0'}"/>`; });
      return { front: neck(a, `<g transform="translate(0 1)"><path d="M0 0L-5.6-3.2C-6.4-1.2-6.4 1.2-5.6 3.2ZM0 0L5.6-3.2C6.4-1.2 6.4 1.2 5.6 3.2Z" fill="#f0bf2e" stroke="#8a620a" stroke-width=".45" stroke-linejoin="round"/>${seq}<rect x="-1.3" y="-1.5" width="2.6" height="3" rx=".7" fill="#e0a81e" stroke="#8a620a" stroke-width=".4"/><circle cx="-.3" cy="-.6" r=".35" fill="#fff6c0"/></g>${star(-7.4, -1.6, 1.2, '#fff').replace('/>', ' class="ao-blink"/>')}${star(7.2, 3.6, 0.9, '#fff').replace('/>', ' class="ao-blink" style="animation-delay:-.8s"/>')}`) };
    },
    'backstage-stars': (a) => {
      const s = a.ss, r = f2(Math.min(a.er * 1.6, a.ex * 1.16)), cy = f2(a.ey + a.er * 0.12);
      return { front: `<g class="ao-hat"><path d="M${f2(-a.sx * 0.88)} ${f2(cy - 0.4 * s)}H${f2(a.sx * 0.88)}" stroke="#d93a8a" stroke-width="${f2(0.6 * s)}"/>${lenses(a, (x) => `${star(x, cy, r, '#ff4fa8').replace('/>', ` stroke="#a8206a" stroke-width="${f2(0.4 * s)}"/>`)}${star(x, f2(cy + r * 0.04), f2(r * 0.72), 'rgba(40,16,48,.88)')}<path d="M${f2(x - r * 0.3)} ${f2(cy - r * 0.05)}l${f2(r * 0.22)} ${f2(-r * 0.22)}" stroke="#fff" stroke-width="${f2(0.35 * s)}" stroke-linecap="round" opacity=".8"/>`)}</g>` };
    },
    'spy-disguise': (a) => {
      const s = a.ss, k = a.er / 2.3, r = f2(a.er + 0.5 * s), ny = f2(a.ey + a.er * 1.15);
      return { front: `<g class="ao-hat">${lenses(a, (x) => `<path d="M${f2(x - r)} ${f2(a.ey - r - 0.9 * k)}Q${x} ${f2(a.ey - r - 2.4 * k)} ${f2(x + r)} ${f2(a.ey - r - 1.1 * k)}" stroke="#1d1d22" stroke-width="${f2(1.2 * k)}" stroke-linecap="round" fill="none"/><circle cx="${x}" cy="${a.ey}" r="${r}" fill="rgba(255,255,255,.12)" stroke="#1d1d22" stroke-width="${f2(0.9 * s)}"/>`)}<path d="M${f2(-a.ex + r)} ${a.ey}H${f2(a.ex - r)}M${f2(-a.ex - r)} ${f2(a.ey - 0.3)}H${-a.sx}M${f2(a.ex + r)} ${f2(a.ey - 0.3)}H${a.sx}" stroke="#1d1d22" stroke-width="${f2(0.8 * s)}"/><ellipse cx="0" cy="${ny}" rx="${f2(1.6 * k)}" ry="${f2(1.9 * k)}" fill="#f7a08a" stroke="#c46a56" stroke-width="${f2(0.35 * k)}"/><circle cx="${f2(-0.5 * k)}" cy="${f2(ny - 0.8 * k)}" r="${f2(0.45 * k)}" fill="#fff" opacity=".6"/>${at(0, f2(ny + 1.9 * k), k, '<path d="M0 0C-1-.6-3-.4-4 .6C-3 1.6-1 1.6 0 .8C1 1.6 3 1.6 4 .6C3-.4 1-.6 0 0Z" fill="#1d1d22"/>')}</g>` };
    },
    'spy-nvg': (a) => {
      const s = a.ss, ro = f2(a.er * 1.08), y = brow(a, 2.3);
      return { front: `<g class="ao-hat">${band(a, '#2b3038', 1.6)}<rect x="${f2(-1.4 * s)}" y="${f2(y - 1 * s)}" width="${f2(2.8 * s)}" height="${f2(a.ey - y)}" rx="${f2(0.5 * s)}" fill="#3a414b" stroke="#1a1e24" stroke-width="${f2(0.35 * s)}"/><rect x="${f2(-a.ex)}" y="${f2(a.ey - ro * 0.5)}" width="${f2(2 * a.ex)}" height="${f2(ro)}" fill="#3a414b"/>${lenses(a, (x) => `<circle cx="${x}" cy="${a.ey}" r="${ro}" fill="#2e343c" stroke="#14171c" stroke-width="${f2(0.45 * s)}"/><circle cx="${x}" cy="${a.ey}" r="${f2(ro * 0.68)}" fill="#3a414b"/><circle cx="${x}" cy="${a.ey}" r="${f2(ro * 0.52)}" fill="#6bff8a" class="ao-glowg ao-pulse"/><circle cx="${f2(x - ro * 0.2)}" cy="${f2(a.ey - ro * 0.2)}" r="${f2(ro * 0.16)}" fill="#eaffee"/>`)}</g>` };
    },
    'spy-radio': (a) => {
      // a field radio on the back: the box shows past the left side, its whip antenna up above the left shoulder
      const s = a.ss, bx = f2(-a.R * 1.02), by = f2(-a.R * 0.1), bw = f2(a.R * 0.9), bh = f2(a.R * 0.7), ax = f2(bx + 1.6 * s), ty = f2(-a.R * 1.14);
      return { back: `<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="${f2(1.2 * s)}" fill="#5a6b3a" stroke="#34401f" stroke-width="${f2(0.5 * s)}"/><rect x="${f2(bx + 1.2 * s)}" y="${f2(by + 1.4 * s)}" width="${f2(4 * s)}" height="${f2(2.6 * s)}" rx="${f2(0.4 * s)}" fill="#2a3018"/><circle cx="${f2(bx + 2.2 * s)}" cy="${f2(by + 6 * s)}" r="${f2(1 * s)}" fill="#c9cfd8" stroke="#34401f" stroke-width="${f2(0.3 * s)}"/><circle cx="${f2(bx + 4.4 * s)}" cy="${f2(by + 6 * s)}" r="${f2(0.7 * s)}" fill="#c9cfd8" stroke="#34401f" stroke-width="${f2(0.3 * s)}"/><path d="M${ax} ${by}L${f2(ax - 1.2 * s)} ${ty}" stroke="#2a2e34" stroke-width="${f2(0.6 * s)}" stroke-linecap="round"/><path d="M${f2(ax - 0.3 * s)} ${f2(by - 4 * s)}l${f2(1.1 * s)} ${f2(0.1 * s)}M${f2(ax - 0.6 * s)} ${f2(by - 8 * s)}l${f2(1.1 * s)} ${f2(0.1 * s)}" stroke="#2a2e34" stroke-width="${f2(0.4 * s)}"/><circle cx="${f2(ax - 1.2 * s)}" cy="${ty}" r="${f2(0.8 * s)}" fill="#ff3b4a" class="ao-blink"/><circle cx="${f2(bx + 4.4 * s)}" cy="${f2(by + 2.7 * s)}" r="${f2(0.4 * s)}" fill="#7fff6a" class="ao-blink"/>`, front: `<path d="M${pt(0, 0, a.sx * 0.93, 238).join(' ')}A${f2(a.sx * 0.93)} ${f2(a.sx * 0.93)} 0 0 0 ${pt(0, 0, a.sx * 0.93, 150).join(' ')}" stroke="#34401f" stroke-width="${f2(2.6 * s)}" fill="none"/><path d="M${pt(0, 0, a.sx * 0.93, 238).join(' ')}A${f2(a.sx * 0.93)} ${f2(a.sx * 0.93)} 0 0 0 ${pt(0, 0, a.sx * 0.93, 150).join(' ')}" stroke="#6b7d45" stroke-width="${f2(1.8 * s)}" fill="none"/><rect x="${f2(pt(0, 0, a.sx * 0.93, 195)[0] - 1.3 * s)}" y="${f2(pt(0, 0, a.sx * 0.93, 195)[1] - 0.9 * s)}" width="${f2(2.6 * s)}" height="${f2(1.8 * s)}" rx="${f2(0.3 * s)}" fill="none" stroke="#c9cfd8" stroke-width="${f2(0.45 * s)}"/>` };
    },
    // 다른 세션 표시: the colour (and the pin's shape) and the badge's number come from the character's place in the room
    'mark-ribbon': (a, w) => ({ front: hat(a, `<g class="ao-hat" transform="translate(5 -4.4) scale(1.7) translate(-5 4.4)"><path d="M5-4.4C1.6-8 .4-2 5-4.4ZM5-4.4C8.4-8 9.6-2 5-4.4Z" fill="${w.color}"/><circle cx="5" cy="-4.4" r="1.1" fill="${w.color}" stroke="rgba(0,0,0,.2)" stroke-width=".4"/></g>`) }),
    // (upper left of the body: a held laptop, mug or can never covers it)
    'mark-badge': (a, w) => ({ front: `<g transform="translate(${f2(-a.ex - 4.2 * a.ss)} ${f2(a.ey - 4.5 * a.ss)}) scale(${a.ss})"><circle r="3.2" fill="${w.color}" stroke="#fff" stroke-width=".7"/><text y=".3" text-anchor="middle" dominant-baseline="central" font-size="4.4" font-weight="800" fill="#fff" font-family="system-ui, sans-serif">${w.n}</text></g>` }),
    'mark-pin': (a, w) => ({ front: hat(a, `<g class="ao-hat">${[
      star(5.6, -3, 3, w.color, 8),
      `<path d="M5.6-.6C1.6-3.4 2.6-6.6 4.4-6.4C5-6.4 5.4-6 5.6-5.4C5.8-6 6.2-6.4 6.8-6.4C8.6-6.6 9.6-3.4 5.6-.6Z" fill="${w.color}"/>`,
      `<path d="M6.6-6.8A3.6 3.6 0 1 0 8.6-.8A3 3 0 1 1 6.6-6.8Z" fill="${w.color}"/>`,
      flower(5.6, -3.2, 3, w.color, '#fff'),
      `<path d="M6.6-7.4L3.8-3H5.8L4.6.8L8.2-4.2H6.2L7.6-7.4Z" fill="${w.color}"/>`,
    ][w.shape]}</g>`) }),
    'mark-flag': (a, w) => ({ front: hat(a, `<g class="ao-hat"><path d="M4.4-1.4V-12" stroke="#8a92a5" stroke-width=".7"/><path d="M4.6-12L10.2-10.2L4.6-8.4Z" fill="${w.color}"/></g>`) }),
  };

  return { A, D };
})();

/**
 * What a character wears: { front, back } SVG for that outfit on 'claude' or 'codex' (empty for none or unknown).
 * n is the character's place in the room (the main agent 1, other sessions 2, 3, ...): the 다른 세션 표시 outfits
 * give each place its own colour and shape, so no two in the room look alike.
 */
function agentOutfitParts(id, skin, n = 1) {
  const draw = AGENT_OUTFIT_DRAW.D[id];
  if (!draw) return { front: '', back: '' };
  const i = Math.max(0, n - 1);
  const who = { color: AGENT_MARK_COLORS[i % AGENT_MARK_COLORS.length], shape: i % 5, n };
  const parts = draw(AGENT_OUTFIT_DRAW.A[skin === 'codex' ? 'codex' : 'claude'], who);
  return { front: parts.front || '', back: parts.back || '' };
}

/** The gradients the outfits use (once per document; the room's own defs are separate). */
function agentOutfitDefs() {
  if (document.getElementById('ao-defs')) return;
  const box = document.createElement('div');
  box.innerHTML = `<svg id="ao-defs" width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
    <linearGradient id="ao-visor" x1="0" x2="1"><stop offset="0" stop-color="#ff4fd8"/><stop offset="1" stop-color="#5ff0ff"/></linearGradient>
    <radialGradient id="ao-bubble" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#ffffff" stop-opacity=".28"/><stop offset=".6" stop-color="#bfe6ff" stop-opacity=".1"/><stop offset="1" stop-color="#9fd0ff" stop-opacity=".28"/></radialGradient>
    <linearGradient id="ao-cxgrad" gradientUnits="userSpaceOnUse" x1="12" x2="12" y1="1" y2="23"><stop stop-color="#B1A7FF"/><stop offset=".5" stop-color="#7A9DFF"/><stop offset="1" stop-color="#3941FF"/></linearGradient>
    <path id="ao-cxcloud" fill="url(#ao-cxgrad)" d="M8.086.457a6.105 6.105 0 013.046-.415c1.333.153 2.521.72 3.564 1.7a.117.117 0 00.107.029c1.408-.346 2.762-.224 4.061.366l.063.03.154.076c1.357.703 2.33 1.77 2.918 3.198.278.679.418 1.388.421 2.126a5.655 5.655 0 01-.18 1.631.167.167 0 00.04.155 5.982 5.982 0 011.578 2.891c.385 1.901-.01 3.615-1.183 5.14l-.182.22a6.063 6.063 0 01-2.934 1.851.162.162 0 00-.108.102c-.255.736-.511 1.364-.987 1.992-1.199 1.582-2.962 2.462-4.948 2.451-1.583-.008-2.986-.587-4.21-1.736a.145.145 0 00-.14-.032c-.518.167-1.04.191-1.604.185a5.924 5.924 0 01-2.595-.622 6.058 6.058 0 01-2.146-1.781c-.203-.269-.404-.522-.551-.821a7.74 7.74 0 01-.495-1.283 6.11 6.11 0 01-.017-3.064.166.166 0 00.008-.074.115.115 0 00-.037-.064 5.958 5.958 0 01-1.38-2.202 5.196 5.196 0 01-.333-1.589 6.915 6.915 0 01.188-2.132c.45-1.484 1.309-2.648 2.577-3.493.282-.188.55-.334.802-.438.286-.12.573-.22.861-.304a.129.129 0 00.087-.087A6.016 6.016 0 015.635 2.31C6.315 1.464 7.132.846 8.086.457z"/>
  </defs></svg>`;
  document.body.appendChild(box.firstElementChild);
}

/**
 * A still picture of Claude and Codex wearing an outfit (for the picker).
 * The room's own characters are drawn by page.html; this is the same art without its motion: Claude
 * (round rays round a peach body), and Codex's cloud (the Codex mark from LobeHub Icons, MIT).
 */
function agentOutfitPreviewSvg(id) {
  agentOutfitDefs();
  const rays = Array.from({ length: 12 }, (_, k) => { const t = ((k * 30 + 15) * Math.PI) / 180, L = k % 2 ? 12.3 : 13.9; return `<line x1="${(Math.cos(t) * 4.6).toFixed(2)}" y1="${(Math.sin(t) * 4.6).toFixed(2)}" x2="${(Math.cos(t) * L).toFixed(2)}" y2="${(Math.sin(t) * L).toFixed(2)}"/>`; }).join('');
  const claude = (x, wear) => `<g transform="translate(${x} 0) scale(1.41)">${wear.back}<g stroke="#ec8658" stroke-width="4.7" stroke-linecap="round">${rays}</g><circle r="8.6" fill="#f39466"/><circle cx="-2.9" cy="-3.4" r="3.4" fill="#f8b08a" opacity=".45"/><g transform="scale(.9)"><ellipse cx="-5.9" cy="1.9" rx="1.75" ry="1.05" fill="#f7a383" opacity=".9"/><ellipse cx="5.9" cy="1.9" rx="1.75" ry="1.05" fill="#f7a383" opacity=".9"/><ellipse cx="-3.4" cy="-1.4" rx="1.45" ry="2" fill="#4a2a1e"/><ellipse cx="3.4" cy="-1.4" rx="1.45" ry="2" fill="#4a2a1e"/><path d="M-2.2 3.3Q0 5.1 2.2 3.3" fill="none" stroke="#4a2a1e" stroke-width="1.3" stroke-linecap="round"/></g>${wear.front}</g>`;
  const codex = (x, wear) => `<g transform="translate(${x} 0)">${wear.back}<use href="#ao-cxcloud" transform="scale(1.62) translate(-12 -12)"/><circle cx="-10.5" cy="-4.5" r="1.8" fill="#ffc6ec" opacity=".55"/><circle cx="10.5" cy="-4.5" r="1.8" fill="#ffc6ec" opacity=".55"/><ellipse cx="-4.4" cy="-9" rx="1.9" ry="2.5" fill="#1e2470"/><ellipse cx="4.4" cy="-9" rx="1.9" ry="2.5" fill="#1e2470"/><path d="M-8.4-2.4L-4.8 1.6L-8.4 5.6M-1.2 5.6H6.6" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>${wear.front}</g>`;
  return `<svg class="pv-agent" viewBox="-56 -33 112 59" aria-hidden="true">${claude(-27, agentOutfitParts(id, 'claude', 1))}${codex(27, agentOutfitParts(id, 'codex', 2))}</svg>`;
}
