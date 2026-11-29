'use strict';
/* global S, h, esc, openSettings, confirmDialog, tabLabel, SOLO */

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
 *   done         after the restart: ▲ MinsuTerm 1.35.0 준비 완료, about 10 s
 * Agents at work: a confirm window first (the restart ends them). Pointing at the button shows a tooltip under it.
 * Words go through tr() before they are typed; the commands stay as they are.
 */
const UPD = { state: 'idle', info: null, el: null, tok: 0, html: '', title: 'GitHub에서 새 버전을 찾습니다', tip: null };
const UPD_SPIN = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'];
const UPD_CARET = '<span class="upd-caret"></span>';
const updT = (s) => (window.tr ? window.tr(s) : s);
const updWait = (ms) => new Promise((r) => setTimeout(r, ms));
const UPD_IDLE = `<span class="u-p">&gt;_</span> update check${UPD_CARET}`;
const UPD_TIP = { idle: 'GitHub에서 새 버전을 찾습니다', available: '누르면 받아서 설치하고 다시 시작합니다', error: '인터넷 연결을 확인한 뒤 다시 누르면 됩니다', retry: '잠시 뒤에 다시 누르면 됩니다', denied: 'Windows 확인 창에서 예를 눌러야 설치됩니다. 다시 누르면 됩니다' };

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
  b.addEventListener('mouseleave', () => { UPD.hover = false; updTipHide(); });
  b.addEventListener('focus', () => updTipShow(b));
  b.addEventListener('blur', updTipHide);
  updPaint();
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
  if (UPD.tip && UPD.tip.isConnected) updTipShow(b, true);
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
    t.textContent = text;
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
  setTimeout(() => { if (!t.classList.contains('on')) t.remove(); }, 160);
}
function updIdle() { UPD.tok++; updSet(UPD_IDLE, 'idle', UPD_TIP.idle); }
/** Back to idle after a while, unless something else happened meanwhile. */
async function updLater(tok, ms) { await updWait(ms); if (UPD.tok === tok) updIdle(); }

async function updPress() {
  if (['idle', 'latest', 'error'].includes(UPD.state)) return updCheck();
  if (UPD.state === 'available') return updGet();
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
  updSet(`<span class="u-p">▲</span> ${esc(name)} <span class="u-g">${esc(updT('준비 완료'))}</span>`);
  updLater(tok, 10000);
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
