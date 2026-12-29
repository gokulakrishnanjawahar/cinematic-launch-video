// Minimal Chrome DevTools Protocol client. Needs only Node 22+ and any installed Chromium browser.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, readdirSync } from 'node:fs';
import { tmpdir, homedir } from 'node:os';
import { join } from 'node:path';
import { die, sleep } from './util.mjs';

export function findChrome() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  const h = homedir(), pw = [join(h, 'Library/Caches/ms-playwright'), join(h, '.cache/ms-playwright'), join(h, 'AppData/Local/ms-playwright')].filter(existsSync).flatMap(d => readdirSync(d).filter(x => x.startsWith('chromium-')).flatMap(x => ['chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing', 'chrome-mac/Chromium.app/Contents/MacOS/Chromium', 'chrome-linux/chrome', 'chrome-linux64/chrome', 'chrome-win/chrome.exe'].map(p => join(d, x, p))));
  const mac = ['Google Chrome', 'Chromium', 'Microsoft Edge', 'Brave Browser'].map(n => `/Applications/${n}.app/Contents/MacOS/${n}`);
  const nix = ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge'].flatMap(n => ['/usr/bin/', '/snap/bin/'].map(d => d + n));
  const win = [process.env.PROGRAMFILES, process.env['PROGRAMFILES(X86)'], process.env.LOCALAPPDATA].filter(Boolean).flatMap(p => [join(p, 'Google/Chrome/Application/chrome.exe'), join(p, 'Microsoft/Edge/Application/msedge.exe')]);
  return [...mac, ...nix, ...win, ...pw].find(existsSync);
}
export async function launch() {
  const bin = findChrome(); if (!bin) die('No Chrome, Edge, Brave or Chromium found. Install Chrome, or set CHROME_PATH.');
  if (typeof WebSocket === 'undefined') die('Node 22 or newer is required (this is ' + process.version + ').');
  const dir = mkdtempSync(join(tmpdir(), 'lv-chrome-')); // throwaway profile: never touches the user's own browser data
  const p = spawn(bin, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${dir}`, '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', '--mute-audio', '--force-color-profile=srgb', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--disable-lcd-text', '--ignore-gpu-blocklist', '--enable-gpu-rasterization', '--enable-unsafe-swiftshader', ...(process.platform === 'linux' && process.getuid?.() === 0 ? ['--no-sandbox'] : []), 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  const url = await new Promise((ok, no) => { let b = ''; const to = setTimeout(() => no(new Error('Chrome did not start: ' + b.slice(-500))), 20000); p.stderr.on('data', d => { b += d; const m = b.match(/DevTools listening on (ws:\S+)/); if (m) { clearTimeout(to); ok(m[1]); } }); p.on('exit', c => no(new Error(`Chrome exited (${c}): ` + b.slice(-500)))); });
  const ws = new WebSocket(url); await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; });
  let id = 0; const wait = new Map(), subs = new Map();
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) { const w = wait.get(m.id); wait.delete(m.id); m.error ? w[1](new Error(`${w[2]}: ${m.error.message}`)) : w[0](m.result); } else for (const f of subs.get(m.sessionId + m.method) || []) f(m.params); };
  ws.onclose = () => { for (const w of wait.values()) w[1](new Error('Chrome connection closed')); wait.clear(); };
  const send = (method, params = {}, sessionId) => new Promise((ok, no) => { const i = ++id; wait.set(i, [ok, no, method]); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });
  const close = async () => { try { ws.close(); } catch {} if (p.exitCode === null) { p.kill(); await Promise.race([new Promise(r => p.once('exit', r)), sleep(3000)]); } try { rmSync(dir, { recursive: true, force: true, maxRetries: 4, retryDelay: 200 }); } catch {} };
  process.once('SIGINT', () => close().then(() => process.exit(130)));
  return { close, async page({ w = 1920, h = 1080, dpr = 1, mobile = false } = {}) {
    const { targetId } = await send('Target.createTarget', { url: 'about:blank' }), { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true }), S = (m, a) => send(m, a, sessionId);
    const on = (m, f) => { const k = sessionId + m; subs.set(k, [...(subs.get(k) || []), f]); }; await S('Page.enable'); await S('Runtime.enable'); await S('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: dpr, mobile });
    const logs = []; on('Runtime.exceptionThrown', e => logs.push(e.exceptionDetails.exception?.description || e.exceptionDetails.text)); on('Runtime.consoleAPICalled', e => e.type === 'error' && logs.push(e.args.map(a => a.value ?? a.description).join(' ')));
    const ev = async (x, a = true) => { const r = await S('Runtime.evaluate', { expression: x, awaitPromise: a, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
    return { S, on, ev, logs, goto: async (u, ms = 30000) => { const l = new Promise(r => on('Page.loadEventFired', r)); const n = await S('Page.navigate', { url: u }); if (n.errorText) throw new Error(`${u}: ${n.errorText}`); await Promise.race([l, sleep(ms)]); },
      shot: async (o = {}) => Buffer.from((await S('Page.captureScreenshot', { format: 'jpeg', quality: 95, optimizeForSpeed: true, ...o })).data, 'base64'), close: () => send('Target.closeTarget', { targetId }) };
  } };
}
export async function openFilm(browser, base, size) {
  let logs = []; // a busy computer can stall a heavy film while it loads, so give it time and one fresh start
  for (let go = 0; go < 2; go++) {
    const pg = await browser.page(size); await pg.goto(base + '/engine/stage.html');
    for (let i = 0; i < 900; i++) { const s = await pg.ev('window.failed || (window.ready ? "ok" : "")', false); if (s === 'ok') return pg; if (s) throw new Error('film.js failed:\n' + s); await sleep(100); }
    logs = pg.logs; await pg.close();
  }
  throw new Error('The film did not load in 3 minutes. Close other heavy apps, or use --workers 1.\n' + logs.join('\n'));
}
