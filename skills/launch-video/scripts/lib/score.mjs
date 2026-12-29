// score.mjs: edits a library track to the film, the way a music editor would.
// film.js: music: { arc: [[0, 'quiet'], [20, 'full'], [60, 'break'], [64, 'peak'], [76, 'end']] }   (beat, mood)
import { ff, die } from './util.mjs'; import { decode, wav, fft, SR } from './audio.mjs'; import { join } from 'node:path'; import { rmSync } from 'node:fs';
export const MOODS = { quiet: 'the cold open: thin, low, holding back', build: 'climbs into the next section', full: 'the groove', peak: 'the biggest part', break: 'drums and bass drop out', end: 'one last hit that rings out' };
const LEVEL = { quiet: -11, build: -6, full: 0, peak: 1, break: -8, end: 0 };                          // dB against the groove, measured on films that spread
export const BANDS = [[20, 60], [60, 150], [150, 500], [500, 2000], [2000, 6000], [6000, 11000]], TARGET = [-4.5, -4.7, -9, -11.7, -17.3, -20.5]; // share of energy per band, in dB
const dB = v => 10 * Math.log10(v + 1e-12), lin = d => 10 ** (d / 20), mean = a => a.reduce((p, q) => p + q, 0) / (a.length || 1), pct = (a, p) => [...a].sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * p))];

