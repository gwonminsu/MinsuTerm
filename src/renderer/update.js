'use strict';
/* global S, h, esc, openSettings, confirmDialog, tabLabel, SOLO, openModal, closeOverlay, hxbParse, hxbItemText, hxdInline, hxdBody */

/*
 * 업데이트 확인: a small terminal next to the version in the settings window's footer (picked from the sketches: B6
 * typing, TD7 time left, TE2 boot). The state lives here, not in the button, so closing and opening the settings
 * window while a download runs shows where it is.
 *   idle         >_ update check▌
 *   checking     "$ minsuterm update --check" typed, then a braille spinner and 새 버전 찾는 중
 *   latest       ✓ 최신 버전입니다                     (back to idle after a while)
 *   error        ✗ 연결할 수 없습니다                     (〃)
 *   available    → v1.35.0 받기                        (press: download, check, install, restart)
 *   downloading  ⠼ 받는 중 54% · 약 6초 남음
 *   installing   ✓ 다 받았습니다 · 설치 준비▌ → ↻ 다시 시작▌   (Windows: the app closes, the new one starts)
 *   done         after the restart: ▲ MinsuTerm 1.35.0 준비 완료, about 10 s (press: its release notes, updNotes)
 * Agents at work: a confirm window first (the restart ends them). Pointing at the button shows a tooltip under it.
 * Words go through tr() before they are typed; the commands stay as they are.
 */
const UPD = { state: 'idle', info: null, el: null, tok: 0, html: '', title: 'GitHub에서 새 버전을 찾습니다', tip: null };
const UPD_SPIN = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'];
const UPD_CARET = '<span class="upd-caret"></span>';
const updT = (s) => (window.tr ? window.tr(s) : s);
const updWait = (ms) => new Promise((r) => setTimeout(r, ms));
const UPD_IDLE = `<span class="u-p">&gt;_</span> update check${UPD_CARET}`;
const UPD_TIP = { idle: 'GitHub에서 새 버전을 찾습니다', available: '누르면 받아서 설치하고 다시 시작합니다', error: '인터넷 연결을 확인한 뒤 다시 누르면 됩니다', retry: '잠시 뒤에 다시 누르면 됩니다', denied: 'Windows 확인 창에서 예를 눌러야 설치됩니다. 다시 누르면 됩니다', notes: '이 버튼을 눌러서 릴리즈 노트 보기' };

