'use strict';

const { app, BrowserWindow, ipcMain, dialog, shell, Notification, clipboard, nativeTheme, Menu, screen, net } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const { StringDecoder } = require('string_decoder');
const { spawn, execFile } = require('child_process');
const pty = require('@lydell/node-pty');
const progress = require('./progress'); // 진행도 보기: the progress page, hosted here, and the skills it installs
const usage = require('./usage'); // 사용량 게이지: an agent tab's context, limits, model and effort (and Claude's status line link)
const harness = require('./harness'); // 하네스 보기: a folder's CLAUDE.md / AGENTS.md, skills, MCP servers and hooks

const IS_MAC = process.platform === 'darwin';
const IS_WIN = process.platform === 'win32';

app.setAppUserModelId('com.minsu.minsuterm');
/** The application menu (macOS only; built when the app is ready and again when the language changes). */
function buildMenu() {
  if (!IS_MAC) { Menu.setApplicationMenu(null); return; }
  // macOS needs an application menu: it owns ⌘C / ⌘V / ⌘Q / ⌘W / ⌘M and the window menu
  // copy / paste / select-all go to the renderer: a terminal's selection isn't a DOM selection
  const edit = (cmd) => () => { const w = BrowserWindow.getFocusedWindow() || win; if (w && !w.isDestroyed()) w.webContents.send('menu:edit', cmd); };
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { role: 'appMenu' },
    {
      label: T('편집'),
      submenu: [
        { role: 'undo', label: T('실행 취소') }, { role: 'redo', label: T('다시 실행') }, { type: 'separator' },
        { role: 'cut', label: T('잘라내기') },
        { label: T('복사'), accelerator: 'Cmd+C', click: edit('copy') },
        { label: T('붙여넣기'), accelerator: 'Cmd+V', click: edit('paste') },
        { label: T('모두 선택'), accelerator: 'Cmd+A', click: edit('selectAll') },
      ],
    },
    { label: T('보기'), submenu: [{ role: 'togglefullscreen' }] },
    { role: 'windowMenu' },
  ]));
}

// Test harness (development only, ignored by a packaged build): MT_TEST=<dir> uses an isolated profile and writes
// screenshots there.
const TEST_DIR = app.isPackaged ? '' : (process.env.MT_TEST || '');
if (TEST_DIR) {
  app.setPath('userData', path.join(TEST_DIR, 'profile'));
  // Several test runs may overlap on screen: keep every window rendering even when it is covered.
  app.commandLine.appendSwitch('disable-features', 'CalculateNativeWinOcclusion');
  app.commandLine.appendSwitch('disable-renderer-backgrounding');
  app.commandLine.appendSwitch('disable-background-timer-throttling');
  app.commandLine.appendSwitch('disable-backgrounding-occluded-windows');
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
  process.exit(0);
}

const ICON = path.join(__dirname, 'assets', 'icon.png');
const STORE_FILE = path.join(app.getPath('userData'), 'minsuterm.json');
const HOME = os.homedir();

/* ------------------------------------------------------------------ */
/* Store                                                               */
/* ------------------------------------------------------------------ */

const DEFAULT_STORE = {
  projects: [],
  tasks: [], // agent work items: { id, agent, path, text, status, start, end, sessionId }
  layout: { tabs: [], active: 0 },
  window: { width: 1280, height: 820, maximized: false },
  settings: {
    fontSize: 14,
    fontFamily: IS_MAC
      ? "'SF Mono', Menlo, 'D2Coding', 'Apple SD Gothic Neo', monospace"
      : "'Cascadia Mono', 'Cascadia Code', 'D2Coding', Consolas, 'Malgun Gothic', monospace",
    lineHeight: 1.15,
    restoreSessions: true,
    notifications: true,
    confirmClose: true,
    defaultShell: IS_MAC ? 'zsh' : 'cmd',
    claudeArgs: '',
    codexArgs: '',
    sidebarVisible: true,
    sidebarWidth: 252,
    cursorBlink: true,
    // appearance
    lang: 'auto', // auto | ko | en | ja | zh
    theme: 'minsu',
    appearance: 'dark', // dark | light | system (follows Windows / macOS)
    themeLight: 'minsuLight', // terminal text colours used in light mode
    accent: 'violet',
    bgEffect: 'none', // none | acrylic | mica
    bgOpacity: 0.82,
    cursorStyle: 'bar', // bar-thin | bar | bar-thick | block | underline
    cursorColor: 'theme', // theme | accent | white
    letterSpacing: 0,
    scrollSensitivity: 1, // 0.25 .. 5: how far one notch of the mouse wheel scrolls a terminal, as a multiple
    uiZoom: 1,
    typingFx: 'none', // none | glow | ripple | particles
    typingFxIntensity: 1, // 0.3 .. 2
    bgAnim: 'none', // none | stars | aurora | rain | snow | grid | network
    bgAnimLevel: 0.6,
    bgMusicVolume: 0.25, // 배경 음악
    celebrate: true,
    crt: false,
    bgImage: false, // a copy lives in the profile folder
    bgImageDim: 0.55,
    bgImageBlur: 0,
    workGlow: true,
    workGlowStyle: 'orbit',
    usageGauge: true, // 사용량 게이지 at the bottom right of an agent tab
    usageRing: 'ctx', // what its collapsed button's ring shows: ctx | h5 | wk | max | none
    usageStyle: 'glass',
    choiceBubble: 'classic', // 선택 대기 말풍선 style
    promptStyle: 'default', // default | none | subtle | accent | accentText
    hideDarkBg: true,
    celebrateStyle: 'party',
    // 작업 완료 텍스트: one of these phrases appears over the screen when a task finishes
    doneText: false,
    doneTexts: ['수고했습니다! 🎉', '완료! 멋집니다 ✨', '오늘도 한 건 해냈다', '굿잡 👍', '다음 거 가자!'],
    doneTextStyle: 'pop',
    doneTextFont: 'ui',
    doneTextSize: 48,
    doneTextPos: 'center',
    doneTextTime: 3,
    typingSound: 'none', // none | mech | type | bubble | soft
    typingVolume: 0.4,
  },
};

/** Moves a file whose contents make no sense out of the way, as <name>.bad-<time>. → false if it could not be moved */
function setAside(file) {
  try { fs.renameSync(file, `${file}.bad-${Date.now()}`); return true; } catch { return false; }
}

let storeUnreadable = false; // the store file is there but could not be read: nothing is saved over it

function loadStore() {
  try {
    const raw = JSON.parse(fs.readFileSync(STORE_FILE, 'utf8'));
    return {
      ...DEFAULT_STORE,
      ...raw,
      settings: { ...DEFAULT_STORE.settings, ...(raw.settings || {}) },
      layout: { ...DEFAULT_STORE.layout, ...(raw.layout || {}) },
      window: { ...DEFAULT_STORE.window, ...(raw.window || {}) },
    };
  } catch (err) {
    // Only a missing file is a first run. Starting from the defaults after any other failure would let the first save
    // wipe the user's projects, task history, settings and layout: a damaged file is set aside before the defaults
    // take its place, and one that could not be read at all (locked, no permission) is left alone for this run.
    if (!err || err.code !== 'ENOENT') {
      console.error('store load failed', err);
      if ((err && err.code) || !setAside(STORE_FILE)) storeUnreadable = true;
    }
    return JSON.parse(JSON.stringify(DEFAULT_STORE));
  }
}

let store = loadStore();

/* i18n for the few strings the main process shows itself (menus, dialogs). Korean is the source. */
const I18N = {};
for (const l of ['en', 'ja', 'zh']) { try { I18N[l] = require(path.join(__dirname, 'i18n', `${l}.json`)); } catch { /* not built */ } }
function uiLang() {
  const pref = store.settings?.lang || 'auto';
  if (pref !== 'auto') return pref;
  const loc = (app.getLocale() || 'ko').toLowerCase();
  return loc.startsWith('ko') ? 'ko' : loc.startsWith('ja') ? 'ja' : loc.startsWith('zh') ? 'zh' : 'en';
}
function T(s) {
  const d = I18N[uiLang()];
  if (!d) return s;
  const vals = [];
  const key = String(s).replace(/\s+/g, ' ').trim().replace(/\d+(\.\d+)?/g, (m) => { vals.push(m); return '#'; });
  const hit = d[key];
  if (hit == null) return s;
  let i = 0;
  return hit.replace(/#/g, () => (i < vals.length ? vals[i++] : '#'));
}
nativeTheme.themeSource = ['light', 'dark', 'system'].includes(store.settings?.appearance) ? store.settings.appearance : 'dark';
let saveTimer = null;

function saveStore() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveStoreNow, 250);
}

function saveStoreNow() {
  clearTimeout(saveTimer);
  if (storeUnreadable) return; // see loadStore
  try {
    fs.mkdirSync(path.dirname(STORE_FILE), { recursive: true });
    const tmp = STORE_FILE + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(store, null, 2), 'utf8');
    fs.renameSync(tmp, STORE_FILE);
  } catch (err) {
    console.error('store save failed', err);
  }
}

/* ------------------------------------------------------------------ */
/* Shells                                                              */
/* ------------------------------------------------------------------ */

function exists(p) {
  try { return fs.existsSync(p); } catch { return false; }
}

