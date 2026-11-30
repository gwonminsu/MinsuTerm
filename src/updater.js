'use strict';
/*
 * 업데이트 확인: only when the user presses the button in the settings window's footer, MinsuTerm asks GitHub for the
 * latest release of gwonminsu/MinsuTerm. A newer one is downloaded (this computer's file: the Windows installer, or the
 * Mac zip for this chip), checked against the size and the sha256 GitHub lists, then installed:
 *   Windows  the installer runs silently and starts the new version itself; the app quits once it has started.
 *            From 1.34.3 MinsuTerm is installed for this user only (build/installer.nsh): no administrator prompt.
 *            Moving from an install for all users (up to 1.34.2) asks once, to remove the old copy. The installer is
 *            started through ShellExecute (startInstaller): one that asks for administrator rights could not be
 *            started otherwise, and a declined prompt leaves the app as it is (the button says why)
 *   Mac      the zip is unzipped and checked (an .app of the expected version), then a small script swaps it in for
 *            the running app once the app has quit (the old one comes back if that fails) and opens it; where the
 *            app cannot be replaced (run from Downloads or a disk image, a folder it may not write) the install fails
 *            and the button says so, as on Windows
 * A note in userData says what was installed, so the next start can say so (or say it did not happen).
 * Nothing is sent but the request itself; no automatic checks.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawn, spawnSync } = require('child_process');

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

/**
 * The release notes of an update just made, newest first: every release after `from` up to `to` (an update can skip
 * versions), each as GitHub has it — its markdown as written. Asked only when the user presses the button that offers
 * them. → { ok, list: [{ version, date, body, url }] } or { ok: false, reason }.
 */
async function notes(from, to) {
  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), 12000);
  let res;
  try {
    res = await CFG.net.fetch(`${API().replace(/\/latest$/, '')}?per_page=30`, { headers: { 'User-Agent': 'MinsuTerm', Accept: 'application/vnd.github+json' }, signal: ac.signal, cache: 'no-store' });
  } catch {
    return { ok: false, reason: 'offline' };
  } finally { clearTimeout(t); }
  if (res.status === 403 || res.status === 429) return { ok: false, reason: 'busy' };
  if (!res.ok) return { ok: false, reason: 'http' };
  let j;
  try { j = await res.json(); } catch { return { ok: false, reason: 'http' }; }
  if (!Array.isArray(j)) return { ok: false, reason: 'http' };
  const list = j
    .filter((r) => r && !r.draft && typeof r.tag_name === 'string')
    .map((r) => ({
      version: r.tag_name.replace(/^v/, ''),
      date: typeof r.published_at === 'string' ? r.published_at.slice(0, 10) : '',
      body: typeof r.body === 'string' ? r.body.replace(/\r\n?/g, '\n') : '',
      url: typeof r.html_url === 'string' && r.html_url.startsWith(`https://github.com/${REPO}/`) ? r.html_url : '',
    }))
    .filter((r) => parseVer(r.version) && !newer(r.version, to) && (r.version === to || newer(r.version, from)))
    .sort((a, b) => (newer(a.version, b.version) ? -1 : 1));
  return { ok: true, list };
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
/** The note is taken back: nothing was installed (the button says so). */
function failed(why) {
  try { fs.rmSync(marker(), { force: true }); } catch { /* none */ }
  return { ok: false, reason: why };
}

async function install({ quit, dry }) {
  if (!ready) throw new Error('nofile');
  fs.writeFileSync(marker(), JSON.stringify({ from: CFG.app.getVersion(), to: ready.version, at: Date.now() }));
  if (dry) return { ok: true, dry: true };
  if (process.platform === 'win32') {
    // /S silent, --updated keeps the install folder and shortcuts, --force-run starts the new version when done. The
    // app closes only once the installer has started (the Windows prompt answered yes).
    const why = await startInstaller(ready.file, ['/S', '--updated', '--force-run']);
    if (why) return failed(why);
    setTimeout(quit, 300);
    return { ok: true };
  }
  if (process.platform === 'darwin') return installMac({ quit });
  throw new Error('platform');
}

/**
 * Up to 1.34.2 the Windows installer asked for administrator rights (MinsuTerm was installed for all users, in
 * Program Files). CreateProcess cannot start such a program: spawn failed with EACCES (ERROR_ELEVATION_REQUIRED),
 * with no prompt (1.34.1, 1.34.2). ShellExecute can: PowerShell's Start-Process shows the Windows prompt when one is
 * needed and returns once the installer has started. The path and arguments go in the environment, so nothing in
 * them needs quoting.
 * → '' (started), 'denied' (the prompt was answered no), 'start' (it could not be started).
 */