/** The button for the settings footer (one at a time: a new settings window takes it over). */
function updButton() {
  const b = h('button', 'upd-btn');
  b.type = 'button';
  b.innerHTML = '<span class="upd-scr no-i18n"></span>';
  UPD.el = b;
  UPD.hover = false; // (a new settings window: the pointer is not on it yet)
  // the settings window opened again: a result not acted on goes back to >_ update (a download under way stays, and so
  // does the update the confirm window has just let go on)
  if (!UPD.keep && ['available', 'latest', 'error'].includes(UPD.state)) { UPD.tok++; UPD.html = UPD_IDLE; UPD.state = 'idle'; UPD.title = UPD_TIP.idle; }
  UPD.keep = false;
  b.addEventListener('click', () => { updTipHide(); updPress(); });
  b.addEventListener('mouseenter', () => { UPD.hover = true; updTipShow(b); });
  b.addEventListener('mouseleave', () => { UPD.hover = false; if (!UPD.auto) updTipHide(); }); // (업데이트 완료: the tip stays up by itself)
  b.addEventListener('focus', () => updTipShow(b));
  b.addEventListener('blur', () => { if (!UPD.auto) updTipHide(); });
  updPaint();
  if (UPD.auto) setTimeout(() => { if (UPD.auto && b.isConnected) updTipShow(b, true); }, 300); // (the settings window opened again within the 10 s)
  return b;
}
function updSet(html, state = UPD.state, title) {
  UPD.html = html;
  UPD.state = state;
  if (title !== undefined) UPD.title = title;
  updPaint();
}
function updPaint() {
  const b = UPD.el; // (also before it is in the window: the settings footer is built first)
  if (!b) return;
  b.dataset.s = UPD.state;
  b.querySelector('.upd-scr').innerHTML = UPD.html || UPD_IDLE;
  b.setAttribute('aria-label', UPD.title ? updT(UPD.title) : updT('업데이트 확인'));
  // the pointer still on it: the tip follows the state (none while it works)
  if (UPD.tip && UPD.tip.isConnected && UPD.tip.classList.contains('on')) { if (!UPD.tip.classList.contains('suck')) updTipShow(b, true); } // (going into its tail: left to finish)
  else if (UPD.hover && b.isConnected && UPD.title) updTipShow(b);
}
/** The tooltip under the button: a small card with an arrow, after a short pause (above when there is no room). */
function updTipShow(b, now) {
  clearTimeout(UPD.tipT);
  const text = UPD.title ? updT(UPD.title) : '';
  if (!text) { updTipHide(); return; }
  const place = () => {
    if (!b.isConnected) return;
    let t = UPD.tip;
    if (!t) { t = h('div', 'upd-tip no-i18n'); UPD.tip = t; }
    const key = `${UPD.state}|${text}`;
    if (t.dataset.k !== key) { t.dataset.k = key; updTipFill(t, text); } // (drawn again only when it changes: the bar keeps running)
    t.classList.remove('suck');
    if (!t.isConnected) document.body.append(t);
    const r = b.getBoundingClientRect();
    const below = innerHeight - r.bottom > t.offsetHeight + 16;
    t.classList.toggle('up', !below);
    const x = Math.max(8, Math.min(innerWidth - t.offsetWidth - 8, r.left));
    t.style.left = `${x}px`;
    t.style.top = `${below ? r.bottom + 9 : r.top - t.offsetHeight - 9}px`;
    t.style.setProperty('--ax', `${Math.max(12, Math.min(t.offsetWidth - 12, r.left + 18 - x))}px`);
    t.classList.add('on');
    clearInterval(UPD.tipW);
    UPD.tipW = setInterval(() => { if (!b.isConnected) updTipHide(); }, 300); // (the settings window closed under it)
  };
  if (now) place(); else UPD.tipT = setTimeout(place, 220);
}
function updTipHide() {
  clearTimeout(UPD.tipT);
  clearInterval(UPD.tipW);
  const t = UPD.tip;
  if (!t) return;
  t.classList.remove('on');
  setTimeout(() => { if (!t.classList.contains('on')) { t.remove(); delete t.dataset.k; } }, 160); // (shown again: drawn afresh, its bar from the time left)
}
function updIdle() {
  UPD.tok++;
  if (UPD.auto && !UPD.hover) updTipHide(); // (업데이트 완료 is over: its tip goes with it)
  UPD.auto = false;
  updSet(UPD_IDLE, 'idle', UPD_TIP.idle);
}
/**
 * The words of the tip. 업데이트 완료 has its own: 릴리즈 노트 hops letter by letter, and a bar along its bottom runs out
 * with the seconds the button has left (it lies in a layer of its own, clipped to the rounded corners, so the tail stays).
 */
function updTipFill(t, text) {
  const notes = UPD.state === 'done' && UPD.title === UPD_TIP.notes;
  t.classList.toggle('notes', notes);
  if (!notes) { t.textContent = text; return; }
  const word = updT('릴리즈 노트');
  const at = text.toLowerCase().indexOf(word.toLowerCase());
  const wave = at < 0 ? esc(text) : esc(text.slice(0, at)) + '<span class="upd-wave">' + [...text.slice(at, at + word.length)].map((c, k) => `<i style="--k:${k}">${c === ' ' ? '&nbsp;' : esc(c)}</i>`).join('') + '</span>' + esc(text.slice(at + word.length));
  const left = Math.max(0, (UPD.doneEnd || 0) - Date.now());
  t.innerHTML = `${wave}<span class="upd-tip-bar"><i style="animation-duration:${left}ms"></i></span>`;
}
/** Back to idle after a while, unless something else happened meanwhile. */
async function updLater(tok, ms) { await updWait(ms); if (UPD.tok === tok) updIdle(); }

async function updPress() {
  if (['idle', 'latest', 'error'].includes(UPD.state)) return updCheck();
  if (UPD.state === 'available') return updGet();
  if (UPD.state === 'done' && UPD.boot) return updNotes();
  return undefined; // (checking, downloading, installing: a press does nothing)
}

