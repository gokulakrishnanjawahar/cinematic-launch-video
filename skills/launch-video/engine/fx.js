// fx.js: the effects library. Every function is a method on a scene: s.cursor(), s.orbit(), s.slider() ...
// They all return Nodes (or objects holding Nodes), so anything can be animated further.
import { W, H, E, prog, clamp, lerp, spring, rng, mix, alpha, onColor, tracks, sample, wobble, contrast } from './core.js';
import { Node } from './node.js';

const NS = 'http://www.w3.org/2000/svg';
const el = (n, a = {}, p) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); p?.append(e); return e; };
const ICONS = {
  up: 'M12 19V5M6 11l6-6 6 6', right: 'M5 12h14M13 6l6 6-6 6', check: 'M5 12.5l4.5 4.5L19 7.5', plus: 'M12 5v14M5 12h14', x: 'M6 6l12 12M18 6L6 18',
  clock: 'M12 7v5l3.5 2M12 21a9 9 0 100-18 9 9 0 000 18z', globe: 'M12 21a9 9 0 100-18 9 9 0 000 18zM3 12h18M12 3c3 3 3.6 6 3.6 9s-.6 6-3.6 9c-3-3-3.6-6-3.6-9S9 6 12 3z',
  bolt: 'M13 3L5 13.5h6L10 21l8-10.5h-6L13 3z', search: 'M11 18a7 7 0 100-14 7 7 0 000 14zM20 20l-4-4', lock: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 017 0v3', chart: 'M5 20V11M12 20V4M19 20v-6', play: 'M8 5l11 7-11 7z', spark: 'M12 3l1.9 6.1L20 11l-6.1 1.9L12 19l-1.9-6.1L4 11l6.1-1.9z', mail: 'M4 6h16v12H4zM4 7l8 6 8-6', terminal: 'M5 7l5 5-5 5M12 18h7', branch: 'M7 4v11M7 20a2.5 2.5 0 100-5 2.5 2.5 0 000 5zM17 9a2.5 2.5 0 100-5 2.5 2.5 0 000 5zM17 9c0 5-10 2-10 6',
};
export const icon = (n, size = 24, color = 'currentColor', w = 2) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"><path d="${ICONS[n] || n}"/></svg>`;
const shadow = (c, k = 1) => `0 ${2 * k}px ${6 * k}px ${alpha(c, .06)}, 0 ${18 * k}px ${44 * k}px ${alpha(c, .13)}`;

