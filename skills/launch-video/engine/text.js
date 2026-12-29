// text.js: kinetic type. Words are laid out by the browser once (so kerning and wrapping are right),
// then every word or character becomes its own Node that effects can move, blur, colour and mask.
import { Node } from './node.js';
import { E, prog, clamp, lerp, spring, rng, mix, alpha } from './core.js';

export class Text extends Node {
  constructor(s, str, o = {}) {
    const el = document.createElement('div');
    super(s, el, { x: 960, y: 540, ...pick(o, ['x', 'y', 's', 'r', 'o']), ax: 0, ay: 0 });
    o = this.o = { size: 84, weight: 500, color: s.ink, font: 'var(--display)', align: 'center', max: 1500, leading: 1.08, tracking: -.025, by: 'word', ...o };
    (o.parent?.el || s.cam.el).append(el);
    el.className = 'txt';
    Object.assign(el.style, { fontFamily: o.font, fontSize: o.size + 'px', fontWeight: o.weight, letterSpacing: o.tracking + 'em', wordSpacing: (o.wordSpacing ?? .06) + 'em', lineHeight: o.leading, color: o.color, whiteSpace: 'pre', width: 0, height: 0 });
    this.layout(str);
  }
  layout(str) {
    // *bold*  ^accent^  ~dim~  _second face_  \n = line break
    const o = this.o, box = document.createElement('div');
    Object.assign(box.style, { position: 'absolute', width: o.max + 'px', whiteSpace: 'pre-wrap', textAlign: o.align, visibility: 'hidden' });
    const words = []; let bold = 0, acc = 0, dim = 0, alt = 0; const face = this.s.brand.fonts?.accent;
    for (const tok of str.split(/(\s+)/)) {
      if (!tok) continue;
      if (/^\s+$/.test(tok)) { box.append(tok.includes('\n') ? '\n' : ' '); continue; }
      let w = tok; const st = {};
      const eat = (ch, on) => { let v = on, seen = false; while (w.includes(ch)) { w = w.replace(ch, ''); v = !v; seen = v || seen; } return [v, on || seen]; };
      let b, a, d; [bold, b] = eat('*', bold); [acc, a] = eat('^', acc); [dim, d] = eat('~', dim);
      let f = alt; if (face) { if (/^[*^~]*_/.test(tok)) { alt = f = 1; w = w.replace('_', ''); } if (/_[^\w]*$/.test(tok)) { alt = 0; w = w.replace(/_([^\w]*)$/, '$1'); } } if (f) { st.f = `'${face}', var(--display)`; st.i = this.s.brand.fonts.accentStyle || 'italic'; }
      st.w = b ? Math.min(900, o.weight + 200) : null; st.c = a ? this.s.accent : d ? alpha(o.color, .45) : null;
      const sp = document.createElement('span'); sp.textContent = w; if (st.w) sp.style.fontWeight = st.w; if (st.f) Object.assign(sp.style, { fontFamily: st.f, fontStyle: st.i, letterSpacing: '-.01em' }); box.append(sp); words.push([sp, w, st]);
    }
    this.el.append(box); document.body.append(this.el);  // measure at 1:1, away from camera scale
    this.el.style.transform = 'none';
    const B = box.getBoundingClientRect(), ox = o.align === 'center' ? B.width / 2 : o.align === 'right' ? B.width : 0, oy = B.height / 2;
    this.units = []; this.words = [];
    for (const [sp, w, st] of words) {
      const r = sp.getBoundingClientRect();
      const wd = { x: r.left - B.left - ox, y: r.top - B.top - oy, w: r.width, h: r.height, str: w, st, chars: [] };
      const node = sp.firstChild;
      for (let i = 0; i < w.length; i++) { const g = document.createRange(); g.setStart(node, i); g.setEnd(node, i + 1); const c = g.getBoundingClientRect(); wd.chars.push({ x: c.left - B.left - ox, y: wd.y, w: c.width, h: wd.h, str: w[i], st }); }
      this.words.push(wd);
    }
    const ys = [...new Set(this.words.map(w => Math.round(w.y)))];
    this.words.forEach(w => { w.line = ys.indexOf(Math.round(w.y)); w.chars.forEach(c => (c.line = w.line)); });
    box.remove(); (o.parent?.el || this.s.cam.el).append(this.el);
    this.words.forEach((w, wi) => (o.by === 'char' ? w.chars : [w]).forEach(u => {
      const e = document.createElement('span'); e.textContent = u.str; e.className = 'unit';
      const pad = o.size * .16; Object.assign(e.style, { padding: `${pad}px`, whiteSpace: 'pre', fontWeight: u.st.w || '', color: u.st.c || '', ...(u.st.f ? { fontFamily: u.st.f, fontStyle: u.st.i, letterSpacing: '-.01em' } : {}) });
      this.el.append(e);
      const n = new Node(this.s, e, { x: u.x + u.w / 2, y: u.y + u.h / 2 });
      Object.assign(n, { u, word: wi, i: this.units.length, color: u.st.c || o.color, x0: u.x, w: u.w }); this.units.push(n);
    }));
    this.lines = ys.map((_, l) => { const L = this.words.filter(w => w.line === l); return { x: Math.min(...L.map(w => w.x)), r: Math.max(...L.map(w => w.x + w.w)) }; });
    this.left = Math.min(...this.lines.map(l => l.x)); this.right = Math.max(...this.lines.map(l => l.r)); this.th = B.height;
    this.vis = null; // visible extents, set by grow/type
  }
  each(fn) { this.units.forEach((n, i) => n.mod((t, st) => fn(t, st, n, i))); return this; }