async function updCheck() {
  const tok = ++UPD.tok;
  UPD.state = 'checking';
  let res = null;
  window.mt.update.check().catch(() => ({ status: 'error', reason: 'offline' })).then((r) => { res = r; });
  const cmd = 'minsuterm update --check';
  for (let i = 1; i <= cmd.length; i++) {
    if (UPD.tok !== tok) return;
    updSet(`<span class="u-d">$</span> ${esc(cmd.slice(0, i))}${UPD_CARET}`, 'checking', '');
    await updWait(22 + Math.random() * 14);
  }
  await updWait(650); // (the whole command stays a moment, as if Enter were pressed then)
  if (UPD.tok !== tok) return;
  const t0 = Date.now();
  for (let i = 0; res === null || Date.now() - t0 < 450; i++) {
    if (UPD.tok !== tok) return;
    updSet(`<span class="u-p">${UPD_SPIN[i % 10]}</span> ${esc(updT('새 버전 찾는 중'))}`);
    await updWait(80);
  }
  if (UPD.tok !== tok) return;
  UPD.info = res;
  if (res.status === 'available') { updAvailable(); return; }
  if (res.status === 'latest') { updSet(`<span class="u-g">✓</span> ${esc(updT('최신 버전입니다'))}`, 'latest', ''); updLater(tok, 4000); return; }
  const why = { offline: '연결할 수 없습니다', busy: '잠시 뒤에 다시 시도하면 됩니다' }[res.reason] || '확인하지 못했습니다';
  updSet(`<span class="u-r">✗</span> ${esc(updT(why))}`, 'error', res.reason === 'offline' ? UPD_TIP.error : UPD_TIP.retry);
  updLater(tok, 5000);
}
function updAvailable() {
  UPD.tok++;
  const v = UPD.info && UPD.info.latest;
  updSet(`<span class="u-p">→</span> ${esc(updT('{v} 받기').replace('{v}', `v${v}`))}`, 'available', UPD.info && UPD.info.file ? UPD_TIP.available : '이 컴퓨터용 파일이 없어 릴리스 페이지를 엽니다');
}

async function updGet() {
  const info = UPD.info;
  if (!info) return;
  if (!info.file) { window.mt.openExternal(info.page); return; } // (no file for this computer: the release page)
  // agents at work: the restart ends them, so a confirm window first; then the settings window again, where the
  // button shows the download
  const agents = S.tabs.filter((t) => t.agent && t.alive);
  if (agents.length && (info.platform === 'win32' || info.platform === 'darwin')) {
    const names = agents.slice(0, 5).map((t) => `· ${tabLabel(t)}`);
    const more = agents.length > 5 ? [updT(`외 ${agents.length - 5}개`)] : [];
    const after = S.settings.restoreSessions ? updT('업데이트하면 앱이 다시 시작됩니다. 세션 복원이 켜져 있어 대화는 다시 켜진 뒤 그대로 이어집니다.') : updT('업데이트하면 앱이 다시 시작되고 이 세션들은 끝납니다.');
    const ok = await confirmDialog(updT('업데이트하시겠습니까?'), [updT(`실행 중인 에이전트 세션이 ${agents.length}개 있습니다.`), ...names, ...more, '', after].join('\n'), updT('업데이트'));
    UPD.keep = true; // (the settings window comes back as it was)
    openSettings();
    if (!ok || UPD.state !== 'available') return;
  }
  const tok = ++UPD.tok;
  UPD.state = 'downloading';
  let prog = { got: 0, total: 0 };
  let first = 0;
  const off = window.mt.update.onProgress((p) => { prog = p; if (!first && p.got) first = Date.now(); });
  let i = 0;
  const tick = () => {
    const { got, total } = prog;
    const pct = total ? Math.floor((got / total) * 100) : 0;
    let eta = '';
    const sec = first ? (Date.now() - first) / 1000 : 0;
    if (total && got && sec > 0.6) {
      const left = (total - got) / (got / sec);
      eta = left < 60 ? updT(`약 ${Math.max(1, Math.round(left))}초 남음`) : updT(`약 ${Math.round(left / 60)}분 남음`);
    }
    updSet(`<span class="u-p">${UPD_SPIN[i++ % 10]}</span> ${esc(updT('받는 중'))} ${pct}%${eta ? ` <span class="u-d">· ${esc(eta)}</span>` : ''}`, 'downloading', '');
  };
  tick();
  const iv = setInterval(tick, 80);
  let r;
  try { r = await window.mt.update.download(); } catch { r = { ok: false, reason: 'offline' }; }
  clearInterval(iv);
  off();
  if (UPD.tok !== tok) return;
  if (!r || !r.ok) {
    const why = { offline: '받다가 연결이 끊겼습니다', size: '받은 파일이 맞지 않습니다', hash: '받은 파일이 맞지 않습니다' }[r && r.reason] || '받지 못했습니다';
    updSet(`<span class="u-r">✗</span> ${esc(updT(why))}`, 'error', r && r.reason === 'offline' ? UPD_TIP.error : UPD_TIP.retry);
    updLater(tok, 6000);
    return;
  }
  updSet(`<span class="u-g">✓</span> ${esc(updT('다 받았습니다'))} <span class="u-d">·</span> ${esc(updT('설치 준비'))}${UPD_CARET}`, 'installing', '');
  await updWait(900);
  if (UPD.tok !== tok) return;
  updSet(`<span class="u-p">↻</span> ${esc(updT('다시 시작'))}${UPD_CARET}`);
  await updWait(700);
  if (UPD.tok !== tok) return;
  const ins = await window.mt.update.install().catch(() => ({ ok: false }));
  if (ins && ins.ok && !ins.dry) return; // (the app is closing; the new version starts itself)
  if (ins && ins.dry) { updSet(`<span class="u-d">${esc(updT('개발 실행이라 설치는 건너뛰었습니다'))}</span>`, 'latest', ''); updLater(tok, 6000); return; }
  updSet(`<span class="u-r">✗</span> ${esc(updT('설치를 시작하지 못했습니다'))}`, 'error', ins && ins.reason === 'denied' ? UPD_TIP.denied : UPD_TIP.retry);
  updLater(tok, 6000);
}