// Which bars of the track play each section
export function plan(track, arc, beats) {
  const E = track.map(b => b[1]), L = track.map(b => b[2] ?? b[1]), hi = pct(E, .85), lh = pct(L, .85), out = []; let prev = null; const used = new Set();
  if (!Array.isArray(arc) || !arc.length) die('music.arc must be a list: [[beat, mood], ...]');
  arc.forEach(([beat, mood], i) => {
    if (i && !(beat > arc[i - 1][0])) die(`music.arc: beat ${beat} must come after beat ${arc[i - 1][0]}`); if (!(beat >= 0) || beat >= beats) die(`music.arc: beat ${beat} is outside the film, which has ${Math.floor(beats)} beats`);
    if (!MOODS[mood]) die(`music.arc: unknown mood "${mood}". Use ${Object.keys(MOODS).join(', ')}`); const to = arc[i + 1]?.[0] ?? beats, n = Math.max(1, Math.ceil((to - beat) / 4 - .01)); let best = [-1e9, 0];
    for (let s = 0; s + Math.min(n, track.length) <= track.length; s++) { const e = E.slice(s, s + n), l = L.slice(s, s + n); if (Math.min(...e) < hi - 34) continue; const lift = s ? E[s] - E[s - 1] : 0; let v = s % 4 ? -1.5 : 0; // phrases start every four bars
      if (mood === 'full' || mood === 'peak' || mood === 'end') v += mean(e) - hi + .6 * (mean(l) - lh) - .5 * (Math.max(...e) - Math.min(...e)) + .35 * Math.max(0, Math.min(8, lift)); else if (mood === 'build') v += 1.2 * (e.at(-1) - e[0]) - Math.abs(mean(e) - (hi - 4)); else v += -Math.abs(mean(e) - (hi - 11)) - .5 * Math.max(0, mean(l) - (lh - 14));
      if (prev != null && s === prev) v += mood === 'quiet' || mood === 'break' ? 1 : 4; for (let k = s; k < s + n; k++) if (used.has(k)) v -= .5; if (mood === 'peak') v += .4 * (mean(e) - hi); if (v > best[0]) best = [v, s]; }
    const s = best[1]; for (let k = s; k < s + n; k++) used.add(k); prev = s + n; out.push({ beat, to, mood, bar: s, bars: n });
  }); return out;
}
// Cut, level, thin, sweep and join. Returns interleaved stereo, `secs` long
export function build(mu, secs, dir) {
  const beat = 60 / mu.bpm, N = Math.ceil(secs * SR), o = new Float32Array(N * 2), src = decode(mu.file), arc = plan(mu.track, mu.arc, secs / beat), ref = [], notes = []; const rms = (d, a, z) => { let s = 0; for (let i = a * 2; i < z * 2; i++) s += (d[i] || 0) ** 2; return Math.sqrt(s / Math.max(1, (z - a) * 2)); };
  for (const p of arc) { const A = Math.round(mu.track[p.bar][0] * SR), n = Math.round((p.to - p.beat) * beat * SR); p.A = A; p.n = n; p.rms = rms(src, A, Math.min(src.length / 2, A + n)); if (p.mood === 'full' || p.mood === 'peak') ref.push(p.rms); } const base = Math.max(...ref, 0) || pct(arc.map(p => p.rms), .9);
  arc.forEach((p, i) => { const at = Math.round((p.beat * beat + (mu.beatOffset || 0)) * SR), next = arc[i + 1], X = Math.round(SR * .012), drop = next && /full|peak/.test(next.mood) && /quiet|build|break/.test(p.mood), gap = drop ? Math.round((mu.gap ?? .5) * beat * SR) : 0, soft = p.mood === 'quiet' || p.mood === 'break';
    if (p.mood === 'end') { ring(p, at); return; } const g = base / (p.rms || base) * lin(LEVEL[p.mood]); let y = [0, 0], z = [0, 0], w = [0, 0];
    for (let k = -X; k < p.n; k++) { const t = at + k; if (t < 0 || t >= N) continue; const u = Math.max(0, k) / p.n, e = k < 0 ? Math.sin((1 + k / X) * Math.PI / 2) : 1, out = next && !gap && k > p.n - X ? Math.cos((k - p.n + X) / X * Math.PI / 2) : 1, cut = gap && k > p.n - gap ? Math.max(0, 1 - (k - p.n + gap) / 700) : 1;
      const lift = p.mood === 'build' ? lin(4 * u) : 1, hp = 1 - Math.exp(-2 * Math.PI * (p.mood === 'break' ? 190 : 110) / SR), lp = 1 - Math.exp(-2 * Math.PI * (drop ? 900 + 9000 * u * u : 7000) / SR);
      for (const c of [0, 1]) { let v = src[(p.A + k) * 2 + c] || 0; if (soft || p.mood === 'build') { const am = p.mood === 'build' ? .35 + .5 * u : 1; y[c] += hp * (v - y[c]); z[c] += hp * (y[c] - z[c]); v -= z[c] * am; if (soft) { w[c] += lp * (v - w[c]); v = w[c]; } } o[t * 2 + c] += v * g * lift * e * out * cut; } }
    notes.push(`${p.mood} from beat ${p.beat} (track ${mu.track[p.bar][0].toFixed(1)}s)`); });
  // The ending: the first beat of a bar, then nothing but its own reverb
  function ring(p, at) { const n = Math.round(beat * SR), T = 3.2, a = join(dir, '.hit.wav'), b = join(dir, '.ir.wav'), hit = new Float32Array(n * 2); for (let i = 0; i < n * 2; i++) hit[i] = (src[p.A * 2 + i] || 0) * base / (p.rms || base) * Math.min(1, (n * 2 - i) / 9000); const ir = new Float32Array(Math.round(T * SR) * 2); let s = 99; const r = () => (s = (s * 16807) % 2147483647) / 1073741823.5 - 1; let q = [0, 0]; for (let i = 0; i < ir.length / 2; i++) for (const c of [0, 1]) { const k = .35 * Math.exp(-i / SR * 1.2) + .04; q[c] += k * (r() - q[c]); ir[i * 2 + c] = q[c] * Math.exp(-i / SR * 2.1) * Math.min(1, i / 900); }
    wav(a, hit); wav(b, ir); const raw = ff(['-i', a, '-i', b, '-filter_complex', `[0]apad=pad_dur=${T}[d];[d][1]afir=dry=0:wet=1:irnorm=1:irgain=1`, '-ar', String(SR), '-ac', '2', '-f', 'f32le', '-']); rmSync(a); rmSync(b); const w = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + (raw.length & ~3))), m = .42 * base / (rms(w, 0, Math.min(w.length / 2, SR)) || 1); for (let i = 0; i < w.length / 2 && at + i < N; i++) for (const c of [0, 1]) o[(at + i) * 2 + c] += (hit[i * 2 + c] || 0) + w[i * 2 + c] * m; notes.push(`last hit on beat ${p.beat}, ringing out`); }
  return [o, notes];
}
// Pull the track's tone part of the way towards the reference curve, keep the bass in the middle
export function tone(d, dir) {
  const a = join(dir, '.t.wav'), have = shares(d), g = TARGET.map((t, i) => Math.max(-5, Math.min(5, .6 * (t - have[i])))), f = [[42, 1.1], [95, 1.1], [270, 1.3], [1000, 1.6], [3400, 1.4], [9000, 1.4]]; wav(a, d);
  const raw = ff(['-i', a, '-af', `highpass=f=26,${f.map(([hz, o], i) => `equalizer=f=${hz}:t=o:w=${o}:g=${g[i].toFixed(1)}`).join(',')}`, '-ar', String(SR), '-ac', '2', '-f', 'f32le', '-']); rmSync(a); const o = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + (raw.length & ~3))); let l = [0, 0], m = [0, 0]; const k = 1 - Math.exp(-2 * Math.PI * 120 / SR); for (let i = 0; i + 1 < o.length; i += 2) { for (const c of [0, 1]) { l[c] += k * (o[i + c] - l[c]); m[c] += k * (l[c] - m[c]); } const mid = (m[0] + m[1]) / 2; o[i] += mid - m[0]; o[i + 1] += mid - m[1]; } return [o, g];
}
export function shares(d, ch = 2, sr = SR) { const n = 8192, e = BANDS.map(() => 0), L = d.length / ch, H = Math.max(n, Math.floor(L / 160)); for (let s = 0; s + n < L; s += H) { const re = new Float32Array(n), im = new Float32Array(n); for (let i = 0; i < n; i++) { let v = 0; for (let c = 0; c < ch; c++) v += d[(s + i) * ch + c]; re[i] = v / ch * (.5 - .5 * Math.cos(2 * Math.PI * i / n)); } fft(re, im); for (let k = 1; k < n / 2; k++) { const hz = k * sr / n, b = BANDS.findIndex(([x, y]) => hz >= x && hz < y); if (b >= 0) e[b] += re[k] ** 2 + im[k] ** 2; } } const t = e.reduce((p, q) => p + q) || 1; return e.map(v => +dB(v / t).toFixed(1)); }

