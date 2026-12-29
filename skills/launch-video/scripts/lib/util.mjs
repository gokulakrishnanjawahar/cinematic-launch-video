import { existsSync, readFileSync, statSync, mkdirSync } from 'node:fs';
import { spawnSync, spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { join, resolve, extname, dirname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { homedir } from 'node:os';

export const SKILL = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
export const HOME = process.env.LAUNCH_VIDEO_HOME || join(homedir(), '.launch-video');
// Keys the user saved for this skill. A real environment variable always wins
if (existsSync(join(HOME, '.env'))) for (const l of readFileSync(join(HOME, '.env'), 'utf8').split('\n')) { const m = l.match(/^([A-Z_]+)=(.+)$/); if (m && !process.env[m[1]]) process.env[m[1]] = m[2].trim(); }
export const UA = 'Mozilla/5.0 (compatible; launch-video-skill/1.0)';
export const die = m => { console.error('\n✗ ' + m); process.exit(1); };
process.on('uncaughtException', e => die(e.message)); process.on('unhandledRejection', e => die(e?.message || String(e))); // plain messages, not stack traces
export const sleep = ms => new Promise(r => setTimeout(r, ms));
export function args(argv = process.argv.slice(2)) { const o = { _: [] }; for (let i = 0; i < argv.length; i++) { const a = argv[i]; if (a.startsWith('--')) { const [k, v] = a.slice(2).split('='); o[k] = v ?? (argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : true); } else o._.push(a); } return o; }
export function project(a) { const p = resolve(a || '.'); if (!existsSync(join(p, 'brand.json'))) die(`No brand.json in ${p}. Run: node ${join(SKILL, 'scripts/new.mjs')} "<Company>"`); return p; }
export const json = p => JSON.parse(readFileSync(p, 'utf8'));
export const slug = s => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'file';
export function ff(a, o = {}) { const r = spawnSync('ffmpeg', ['-hide_banner', '-v', 'error', '-y', ...a], { maxBuffer: 1 << 30, ...o }); if (r.error) die('ffmpeg not found. Install it (macOS: brew install ffmpeg, Ubuntu: apt install ffmpeg)'); if (r.status) throw new Error('ffmpeg: ' + r.stderr.toString().slice(-800)); return r.stdout; }
export function probe(f) { const r = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration:stream=codec_type,width,height,r_frame_rate', '-of', 'json', f]); return r.status ? null : JSON.parse(r.stdout); }
export async function get(url, o = {}) { for (let i = 0; ; i++) { let r; try { r = await fetch(url, { ...o, headers: { 'User-Agent': UA, ...o.headers }, signal: AbortSignal.timeout(o.timeout || 30000) }); } catch (e) { if (i < 2) { await sleep(800 * (i + 1)); continue; } throw new Error(`${url}: ${e.cause?.code || e.message}`); } if (r.ok) return r; if ((r.status === 429 || r.status >= 500) && i < 3 && !(+r.headers.get('retry-after') > 70)) { const ra = +r.headers.get('retry-after'); await sleep(ra > 0 && ra < 70 ? ra * 1000 + 500 : r.status === 429 ? 6000 * (i + 1) : 1500 * (i + 1)); continue; } throw new Error(`HTTP ${r.status} ${url}${r.status === 429 && /openverse/.test(url) ? ' (Openverse allows 10 searches a day without a key. Set PIXABAY_API_KEY, free at https://pixabay.com/api/docs/, for far more stock photos plus footage)' : ''}`); } }

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.avif': 'image/avif', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.otf': 'font/otf', '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.glb': 'model/gltf-binary', '.hdr': 'application/octet-stream' };
// Local-only static server: /engine/* is the skill, /project/* is the film, /launch-video/engine lets film.js import the engine
export function serve(proj, port = 0) {
  const root = { engine: join(SKILL, 'engine'), project: proj };
  return new Promise(ok => { const s = createServer((q, r) => { let p; try { p = decodeURIComponent(new URL(q.url, 'http://x').pathname); } catch { r.writeHead(400).end(); return; } if (p === '/') p = '/engine/stage.html'; const [, top, ...rest] = p.split('/'), base = root[top], f = base && resolve(base, rest.join('/')); if (!f || !(f === base || f.startsWith(base + sep)) || !existsSync(f) || !statSync(f).isFile()) { r.writeHead(p.endsWith('fonts.css') ? 200 : 404, { 'Content-Type': p.endsWith('fonts.css') ? 'text/css' : 'text/plain' }).end(); return; } r.writeHead(200, { 'Content-Type': MIME[extname(f).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' }); r.end(readFileSync(f)); }).listen(port, '127.0.0.1', () => ok({ url: `http://127.0.0.1:${s.address().port}`, close: () => s.close() })); });
}
export const openUrl = u => { const [c, a] = process.platform === 'darwin' ? ['open', [u]] : process.platform === 'win32' ? ['cmd', ['/c', 'start', '', u]] : ['xdg-open', [u]]; const p = spawn(c, a, { stdio: 'ignore', detached: true }); p.on('error', () => console.log('Open this in your browser: ' + u)); p.unref(); };
export const ensure = d => (mkdirSync(d, { recursive: true }), d);