/** After the restart: the settings window opens again where the update began, and says so for about 10 s. */
async function updBoot(u) {
  const tok = ++UPD.tok;
  if (!u.ok) {
    updSet(`<span class="u-r">✗</span> ${esc(updT('업데이트가 끝나지 않았습니다'))}`, 'error', '설치가 취소됐거나 끝나지 않았습니다. 다시 누르면 됩니다');
    updLater(tok, 10000);
    return;
  }
  UPD.state = 'done';
  UPD.boot = u; // (from, now: whose release notes a press shows)
  const b = UPD.el;
  if (b) { b.classList.remove('boot'); void b.offsetWidth; b.classList.add('boot'); }
  updSet(UPD_CARET, 'done', '');
  await updWait(450);
  const name = `MinsuTerm ${u.now}`;
  for (let i = 1; i <= name.length; i++) {
    if (UPD.tok !== tok) return;
    updSet(`<span class="u-p">▲</span> ${esc(name.slice(0, i))}${UPD_CARET}`);
    await updWait(38 + Math.random() * 20);
  }
  // ready: for 10 s the tip comes up by itself and asks for a press (its bar runs out with them)
  UPD.doneEnd = Date.now() + 10000;
  UPD.auto = true;
  updSet(`<span class="u-p">▲</span> ${esc(name)} <span class="u-g">${esc(updT('준비 완료'))}</span>`, 'done', UPD_TIP.notes);
  if (UPD.el && UPD.el.isConnected) updTipShow(UPD.el, true);
  await updWait(10000);
  if (UPD.tok === tok) updLeaveDone(tok);
}
/**
 * 업데이트 완료 is over (picked from the sketches): the tip goes into its tail (02 빨려 들어감), and the words of the
 * button go back a letter at a time, the caret waits a moment, then >_ update check is typed (01 되감기).
 */