export const fx = {
  // ===================================================== BACKGROUNDS
  // Living halftone: a faint grid with clusters of dots that switch on and off
  dotMatrix({ color = this.ink, density = .32, pitch = 11, dot = 2.5, opacity = .95, grid = .1, period = 1.5, mask } = {}) {
    const c = document.createElement('canvas'); c.width = W; c.height = H; c.style.cssText = 'position:absolute;inset:60px;width:1920px;height:1080px'; if (mask) c.style.maskImage = c.style.webkitMaskImage = mask; this.bgEl.append(c);
    const x = c.getContext('2d'), n = 5, cell = pitch * n, cols = Math.ceil(W / cell), rows = Math.ceil(H / cell), col = alpha(color, 1);
    const stamps = ['1111111111111111111111111', '0111010001100011000101110', '0010000100111110010000100', '1010101010101010101010101', '0111111111111111111101110', '0010001110111110111000100', '1100011000000000001100011'];
    const base = document.createElement('canvas'); base.width = W; base.height = H; const g = base.getContext('2d'); g.fillStyle = alpha(color, grid); for (let i = 0; i < W / pitch; i++) for (let j = 0; j < H / pitch; j++) g.fillRect(i * pitch + 4, j * pitch + 4, dot * .7, dot * .7);
    const h = (a, b, e) => { let v = Math.imul(a * 374761393 + b * 668265263 + e * 1274126177 + 97, 1103515245); v ^= v >>> 13; v = Math.imul(v, 1597334677); return ((v ^ (v >>> 16)) >>> 0) / 4294967296; };
    return this.on(t => {
      x.clearRect(0, 0, W, H); x.drawImage(base, 0, 0); x.fillStyle = col; const T = t + this.from + 50;
      for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
        const u = T / period + h(i, j, 1), e = Math.floor(u), k = u - e, on = h(i, j, e) < density; if (!on) continue;
        x.globalAlpha = opacity * Math.min(1, k * 7, (1 - k) * 7) * (.45 + .55 * h(i, j, e + 9)); const m = stamps[Math.floor(h(j, i, e + 3) * stamps.length)];
        for (let q = 0; q < 25; q++) if (m[q] === '1') x.fillRect(i * cell + (q % 5) * pitch + 4, j * cell + ((q / 5) | 0) * pitch + 4, dot, dot);
      } x.globalAlpha = 1;
    });
  },
  dotGrid({ color = this.ink, gap = 64, size = 3, opacity = .16 } = {}) { const e = document.createElement('div'); e.style.cssText = `position:absolute;inset:0;background:radial-gradient(circle,${alpha(color, opacity)} ${size / 2}px,transparent ${size / 2 + .6}px) 0 0/${gap}px ${gap}px`; this.bgEl.append(e); return this.on(t => (e.style.backgroundPosition = `${t * -5}px ${t * -5}px`)); },
  lines({ color = this.ink, gap = 120, opacity = .07 } = {}) { const e = document.createElement('div'); e.style.cssText = `position:absolute;inset:0;background:linear-gradient(90deg,${alpha(color, opacity)} 1px,transparent 1px) 0 0/${gap}px ${gap}px,linear-gradient(${alpha(color, opacity)} 1px,transparent 1px) 0 0/${gap}px ${gap}px`; this.bgEl.append(e); return this; },
  // Soft drifting light. colors default to brand tints
  glow({ colors = [this.accent, this.accent2], opacity = .35, size = 1100, blur = 120, speed = .5 } = {}) {
    colors.forEach((c, i) => { const e = document.createElement('div'); e.style.cssText = `position:absolute;left:0;top:0;width:${size}px;height:${size}px;margin:${-size / 2}px;border-radius:50%;background:radial-gradient(circle,${alpha(c, opacity)},${alpha(c, 0)} 68%);filter:blur(${blur / 4}px)`; this.bgEl.append(e); this.on(t => { const T = (t + this.from) * speed; e.style.transform = `translate(${W * (.5 + .36 * Math.sin(T * .9 + i * 2.4))}px,${H * (.55 + .34 * Math.cos(T * .7 + i * 1.9))}px)`; }); }); return this;
  },
  // Big translucent discs, good behind an end logo
  discs({ color = this.dark ? '#ffffff' : '#ffffff', opacity = .5 } = {}) { [[.3, .35, 460], [.78, .62, 400], [.3, .3, 210], [.8, .6, 170]].forEach(([x, y, r], i) => { const e = document.createElement('div'); e.style.cssText = `position:absolute;left:0;top:0;width:${r * 2}px;height:${r * 2}px;margin:${-r}px;border-radius:50%;background:${alpha(color, opacity)};filter:blur(9px)`; this.bgEl.append(e); this.on(t => { e.style.transform = `translate(${W * x + 40 * wobble(t, i)}px,${H * y + 34 * wobble(t, i + 4)}px) scale(${.7 + .3 * E('outExpo')(prog(t, i * .06, 1.2))})`; }); }); return this; },
  grain({ opacity = .06 } = {}) { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), d = x.createImageData(256, 256), r = rng(4); for (let i = 0; i < d.data.length; i += 4) { d.data[i] = d.data[i + 1] = d.data[i + 2] = r() * 255; d.data[i + 3] = 255; } x.putImageData(d, 0, 0); const e = document.createElement('div'); e.style.cssText = `position:absolute;inset:0;z-index:50;pointer-events:none;mix-blend-mode:overlay;opacity:${opacity * 4};background:url(${c.toDataURL()})`; this.el.append(e); return this.on(t => { const k = Math.floor((t + this.from) * 15); e.style.backgroundPosition = `${(k * 97) % 256}px ${(k * 61) % 256}px`; }); },

  // ===================================================== PHOTO / VIDEO
  // Full-bleed still with a slow move and a dark grade so white type reads
  photo(src, { dim = .5, from = { s: 1.12 }, to = { s: 1.02 }, sat = .85, tint, pos = '50% 50%', layer } = {}) {
    const n = this.img(src, { width: W + 'px', height: H + 'px' }, { layer: layer || this.bgEl, x: W / 2 + 60, y: H / 2 + 60 }); n.img.style.objectPosition = pos; n.fx = `saturate(${sat})`;
    const v = document.createElement('div'); v.style.cssText = `position:absolute;inset:0;background:${tint ? alpha(tint, dim) : `rgba(10,10,12,${dim})`}`; n.el.append(v);
    const tr = tracks([[0, from], [this.dur, to]], 'linear'); n.mod((t, st) => { for (const k in tr) st[k] = (k === 'x' || k === 'y' ? st[k] : 0) + sample(tr[k], t); }); return n;
  },
  // Real footage: first run  node scripts/fetch.mjs clip <video> <name>  to extract frames
  clip(dir, { fps = 30, start = 0, rate = 1, dim = .35, count } = {}) {
    const c = document.createElement('canvas'); c.width = W; c.height = H; c.style.cssText = 'position:absolute;inset:60px;width:1920px;height:1080px'; this.bgEl.append(c); const x = c.getContext('2d'), store = new Map(); let last = -1, meta = { count };
    this.waits.push(fetch(this.asset(dir + '/clip.json')).then(r => r.json()).then(m => (meta = m)));
    const get = i => { if (!store.has(i)) { store.set(i, fetch(this.asset(`${dir}/${String(i + 1).padStart(4, '0')}.jpg`)).then(r => r.blob()).then(createImageBitmap)); if (store.size > 14) store.delete(store.keys().next().value); } return store.get(i); };
    return this.on(async t => { const i = Math.min(meta.count - 1, Math.max(0, Math.floor((start + t * rate) * (meta.fps || fps)))); if (i === last) return; const b = await get(i); last = i; const k = Math.max(W / b.width, H / b.height); x.drawImage(b, (W - b.width * k) / 2, (H - b.height * k) / 2, b.width * k, b.height * k); x.fillStyle = `rgba(10,10,12,${dim})`; x.fillRect(0, 0, W, H); });
  },
  // Subject with its background removed. Add type BEFORE calling this so it passes behind the person or product.
  cutout(src, { x = 960, y = 1080, h = 900, at = 0, ...o } = {}) { const n = this.img(src, { height: h + 'px', overflow: 'visible' }, { x, y, ay: 1, ...o }); n.img.style.width = 'auto'; n.img.style.objectFit = 'contain'; return n.mod((t, st) => { const q = 1 - E('outExpo')(prog(t, at, .8)); st.s *= 1 + .12 * q; st.y += 60 * q; st.blur += 8 * q; }); },
  // Survey lines crossing the frame, meeting at a translucent label bar
  crosshair(label, { x = 760, y = 480, w = 760, h = 144, at = 0, size = 64, color = '#fff', ico, sound = 'tick' } = {}) {
    if (sound) this.cue(at, sound); const g = this.group({ x, y }), L = (css, st) => this.div('', { background: alpha(color, .45), ...css }, { parent: g, x: 0, y: 0, ...st });
    const grow = (n, k) => n.mod((t, st) => { st[k] *= E('outExpo')(prog(t, at, .8)); });
    [-h / 2, h / 2].forEach(Y => grow(L({ width: W * 2 + 'px', height: '1.5px' }, { y: Y }), 'sx')); [-w / 2, w / 2].forEach(X => grow(L({ width: '1.5px', height: H * 2 + 'px' }, { x: X }), 'sy'));
    const bar = this.div('', { width: w + 'px', height: h + 'px', background: alpha(color, .2), backdropFilter: 'blur(6px)' }, { parent: g, x: 0, y: 0 }).mod((t, st) => { st.sx *= E('outExpo')(prog(t, at, .55)); });
    [[-1, -1], [1, 1], [1, -1], [-1, 1]].slice(0, 2).forEach(([a, b], i) => this.div(icon('plus', 30, color, 2.4), {}, { parent: g, x: a * w / 2, y: b * h / 2 }).pop(at + .1 + i * .08));
    const row = this.div(`<div style="display:flex;gap:22px;align-items:center;white-space:pre;font:500 ${size}px var(--display);letter-spacing:-.02em;color:${color}">${ico ? icon(ico, size * .9, color, 1.8) : ''}<span>${label}</span></div>`, {}, { parent: g, x: 0, y: 0 }).rise(at + .08, { y: 30 }); return Object.assign(g, { bar, row, bw: w, bh: h });
  },

  // ===================================================== CARDS, CHIPS, ICONS
  card(html, { w = 420, h, pad = 32, radius = 28, bg = this.surface, color = this.dark ? '#fff' : '#0d0d0f', border, css = {}, ...st } = {}) { return this.div(html, { width: w + 'px', ...(h ? { height: h + 'px' } : {}), padding: pad + 'px', borderRadius: radius + 'px', background: bg, color, border: border || `1px solid ${this.line}`, boxShadow: shadow('#000'), fontFamily: 'var(--body)', overflow: 'hidden', ...css }, st); },
  chip(label, { size = 40, bg = this.accent, color, ico, img, radius = 16, pad, css = {}, ...st } = {}) { color ||= onColor(bg); return this.div(`<div style="display:flex;align-items:center;gap:${size * .35}px;white-space:pre">${img ? `<img src="${this.asset(img)}" style="height:${size * 1.1}px">` : ''}${ico ? icon(ico, size, color, 2.2) : ''}<span>${label}</span></div>`, { padding: pad || `${size * .32}px ${size * .8}px`, borderRadius: radius + 'px', background: bg, color, font: `500 ${size}px/1.2 var(--display)`, letterSpacing: '-.015em', boxShadow: `0 14px 40px ${alpha(bg, this.dark ? .35 : .3)}`, ...css }, st); },
  // Round badge holding a logo or photo, with a coloured halo
  badge(src, { d = 150, halo = this.accent, ring = 3, fit = .56, bg = '#fff', cover = false, glow = 1, ...st } = {}) { return this.div(`<img src="${this.asset(src)}" style="width:${cover ? 100 : fit * 100}%;height:${cover ? 100 : fit * 100}%;object-fit:${cover ? 'cover' : 'contain'}">`, { width: d + 'px', height: d + 'px', borderRadius: '50%', background: bg, display: 'grid', placeItems: 'center', overflow: 'hidden', border: `${ring}px solid ${halo}`, boxShadow: `0 0 ${d * .35 * glow}px ${alpha(halo, .42 * glow)}, 0 ${d * .1}px ${d * .3}px ${alpha(halo, .3 * glow)}` }, st); },
  tile(src, { d = 130, radius = .24, halo = this.accent, bg = '#fff', fit = .58, ...st } = {}) { return this.div(`<img src="${this.asset(src)}" style="width:${fit * 100}%;height:${fit * 100}%;object-fit:contain">`, { width: d + 'px', height: d + 'px', borderRadius: d * radius + 'px', background: bg, display: 'grid', placeItems: 'center', border: `2px solid ${alpha(halo, .8)}`, boxShadow: `0 14px 34px rgba(0,0,0,.16)` }, st); },
  toast(title, body, { ico = 'check', w = 760, at = 0, sound = 'ding', ...st } = {}) { if (sound) this.cue(at, sound); return this.card(`<div style="display:flex;gap:26px;align-items:center"><div style="flex:none;width:88px;height:88px;border-radius:18px;background:${this.accent};display:grid;place-items:center">${icon(ico, 50, onColor(this.accent), 2.6)}</div><div style="font:600 40px/1.2 var(--display);letter-spacing:-.015em">${title}<div style="font:400 30px/1.35 var(--body);opacity:.6;letter-spacing:0">${body || ''}</div></div></div>`, { w, pad: 24, radius: 26, ...st }).rise(at, { y: -90, blur: 6, dur: .8 }); },

  // ===================================================== CURSORS AND SELECTION
  // kind: arrow | hand. label turns it into a named multiplayer cursor. path: [[t, x, y, ease?], ...] clicks: [t, ...]
  cursor({ kind = 'arrow', label, color, size = 74, path = [[0, 960, 540]], clicks = [], tilt = 0, sound = 'click', z = 40, parent } = {}) {
    const c = color || (label ? this.accent : '#0b0b0c');
    const svg = kind === 'hand'
      ? `<svg width="${size}" height="${size * 1.13}" viewBox="0 0 32 36"><path d="M11 19V5.5a2.5 2.5 0 015 0V14a2.3 2.3 0 014.4-.5 2.3 2.3 0 014.3.9 2.2 2.2 0 013.8 1.5V23c0 6-3.4 10-9.5 10-4.6 0-7-2-9-5.4L5.4 21.2c-1.6-2.6 1.6-4.6 3.4-2.7z" fill="#fff" stroke="#0b0b0c" stroke-width="1.7" stroke-linejoin="round"/><path d="M16.2 21v6M20 21v6M23.8 21v6" stroke="#0b0b0c" stroke-width="1.4" stroke-linecap="round"/></svg>`
      : `<svg width="${size}" height="${size * 1.2}" viewBox="0 0 24 29"><path d="M3 2v20l5.2-4.8L11.6 25l3.6-1.6-3.4-7.6 7.2-.2z" fill="${c}" stroke="#fff" stroke-width="1.7" stroke-linejoin="round"/></svg>`;
    const tag = label ? `<div style="position:absolute;left:${size * .62}px;top:${size * .86}px;padding:${size * .13}px ${size * .32}px;border-radius:99px;background:${c};color:${onColor(c)};border:2px solid #fff;font:500 ${size * .42}px/1.25 var(--display);white-space:pre;box-shadow:0 8px 22px rgba(0,0,0,.2)">${label}</div>` : '';
    const tipX = kind === 'hand' ? .42 : .12, tipY = kind === 'hand' ? .09 : .07;
    const n = this.div(svg + tag, { width: size + 'px', zIndex: z, filter: '' }, { ax: tipX, ay: tipY, r: tilt, parent }); n.fx = 'drop-shadow(0 10px 14px rgba(0,0,0,.24))';
    const tx = tracks(path.map(([t, x, , e]) => [t, { x }, e || 'inOutQuint'])), ty = tracks(path.map(([t, , y, e]) => [t, { y }, e || 'inOut'])); // x and y use different eases, so moves arc like a real hand
    n.mod((t, st) => { st.x = sample(tx.x, t); st.y = sample(ty.y, t); const v = (sample(tx.x, t + .03) - sample(tx.x, t - .03)) / 60; st.r += clamp(v * 9, -16, 16); });
    clicks.forEach(t => { n.press(t, .2); if (sound) this.cue(t, sound); }); return n;
  },
  ripple(at, x, y, { color = this.accent, d = 220, parent } = {}) { return this.div('', { width: d + 'px', height: d + 'px', borderRadius: '50%', border: `5px solid ${color}` }, { x, y, parent }).mod((t, st) => { const p = prog(t, at, .55); st.s = lerp(.1, 1, E('outExpo')(p)); st.o = p <= 0 || p >= 1 ? 0 : 1 - p; }); },
  // Design-tool frame that hugs any text or node, following it as it changes. handles: square | round | ticks
  select(target, { pad = 40, padY, handles = 'square', color = this.accent, fill, at = 0, size = 16, line = 2.5, until = 1e9, parent } = {}) {
    const g = this.group({ x: 0, y: 0, parent }); padY ??= pad * .7; const s = el('svg', { width: 1, height: 1 }, g.el), box = handles === 'ticks' ? null : el('rect', { fill: fill || 'none', stroke: color, 'stroke-width': line }, s);
    const hs = [0, 1, 2, 3].map(() => handles === 'round' ? el('circle', { r: size / 2, fill: '#fff', stroke: color, 'stroke-width': line }, s) : el('rect', { width: size, height: size, fill: handles === 'ticks' ? color : '#fff', stroke: handles === 'ticks' ? 'none' : color, 'stroke-width': line }, s));
    return g.tick(t => { const b = target.bounds(t), k = spring(t - at, 2.2, .62), px = pad * lerp(2.4, 1, k), py = padY * lerp(2.4, 1, k), x = b.x - px, y = b.y - py, w = b.w + px * 2, h = b.h + py * 2; g.el.style.opacity = t > until ? 0 : prog(t, at, .12);
      if (box) for (const [a, v] of [['x', x], ['y', y], ['width', Math.max(0, w)], ['height', Math.max(0, h)]]) box.setAttribute(a, v);
      hs.forEach((q, i) => { const X = x + (i % 2) * w, Y = y + (i > 1) * h; if (handles === 'round') { q.setAttribute('cx', X); q.setAttribute('cy', Y); } else { q.setAttribute('x', X - size / 2); q.setAttribute('y', Y - size / 2); } }); });
  },

  // ===================================================== PRODUCT UI
  // Real browser window showing a real screenshot. scroll: [[t, px], ...]
  browser(src, { w = 1200, h = 760, url, scroll, bar = 54, radius = 20, dark = this.dark, ...st } = {}) {
    const n = this.div(`<div style="height:${bar}px;display:flex;align-items:center;gap:10px;padding:0 20px;background:${dark ? '#202126' : '#f1f1f3'};border-bottom:1px solid ${dark ? '#ffffff14' : '#0000000f'}">${['#ff5f57', '#febc2e', '#28c840'].map(c => `<i style="width:13px;height:13px;border-radius:50%;background:${c}"></i>`).join('')}${url ? `<div style="margin:0 auto;padding:6px 26px;border-radius:9px;background:${dark ? '#2c2d33' : '#fff'};color:${dark ? '#c9cad1' : '#55565c'};font:500 18px var(--body)">${url}</div><i style="width:59px"></i>` : ''}</div><div style="height:${h - bar}px;overflow:hidden"><img src="${this.asset(src)}" style="width:100%;display:block"></div>`, { width: w + 'px', height: h + 'px', borderRadius: radius + 'px', overflow: 'hidden', background: dark ? '#151619' : '#fff', boxShadow: `0 0 0 1px ${dark ? '#ffffff1f' : '#0000001a'}, 0 50px 110px rgba(0,0,0,${dark ? .6 : .24})` }, st);
    const im = n.el.querySelector('img'); this.waits.push(im.decode().catch(() => { throw new Error('Screenshot failed to load: ' + src); }));
    if (scroll) { const tr = tracks(scroll.map(([t, y, e]) => [t, { y }, e || 'inOutQuint'])); n.tick(t => (im.style.transform = `translateY(${-sample(tr.y, t)}px)`)); } return n;
  },
  // 3D stage for tilted screens: put nodes inside with { parent: s.tilt3d({...}) }
  tilt3d({ rx = 18, ry = -22, r = 4, persp = 2200, ...st } = {}) { const g = this.group(st); g.el.style.transformStyle = 'preserve-3d'; const p = document.createElement('div'); p.style.cssText = `position:absolute;left:0;top:0;width:${W}px;height:${H}px;perspective:${persp}px;perspective-origin:50% 50%`; g.el.replaceWith(p); p.append(g.el); Object.assign(g.base, { rx, ry, r }); return g; },
  // Input that types its prompt then gets sent
  prompt(str, { w = 1240, h = 156, size = 58, at = 0, cps = 20, send, ...st } = {}) {
    const g = this.group({ x: 960, y: 540, ...st }), box = this.div('', { width: w + 'px', height: h + 'px', borderRadius: h * .24 + 'px', background: this.surface, border: `1px solid ${this.line}`, boxShadow: shadow('#000', 1.3) }, { parent: g, x: 0, y: 0 }); g.pop(at, { from: .82, f: 2.2, z: .7 });
    const tx = this.text(str, { by: 'char', x: -w / 2 + h * .36, y: 0, size, align: 'left', max: w - h * 1.4, parent: g, color: this.dark ? '#fff' : '#0d0d0f' }).type({ at: at + .25, cps, caret: true, hide: send });
    const end = tx.typedAt, go = send ?? end + .3, btn = this.div(icon('up', h * .32, onColor(this.accent), 2.6), { width: h * .54 + 'px', height: h * .54 + 'px', borderRadius: h * .15 + 'px', background: this.accent, display: 'grid', placeItems: 'center' }, { parent: g, x: w / 2 - h * .46, y: 0 }).pop(at + .1).mod((t, st) => { st.o *= t < end ? .45 : 1; }).press(go, .22); this.cue(go, 'click');
    return Object.assign(g, { box, tx, btn, end, sent: go });
  },
  // Grid of options, one of which gets chosen by a hand cursor
  choices(title, items, { x = 960, y = 540, w = 1720, cols = 2, h = 220, gap = 60, size = 92, pick = 0, at = 0, click = at + 1.2, titleSize = 84 } = {}) {
    const g = this.group({ x, y }), rows = Math.ceil(items.length / cols), cw = (w - gap * (cols - 1)) / cols, top = -(rows * h + (rows - 1) * gap * .8) / 2 + 70;
    const head = this.text(title, { x: -w / 2 + 10, y: top - titleSize * 1.25, size: titleSize, align: 'left', max: w, parent: g }).in('rise', { at, stagger: .04 });
    const cards = items.map((it, i) => { const X = -w / 2 + cw / 2 + (i % cols) * (cw + gap), Y = top + h / 2 + Math.floor(i / cols) * (h + gap * .8); const n = this.div(it, { width: cw + 'px', height: h + 'px', borderRadius: '44px', display: 'grid', placeItems: 'center', background: this.surface, border: `1px solid ${this.line}`, color: this.dark ? '#fff' : '#0d0d0f', font: `500 ${size}px var(--display)`, letterSpacing: '-.025em', boxShadow: shadow('#000', .8) }, { parent: g, x: X, y: Y }).mod((t, st) => { const k = spring(t - at - .06 - i * .07, 2.1, .72); st.y += 420 * (1 - k); st.o *= prog(t, at + i * .07, .15); }); if (i === pick) { n.press(click, .07); n.tick(t => { const p = prog(t, click, .16); n.el.style.background = mix(this.surface, this.accent, p * .9); n.el.style.color = p > .5 ? onColor(this.accent) : ''; }); } this.cue(at + .06 + i * .07, 'pop', { gain: .45 }); return n; });
    const P = cards[pick].base, cur = this.cursor({ kind: 'hand', size: 170, tilt: -14, parent: g, path: [[at + .1, P.x + cw * .75, P.y + 720], [click - .12, P.x + cw * .28, P.y + h * .2, 'outQuint'], [this.dur, P.x + cw * .27, P.y + h * .22]], clicks: [click] }); return Object.assign(g, { head, cards, cur });
  },
  // Range slider dragged by a hand. fmt formats the number
  slider(title, { from = 0, to = 100, start = from, min = from, fmt = v => Math.round(v), x = 960, y = 540, w = 1640, tags = [], at = 0, drag = at + .5, dur = 1, fill = .7, size = 88 } = {}) {
    const g = this.group({ x, y }), track = this.div('', { width: w + 'px', height: '16px', borderRadius: '9px', background: this.dark ? '#ffffff2a' : alpha(this.ink, .18) }, { parent: g, x: 0, y: 40 }), p0 = .12, pos = t => lerp(p0, fill, E('inOutQuint')(prog(t, drag, dur))), X = p => -w / 2 + w * p;
    this.text(title, { y: -190, x: 0, size, parent: g }).in('rise', { at, stagger: .05 });
    const bar = this.div('', { width: w + 'px', height: '16px', borderRadius: '9px', background: this.accent }, { parent: g, ax: 0, x: -w / 2, y: 40 }).mod((t, st) => { st.sx = Math.max(.001, pos(t) * prog(t, at, .3)); });
    const knob = this.div('', { width: '66px', height: '66px', borderRadius: '50%', background: '#fff', border: `6px solid ${this.accent}`, boxShadow: '0 8px 22px rgba(0,0,0,.18)' }, { parent: g, y: 40 }).mod((t, st) => { st.x = X(pos(t)); }).pop(at + .1);
    const num = this.div('', { font: `600 58px var(--display)`, color: this.ink, letterSpacing: '-.02em', whiteSpace: 'pre', fontVariantNumeric: 'tabular-nums' }, { parent: g, y: -48 }).mod((t, st) => { st.x = X(pos(t)); }).fade(at + .15); num.tick(t => { const s = String(fmt(lerp(start, to, E('inOutQuint')(prog(t, drag, dur))))); if (num.el.textContent !== s) num.el.textContent = s; });
    const chips = []; tags.forEach((tg, i) => chips.push(this.chip(tg, { parent: g, size: 48, bg: this.surface, color: this.dark ? '#fff' : '#0d0d0f', radius: 26, css: { border: `1px solid ${this.line}`, boxShadow: shadow('#000', .5) }, x: 0, y: 190 }).pop(at + .2 + i * .07))); this.waits.push(Promise.resolve().then(() => { const ws = chips.map(c => c.measure()[0]), tot = ws.reduce((a, b) => a + b + 28, -28); let c = -tot / 2; chips.forEach((n, i) => { n.base.x = c + ws[i] / 2; c += ws[i] + 28; }); }));
    this.cue(drag, 'slide'); const cur = this.cursor({ kind: 'hand', size: 120, parent: g, path: [[at, w * .2, 700], [drag - .08, X(p0) + 6, 54, 'outQuint'], [drag, X(p0) + 6, 54]] }); cur.mod((t, st) => { if (t >= drag) { st.x = X(pos(t)) + 6; st.y = 54; } }); return Object.assign(g, { track, bar, knob, num, chips, cur });
  },
  // Big number that rolls up
  count(to, { from = 0, at = 0, dur = 1.4, fmt = v => Math.round(v).toLocaleString('en-US'), size = 340, weight = 600, color = this.ink, sound = 'riser', ...st } = {}) { const n = this.div('', { font: `${weight} ${size}px/1 var(--display)`, letterSpacing: '-.045em', color, whiteSpace: 'pre', fontVariantNumeric: 'tabular-nums' }, st).settle(at, { from: 1.25, blur: 14 }); if (sound) this.cue(at, sound, { len: dur }); this.cue(at + dur, 'impact', { gain: .6 }); return n.tick(t => { const s = fmt(lerp(from, to, E('outExpo')(prog(t, at, dur)))); if (n.el.textContent !== s) n.el.textContent = s; n.el.style.fontVariantNumeric = t < at + dur * .75 ? 'tabular-nums' : 'normal'; }); },
  bars(data, { w = 1100, h = 480, at = 0, stagger = .09, hi = data.length - 1, gap = .35, labels, ...st } = {}) { const g = this.group(st), m = Math.max(...data), bw = w / (data.length + (data.length - 1) * gap); data.forEach((v, i) => { const X = -w / 2 + bw / 2 + i * bw * (1 + gap), hh = h * v / m; this.div('', { width: bw + 'px', height: hh + 'px', borderRadius: `${Math.min(18, bw * .2)}px ${Math.min(18, bw * .2)}px 0 0`, background: i === hi ? this.accent : alpha(this.ink, .16) }, { parent: g, x: X, y: h / 2, ay: 1 }).mod((t, s) => { s.sy = Math.max(.001, spring(t - at - i * stagger, 1.9, .68)); }); if (labels?.[i]) this.div(labels[i], { font: '500 28px var(--body)', color: this.muted, whiteSpace: 'pre' }, { parent: g, x: X, y: h / 2 + 34 }).fade(at + i * stagger); this.cue(at + i * stagger, 'pop', { gain: .35, pitch: 1 + i * .06 }); }); return g; },
  // Stroke that draws itself. d is an SVG path in stage coordinates
  draw(d, { color = this.ink, width = 5, at = 0, dur = .9, e = 'inOutQuint', dash, arrow, parent, undo } = {}) { const g = this.group({ x: 0, y: 0, parent }), s = el('svg', { width: 1, height: 1 }, g.el), p = el('path', { d, fill: 'none', stroke: color, 'stroke-width': width, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, s), len = p.getTotalLength(), head = arrow && el('path', { d: 'M-22 -13L4 0L-22 13z', fill: color }, s); p.style.strokeDasharray = `${len} ${len + 10}`; g.path = p; g.len = len; return g.tick(t => { const k = E(e)(prog(t, at, dur)) - (undo != null ? E(e)(prog(t, undo, dur)) : 0); p.style.strokeDashoffset = len * (1 - k); p.style.opacity = k > .001 ? 1 : 0; if (head) { const a = p.getPointAtLength(len * k), b = p.getPointAtLength(Math.max(0, len * k - 4)); head.setAttribute('transform', `translate(${a.x},${a.y}) rotate(${Math.atan2(a.y - b.y, a.x - b.x) * 57.3})`); head.style.opacity = k > .02 ? 1 : 0; } }); },
  // A hub with curved wires to satellites. nodes: [{x,y,node}] positions relative to hub; build the satellites yourself
  wires(hub, targets, { color = this.ink, width = 3.5, at = 0, stagger = .1, pulse = true } = {}) { return targets.map((n, i) => { const a = hub.base, b = n.base, dx = b.x - a.x, dy = b.y - a.y, h = Math.abs(dx) > Math.abs(dy), d = h ? `M${a.x} ${a.y}C${a.x + dx * .5} ${a.y} ${a.x + dx * .5} ${b.y} ${b.x} ${b.y}` : `M${a.x} ${a.y}C${a.x} ${a.y + dy * .5} ${b.x} ${a.y + dy * .5} ${b.x} ${b.y}`, w = this.draw(d, { color, width, at: at + i * stagger, dur: .7 }); w.el.style.zIndex = -1; if (pulse) { const dot = el('circle', { r: width * 2.2, fill: this.accent }, w.el.firstChild); w.tick(t => { const u = ((t - at - i * .3) / 1.2) % 1, on = t > at + i * stagger + .7 && u >= 0; const q = w.path.getPointAtLength(w.len * E('inOut')(Math.max(0, u))); dot.setAttribute('cx', q.x); dot.setAttribute('cy', q.y); dot.style.opacity = on ? Math.sin(u * Math.PI) : 0; }); } return w; }); },
  // Things circling a centre. collapse pulls them all in before a cut
  orbit(nodes, { x = 960, y = 540, rx = 560, ry = 400, at = 0, speed = .32, spin = 1.6, spokes = true, collapse, depth = .25, color = this.ink, parent } = {}) {
    const g = this.group({ x: 0, y: 0, parent }), s = el('svg', { width: 1, height: 1 }, g.el); g.el.style.zIndex = 0; this.cue(at, 'whoosh'); if (collapse) this.cue(collapse, 'whoosh');
    nodes.forEach((n, i) => { const l = spokes && el('line', { stroke: alpha(color, .35), 'stroke-width': 2 }, s); n.el.style.zIndex = 2; n.mod((t, st) => { const k = spring(t - at - i * .025, 1.5, .74), c = collapse != null ? E('inQuint')(prog(t, collapse, .45)) : 0, a = i / nodes.length * Math.PI * 2 - Math.PI / 2 + t * speed - spin * (1 - E('outQuint')(prog(t, at, 1.3))) + c * 1.4, q = k * (1 - c); st.x = x + Math.cos(a) * rx * q; st.y = y + Math.sin(a) * ry * q; st.s *= (1 + depth * Math.sin(a)) * lerp(.3, 1, clamp(q)); st.o *= prog(t, at, .12); if (l) { l.setAttribute('x1', x); l.setAttribute('y1', y); l.setAttribute('x2', st.x); l.setAttribute('y2', st.y); l.style.opacity = clamp(q) * prog(t, at + .3, .4); } }); }); return g;
  },
  // Cards streaming along a diagonal, then parting. Pass Nodes
  rail(nodes, { x = 960, y = 540, dx = 170, dy = 190, at = 0, speed = 90, from = 1500, angle = 1, parent } = {}) { this.cue(at, 'whoosh'); const m = (nodes.length - 1) / 2; nodes.forEach((n, i) => n.mod((t, st) => { const k = E('outExpo')(prog(t, at, 1.1)), o = (i - m), sl = from * (1 - k) - speed * Math.max(0, t - at); st.x = x + o * dx * k + sl * dx / Math.hypot(dx, dy); st.y = y + (o * dy * k + sl * dy / Math.hypot(dx, dy)) * angle; st.o *= prog(t, at, .1); st.r += Math.sin(i * 2.3) * 3; })); return nodes; },
  // Flat stack that fans out like a hand of cards
  fan(nodes, { x = 960, y = 700, spread = 13, radius = 1300, at = 0, sound = 'swipe' } = {}) { if (sound) this.cue(at, sound); const m = (nodes.length - 1) / 2; nodes.forEach((n, i) => n.mod((t, st) => { const k = spring(t - at - i * .03, 1.7, .66), a = (i - m) * spread * k * Math.PI / 180; st.x = x + Math.sin(a) * radius; st.y = y + radius - Math.cos(a) * radius + 700 * (1 - spring(t - at, 2, .8)); st.r += a * 57.3; })); return nodes; },
  // Endless row of logos or cards
  marquee(nodes, { y = 540, gap = 60, speed = 260, at = 0 } = {}) { this.waits.push(Promise.resolve().then(() => { const ws = nodes.map(n => n.measure()[0] + gap), tot = ws.reduce((a, b) => a + b, 0); let c = 0; nodes.forEach((n, i) => { const o = c + ws[i] / 2; c += ws[i]; n.mod((t, st) => { const e = 1 - E('outExpo')(prog(t, at, 1)); st.x = ((o - speed * t + e * 900) % tot + tot) % tot - (tot - W) / 2; st.y = y; }); }); })); return nodes; },

  // ===================================================== CODE AND GLYPHS
  // Real code that writes itself. focus: blur everything (for use behind type)
  code(src, { x = 120, y = 80, size = 34, at = 0, cps = 90, color = this.ink, blur = 0, opacity = 1, scroll = 0, leading = 1.6, keys = [], sound } = {}) {
    const n = this.div('', { font: `500 ${size}px/${leading} var(--mono)`, color, whiteSpace: 'pre' }, { x, y, ax: 0, ay: 0, blur, o: opacity }), esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;'), hi = l => esc(l).replace(/("[^"]*"|'[^']*'|`[^`]*`)|(\/\/.*|#\s.*)|\b(const|let|import|from|export|await|async|return|function|new|class|def|if|for|in|select|create|insert|into|where)\b/g, (m, a, b, c) => a ? `<span style="color:${this.accent}">${m}</span>` : b ? `<span style="opacity:.45">${m}</span>` : `<span style="font-weight:700">${m}</span>`), lines = src.split('\n'); let tot = 0; const st0 = lines.map(l => { const a = tot; tot += l.length + 3; return a; }); if (sound) this.cue(at, sound, { len: tot / cps });
    let last = -1; n.mod((t, st) => { st.y -= scroll * Math.max(0, t - at); }); n.typedAt = at + tot / cps; return n.tick(t => { const c = Math.floor((t - at) * cps); if (c === last) return; last = c; n.el.innerHTML = lines.map((l, i) => { const k = c - st0[i]; return k <= 0 ? '' : k >= l.length ? hi(l) : esc(l.slice(0, k)) + `<span style="background:${this.accent}">&nbsp;</span>`; }).join('\n'); });
  },
  // Punctuation marching along an arc over the headline
  glyphArc({ glyphs = ['<', '(', '[', '>', '?', ')', ']', '{', '/', ';'], n = 13, rx = 900, ry = 640, y = 860, size = 52, speed = .5, at = 0 } = {}) { const r = rng(9); Array.from({ length: n }, (_, i) => { const e = this.div(glyphs[i % glyphs.length].replace('<', '&lt;'), { font: `600 ${size}px var(--display)`, color: i % 4 === 3 ? this.accent : this.ink }, {}); e.fx = 'drop-shadow(16px 18px 5px rgba(0,0,0,.13))'; let last = -1; e.mod((t, st) => { const u = ((i / n + (t - at) * speed / n * 1.6) % 1 + 1) % 1, a = Math.PI * (1.12 - 1.24 * u); st.x = 960 - Math.cos(a) * -rx; st.y = y - Math.sin(a) * ry; st.o = Math.min(1, u * 9, (1 - u) * 9) * prog(t, at, .3); st.s = 1; }); e.tick(t => { const k = Math.floor(t * 5 + i * .7); if (k !== last) { last = k; const q = rng(k * 31 + i)(); e.el.textContent = glyphs[Math.floor(q * glyphs.length)]; } }); return e; }); return this; },
  // Nested brackets that close around a line of text
  brackets(target, { at = 0, set = ['{', '[', '('], size = 72 } = {}) { const M = { '{': '}', '[': ']', '(': ')', '<': '>' }; return set.flatMap((g, i) => [-1, 1].map(d => { const n = this.div((d < 0 ? g : M[g]).replace('<', '&lt;'), { font: `400 ${size}px/1 var(--display)`, color: i ? mix(this.accent, this.ink, i === 1 ? 0 : .15) : this.ink }, {}); return n.mod((t, st) => { const b = target.bounds(t), k = spring(t - at - (set.length - i) * .05, 2.2, .62), o = (set.length - i - .3) * size * .36; st.x = d < 0 ? b.x - o - (1 - k) * 300 : b.x + b.w + o + (1 - k) * 300; st.y = b.y + b.h / 2; st.o = prog(t, at, .15); }); })); },

  // ===================================================== LOGO
  // mode: assemble (parts fly in) | draw (outline then fill) | pop | mask. Works best with SVG, any image falls back to pop.
  logo({ src = this.brand.logo, h = 420, at = 0, mode = 'assemble', color, sound = 'impact', ...st } = {}) {
    if (sound) this.cue(at + (mode === 'draw' ? .7 : .12), sound); const n = this.div('', { height: h + 'px' }, st);
    if (!/\.svg(\?|$)/.test(src)) { const im = new Image(); im.src = this.asset(src); im.style.height = '100%'; n.el.append(im); this.waits.push(im.decode()); return n.pop(at, { from: .3, blur: 20 }); }
    if (mode === 'pop') n.pop(at, { from: .3, blur: 20, f: 2, z: .55 }); if (mode === 'mask') n.tick(t => { const p = E('outExpo')(prog(t, at, .9)); n.el.style.clipPath = `inset(0 ${(1 - p) * 100}% 0 0)`; });
    this.waits.push(this.svg(src).then(v => {
      const [, , vw, vh] = v.getAttribute('viewBox').split(/[\s,]+/).map(Number); v.setAttribute('height', h); v.setAttribute('width', h * vw / vh); n.el.append(v); n.svg = v; delete n._w;
      const parts = [...v.querySelectorAll('path,rect,circle,polygon,ellipse')].filter(p => !p.closest('defs,clipPath,mask')); if (color) parts.forEach(p => { if (p.getAttribute('fill') !== 'none') p.setAttribute('fill', color); });
      if (mode === 'assemble') { if (parts.length < 2) n.pop(at, { from: 2.4, blur: 34, f: 1.6, z: .72 }); else parts.forEach((p, i) => { const a = i / parts.length * 6.28 + .6; p.style.transformBox = 'fill-box'; p.style.transformOrigin = 'center'; n.tick(t => { const k = spring(t - at - i * Math.min(.09, .5 / parts.length), 1.9, .66), q = 1 - k; p.style.transform = `translate(${Math.cos(a) * vw * .7 * q}px,${Math.sin(a) * vh * .5 * q}px) scale(${lerp(.4, 1, k)})`; p.style.opacity = prog(t, at + i * .03, .18); }); }); if (parts.length > 1) n.settle(at, { from: 1.5, blur: 14, dur: .8 }); }
      if (mode === 'draw') parts.forEach((p, i) => { const L = p.getTotalLength(), f = getComputedStyle(p).fill, k = vw / (h * vw / vh); p.style.stroke = f === 'none' ? this.accent : f; p.style.strokeWidth = 4 * k; p.style.strokeDasharray = `${L} ${L}`; n.tick(t => { const q = E('inOutQuint')(prog(t, at + i * .06, .9)); p.style.strokeDashoffset = L * (1 - q); p.style.fillOpacity = prog(t, at + .65 + i * .06, .35); p.style.strokeOpacity = q > 0 ? 1 - prog(t, at + 1, .3) : 0; }); });
    })); return n;
  },

  // ===================================================== REAL 3D (three.js). See three-fx.js
  async logo3d(o) { return (await import('./three-fx.js')).logo3d(this, o); },
  async keyring(o) { return (await import('./three-fx.js')).keyring(this, o); },
  async three(o) { return (await import('./three-fx.js')).custom(this, o); },
};
