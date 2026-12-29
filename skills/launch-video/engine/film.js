// film.js: scenes, camera, transitions, and the seek() entry point the renderer calls.
import { W, H, E, prog, lerp, clamp, spring, mix, alpha, onColor, luma, tracks, sample } from './core.js';
import { Node } from './node.js';
import { Text } from './text.js';
import { fx } from './fx.js';
import { fx2 } from './fx2.js';

const div = (cls, parent) => { const e = document.createElement('div'); e.className = cls; parent?.append(e); return e; };

let _n; const noise = () => { if (_n) return _n; const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), d = x.createImageData(256, 256); let v = 12345; for (let i = 0; i < d.data.length; i += 4) { v = (v * 16807) % 2147483647; d.data[i] = d.data[i + 1] = d.data[i + 2] = v % 2 ? 255 : 0; d.data[i + 3] = (v >> 4) % 9; } x.putImageData(d, 0, 0); return (_n = c.toDataURL()); };
const COVER = ['push', 'lift', 'iris', 'wipe']; // the old scene stays on screen underneath while the new one covers it

export class Scene {
  constructor(film, def, i) {
    Object.assign(this, { film, def, i, id: def.id, from: def.from, to: def.to, dur: def.to - def.from, nodes: [], ticks: [], waits: [] });
    const b = film.brand, th = def.theme || b.mode || 'light';
    this.brand = b; this.accent = b.accent; this.accent2 = b.accent2 || mix(b.accent, '#ffffff', .35);
    const dark = { ink: b.darkInk || '#f6f6f7', top: b.darkTop || '#17181b', bottom: b.darkBottom || '#0a0a0c', surface: '#25272c', line: 'rgba(255,255,255,.2)' };
    const light = { ink: b.ink || '#0d0d0f', top: b.top || '#f3f3f3', bottom: b.bottom || mix('#eef0f2', b.accent, .12), surface: '#ffffff', line: 'rgba(0,0,0,.1)' };
    const acc = { ink: onColor(b.accent), top: b.accent, bottom: mix(b.accent, '#000', .14), surface: '#ffffff', line: alpha(onColor(b.accent), .3) };
    Object.assign(this, th === 'dark' ? dark : th === 'accent' ? acc : typeof th === 'object' ? { ...light, ...th } : light);
    this.dark = luma(this.top) < .25; this.muted = mix(this.ink, this.bottom, .45);
    this.el = div('scene', film.stage); this.el.style.zIndex = def.z ?? i;
    this.bgEl = div('bg', this.el); this.bgEl.style.background = `linear-gradient(${this.top}, ${this.bottom})`;
    const dn = div('dither', this.el); dn.style.backgroundImage = `url(${noise()})`;  // fine static grain, stops gradients from banding
    this.lens = div('lens', this.el);                        // transitions move this
    this.cam = { el: div('cam', this.lens), track: null };   // the camera moves this
  }
  at(globalT) { return globalT - this.from; }                // global seconds to scene seconds
  beat(n) { return this.film.beat(n) - this.from; }          // global beat number to scene seconds
  cue(t, kind, o = {}) { this.film.cues.push({ t: +(this.from + t).toFixed(4), kind, scene: this.id, ...o }); return this; }
  // Scene time at which the voice says a word: s.said(3, 'hearts', 1.2). line counts from 1, the last value is used until the voice exists
  said(line, word, fallback) { const l = this.film.voice?.lines[line - 1], v = this.film.spoken?.lines[line - 1], k = x => x.toLowerCase().replace(/[^a-z0-9]/g, ''); const w = l && v?.text === l.text && v.words.find(x => k(x[0]) === k(word)); return w ? l.at + w[1] - this.from : fallback; }
  on(fn) { this.ticks.push(fn); return this; }
  track(n) { this.nodes.push(n); return n; }
  asset(src) { return /^(https?:|data:|\/)/.test(src) ? src : '/project/' + src; }