async function updLeaveDone(tok) {
  UPD.auto = false;
  const t = UPD.tip;
  if (t && t.isConnected && t.classList.contains('on')) {
    t.classList.add('suck');
    setTimeout(() => { if (t.classList.contains('suck')) { t.classList.remove('on', 'suck'); t.remove(); delete t.dataset.k; } }, 380);
  }
  const b = UPD.el;
  if (!b || !b.isConnected || matchMedia('(prefers-reduced-motion: reduce)').matches) { updIdle(); return; }
  // the letters on the button with their colours (▲ violet, 준비 완료 green), erased from the end
  const cells = [];
  for (const n of b.querySelector('.upd-scr').childNodes) {
    const cls = n.nodeType === 1 ? n.className : '';
    if (cls !== 'upd-caret') for (const ch of n.textContent) cells.push([ch, cls]);
  }
  const draw = (k) => cells.slice(0, k).map(([ch, cls]) => (cls ? `<span class="${cls}">${esc(ch)}</span>` : esc(ch))).join('');
  for (let k = cells.length - 1; k >= 0; k--) {
    if (UPD.tok !== tok) return;
    updSet(draw(k) + UPD_CARET, 'done', '');
    await updWait(16);
  }
  updSet(UPD_CARET, 'leaving', '');
  await updWait(420);
  const words = 'update check';
  for (let i = 0; i <= words.length; i++) {
    if (UPD.tok !== tok) return;
    updSet(`<span class="u-p">&gt;_</span> ${esc(words.slice(0, i))}${UPD_CARET}`, 'leaving', '');
    await updWait(26);
  }
  if (UPD.tok === tok) updIdle();
}
/**
 * 업데이트 완료, pressed: the release notes of what was just installed (every release after the old version, newest
 * first) in a window closed with 확인했어요. Asked of GitHub only now, as the update check is: on a press.
 */
async function updNotes() {
  const u = UPD.boot;
  const body = h('div', 'upd-notes');
  const say = (s, cls) => { body.innerHTML = `<p class="${cls}">${esc(updT(s))}</p>`; };
  say('릴리즈 노트를 불러오는 중', 'upd-notes-wait');
  // a link opens in the browser (never in this window)
  body.addEventListener('click', (e) => {
    const a = e.target instanceof Element ? e.target.closest('a[data-href]') : null;
    if (!a) return;
    e.preventDefault();
    if (/^https?:\/\//i.test(a.dataset.href)) window.mt.openExternal(a.dataset.href);
  });
  const ok = h('button', 'btn small primary', esc(updT('확인했어요')));
  const right = h('div', 'foot-right');
  right.append(ok);
  const m = openModal({ title: esc(updT('릴리즈 노트')), body, foot: [right], width: 640 });
  ok.addEventListener('click', () => closeOverlay());
  ok.focus();
  let r = null;
  try { r = await window.mt.update.notes(u.from, u.now); } catch { /* r stays null */ }
  if (!body.isConnected) return; // (closed meanwhile)
  if (!r || !r.ok) { say(r && r.reason === 'busy' ? '릴리즈 노트를 불러오지 못했습니다. 잠시 뒤에 다시 보면 됩니다' : '릴리즈 노트를 불러오지 못했습니다. 인터넷 연결을 확인해 주세요', 'upd-notes-err'); return; }
  if (!r.list.length) { say('이 버전의 릴리즈 노트가 없습니다', 'upd-notes-err'); return; }
  const L = r.list; // newest first
  const big = (v) => /\.0$/.test(v); // (x.y.0: a big new feature)
  const one = (n) => `<section class="no-i18n"><div class="upd-notes-v"><b>v${esc(n.version)}</b>${n.date ? `<span>${esc(n.date)}</span>` : ''}${big(n.version) ? `<em title="${esc(updT('큰 업데이트'))}">BIG</em>` : ''}</div>${updMd(n.body)}</section>`; // (BIG in every language)
  const tidy = (el) => {
    for (const s of el.querySelectorAll('.imp')) s.replaceWith(s.textContent); // (an @name is words here, not an import)
    for (const a of el.querySelectorAll('a[data-href]')) a.removeAttribute('title'); // (the editor tip says Ctrl+click)
  };
  if (L.length === 1) { body.innerHTML = one(L[0]); tidy(body); return; }
  // versions skipped on the way: two columns, the versions on the left (they scroll, with no bar), the one picked on the
  // right; 모두 이어 보기 puts every one there in a row
  const items = (md) => md.split('\n').filter((l) => /^([-*+]|\d{1,3}[.)])\s+/.test(l)).length;
  body.classList.add('two');
  m.style.width = 'min(800px, calc(100vw - 40px))'; // (room for the list beside the notes)
  body.innerHTML = `<div class="un-list"><button type="button" class="un-all" data-v="*"><b>${esc(updT('모두 이어 보기'))}</b><span>${esc(updT(`버전 ${L.length}개`))}</span></button>`
    + L.map((n) => `<button type="button" data-v="${esc(n.version)}"${big(n.version) ? ` title="${esc(updT('큰 업데이트'))}"` : ''}><b class="no-i18n">v${esc(n.version)}${big(n.version) ? '<em>BIG</em>' : ''}</b><span>${n.date ? `${esc(n.date.slice(5).replace('-', '.'))} · ` : ''}${esc(updT(`항목 ${items(n.body)}개`))}</span></button>`).join('')
    + '</div><div class="un-pane"></div>';
  const list = body.querySelector('.un-list');
  const pane = body.querySelector('.un-pane');
  const btns = [...list.querySelectorAll('button')];
  const pick = (v) => {
    for (const b of btns) b.classList.toggle('on', b.dataset.v === v);
    pane.innerHTML = v === '*' ? L.map(one).join('') : one(L.find((n) => n.version === v));
    tidy(pane);
    pane.scrollTop = 0;
  };
  list.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) pick(b.dataset.v); });
  list.addEventListener('keydown', (e) => { // ↑ ↓ go through the versions
    const k = btns.indexOf(document.activeElement);
    const to = e.key === 'ArrowDown' ? k + 1 : e.key === 'ArrowUp' ? k - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? btns.length - 1 : -2;
    if (to === -2 || !btns[to]) return;
    e.preventDefault();
    btns[to].focus();
    btns[to].scrollIntoView({ block: 'nearest' });
    pick(btns[to].dataset.v);
  });
  pick(L[0].version);
}