function startInstaller(file, args, run = spawn) {
  return new Promise((resolve) => {
    const ps = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
    const script = [
      'try { Start-Process -FilePath $env:MT_UPDATE_FILE -ArgumentList ($env:MT_UPDATE_ARGS -split "\\n") -ErrorAction Stop; exit 0 }',
      'catch { $e = $_.Exception; while ($e.InnerException) { $e = $e.InnerException }; if ($e.NativeErrorCode -eq 1223) { exit 2 }; exit 1 }', // (1223: the prompt answered no)
    ].join(' ');
    let child;
    try {
      child = run(ps, ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', script],
        { env: { ...process.env, MT_UPDATE_FILE: file, MT_UPDATE_ARGS: args.join('\n') }, windowsHide: true, stdio: 'ignore' });
    } catch { resolve('start'); return; }
    child.on('error', () => resolve('start')); // (an error event never left unheard: it would be an uncaught exception)
    child.on('exit', (code) => resolve(code === 0 ? '' : code === 2 ? 'denied' : 'start'));
  });
}

/** The running app's bundle: …/MinsuTerm.app/Contents/MacOS/MinsuTerm → …/MinsuTerm.app ('' when it is not in one). */
function macBundle(exe = process.execPath) {
  const app = path.posix.resolve(exe, '..', '..', '..'); // (a Mac path: posix rules everywhere, also in tests)
  return /\.app$/i.test(app) ? app : '';
}
/** Where a bundle can be swapped: not a translocated or mounted copy, and its folder writable. */
function macReplaceable(app, access = fs.accessSync) {
  if (!app || /\/AppTranslocation\//i.test(app) || app.startsWith('/Volumes/')) return 'place';
  try { access(path.posix.dirname(app), fs.constants.W_OK); access(app, fs.constants.W_OK); } catch { return 'write'; }
  return '';
}
const shq = (s) => `'${String(s).replace(/'/g, "'\\''")}'`;
/** The swap, run by /bin/sh after this process has gone: the new bundle in, the old one back if that fails, then open. */
function macSwapScript({ pid, app, next, old }) {
  return [
    '#!/bin/sh',
    `PID=${Number(pid)}`,
    `APP=${shq(app)}`,
    `NEW=${shq(next)}`,
    `OLD=${shq(old)}`,
    'i=0',
    'while kill -0 "$PID" 2>/dev/null; do i=$((i+1)); [ "$i" -gt 300 ] && break; sleep 0.2; done',
    'if mv "$APP" "$OLD"; then',
    '  if mv "$NEW" "$APP"; then rm -rf "$OLD"; else mv "$OLD" "$APP"; fi',
    'fi',
    'open "$APP"',
    '',
  ].join('\n');
}
async function installMac({ quit }) {
  const fail = failed; // (nothing was touched: the button says it could not install)
  const app = macBundle();
  const where = macReplaceable(app);
  if (where) return fail(where);
  // unzip beside the download and check what came out before anything is touched
  const stage = path.join(tempDir(), 'stage');
  try { fs.rmSync(stage, { recursive: true, force: true }); fs.mkdirSync(stage, { recursive: true }); } catch { return fail('unzip'); }
  const r = spawnSync('/usr/bin/ditto', ['-x', '-k', ready.file, stage], { timeout: 180000 });
  if (r.status !== 0) return fail('unzip');
  const find = (dir, depth) => {
    for (const n of fs.readdirSync(dir)) {
      const p = path.join(dir, n);
      if (/\.app$/i.test(n)) return p;
      if (depth && fs.statSync(p).isDirectory()) { const f = find(p, depth - 1); if (f) return f; }
    }
    return '';
  };
  const next = find(stage, 2);
  let plist = '';
  try { plist = fs.readFileSync(path.join(next, 'Contents', 'Info.plist'), 'utf8'); } catch { return fail('unzip'); }
  const v = /<key>CFBundleShortVersionString<\/key>\s*<string>([^<]*)<\/string>/.exec(plist);
  if (!v || v[1].trim() !== ready.version) return fail('unzip');
  spawnSync('/usr/bin/xattr', ['-dr', 'com.apple.quarantine', next]); // (a file fetched by the app carries none; to be sure)
  const script = path.join(tempDir(), 'swap.sh');
  fs.writeFileSync(script, macSwapScript({ pid: process.pid, app, next, old: `${app.replace(/\.app$/i, '')}-${CFG.app.getVersion()}-old.app` }), { mode: 0o755 });
  // the app closes only once the script runs (a spawn that fails says so with an error event, never left unheard)
  const started = await new Promise((resolve) => {
    let child;
    try { child = spawn('/bin/sh', [script], { detached: true, stdio: 'ignore' }); } catch { resolve(false); return; }
    child.once('spawn', () => { child.unref(); resolve(true); });
    child.once('error', () => resolve(false));
  });
  if (!started) return fail('start');
  setTimeout(quit, 300);
  return { ok: true };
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

module.exports = { configure, check, notes, download, install, justUpdated, newer, parseVer, assetFor, allowedUrl, macBundle, macReplaceable, macSwapScript, startInstaller };