  // --- building blocks
  text(str, o) { return this.track(new Text(this, str, o)); }
  div(html = '', css = {}, st = {}) {
    const e = document.createElement('div'); e.innerHTML = html; Object.assign(e.style, css);
    (st.parent?.el || st.layer || this.cam.el).append(e); const { parent, layer, ...base } = st; return this.track(new Node(this, e, base));
  }
  group(st = {}) { return this.div('', { width: 0, height: 0 }, { ax: 0, ay: 0, ...st }); }
  img(src, css = {}, st = {}) {
    const n = this.div('', {}, st), im = new Image(); im.src = this.asset(src); Object.assign(im.style, { display: 'block', width: '100%', height: '100%', objectFit: 'cover' }); n.el.append(im); n.img = im;
    Object.assign(n.el.style, { overflow: 'hidden', ...css }); this.waits.push(im.decode().catch(() => { throw new Error(`Image failed to load: ${src} (scene ${this.id})`); })); return n;
  }
  async svg(src) { const r = await fetch(this.asset(src)); if (!r.ok) throw new Error(`SVG not found: ${src}`); const d = document.createElement('div'); d.innerHTML = (await r.text()).replace(/<\?xml.*?\?>|<!DOCTYPE.*?>/gs, ''); const v = d.querySelector('svg'); v.dataset.src = src; const u = 'g' + (this.film.uid = (this.film.uid || 0) + 1) + '_'; v.querySelectorAll('[id]').forEach(e => (e.id = u + e.id)); // ids are page-global, so copies must not share them
    v.querySelectorAll('*').forEach(e => { for (const a of [...e.attributes]) { if (/url\(#/.test(a.value)) e.setAttribute(a.name, a.value.replace(/url\((['"]?)#/g, `url($1#${u}`)); else if (/href$/.test(a.name) && a.value[0] === '#') e.setAttribute(a.name, '#' + u + a.value.slice(1)); } }); if (!v.getAttribute('viewBox') && v.getAttribute('width')) v.setAttribute('viewBox', `0 0 ${parseFloat(v.getAttribute('width'))} ${parseFloat(v.getAttribute('height'))}`); return v; }

  // Camera: [[t, {x, y, s, r, blur}, ease]] where x,y is the point the lens centres on
  camera(frames, e = 'inOutQuint') { this.cam.track = tracks(frames.map(([t, p, q]) => [t, p, q]), e); return this; }
  shake(at, amp = 10, dur = .4) { (this.cam.shakes ||= []).push([at, amp, dur]); return this; }

  render(T) {
    const t = T - this.from, live = T >= this.from && T < this.to + (this.cover?.dur || 0); this.el.style.display = live ? '' : 'none'; if (!live) return null;
    const c = { x: W / 2, y: H / 2, s: 1, r: 0, blur: 0 }; if (this.cam.track) for (const k in this.cam.track) c[k] = sample(this.cam.track[k], t);
    if (!this.def.still) c.s *= 1 + (this.def.push ?? .012) * t;
    for (const [at, amp, dur] of this.cam.shakes || []) { const d = t - at; if (d > 0 && d < dur) { const q = (1 - d / dur) ** 2 * amp; c.x += Math.sin(d * 90) * q; c.y += Math.cos(d * 77) * q; } }
    this.camState = c;
    this.cam.el.style.transform = `translate(${W / 2}px,${H / 2}px) scale(${c.s}) rotate(${c.r}deg) translate(${-c.x}px,${-c.y}px)`;
    this.cam.el.style.filter = c.blur > .15 ? `blur(${c.blur}px)` : '';
    this.transition(t);
    const wait = [];
    for (const f of this.ticks) { const r = f(t); if (r?.then) wait.push(r); }
    for (const n of this.nodes) n.render(t);
    return wait;
  }
  // Transitions are two halves of one gesture around a hard cut: the old scene accelerates out, the new one decelerates in.
  transition(t) {
    const L = this.lens.style, R = this.el.style; let s = 1, x = 0, y = 0, b = 0, rb = 0, r = 0, rx = 0, ry = 0, o = 1, clip = '';
    const apply = (tr, p, out) => {
      if (p <= 0) return; const d = tr.dir ?? 1;
      switch (tr.type) {
        case 'blur': rb += 26 * p; s *= out ? 1 + .05 * p : 1 + .08 * p; break;
        case 'zoom': s *= out ? 1 + 1.6 * p : 1 - .35 * p; b += 16 * p; break;             // punch in through the frame
        case 'pull': s *= out ? 1 - .45 * p : 1 + 1.2 * p; b += 16 * p; break;             // pull back out of the frame
        case 'push': rx += (out ? -1 : 1) * d * W * p; break;                              // whole frame slides sideways
        case 'lift': ry += (out ? -1 : 1) * d * H * p; break;                              // whole frame slides up
        case 'whip': x += (out ? -1 : 1) * d * W * .55 * p; b += 10 * p; o *= 1 - prog(p, .8, .2); break; // content only, background holds
        case 'spin': r += (out ? 1 : -1) * d * 28 * p; s *= 1 + .5 * p; b += 14 * p; break;
        case 'fade': o *= 1 - p; this.bgEl.style.opacity = 1 - p; break;
        case 'iris': if (!out) { const X = tr.x ?? W / 2, Y = tr.y ?? H / 2; if (tr.w) { const k = 1 - p, a = tr.w / 2, b = (tr.h || tr.w * .5) / 2, g = (v, z) => lerp(v, z, k); clip = `inset(${g(Y - b, 0)}px ${g(W - X - a, 0)}px ${g(H - Y - b, 0)}px ${g(X - a, 0)}px round ${g(tr.radius ?? b, 0)}px)`; if (tr.grow !== false) { const q = prog(t, -.001, .16); clip = q < 1 ? `inset(${lerp(Y, Y - b, q)}px ${lerp(W - X, W - X - a, q)}px ${lerp(H - Y, H - Y - b, q)}px ${lerp(X, X - a, q)}px round ${tr.radius ?? b}px)` : clip; } } else clip = `circle(${(1 - p) * 1150}px at ${X}px ${Y}px)`; } break; // new scene opens from a point
        case 'wipe': if (!out) clip = d > 0 ? `inset(0 0 0 ${p * 100}%)` : `inset(0 ${p * 100}% 0 0)`; break;
        case 'flash': break;
      }
    };
    const i = this.def.in, u = this.def.out; let white = 0;
    if (i) { const d = i.dur ?? (COVER.includes(i.type) ? .6 : .4), p = 1 - E(i.ease || (COVER.includes(i.type) ? 'inOutQuint' : 'outExpo'))(prog(t, 0, d)); apply(i, p, false); if (i.type === 'flash') white = Math.max(white, 1 - prog(t, 0, d)); }
    if (u && !(this.cover && u.type !== 'black')) { const d = u.dur ?? .25, p = E(u.ease || 'in')(prog(t, this.dur - d, d)); apply(u, p, true); if (u.type === 'flash') white = Math.max(white, p); if (u.type === 'black') { this.veil ||= div('veil', this.el); this.veil.style.background = '#000'; this.veil.style.opacity = prog(t, this.dur - d, d); } }
    L.transform = s !== 1 || x || r ? `translate(${W / 2 + x}px,${H / 2 + y}px) rotate(${r}deg) scale(${s}) translate(${-W / 2}px,${-H / 2}px)` : '';
    L.filter = b + rb > .15 ? `blur(${b + rb}px)` : ''; L.opacity = o;
    R.transform = rx || ry ? `translate(${rx}px,${ry}px)` : ''; this.bgEl.style.filter = rb > .15 ? `blur(${rb}px)` : ''; R.clipPath = clip; // the background is overscanned, so blurring it never shows an edge
    if (this.cover) { const c = this.cover, p = E(c.ease)(prog(t, this.dur, c.dur)), d = c.dir ?? 1; if (c.type === 'push') rx -= d * W * p; else if (c.type === 'lift') ry -= d * H * p; else s *= 1 + .06 * p; if (c.type === 'push' || c.type === 'lift') b += 0; }
    if (white || this._w) { this._w ||= div('veil', this.el); this._w.style.opacity = white; }
  }
}
Object.assign(Scene.prototype, fx, fx2);

export async function createFilm(stage, def, brand) {
  const film = { stage, brand, def, cues: [], scenes: [], bpm: def.bpm || 120, offset: def.beatOffset || 0 };
  film.beat = n => film.offset + n * 60 / film.bpm;
  film.voice = typeof def.voice === 'function' ? def.voice(film) : def.voice || null;
  film.spoken = film.voice ? await fetch('/project/out/voice.json').then(r => (r.ok ? r.json() : null)).catch(() => null) : null;
  const r = document.documentElement.style;
  r.setProperty('--display', `'${brand.fonts?.display || 'Inter'}', system-ui, sans-serif`);
  r.setProperty('--body', `'${brand.fonts?.body || brand.fonts?.display || 'Inter'}', system-ui, sans-serif`);
  r.setProperty('--mono', `'${brand.fonts?.mono || 'JetBrains Mono'}', ui-monospace, Menlo, monospace`);
  r.setProperty('--accent', brand.accent);
  await Promise.all([...document.fonts].map(f => f.load().catch(() => { throw new Error(`Font failed to load: ${f.family} ${f.weight}`); })));
  const defs = typeof def.scenes === 'function' ? def.scenes(film) : def.scenes;
  film.duration = def.duration || Math.max(...defs.map(d => d.to));
  for (const [i, d] of defs.entries()) {
    if (!(d.to > d.from)) throw new Error(`Scene ${d.id}: "to" must be after "from"`);
    const s = new Scene(film, d, i); film.scenes.push(s);
    try { await d.build(s); await Promise.all(s.waits); } catch (e) { e.message = `[scene ${d.id}] ${e.message}`; throw e; }
  }
  for (const l of film.voice?.lines || []) if (!(l.at >= 0) || !l.text) throw new Error(`voice: every line needs { at: seconds, text }. Got ${JSON.stringify(l)}`);
  film.scenes.forEach((s, i) => { const n = s.def.in, prev = film.scenes.slice(0, i).reverse().find(q => Math.abs(q.to - s.from) < .02); if (n && COVER.includes(n.type)) { if (!prev) throw new Error(`Scene ${s.id}: "${n.type}" needs a scene ending exactly at ${s.from}`); prev.cover = { type: n.type, dir: n.dir, dur: n.dur ?? .6, ease: n.ease || 'inOutQuint' }; } });
  // A moving transition without a sound of its own gets a soft whoosh. Turn off with in: { type, sound: false }
  const quiet = new Set(['fade', 'black', 'flash']);
  for (const s of film.scenes) { const i = s.def.in; if (!i || s.from < .1 || quiet.has(i.type) || i.sound === false) continue; const mid = s.from + (COVER.includes(i.type) ? (i.dur ?? .6) / 2 : 0); if (!film.cues.some(c => Math.abs(c.t - mid) < .22 && /whoosh|swipe|impact|sub/.test(c.kind))) film.cues.push({ t: +mid.toFixed(4), kind: i.type === 'blur' ? 'swipe' : 'whoosh', gain: i.type === 'blur' ? .55 : .7, scene: s.id, auto: true }); }
  film.cues.sort((a, b) => a.t - b.t);
  film.seek = async T => { const w = []; for (const s of film.scenes) { const r = s.render(T); if (r?.length) w.push(...r); } if (w.length) await Promise.all(w); };
  return film;
}
