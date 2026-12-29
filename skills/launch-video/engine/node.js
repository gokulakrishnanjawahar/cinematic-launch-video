// node.js: every visible thing is a Node: a base state plus a stack of modifiers applied in order.
import { W, H, E, prog, spring, lerp, tracks, sample, wobble, clamp } from './core.js';

export class Node {
  constructor(s, el, st = {}) {
    this.s = s; this.el = el; this.mods = []; this.after = [];
    this.base = { x: W / 2, y: H / 2, z: 0, s: 1, sx: 1, sy: 1, r: 0, rx: 0, ry: 0, skew: 0, o: 1, blur: 0, bx: 0, by: 0, ax: .5, ay: .5, ...st };
    this.st = { ...this.base };
    el.style.position = 'absolute'; el.style.left = el.style.top = '0'; el.style.transformOrigin = '0 0';
  }
  mod(fn) { this.mods.push(fn); return this; }          // fn(t, state): change state in place
  tick(fn) { this.after.push(fn); return this; }        // fn(t, node): runs after the state is written

  // --- absolute keyframes: .key([[0,{x:100}],[.6,{x:900},'outExpo']])
  key(frames, e) { const tr = tracks(frames, e); return this.mod((t, st) => { for (const k in tr) st[k] = sample(tr[k], t); }); }

  // --- entrances
  fade(at = 0, dur = .3) { return this.mod((t, st) => { st.o *= prog(t, at, dur); }); }
  pop(at = 0, { from = .4, f = 2.6, z = .58, blur = 0 } = {}) {
    return this.mod((t, st) => { const k = spring(t - at, f, z); st.s *= lerp(from, 1, k); st.o *= prog(t, at, .1); st.blur += blur * (1 - clamp(k)); });
  }
  rise(at = 0, { y = 60, x = 0, dur = .7, blur = 10, e = 'outExpo' } = {}) {
    return this.mod((t, st) => { const p = E(e)(prog(t, at, dur)); st.y += y * (1 - p); st.x += x * (1 - p); st.blur += blur * (1 - p); st.o *= prog(t, at, dur * .35); });
  }
  settle(at = 0, { from = 1.6, blur = 18, dur = .7, e = 'outExpo' } = {}) { // arrives huge and blurred, lands small and sharp
    return this.mod((t, st) => { const p = E(e)(prog(t, at, dur)); st.s *= lerp(from, 1, p); st.blur += blur * (1 - p); st.o *= prog(t, at, .1); });
  }
  spring(prop, from, at = 0, { f = 2, z = .55 } = {}) { return this.mod((t, st) => { st[prop] += from * (1 - spring(t - at, f, z)); }); }

  // --- life while on screen: nothing should ever be fully still
  push(rate = .02) { return this.mod((t, st) => { st.s *= 1 + rate * t; }); }
  drift({ x = 6, y = 8, r = .6, speed = 1, seed = 1 } = {}) {
    return this.mod((t, st) => { st.x += x * wobble(t * speed, seed); st.y += y * wobble(t * speed, seed + 5); st.r += r * wobble(t * speed, seed + 9); });
  }
  press(at, depth = .06) { // squish on click
    return this.mod((t, st) => { const d = t - at; if (d > -.09 && d < .6) st.s *= 1 - depth * (d < 0 ? 1 + d / .09 : 1 - spring(d, 3.2, .5)); });
  }

  // --- exits
  out(at, kind = 'blur', dur = .28) {
    return this.mod((t, st) => {
      const p = E('in')(prog(t, at, dur)); if (!p) return;
      if (kind === 'blur') { st.blur += 24 * p; st.o *= 1 - p; st.s *= 1 + .06 * p; }
      if (kind === 'up') { st.y -= 120 * p; st.o *= 1 - p; st.blur += 10 * p; }
      if (kind === 'down') { st.y += 120 * p; st.o *= 1 - p; st.blur += 10 * p; }
      if (kind === 'shrink') { st.s *= 1 - p; }
      if (kind === 'zoom') { st.s *= 1 + 5 * p * p; st.blur += 30 * p; st.o *= 1 - prog(p, .6, .4); }
      if (kind === 'fade') st.o *= 1 - p;
    });
  }

  measure() { if (!this._w) { this._w = this.el.offsetWidth; this._h = this.el.offsetHeight; } return [this._w, this._h]; }
  bounds() { const [w, h] = this.measure(), { x, y, s, sx, sy, ax, ay } = this.st, bw = w * s * sx, bh = h * s * sy; return { x: x - bw * ax, y: y - bh * ay, w: bw, h: bh }; }

  render(t) {
    const st = this.st = { ...this.base };
    for (const m of this.mods) m(t, st);
    const css = this.el.style, vis = st.o > .002 && Math.abs(st.s) > .0005;
    css.visibility = vis ? 'visible' : 'hidden';
    if (!vis) css.opacity = 0; // children set their own visibility, so hide the whole group
    if (vis) {
      const f = n => (Math.abs(n) < 1e-4 ? 0 : +n.toFixed(4));
      css.transform = `translate3d(${f(st.x)}px,${f(st.y)}px,${f(st.z)}px)` +
        (st.r ? ` rotate(${f(st.r)}deg)` : '') + (st.rx ? ` rotateX(${f(st.rx)}deg)` : '') + (st.ry ? ` rotateY(${f(st.ry)}deg)` : '') + (st.skew ? ` skewX(${f(st.skew)}deg)` : '') +
        ` scale(${f(st.s * st.sx)},${f(st.s * st.sy)}) translate(${-st.ax * 100}%,${-st.ay * 100}%)`;
      css.opacity = st.o >= .999 ? '' : st.o.toFixed(4);
      css.filter = (st.blur > .15 ? `blur(${st.blur.toFixed(2)}px) ` : '') + (this.fx || '');
    }
    for (const a of this.after) a(t, this);
  }
}