  // ---------- entrances ----------
  // rise | blur | drop | pop | mask | flip | scatter | track | swing | arc
  in(kind = 'rise', { at = 0, stagger = this.o.by === 'char' ? .022 : .075, dur = .7, sound } = {}) {
    const S = this.o.size, r = rng(this.units.length + S);
    const rand = this.units.map(() => [r() * 2 - 1, r() * 2 - 1, r()]);
    if (sound !== false && sound) this.s.cue(at, sound);
    return this.each((t, st, n, i) => {
      const d = kind === 'scatter' ? rand[i][2] * stagger * this.units.length : i * stagger, a = at + d, lin = prog(t, a, dur), p = E('outExpo')(lin), q = 1 - p, k = spring(t - a, 2.3, .55);
      const seen = prog(t, a, dur * .25);
      switch (kind) {
        case 'rise': st.y += S * .55 * q; st.blur += S * .09 * q; st.o *= prog(t, a, dur * .4); break;
        case 'blur': st.blur += S * .3 * q; st.s *= 1 + .25 * q; st.o *= prog(t, a, dur * .4); break;
        case 'drop': st.y -= S * 1.1 * (1 - k); st.r += rand[i][0] * 14 * (1 - k); st.o *= seen; break;
        case 'pop': st.s *= lerp(.2, 1, k); st.o *= seen; break;
        case 'mask': { const y = S * 1.15 * q; st.y += y; n.clip = t < a ? 'inset(0 0 100% 0)' : q > .001 ? `inset(-30% -30% ${y}px -30%)` : ''; break; }
        case 'flip': st.rx += -95 * q; st.y += S * .4 * q; st.o *= seen; break;
        case 'scatter': st.x += rand[i][0] * S * 3 * q; st.y += rand[i][1] * S * 2 * q; st.r += rand[i][0] * 60 * q; st.blur += S * .12 * q; st.o *= seen; break;
        case 'track': st.x += (n.base.x - (this.left + this.right) / 2) * .9 * q; st.blur += S * .1 * q; st.o *= prog(t, at, dur * .5); break;
        case 'arc': { const z = E('outQuint')(prog(t, a, dur * 1.5)), v = 1 - z; st.x += S * .5 * v; st.y += S * 1.25 * v * v + S * .3 * v; st.r += 26 * v; st.blur += S * .16 * v * v; st.o *= prog(t, a, dur * .45); break; } // letters swing up a curve into the line
        case 'swing': st.r += -24 * (1 - k); st.y += S * .5 * (1 - k); st.o *= seen; break;
      }
    });
  }
  // Words join one at a time and the line re-centres around them with a spring. beats = explicit times per word.
  grow({ at = 0, stagger = .28, beats, f = 2.4, z = .72, sound = 'tick' } = {}) {
    const W0 = this.words, when = W0.map((_, i) => (beats ? beats[Math.min(i, beats.length - 1)] : at + i * stagger));
    if (sound) when.forEach((t, i) => i && this.s.cue(t, sound, { gain: .5 }));
    const ext = (t, l) => { let left = Infinity, right = -Infinity; W0.forEach((w, i) => { if (w.line !== l) return; const k = i === 0 || when[i] <= at ? 1 : spring(t - when[i], f, z); if (left === Infinity) { left = w.x; right = w.x + w.w * k; } else right = lerp(right, w.x + w.w, k); }); return [left, right]; };
    this.vis = t => { const l = this.lines.map((_, i) => ext(t, i)); const c = l.map(([a, b]) => (b - a) / 2); return [-Math.max(...c), Math.max(...c)]; };
    return this.each((t, st, n) => {
      const l = n.u.line, [a, b] = ext(t, l), full = this.lines[l];
      if (this.o.align === 'center') st.x += (full.x + full.r) / 2 - (a + b) / 2;
      const ta = when[n.word]; if (ta <= 0) return; // already there when the scene opens, so the cut never lands on an empty frame
      const q = 1 - E('outExpo')(prog(t, ta, .55));
      st.y += this.o.size * .42 * q; st.blur += this.o.size * .08 * q; st.o *= prog(t, ta, .16);
    });
  }
  // Typewriter with a gradient caret. Returns end time in this.typedAt.
  type({ at = 0, cps = 17, caret = true, sound = 'key', recentre = false, hide } = {}) {
    if (this.o.by !== 'char') throw new Error("type() needs text created with { by: 'char' }");
    const r = rng(this.units.length * 3 + 1), when = []; let c = at;
    this.units.forEach((n, i) => { const gap = i && n.word !== this.units[i - 1].word; c += (gap ? 1.7 : 1) * (.65 + r() * .7) / cps; when.push(c); });
    this.typedAt = c; if (sound) when.forEach((t, i) => (cps < 26 || i % 2 === 0) && this.s.cue(t, sound, { gain: .38 + r() * .2 }));
    const edge = t => { let i = -1; while (i + 1 < when.length && t >= when[i + 1]) i++; const n = this.units[i]; return n ? [n.x0 + n.w, n.u.line, n.u] : [this.units[0].x0, 0, this.units[0].u]; };
    this.vis = t => { const [x] = edge(t); return recentre ? [-(x - this.left) / 2, (x - this.left) / 2] : [this.left, x]; };
    const shift = t => (recentre ? -(edge(t)[0] + this.left) / 2 : 0);
    this.each((t, st, n, i) => { st.o *= t >= when[i] ? 1 : 0; st.x += shift(t); });
    if (caret) {
      const e = document.createElement('div'); this.el.append(e);
      const S = this.o.size; Object.assign(e.style, { width: Math.max(2, S * .052) + 'px', height: S * 1.12 + 'px', background: `linear-gradient(${this.s.accent}, ${mix(this.s.accent, this.o.color, .35)} 40%, ${this.o.color})` });
      this.caret = this.s.track(new Node(this.s, e, { ax: 0 }).mod((t, st) => { const [x, , u] = edge(t); st.x = x + S * .05 + shift(t); st.y = u.y + u.h / 2; const idle = t < when[0] || t > c + .12; st.o = t < at - .35 || (hide != null && t > hide) ? 0 : idle ? (Math.floor(t / .42) % 2 ? 0 : 1) : 1; }));
    }
    return this;
  }
  // Characters cycle through noise and lock in left to right
  scramble({ at = 0, dur = .9, glyphs = 'ABCDEFGHKLMNPRSTUVXYZ0123456789#%&/<>', sound = 'glitch' } = {}) {
    if (sound) this.s.cue(at, sound, { gain: .5 });
    const N = this.units.length;
    this.units.forEach((n, i) => n.tick(t => { const lock = at + dur * (.25 + .75 * i / N), r = rng(i * 131 + Math.floor(t * 24)); const g = t < lock ? glyphs[Math.floor(r() * glyphs.length)] : n.u.str; if (n.el.textContent !== g) n.el.textContent = g; }));
    return this.each((t, st, n, i) => { st.o *= t < at + dur * .3 * i / N ? 0 : t < at + dur * (.25 + .75 * i / N) ? .55 : 1; });
  }