/**
 * Release notes drawn from their markdown as GitHub shows them: titles, lists (nested, numbered, to-dos), paragraphs
 * (a line break kept), code, quotes, tables and rules; inline code, bold, italic, strikethrough and links. The blocks
 * and the inline marks are read by the 하네스 editor code (hxbParse, hxdInline).
 */
function updMd(md) {
  const blocks = hxbParse(String(md || ''), { plain: true });
  const lines = (s) => s.split('\n').map((l) => hxdInline(l.trim())).join('<br>');
  let out = '';
  let st = []; // the indents of the open list items (how deep the next one sits)
  for (const b of blocks) {
    if (b.type !== 'item') st = [];
    if (b.type === 'blank') continue;
    if (b.type === 'heading') { const n = Math.min(6, b.level + 2); out += `<h${n}>${hxdInline(b.text)}</h${n}>`; continue; }
    if (b.type === 'item') {
      while (st.length && st[st.length - 1] >= b.indent) st.pop();
      const d = st.length;
      st.push(b.indent);
      let text = hxbItemText(b);
      const ck = /^\[([ xX])\]\s+/.exec(text);
      if (ck) text = text.slice(ck[0].length);
      const mark = ck ? (ck[1] === ' ' ? '☐' : '☑') : /\d/.test(b.marker) ? esc(b.marker) : '•';
      out += `<div class="un-li" style="--d:${d}"><span class="un-mk">${mark}</span><div>${lines(text)}</div></div>`;
      continue;
    }
    if (b.type === 'code') { out += `<pre><code>${esc(hxdBody(b))}</code></pre>`; continue; }
    if (b.type === 'quote') { out += `<blockquote>${lines(hxdBody(b))}</blockquote>`; continue; }
    if (b.type === 'hr') { out += '<hr>'; continue; }
    if (b.type === 'table') {
      const cells = (l) => l.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => hxdInline(c.trim()));
      const rows = b.lines.filter((l) => !/^[\s|:-]+$/.test(l)); // (not the row of dashes under the titles)
      out += `<table>${rows.map((l, k) => `<tr>${cells(l).map((c) => (k ? `<td>${c}</td>` : `<th>${c}</th>`)).join('')}</tr>`).join('')}</table>`;
      continue;
    }
    out += `<p>${lines(hxdBody(b))}</p>`;
  }
  return out;
}

async function updAfterStart() {
  if (typeof SOLO !== 'undefined' && SOLO) return; // (the main window only)
  let u = null;
  try { u = await window.mt.update.justUpdated(); } catch { return; }
  if (!u) return;
  if (u.ok && u.now && u.now !== S.version) { S.version = u.now; const v = document.getElementById('version'); if (v) v.textContent = `v${u.now}`; } // (a trial pretends the new version)
  openSettings();
  updBoot(u);
}
window.addEventListener('load', () => setTimeout(updAfterStart, 1200));