// --- key and pitch, so tonal effects are in tune with the music
const NOTE = 'C C# D D# E F F# G G# A A# B'.split(' '), MAJ = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88], MIN = [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];
const spec = (d, s, n) => { const re = new Float32Array(n), im = new Float32Array(n); for (let i = 0; i < n; i++) re[i] = (d[s + i] || 0) * (.5 - .5 * Math.cos(2 * Math.PI * i / n)); fft(re, im); return re.map((v, i) => Math.hypot(v, im[i])).slice(0, n / 2); };
export function keyOf(file, { ss = 0, t = 60 } = {}) {
  const sr = 11025, d = decode(file, { ch: 1, sr, ss, t }), n = 8192, c = new Float64Array(12), lowc = new Float64Array(12); for (let s = 0; s + n < d.length; s += n / 2) { const m = spec(d, s, n), f = new Float64Array(12); for (let k = 40; k < 1500; k++) if (m[k] > m[k - 1] && m[k] >= m[k + 1]) f[((Math.round(12 * Math.log2(k * sr / n / 440)) + 9) % 12 + 12) % 12] += Math.sqrt(m[k]); let pk = 26; for (let k = 26; k < 104; k++) if (m[k] > m[pk]) pk = k; if (m[pk] > m[pk - 1] && m[pk] >= m[pk + 1]) lowc[((Math.round(12 * Math.log2(pk * sr / n / 440)) + 9) % 12 + 12) % 12]++; const x = Math.max(...f) || 1; f.forEach((v, i) => (c[i] += v / x)); }
  const cor = (p, r) => { const a = p.map((_, i) => p[(i - r + 12) % 12]), ma = mean(a), mc = mean([...c]); let s = 0, x = 0, y = 0; a.forEach((v, i) => { s += (v - ma) * (c[i] - mc); x += (v - ma) ** 2; y += (c[i] - mc) ** 2; }); return s / Math.sqrt(x * y || 1); }; const all = []; for (let r = 0; r < 12; r++) all.push([cor(MAJ, r), r, 'major'], [cor(MIN, r), r, 'minor']); all.sort((a, b) => b[0] - a[0]); const bass = lowc.indexOf(Math.max(...lowc)); // the note the bass sits on most, which is what a sub has to agree with
  return { bass, bassNote: NOTE[bass], root: all[0][1], mode: all[0][2], name: `${NOTE[all[0][1]]} ${all[0][2]}`, fit: +all[0][0].toFixed(2) };
}
// The main pitch of a one-shot, or null when it is mostly noise
export function pitchOf(d, ch = 2) { const n = 16384, L = d.length / ch, m1 = new Float32Array(n); let pk = 0, at = 0; for (let i = 0; i < L; i++) { const v = Math.abs(d[i * ch]); if (v > pk) { pk = v; at = i; } } for (let i = 0; i < n; i++) m1[i] = ((d[(at + i) * ch] || 0) + (d[(at + i) * ch + ch - 1] || 0)) / 2; const m = spec(m1, 0, n), a = Math.ceil(35 * n / SR), z = Math.floor(3000 * n / SR); let b = a, tot = 0; for (let k = a; k < z; k++) { tot += m[k] ** 2; if (m[k] > m[b]) b = k; } let near = 0; for (let k = b - 3; k <= b + 3; k++) near += m[k] ** 2; if (near / tot < .22) return null; const p = (m[b + 1] - m[b - 1]) / (2 * (2 * m[b] - m[b - 1] - m[b + 1]) || 1); return (b + p) * SR / n; }
// How much to speed a sample up or down so it lands on a note that belongs: root and fifth for bass, the pentatonic for bells
export function inKey(hz, key, bass) { if (!hz || !key) return 1; const base = bass ? key.bass : key.root, set = bass ? [0, 7] : key.mode === 'minor' ? [0, 3, 5, 7, 10] : [0, 2, 4, 7, 9], p = 12 * Math.log2(hz / 440) + 9; let best = 99; for (let o = -5; o < 6; o++) for (const s of set) { const x = o * 12 + base + s - p; if (Math.abs(x) < Math.abs(best)) best = x; } return 2 ** (best / 12); }