  // ---------- colour ----------
  // The signature move: type lands in the accent colour and ink floods across it.
  sweep({ at = 0, dur = 1.1, from = this.s.accent, to, soft = .45, e = 'sine' } = {}) {
    const L = this.left, R = this.right, band = (R - L) * soft + 40;
    this.units.forEach(n => n.tick(t => {
      const p = E(e)(prog(t, at, dur)), a = L - band + (R - L + band) * p, b = a + band, x = n.x0 - this.o.size * .16, tc = to || n.color;
      n.paint = p >= 1 ? null : a - x > n.w + 40 ? null : b < n.x0 ? from : `linear-gradient(90deg, ${tc} ${(a - x).toFixed(1)}px, ${mix(tc, from, .5)} ${((a + b) / 2 - x).toFixed(1)}px, ${from} ${(b - x).toFixed(1)}px)`;
      const c = n.el.style;
      if (n.paint?.startsWith('linear')) { c.backgroundImage = n.paint; c.webkitBackgroundClip = 'text'; c.color = 'transparent'; }
      else { c.backgroundImage = 'none'; c.color = n.paint || tc; }
    }));
    return this;
  }
  // An object (the logo, a cursor) runs along the line and leaves the words behind it. rest: 'start' keeps it at the front, 'end' after the last word, 'away' makes it leave
  paint(node, { at = 0, dur = .9, from = this.s.accent, rest = 'away', gap = .75, sound = 'swipe' } = {}) {
    const S = this.o.size, L = this.left - S * gap, R = this.right + S * gap, back = rest === 'start', X = t => { const p = E('inOut')(prog(t, at, dur)); return back ? lerp(R, L, p) : lerp(L, R, p); }; if (sound) this.s.cue(at + dur * .4, sound);
    this.units.forEach(n => { n.mod((t, st) => { const d = back ? n.x0 - X(t) : X(t) - (n.x0 + n.w); n.show = clamp(1 + d / n.w); st.o *= n.show > .01 ? 1 : 0; }); n.tick(t => { const pad = S * .16, w = n.w + pad * 2, cut = (1 - n.show) * n.w + (n.show < 1 ? pad : -S); n.clip = n.show >= 1 ? '' : back ? `inset(-30% -30% -30% ${Math.min(w, cut)}px)` : `inset(-30% ${Math.min(w, cut)}px -30% -30%)`; const c = n.x0 + n.w / 2, seen = Math.abs(X(t) - c) / (S * 3.2), k = Math.max(clamp(seen - .25), prog(t, at + dur, .35)); n.el.style.color = mix(from, n.color, k); }); });
    node.mod((t, st) => { st.x = this.st.x + X(t) * this.st.s; st.y = this.st.y + (this.lines.length > 1 ? 0 : this.words[0].y + this.words[0].h / 2) * this.st.s; if (rest === 'away') { const q = E('in')(prog(t, at + dur - .05, .25)); st.s *= 1 - q; } }); return this;
  }
  // Light passes through dim text (loading / thinking states)
  shimmer({ at = 0, period = 1.4, dim = .35 } = {}) {
    const base = this.o.color, L = this.left, w = this.right - this.left;
    this.units.forEach(n => n.tick(t => { const c = L - w * .4 + ((((t - at) / period) % 1) + 1) % 1 * w * 1.8 - (n.x0 - this.o.size * .16); Object.assign(n.el.style, { backgroundImage: `linear-gradient(90deg, ${alpha(base, dim)} ${c - w * .35}px, ${base} ${c}px, ${alpha(base, dim)} ${c + w * .35}px)`, webkitBackgroundClip: 'text', color: 'transparent' }); }));
    return this;
  }

