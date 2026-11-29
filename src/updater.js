'use strict';
/*
 * 업데이트 확인: only when the user presses the button in the settings window's footer, MinsuTerm asks GitHub for the
 * latest release of gwonminsu/MinsuTerm. A newer one is downloaded (this computer's file: the Windows installer, or the
 * Mac zip for this chip), checked against the size and the sha256 GitHub lists, then installed:
 *   Windows  the installer runs silently (one admin prompt: the app is installed for all users) and starts the new
 *            version itself; the app quits right after starting it
 *   Mac      the zip is shown in Finder (replacing a running .app in place is left to the user)
 * A note in userData says what was installed, so the next start can say so (or say it did not happen).
 * Nothing is sent but the request itself; no automatic checks.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawn } = require('child_process');

const REPO = 'gwonminsu/MinsuTerm';
let CFG = { app: null, net: null, shell: null, api: '' };
let last = null; // the last check (the download takes its file from here, never from the page)
let ready = null; // { file, version } once downloaded and checked
let busy = false;

function configure(o) { CFG = { ...CFG, ...o }; }
const API = () => CFG.api || `https://api.github.com/repos/${REPO}/releases/latest`;
const marker = () => path.join(CFG.app.getPath('userData'), 'update-done.json');
const tempDir = () => path.join(CFG.app.getPath('temp'), 'MinsuTerm-update');

function parseVer(v) { const m = /^v?(\d+)\.(\d+)\.(\d+)$/.exec(String(v || '').trim()); return m ? m.slice(1).map(Number) : null; }
/** Is version a newer than b? */
function newer(a, b) {
  const x = parseVer(a);
  const y = parseVer(b);
  if (!x || !y) return false;
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i];
  return false;
}
/** The release file for this computer. */
function assetFor(assets, platform = process.platform, arch = process.arch) {
  if (platform === 'win32') return assets.find((a) => /^MinsuTerm-Setup-\d+\.\d+\.\d+\.exe$/i.test(a.name));
  if (platform === 'darwin') return assets.find((a) => new RegExp(`^MinsuTerm-\\d+\\.\\d+\\.\\d+-mac-${arch === 'arm64' ? 'arm64' : 'x64'}\\.zip$`, 'i').test(a.name));
  return null;
}
/** Only files of this repository's releases (tests: the made-up server the API address points at). */
function allowedUrl(u) {
  try {
    const url = new URL(u);
    if (url.protocol === 'https:' && url.hostname === 'github.com' && url.pathname.startsWith(`/${REPO}/releases/download/`)) return true;
    return !!CFG.api && url.origin === new URL(CFG.api).origin;
  } catch { return false; }
}

async function check() {
  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), 12000);
  let res;
  try {
    res = await CFG.net.fetch(API(), { headers: { 'User-Agent': 'MinsuTerm', Accept: 'application/vnd.github+json' }, signal: ac.signal, cache: 'no-store' });
  } catch {
    return { status: 'error', reason: 'offline' };
  } finally { clearTimeout(t); }
  if (res.status === 403 || res.status === 429) return { status: 'error', reason: 'busy' };
  if (!res.ok) return { status: 'error', reason: 'http' };
  let j;
  try { j = await res.json(); } catch { return { status: 'error', reason: 'http' }; }
  const current = CFG.app.getVersion();
  const latest = String((j && j.tag_name) || '').replace(/^v/, '');
  if (!parseVer(latest)) return { status: 'error', reason: 'http' };
  if (!newer(latest, current)) { last = null; return { status: 'latest', current, latest }; }
  const a = assetFor(Array.isArray(j.assets) ? j.assets : []);
  const page = typeof j.html_url === 'string' && j.html_url.startsWith(`https://github.com/${REPO}/`) ? j.html_url : `https://github.com/${REPO}/releases/latest`;
  last = { latest, page, asset: a && allowedUrl(a.browser_download_url) ? { name: a.name, size: Number(a.size) || 0, url: a.browser_download_url, digest: typeof a.digest === 'string' ? a.digest : '' } : null };
  return { status: 'available', current, latest, page, file: !!last.asset, platform: process.platform };
}

