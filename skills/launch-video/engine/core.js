// core.js: time, easing, springs, colour. Everything is a pure function of time so any
// frame can be rendered in any order, by any worker, and always look the same.
export const W = 1920, H = 1080;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, p) => a + (b - a) * p;
export const prog = (t, at, dur) => (dur <= 0 ? (t >= at ? 1 : 0) : clamp((t - at) / dur));

const pow = Math.pow;
export const ease = {
  linear: p => p,
  in: p => p * p * p,
  out: p => 1 - pow(1 - p, 3),
  inOut: p => (p < .5 ? 4 * p * p * p : 1 - pow(-2 * p + 2, 3) / 2),
  outQuint: p => 1 - pow(1 - p, 5),
  inQuint: p => pow(p, 5),
  inOutQuint: p => (p < .5 ? 16 * pow(p, 5) : 1 - pow(-2 * p + 2, 5) / 2),
  outExpo: p => (p >= 1 ? 1 : 1 - pow(2, -10 * p)),
  inExpo: p => (p <= 0 ? 0 : pow(2, 10 * p - 10)),
  inOutExpo: p => (p <= 0 ? 0 : p >= 1 ? 1 : p < .5 ? pow(2, 20 * p - 10) / 2 : (2 - pow(2, -20 * p + 10)) / 2),
  sine: p => .5 - Math.cos(p * Math.PI) / 2,
  outBack: p => 1 + 2.4 * pow(p - 1, 3) + 1.4 * pow(p - 1, 2),
  hold: p => (p >= 1 ? 1 : 0),
};
export const E = e => (typeof e === 'function' ? e : ease[e] || ease.inOut);

// Damped spring step response from 0 to 1. f = oscillations per second, z = damping (1 = no overshoot).
export function spring(t, f = 2.4, z = .62) {
  if (t <= 0) return 0;
  const w = 2 * Math.PI * f;
  if (z >= 1) return 1 - Math.exp(-w * t) * (1 + w * t);
  const d = w * Math.sqrt(1 - z * z);
  return 1 - Math.exp(-z * w * t) * (Math.cos(d * t) + (z * w / d) * Math.sin(d * t));
}

export function rng(seed = 1) {
  let a = typeof seed === 'string' ? [...seed].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261) : seed * 7919 + 13;
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
// Smooth, looping-free wobble in [-1, 1]
export const wobble = (t, seed = 0) => (Math.sin(t * 1.1 + seed * 12.9) + Math.sin(t * 1.73 + seed * 4.1) * .6 + Math.sin(t * .61 + seed * 7.7) * .8) / 2.4;

// Keyframe tracks: [[time, {prop: value}, ease?], ...]. The ease belongs to the segment that ENDS at that key.
export function tracks(frames, defEase = 'inOut') {
  const out = {};
  for (const [t, props, e] of frames) for (const k in props) (out[k] ||= []).push([t, props[k], E(e || defEase)]);
  return out;
}
export function sample(track, t) {
  if (t <= track[0][0]) return track[0][1];
  for (let i = 1; i < track.length; i++) if (t < track[i][0]) {
    const [t0, a] = track[i - 1], [t1, b, e] = track[i];
    return typeof a === 'number' ? lerp(a, b, e((t - t0) / (t1 - t0))) : (e((t - t0) / (t1 - t0)) < .5 ? a : b);
  }
  return track[track.length - 1][1];
}

// Colour
const cache = new Map();
export function rgb(c) {
  if (Array.isArray(c)) return c;
  if (cache.has(c)) return cache.get(c);
  const x = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  x.fillStyle = c; x.fillRect(0, 0, 1, 1);
  const d = x.getImageData(0, 0, 1, 1).data, v = [d[0], d[1], d[2], d[3] / 255];
  cache.set(c, v); return v;
}
export function mix(a, b, p) {
  const A = rgb(a), B = rgb(b), g = i => Math.round(Math.sqrt(lerp(A[i] ** 2, B[i] ** 2, clamp(p))));
  return `rgba(${g(0)},${g(1)},${g(2)},${lerp(A[3], B[3], clamp(p)).toFixed(3)})`;
}
export const alpha = (c, a) => { const v = rgb(c); return `rgba(${v[0]},${v[1]},${v[2]},${(v[3] * a).toFixed(3)})`; };
export const luma = c => { const v = rgb(c).map(x => x / 255); const l = x => (x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4); return .2126 * l(v[0]) + .7152 * l(v[1]) + .0722 * l(v[2]); };
export const contrast = (a, b) => { const x = luma(a), y = luma(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
export const onColor = c => (contrast(c, '#fff') >= 2.6 ? '#fff' : '#0b0b0c');