// How a finished mix moves: does it hold back, and does it open up on a cut? Films that spread all lift by 9 dB or more somewhere
export function shapeOf(file) {
  const sr = 22050, d = decode(file, { ch: 1, sr }), hop = Math.round(sr * .05), F = Math.floor(d.length / hop), e = new Float64Array(F); for (let f = 0; f < F; f++) for (let i = 0; i < hop; i++) e[f] += d[f * hop + i] ** 2 / hop;
  const avg = (a, z) => dB(mean([...e.slice(Math.max(0, a), z)])), lifts = []; for (let f = 10; f + 10 <= F; f++) lifts.push([avg(f, f + 10) - avg(f - 10, f), f * .05]); lifts.sort((a, b) => b[0] - a[0]); const top = []; for (const [g, t] of lifts) { if (top.every(x => Math.abs(x.t - t) > 1.5)) top.push({ t: +t.toFixed(2), dB: +g.toFixed(1) }); if (top.length > 3) break; }
  const sec = Array.from({ length: Math.floor(F / 20) }, (_, i) => avg(i * 20, i * 20 + 20)).sort((a, b) => b - a), loud = sec[Math.floor(sec.length * .25)]; return { lifts: top, opening: +(avg(0, 24) - loud).toFixed(1), tail: +(avg(F - 10, F) - loud).toFixed(1) };
}