/** Download the release file found by the last check; progress as (bytes, total). Errors carry a short code. */
async function download(onProgress) {
  if (busy) throw new Error('busy');
  if (!last || !last.asset) throw new Error('nofile');
  busy = true;
  ready = null;
  const a = last.asset;
  const dir = tempDir();
  try {
    fs.rmSync(dir, { recursive: true, force: true });
    fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, path.basename(a.name));
    const ac = new AbortController();
    let idle = setTimeout(() => ac.abort(), 30000); // (no data for 30 s: give up)
    let res;
    try { res = await CFG.net.fetch(a.url, { headers: { 'User-Agent': 'MinsuTerm' }, signal: ac.signal }); } catch { throw new Error('offline'); }
    if (!res.ok || !res.body) throw new Error('http');
    const total = a.size || Number(res.headers.get('content-length')) || 0;
    const hash = crypto.createHash('sha256');
    const out = fs.createWriteStream(file);
    let got = 0;
    const reader = res.body.getReader();
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        clearTimeout(idle);
        idle = setTimeout(() => ac.abort(), 30000);
        const buf = Buffer.from(value);
        hash.update(buf);
        if (!out.write(buf)) await new Promise((r) => out.once('drain', r));
        got += buf.length;
        onProgress(got, total);
      }
    } catch { out.destroy(); throw new Error('offline'); } finally { clearTimeout(idle); }
    await new Promise((r, j) => out.end((e) => (e ? j(e) : r())));
    if (a.size && got !== a.size) throw new Error('size');
    const want = /^sha256:([0-9a-f]{64})$/i.exec(a.digest);
    if (want && hash.digest('hex') !== want[1].toLowerCase()) throw new Error('hash');
    ready = { file, version: last.latest };
    return { ok: true, version: last.latest };
  } finally { busy = false; }
}

/** Install what was downloaded. `dry` (tests, a source run): only the note, nothing runs, nothing quits. */
function install({ quit, dry }) {
  if (!ready) throw new Error('nofile');
  fs.writeFileSync(marker(), JSON.stringify({ from: CFG.app.getVersion(), to: ready.version, at: Date.now() }));
  if (dry) return { ok: true, dry: true };
  if (process.platform === 'win32') {
    // /S silent, --updated keeps the install folder and shortcuts, --force-run starts the new version when done
    spawn(ready.file, ['/S', '--updated', '--force-run'], { detached: true, stdio: 'ignore' }).unref();
    setTimeout(quit, 300);
    return { ok: true };
  }
  if (process.platform === 'darwin') {
    try { fs.rmSync(marker(), { force: true }); } catch { /* none */ }
    CFG.shell.showItemInFolder(ready.file);
    return { ok: true, manual: true };
  }
  throw new Error('platform');
}

/** Once, at the start after an update: what it was meant to install and whether this is that version. `pretend`
 *  (trials only) takes it as installed. */
function justUpdated({ pretend = false } = {}) {
  let m;
  try { m = JSON.parse(fs.readFileSync(marker(), 'utf8')); } catch { return null; }
  try { fs.rmSync(marker(), { force: true }); } catch { /* none */ }
  if (!m || !parseVer(m.to) || Date.now() - Number(m.at) > 30 * 60 * 1000) return null; // (an old note)
  const now = pretend ? m.to : CFG.app.getVersion();
  const ok = now === m.to || newer(now, m.from);
  if (ok) { try { fs.rmSync(tempDir(), { recursive: true, force: true }); } catch { /* in use */ } }
  return { from: m.from, to: m.to, now, ok };
}

module.exports = { configure, check, download, install, justUpdated, newer, parseVer, assetFor, allowedUrl };
