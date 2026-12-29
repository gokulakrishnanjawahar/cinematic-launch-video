#!/usr/bin/env node
// new.mjs "<Company>" [--dir path]    creates launch-videos/<company>/
import { args, ensure, slug, die } from './lib/util.mjs'; import { join, resolve } from 'node:path'; import { existsSync, writeFileSync } from 'node:fs';
const a = args(), name = a._[0]; if (!name) die('Usage: new.mjs "<Company>"'); const d = resolve(a.dir || join('launch-videos', slug(name))); for (const s of ['assets/fonts', 'assets/logos', 'assets/shots', 'assets/media', 'out']) ensure(join(d, s));
const w = (f, c) => existsSync(join(d, f)) || writeFileSync(join(d, f), c);
w('brand.json', JSON.stringify({ name, url: '', logo: 'assets/logo.svg', wordmark: '', accent: '#3366ff', accent2: '', mode: 'light', ink: '#0d0d0f', top: '', bottom: '', fonts: { display: 'Inter', body: 'Inter', mono: 'JetBrains Mono' } }, null, 2) + '\n');
w('score.mjs', `// The clock that the music and the picture share. Move a moment here and both follow.
export const BPM = 120, BEAT = 60 / BPM, BAR = BEAT * 4, STEP = BEAT / 4, LEN = 34;   // LEN in seconds: whole bars, plus about 1 second to ring out
export const T = (bar, beat = 0) => bar * BAR + beat * BEAT;                          // T(4, 2) is bar 4, beat 2, in seconds
export const SECTIONS = [[0, 'open'], [4, 'drop'], [12, 'breath'], [13, 'peak'], [16, 'end']];   // [first bar, name]. Every start is a cut in the film
// Moments both sides need, such as key presses or landings, go here as lists of seconds
`);
w('soundtrack.mjs', `// This film's own score. Read references/composing.md first, then replace everything here.
export const title = 'Untitled', key = 'D minor', setup = { seed: 1 };   // setup: space (reverb seconds), swing 0 to .3, pump 0 to 1, echo (beats)
export default (m, { T, BAR, BEAT, STEP }) => {
};
`);
w('film.js', `import { ease, icon } from '/engine/index.js';
import { BPM, LEN, T, SECTIONS } from '/project/score.mjs';

// Cut on bars with T(bar, beat): the same clock drives the music
export default {
  bpm: BPM, beatOffset: 0, duration: LEN,
  scenes: film => [
    // { id: 'open', from: T(0), to: T(2), out: { type: 'blur' }, build: s => { s.dotMatrix(); s.text('Hello').in('rise').sweep(); } },
  ],
};
`);
console.log(d);