  // ---------- behaviour ----------
  // The line opens to make room for something. after = index of the last word on the left side.
  split({ at = 0, after = 0, gap = 260, f = 2, z = .7, close } = {}) {
    return this.each((t, st, n) => { const k = spring(t - at, f, z) - (close != null ? spring(t - close, f, z) : 0); st.x += (n.word <= after ? -1 : 1) * gap / 2 * k; });
  }
  // Words hop as something passes underneath, e.g. a cursor
  wave({ at = 0, dur = .8, amp = .28, dir = 1 } = {}) {
    const S = this.o.size; return this.each((t, st, n) => { const c = lerp(this.left - S * 2, this.right + S * 2, prog(t, at, dur)), d = ((dir > 0 ? c : -c) - n.base.x) / (S * 1.6); st.y -= S * amp * Math.exp(-d * d); });
  }
  // Pass (word index -> node) to move or restyle one word by hand
  word(i) { return this.units.filter(n => n.word === (i < 0 ? this.words.length + i : i)); }
  outAll(kind = 'up', { at = 0, stagger = .03, dur = .35 } = {}) {
    const S = this.o.size; return this.each((t, st, n, i) => { const p = E('in')(prog(t, at + i * stagger, dur)); st.o *= 1 - p; if (kind === 'up') st.y -= S * .8 * p; if (kind === 'down') st.y += S * .8 * p; st.blur += S * .15 * p; });
  }
  bounds(t = this.t) {
    const [a, b] = this.vis ? this.vis(t) : [this.left, this.right], { x, y, s } = this.st;
    const off = !this.vis && this.o.align !== 'center' ? 0 : 0;
    return { x: x + (a + off) * s, y: y - this.th / 2 * s, w: (b - a) * s, h: this.th * s };
  }
  render(t) {
    this.t = t; super.render(t);
    for (const n of this.units) { n.render(t); n.el.style.clipPath = n.clip || ''; }
  }
}
const pick = (o, ks) => Object.fromEntries(ks.filter(k => o[k] != null).map(k => [k, o[k]]));
