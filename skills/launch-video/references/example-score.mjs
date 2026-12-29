// EXAMPLE of a project's score.mjs: the clock that the music and the picture share. film.js imports it from '/project/score.mjs'.
// It belongs to a film about Stripe, whose test card number is the melody. Copy how it works, never the tune or the timings.
export const BPM = 124, BEAT = 60 / BPM, BAR = BEAT * 4, STEP = BEAT / 4, BARS = 23, LEN = 45.2;
export const T = (bar, beat = 0) => bar * BAR + beat * BEAT;
export const DIGITS = [...'4242424242424242'].map(Number);
// Sections, in bars
export const S = { type: 0, loop: 2, error: 4, live: 5, currency: 7, repeat: 9, wall: 11, breath: 14, peak: 17, end: 21 };
// Every time a pad is pressed: [seconds, pad, digit]
export const PRESSES = [];
const p = (t, i, d = DIGITS[i]) => PRESSES.push([t, i, d]);
for (let i = 0; i < 4; i++) p(T(0, i), i);                          // four digits, one a beat
for (let i = 0; i < 4; i++) p(T(1, i / 2), 4 + i);                  // twice as fast
for (let i = 0; i < 8; i++) p(T(1, 2 + i / 4), 8 + i);              // and again
for (let b = 2; b < 4; b++) for (let i = 0; i < 16; i++) p(T(b, i / 4), i, b === 3 && i === 15 ? 1 : DIGITS[i]); // the loop. The last digit goes wrong
p(T(4, 2), 15);                                                     // corrected
for (let b = 5; b < 14; b++) for (let i = 0; i < 16; i++) p(T(b, i / 4), i);
for (let b = 14; b < 16; b++) for (let i = 0; i < 8; i++) p(T(b, i / 2), i * 2 + (i >> 2 & 1)); // half speed in the breath
for (let i = 0; i < 14; i++) p(T(16, i / 4), i);
for (let b = 17; b < 21; b++) for (let i = 0; i < 16; i++) p(T(b, i / 4), i);
for (let i = 0; i < 4; i++) p(T(21, i), i);
// The parts of the score, by bar. compose.mjs measures each one
export const SECTIONS = [[0, 'type'], [2, 'loop'], [4, 'error'], [5, 'live'], [7, 'currency'], [9, 'repeat'], [11, 'wall'], [14, 'breath'], [17, 'peak'], [21, 'end']];