function detectShells() {
  if (!IS_WIN) {
    const list = [
      { id: 'zsh', name: 'zsh', type: 'zsh', file: '/bin/zsh' },
      { id: 'bash', name: 'bash', type: 'bash', file: '/bin/bash' },
      { id: 'fish', name: 'fish', type: 'fish', file: ['/opt/homebrew/bin/fish', '/usr/local/bin/fish', '/usr/bin/fish'].find(exists) || '' },
    ].filter((s) => s.file && exists(s.file));
    // the user's login shell first
    const login = process.env.SHELL && list.find((s) => s.file === process.env.SHELL);
    return login ? [login, ...list.filter((s) => s !== login)] : list;
  }
  const sys = process.env.SystemRoot || 'C:\\Windows';
  const pf = process.env.ProgramFiles || 'C:\\Program Files';
  const shells = [
    { id: 'cmd', name: '명령 프롬프트', type: 'cmd', file: path.join(sys, 'System32', 'cmd.exe') },
    { id: 'powershell', name: 'PowerShell', type: 'ps', file: path.join(sys, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe') },
  ];
  const pwsh = path.join(pf, 'PowerShell', '7', 'pwsh.exe');
  if (exists(pwsh)) shells.push({ id: 'pwsh', name: 'PowerShell 7', type: 'ps', file: pwsh });
  const gitBash = [path.join(pf, 'Git', 'bin', 'bash.exe'), path.join(process.env['ProgramFiles(x86)'] || '', 'Git', 'bin', 'bash.exe')].find(exists);
  if (gitBash) shells.push({ id: 'gitbash', name: 'Git Bash', type: 'bash', file: gitBash });
  const wsl = path.join(sys, 'System32', 'wsl.exe');
  if (exists(wsl)) shells.push({ id: 'wsl', name: 'WSL', type: 'wsl', file: wsl });
  return shells;
}

const SHELLS = detectShells();

/* ------------------------------------------------------------------ */
/* Agent launch commands                                               */
/* ------------------------------------------------------------------ */

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SAFE_ARGS_RE = /^[\w\s.\-=:,/@[\]"']*$/;

/** spec: { type: 'claude'|'codex', mode: 'new'|'continue'|'pick'|'resume', sessionId, permissionMode } */
function agentCommand(a) {
  if (!a || (a.type !== 'claude' && a.type !== 'codex')) return '';
  const parts = [];
  const id = UUID_RE.test(String(a.sessionId || '')) ? a.sessionId : '';
  if (a.type === 'claude') {
    parts.push('claude');
    if (a.mode === 'continue') parts.push('--continue');
    else if (a.mode === 'pick') parts.push('--resume');
    else if (a.mode === 'resume' && id) parts.push('--resume', id);
    else if (id) parts.push('--session-id', id);
    if (a.permissionMode && /^[a-zA-Z]+$/.test(a.permissionMode)) parts.push('--permission-mode', a.permissionMode);
    const extra = (store.settings.claudeArgs || '').trim();
    if (extra && SAFE_ARGS_RE.test(extra)) parts.push(extra);
  } else {
    parts.push('codex');
    if (a.mode === 'continue') parts.push('resume', '--last');
    else if (a.mode === 'pick') parts.push('resume');
    else if (a.mode === 'resume' && id) parts.push('resume', id);
    const extra = (store.settings.codexArgs || '').trim();
    if (extra && SAFE_ARGS_RE.test(extra)) parts.push(extra);
  }
  return parts.join(' ');
}

/* ------------------------------------------------------------------ */
/* PTY management                                                      */
/* ------------------------------------------------------------------ */

const ptys = new Map(); // id -> { p, pid, agent }
const outBuffers = new Map();
let flushTimer = null;
let win = null;
let runningCount = 0;
let forceClose = false;

function send(channel, ...args) {
  if (win && !win.isDestroyed()) win.webContents.send(channel, ...args);
}
/** To the window that shows a pty's tab (a tab dragged out of the window took its pty along); else the main one. */
function sendTo(wc, channel, ...args) {
  if (wc && !wc.isDestroyed()) wc.send(channel, ...args);
  else send(channel, ...args);
}

function flushOutput() {
  flushTimer = null;
  for (const [id, data] of outBuffers) {
    const r = ptys.get(id);
    if (r && r.hold) continue; // its tab is on its way to a new window: kept until that window takes it
    sendTo(r && r.wc, 'pty:data', id, data);
    outBuffers.delete(id);
  }
}

/**
 * A folder we may start a shell in, or open? A tab's folder is whatever a program printed (OSC 9;9 / OSC 7), so it is
 * not trusted: a file there would be run by shell.openPath, and on Windows merely looking at \\host\share logs on to
 * that host with the user's credentials. A network path therefore only counts inside a project the user added.
 */
function isFolder(p) {
  if (typeof p !== 'string' || !p) return false;
  if (IS_WIN && /^[\\/]{2}/.test(p)) {
    const at = normPath(p).toLowerCase();
    const wsl = /^\\\\wsl(\$|\.localhost)\\/.test(at); // WSL's own share is served by this machine: no network logon
    const known = wsl || (Array.isArray(store.projects) ? store.projects : []).some((x) => {
      const root = x && typeof x.path === 'string' && /^[\\/]{2}/.test(x.path) ? normPath(x.path).toLowerCase() : '';
      return root && (at === root || at.startsWith(root + '\\'));
    });
    if (!known) return false;
  }
  try { return fs.statSync(p).isDirectory(); } catch { return false; }
}

function resolveCwd(cwd) {
  if (isFolder(cwd)) return cwd;
  return HOME;
}

// Emits OSC 9;9 (current directory) from each shell prompt so the UI always knows the real cwd.
const PS_PROMPT_HOOK = "$global:__mtPrompt = $function:prompt; function global:prompt { $e = [char]27; $loc = $executionContext.SessionState.Path.CurrentLocation.ProviderPath; \"$e]9;9;$loc$e\\\" + (& $global:__mtPrompt) }";

/*
 * macOS / Linux shells: load the user's own startup files untouched, then add a tiny hook that
 * reports the current directory (OSC 9;9) at every prompt. zsh via a wrapper ZDOTDIR, bash via --rcfile.
 */
const OSC_CWD_SH = 'printf "\\033]9;9;%s\\033\\\\" "$PWD"';
function shellIntegrationDir() {
  const dir = path.join(app.getPath('userData'), 'shell');
  const zdir = path.join(dir, 'zsh');
  try {
    fs.mkdirSync(zdir, { recursive: true });
    const src = (f) => `[ -f "\${MT_USER_ZDOTDIR:-$HOME}/${f}" ] && ZDOTDIR="\${MT_USER_ZDOTDIR:-$HOME}" . "\${MT_USER_ZDOTDIR:-$HOME}/${f}"\n`;
    // .zshenv is where people point ZDOTDIR somewhere else (~/.config/zsh). An assignment in front of "." is undone
    // when the file ends, so here ZDOTDIR is set and put back by hand, and a new value goes on in MT_USER_ZDOTDIR:
    // the other startup files are then read from that folder.
    fs.writeFileSync(path.join(zdir, '.zshenv'), [
      '__mt_zdotdir="$ZDOTDIR"',
      'ZDOTDIR="${MT_USER_ZDOTDIR:-$HOME}"',
      '[ -f "$ZDOTDIR/.zshenv" ] && . "$ZDOTDIR/.zshenv"',
      '[ "${ZDOTDIR-}" != "${MT_USER_ZDOTDIR:-$HOME}" ] && MT_USER_ZDOTDIR="${ZDOTDIR-}"',
      'ZDOTDIR="$__mt_zdotdir"; unset __mt_zdotdir',
      ''].join('\n'));
    fs.writeFileSync(path.join(zdir, '.zprofile'), src('.zprofile'));
    // macOS /etc/zshrc has just set HISTFILE=${ZDOTDIR:-$HOME}/.zsh_history, with our folder as ZDOTDIR: back to the
    // user's own history file (their .zshrc, read next, may still choose another)
    fs.writeFileSync(path.join(zdir, '.zshrc'),
      `[[ "\${HISTFILE-}" == "$ZDOTDIR"/* ]] && HISTFILE="\${MT_USER_ZDOTDIR:-$HOME}/.zsh_history"\n${src('.zshrc')}__mt_cwd() { ${OSC_CWD_SH}; }\nautoload -Uz add-zsh-hook 2>/dev/null && add-zsh-hook precmd __mt_cwd || precmd_functions+=(__mt_cwd)\n`);
    fs.writeFileSync(path.join(zdir, '.zlogin'), `${src('.zlogin')}ZDOTDIR="\${MT_USER_ZDOTDIR:-$HOME}"\n`);
    // bash: what a login shell reads, /etc/profile first (on macOS it builds PATH from /etc/paths and /etc/paths.d)
    fs.writeFileSync(path.join(dir, 'bashrc'),
      `[ -f /etc/profile ] && . /etc/profile\nif [ -f ~/.bash_profile ]; then . ~/.bash_profile; elif [ -f ~/.profile ]; then . ~/.profile; fi\n[ -f ~/.bashrc ] && . ~/.bashrc\n__mt_cwd() { ${OSC_CWD_SH}; }\nPROMPT_COMMAND="__mt_cwd\${PROMPT_COMMAND:+; $PROMPT_COMMAND}"\n`);
  } catch { /* integration is optional */ }
  return dir;
}

/**
 * LANG for a shell that was given none (an app started from Finder has no locale, and without one non-ASCII text
 * breaks): the system's own locale in UTF-8, "en-US" → en_US.UTF-8. macOS only knows the language / region pairs
 * under /usr/share/locale (English in Korea, en_KR, is not one) and an unknown name would drop every tool to the
 * C locale: then, and when the system does not say, en_US.UTF-8.
 */
function systemLang() {
  const m = /^([a-z]{2,3})(?:-[A-Za-z]{4})?-([A-Za-z]{2})\b/.exec(app.getSystemLocale() || '');
  const lang = m ? `${m[1]}_${m[2].toUpperCase()}.UTF-8` : '';
  return lang && (!IS_MAC || exists(`/usr/share/locale/${lang}`)) ? lang : 'en_US.UTF-8';
}

/**
 * Was MinsuTerm itself started from inside an agent session (run from Claude Code or Codex, as during development)?
 * Only then is every CLAUDE_CODE_* / CODEX_* variable part of that session. For everyone else those are the user's own
 * settings (CLAUDE_CODE_USE_BEDROCK, CLAUDE_CODE_GIT_BASH_PATH, CODEX_HOME …), which the agents in the tabs need.
 */
const INSIDE_AGENT = ['CLAUDECODE', 'CODEX_THREAD_ID', 'CODEX_SANDBOX', 'CODEX_SANDBOX_NETWORK_DISABLED', 'CODEX_MANAGED_PACKAGE_ROOT'].some((k) => process.env[k]);
/** What points at one particular session even then (an editor's terminal sets the last two for its own claude). */
const SESSION_MARKERS = ['CLAUDECODE', 'CLAUDE_CODE_ENTRYPOINT', 'CLAUDE_CODE_SSE_PORT'];

/** spec: { id, shellId, cwd, agent, cols, rows } */
function spawnPty(spec, wc = null) {
  const sh = SHELLS.find((s) => s.id === spec.shellId) || SHELLS.find((s) => s.id === store.settings.defaultShell) || SHELLS[0];
  const cwd = resolveCwd(spec.cwd);
  const initCmd = agentCommand(spec.agent);
  const env = {
    ...process.env,
    TERM: 'xterm-256color',
    COLORTERM: 'truecolor',
    TERM_PROGRAM: 'MinsuTerm',
    MINSUTERM: '1',
  };
  delete env.ELECTRON_RUN_AS_NODE;
  // never leak an outer agent session into the user's shells
  for (const k of Object.keys(env)) {
    const session = INSIDE_AGENT ? k === 'CLAUDECODE' || k.startsWith('CLAUDE_CODE_') || k.startsWith('CODEX_') : SESSION_MARKERS.includes(k);
    if (session || k.startsWith('MT_TEST')) delete env[k];
  }

  let args = [];
  let writeLater = '';
  if (!IS_WIN) {
    env.LANG = env.LANG || systemLang(); // apps launched from Finder get no locale: keep non-ASCII text intact
    const integ = shellIntegrationDir();
    if (sh.type === 'zsh') {
      if (process.env.ZDOTDIR) env.MT_USER_ZDOTDIR = process.env.ZDOTDIR;
      env.ZDOTDIR = path.join(integ, 'zsh');
      args = ['-l'];
    } else if (sh.type === 'bash') {
      args = ['--rcfile', path.join(integ, 'bashrc'), '-i'];
    } else if (sh.type === 'fish') {
      args = ['-l', '-C', `function __mt_cwd --on-event fish_prompt; printf "\\e]9;9;%s\\e\\\\" "$PWD"; end`];
    } else {
      args = ['-l'];
    }
    writeLater = initCmd;
  } else if (sh.type === 'cmd') {
    env.PROMPT = '$E]9;9;$P$E\\' + (process.env.PROMPT || '$P$G');
    // node-pty quotes an argument list itself and writes an inner quote as \", which cmd hands on as it is
    // ("be brief" would arrive as "be and brief"): a command with quotes goes to cmd as the raw command line.
    args = !initCmd ? [] : initCmd.includes('"') ? `/K ${initCmd}` : ['/K', initCmd];
  } else if (sh.type === 'ps') {
    args = ['-NoLogo', '-NoExit', '-Command', initCmd ? `${PS_PROMPT_HOOK}; ${initCmd}` : PS_PROMPT_HOOK];
  } else if (sh.type === 'bash') {
    env.PROMPT_COMMAND = 'printf "\\e]9;9;%s\\e\\\\" "$(cygpath -w "$PWD")"';
    args = ['--login', '-i'];
    writeLater = initCmd;
  } else {
    writeLater = initCmd;
  }

  const p = pty.spawn(sh.file, args, {
    name: 'xterm-256color',
    cols: Math.max(2, spec.cols | 0 || 80),
    rows: Math.max(2, spec.rows | 0 || 24),
    cwd,
    env,
    ...(IS_WIN ? { useConpty: true } : {}),
  });

  // wc: the window showing its tab · bareAt: when it was last seen with no agent in it (an agent process in it started
  // after that: what sets apart its sub-agents from those of an earlier one, see aliveFrom)
  const rec = { p, pid: p.pid, agent: null, wc, bareAt: Date.now() };
  ptys.set(spec.id, rec);
  p.onData((data) => {
    ptyIoAt = Date.now();
    outBuffers.set(spec.id, (outBuffers.get(spec.id) || '') + data);
    if (!flushTimer) flushTimer = setTimeout(flushOutput, 6);
  });
  p.onExit(({ exitCode }) => {
    flushOutput();
    // Windows: node-pty frees a pty only in kill(). A shell that ended by itself (one we killed is no longer in the
    // map) would keep its output worker thread and its console host until the app quits: release both. Not with
    // kill(): that looks the console's processes up by the shell's pid, which Windows may have given away by now.
    if (IS_WIN && ptys.get(spec.id) === rec) {
      try { p._agent._conoutSocketWorker.dispose(); p._agent._inSocket.destroy(); } catch { /* node-pty changed inside */ }
    }
    ptys.delete(spec.id);
    sendTo(rec.wc, 'pty:exit', spec.id, exitCode);
  });
  if (writeLater) setTimeout(() => { try { p.write(writeLater + '\r'); } catch { /* ignore */ } }, 700);
  if (initCmd) scheduleProbe(900, 2200, 4000);

  return { pid: p.pid, cwd, shellId: sh.id };
}

/** The ptys of one window (and any whose window is gone): what a page that starts or a window that closes leaves. */
function killOwnedBy(wc) {
  for (const [id, r] of ptys) {
    if (r.hold) continue; // on its way to another window
    if (r.wc && r.wc !== wc && !r.wc.isDestroyed()) continue; // another window's
    try { r.p.kill(); } catch { /* ignore */ }
    ptys.delete(id);
    outBuffers.delete(id);
  }
}

function killAll() {
  for (const { p } of ptys.values()) {
    try { p.kill(); } catch { /* ignore */ }
  }
  ptys.clear();
}

/* ------------------------------------------------------------------ */
/* Agent detection: watch each shell's process tree for claude / codex */
/* ------------------------------------------------------------------ */

const PROBE_SCRIPT = [
  '$ErrorActionPreference = "SilentlyContinue"',
  '[Console]::OutputEncoding = [Text.Encoding]::UTF8',
  'while ($true) {',
  '  $line = [Console]::In.ReadLine()',
  '  if ($null -eq $line) { break }',
  '  foreach ($p in (Get-CimInstance Win32_Process -Property ProcessId,ParentProcessId,Name,CommandLine)) {',
  '    $c = ""',
  // the command line of node / bun (which script it runs) and of the agents themselves (the session they resume)
  '    if ($p.Name -eq "node.exe" -or $p.Name -eq "bun.exe" -or $p.Name -eq "claude.exe" -or $p.Name -eq "codex.exe") { $c = [string]$p.CommandLine; $c = $c -replace "[\\r\\n\\t]", " " }',
  '    [Console]::Out.WriteLine("$($p.ProcessId)`t$($p.ParentProcessId)`t$($p.Name)`t$c")',
  '  }',
  '  [Console]::Out.WriteLine("<<END>>")',
  '  [Console]::Out.Flush()',
  '}',
].join('\n');

let probe = null;
let probeBuf = '';
let probeBusy = false;
let probeTimer = null; // gives up on a query that gets no answer
let probeFails = 0; // failures in a row
let probeAfter = 0; // no new probe before this time
const PROBE_TIMEOUT = 15000; // a query takes ~200 ms; the first one also has to start PowerShell
let ptyIoAt = 0; // the last input to or output from any pty
let probeSentAt = 0; // when the query in flight was sent
let probedAt = -1; // when the query of the last whole snapshot that came back was sent
/** Does a snapshot hold every tab's shell? (one that does not tells nothing about that tab: the safety net asks again) */
function probeWhole(snap) {
  const s = '\n' + snap;
  for (const r of ptys.values()) {
    const root = r.p.pid || r.pid;
    if (!root || !s.includes(`\n${root}\t`)) return false;
  }
  return true;
}

/**
 * The probe gave no answer, died or could not be started: drop it. The next one starts after a pause that grows while
 * it keeps failing (PowerShell blocked by a policy, WMI out of order) instead of with every query.
 */
function probeFailed(ps) {
  if (ps && probe !== ps) return; // an earlier one, dropped already
  clearTimeout(probeTimer);
  probe = null;
  probeBusy = false;
  probeBuf = '';
  probeFails++;
  probeAfter = Date.now() + Math.min(300000, 1000 * 2 ** probeFails); // 2 s, 4 s, 8 s … 5 min
  try { ps.kill(); } catch { /* never started, or gone */ }
}

function startProbe() {
  if (probe || Date.now() < probeAfter) return;
  const sys = process.env.SystemRoot || 'C:\\Windows';
  const encoded = Buffer.from(PROBE_SCRIPT, 'utf16le').toString('base64');
  let ps = null;
  try {
    ps = probe = spawn(path.join(sys, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe'),
      ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', encoded],
      { windowsHide: true, stdio: ['pipe', 'pipe', 'ignore'] });
    // without these listeners a PowerShell that is blocked, or that dies while it is written to, is an uncaught
    // error (Electron shows a dialog for it)
    ps.on('error', () => probeFailed(ps));
    ps.on('exit', () => probeFailed(ps));
    ps.stdin.on('error', () => {});
    ps.stdout.setEncoding('utf8');
    ps.stdout.on('data', (d) => {
      if (probe !== ps) return;
      probeBuf += d;
      const end = probeBuf.indexOf('<<END>>');
      if (end >= 0) {
        const snap = probeBuf.slice(0, end);
        probeBuf = probeBuf.slice(end + 7);
        probeBusy = false;
        probeFails = 0;
        clearTimeout(probeTimer);
        if (probeWhole(snap)) probedAt = probeSentAt;
        analyze(snap, probeSentAt);
      }
    });
  } catch { probeFailed(ps); }
}

function classify(name, cmdline) {
  const n = name.toLowerCase().replace(/\.exe$/, ''); // Windows: claude.exe · macOS: claude
  if (n === 'claude') return 'claude';
  if (n === 'codex') return 'codex';
  // macOS native installs run a versioned binary (…/claude/versions/2.0.14): look at the command name too
  const argv0 = path.basename(String(cmdline || '').trim().split(/\s+/)[0] || '').toLowerCase();
  if (argv0 === 'claude') return 'claude';
  if (argv0 === 'codex') return 'codex';
  if (n === 'node' || n === 'bun') {
    const c = cmdline.toLowerCase();
    if (/@anthropic-ai[\\/]claude-code|claude-code[\\/]cli/.test(c)) return 'claude';
    if (/@openai[\\/]codex|[\\/]codex\.js/.test(c)) return 'codex';
  }
  return null;
}

/**
 * The session an agent was started on, from its command line (`claude --resume <id>`, `--session-id <id>`): a
 * session typed by hand is known at once, not guessed later from the transcripts that changed lately in its folder,
 * which picked another session working in the same folder. A forked resume starts a new session: not this id.
 */
function sessionArg(cmd) {
  const c = String(cmd || '');
  if (/--fork-session/.test(c)) return '';
  const m = /(?:^|\s)(?:--resume|-r|--session-id)(?:\s+|=)"?([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i.exec(c);
  return m ? m[1].toLowerCase() : '';
}

/** `claude attach <id|name>` → { id, exe }: the short id (or name) it names, and the claude binary that ran it. */
function attachArg(cmd) {
  const m = /^\s*"?([^"]*?claude(?:\.exe)?)"?\s+attach\s+"?([A-Za-z0-9_.-]{4,64})"?\s*$/i.exec(String(cmd || ''));
  return m ? { id: m[2].toLowerCase(), exe: m[1] } : null;
}
const attachIds = new Map(); // short id → full session id of a background Claude session
const attachAsked = new Map(); // short id → when it was last asked (a failed answer is not asked again at once)
function resolveAttach({ id, exe }, done) {
  if (Date.now() - (attachAsked.get(id) || 0) < 15000) return;
  attachAsked.set(id, Date.now());
  const bin = exe && /[\\/]/.test(exe) && exists(exe) ? exe : 'claude';
  execFile(bin, ['agents', '--json'], { windowsHide: true, timeout: 10000, maxBuffer: 4 * 1024 * 1024, shell: bin === 'claude' && IS_WIN }, (err, out) => {
    if (err) return;
    try {
      const j = JSON.parse(String(out)), list = Array.isArray(j) ? j : j.sessions || j.agents || [];
      for (const s of list) {
        const sid = String(s.sessionId || '');
        if (!UUID_RE.test(sid)) continue;
        if (String(s.id || '').toLowerCase() === id || sid.startsWith(id) || String(s.name || '').toLowerCase() === id) { attachIds.set(id, sid); break; }
      }
      if (attachIds.has(id)) done();
    } catch { /* not JSON: an older Claude */ }
  });
}

let attachWaiting = false; // a `claude attach` tab whose full session id is not known yet (asked again by the safety net)
function analyze(snap, sent = 0) {
  let waiting = false;
  const children = new Map();
  const info = new Map();
  for (const line of snap.split(/\r?\n/)) {
    if (!line) continue;
    const [pid, ppid, name, cmd = ''] = line.split('\t');
    const id = Number(pid);
    const pp = Number(ppid);
    if (!id) continue;
    info.set(id, { name: name || '', cmd });
    if (!children.has(pp)) children.set(pp, []);
    children.get(pp).push(id);
  }
  for (const [tabId, rec] of ptys) {
    let found = null;
    const root = rec.p.pid || rec.pid; // ConPTY assigns the pid asynchronously
    // a snapshot without the tab's own shell is not a whole one (a failed query comes back empty): it must not
    // take the tab's agent, and with it the session id, away
    if (!root || !info.has(root)) continue;
    const stack = [...(children.get(root) || [])];
    const seen = new Set();
    let sid = '', short = null;
    while (stack.length && !found) {
      const id = stack.shift();
      if (seen.has(id)) continue;
      seen.add(id);
      const it = info.get(id);
      if (it) found = classify(it.name, it.cmd);
      if (found) { sid = sessionArg(it.cmd); if (!sid && found === 'claude') short = attachArg(it.cmd); }
      if (!found) stack.push(...(children.get(id) || []));
    }
    if (!found && sent) rec.bareAt = Math.max(rec.bareAt || 0, sent); // (an agent seen later started after this query)
    // `claude attach <short id>`: the command line names the background session only by its short id — ask Claude
    // for the full one (once; answered a moment later, when the tab is told again)
    if (short) {
      const full = attachIds.get(short.id);
      if (full) sid = full;
      else {
        waiting = true;
        resolveAttach(short, () => { if (rec.agent === 'claude' && attachIds.get(short.id) && rec.sid !== attachIds.get(short.id)) { rec.sid = attachIds.get(short.id); sendTo(rec.wc, 'pty:agent', tabId, 'claude', rec.sid, true, rec.bareAt); } });
      }
    }
    if (found !== rec.agent || (found && sid && sid !== rec.sid)) {
      rec.agent = found;
      rec.sid = found ? sid : '';
      // (attached: a background session's client — the agent process itself started before this tab saw it)
      sendTo(rec.wc, 'pty:agent', tabId, found, rec.sid, !!short, rec.bareAt);
    }
  }
  attachWaiting = waiting;
}

/** macOS / Linux: one `ps` snapshot, in the same "pid ppid name cmd" shape the analyser reads. */
function runPsProbe() {
  if (probeBusy) return;
  probeBusy = true;
  const sent = Date.now();
  execFile('/bin/ps', ['-axo', 'pid=,ppid=,ucomm=,args='], { maxBuffer: 8 * 1024 * 1024 }, (err, stdout) => {
    probeBusy = false;
    if (err) return;
    const rows = [];
    for (const line of stdout.split('\n')) {
      const m = line.match(/^\s*(\d+)\s+(\d+)\s+(\S+)\s*(.*)$/);
      if (m) rows.push(`${m[1]}\t${m[2]}\t${m[3]}\t${m[4].replace(/\t/g, ' ')}`);
    }
    const snap = rows.join('\n');
    if (probeWhole(snap)) probedAt = sent;
    analyze(snap, sent);
  });
}

function runProbe() {
  if (!ptys.size) return;
  if (!IS_WIN) return runPsProbe();
  startProbe();
  if (!probe || probeBusy) return;
  probeBusy = true;
  const ps = probe;
  clearTimeout(probeTimer);
  probeTimer = setTimeout(() => probeFailed(ps), PROBE_TIMEOUT); // a hung WMI call would end agent detection for good
  probeSentAt = Date.now();
  try { ps.stdin.write('x\n'); } catch { probeFailed(ps); }
}

/**
 * Process-tree queries cost ~200 ms of WMI time, so they only run on demand:
 * a burst after `claude` / `codex` is entered, a check when a shell prompt
 * reappears in an agent tab, and a slow safety net for anything missed.
 */
const probeTimers = new Set();
function scheduleProbe(...delays) {
  for (const ms of delays.flat()) {
    const t = setTimeout(() => { probeTimers.delete(t); runProbe(); }, ms);
    probeTimers.add(t);
  }
}
void probeTimer;

// The safety net (a PowerShell WMI query of ~140 ms on Windows) runs only when some pty had input or output since the
// last snapshot was asked for: an agent that starts or ends shows in its tab (its screen, the shell's prompt again),
// so while every tab is quiet there is nothing new to find. The bursts asked for (scheduleProbe) always run.
// (and while a `claude attach` tab waits for its session id: a failed ask is retried only from a look)
setInterval(() => { if (ptyIoAt >= probedAt || attachWaiting) runProbe(); }, 10000);

/* ------------------------------------------------------------------ */
/* Session history: Claude (~/.claude/projects) and Codex (~/.codex)   */
/* ------------------------------------------------------------------ */

// the folders the agents in the tabs use: theirs can be moved with CLAUDE_CONFIG_DIR / CODEX_HOME (the latter does not
// reach the tabs when MinsuTerm runs inside an agent session, see spawnPty)
const CLAUDE_PROJECTS = path.join(process.env.CLAUDE_CONFIG_DIR || path.join(HOME, '.claude'), 'projects');
const CODEX_HOME = (!INSIDE_AGENT && process.env.CODEX_HOME) || path.join(HOME, '.codex');
const parseCache = new Map(); // file -> { mtimeMs, info }

const normPath = (p) => {
  let r = path.resolve(String(p || ''));
  if (r.length > 3) r = r.replace(/[\\/]+$/, '');
  return r;
};
const samePath = (a, b) => normPath(a).toLowerCase() === normPath(b).toLowerCase();

function claudeDirFor(cwd) {
  return path.join(CLAUDE_PROJECTS, normPath(cwd).replace(/[^A-Za-z0-9]/g, '-'));
}
/**
 * A Claude session's transcript: in the folder for the tab's directory, or else wherever it is under the projects
 * folder (`cd /d C:\ && claude --resume <id>` on one line: the tab's directory still says where the shell was).
 */
const claudeFound = new Map(); // id → transcript found elsewhere, or the time it was looked for in vain
function claudeFile(cwd, id) {
  const f = path.join(claudeDirFor(cwd), `${id}.jsonl`);
  if (exists(f)) return f;
  const hit = claudeFound.get(id);
  if (typeof hit === 'string' && exists(hit)) return hit;
  if (typeof hit === 'number' && Date.now() - hit < 10000) return f; // looked a moment ago: not there
  try {
    for (const d of fs.readdirSync(CLAUDE_PROJECTS)) {
      const g = path.join(CLAUDE_PROJECTS, d, `${id}.jsonl`);
      if (exists(g)) { claudeFound.set(id, g); return g; }
    }
  } catch { /* ignore */ }
  claudeFound.set(id, Date.now());
  if (claudeFound.size > 100) claudeFound.delete(claudeFound.keys().next().value);
  return f;
}

function readHead(file, size, max) {
  const fd = fs.openSync(file, 'r');
  try {
    const len = Math.min(size, max);
    const buf = Buffer.alloc(len);
    const n = fs.readSync(fd, buf, 0, len, 0);
    let tail = '';
    if (size > max * 2) {
      const tb = Buffer.alloc(max);
      const tn = fs.readSync(fd, tb, 0, max, size - max);
      tail = '\n' + tb.toString('utf8', 0, tn);
    } else if (size > max) {
      const rest = Buffer.alloc(size - max);
      const rn = fs.readSync(fd, rest, 0, size - max, max);
      tail = rest.toString('utf8', 0, rn);
    }
    return buf.toString('utf8', 0, n) + tail;
  } finally {
    fs.closeSync(fd);
  }
}
/** readHead for the session lists the window asks for: the same text, read without holding the main thread. */
async function readHeadAsync(file, size, max) {
  const fh = await fs.promises.open(file, 'r');
  try {
    const len = Math.min(size, max);
    const buf = Buffer.alloc(len);
    const n = (await fh.read(buf, 0, len, 0)).bytesRead;
    let tail = '';
    if (size > max * 2) {
      const tb = Buffer.alloc(max);
      const tn = (await fh.read(tb, 0, max, size - max)).bytesRead;
      tail = '\n' + tb.toString('utf8', 0, tn);
    } else if (size > max) {
      const rest = Buffer.alloc(size - max);
      const rn = (await fh.read(rest, 0, size - max, max)).bytesRead;
      tail = rest.toString('utf8', 0, rn);
    }
    return buf.toString('utf8', 0, n) + tail;
  } finally {
    await fh.close();
  }
}

/**
 * Text without its <tag>…</tag> blocks, whitespace squeezed. One pass, with exactly the result of
 * replace(/<[^>]+>[\s\S]*?<\/[^>]+>/g, ' '): that pattern reads on to the end of the text from every "<…>" that has
 * no closing tag after it, which held the main thread for seconds on a pasted stack trace.
 */
function cleanText(text) {
  const s = String(text || '');
  let out = '';
  let from = 0; // start of what is not copied yet
  let pos = 0;
  for (;;) {
    const lt = s.indexOf('<', pos);
    const gt = lt < 0 ? -1 : s.indexOf('>', lt + 1);
    if (gt < 0) break; // no "<…>" left
    if (gt === lt + 1) { pos = gt; continue; } // "<>" opens nothing
    let end = 0; // where the first closing tag after it ends
    for (let c = s.indexOf('</', gt + 1); c >= 0; c = s.indexOf('</', c + 2)) {
      const h = s.indexOf('>', c + 2);
      if (h === c + 2) continue; // "</>" closes nothing
      end = h + 1; // stays 0 when no ">" follows
      break;
    }
    if (!end) break; // no closing tag left for this "<…>", so none for a later one either
    out += s.slice(from, lt) + ' ';
    from = pos = end;
  }
  return (out + s.slice(from)).replace(/\s+/g, ' ').trim();
}

function cached(file, stat, parse) {
  const c = parseCache.get(file);
  if (c && c.mtimeMs === stat.mtimeMs) return c.info;
  let info = null;
  try { info = parse(file, stat); } catch { info = null; }
  parseCache.set(file, { mtimeMs: stat.mtimeMs, info });
  return info;
}
/** cached() for the session lists the window asks for: parse(file, stat, text) on the head (and tail) read without holding the main thread. */
async function cachedAsync(file, stat, parse, max) {
  const c = parseCache.get(file);
  if (c && c.mtimeMs === stat.mtimeMs) return c.info;
  let info = null;
  try { info = parse(file, stat, await readHeadAsync(file, stat.size, max)); } catch { info = null; }
  parseCache.set(file, { mtimeMs: stat.mtimeMs, info });
  return info;
}
/** fn over a list a few at a time (their reads overlap, without a flood of open files) → the results, in order. */
async function inBatches(list, fn, n = 8) {
  const out = [];
  for (let i = 0; i < list.length; i += n) out.push(...await Promise.all(list.slice(i, i + n).map(fn)));
  return out;
}
const CLAUDE_HEAD = 512 * 1024; // how much of a transcript's head (and tail) the lists read
const CODEX_HEAD = 256 * 1024;

/* Claude */

/**
 * A user entry the user did not type: a background task or sub-agent reporting back (<task-notification>, recorded as
 * a user message with an origin other than "human"). Its tags stripped, what is left ("</task-notification>") would
 * pass for a prompt and become a title.
 */
const notTyped = (o) => !!(o.origin && o.origin.kind && o.origin.kind !== 'human')
  || (typeof (o.message && o.message.content) === 'string' && /^\s*<task-notification>/.test(o.message.content));

function parseClaude(file, stat, text = readHead(file, stat.size, CLAUDE_HEAD)) { // (text: read already, by cachedAsync)
  let customTitle = '';
  let aiTitle = '';
  let lastPrompt = '';
  let firstPrompt = '';
  let messages = 0;
  let branch = '';
  for (const line of text.split('\n')) {
    if (!line || line[0] !== '{') continue;
    let o;
    try { o = JSON.parse(line); } catch { continue; }
    if (o.type === 'custom-title' && o.customTitle) customTitle = o.customTitle;
    else if (o.type === 'ai-title' && o.aiTitle) aiTitle = o.aiTitle;
    else if (o.type === 'last-prompt' && o.lastPrompt) lastPrompt = o.lastPrompt;
    else if (o.type === 'assistant') messages++;
    else if (o.type === 'user' && !o.isMeta && !o.isSidechain) {
      messages++;
      if (o.gitBranch) branch = o.gitBranch;
      if (!firstPrompt && o.message && typeof o.message.content === 'string' && !notTyped(o)) {
        const t = cleanText(o.message.content);
        if (t && !t.startsWith('/') && !t.startsWith('Caveat:')) firstPrompt = t;
      }
    }
  }
  const title = customTitle || aiTitle || firstPrompt || cleanText(lastPrompt);
  if (!messages) return null; // metadata only (e.g. opened and closed without a prompt): claude --resume rejects it
  return {
    agent: 'claude',
    id: path.basename(file, '.jsonl'),
    title: (title || '(제목 없음)').slice(0, 140),
    lastPrompt: cleanText(lastPrompt).slice(0, 200),
    branch,
    mtime: stat.mtimeMs,
  };
}

/** A folder's Claude transcripts, newest first. Asked by the window (each finished task, an open folder's list every 15 s): stat'ed together, off the main thread. */
async function claudeFiles(cwd) {
  const dir = claudeDirFor(cwd);
  let names;
  try { names = (await fs.promises.readdir(dir)).filter((n) => n.endsWith('.jsonl')); } catch { return []; }
  const stats = await inBatches(names, (n) => fs.promises.stat(path.join(dir, n)).catch(() => null), 64); // (64 at a time: no long hold)
  const out = [];
  names.forEach((n, i) => { if (stats[i]) out.push({ file: path.join(dir, n), stat: stats[i], id: n.slice(0, -6) }); });
  return out.sort((a, b) => b.stat.mtimeMs - a.stat.mtimeMs);
}

/* Codex */

function codexFiles(maxDays = 120) {
  const root = path.join(CODEX_HOME, 'sessions');
  const out = [];
  const cutoff = Date.now() - maxDays * 86400000;
  const walk = (dir, depth) => {
    let ents;
    try { ents = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const e of ents) {
      const full = path.join(dir, e.name);
      if (e.isDirectory() && depth < 3) walk(full, depth + 1);
      else if (e.isFile() && e.name.endsWith('.jsonl')) {
        try {
          const stat = fs.statSync(full);
          if (stat.mtimeMs >= cutoff) out.push({ file: full, stat });
        } catch { /* ignore */ }
      }
    }
  };
  walk(root, 0);
  return out.sort((a, b) => b.stat.mtimeMs - a.stat.mtimeMs);
}
/**
 * codexFiles for what the window asks (the same list): the tree read and its files stat'ed off the main thread.
 * want(path): only the files it takes are stat'ed (looking for one session). The day folders are not skipped by their
 * date: a resumed session goes on in the file of the day it started.
 */
async function codexFilesAsync(maxDays = 120, want = null) {
  const cutoff = Date.now() - maxDays * 86400000;
  const walk = async (dir, depth) => {
    let ents;
    try { ents = await fs.promises.readdir(dir, { withFileTypes: true }); } catch { return []; }
    const parts = await Promise.all(ents.map((e) => {
      const full = path.join(dir, e.name);
      if (e.isDirectory() && depth < 3) return walk(full, depth + 1);
      return e.isFile() && e.name.endsWith('.jsonl') && (!want || want(full)) ? [full] : [];
    }));
    return parts.flat();
  };
  const files = await walk(path.join(CODEX_HOME, 'sessions'), 0);
  const stats = await inBatches(files, (f) => fs.promises.stat(f).catch(() => null), 64);
  const out = [];
  files.forEach((file, i) => { const stat = stats[i]; if (stat && stat.mtimeMs >= cutoff) out.push({ file, stat }); });
  return out.sort((a, b) => b.stat.mtimeMs - a.stat.mtimeMs);
}

/**
 * The transcript of one Codex session. Finding it is a walk of the whole sessions tree, and a working tab asks several
 * times a second: where it was found is remembered (only that file is looked at again), and so is, for a few seconds,
 * that it was not found.
 */
const codexFileCache = new Map(); // session id → { file, at }
function codexFile(id) {
  const key = String(id).toLowerCase();
  const c = codexFileCache.get(key);
  if (c && (c.file ? exists(c.file) : Date.now() - c.at < 5000)) return c.file;
  const hit = codexFiles(30).find(({ file }) => path.basename(file).toLowerCase().includes(key));
  if (codexFileCache.size > 200) codexFileCache.clear();
  codexFileCache.set(key, { file: hit ? hit.file : '', at: Date.now() });
  return hit ? hit.file : '';
}

let codexIndex = { mtimeMs: 0, map: new Map() };
function codexTitles() {
  const file = path.join(CODEX_HOME, 'session_index.jsonl');
  try {
    const st = fs.statSync(file);
    if (st.mtimeMs === codexIndex.mtimeMs) return codexIndex.map;
    const map = new Map();
    for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
      if (!line) continue;
      try { const o = JSON.parse(line); if (o.id && o.thread_name) map.set(o.id, o.thread_name); } catch { /* ignore */ }
    }
    codexIndex = { mtimeMs: st.mtimeMs, map };
    return map;
  } catch {
    return codexIndex.map;
  }
}

function parseCodex(file, stat, text = readHead(file, stat.size, CODEX_HEAD)) { // (text: read already, by cachedAsync)
  let id = '';
  let cwd = '';
  let firstPrompt = '';
  let branch = '';
  let spawned = false; // a thread Codex started itself (a sub-agent, a /review), not one the user opened
  for (const line of text.split('\n')) {
    if (!line || line[0] !== '{') continue;
    if (id && firstPrompt) break;
    let o;
    try { o = JSON.parse(line); } catch { continue; }
    const pl = o.payload || {};
    if (o.type === 'session_meta') {
      if (!id) { // the first one is this thread's own: user-opened threads say thread_source "user"
        spawned = (pl.thread_source != null && pl.thread_source !== 'user') || /subagent/i.test(typeof pl.source === 'string' ? pl.source : JSON.stringify(pl.source || ''));
      }
      id = pl.id || pl.session_id || id;
      cwd = pl.cwd || cwd;
      if (pl.git && pl.git.branch) branch = pl.git.branch;
    } else if (!firstPrompt && o.type === 'event_msg' && pl.type === 'user_message' && pl.message) {
      firstPrompt = cleanText(pl.message);
    } else if (!firstPrompt && o.type === 'response_item' && pl.type === 'message' && pl.role === 'user' && Array.isArray(pl.content)) {
      const t = cleanText(pl.content.map((c) => c.text || '').join(' '));
      if (t && !t.startsWith('<') && !/^#\s*AGENTS\.md/i.test(t)) firstPrompt = t;
    }
  }
  if (!id) {
    const m = path.basename(file).match(/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\.jsonl$/i);
    if (m) id = m[1];
  }
  if (!id) return null;
  return { agent: 'codex', id, cwd, firstPrompt: firstPrompt.slice(0, 200), branch, mtime: stat.mtimeMs, spawned };
}

async function codexSessionsFor(cwd, limit) {
  const titles = codexTitles();
  const out = [];
  let scanned = 0;
  const files = (await codexFilesAsync()).slice(0, 601); // (no more than 601 are looked at)
  for (let i = 0; i < files.length; i += 8) { // read a few at a time, taken in order
    const part = files.slice(i, i + 8);
    const infos = await Promise.all(part.map(({ file, stat }) => cachedAsync(file, stat, parseCodex, CODEX_HEAD)));
    for (let j = 0; j < part.length; j++) {
      if (out.length >= limit || scanned > 600) return out;
      scanned++;
      const info = infos[j], { stat } = part[j];
      if (!info || !samePath(info.cwd, cwd)) continue;
      out.push({
        agent: 'codex',
        id: info.id,
        title: (titles.get(info.id) || info.firstPrompt || '(제목 없음)').slice(0, 140),
        lastPrompt: info.firstPrompt,
        branch: info.branch,
        mtime: stat.mtimeMs,
      });
    }
  }
  return out;
}

/**
 * Codex sessions in a folder written in the last `withinMs`, for the room in 진행도, which stands them in beside the
 * Claude sessions it reads from the Claude transcripts: [{ id, title, named, mtimeMs }]. Each open page asks every
 * 5 s; the walk of the sessions tree (a stat of every file) is kept for 12 s. Threads Codex spawned itself (sub-agents,
 * /review) are not sessions of their own. Codex titles every thread itself, so none counts as named by the user.
 */
let codexCrewFiles = { at: 0, files: [] };
function codexCrew(root, withinMs) {
  if (Date.now() - codexCrewFiles.at > 12000) codexCrewFiles = { at: Date.now(), files: codexFiles(30) };
  const titles = codexTitles(), cut = Date.now() - withinMs, out = [];
  for (const { file, stat } of codexCrewFiles.files) {
    if (stat.mtimeMs < cut) break; // newest first
    const info = cached(file, stat, parseCodex);
    if (!info || info.spawned || !samePath(info.cwd, root)) continue;
    out.push({ id: String(info.id).toLowerCase(), title: String(titles.get(info.id) || info.firstPrompt || '').slice(0, 140), named: false, mtimeMs: stat.mtimeMs });
  }
  return out;
}
progress.setCodexCrew(codexCrew);

// listSessions, recentSessions and hasSession answer the window (IPC): their reads are async, so a folder with
// thousands of transcripts does not hold every window while it is looked through
async function listSessions(cwd, limit = 40) {
  const claudePart = async () => {
    const claude = [], files = await claudeFiles(cwd);
    for (let i = 0; i < files.length && claude.length < limit; i += 8) { // read a few at a time, taken in order
      const infos = await Promise.all(files.slice(i, i + 8).map(({ file, stat }) => cachedAsync(file, stat, parseClaude, CLAUDE_HEAD)));
      for (const info of infos) {
        if (claude.length >= limit) break;
        if (info) claude.push(info);
      }
    }
    return claude;
  };
  const [claude, codex] = await Promise.all([claudePart(), codexSessionsFor(cwd, limit)]);
  return [...claude, ...codex].sort((a, b) => b.mtime - a.mtime).slice(0, limit);
}

/** Session ids in cwd written since a timestamp, newest first (follows --continue, /resume, /clear). */
async function recentSessions(agent, cwd, sinceMs) {
  if (agent === 'claude') {
    return (await claudeFiles(cwd)).filter((x) => x.stat.mtimeMs >= sinceMs).map((x) => x.id);
  }
  if (agent === 'codex') {
    const recent = [];
    for (const x of await codexFilesAsync(3)) {
      if (x.stat.mtimeMs < sinceMs) break;
      recent.push(x);
    }
    const infos = await inBatches(recent, ({ file, stat }) => cachedAsync(file, stat, parseCodex, CODEX_HEAD));
    return infos.filter((info) => info && samePath(info.cwd, cwd)).map((info) => info.id);
  }
  return [];
}

async function hasSession(agent, cwd, id) {
  if (!UUID_RE.test(String(id || ''))) return false;
  if (agent === 'claude') {
    const file = path.join(claudeDirFor(cwd), `${id}.jsonl`);
    try { return !!(await cachedAsync(file, await fs.promises.stat(file), parseClaude, CLAUDE_HEAD)); } catch { return false; }
  }
  if (agent === 'codex') {
    const key = id.toLowerCase();
    return (await codexFilesAsync(120, (f) => f.toLowerCase().includes(key))).length > 0; // (only its file is stat'ed)
  }
  return false;
}

/**
 * The folder an agent typed with a change of folder on the same line runs in: `cd /d X && claude`, `cd X; codex`,
 * `pushd X & claude`. The shell reports its folder with its next prompt, which comes only once the agent has exited:
 * until then the tab still has the folder it was in, and the sidebar filed the agent, its tasks and its sessions there.
 * `line` is what was typed (with the prompt in front of it). → that folder, or '' (no change of folder, or one this
 * does not follow: a folder that is not there, a wildcard, `cd -`).
 */
const AGENT_CMD = /(?:&&|&|;)\s*(?:call\s+|&\s*)?"?(?:[^\s"&;|]*[\\/])?(?:claude|codex)(?:\.exe|\.cmd|\.ps1)?"?(?=\s|$)/i;
const CD_CMD = /^(?:cd|chdir|pushd|sl|set-location)(?:\s+(\/d))?(?:\s+-(?:literal)?path)?\s+(.+?)\s*$/i;
function cdTarget(cwd, line, shell) {
  const s = String(line || '').slice(-4000);
  const m = AGENT_CMD.exec(s); // the agent, started as a command of its own after others
  if (!m || !isFolder(cwd)) return '';
  const cmds = s.slice(0, m.index).split(/\s*(?:&&|&|;)\s*/);
  // the first command comes after the prompt ("C:\x>cd /d D:\y", "PS C:\x> cd y", "~/x $ cd y")
  const first = /(?:^|[\s>$#%\u276f\u203a])((?:cd|chdir|pushd|sl|set-location)\s.*)$/i.exec(cmds[0]);
  cmds[0] = first ? first[1] : '';
  let dir = cwd, moved = false;
  for (const c of cmds) {
    const cd = CD_CMD.exec(c.trim());
    if (!cd) continue; // another command (set X=1): not a change of folder
    let t = cd[2].replace(/^(["'])(.*)\1$/, '$2');
    if (!t || t === '-' || /[*?<>|`]/.test(t)) return '';
    t = t.replace(/%(\w+)%/g, (all, v) => process.env[v] ?? all)
      .replace(/\$env:(\w+)/gi, (all, v) => process.env[v] ?? all)
      .replace(/\$\{?(\w+)\}?/g, (all, v) => (v === 'HOME' ? HOME : process.env[v] ?? all));
    if (t === '~' || /^~[\\/]/.test(t)) t = HOME + t.slice(1);
    if (IS_WIN && /^\/[a-z](?:\/|$)/i.test(t)) t = `${t[1].toUpperCase()}:\\${t.slice(3)}`; // Git Bash: /c/Users → C:\Users
    // cmd: "cd D:\x" without /d sets that drive's folder but stays on the current drive
    if (IS_WIN && shell === 'cmd' && !cd[1] && /^[a-z]:/i.test(t) && t[0].toLowerCase() !== dir[0].toLowerCase()) continue;
    const next = path.resolve(dir, t);
    if (!isFolder(next)) return '';
    dir = next;
    moved = true;
  }
  return moved ? normPath(dir) : '';
}

/* ------------------------------------------------------------------ */
/* IPC                                                                 */
/* ------------------------------------------------------------------ */

ipcMain.handle('app:init', (_e) => {
  // A page that is starting has no pty yet: one that is alive belongs to a page that crashed or was reloaded. Its
  // shell and agent would run on unseen, next to the ones this page starts when it restores the layout.
  killOwnedBy(_e.sender);
  return {
    store,
    shells: SHELLS.map(({ id, name, type }) => ({ id, name, type })),
    home: HOME,
    version: app.getVersion(),
  };
});

ipcMain.handle('pty:create', (_e, spec) => {
  try {
    return { ok: true, ...spawnPty(spec, _e.sender) };
  } catch (err) {
    return { ok: false, error: String(err && err.message ? err.message : err) };
  }
});
ipcMain.on('pty:write', (_e, id, data) => { const r = ptys.get(id); if (r) { ptyIoAt = Date.now(); r.p.write(data); } });
ipcMain.on('pty:resize', (_e, id, cols, rows) => {
  const r = ptys.get(id);
  if (r && cols > 1 && rows > 1) { try { r.p.resize(cols, rows); } catch { /* ignore */ } }
});
ipcMain.on('pty:kill', (_e, id) => {
  const r = ptys.get(id);
  if (r) { try { r.p.kill(); } catch { /* ignore */ } ptys.delete(id); }
});
/*
 * Flow control: while it is in view, the window pauses a pty whose output it is behind on drawing, and resumes it
 * once it has caught up (the program printing just waits, as on any slow terminal). Not on Windows before 11 24H2 (build
 * 26100): closing a pseudoconsole there waits until its output has been read, and a paused pty is not being
 * read — closing such a tab would hang the app. There the output simply keeps coming, as it always did.
 */
const CAN_PAUSE_PTY = !IS_WIN || (parseInt(os.release().split('.')[2], 10) || 0) >= 26100;
ipcMain.on('pty:pause', (_e, id) => { const r = ptys.get(id); if (r && CAN_PAUSE_PTY) { try { r.p.pause(); } catch { /* ignore */ } } });
ipcMain.on('pty:resume', (_e, id) => { const r = ptys.get(id); if (r) { try { r.p.resume(); } catch { /* ignore */ } } });
ipcMain.on('agent:probe', (_e, delays) => {
  const list = Array.isArray(delays) ? delays.filter((d) => Number.isFinite(d) && d >= 0 && d < 20000).slice(0, 5) : [450];
  scheduleProbe(list.length ? list : [450]);
});

ipcMain.handle('agent:sessions', (_e, cwd, limit) => listSessions(cwd, limit));
ipcMain.handle('agent:recent', (_e, agent, cwd, sinceMs) => recentSessions(agent, cwd, sinceMs));
ipcMain.handle('agent:has', (_e, agent, cwd, id) => hasSession(agent, cwd, id));
ipcMain.handle('agent:cdTarget', (_e, cwd, line, shell) => cdTarget(cwd, line, shell));

/** The most recent prompt the user sent in a session (used to title a finished task). */
function lastPrompt(agent, cwd, id) {
  if (!UUID_RE.test(String(id || ''))) return '';
  let file = '';
  if (agent === 'claude') file = claudeFile(cwd, id);
  else if (agent === 'codex') file = codexFile(id);
  if (!file || !exists(file)) return '';
  try {
    const size = fs.statSync(file).size;
    const CH = 384 * 1024;
    const fd = fs.openSync(file, 'r');
    const len = Math.min(size, CH);
    const buf = Buffer.alloc(len);
    fs.readSync(fd, buf, 0, len, size - len);
    fs.closeSync(fd);
    const lines = buf.toString('utf8').split('\n').reverse();
    for (const line of lines) {
      if (!line || line[0] !== '{') continue;
      let o;
      try { o = JSON.parse(line); } catch { continue; }
      if (agent === 'claude' && o.type === 'user' && !o.isMeta && !o.isSidechain && o.message && typeof o.message.content === 'string' && !notTyped(o)) {
        const t = cleanText(o.message.content);
        if (t && !t.startsWith('Caveat:') && !t.startsWith('/')) return { text: t.slice(0, 300), ts: Date.parse(o.timestamp || '') || 0 }; // with its time: the caller checks it belongs to the task
      }
      if (agent === 'codex' && o.type === 'event_msg' && o.payload && o.payload.type === 'user_message' && o.payload.message) {
        const t = cleanText(o.payload.message);
        if (t && !t.startsWith('/')) return { text: t.slice(0, 300), ts: Date.parse(o.timestamp || '') || 0 };
      }
    }
  } catch { /* ignore */ }
  return '';
}
ipcMain.handle('agent:lastPrompt', (_e, agent, cwd, id) => lastPrompt(agent, cwd, id));

/**
 * Has the agent finished its current turn? Read from the transcript tail, so it works even when the
 * agent keeps redrawing its UI after finishing. → 'done' | 'working' | 'unknown', or 'local': the last thing was a
 * command Claude Code ran itself (/mcp, /model, /effort …: `<local-command-stdout>` as a user entry, or a system
 * local_command), not a turn of the model. A skill's slash command is not one: its text goes to the model.
 */
function turnState(agent, cwd, id) {
  if (!UUID_RE.test(String(id || ''))) return 'unknown';
  let file = '';
  if (agent === 'claude') file = claudeFile(cwd, id);
  else if (agent === 'codex') file = codexFile(id);
  if (!file || !exists(file)) return 'unknown';
  const decide = (o) => {
    if (agent === 'claude') {
      if (o.isSidechain) return '';
      if (o.type === 'system' && o.subtype === 'turn_duration') return 'done';
      if (o.type === 'system' && o.subtype === 'local_command') return 'local';
      // a compaction (Claude Code also compacts on its own while it waits, before the prompt cache runs out) is no turn
      // of the model: its summary, a user entry, read as a prompt kept the tab working for good
      if (o.type === 'system' && o.subtype === 'compact_boundary') return 'local';
      if (o.type === 'assistant') return o.message && o.message.stop_reason === 'end_turn' ? 'done' : 'working';
      if (o.type === 'user') { // a prompt or tool result waiting for the model — unless it is the note of an Esc
        if (o.isCompactSummary) return 'local';
        const m = o.message && o.message.content, txt = typeof m === 'string' ? m : Array.isArray(m) ? m.map((q) => (q && typeof q.text === 'string' ? q.text : '')).join(' ') : '';
        if (o.isMeta && /^\s*<local-command-caveat>/.test(txt)) return '';
        if (/^\s*<local-command-(?:stdout|stderr)>/.test(txt)) return 'local';
        return /^\s*\[Request interrupted by user/.test(txt) ? 'done' : 'working';
      }
    } else if (o.type === 'event_msg' && o.payload) {
      if (o.payload.type === 'task_complete' || o.payload.type === 'turn_aborted') return 'done';
      if (o.payload.type === 'task_started') return 'working';
    }
    return '';
  };
  // asked every 1.5 s for every working tab, on the thread that also carries every key typed into every window: a
  // transcript that has not changed since tells the same, and only an entry that can decide is parsed (a working
  // Codex turn can be megabytes of tool output to read back through; Claude Code writes compact JSON)
  let stat;
  try { stat = fs.statSync(file); } catch { return 'unknown'; }
  const key = `${agent}|${file}`;
  const was = TURN_CACHE.get(key);
  if (was && was.size === stat.size && was.mtime === stat.mtimeMs) return was.st;
  const st = readTurn(file, stat.size, decide, agent === 'claude' ? TURN_CLAUDE : TURN_CODEX);
  TURN_CACHE.delete(key); // (kept newest last: the oldest goes first when there are many)
  TURN_CACHE.set(key, { size: stat.size, mtime: stat.mtimeMs, st });
  if (TURN_CACHE.size > 300) TURN_CACHE.delete(TURN_CACHE.keys().next().value);
  return st;
}
const TURN_CACHE = new Map(); // agent|transcript → { size, mtime, st }
const TURN_CLAUDE = /"type":"(?:user|assistant|system)"/; // (a line no entry of these kinds can be)
const TURN_CODEX = /"type":"event_msg"/;
/** The transcript read back from its end for the first entry that decides (turnState). */
function readTurn(file, size, decide, may) {
  // From the end back, a piece at a time, until an entry tells: Claude Code now ends its transcript with request
  // records of a few hundred KB each, and a fixed 256 KB tail held none of the conversation (unknown, never done
  // while the screen kept redrawing). Split on the newline byte, which never occurs inside a UTF-8 character.
  let fd = null;
  try {
    fd = fs.openSync(file, 'r');
    let end = size, carry = Buffer.alloc(0);
    while (end > 0 && size - end < TURN_LOOK) {
      const start = Math.max(0, end - TURN_PIECE);
      const buf = Buffer.alloc(end - start);
      fs.readSync(fd, buf, 0, buf.length, start);
      end = start;
      const all = carry.length ? Buffer.concat([buf, carry]) : buf;
      const cut = start > 0 ? all.indexOf(10) : -1; // the first line may begin in the piece before
      if (start > 0 && cut < 0) { carry = all; continue; }
      carry = cut < 0 ? Buffer.alloc(0) : all.subarray(0, cut);
      const lines = all.subarray(cut + 1).toString('utf8').split('\n').reverse();
      for (const line of lines) {
        if (!line || line[0] !== '{' || !may.test(line)) continue;
        let o;
        try { o = JSON.parse(line); } catch { continue; }
        const st = decide(o);
        if (st) return st;
      }
    }
  } catch { /* ignore */ } finally {
    if (fd != null) try { fs.closeSync(fd); } catch { /* ignore */ }
  }
  return 'unknown';
}
const TURN_PIECE = 256 * 1024;      // read back this much at a time …
const TURN_LOOK = 8 * 1024 * 1024;  // … up to this far from the end
/**
 * Sub-agents the agent launched, read from its transcript.
 *  Claude: an Agent / Task tool call (subagent_type + a short description). It ends with its tool result —
 *          unless it was launched in the background (isAsync), then with a <task-notification> naming it.
 *  Codex:  SubAgentActivity items (kind started / completed) with an agent_path like "/root/list_files"; and its
 *          background terminals (codexShellLine).
 * → [{ id, kind, name, status: 'running' | 'done' | 'failed', start }]: those launched or finished since `since`,
 *   and every one still running (a background sub-agent outlives the turn that launched it).
 *
 * The place in each transcript is kept between calls and only what was appended is read. A long session writes
 * megabytes between two polls (screenshots, tool output), so re-reading a fixed-size tail would lose sub-agents
 * that are still running.
 */
const SUB_TAIL = 16 * 1024 * 1024; // how far back the first look at a transcript goes
const SUB_LOST = 30 * 60 * 1000;   // a background sub-agent whose own transcript has been still this long is gone
const SHELL_LOST = 6 * 3600 * 1000; // a background command silent this long (no output, or since its start) without an end is taken to be gone
const SUB_NEVER = 10 * 60 * 1000; // a background sub-agent whose own transcript never appeared in this long runs elsewhere (or not at all)
// A sub-agent with nothing of its own to watch (a Claude background one whose launch named no agent id, a Codex one)
// ends only with its record of the end: one lost with the agent's process held the tab in "working" for good. A
// sub-agent's run is minutes, rarely an hour: one still "running" 3 h after its start is taken to be gone.
const SUB_RUN_MAX = 3 * 3600 * 1000;
const SUB_BACK = 128 * 1024 * 1024; // how far before the tail a first look searches for the end of a sub-agent taken from its meta file
const subCache = new Map();        // session id → { file, pos, carry, dec, map, skip, live }; most recently used last
const SUB_KEEP = 200, SUB_KEEP_BUSY = 400; // sessions kept; one with a sub-agent or command running goes only past the second
const bgGone = new Set();          // `<session>/<task>` of background commands bgStop found ended (outlives a rebuilt cache entry)
/**
 * Keep the cache small: the least recently used sessions with nothing running go first. One with something running
 * holds what a new first look could not read again (a launch before its tail, Codex's names for its commands): it
 * goes only when even those are too many. `keep` (the one just made) stays.
 */
function subTrim(keep) {
  if (subCache.size <= SUB_KEEP) return;
  const busy = (c) => { for (const x of c.map.values()) if (x.status === 'running') return true; return false; };
  for (const [k, c] of subCache) { if (subCache.size <= SUB_KEEP) return; if (k !== keep && !busy(c)) subCache.delete(k); }
  for (const k of subCache.keys()) { if (subCache.size <= SUB_KEEP_BUSY) return; if (k !== keep) subCache.delete(k); }
}

function subagentLine(agent, c, line) {
  if (!line || line[0] !== '{') return;
  const map = c.map;
  if (agent !== 'claude') {
    if (!line.includes('SubAgentActivity')) {
      if (line.includes('"type":"event_msg"') && /"type":"(?:task_started|task_complete|turn_aborted)"/.test(line)) { codexTurnLine(c, line); return; }
      codexShellLine(c, line); return;
    }
    let o;
    try { o = JSON.parse(line); } catch { return; }
    if (o.type !== 'event_msg' || !o.payload || o.payload.type !== 'item_completed') return;
    const it = o.payload.item || {};
    if (it.type !== 'SubAgentActivity' || !it.agent_thread_id) return;
    const key = it.agent_thread_id;
    if (it.kind === 'started') {
      const nm = String(it.agent_path || '').split('/').filter(Boolean).pop() || 'agent';
      map.set(key, { id: key, kind: nm.replace(/[_-]+/g, ' '), name: '', status: 'running', start: Date.parse(o.timestamp || '') || 0, end: 0 });
    } else if (map.has(key)) {
      const x = map.get(key);
      x.status = it.kind === 'completed' ? 'done' : 'failed'; x.end = c.live ? Date.now() : 0;
    }
    return;
  }
  // a background sub-agent finishing: <task-notification> … <tool-use-id>X</tool-use-id> … <status>S</status>,
  // recorded as a queued message and / or a user message — read it from any entry
  if (map.size && line.includes('task-notification')) {
    const seen = new Set();
    const end = (id, st) => { const x = map.get(id); if (!x || x.status !== 'running') return; x.status = st === 'completed' ? 'done' : 'failed'; x.end = c.live ? Date.now() : 0; };
    const re = /<tool-use-id>([^<]+)<\/tool-use-id>[\s\S]{0,4000}?<status>([^<]+)<\/status>/g;
    let m;
    while ((m = re.exec(line))) { seen.add(m[1]); end(m[1], m[2]); }
    const re2 = /<tool-use-id>([^<]+)<\/tool-use-id>/g;
    while ((m = re2.exec(line))) if (!seen.has(m[1])) end(m[1], 'completed');
    // a run that went on by itself (to take a message queued for it as it finished) has no call of its own: its notice
    // names only the task, the sub-agent's id. The same notice is written several times (queued, taken, shown):
    // count each once, or a later copy would end the next run.
    for (const part of line.split('<task-notification>').slice(1)) {
      const blk = part.split('</task-notification>')[0];
      if (blk.includes('<tool-use-id>')) continue;
      const t = /<task-id>([^<]+)<\/task-id>/.exec(blk), st = /<status>([^<]+)<\/status>/.exec(blk);
      if (!t) continue;
      const key = require('crypto').createHash('sha1').update(blk).digest('base64');
      if (!c.notes) c.notes = new Set();
      if (c.notes.has(key)) continue;
      c.notes.add(key);
      if (c.notes.size > 200) c.notes.delete(c.notes.values().next().value);
      for (const x of map.values()) if (x.agentId === t[1] && x.status === 'running') end(x.id, st ? st[1] : 'completed');
    }
  }
  // The main agent answering again means every foreground call of its earlier message is over. One still marked
  // running lost its result (the app or the tab was closed in the middle of it): forget it, or it would hold the
  // tab in "working" for good.
  if (map.size && line.includes('"type":"assistant"') && !line.includes('"isSidechain":true')) {
    const m = /"id":"(msg_[A-Za-z0-9_-]+)"/.exec(line);
    if (m) for (const x of map.values()) if (x.status === 'running' && !x.bg && x.msg && x.msg !== m[1]) map.delete(x.id);
  }
  // only two kinds of entry matter: a launch, and the result of a launch we know (lines can be megabytes long). A
  // launch is a sub-agent, a message that may set a finished sub-agent to work again, or a command left running in
  // the background: each goes on after the agent's own turn ends, which must not count as done before they are.
  // A stop (TaskStop, earlier KillShell) ends the command it names: no notice of that end ever follows.
  const launch = line.includes('"tool_use"') && (line.includes('"Agent"') || line.includes('"Task"') || line.includes('"SendMessage"') || /"run_in_background":\s*true/.test(line)
    || (map.size > 0 && /"name":\s*"(?:TaskStop|KillShell|KillBash)"/.test(line)));
  let result = false;
  if (!launch && map.size && line.includes('"tool_use_id"')) {
    const re = /"tool_use_id":\s*"([^"]+)"/g;
    let m;
    while ((m = re.exec(line))) if (map.has(m[1])) { result = true; break; }
  }
  if (!launch && !result) return;
  let o;
  try { o = JSON.parse(line); } catch { return; }
  if (o.isSidechain) return;
  const content = o.message && o.message.content;
  if (!Array.isArray(content)) return;
  if (o.type === 'assistant') {
    const start = Date.parse(o.timestamp || '') || 0, msg = String((o.message && o.message.id) || '');
    for (const q of content) {
      if (q.type !== 'tool_use') continue;
      const inp = q.input || {};
      if (q.name === 'Agent' || q.name === 'Task') {
        map.set(q.id, { id: q.id, kind: inp.subagent_type || 'agent', name: String(inp.description || '').slice(0, 60), status: 'running', start, end: 0, msg });
      } else if (q.name === 'SendMessage' && inp.to) {
        // to a sub-agent that had finished, it starts another run (its result says so); the run shows as that agent
        const to = String(inp.to), was = [...map.values()].reverse().find((x) => x.agentId && (x.agentId === to || x.agentId.startsWith(to)));
        map.set(q.id, { id: q.id, kind: was ? was.kind : 'agent', name: was ? was.name : '', status: 'running', start, end: 0, msg, resume: to, look: was ? was.look || was.id : '', wasId: was ? was.agentId : '' });
      } else if (inp.run_in_background === true) { // a shell command left running in the background
        map.set(q.id, { id: q.id, kind: 'shell', name: String(inp.description || inp.command || '').replace(/\s+/g, ' ').slice(0, 60), status: 'running', start, end: 0, msg, bg: true, shell: true, cmd: String(inp.command || ''), tool: String(q.name || '') });
      } else if (q.name === 'TaskStop' || q.name === 'KillShell' || q.name === 'KillBash') {
        const tid = String(inp.task_id || inp.shell_id || '');
        if (tid) for (const x of map.values()) if (x.shell && x.status === 'running' && x.taskId === tid) { x.status = 'done'; x.end = c.live ? Date.now() : 0; }
      }
    }
  } else if (o.type === 'user') {
    for (const q of content) {
      if (q.type !== 'tool_result' || !map.has(q.tool_use_id)) continue;
      const x = map.get(q.tool_use_id), r = o.toolUseResult || {};
      if (x.resume) { // a message: one that woke a finished sub-agent starts a run of its own
        const id = r.resumedAgentId || r.revivedAgentId;
        if (id && !q.is_error) { x.bg = true; x.agentId = String(id); continue; }
        // one queued for a sub-agent ("Message queued for delivery … at its next tool round") says it is at work. With
        // no run of it running here, it went on by itself to take an earlier queued message (no record of that start)
        // or was launched before what was read: the run shows from this message on.
        const aid = x.wasId || (/^a[0-9a-f]{16}$/.test(x.resume) ? x.resume : '');
        if (aid && !q.is_error && r.success !== false && ![...map.values()].some((y) => y !== x && y.agentId === aid && y.status === 'running')) { x.bg = true; x.agentId = aid; } else map.delete(x.id);
        continue;
      }
      if (x.shell) { if (q.is_error || !r.backgroundTaskId) { x.status = 'failed'; x.end = c.live ? Date.now() : 0; } else x.taskId = String(r.backgroundTaskId); continue; } // started: it goes on
      if (r.isAsync) { x.bg = true; x.agentId = String(r.agentId || ''); } // launched in the background: it goes on
      else { x.status = q.is_error ? 'failed' : 'done'; x.end = c.live ? Date.now() : 0; }
    }
  }
}
/**
 * A Codex turn starting or ending (event_msg task_started / task_complete / turn_aborted). Codex writes no end for a
 * sub-agent cut off with its turn: one stopped (turn_aborted), or one whose process was killed — the session goes on
 * after `codex resume`, and the next task_started comes with neither task_complete nor turn_aborted before it. Each
 * ends every sub-agent still running then as stopped (its background terminals live on in the daemon: not these).
 */
function codexTurnLine(c, line) {
  let o;
  try { o = JSON.parse(line); } catch { return; }
  const t = o && o.type === 'event_msg' && o.payload ? o.payload.type : '';
  if (t === 'turn_aborted' || (t === 'task_started' && c.cxTurn)) {
    for (const x of c.map.values()) if (x.status === 'running' && !x.shell) { x.status = 'failed'; x.end = c.live ? Date.now() : 0; }
  }
  if (t === 'task_started') c.cxTurn = true;
  else if (t === 'task_complete' || t === 'turn_aborted') c.cxTurn = false;
}

/*
 * Codex's background terminals. A command still running when exec_command stops waiting for it (10 s by default)
 * goes on as a "background terminal": the call's output carries a session id (the model may poll it with write_stdin,
 * or leave it running past the end of its turn). The transcript has no entry for the start — only that output — and
 * writes the end as a CommandExecution item with the same process_id once the command exits, however much later.
 * Recorded as kind 'shell' with id / task `cx-<process id>`.
 */
const CX_OUT = 256 * 1024; // how much of a background command's output read from the transcript is kept for its viewer

/** The `cmd` of each exec_command call in a code-mode script: `exec_command({ cmd: "…" })` or `exec_command("…")`. */
function codexScriptCmds(src) {
  const out = [], re = /exec_command\s*\(\s*(?:\{[^()]*?\bcmd["']?\s*:\s*)?("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*')/g;
  let m;
  while ((m = re.exec(String(src || '')))) {
    const lit = m[1];
    let s = lit.slice(1, -1);
    try { s = JSON.parse(lit[0] === '"' ? lit : `"${s.replace(/\\'/g, "'").replace(/"/g, '\\"')}"`); } catch { /* keep it as written */ }
    out.push(s);
  }
  return out;
}
/** The text items of a tool output (a string, or a list of { text }). */
function codexTexts(v) {
  if (typeof v === 'string') return [v];
  if (Array.isArray(v)) return v.flatMap(codexTexts);
  if (v && typeof v === 'object') return typeof v.text === 'string' ? [v.text] : codexTexts(v.content);
  return [];
}
/**
 * Commands a tool output reports still running: [{ pid, out }]. Code mode prints the exec_command / write_stdin result
 * as JSON (`"session_id":N`, no exit_code); the plain exec_command tool says "Process running with session ID N".
 */
function codexRunning(texts) {
  const found = [];
  for (const t of texts) {
    if (t[0] === '{' && t.includes('"session_id"')) {
      try {
        const r = JSON.parse(t);
        if (r && /^\d+$/.test(String(r.session_id)) && r.exit_code == null) found.push({ pid: String(r.session_id), out: typeof r.output === 'string' ? r.output : '' });
        continue;
      } catch { /* not a result */ }
    }
    const m = /Process running with session ID (\d+)/.exec(t);
    if (m) { const i = t.indexOf('\nOutput:\n'); found.push({ pid: m[1], out: i >= 0 ? t.slice(i + 9) : '' }); }
  }
  return found;
}
/** Output of a background command read from the transcript: kept for its viewer, and written there while no live feed does. */
function codexShellOut(x, text, final) {
  if (!text) return;
  let add = text;
  if (final) { // the whole output once it is over: what was seen of it already is its start
    if (x.outCut || !text.startsWith(x.out)) return;
    add = text.slice(x.out.length);
  }
  if (!add) return;
  if (x.out.length + add.length <= CX_OUT) x.out += add; else x.outCut = true;
  if (x.file && !x.live) cxAppend(x.file, add);
}
function codexShellLine(c, line) {
  const call = line.includes('"type":"custom_tool_call') || line.includes('"type":"function_call');
  if (!call && !line.includes('"type":"CommandExecution"')) return;
  const map = c.map;
  if (!call) { // a command ended (any command: most end before exec_command stops waiting, and were never background ones)
    const m = /"process_id":"(\d+)"/.exec(line);
    if (!m) return;
    const x = map.get(`cx-${m[1]}`);
    if (!x || x.status !== 'running') { // its output (with the session id) may still come: then it must not start a row
      const ended = c.cxEnded || (c.cxEnded = new Set());
      ended.add(m[1]);
      if (ended.size > 400) ended.delete(ended.values().next().value);
      return;
    }
    let it = {};
    try { const o = JSON.parse(line); it = (o.payload && o.payload.item) || {}; } catch { /* that it ended is enough */ }
    x.status = it.status === 'completed' && !it.exit_code ? 'done' : 'failed'; // a stopped one: failed, exit code -1
    x.end = c.live ? Date.now() : 0;
    if (typeof it.aggregated_output === 'string') codexShellOut(x, it.aggregated_output, true);
    return;
  }
  // only a call that runs or polls a command, and the output of one we know, are read (outputs with screenshots are megabytes)
  const calls = c.cxCalls || (c.cxCalls = new Map()); // call id → { cmds, start }: calls whose output may name a running command
  if (line.includes('_call_output"')) { const m = /"call_id":"([^"]+)"/.exec(line); if (!m || !calls.has(m[1])) return; }
  else if (!line.includes('exec_command') && !line.includes('write_stdin') && !line.includes('"name":"wait"')) return;
  let o;
  try { o = JSON.parse(line); } catch { return; }
  const p = o.payload || {};
  if (o.type !== 'response_item' || !p.call_id) return;
  if (p.type === 'custom_tool_call' || p.type === 'function_call') {
    let cmds = null;
    if (p.name === 'exec') { if (/exec_command|write_stdin/.test(String(p.input || ''))) cmds = codexScriptCmds(p.input); } // code mode: a script
    else if (p.name === 'exec_command' || p.name === 'write_stdin' || p.name === 'wait') {
      let a = {};
      try { a = JSON.parse(p.arguments || '{}') || {}; } catch { /* ignore */ }
      if (p.name === 'exec_command') cmds = [String(a.cmd || '')];
      else if (p.name === 'write_stdin') cmds = [];
      else cmds = (c.cxCells && c.cxCells.get(String(a.cell_id))) || null; // the rest of a script that went on running
    }
    if (!cmds) return;
    calls.set(p.call_id, { cmds, start: Date.parse(o.timestamp || '') || 0 });
    if (calls.size > 64) calls.delete(calls.keys().next().value);
    return;
  }
  if (p.type !== 'custom_tool_call_output' && p.type !== 'function_call_output') return;
  const k = calls.get(p.call_id);
  if (!k) return;
  calls.delete(p.call_id);
  const texts = codexTexts(p.output).filter(Boolean);
  for (const t of texts) { // a script that was still running when exec returned: what it prints later comes with `wait`
    const cell = /^Script running with cell ID (\S+)/m.exec(t);
    if (cell) { const cells = c.cxCells || (c.cxCells = new Map()); cells.set(cell[1], k.cmds); if (cells.size > 32) cells.delete(cells.keys().next().value); }
  }
  const found = codexRunning(texts), fresh = found.filter((f) => !map.has(`cx-${f.pid}`));
  for (const f of found) {
    const id = `cx-${f.pid}`;
    let x = map.get(id);
    if (!x) {
      if (!k.cmds.length || (c.cxEnded && c.cxEnded.has(f.pid))) continue; // a poll of one never seen starting, or one already over
      // which call it was: certain with one; with several, taken in order (the daemon's own list corrects it, codexNames)
      const cmd = fresh.length === k.cmds.length ? k.cmds[fresh.indexOf(f)] : '';
      x = { id, kind: 'shell', name: cmd.replace(/\s+/g, ' ').trim().slice(0, 60), status: 'running', start: k.start || Date.parse(o.timestamp || '') || 0, end: 0, bg: true, shell: true, cmd, taskId: id, out: '' };
      map.set(id, x);
    }
    if (x.status === 'running') codexShellOut(x, f.out, false);
    if (f.out) x.outAt = Math.max(x.outAt || 0, Date.parse(o.timestamp || '') || 0); // it printed then (SHELL_LOST counts from it)
  }
}

/**
 * Background sub-agents launched before the part of the transcript a first look reads. A long session's transcript
 * runs to hundreds of MB (request records), and a sub-agent may work on for days: after a restart of the app its
 * launch lay far behind the tail, the session's turn read as done while the sub-agent still worked, and no minion
 * showed. Claude Code keeps a meta file for each (<session>/subagents/agent-<id>.meta.json, `finished` once it is
 * over): one not finished whose own transcript is still being written is at work (the progress room reads them too).
 * Taken in before the transcript is read, so an end (or a launch) read there still counts.
 */
function subagentsFromMeta(c, file, id) {
  for (const { agentId, m, log, st } of subsAtWork(path.join(path.dirname(file), id, 'subagents'))) {
    const key = String(m.toolUseId || `meta-${agentId}`);
    if (c.map.has(key)) continue;
    c.map.set(key, { id: key, kind: String(m.agentType || 'agent'), name: String(m.description || '').slice(0, 60), status: 'running', start: firstStamp(log) || st.birthtimeMs || 0, end: 0, bg: true, agentId, look: m.toolUseId ? String(m.toolUseId) : '', metaRead: true, fromMeta: true, log });
  }
}
/**
 * Sub-agents taken in from their meta files that were stopped part way: a stopped one never gets `finished`, and the
 * notice of its end (<task-notification> … <status>killed</status>) may lie before the tail like its launch. Asked once,
 * right after the first look read the tail (`from`: where it began), for those still running then: the transcript is
 * read back from there a piece at a time and only searched (no parsing) for their notices — by the call that launched
 * one (<tool-use-id>) or by its id (<task-id>: a run that went on by itself) — until each one's notice, its launch
 * (no notice of it lies before that) or its start is reached, or SUB_BACK bytes. A notice found ends it, unless its
 * own transcript was written after the notice: a message set it to work again. So one written after the tail began
 * (any notice before the tail is older) is at work whatever lies there: not searched for — a sub-agent at work keeps
 * writing, so the search is for those that went still before the tail.
 */
function subNoticesBehind(c, file, from) {
  const stamp = (buf) => { const m = /"timestamp":"([^"]+)"/.exec(buf.toString('latin1')); return m ? Date.parse(m[1]) || 0 : 0; }; // (ASCII: no character to split)
  let fd = null;
  try {
    fd = fs.openSync(file, 'r');
    const PIECE = 4 * 1024 * 1024, OVER = 512; // (a needle split between two pieces: each piece reads on a little into the one after it)
    const buf = Buffer.alloc(PIECE + OVER);
    const tailAt = stamp(buf.subarray(0, fs.readSync(fd, buf, 0, 1024 * 1024, from))); // when the tail begins
    const want = [];
    for (const x of c.map.values()) {
      if (!x.fromMeta || x.status !== 'running' || !x.agentId) continue;
      let wrote = 0;
      try { wrote = fs.statSync(x.log).mtimeMs; } catch { /* none */ }
      if (tailAt && wrote > tailAt + 10000) continue;
      want.push({ x, wrote, notes: [x.look && `<tool-use-id>${x.look}</tool-use-id>`, `<task-id>${x.agentId}</task-id>`].filter(Boolean).map((s) => Buffer.from(s)), launch: x.look ? Buffer.from(`"id":"${x.look}"`) : null });
    }
    let end = from;
    while (end > 0 && from - end < SUB_BACK && want.length) {
      const start = Math.max(0, end - PIECE), len = Math.min(from, end + OVER) - start;
      const piece = buf.subarray(0, fs.readSync(fd, buf, 0, len, start));
      const oldest = stamp(piece.subarray(0, 64 * 1024));
      for (let i = want.length - 1; i >= 0; i--) {
        const w = want[i];
        let at = -1, hit = null;
        for (const n of w.notes) { const p = piece.lastIndexOf(n); if (p > at) { at = p; hit = n; } }
        const base = w.launch ? piece.lastIndexOf(w.launch) : -1;
        if (at >= 0 && at > base) { subNoticeEnd(fd, w.x, start + at, hit.length, w.wrote); want.splice(i, 1); continue; }
        // its launch, or a piece that began before it started (with a minute to spare): no notice of it lies earlier
        if (base >= 0 || (oldest && w.x.start && oldest < w.x.start - 60000)) want.splice(i, 1);
      }
      end = start;
    }
  } catch { /* read what could be read */ } finally {
    if (fd != null) try { fs.closeSync(fd); } catch { /* ignore */ }
  }
}
/** A notice found at byte `at` (subNoticesBehind): how it ended, from its line, and when; then end it — or not (`wrote`: its own transcript's time). */
function subNoticeEnd(fd, x, at, n, wrote) {
  const R = 256 * 1024, start = Math.max(0, at - R), buf = Buffer.alloc(2 * R + n);
  const got = fs.readSync(fd, buf, 0, buf.length, start), p = at - start, win = buf.subarray(0, got);
  // its line (or as much of a longer one as the window holds), and in it the notice the needle is in
  const a = win.lastIndexOf(10, p) + 1, b = win.indexOf(10, p + n), line = win.subarray(a, b < 0 ? got : b);
  const o = line.lastIndexOf('<task-notification>', p - a), e = line.indexOf('</task-notification>', p - a);
  const st = /<status>([^<]+)<\/status>/.exec(line.subarray(Math.max(0, o), e < 0 ? line.length : e).toString('utf8'));
  const ts = /"timestamp":"([^"]+)"/.exec(line.toString('utf8')), when = ts ? Date.parse(ts[1]) || 0 : 0;
  if (when && wrote > when + 10000) return; // its own transcript went on after the notice: at work again
  x.status = !st || st[1] === 'completed' ? 'done' : 'failed'; x.end = 0;
}
/** The session's background sub-agents at work by their meta files (see subagentsFromMeta). */
function subsAtWork(dir) {
  let names;
  try { names = fs.readdirSync(dir).filter((n) => /^agent-.+\.meta\.json$/.test(n)); } catch { return []; }
  const now = Date.now(), out = [];
  for (const n of names) {
    const agentId = n.slice('agent-'.length, -'.meta.json'.length), log = path.join(dir, `agent-${agentId}.jsonl`);
    let st, m;
    try { st = fs.statSync(log); } catch { continue; }
    if (now - st.mtimeMs > SUB_LOST) continue; // (one stopped part way never gets finished: its transcript went still)
    try { m = JSON.parse(fs.readFileSync(path.join(dir, n), 'utf8')); } catch { continue; }
    // the main agent's own background launches only: a foreground one holds the turn anyway, and one a sub-agent
    // launched (spawnDepth 2) is not in the main transcript either
    if (!m || m.finished || (m.requestShape && m.requestShape !== 'background') || Number(m.spawnDepth || 1) > 1) continue;
    out.push({ agentId, m, log, st });
  }
  return out;
}
/**
 * Does a Claude session have a background sub-agent at work? Asked once for a tab whose turn is not running (opened
 * again after a restart, resumed): only the meta files, no transcript — then its sub-agents are read as usual.
 */
function claudeSubsAtWork(cwd, id, aliveSince = 0) {
  if (!UUID_RE.test(String(id || ''))) return 0;
  const file = claudeFile(cwd, id), alive = aliveFrom(aliveSince);
  // (one not written since the tab's agent process started was cut off with an earlier one: see subagents)
  return file ? subsAtWork(path.join(path.dirname(file), id, 'subagents')).filter((s) => s.st.mtimeMs >= alive).length : 0;
}
/** `aliveSince` as subagents() takes it → the time before which a sign of life is from an earlier process (0: no such rule). */
function aliveFrom(aliveSince) {
  const t = Number(aliveSince);
  return Number.isFinite(t) && t > 0 ? t - 5000 : 0; // (5 s: the tab notes the start a moment before the process writes)
}
/**
 * When a background command's output last grew (0: not known): Claude's output file, found once (bgOutputFile; one
 * not there is looked for again a minute later); Codex's output as read from the transcript, or its file while the
 * daemon's feed writes it.
 */
function shellOutAt(agent, sid, x, now) {
  let t = x.outAt || 0;
  if (agent === 'claude' && !x.outFile && x.taskId && now - (x.outLook || 0) > 60000) { x.outLook = now; x.outFile = bgOutputFile(sid, x.taskId); }
  const f = agent === 'claude' ? x.outFile : x.live && x.file;
  if (f) { try { t = Math.max(t, fs.statSync(f).mtimeMs); } catch { if (agent === 'claude') x.outFile = ''; } }
  return t;
}
/** The time of a transcript's first entry (its start), from the head of the file. */
function firstStamp(file) {
  let fd = null;
  try {
    fd = fs.openSync(file, 'r');
    const buf = Buffer.alloc(64 * 1024), n = fs.readSync(fd, buf, 0, buf.length, 0);
    const m = /"timestamp":"([^"]+)"/.exec(buf.subarray(0, n).toString('utf8'));
    return m ? Date.parse(m[1]) || 0 : 0;
  } catch { return 0; } finally {
    if (fd != null) try { fs.closeSync(fd); } catch { /* ignore */ }
  }
}

/**
 * `aliveSince` (Claude only, ms): when the tab started the agent's process, or 0. Claude Code runs its sub-agents and
 * background commands inside that process: one still marked running whose last sign of life (its own transcript, its
 * output file, else its start) came before then was cut off with an earlier process (the app closed or updated, the
 * agent restarted) and is handed out as stopped. Only handed out so — the cache is the session's, and another tab
 * may show the same session with a process of its own. (Codex runs both in its daemon, which outlives the agent.)
 */
function subagents(agent, cwd, id, since = 0, aliveSince = 0) {
  if (!UUID_RE.test(String(id || ''))) return [];
  let file = '';
  if (agent === 'claude') file = claudeFile(cwd, id);
  else if (agent === 'codex') file = codexFile(id); // (remembered: a background command keeps this polled for hours)
  if (!file || !exists(file)) return [];
  let c = subCache.get(id), from = -1;
  if (c) { subCache.delete(id); subCache.set(id, c); } // (most recently used last: subTrim)
  try {
    const stt = fs.statSync(file), size = stt.size;
    if (!c || c.file !== file || size < c.pos) { // first look (or the file was replaced): start from the tail
      c = { file, pos: Math.max(0, size - SUB_TAIL), carry: '', dec: new StringDecoder('utf8'), map: new Map(), skip: size > SUB_TAIL, live: false };
      subCache.delete(id); subCache.set(id, c);
      subTrim(id);
      if (agent === 'claude' && size > SUB_TAIL) { subagentsFromMeta(c, file, id); if (c.map.size) from = c.pos; } // launches behind the tail
    }
    if (size > c.pos) {
      const fd = fs.openSync(file, 'r');
      try {
        const buf = Buffer.alloc(Math.min(4 * 1024 * 1024, size - c.pos));
        while (c.pos < size) {
          const n = fs.readSync(fd, buf, 0, Math.min(buf.length, size - c.pos), c.pos);
          if (n <= 0) break;
          c.pos += n;
          const lines = (c.carry + c.dec.write(buf.subarray(0, n))).split('\n');
          c.carry = lines.pop(); // an entry still being written: finish it next time
          if (c.skip && lines.length) { lines.shift(); c.skip = false; } // a tail starts in the middle of an entry
          for (const line of lines) subagentLine(agent, c, line);
        }
      } finally { fs.closeSync(fd); }
    }
    if (from > 0) subNoticesBehind(c, file, from); // (the first look only: those taken from meta files still running after the tail)
    c.live = true; // from here on, whatever finishes finishes now
    c.mtime = stt.mtimeMs;
  } catch { /* ignore */ }
  if (!c) return [];
  const now = Date.now(), out = [], alive = agent === 'claude' ? aliveFrom(aliveSince) : 0;
  const latest = new Map(); // a sub-agent set to work again shows once, as its latest run
  for (const x of c.map.values()) if (x.agentId) latest.set(x.agentId, x.id);
  for (const x of c.map.values()) {
    if (x.agentId && latest.get(x.agentId) !== x.id) continue;
    let seen = x.start || 0; // its last sign of life (aliveSince)
    if (x.status === 'running' && x.bg && x.agentId) { // still writing its own transcript?
      if (!x.name && !x.metaRead) { // launched before what was read: its name, kind and first call from its meta file
        x.metaRead = true;
        try {
          const m = JSON.parse(fs.readFileSync(path.join(path.dirname(file), id, 'subagents', `agent-${x.agentId}.meta.json`), 'utf8'));
          x.name = String(m.description || '').slice(0, 60);
          if (x.kind === 'agent' && m.agentType) x.kind = String(m.agentType);
          if (!x.look && m.toolUseId) x.look = String(m.toolUseId);
        } catch { /* none */ }
      }
      try {
        const wrote = fs.statSync(path.join(path.dirname(file), id, 'subagents', `agent-${x.agentId}.jsonl`)).mtimeMs;
        if (now - wrote > SUB_LOST) { c.map.delete(x.id); continue; }
        seen = Math.max(seen, wrote);
      } catch { // not there (yet) — and never, for a copied session: its sub-agents ran under the session it was copied from
        if (c.live && now - (x.start || now) > SUB_NEVER) { c.map.delete(x.id); continue; }
      }
    }
    if (x.status === 'running' && agent !== 'claude' && !x.shell && now - (c.mtime || now) > SUB_LOST) { c.map.delete(x.id); continue; } // Codex: no end was ever written (a background command runs on with the transcript still)
    // nothing of its own to watch (a Codex sub-agent, a Claude background one launched without an agent id): SUB_RUN_MAX
    if (x.status === 'running' && !x.shell && !x.agentId && (agent !== 'claude' || x.bg) && x.start && now - x.start > SUB_RUN_MAX) { c.map.delete(x.id); continue; }
    if (x.status === 'running' && x.shell) {
      if (bgGone.has(`${id}/${x.taskId}`)) { x.status = 'done'; x.end = 0; } // (bgStop found it ended before this entry was read again)
      else {
        // its last output, looked up only when it counts: a dev server runs for days, printing now and then
        if (now - seen > SHELL_LOST || (alive && seen < alive)) seen = Math.max(seen, shellOutAt(agent, id, x, now));
        if (now - (seen || now) > SHELL_LOST) { c.map.delete(x.id); continue; } // silent that long, its end never came (the agent was closed)
      }
    }
    let status = x.status, end = x.end;
    if (alive && status === 'running' && seen < alive) { status = 'failed'; end = seen; } // cut off with an earlier process of the agent
    if (status !== 'running' && x.start < since && end < since) { if (x.status !== 'running' && now - Math.max(x.start, x.end) > 3600000) c.map.delete(x.id); continue; }
    // look (its minion): the call that first launched it — what the progress room reads too (toolUseId in its meta file)
    out.push({ id: x.id, look: x.look || x.id, kind: x.kind, name: x.name, status, start: x.start, ...(x.shell ? { task: x.taskId || '', cmd: x.cmd || '' } : {}) });
  }
  if (agent === 'codex') codexNames(id, c);
  // at most 12, but never one still running (a long list of finished ones must not push a live one off)
  const live = out.filter((x) => x.status === 'running'), past = out.filter((x) => x.status !== 'running');
  return [...past.slice(-Math.max(0, 12 - live.length)), ...live].sort((a, b) => a.start - b.start);
}

/**
 * A background command's output file: Claude writes it to <temp>/claude/<project>/<session>/tasks/<task>.output while
 * the command runs. Codex keeps it in memory only: MinsuTerm writes one (codexBgOutput).
 */
function bgOutputFile(sid, task) {
  if (!UUID_RE.test(String(sid || '')) || !/^[A-Za-z0-9_-]{3,64}$/.test(String(task || ''))) return '';
  if (/^cx-\d+$/.test(task)) return codexBgOutput(sid, task);
  const root = path.join(os.tmpdir(), 'claude');
  try {
    for (const d of fs.readdirSync(root)) {
      const f = path.join(root, d, sid, 'tasks', `${task}.output`);
      if (exists(f)) return f;
    }
  } catch { /* ignore */ }
  return '';
}
ipcMain.handle('agent:bgOutput', (_e, sid, task) => bgOutputFile(sid, task));
// the PowerShell script that follows a background command's output, as a file (UTF-8 with a BOM, which Windows
// PowerShell needs to read non-ASCII text right): the viewer tab then runs one short line instead of a page of base64
ipcMain.handle('agent:bgScript', (_e, task, script) => {
  if (!/^[A-Za-z0-9_-]{3,64}$/.test(String(task || '')) || typeof script !== 'string' || script.length > 20000) return '';
  try {
    const dir = path.join(os.tmpdir(), 'minsuterm');
    fs.mkdirSync(dir, { recursive: true });
    const f = path.join(dir, `bg-${task}.ps1`);
    fs.writeFileSync(f, '﻿' + script, 'utf8');
    return f;
  } catch { return ''; }
});

/**
 * Stop a background command an agent left running. Claude runs it as `bash -c "… eval '<command>' …"` (zsh / sh on
 * macOS) under its own process: find that shell — under the tab's process tree, or under the Claude process
 * that names the session on its command line (a background session the tab is attached to) — by the exact
 * command, and end its whole tree. Nothing else is touched: no match, nothing stopped. Codex: codexBgStop.
 * A Bash command found nowhere under a live Claude, not even loosely, is no longer running (ended some way the
 * transcript never told): it is marked ended and 'gone' comes back, so its row can leave the list.
 */
async function bgStop(tabId, sid, command, task) {
  const cx = /^cx-(\d{1,12})$/.exec(String(task || ''));
  if (cx) return codexBgStop(tabId, sid, cx[1], String(command || ''));
  const cmd = String(command || '');
  if (!cmd || cmd.length > 20000) return false;
  const Q = String.fromCharCode(39), DQ = String.fromCharCode(34);
  // inside the eval's single quotes a single quote is written '"'"' (Claude Code now) or '\'' (earlier); on Windows the
  // whole `bash -c` argument is quoted again for the command line: " becomes \" and backslashes before one double
  const needles = [];
  for (const sq of [Q + DQ + Q + DQ + Q, Q + '\\' + Q + Q]) {
    const n = `eval ${Q}${cmd.split(Q).join(sq)}${Q}`;
    needles.push(n);
    if (IS_WIN) needles.push(n.replace(/(\\*)"/g, (_m, b) => `${b}${b}\\"`));
  }
  const loose = (s) => s.replace(/[\\'"]/g, ''), looseNeedle = loose(`eval ${Q}${cmd}${Q}`);
  const rows = await processRows();
  if (!rows.length) return false;
  const kids = new Map(), byId = new Map();
  for (const r of rows) { byId.set(r.pid, r); if (!kids.has(r.ppid)) kids.set(r.ppid, []); kids.get(r.ppid).push(r.pid); }
  const roots = [];
  const rec = ptys.get(tabId);
  const tabRoot = rec && (rec.p.pid || rec.pid);
  if (tabRoot) roots.push(tabRoot);
  if (UUID_RE.test(String(sid || ''))) for (const r of rows) if (/claude/i.test(r.name) && r.cmd.includes(sid)) roots.push(r.pid);
  const seen = new Set(), stack = [...roots];
  let hit = 0, near = false, agent = false;
  while (stack.length && !hit) {
    const id = stack.shift();
    if (seen.has(id)) continue;
    seen.add(id);
    const r = byId.get(id);
    if (r && classify(r.name, r.cmd) === 'claude') agent = true;
    if (r && id !== tabRoot && /(?:^|[\\/])(?:bash|zsh|sh)(?:\.exe)?$/i.test(r.name.replace(/\s.*$/, ''))) {
      if (needles.some((n) => r.cmd.includes(n))) { hit = id; break; }
      if (loose(r.cmd).includes(looseNeedle)) near = true; // quoted some other way: maybe it, so not "gone"
    }
    stack.push(...(kids.get(id) || []));
  }
  if (hit) { await endTree(hit, kids); return true; }
  const c = UUID_RE.test(String(sid || '')) ? subCache.get(sid) : null;
  const x = c && task ? [...c.map.values()].find((y) => y.shell && y.taskId === task && y.status === 'running') : null;
  if (!agent || near || !x || x.tool !== 'Bash') return false; // (a PowerShell tool command never shows on a command line)
  x.status = 'done'; x.end = Date.now();
  bgGone.add(`${sid}/${task}`);
  if (bgGone.size > 500) bgGone.delete(bgGone.values().next().value);
  return 'gone';
}
/** End a process and everything under it (kids: pid → [child pids]). */
async function endTree(hit, kids) {
  if (IS_WIN) {
    await new Promise((res) => execFile(path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'taskkill.exe'), ['/PID', String(hit), '/T', '/F'], { windowsHide: true }, () => res()));
  } else {
    const all = [], st = [hit];
    while (st.length) { const id = st.pop(); all.push(id); st.push(...(kids.get(id) || [])); }
    for (const id of all.reverse()) { try { process.kill(id, 'SIGTERM'); } catch { /* gone */ } }
  }
}

/*
 * Codex's terminal UI runs its sessions in a local app-server daemon shared by every `codex` started from a terminal
 * (~/.codex/packages/app-server-daemon), and its background terminals run there too — under the daemon's command
 * runner, not under the tab. The daemon lists them per session (process id, item id, the exact command), ends one,
 * and streams their output to a client that joins the session. `codex app-server proxy` pipes stdio to the daemon's
 * control socket, which speaks JSON-RPC over WebSocket.
 */
const CX_SOCK = path.join(CODEX_HOME, 'app-server-control', 'app-server-control.sock');
/** → a connection { request(method, params) → result | null, close(), onNote(method, params), onClose, closed } or null (no daemon). */
function codexDaemon() {
  const exe = path.join(CODEX_HOME, 'packages', 'app-server-daemon', 'current', 'bin', IS_WIN ? 'codex.exe' : 'codex');
  if (!exists(exe)) return Promise.resolve(null);
  return new Promise((resolve) => {
    let p;
    try { p = spawn(exe, ['app-server', 'proxy', '--sock', CX_SOCK], { windowsHide: true, stdio: ['pipe', 'pipe', 'ignore'] }); } catch { resolve(null); return; }
    const crypto = require('crypto');
    const waits = new Map();
    let raw = Buffer.alloc(0), frag = [], open = false, ready = false, seq = 0;
    const frame = (op, data) => { // client frames are masked
      const mask = crypto.randomBytes(4), n = data.length;
      const head = n < 126 ? Buffer.from([0x80 | op, 0x80 | n]) : n < 65536 ? Buffer.alloc(4) : Buffer.alloc(10);
      if (n >= 126) { head[0] = 0x80 | op; head[1] = 0x80 | (n < 65536 ? 126 : 127); if (n < 65536) head.writeUInt16BE(n, 2); else head.writeBigUInt64BE(BigInt(n), 2); }
      const body = Buffer.from(data);
      for (let i = 0; i < n; i++) body[i] ^= mask[i & 3];
      return Buffer.concat([head, mask, body]);
    };
    const send = (o) => { if (!d.closed) try { p.stdin.write(frame(1, Buffer.from(JSON.stringify(o), 'utf8'))); } catch { /* gone */ } };
    const d = {
      closed: false, onNote: null, onClose: null,
      request(method, params, ms = 8000) {
        if (d.closed) return Promise.resolve(null);
        const id = ++seq;
        return new Promise((res) => {
          const t = setTimeout(() => { waits.delete(id); res(null); }, ms);
          waits.set(id, (r) => { clearTimeout(t); waits.delete(id); res(r); });
          send({ id, method, params });
        });
      },
      close() { if (!d.closed) { d.closed = true; try { p.kill(); } catch { /* gone */ } } },
    };
    const gone = () => {
      if (d.gone) return;
      d.gone = true; d.closed = true;
      for (const w of [...waits.values()]) w(null);
      if (!ready) resolve(null);
      if (d.onClose) d.onClose();
    };
    p.on('error', gone);
    p.on('exit', gone);
    p.stdin.on('error', () => {});
    const timer = setTimeout(() => { if (!ready) d.close(); }, 6000);
    const message = (text) => {
      let o;
      try { o = JSON.parse(text); } catch { return; }
      if (o.id != null && !o.method) { const w = waits.get(o.id); if (w) w(o.error ? null : (o.result || {})); }
      else if (o.method && o.id == null && d.onNote) d.onNote(o.method, o.params || {});
      // a request from the daemon (an approval…) is left to Codex's own UI, which answers it
    };
    p.stdout.on('data', (chunk) => {
      raw = Buffer.concat([raw, chunk]);
      if (!open) {
        const i = raw.indexOf('\r\n\r\n');
        if (i < 0) return;
        if (!/^HTTP\/1\.1 101/.test(raw.subarray(0, 12).toString())) { d.close(); return; }
        raw = raw.subarray(i + 4); open = true;
        d.request('initialize', { clientInfo: { name: 'minsuterm', title: 'MinsuTerm', version: app.getVersion() }, capabilities: { experimentalApi: true, requestAttestation: false } }).then((r) => {
          clearTimeout(timer);
          if (!r) { d.close(); resolve(null); return; }
          send({ method: 'initialized' });
          ready = true; resolve(d);
        });
      }
      while (raw.length >= 2) {
        const fin = raw[0] & 0x80, op = raw[0] & 15;
        let len = raw[1] & 127, off = 2;
        if (len === 126) { if (raw.length < 4) return; len = raw.readUInt16BE(2); off = 4; }
        else if (len === 127) { if (raw.length < 10) return; len = Number(raw.readBigUInt64BE(2)); off = 10; }
        if (raw[1] & 0x80) off += 4; // (a server does not mask; skip a key if one came)
        if (raw.length < off + len) return;
        const body = raw.subarray(off, off + len);
        raw = raw.subarray(off + len);
        if (op === 8) { d.close(); return; }
        if (op === 9) { try { p.stdin.write(frame(10, body)); } catch { /* gone */ } continue; }
        if (op === 1 || op === 2 || op === 0) {
          frag.push(Buffer.from(body));
          if (fin) { const all = Buffer.concat(frag); frag = []; message(all.toString('utf8')); }
        }
      }
    });
    p.stdin.write(`GET / HTTP/1.1\r\nHost: localhost\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: ${crypto.randomBytes(16).toString('base64')}\r\nSec-WebSocket-Version: 13\r\n\r\n`);
  });
}

/**
 * The exact command (and item id) of each background command the transcript knows only from a tool output: from the
 * daemon's list for the session, asked once a new one shows (a few times at most, a few seconds apart). A session
 * the daemon does not run (Codex inside the tab) is asked again only a minute later.
 */
function codexNames(sid, c) {
  const want = [...c.map.values()].filter((x) => x.shell && x.status === 'running' && !x.named && (x.asked || 0) < 5);
  const now = Date.now();
  if (!want.length || c.cxAsking || now - (c.cxAskedAt || 0) < (c.cxNoDaemon ? 60000 : 4000)) return;
  c.cxAsking = true; c.cxAskedAt = now;
  for (const x of want) x.asked = (x.asked || 0) + 1;
  codexDaemon().then(async (d) => {
    const r = d ? await d.request('thread/backgroundTerminals/list', { threadId: sid }) : null;
    if (d) d.close();
    c.cxNoDaemon = !r;
    for (const t of (r && Array.isArray(r.data) ? r.data : [])) {
      const x = c.map.get(`cx-${t.processId}`);
      if (!x || !x.shell || typeof t.command !== 'string' || !t.command) continue;
      x.cmd = t.command; x.name = t.command.replace(/\s+/g, ' ').trim().slice(0, 60); x.itemId = String(t.itemId || ''); x.named = true;
    }
  }).catch(() => {}).finally(() => { c.cxAsking = false; });
}

/*
 * The output files of Codex background commands are appended to through one open stream each, the pieces that come
 * within a moment joined into one write: an appendFileSync per piece opened and closed the file every time (~0.14 ms
 * each, some 7 % of the main thread while a build pours out). A file's stream closes when its feed stops, once
 * nothing came for a while (the command ended), and when the app quits; a later piece opens it again.
 */
const cxOuts = new Map(); // output file → { ws, parts, timer, idle, fails }
const CX_JOIN = 50; // ms the pieces of a moment are gathered for
const CX_IDLE = 10000; // ms without a piece before a file's stream closes
/** Append s to a background command's output file. onFail: called if the file cannot be written. */
function cxAppend(file, s, onFail) {
  let w = cxOuts.get(file);
  if (!w) {
    const ws = fs.createWriteStream(file, { flags: 'a' });
    w = { ws, parts: [], timer: null, idle: null, fails: new Set() };
    const me = w;
    ws.on('error', () => cxDrop(file, me, true));
    cxOuts.set(file, w);
  }
  if (onFail) w.fails.add(onFail);
  w.parts.push(s);
  if (!w.timer) { const me = w; w.timer = setTimeout(() => cxFlush(file, me), CX_JOIN); }
}
function cxFlush(file, w) {
  w.timer = null;
  if (cxOuts.get(file) !== w) return;
  if (w.parts.length) { w.ws.write(w.parts.join('')); w.parts = []; }
  clearTimeout(w.idle);
  w.idle = setTimeout(() => cxClose(file), CX_IDLE);
}
/** Write what is gathered for the file, then close its stream. */
function cxClose(file) {
  const w = cxOuts.get(file);
  if (!w) return;
  cxOuts.delete(file);
  clearTimeout(w.timer); clearTimeout(w.idle);
  if (w.parts.length) w.ws.write(w.parts.join(''));
  w.parts = [];
  w.ws.end();
}
/** A stream given up: the file cannot be written (tell: whoever asked to know is told), or it is written anew. */
function cxDrop(file, w, tell) {
  if (cxOuts.get(file) === w) cxOuts.delete(file);
  clearTimeout(w.timer); clearTimeout(w.idle);
  w.parts = [];
  w.ws.destroy();
  if (tell) for (const f of w.fails) f();
  w.fails.clear();
}
app.on('will-quit', () => { for (const f of [...cxOuts.keys()]) cxClose(f); });

/**
 * A Codex background command's output, for its viewer tab: what the transcript holds of it, then everything it prints
 * from here on, fed from the daemon (codexFollow) — or, when the daemon does not run the session, what the transcript
 * gets later (the agent's polls, the whole output once it ends).
 */
function codexBgOutput(sid, task) {
  const c = subCache.get(sid), x = c && c.map.get(task);
  if (!x || !x.shell) return '';
  if (!x.file || !exists(x.file)) {
    try {
      const dir = path.join(os.tmpdir(), 'minsuterm');
      fs.mkdirSync(dir, { recursive: true });
      for (const n of fs.readdirSync(dir)) { // the ones of earlier days go
        if (!/^cx-.+\.output$/.test(n)) continue;
        const f = path.join(dir, n);
        try { if (Date.now() - fs.statSync(f).mtimeMs > 86400000) fs.unlinkSync(f); } catch { /* in use */ }
      }
      const f = path.join(dir, `cx-${sid}-${task.slice(3)}.output`);
      const old = cxOuts.get(f);
      if (old) cxDrop(f, old, false); // a stream still open on the file that went: not on the new one
      fs.writeFileSync(f, x.out || '');
      x.file = f; x.live = false;
    } catch { return ''; }
  }
  codexFollow(sid, x);
  return x.file;
}
/**
 * Feed a background command's output into its file as it prints: join the session in the daemon (it then streams every
 * command's output deltas), keep this command's (by its item id), until it ends — or the session closes, or 64 MB.
 */
async function codexFollow(sid, x) {
  if (x.follow || x.status !== 'running' || !x.file) return;
  x.follow = true;
  const d = await codexDaemon();
  if (!d) { x.follow = false; return; }
  const pid = x.id.slice(3), early = []; // deltas that came before this command's item was known
  let item = x.itemId || '', wrote = 0, known = false;
  const file = x.file, fail = () => d.close(); // (a file that cannot be written ends the feed)
  const write = (s) => {
    cxAppend(file, s, fail);
    wrote += s.length;
    if (wrote > 64 * 1024 * 1024) d.close();
  };
  const watch = setInterval(() => { if (x.status !== 'running') d.close(); }, 3000); // the transcript says it ended
  // (x.live stays: the transcript's copy of the output must not follow what the feed wrote)
  d.onClose = () => { clearInterval(watch); x.follow = false; cxClose(file); };
  d.onNote = (m, q) => {
    if (q.threadId !== sid) return;
    if (m === 'item/commandExecution/outputDelta' && typeof q.delta === 'string') {
      if (known) { if (q.itemId === item) write(q.delta); } else if (early.length < 5000) early.push(q);
    } else if (m === 'item/commandExecution/terminalInteraction' && !item && String(q.processId) === pid) item = String(q.itemId || '');
    else if (m === 'item/completed' && item && q.item && q.item.id === item) d.close();
    else if (m === 'thread/closed') d.close();
  };
  if (!(await d.request('thread/resume', { threadId: sid, excludeTurns: true }))) { d.close(); return; } // not a session the daemon runs
  for (let i = 0; i < 8 && !item && !d.closed; i++) { // which item is this command's: the daemon's list says
    const r = await d.request('thread/backgroundTerminals/list', { threadId: sid });
    const t = r && Array.isArray(r.data) && r.data.find((q) => String(q.processId) === pid);
    if (t && t.itemId) item = String(t.itemId);
    else await new Promise((res) => setTimeout(res, 1500));
  }
  if (!item || d.closed) { d.close(); return; }
  x.live = true; // from here on the feed writes the file, not the transcript
  for (const q of early.splice(0)) if (q.itemId === item) write(q.delta);
  known = true;
}

/**
 * Stop a Codex background command: the daemon running the session ends it by the session and Codex's process id —
 * exactly that command. When the daemon does not run the session (Codex runs it inside the tab), its own shell for
 * exactly that command under the tab is ended: PowerShell `-Command "try { [Console]::OutputEncoding=… } catch {}
 * <command>"` on Windows, `<shell> -lc <command>` elsewhere — only if exactly one such process is found.
 */
async function codexBgStop(tabId, sid, pid, cmd) {
  if (UUID_RE.test(String(sid || ''))) {
    const d = await codexDaemon();
    const r = d ? await d.request('thread/backgroundTerminals/terminate', { threadId: sid, processId: pid }) : null;
    if (d) d.close();
    if (r) return r.terminated === true; // the daemon runs this session: it ended it, or has no such command running
  }
  const one = (s) => String(s).replace(/\s+/g, ' ').trim();
  const want = one(cmd);
  if (!want || cmd.length > 20000) return false;
  const rec = ptys.get(tabId), root = rec && (rec.p.pid || rec.pid);
  const rows = root ? await processRows() : [];
  if (!rows.length) return false;
  const tails = IS_WIN ? [` -Command "try { [Console]::OutputEncoding=[System.Text.Encoding]::UTF8 } catch {} ${want}"`] : [` -lc ${want}`, ` -c ${want}`];
  const shellRe = IS_WIN ? /^(?:powershell|pwsh)\.exe$/i : /(?:^|\/)(?:bash|zsh|sh)$/;
  const kids = new Map(), byId = new Map();
  for (const r of rows) { byId.set(r.pid, r); if (!kids.has(r.ppid)) kids.set(r.ppid, []); kids.get(r.ppid).push(r.pid); }
  const hits = [], seen = new Set(), stack = [...(kids.get(root) || [])];
  while (stack.length) {
    const id = stack.pop();
    if (seen.has(id)) continue;
    seen.add(id);
    const r = byId.get(id);
    if (r && shellRe.test(r.name) && tails.some((t) => one(r.cmd).endsWith(one(t)))) hits.push(id);
    stack.push(...(kids.get(id) || []));
  }
  if (hits.length !== 1) return false; // none — or the same command twice: which one is not known
  await endTree(hits[0], kids);
  return true;
}
/** Every process: [{ pid, ppid, name, cmd }] (Windows: one WMI query; elsewhere ps). */
function processRows() {
  return new Promise((res) => {
    if (IS_WIN) {
      const ps = 'Get-CimInstance Win32_Process -Property ProcessId,ParentProcessId,Name,CommandLine | ForEach-Object { "$($_.ProcessId)`t$($_.ParentProcessId)`t$($_.Name)`t$(([string]$_.CommandLine) -replace "[\\r\\n\\t]", " ")" }';
      execFile(path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe'),
        ['-NoProfile', '-NonInteractive', '-Command', `[Console]::OutputEncoding = [Text.Encoding]::UTF8; ${ps}`],
        { windowsHide: true, maxBuffer: 32 * 1024 * 1024 }, (err, out) => res(err ? [] : parseRows(out)));
    } else {
      execFile('/bin/ps', ['-axo', 'pid=,ppid=,ucomm=,args='], { maxBuffer: 16 * 1024 * 1024 }, (err, out) => {
        if (err) return res([]);
        res(String(out).split('\n').map((l) => l.match(/^\s*(\d+)\s+(\d+)\s+(\S+)\s*(.*)$/)).filter(Boolean).map((m) => ({ pid: +m[1], ppid: +m[2], name: m[3], cmd: m[4] })));
      });
    }
  });
}
function parseRows(out) {
  return String(out).split(/\r?\n/).map((l) => l.split('\t')).filter((a) => a.length >= 3 && +a[0]).map((a) => ({ pid: +a[0], ppid: +a[1], name: a[2] || '', cmd: a.slice(3).join('\t') }));
}
/**
 * End the agent running in a tab (its process and everything under it), leaving the tab's shell: for when the agent
 * did not quit on its own exit command. → true when one was found and ended.
 */
async function agentEnd(tabId) {
  const rec = ptys.get(tabId);
  const root = rec && (rec.p.pid || rec.pid);
  if (!root) return false;
  const rows = await processRows();
  const kids = new Map(), byId = new Map();
  for (const r of rows) { byId.set(r.pid, r); if (!kids.has(r.ppid)) kids.set(r.ppid, []); kids.get(r.ppid).push(r.pid); }
  if (!byId.has(root)) return false;
  const seen = new Set(), stack = [...(kids.get(root) || [])];
  while (stack.length) {
    const id = stack.shift();
    if (seen.has(id)) continue;
    seen.add(id);
    const r = byId.get(id);
    if (r && classify(r.name, r.cmd)) { await endTree(id, kids); scheduleProbe([300, 1200]); return true; }
    stack.push(...(kids.get(id) || []));
  }
  return false;
}
ipcMain.handle('agent:end', (_e, tabId) => agentEnd(tabId));
/**
 * Name a Claude conversation that is not open in a tab: the same line Claude's own /rename appends to its transcript
 * (the last one wins: /resume, the session lists and the progress room read it). → true when written.
 */
ipcMain.handle('agent:rename', (_e, cwd, id, name) => {
  const title = String(name || '').replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
  if (!title || !UUID_RE.test(String(id || ''))) return false;
  const file = claudeFile(cwd, id);
  if (!exists(file)) return false;
  try {
    const st = fs.statSync(file);
    let last = 0x0a;
    if (st.size > 0) {
      const fd = fs.openSync(file, 'r');
      try { const b = Buffer.alloc(1); fs.readSync(fd, b, 0, 1, st.size - 1); last = b[0]; } finally { fs.closeSync(fd); }
    }
    const lead = last !== 0x0a ? '\n' : ''; // never glue it onto a half-written line
    fs.appendFileSync(file, `${lead}${JSON.stringify({ type: 'custom-title', customTitle: title, sessionId: String(id).toLowerCase() })}\n`);
    // a new name is not new activity: the conversation keeps its last-active time (the progress room would show it as
    // working, the lists would move it to the top); 1 ms later still tells the caches the file changed
    try { fs.utimesSync(file, st.atime, new Date(st.mtimeMs + 1)); } catch { /* the name is written all the same */ }
    return true;
  } catch { return false; }
});
ipcMain.handle('agent:bgStop', (_e, tabId, sid, command, task) => bgStop(tabId, sid, command, task));
ipcMain.handle('agent:subagents', (_e, agent, cwd, id, since, aliveSince) => subagents(agent, cwd, id, since, aliveSince));
ipcMain.handle('agent:subsAtWork', (_e, cwd, id, aliveSince) => claudeSubsAtWork(cwd, id, aliveSince));

/**
 * Was a Claude conversation compacted at or after `since`? (its earlier screen history is gone then) Asked on
 * mouse-over, of transcripts up to 1 GB: entries are written in time order, so it is read from the end back to the
 * first entry older than `since`, never from the start, and through async reads that leave the main thread free.
 * Kept per file: what was read ([start, end), whole lines), the compactions in it, and `edge`, the time of the entry
 * the backward read stopped at (what lies before `start` is older; Infinity: not known). Asked again, only what was
 * appended is read, and further back only for an earlier `since`.
 */
const compactCache = new Map(); // file → { start, end, edge, times }
const COMPACT_PIECE = 1024 * 1024;
let compactQueue = Promise.resolve(); // one look at a time: two would move the same record
/** An entry's own time, or NaN (no time; a line over 64 KB is not parsed for it). */
function compactLineTime(buf, s, e) {
  if (e - s > 65536 || buf[s] !== 0x7b) return NaN;
  try { return Date.parse(JSON.parse(buf.toString('utf8', s, e)).timestamp || ''); } catch { return NaN; }
}
/** The time of the compaction a line records (0 when it has none), or null: not one. */
function compactLineBoundary(buf, s, e) {
  const sub = buf.subarray(s, e);
  if (sub.indexOf('compact_boundary') < 0) return null;
  try { const o = JSON.parse(sub.toString('utf8')); return o.subtype === 'compact_boundary' ? Date.parse(o.timestamp || '') || 0 : null; } catch { return null; }
}
/** Every compaction recorded in buf[from, to) (whole lines) → their times. */
function compactBoundaries(buf, from, to) {
  const out = [];
  for (let k = buf.indexOf('compact_boundary', from); k >= 0 && k < to;) {
    const s = buf.lastIndexOf(10, k) + 1;
    let e = buf.indexOf(10, k);
    if (e < 0 || e > to) e = to;
    const t = compactLineBoundary(buf, Math.max(s, from), e);
    if (t != null) out.push(t);
    k = buf.indexOf('compact_boundary', e);
  }
  return out;
}
/** Where the transcript's last whole line ends (an entry still being written is left for next time). */
async function compactLineEnd(fh, size) {
  for (let end = size; end > 0;) {
    const from = Math.max(0, end - 65536);
    const buf = Buffer.allocUnsafe(end - from);
    const { bytesRead } = await fh.read(buf, 0, buf.length, from);
    const i = buf.subarray(0, bytesRead).lastIndexOf(10);
    if (i >= 0) return from + i + 1;
    end = from;
  }
  return 0;
}
/** Read back from rec.start, a piece at a time, to the first entry older than `need` → whether a compaction at or after it was found. */
async function compactBack(fh, rec, need) {
  let end = rec.start, carry = null;
  while (end > 0) {
    const from = Math.max(0, end - COMPACT_PIECE);
    const all = Buffer.allocUnsafe(end - from + (carry ? carry.length : 0)); // all[i] is byte from + i of the file
    const { bytesRead } = await fh.read(all, 0, end - from, from);
    if (bytesRead < end - from) throw new Error('changed while read');
    if (carry) carry.copy(all, end - from);
    const nl = from > 0 ? all.indexOf(10) : -1; // what comes before it ends a line that starts in an earlier piece
    if (from > 0 && nl < 0) { carry = all; end = from; continue; } // (a line longer than a piece)
    const first = nl + 1;
    carry = from > 0 ? all.subarray(0, nl) : null;
    // the earliest entry with a time in this piece: not older than `need` → neither is the rest of the piece (only
    // its compactions are looked for), else line by line from the end, to the first older entry
    let t0 = NaN;
    for (let s = first, k = 0; s < all.length && k < 20 && Number.isNaN(t0); k++) {
      let e = all.indexOf(10, s);
      if (e < 0) e = all.length;
      t0 = compactLineTime(all, s, e);
      s = e + 1;
    }
    if (t0 >= need) {
      const found = compactBoundaries(all, first, all.length);
      rec.times.push(...found);
      rec.start = from + first; rec.edge = Infinity;
      if (found.some((t) => t >= need)) return true;
    } else {
      for (let e = all.length; ;) {
        const s = e > 0 ? all.lastIndexOf(10, e - 1) + 1 : 0;
        if (s < e) {
          const b = compactLineBoundary(all, s, e);
          if (b != null) {
            rec.times.push(b);
            if (b >= need) { rec.start = from + s; rec.edge = Infinity; return true; }
          }
          const t = compactLineTime(all, s, e);
          if (t < need) { rec.start = from + s; rec.edge = t; return false; }
        }
        if (s <= first) break;
        e = s - 1;
      }
      rec.start = from + first; rec.edge = Infinity;
    }
    end = from;
  }
  rec.start = 0; rec.edge = -Infinity; // read to the start
  return false;
}
async function compactedSince(file, need) {
  const fh = await fs.promises.open(file, 'r');
  try {
    const { size } = await fh.stat();
    let rec = compactCache.get(file);
    // replaced, or much appended since (a look from the end again reads less)
    if (rec && (size < rec.end || size - rec.end > 8 * COMPACT_PIECE)) { compactCache.delete(file); rec = null; }
    if (!rec) {
      const end = await compactLineEnd(fh, size);
      rec = { start: end, end, edge: Infinity, times: [] };
      compactCache.set(file, rec);
      if (compactCache.size > 50) compactCache.delete(compactCache.keys().next().value);
    }
    if (size > rec.end) { // what was appended, up to its last whole line
      const buf = Buffer.allocUnsafe(size - rec.end);
      const { bytesRead } = await fh.read(buf, 0, buf.length, rec.end);
      const last = buf.subarray(0, bytesRead).lastIndexOf(10);
      if (last >= 0) { rec.times.push(...compactBoundaries(buf, 0, last)); rec.end += last + 1; }
    }
    if (rec.times.some((t) => t >= need)) return true;
    if (rec.start === 0 || rec.edge < need) return false;
    return await compactBack(fh, rec, need);
  } finally { await fh.close(); }
}
ipcMain.handle('agent:compactedSince', (_e, agent, cwd, id, since) => {
  const need = since - 2000;
  if (agent !== 'claude' || !UUID_RE.test(String(id || '')) || Number.isNaN(need)) return false;
  const file = claudeFile(cwd, id);
  const run = compactQueue.then(() => compactedSince(file, need)).catch(() => false);
  compactQueue = run;
  return run;
});

// 사용량 게이지: the numbers for an agent tab, and the status line link Claude Code needs for its limits
ipcMain.handle('usage:get', (_e, agent, cwd, id) => usage.usageFor(agent, cwd, id, { claudeFile, codexFile }));
ipcMain.handle('usage:linkState', () => usage.linkState());
ipcMain.handle('usage:link', () => usage.link());
ipcMain.handle('usage:unlink', () => usage.unlink());

ipcMain.handle('agent:turn', (_e, agent, cwd, id) => {
  const state = turnState(agent, cwd, id);
  let mtime = 0;
  try {
    const f = agent === 'claude' ? claudeFile(cwd, id) : codexFile(id);
    if (f) mtime = fs.statSync(f).mtimeMs;
  } catch { /* ignore */ }
  return { state, mtime };
});

/** Move a conversation's transcript to the Recycle Bin (recoverable). */
/* ------------------------------------------------------------------ */
/* MinsuTerm trash: deleted conversations wait here to be restored or   */
/* permanently deleted (never the Windows Recycle Bin)                  */
/* ------------------------------------------------------------------ */

const TRASH_DIR = path.join(app.getPath('userData'), 'trash');
const TRASH_INDEX = path.join(TRASH_DIR, 'index.json');

function readTrash() {
  try {
    const list = JSON.parse(fs.readFileSync(TRASH_INDEX, 'utf8'));
    if (Array.isArray(list)) return list;
  } catch (err) {
    if (err && err.code) return []; // no index yet, or it cannot be read right now
  }
  setAside(TRASH_INDEX); // a damaged index is kept instead of being written over by the next change
  return [];
}
function writeTrash(list) {
  fs.mkdirSync(TRASH_DIR, { recursive: true });
  const tmp = TRASH_INDEX + '.tmp'; // written whole, then swapped in (like the store): a crash cannot cut the index short
  fs.writeFileSync(tmp, JSON.stringify(list, null, 2), 'utf8');
  fs.renameSync(tmp, TRASH_INDEX);
}
function movePath(from, to) {
  fs.mkdirSync(path.dirname(to), { recursive: true });
  try { fs.renameSync(from, to); } catch {
    fs.cpSync(from, to, { recursive: true }); // different drive: copy, then remove
    fs.rmSync(from, { recursive: true, force: true });
  }
}

function sessionFiles(agent, cwd, id) {
  const targets = [];
  if (agent === 'claude') {
    const dir = claudeDirFor(cwd);
    const file = path.join(dir, `${id}.jsonl`);
    if (exists(file)) targets.push(file);
    const sub = path.join(dir, id); // per-session side data (subagents, tool results)
    if (exists(sub)) targets.push(sub);
  } else if (agent === 'codex') {
    for (const { file } of codexFiles(3650)) {
      if (path.basename(file).toLowerCase().includes(id.toLowerCase())) targets.push(file);
    }
  }
  return targets;
}

ipcMain.handle('trash:list', () => readTrash().sort((a, b) => b.deletedAt - a.deletedAt));

ipcMain.handle('trash:restore', (_e, entryId) => {
  const list = readTrash();
  const entry = list.find((x) => x.id === entryId);
  if (!entry) return { ok: false, error: '항목이 없습니다' };
  try {
    for (const f of entry.files) {
      if (exists(f.from)) return { ok: false, error: `같은 이름의 파일이 이미 있습니다: ${path.basename(f.from)}` };
    }
    for (const f of entry.files) if (exists(f.to)) movePath(f.to, f.from);
    fs.rmSync(path.join(TRASH_DIR, entry.id), { recursive: true, force: true });
    writeTrash(list.filter((x) => x !== entry));
    return { ok: true, entry };
  } catch (err) {
    return { ok: false, error: String(err && err.message ? err.message : err) };
  }
});

ipcMain.handle('trash:purge', (_e, entryId) => {
  const list = readTrash();
  const gone = entryId === '*' ? list : list.filter((x) => x.id === entryId);
  for (const entry of gone) fs.rmSync(path.join(TRASH_DIR, entry.id), { recursive: true, force: true });
  writeTrash(entryId === '*' ? [] : list.filter((x) => x.id !== entryId));
  return { ok: true, count: gone.length };
});

ipcMain.handle('agent:delete', async (_e, agent, cwd, id, title) => {
  if (!UUID_RE.test(String(id || ''))) return { ok: false, error: '잘못된 세션 ID' };
  const files = sessionFiles(agent, cwd, id);
  if (!files.length) return { ok: false, error: '대화 파일을 찾지 못했습니다' };
  const entryId = `${Date.now()}-${id.slice(0, 8)}`;
  const moved = [];
  try {
    for (const from of files) {
      const to = path.join(TRASH_DIR, entryId, path.basename(from));
      movePath(from, to);
      parseCache.delete(from);
      moved.push({ from, to });
    }
    const list = readTrash();
    list.push({ id: entryId, agent, cwd, sessionId: id, title: String(title || '').slice(0, 200), deletedAt: Date.now(), files: moved });
    writeTrash(list);
    return { ok: true, count: moved.length };
  } catch (err) {
    for (const m of moved) { try { movePath(m.to, m.from); } catch { /* ignore */ } } // roll back
    return { ok: false, error: String(err && err.message ? err.message : err) };
  }
});

/*
 * Many windows, one app: the main window and the windows tabs were dragged out into share settings, projects, the
 * task history and the knowledge of which tab is where. Whatever one window saves reaches the others.
 */
/** The windows that hold tabs: the main one and the ones tabs went to (not the 진행도 windows). */
function appWindows() {
  return [win, ...[...soloWins.values()].map((x) => x.win)].filter((w) => w && !w.isDestroyed());
}
/** Every MinsuTerm window but the one that sent it (진행도 windows too: they follow settings). */
function toOthers(sender, channel, ...args) {
  for (const w of BrowserWindow.getAllWindows()) if (!w.isDestroyed() && w.webContents !== sender) w.webContents.send(channel, ...args);
}
ipcMain.on('store:projects', (_e, projects) => { store.projects = projects; saveStore(); toOthers(_e.sender, 'projects:changed', projects); });
ipcMain.on('store:layout', (_e, layout) => {
  if (!win || _e.sender === win.webContents) { store.layout = layout; saveStore(); return; }
  const s = soloWins.get(_e.sender.id); // a window a tab went to: kept for the next start too
  if (s) { s.layout = layout; saveWindows(); }
});
/*
 * Tasks: every window has the whole list, but a task is changed by one window, the one its tab is in now (a tab
 * moved to another window takes it along; a closed tab's last word comes from the window it was in). The stored
 * list is the merge, sent on to the other windows.
 */
const taskOwner = new Map(); // task id → webContents id of the window whose word counts (history: the main window)
ipcMain.on('store:tasks', (_e, p) => {
  const list = Array.isArray(p) ? p : (p && Array.isArray(p.list) ? p.list : []);
  const removed = new Set(p && Array.isArray(p.removed) ? p.removed : []);
  const me = _e.sender.id;
  const mainId = win && !win.isDestroyed() ? win.webContents.id : -1;
  const byId = new Map((store.tasks || []).map((t) => [t.id, t]));
  for (const id of removed) { byId.delete(id); taskOwner.delete(id); }
  for (const t of list) {
    if (!t || !t.id) continue;
    const r = t.tabId && ptys.get(t.tabId);
    const live = r && !r.hold && r.wc && !r.wc.isDestroyed() ? r.wc.id : null; // the window its tab is open in
    const owner = live ?? taskOwner.get(t.id) ?? (byId.has(t.id) ? mainId : me);
    if (owner !== me && !(r && r.hold)) continue; // another window's: its copy here is not the word
    byId.set(t.id, t);
    taskOwner.set(t.id, me);
  }
  store.tasks = [...byId.values()].sort((a, b) => (a.start || 0) - (b.start || 0)).slice(-400);
  saveStore();
  toOthers(_e.sender, 'tasks:changed', store.tasks);
});
ipcMain.on('store:settings', (_e, settings) => { store.settings = { ...store.settings, ...settings }; saveStore(); toOthers(_e.sender, 'settings:changed', settings); });
// Which tab is where: each window tells its tabs; every window learns the others' (a conversation open in another
// window is not opened twice, and its row leads there).
const tabsBy = new Map(); // webContents id → [{ id, sessionId, agent, cwd, label, status }]
function sendRemoteTabs() {
  for (const w of BrowserWindow.getAllWindows()) {
    if (w.isDestroyed()) continue;
    const id = w.webContents.id;
    const list = [];
    for (const [k, v] of tabsBy) if (k !== id) list.push(...v);
    w.webContents.send('tabs:remote', list);
  }
}
ipcMain.on('tabs:report', (_e, list) => { tabsBy.set(_e.sender.id, Array.isArray(list) ? list.slice(0, 200) : []); sendRemoteTabs(); });
/** Go to a tab in whichever window holds it. */
ipcMain.on('win:focusTab', (_e, tabId) => {
  const owner = ptys.get(tabId)?.wc;
  const w = owner && !owner.isDestroyed() && BrowserWindow.fromWebContents(owner);
  if (!w) return;
  if (w.isMinimized()) w.restore();
  w.show();
  w.focus();
  owner.send('focus-tab', tabId);
});
/** The windows tabs went to, for the next start: where each was and which tabs it had. */
function saveWindows() {
  store.windows = [...soloWins.values()].filter((s) => s.layout && s.layout.tabs && s.layout.tabs.length && !s.win.isDestroyed())
    .map((s) => ({ bounds: s.win.getBounds(), layout: s.layout }));
  saveStore();
}
const runningBy = new Map(); // agent sessions running, per window (the quit question counts them all)
ipcMain.on('app:running', (_e, n) => {
  runningBy.set(_e.sender.id, n | 0);
  runningCount = [...runningBy.values()].reduce((a, b) => a + b, 0);
});

let fontCache = null;
/**
 * Villager voices for the 마을 주민 typing sound, read from the user's own Minecraft: Java Edition install
 * (assets/indexes/*.json map sound names to hashed files in assets/objects). Nothing is bundled with MinsuTerm;
 * without Minecraft installed this returns null and the theme uses its synthesized voice.
 */
ipcMain.handle('sounds:minecraft', () => {
  try {
    const roots = IS_MAC ? [path.join(os.homedir(), 'Library', 'Application Support', 'minecraft')]
      : IS_WIN ? [path.join(process.env.APPDATA || '', '.minecraft')] : [path.join(os.homedir(), '.minecraft')];
    for (const root of roots) {
      const idxDir = path.join(root, 'assets', 'indexes');
      if (!fs.existsSync(idxDir)) continue;
      const indexes = fs.readdirSync(idxDir).filter((f) => f.endsWith('.json'))
        .map((f) => path.join(idxDir, f)).sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs);
      for (const idx of indexes) {
        const objects = JSON.parse(fs.readFileSync(idx, 'utf8')).objects || {};
        const out = {};
        for (const [key, v] of Object.entries(objects)) {
          const m = /^minecraft\/sounds\/mob\/villager\/(idle\d|haggle\d|yes\d|no\d|death)\.ogg$/.exec(key);
          if (!m || !v.hash) continue;
          const file = path.join(root, 'assets', 'objects', v.hash.slice(0, 2), v.hash);
          if (fs.existsSync(file)) out[m[1]] = fs.readFileSync(file).toString('base64');
        }
        if (out.idle1 && out.yes1 && out.no1) return out;
      }
    }
  } catch { /* no Minecraft */ }
  return null;
});

ipcMain.handle('fonts:list', () => {
  if (fontCache) return fontCache;
  fontCache = new Promise((resolve) => {
    const done = (out) => {
      const names = [...new Set(String(out).split(/\r?\n/).map((s) => s.trim()).filter((s) => s && !s.startsWith('.')))];
      names.sort((a, b) => a.localeCompare(b, 'ko'));
      resolve(names);
    };
    if (IS_MAC) { // AppKit knows every installed family
      const jxa = 'ObjC.import("AppKit"); $.NSFontManager.sharedFontManager.availableFontFamilies.js.map(function (f) { return f.js; }).join("\\n")';
      execFile('/usr/bin/osascript', ['-l', 'JavaScript', '-e', jxa], { maxBuffer: 4 * 1024 * 1024 }, (err, stdout) => done(err ? '' : stdout));
      return;
    }
    if (!IS_WIN) { execFile('fc-list', [':', 'family'], (err, stdout) => done(err ? '' : stdout.split('\n').map((l) => l.split(',')[0]).join('\n'))); return; }
    const sys = process.env.SystemRoot || 'C:\\Windows';
    const script = '[Console]::OutputEncoding = [Text.Encoding]::UTF8; Add-Type -AssemblyName System.Drawing; (New-Object System.Drawing.Text.InstalledFontCollection).Families | ForEach-Object { $_.Name }';
    const ps = spawn(path.join(sys, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe'),
      ['-NoProfile', '-NonInteractive', '-EncodedCommand', Buffer.from(script, 'utf16le').toString('base64')],
      { windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] });
    let out = '';
    ps.stdout.setEncoding('utf8');
    ps.stdout.on('data', (d) => { out += d; });
    ps.on('close', () => {
      const names = [...new Set(out.split(/\r?\n/).map((s) => s.trim()).filter(Boolean))];
      names.sort((a, b) => a.localeCompare(b, 'ko'));
      resolve(names);
    });
    ps.on('error', () => resolve([]));
  });
  return fontCache;
});

/** Window-level appearance: Windows 11 backdrop material, title-bar overlay colors, UI zoom. */
function applyWindowAppearance({ material = 'none', opacity = 1, chrome = '#0d0f14', zoom = 1, dark = true } = {}, target = win) {
  const win = target; // (each window applies its own)
  if (!win || win.isDestroyed()) return;
  if (IS_MAC) { // macOS: vibrancy instead of Windows backdrop materials; traffic lights instead of an overlay
    try { win.setOpacity(Math.max(0.5, Math.min(1, Number(opacity) || 1))); } catch { /* ignore */ }
    const blur = ['acrylic', 'mica'].includes(material);
    try {
      win.setBackgroundColor(blur ? '#00000000' : chrome);
      win.setVibrancy(blur ? (material === 'mica' ? 'sidebar' : 'under-window') : null);
    } catch { /* ignore */ }
    const z = Math.max(0.8, Math.min(1.3, Number(zoom) || 1));
    // the traffic lights (about 14 px tall) in the middle of the tab bar, 40 CSS px at this UI size
    try { if (typeof win.setWindowButtonPosition === 'function') win.setWindowButtonPosition({ x: 14, y: Math.round(20 * z - 7) }); } catch { /* ignore */ }
    win.webContents.setZoomFactor(z);
    return;
  }
  // "창 투명": whole-window opacity — always visible, works everywhere, keeps resizing and window controls
  try { win.setOpacity(Math.max(0.5, Math.min(1, Number(opacity) || 1))); } catch { /* ignore */ }
  const m = ['acrylic', 'mica'].includes(material) ? material : 'none';
  try {
    win.setBackgroundColor(m === 'none' ? chrome : '#00000000');
    if (typeof win.setBackgroundMaterial === 'function') win.setBackgroundMaterial(m);
  } catch { /* older Windows: ignore */ }
  const z = Math.max(0.8, Math.min(1.3, Number(zoom) || 1));
  // the caption buttons as tall as the tab bar at this UI size (40 CSS px; it was 40 screen px at every size: 4 px
  // over the terminal at the small size, short of the bar at the large one), its 1 px bottom border left in sight
  try { win.setTitleBarOverlay({ color: m === 'none' ? chrome : '#00000000', symbolColor: dark ? '#9aa3b5' : '#4a5160', height: Math.round(39 * z) }); } catch { /* ignore */ }
  win.webContents.setZoomFactor(z);
}
ipcMain.on('win:appearance', (_e, a) => applyWindowAppearance(a, BrowserWindow.fromWebContents(_e.sender)));
ipcMain.on('app:lang', (_e, l) => { store.settings.lang = l; if (typeof buildMenu === 'function') buildMenu(); });
// 라이트 / 다크 / 시스템: the window frame, materials and the page's prefers-color-scheme all follow this
ipcMain.handle('theme:set', (_e, source) => {
  nativeTheme.themeSource = ['light', 'dark', 'system'].includes(source) ? source : 'dark';
  return nativeTheme.shouldUseDarkColors;
});
nativeTheme.on('updated', () => { for (const w of BrowserWindow.getAllWindows()) w.webContents.send('theme:updated', nativeTheme.shouldUseDarkColors); });

/* Background image: copied into the profile so the original can move or be deleted. */
const BG_IMAGE_BASE = path.join(app.getPath('userData'), 'background');
const IMG_TYPES = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.bmp': 'image/bmp' };
function bgImageFile() {
  for (const ext of Object.keys(IMG_TYPES)) if (exists(BG_IMAGE_BASE + ext)) return BG_IMAGE_BASE + ext;
  return '';
}
function bgImageData() {
  const f = bgImageFile();
  if (!f) return '';
  return `data:${IMG_TYPES[path.extname(f).toLowerCase()]};base64,${fs.readFileSync(f).toString('base64')}`;
}
ipcMain.handle('bg:pick', async (_e) => {
  const r = await dialog.showOpenDialog(BrowserWindow.fromWebContents(_e.sender) || win, { title: T('배경 이미지 선택'), properties: ['openFile'], filters: [{ name: T('이미지'), extensions: ['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp'] }] });
  if (r.canceled || !r.filePaths[0]) return '';
  const src = r.filePaths[0];
  const ext = path.extname(src).toLowerCase();
  if (!IMG_TYPES[ext]) return '';
  if (fs.statSync(src).size > 25 * 1024 * 1024) return 'too-big';
  const old = bgImageFile();
  if (old) fs.rmSync(old, { force: true });
  fs.copyFileSync(src, BG_IMAGE_BASE + ext);
  return bgImageData();
});
ipcMain.handle('bg:get', () => { try { return bgImageData(); } catch { return ''; } });
ipcMain.handle('bg:clear', () => { const f = bgImageFile(); if (f) fs.rmSync(f, { force: true }); return true; });

ipcMain.on('win:title', (_e, title) => { const w = BrowserWindow.fromWebContents(_e.sender); if (w && typeof title === 'string') w.setTitle(title.slice(0, 200)); });

ipcMain.handle('dialog:folder', async (_e) => {
  const r = await dialog.showOpenDialog(BrowserWindow.fromWebContents(_e.sender) || win, { properties: ['openDirectory'], title: T('프로젝트 폴더 선택') });
  return r.canceled ? null : r.filePaths[0];
});

ipcMain.handle('clip:read', () => ({ text: clipboard.readText(), hasImage: !clipboard.readImage().isEmpty() }));
ipcMain.on('clip:write', (_e, text) => clipboard.writeText(String(text)));
// the browser's own paste, in the window that asked: files copied in Explorer / Finder come only with it (the paste
// event's files, with their paths); the clipboard module reads no file list (a document's execCommand('paste') is refused)
ipcMain.on('clip:paste', (e) => e.sender.paste());

ipcMain.on('open:external', (_e, url) => { if (/^https?:\/\//i.test(url)) shell.openExternal(url); });
ipcMain.on('open:folder', (_e, dir) => { if (isFolder(dir)) shell.openPath(dir); });

/* 진행도 보기 (src/progress.js): the bundled skills' state, 구축하기 (install them), a folder's page */
ipcMain.handle('progress:status', () => progress.status());
ipcMain.handle('progress:setup', () => progress.setup());
ipcMain.handle('progress:open', (_e, dir) => {
  if (!isFolder(dir) || !fs.existsSync(dir)) throw new Error('폴더를 찾지 못했습니다');
  return progress.open(dir);
});
/*
 * 진행도 in a window of its own (picked in the folder list instead of the terminal area): a MinsuTerm window showing
 * only 진행도 보기 (index.html?progress=<folder>), so it looks and works as in the main window. Its room requests
 * (rename a session, end one) reach the window that holds that tab (progress:room); settings, the theme among them,
 * reach it as they reach every window. One window per folder; asking again brings it up.
 */
const progressWins = new Map();
ipcMain.handle('progress:window', async (_e, dir, title) => {
  if (!isFolder(dir) || !fs.existsSync(dir)) throw new Error('폴더를 찾지 못했습니다');
  const key = path.resolve(dir).toLowerCase();
  const had = progressWins.get(key);
  if (had && !had.isDestroyed()) { if (had.isMinimized()) had.restore(); had.focus(); return true; }
  const name = String(title || path.basename(dir)).slice(0, 80);
  const w = new BrowserWindow(appWindowOptions({ width: 1180, height: 820, minWidth: 560, minHeight: 420 }));
  w.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:\/\//i.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  w.webContents.on('will-navigate', (e) => e.preventDefault());
  w.webContents.on('render-process-gone', () => { if (!w.isDestroyed()) w.close(); });
  w.loadFile(path.join(__dirname, 'renderer', 'index.html'), { query: { progress: dir, name } });
  progressWins.set(key, w);
  w.on('closed', () => progressWins.delete(key));
  return true;
});
/**
 * A room request from a 진행도 page (rename a session, the facts before ending one, end it), with the folder that page
 * shows: answered by the window holding that tab (asked in turn, the main one first), else by the main window.
 */
ipcMain.handle('progress:room', async (_e, d) => {
  if (!d || typeof d !== 'object' || !['rename', 'kickInfo', 'kick'].includes(d.op)) return null;
  const arg = JSON.stringify(d);
  let at = null;
  for (const w of appWindows()) {
    try { if (await w.webContents.executeJavaScript(`roomHas(${arg})`, true)) { at = w; break; } } catch { /* a window still starting */ }
  }
  at = at || (win && !win.isDestroyed() ? win : null);
  if (!at) return null;
  try { return await at.webContents.executeJavaScript(`roomRequest(${arg})`, true); } catch { return null; }
});
ipcMain.handle('progress:summary', (_e, dirs) => (Array.isArray(dirs) ? dirs.slice(0, 60) : [dirs]).map((d) => (isFolder(d) ? progress.summary(d) : null)));

/*
 * 하네스 보기 (src/harness.js): what shapes the agents in a sidebar folder. Only folders the user added can be opened;
 * the page may read the files a scan listed and write instruction files only (inside an added folder, or the
 * user-wide CLAUDE.md / AGENTS.md), each write snapshotted first. Skills, MCP servers and hooks are read only.
 */
let harnessSet = false;
function harnessReady() {
  if (harnessSet) return;
  harness.configure({
    home: HOME, claudeDir: process.env.CLAUDE_CONFIG_DIR || path.join(HOME, '.claude'), codexHome: CODEX_HOME,
    historyDir: path.join(app.getPath('userData'), 'harness-history'),
    top: (TEST_DIR && process.env.MT_HARNESS_TOP) || '', // tests: a made-up home must not reach the real one
  });
  harnessSet = true;
}
const projectRoots = () => (Array.isArray(store.projects) ? store.projects : []).map((p) => p && p.path).filter((p) => typeof p === 'string' && p);
const harnessProject = (dir) => {
  if (!isFolder(dir) || !projectRoots().some((r) => samePath(r, dir))) throw new Error('폴더를 찾지 못했습니다');
  return dir;
};
const harnessFile = (file) => {
  harnessReady();
  if (typeof file !== 'string' || !path.isAbsolute(file) || !harness.readable(file, projectRoots())) throw new Error('열 수 없는 파일입니다');
  return file;
};
ipcMain.handle('harness:scan', (_e, project, at, opts) => {
  harnessReady();
  harnessProject(project);
  if (at && !isFolder(at)) throw new Error('폴더를 찾지 못했습니다');
  return harness.scan({ project, at: at || project, light: !!(opts && opts.light) });
});
ipcMain.handle('harness:combined', (_e, project, at) => {
  harnessReady();
  harnessProject(project);
  if (at && !isFolder(at)) throw new Error('폴더를 찾지 못했습니다');
  return harness.combined({ project, at: at || project });
});
ipcMain.handle('harness:read', (_e, file) => harness.read(harnessFile(file)));

/* ------------------------------------------------------------------ 업데이트 확인 (the settings window's footer button) */
const updater = require('./updater');
updater.configure({ app, net, shell, api: (TEST_DIR && process.env.MT_UPDATE_API) || '' }); // (tests: a made-up release server)
ipcMain.handle('update:check', () => updater.check());
ipcMain.handle('update:notes', (_e, from, to) => updater.notes(String(from || ''), String(to || '')));
ipcMain.handle('update:download', async (e) => {
  try {
    return await updater.download((got, total) => { if (!e.sender.isDestroyed()) e.sender.send('update:progress', { got, total }); });
  } catch (err) { return { ok: false, reason: String((err && err.message) || err) }; }
});
ipcMain.handle('update:install', async () => {
  try {
    // a source run never installs (tests and development): it only leaves the note. A trial (MT_UPDATE_DEMO, tests
    // only) restarts the app as if it had been updated
    const r = await updater.install({ dry: !app.isPackaged, quit: () => { forceClose = true; app.quit(); } });
    if (r.dry && TEST_DIR && process.env.MT_UPDATE_DEMO) { setTimeout(() => { forceClose = true; app.relaunch(); app.quit(); }, 300); return { ok: true }; }
    return r;
  } catch (err) { return { ok: false, reason: String((err && err.message) || err) }; }
});
ipcMain.handle('update:justUpdated', () => updater.justUpdated({ pretend: !!(TEST_DIR && process.env.MT_UPDATE_DEMO) }));
ipcMain.handle('harness:write', (_e, file, text, opts) => {
  harnessReady();
  if (typeof file !== 'string' || !path.isAbsolute(file) || typeof text !== 'string') throw new Error('저장할 수 없습니다');
  const o = opts && typeof opts === 'object' ? opts : {};
  return harness.write(file, text, { base: typeof o.base === 'string' ? o.base : null, create: o.create === true, projects: projectRoots() });
});
ipcMain.handle('harness:history', (_e, file) => harness.history(harnessFile(file)));
ipcMain.handle('harness:snapshot', (_e, file, id) => harness.snapshot(harnessFile(file), String(id || '')));
/** What a running Codex session read at its start (its first message), to compare with the files now. */
ipcMain.handle('harness:codexLoaded', (_e, sessionId) => {
  const f = typeof sessionId === 'string' && /^[\w-]{8,80}$/.test(sessionId) ? codexFile(sessionId) : '';
  return f ? harness.codexLoaded(f) : null;
});
const harnessWatches = new Map(); // `${webContents id}|${project}` -> stop
ipcMain.handle('harness:watch', (e, project) => {
  harnessReady();
  harnessProject(project);
  const wc = e.sender;
  const key = `${wc.id}|${path.resolve(project).toLowerCase()}`;
  if (harnessWatches.has(key)) return true;
  const stop = harness.watch(project, (paths) => { if (!wc.isDestroyed()) wc.send('harness:changed', { project, paths }); });
  harnessWatches.set(key, stop);
  wc.once('destroyed', () => { const s = harnessWatches.get(key); if (s) { s(); harnessWatches.delete(key); } });
  return true;
});
ipcMain.on('harness:unwatch', (e, project) => {
  const key = `${e.sender.id}|${path.resolve(String(project || '')).toLowerCase()}`;
  const s = harnessWatches.get(key);
  if (s) { s(); harnessWatches.delete(key); }
});
/* 하네스 보기 in a window of its own (index.html?harness=<folder>), one per folder, as 진행도 windows are */
const harnessWins = new Map();
ipcMain.handle('harness:window', async (_e, dir, title) => {
  harnessProject(dir);
  const key = path.resolve(dir).toLowerCase();
  const had = harnessWins.get(key);
  if (had && !had.isDestroyed()) { if (had.isMinimized()) had.restore(); had.focus(); return true; }
  const name = String(title || path.basename(dir)).slice(0, 80);
  const w = new BrowserWindow(appWindowOptions({ width: 1240, height: 840, minWidth: 620, minHeight: 440 }));
  w.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:\/\//i.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  w.webContents.on('will-navigate', (ev) => ev.preventDefault());
  w.webContents.on('render-process-gone', () => { if (!w.isDestroyed()) w.close(); });
  w.loadFile(path.join(__dirname, 'renderer', 'index.html'), { query: { harness: dir, name } });
  harnessWins.set(key, w);
  w.on('closed', () => harnessWins.delete(key));
  return true;
});
ipcMain.on('open:userdata', () => shell.openPath(app.getPath('userData')));

/*
 * 성능 기록: what the app is busy with, recorded where it is slow (a long-running window, a long session) rather than
 * guessed at in a fresh one. CPU profiles of the window (renderer) and of the main process over `ms`, the CPU each of
 * MinsuTerm's processes used meanwhile, and the window's own snapshot of its state → <userData>/diagnostics/<time>/,
 * plus summary.txt: the functions that took the most time, readable without any tool.
 */
let diagBusy = false;
ipcMain.handle('diag:record', async (_e, ms, snapshot) => {
  if (diagBusy || !win) return { ok: false, error: 'busy' };
  diagBusy = true;
  const dur = Math.max(5000, Math.min(120000, Number(ms) || 30000));
  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const dir = path.join(app.getPath('userData'), 'diagnostics', stamp);
  const dbg = win.webContents.debugger;
  const inspector = require('inspector'), ses = new inspector.Session();
  const post = (m, p = {}) => new Promise((res, rej) => ses.post(m, p, (e, r) => (e ? rej(e) : res(r))));
  let attached = false;
  try {
    fs.mkdirSync(dir, { recursive: true });
    try { dbg.attach('1.3'); attached = true; } catch { /* DevTools open: it holds the debugger */ }
    if (attached) { await dbg.sendCommand('Profiler.enable'); await dbg.sendCommand('Profiler.setSamplingInterval', { interval: 500 }); await dbg.sendCommand('Profiler.start'); }
    ses.connect(); await post('Profiler.enable'); await post('Profiler.setSamplingInterval', { interval: 500 }); await post('Profiler.start');
    const m0 = app.getAppMetrics();
    let lag = 0, last = Date.now(); const lagT = setInterval(() => { const n = Date.now(); lag = Math.max(lag, n - last - 50); last = n; }, 50);
    await new Promise((r) => setTimeout(r, dur));
    clearInterval(lagT);
    const m1 = app.getAppMetrics();
    const out = { renderer: null, main: null };
    if (attached) { out.renderer = (await dbg.sendCommand('Profiler.stop')).profile; fs.writeFileSync(path.join(dir, 'renderer.cpuprofile'), JSON.stringify(out.renderer)); }
    out.main = (await post('Profiler.stop')).profile; fs.writeFileSync(path.join(dir, 'main.cpuprofile'), JSON.stringify(out.main));
    const procs = m1.map((p) => ({ pid: p.pid, type: p.type, name: p.name || '', cpuPercent: +(p.cpu && p.cpu.percentCPUUsage || 0).toFixed(1), memoryMB: Math.round(((p.memory && p.memory.workingSetSize) || 0) / 1024) }));
    const info = { app: app.getVersion(), electron: process.versions.electron, platform: process.platform, durationMs: dur, mainLoopMaxLagMs: lag, processesAtStart: m0.length, processes: procs, window: snapshot || null };
    fs.writeFileSync(path.join(dir, 'state.json'), JSON.stringify(info, null, 1));
    fs.writeFileSync(path.join(dir, 'summary.txt'), [`MinsuTerm ${info.app} · ${dur / 1000}s`, '', 'processes (CPU % of one core, memory MB):', ...procs.map((p) => `  ${p.type.padEnd(10)} ${String(p.cpuPercent).padStart(6)}%  ${String(p.memoryMB).padStart(6)} MB  ${p.name}`), '',
      ...(out.renderer ? ['window (renderer): most time by function', ...topSelf(out.renderer, 40), ''] : ['window (renderer): not recorded (DevTools open?)', '']),
      'main process: most time by function', ...topSelf(out.main, 20), ''].join('\n'));
    return { ok: true, dir };
  } catch (err) {
    return { ok: false, error: String(err && err.message || err) };
  } finally {
    try { ses.disconnect(); } catch { /* ignore */ }
    if (attached) { try { dbg.detach(); } catch { /* ignore */ } }
    diagBusy = false;
  }
});
/** The functions a CPU profile spent the most self time in: "  12.3%  name  file:line". */
function topSelf(profile, n) {
  if (!profile || !profile.nodes || !profile.samples) return ['  (no samples)'];
  const byId = new Map(profile.nodes.map((x) => [x.id, x])), self = new Map();
  const dt = profile.timeDeltas || [];
  let total = 0;
  profile.samples.forEach((id, i) => {
    const node = byId.get(id); if (!node) return;
    const t = Math.max(0, dt[i] || 0); total += t;
    const f = node.callFrame || {}, key = `${f.functionName || '(anonymous)'}  ${String(f.url || '').split(/[\\/]/).pop()}:${(f.lineNumber || 0) + 1}`;
    self.set(key, (self.get(key) || 0) + t);
  });
  return [...self.entries()].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, t]) => `  ${((100 * t) / Math.max(1, total)).toFixed(1).padStart(5)}%  ${k}`);
}
ipcMain.on('win:devtools', (_e) => _e.sender.toggleDevTools());

// A Notification nothing refers to is garbage-collected, and a later click on it then no longer focuses the tab:
// each one is kept until it closes ('close' is not reported in every case, so only the latest few are kept).
const notifications = new Set();
ipcMain.on('notify', (_e, { title, body, tabId }) => {
  if (!Notification.isSupported()) return;
  const n = new Notification({ title, body, icon: ICON, silent: false });
  notifications.add(n);
  if (notifications.size > 20) notifications.delete(notifications.values().next().value);
  n.on('close', () => notifications.delete(n));
  n.on('click', () => {
    const owner = ptys.get(tabId)?.wc;
    const w = (owner && !owner.isDestroyed() && BrowserWindow.fromWebContents(owner)) || win;
    if (!w || w.isDestroyed()) return;
    if (w.isMinimized()) w.restore();
    w.show();
    w.focus();
    sendTo(owner, 'focus-tab', tabId);
  });
  n.show();
});
ipcMain.on('attention', (_e) => {
  const w = BrowserWindow.fromWebContents(_e.sender) || win;
  if (!w || w.isDestroyed() || w.isFocused()) return;
  if (IS_MAC) app.dock?.bounce('informational'); // the Dock icon hops once
  else w.flashFrame(true);
});

/* ------------------------------------------------------------------ */
/* Window                                                              */
/* ------------------------------------------------------------------ */

/** A MinsuTerm window: the main one, or one a tab was dragged out into. */
function appWindowOptions(extra) {
  const material = ['acrylic', 'mica'].includes(store.settings.bgEffect) ? store.settings.bgEffect : '';
  return {
    minWidth: 640,
    minHeight: 400,
    show: true, // appear immediately (dark background, no flash) instead of waiting for first paint
    // a backdrop material only shows through if the window itself starts transparent
    backgroundColor: material ? '#00000000' : '#0d0f14',
    ...(IS_WIN && material ? { backgroundMaterial: material } : {}),
    ...(IS_MAC && material ? { vibrancy: material === 'mica' ? 'sidebar' : 'under-window', visualEffectState: 'active' } : {}),
    icon: ICON,
    title: 'MinsuTerm',
    ...(IS_MAC
      ? { titleBarStyle: 'hiddenInset', trafficLightPosition: { x: 14, y: 13 } } // native traffic lights inside our tab bar
      : { titleBarStyle: 'hidden', titleBarOverlay: { color: '#0d0f14', symbolColor: '#9aa3b5', height: 39 } }), // (sized to the UI size by applyWindowAppearance)
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
    },
    ...extra,
  };
}

/*
 * More windows, one app. A tab dragged out of a window goes to the MinsuTerm window it is let go over (the one in
 * front there), or to a new one (the same page, ?solo=1). Its pty stays where it runs: its output waits (hold) until
 * the window taking it claims it, the scrollback goes over as text, its terminal modes and its task with it. A tab
 * no window takes within 15 s goes back where it was. Each window saves its own tabs (store.windows, for the next
 * start) and asks before it closes while an agent works in it.
 */
const soloWins = new Map(); // webContents id → { win, init, layout }
const lastFocus = new Map(); // webContents id → when that window was last in front (the drop goes to the one on top)
let quitting = false; // the app is ending: the windows close without asking, and keep their tabs for the next start

function holdFor(r, payload, from) {
  r.hold = true;
  r.holdPayload = payload;
  clearTimeout(r.holdT);
  // nobody took it (the new window failed to start, or the one it went to was not ready): back to where it was
  r.holdT = setTimeout(() => {
    if (!r.hold || ptys.get(payload.id) !== r) return;
    const back = from && !from.isDestroyed() ? from : win && !win.isDestroyed() ? win : null;
    if (back) back.webContents.send('tab:adopt', payload);
    else { try { r.p.kill(); } catch { /* ignore */ } ptys.delete(payload.id); outBuffers.delete(payload.id); }
  }, 15000);
}

/** A window that holds tabs, besides the main one: init is { attach: <a tab dragged in> } or { layout: <tabs to restore> }. */
function openAppWindow({ x, y, width, height, init }) {
  const w = new BrowserWindow(appWindowOptions({ width, height, x, y }));
  const wc = w.webContents;
  const key = wc.id;
  const s = { win: w, init, layout: init.layout || null };
  soloWins.set(key, s);
  lastFocus.set(key, Date.now());
  wc.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  wc.on('will-navigate', (e) => e.preventDefault());
  wc.on('render-process-gone', () => { if (!w.isDestroyed()) w.destroy(); });
  w.on('focus', () => { lastFocus.set(key, Date.now()); w.flashFrame(false); wc.send('win:focus', true); });
  w.on('blur', () => { if (!wc.isDestroyed()) wc.send('win:focus', false); });
  w.on('move', () => saveWindowsSoon());
  w.on('resize', () => saveWindowsSoon());
  w.on('close', (e) => {
    const running = runningBy.get(key) || 0;
    if (quitting || forceClose || !store.settings.confirmClose || running === 0) return;
    const choice = dialog.showMessageBoxSync(w, {
      type: 'question', buttons: [T('닫기'), T('취소')], defaultId: 1, cancelId: 1, title: 'MinsuTerm',
      message: T(`이 창에서 실행 중인 에이전트 세션 ${running}개가 있습니다. 창을 닫으시겠습니까?`),
      detail: T('창을 닫으면 이 창의 세션이 종료됩니다. 탭을 다른 창으로 끌어다 놓으면 이어서 쓸 수 있습니다.'),
      noLink: true,
    });
    if (choice === 1) e.preventDefault();
  });
  w.on('closed', () => {
    killOwnedBy(wc); // its tabs close with it (a tab on its way to another window is not one of them)
    soloWins.delete(key);
    lastFocus.delete(key);
    runningBy.delete(key);
    tabsBy.delete(key);
    runningCount = [...runningBy.values()].reduce((a, c) => a + c, 0);
    sendRemoteTabs();
    if (!quitting) saveWindows(); // closed by the user: not brought back next time
  });
  w.loadFile(path.join(__dirname, 'renderer', 'index.html'), { query: { solo: '1' } });
  return w;
}
let windowsT = null;
function saveWindowsSoon() { clearTimeout(windowsT); windowsT = setTimeout(() => { if (!quitting) saveWindows(); }, 600); }

ipcMain.handle('tab:detach', (_e, payload) => {
  const r = payload && ptys.get(payload.id);
  if (!r) throw new Error('터미널을 찾지 못했습니다');
  const from = BrowserWindow.fromWebContents(_e.sender) || win;
  const b = from.getBounds();
  const width = Math.max(640, Math.min(b.width, Number(payload.width) || 1000));
  const height = Math.max(400, Math.min(b.height, Number(payload.height) || 700));
  // where it was let go: the system's own pointer position (page coordinates shift with the window's zoom); the test
  // harness drags with made-up events, which leave the real pointer where it is
  const pt = TEST_DIR && Number.isFinite(payload.screenX) ? { x: payload.screenX, y: payload.screenY } : screen.getCursorScreenPoint();
  const sx = pt.x;
  const sy = pt.y;
  holdFor(r, payload, from);
  // let go over another MinsuTerm window: it joins that window's tabs (how a tab goes back). Of the windows there,
  // the one in front: the one most recently brought up. 진행도 windows take no tabs.
  const inside = (w) => { const k = w.getBounds(); return sx >= k.x && sx < k.x + k.width && sy >= k.y && sy < k.y + k.height; };
  const to = appWindows().filter((w) => w !== from && w.isVisible() && !w.isMinimized() && inside(w))
    .sort((a, c) => (lastFocus.get(c.webContents.id) || 0) - (lastFocus.get(a.webContents.id) || 0))[0];
  if (to) {
    to.webContents.send('tab:adopt', payload);
    to.focus();
    return 'joined';
  }
  openAppWindow({ width, height, x: Math.round(sx - Math.min(160, width / 3)), y: Math.round(sy - 18), init: { attach: payload } });
  return true;
});
ipcMain.handle('solo:init', (_e) => soloWins.get(_e.sender.id)?.init || null);
/** A window takes a tab's pty (dragged in, or given back): from now on its output goes there. */
ipcMain.handle('pty:claim', (_e, id, cols, rows) => {
  const r = ptys.get(id);
  if (!r) return false;
  r.wc = _e.sender;
  r.hold = false;
  r.holdPayload = null;
  clearTimeout(r.holdT);
  try { r.p.resize(Math.max(2, cols | 0), Math.max(2, rows | 0)); } catch { /* ignore */ }
  try { r.p.resume(); } catch { /* not paused */ } // a tab held back for flow control when it left goes on here
  flushOutput();
  return true;
});

function createWindow() {
  quitting = false;
  const w = store.window;
  // the saved position counts only while a display still shows part of it (a monitor may have been unplugged since)
  const shown = Number.isFinite(w.x) && Number.isFinite(w.y) && screen.getAllDisplays().some(({ workArea: a }) => (
    w.x < a.x + a.width && w.x + w.width > a.x && w.y < a.y + a.height && w.y + w.height > a.y));
  win = new BrowserWindow(appWindowOptions({
    width: w.width,
    height: w.height,
    x: shown ? w.x : undefined, // no position: centred
    y: shown ? w.y : undefined,
  }));

  if (w.maximized) win.maximize();
  win.once('ready-to-show', () => { if (!win.isVisible()) win.show(); });
  // never leave an invisible window behind if the first paint is slow or stalls
  setTimeout(() => { if (win && !win.isDestroyed() && !win.isVisible()) win.show(); }, 3000);
  // A page that dies is loaded again (app:init then reaps its ptys) — unless it keeps dying: one that crashes while
  // it starts would be reloaded for ever.
  let crashes = [];
  win.webContents.on('render-process-gone', (_e, details) => {
    console.error('renderer gone', details);
    if (!win || win.isDestroyed()) return;
    const now = Date.now();
    crashes = crashes.filter((t) => now - t < 60000).concat(now);
    if (crashes.length < 3) { win.reload(); return; }
    dialog.showMessageBox(win, {
      type: 'error',
      title: 'MinsuTerm',
      message: T('화면이 계속 멈춰서 다시 불러오지 않았습니다. MinsuTerm을 종료한 뒤 다시 실행해 주십시오.'),
      detail: `${details.reason} (${details.exitCode})`,
      noLink: true,
    }).catch(() => {});
  });
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e) => e.preventDefault());

  const rememberBounds = () => {
    if (!win || win.isDestroyed()) return;
    store.window.maximized = win.isMaximized();
    if (!win.isMaximized() && !win.isMinimized()) Object.assign(store.window, win.getBounds());
    saveStore();
  };
  win.on('resize', rememberBounds);
  win.on('move', rememberBounds);
  win.on('focus', () => { lastFocus.set(win.webContents.id, Date.now()); win.flashFrame(false); send('win:focus', true); });
  win.on('blur', () => send('win:focus', false));

  win.on('close', (e) => {
    if (forceClose || !store.settings.confirmClose || runningCount === 0) return;
    const choice = dialog.showMessageBoxSync(win, {
      type: 'question',
      buttons: [T('종료'), T('취소')],
      defaultId: 1,
      cancelId: 1,
      title: 'MinsuTerm',
      message: T(`실행 중인 에이전트 세션 ${runningCount}개가 있습니다. 종료하시겠습니까?`),
      detail: store.settings.restoreSessions
        ? T('다음 실행 시 탭 구성이 복원되고 Claude / Codex 대화가 그대로 이어집니다.')
        : T('모든 세션이 종료됩니다.'),
      noLink: true,
    });
    if (choice === 1) e.preventDefault();
    else forceClose = true;
  });

  win.on('closed', () => {
    quitting = true;
    saveWindows();
    for (const { win: w } of soloWins.values()) if (!w.isDestroyed()) w.destroy();
    for (const w of progressWins.values()) if (!w.isDestroyed()) w.destroy();
    killAll();
    win = null;
  });
}

app.on('second-instance', () => {
  if (!win || win.isDestroyed()) { createWindow(); return; }
  if (!win.isVisible()) win.show();
  if (win.isMinimized()) win.restore();
  win.focus();
});

app.whenReady().then(() => {
  buildMenu();
  createWindow();
  const saved = store.settings.restoreSessions && Array.isArray(store.windows) ? store.windows : [];
  store.windows = [];
  for (const sw of saved.slice(0, 8)) {
    const k = sw && sw.bounds;
    if (!k || !sw.layout || !Array.isArray(sw.layout.tabs) || !sw.layout.tabs.length) continue;
    const shown = screen.getAllDisplays().some(({ workArea: a }) => k.x < a.x + a.width && k.x + k.width > a.x && k.y < a.y + a.height && k.y + k.height > a.y);
    openAppWindow({ width: Math.max(640, k.width | 0), height: Math.max(400, k.height | 0), x: shown ? k.x : undefined, y: shown ? k.y : undefined, init: { layout: sw.layout } });
  }
  if (TEST_DIR) runTestScript();
  progress.refreshInstalled().catch(() => {}); // the skills MinsuTerm installed follow the app's version
  usage.refreshBridge(); // and so does the status line link, when it is in
});

async function runTestScript() {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const js = (code) => win.webContents.executeJavaScript(code, true);
  const shot = async (name) => fs.writeFileSync(path.join(TEST_DIR, `${name}.png`), (await win.capturePage()).toPNG());
  const state = () => js('JSON.stringify(S.tabs.map(t => ({ agent: t.agent, status: t.status, cwd: t.cwd, sessionId: t.sessionId, label: tabLabel(t) })))');
  const log = [];
  win.webContents.on('console-message', (_e, level, message) => { if (level >= 2) log.push(`CONSOLE(${level}) ${message}`); });
  if (process.env.MT_TEST_ONTOP) { win.setAlwaysOnTop(true); win.focus(); }
  if (process.env.MT_TEST_FOCUS) { // the page keeps its focus while another window is in front (tests run beside other work)
    try { win.webContents.debugger.attach('1.3'); await win.webContents.debugger.sendCommand('Emulation.setFocusEmulationEnabled', { enabled: true }); } catch { /* without it */ }
  }
  try {
    win.setBounds({ width: 1280, height: 800 });
    await wait(4000);
    await shot('1-shell');
    log.push('shell: ' + await state());
    const steps = (process.env.MT_TEST_STEPS || '').split('|').filter(Boolean);
    for (const step of steps) {
      if (step.startsWith('drag:')) { // real mouse drag: "drag:<from selector> >> <to selector or x,y> [@ dx,dy]"
        const [fromSel, rest] = step.slice(5).split('>>').map((x) => x.trim());
        const [toSel, off] = rest.split('@').map((x) => x.trim());
        const pt = async (sel) => (/^\d+,\d+$/.test(sel) ? sel.split(',').map(Number)
          : js(`(() => { const r = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return [Math.round(r.left + r.width / 2), Math.round(r.top + r.height / 2)]; })()`));
        const [x1, y1] = await pt(fromSel);
        let [x2, y2] = await pt(toSel);
        if (off) { const [dx, dy] = off.split(',').map(Number); x2 += dx; y2 += dy; }
        const wc = win.webContents;
        wc.sendInputEvent({ type: 'mouseMove', x: x1, y: y1 });
        wc.sendInputEvent({ type: 'mouseDown', x: x1, y: y1, button: 'left', clickCount: 1 });
        for (let i = 1; i <= 30; i++) {
          const k = i / 30, ease = k * k * (3 - 2 * k);
          wc.sendInputEvent({ type: 'mouseMove', x: Math.round(x1 + (x2 - x1) * ease), y: Math.round(y1 + (y2 - y1) * ease), button: 'left', modifiers: ['leftButtonDown'] });
          await wait(22);
        }
        await wait(350);
        wc.sendInputEvent({ type: 'mouseUp', x: x2, y: y2, button: 'left', clickCount: 1 });
        log.push(`drag ${x1},${y1} -> ${x2},${y2}`);
        continue;
      }
      if (step.startsWith('hold:')) { // "hold:<char>*<n>": a key held down — one press, the OS's repeat delay, then auto-repeats
        const [ch, nS] = step.slice(5).split('*');
        const keyCode = ch === '\\b' ? 'Backspace' : ch, n = Number(nS) || 30, typed = ch !== '\\b';
        win.webContents.focus();
        for (let i = 0; i < n; i++) {
          win.webContents.sendInputEvent({ type: 'keyDown', keyCode, isAutoRepeat: i > 0 });
          if (typed) win.webContents.sendInputEvent({ type: 'char', keyCode: ch, isAutoRepeat: i > 0 });
          await wait(i === 0 ? 500 : 33);
          if (step.endsWith('*shots') && i > 0 && i % 8 === 0) await shot(`hold-${String(i).padStart(2, '0')}`); // what it looks like while held
        }
        win.webContents.sendInputEvent({ type: 'keyUp', keyCode });
        log.push(`hold ${ch} x${n}`);
        continue;
      }
      if (step === 'rec:start' || step === 'rec:stop') { // record what the window paints (other windows on top do not matter): rec/<n>_<ms>.jpg, ~30 fps
        if (step === 'rec:stop') { win.webContents.endFrameSubscription(); log.push('rec stop'); continue; }
        const dir = path.join(TEST_DIR, 'rec'); fs.mkdirSync(dir, { recursive: true });
        let last = 0, n = 0; const t0 = Date.now();
        win.webContents.beginFrameSubscription(false, (image) => {
          const now = Date.now(); if (now - last < 32) return; last = now;
          fs.writeFile(path.join(dir, `${String(n++).padStart(5, '0')}_${now - t0}.jpg`), image.toJPEG(95), () => {});
        });
        log.push('rec start');
        continue;
      }
      // the progress page (진행도 보기) is a frame of another origin: "pjs:<code>" runs code in it (its return value goes
      // to the log), "pclick:<left|right>:<selector>" clicks that element of it with the real mouse
      const pgFrame = () => win.webContents.mainFrame.framesInSubtree.find((f) => f !== win.webContents.mainFrame && /^http:\/\/127\.0\.0\.1:\d+\//.test(f.url));
      if (step.startsWith('pjs:') || step.startsWith('pclick:')) {
        const fr = pgFrame();
        if (!fr) { log.push(`${step.slice(0, 40)}: NO PROGRESS FRAME`); continue; }
        if (step.startsWith('pjs:')) {
          let out;
          try { out = await fr.executeJavaScript(`(() => { ${step.slice(4)} })()`, true); } catch (e) { out = `ERR ${e.message}`; }
          log.push(`PJS ${JSON.stringify(out)}`);
        } else {
          const [, button, ...sel] = step.split(':');
          const at = await fr.executeJavaScript(`(() => { const e = document.querySelector(${JSON.stringify(sel.join(':'))}); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`, true);
          const base = await js(`(() => { const r = document.querySelector('#progress-view .pg-frame').getBoundingClientRect(); return [r.left, r.top]; })()`);
          if (!at) { log.push(`${step}: NO ELEMENT`); continue; }
          const x = Math.round(base[0] + at[0]), y = Math.round(base[1] + at[1]);
          // through the browser's own input path (sendInputEvent does not reach a frame of another origin)
          const dbg = win.webContents.debugger;
          try { dbg.attach('1.3'); } catch { /* already */ }
          const mouse = (type, extra = {}) => dbg.sendCommand('Input.dispatchMouseEvent', { type, x, y, ...extra });
          await mouse('mouseMoved');
          await mouse('mousePressed', { button, buttons: button === 'right' ? 2 : 1, clickCount: 1 });
          await wait(60);
          await mouse('mouseReleased', { button, buttons: 0, clickCount: 1 });
          log.push(`${step}: ${button} click at ${x},${y}`);
        }
        await wait(700);
        await shot(`step-${log.length}-${step.startsWith('pjs:') ? 'pjs' : 'pclick'}`);
        continue;
      }
      if (step === 'wins' || step.startsWith('wjs:')) { // "wins": the open windows' addresses; "wjs:<code>": run in the newest other window, its value logged
        const all = BrowserWindow.getAllWindows().filter((w) => !w.isDestroyed());
        if (step === 'wins') log.push('WINS ' + JSON.stringify(all.map((w) => decodeURIComponent(w.webContents.getURL().replace(/^.*?index\.html/, '')))));
        else {
          const other = all.filter((w) => w !== win).pop();
          let v;
          try { v = other ? await other.webContents.executeJavaScript(`(async () => { ${step.slice(4)} })()`, true) : 'NO WINDOW'; } catch (e) { v = 'ERR ' + e.message; }
          log.push('WJS ' + JSON.stringify(v));
          if (other) fs.writeFileSync(path.join(TEST_DIR, `step-${log.length}-wjs.png`), (await other.capturePage()).toPNG());
        }
        await wait(300);
        continue;
      }
      if (step.startsWith('hover:') || step.startsWith('click:')) { // real mouse at an element: "hover:<selector>" moves onto its centre, "click:<selector>" moves there and clicks (hover first when it shows only on hover)
        const sel = step.slice(6).trim();
        const wc = win.webContents;
        const find = () => js(`(() => { const el = document.querySelector(${JSON.stringify(sel)}); if (!el) return null; const r = el.getBoundingClientRect(); if (r.width) return [Math.round(r.left + r.width / 2), Math.round(r.top + r.height / 2)]; let p = el.parentElement; while (p && !p.getBoundingClientRect().width) p = p.parentElement; if (!p) return null; const q = p.getBoundingClientRect(); return { parent: [Math.round(q.left + q.width / 2), Math.round(q.top + q.height / 2)] }; })()`);
        let at = await find();
        if (at && at.parent) { // shown only on hover (and drawn again since): move over what holds it, then look again
          wc.sendInputEvent({ type: 'mouseMove', x: at.parent[0] - 2, y: at.parent[1] });
          wc.sendInputEvent({ type: 'mouseMove', x: at.parent[0], y: at.parent[1] });
          await wait(200);
          at = await find();
        }
        if (!at || at.parent) { log.push(`${step}: NOT FOUND`); continue; }
        wc.sendInputEvent({ type: 'mouseMove', x: at[0], y: at[1] });
        if (step.startsWith('click:')) {
          await wait(120);
          wc.sendInputEvent({ type: 'mouseDown', x: at[0], y: at[1], button: 'left', clickCount: 1 });
          wc.sendInputEvent({ type: 'mouseUp', x: at[0], y: at[1], button: 'left', clickCount: 1 });
        }
        log.push(`${step}: at ${at.join(',')}`);
        await wait(step.startsWith('click:') ? 700 : 300);
        await shot(`step-${log.length}-${step.slice(0, 5)}`);
        continue;
      }
      if (step.startsWith('mouse:') || step.startsWith('fmouse:')) { // "mouse:<down|move|up>:<x>:<y>[:<buttons>]": a mouse event at window coordinates (may lie outside it); fmouse: to the window in front
        const [pre, kind, xs, ys, bs] = step.split(':');
        const type = { down: 'mouseDown', move: 'mouseMove', up: 'mouseUp' }[kind];
        const tw = pre === 'fmouse' ? ([...soloWins.values()].pop() || {}).win || win : win; // fmouse: the newest window a tab went to
        if (type) tw.webContents.sendInputEvent({ type, x: Number(xs), y: Number(ys), button: 'left', clickCount: 1, ...(bs !== undefined ? { modifiers: Number(bs) ? ['leftButtonDown'] : [] } : kind === 'move' ? { modifiers: ['leftButtonDown'] } : {}) });
        log.push(`${step}: sent`);
        await wait(60);
        continue;
      }
      if (step.startsWith('size:')) { // "size:<w>x<h>": resize the window (a maximised screen behaves differently from the default 1280 x 800)
        const [w, h2] = step.slice(5).split('x').map(Number);
        win.setBounds({ x: 0, y: 0, width: w, height: h2 });
        await wait(800);
        continue;
      }
      if (step.startsWith('prof:')) { // "prof:<ms>|<keys>": CPU profiles of the renderer and of main while typing <keys>
        const [msS, keysS = ''] = step.slice(5).split('>>');
        const ms = Number(msS) || 5000, dbg = win.webContents.debugger;
        const inspector = require('inspector'), ses = new inspector.Session(); ses.connect();
        const post = (m, p = {}) => new Promise((res, rej) => ses.post(m, p, (e, r) => (e ? rej(e) : res(r))));
        try { dbg.attach('1.3'); } catch { /* already */ }
        await dbg.sendCommand('Profiler.enable'); await dbg.sendCommand('Profiler.setSamplingInterval', { interval: 200 }); await dbg.sendCommand('Profiler.start');
        await post('Profiler.enable'); await post('Profiler.setSamplingInterval', { interval: 200 }); await post('Profiler.start');
        let lag = 0, last = Date.now(); const lagT = setInterval(() => { const n = Date.now(); lag = Math.max(lag, n - last - 20); last = n; }, 20);
        const t0 = Date.now();
        win.webContents.focus();
        for (const ch of keysS.replace(/\\n/g, '\n')) {
          const keyCode = ch === '\n' ? 'Return' : ch === ' ' ? 'Space' : ch;
          win.webContents.sendInputEvent({ type: 'keyDown', keyCode });
          if (ch !== '\n') win.webContents.sendInputEvent({ type: 'char', keyCode: ch });
          win.webContents.sendInputEvent({ type: 'keyUp', keyCode });
          await wait(90);
        }
        await wait(Math.max(0, ms - (Date.now() - t0)));
        clearInterval(lagT);
        const r = await dbg.sendCommand('Profiler.stop'); fs.writeFileSync(path.join(TEST_DIR, 'renderer.cpuprofile'), JSON.stringify(r.profile));
        const m = await post('Profiler.stop'); fs.writeFileSync(path.join(TEST_DIR, 'main.cpuprofile'), JSON.stringify(m.profile));
        ses.disconnect(); try { dbg.detach(); } catch { /* ignore */ }
        log.push(`prof: main event-loop lag max ${lag} ms`);
        continue;
      }
      if (step.startsWith('press:')) { // one key with modifiers: "press:Tab", "press:Shift+Tab", "press:Control+B", "press:Alt+Up"
        win.webContents.focus();
        const parts = step.slice(6).split('+');
        const keyCode = parts.pop();
        const modifiers = parts.map((m) => m.toLowerCase());
        win.webContents.sendInputEvent({ type: 'keyDown', keyCode, modifiers });
        win.webContents.sendInputEvent({ type: 'keyUp', keyCode, modifiers });
        await wait(150);
        log.push(`${step}: pressed`);
        continue;
      }
      if (step.startsWith('keys:')) { // real key presses, typed at a human pace ("\n" = Enter)
        win.webContents.focus();
        for (const ch of step.slice(5).replace(/\\n/g, '\n').replace(/\\b/g, '\b')) {
          const keyCode = ch === '\n' ? 'Return' : ch === '\b' ? 'Backspace' : ch === ' ' ? 'Space' : ch;
          const modifiers = /[A-Z~!@#$%^&*()_+{}|:"<>?]/.test(ch) ? ['shift'] : [];
          win.webContents.sendInputEvent({ type: 'keyDown', keyCode, modifiers });
          if (ch !== '\n' && ch !== '\b') win.webContents.sendInputEvent({ type: 'char', keyCode: ch, modifiers });
          win.webContents.sendInputEvent({ type: 'keyUp', keyCode, modifiers });
          await wait(ch === '\b' ? 33 : 35 + Math.random() * 45); // a held Backspace repeats about 30 times a second
        }
        log.push(`${step.slice(0, 20)}: typed`);
        continue;
      }
      await js(step === 'tabs'
        ? 'newShell(); newShell(); true'
        : step === 'drag' ? 'moveActive(-2); true'
        : step === 'palette' ? 'openCommandPalette(); true'
        : step === 'close-overlay' ? 'closeOverlay(); true'
        : step === 'sidebar-project' ? `addProject(${JSON.stringify(process.env.MT_TEST_PROJECT || HOME)}); true`
        : step.startsWith('run:') ? `runInTab(activeTab(), ${JSON.stringify(step.slice(4))}); true`
        : step.startsWith('type:') ? `window.mt.pty.write(activeTab().id, ${JSON.stringify(step.slice(5))}); true`
        : step.startsWith('wait:') ? 'true'
        : step.startsWith('js:') ? `(() => { ${step.slice(3)}; return true; })()`
        : 'true');
      await wait(step.startsWith('wait:') ? Number(step.slice(5)) : 1500);
      const name = step.replace(/[^a-z0-9]+/gi, '_').slice(0, 30);
      await shot(`step-${log.length}-${name}`);
      log.push(`${step}: ` + await state());
    }
  } catch (err) {
    log.push('ERROR ' + (err && err.stack ? err.stack : err));
  }
  fs.writeFileSync(path.join(TEST_DIR, 'log.txt'), log.join('\n'));
  forceClose = true;
  app.quit();
}

app.on('before-quit', (e) => {
  if (!quitting && !forceClose && store.settings.confirmClose && runningCount > 0 && win && !win.isDestroyed()) {
    const choice = dialog.showMessageBoxSync(win, {
      type: 'question', buttons: [T('종료'), T('취소')], defaultId: 1, cancelId: 1, title: 'MinsuTerm',
      message: T(`실행 중인 에이전트 세션 ${runningCount}개가 있습니다. 종료하시겠습니까?`),
      detail: store.settings.restoreSessions ? T('다음 실행 시 탭 구성이 복원되고 Claude / Codex 대화가 그대로 이어집니다.') : T('모든 세션이 종료됩니다.'),
      noLink: true,
    });
    if (choice === 1) { e.preventDefault(); return; }
    forceClose = true;
  }
  if (!quitting) { quitting = true; saveWindows(); }
  saveStoreNow();
  progress.stopServer();
  harness.closeAll(); // the folder watchers of 하네스 보기
});
app.on('window-all-closed', () => {
  killAll();
  if (probe) { try { probe.kill(); } catch { /* ignore */ } }
  saveStoreNow();
  app.quit();
});
