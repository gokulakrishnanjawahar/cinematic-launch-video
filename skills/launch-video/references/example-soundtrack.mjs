// EXAMPLE of a project's soundtrack.mjs: the full score of a 45 second film, at the quality bar.
// Read it for how the parts are built and changed from section to section. Never reuse the tune, the chords or the groove.
export const title = '4242', key = 'D minor', setup = { seed: 42424242 };
// The melody is Stripe's test card number, 4242 4242 4242 4242: 4 is F, 2 is D, sixteen digits to a bar.
export default (m, { BAR, BEAT, STEP, T, PRESSES }) => {
  const { pluck, pad, stab, bass, kick, hat, ohat, shaker, clap, tick, riser, boom, crash, lead } = m, TAU = Math.PI * 2;

  // ---- harmony. F and D belong to every chord here, so the card number never clashes
  const C = { Dm9: [50, 57, 60, 64, 69], Bb9: [46, 53, 57, 60, 62], Gm9: [43, 53, 58, 62, 69], Csus: [48, 53, 58, 62, 67], F69: [41, 48, 57, 62, 67, 72] };
  const HARM = { 2: 'Dm9', 3: 'Bb9', 5: 'Dm9', 6: 'Dm9', 7: 'Bb9', 8: 'Bb9', 9: 'Gm9', 10: 'Csus', 11: 'Dm9', 12: 'Bb9', 13: 'Csus', 14: 'Gm9', 15: 'Bb9', 16: 'Csus', 17: 'Bb9', 18: 'Csus', 19: 'Dm9', 20: 'Csus' };
  const ROOT = { Dm9: 38, Bb9: 34, Gm9: 31, Csus: 36, F69: 41 };

  // ---- the card number
  for (const [t, i, d] of PRESSES) { const bar = Math.floor(t / BAR + 1e-6), n = d === 4 ? 77 : d === 2 ? 74 : 68, acc = [1, .5, .72, .5][i % 4] * (i % 16 === 0 ? 1.12 : 1), pan = (i % 4 - 1.5) * .18;
    if (bar < 2) pluck(t, n, .85, { cut: 2100, dec: .34, bell: .75, rev: .42, dly: bar ? .12 : .3, pan });
    else if (bar < 4) { const u = (t - T(2)) / (2 * BAR); pluck(t, n, (d === 1 ? 1.3 : .95) * acc, { cut: 900 + 1900 * u, bell: .5, rev: .25, dly: .22, pan }); pluck(t, n - 12, .55 * acc, { cut: 700 + 900 * u, bell: .1, rev: .1, dly: 0, pan }); }
    else if (bar === 4) pluck(t, n, 1.25, { cut: 2600, dec: .5, bell: .9, rev: .7, dly: .4, len: 2 });
    else if (bar < 14) { // each section wears the number differently, so it never turns into a drone
      const u = (bar - 5) / 9, g = [1, .28, .62, .4][i % 4] * (i % 16 === 0 ? 1.15 : 1), wob = .5 + .5 * Math.sin(TAU * (t - T(9)) / (2 * BAR) - 1.57);
      if (bar < 7) { pluck(t, n, 1.05 * g, { cut: 2600, dec: .15, bell: .22, rev: .14, dly: .18, pan }); pluck(t, n - 12, .75 * g, { cut: 1500, dec: .13, bell: .05, rev: .05, dly: 0, pan: -pan }); }
      else if (bar < 9) { pluck(t, n - 12, 1.0 * g, { cut: 2100, dec: .11, bell: .08, rev: .08, dly: .12, pan }); if (i % 8 === 6) pluck(t, n + 12, .4, { cut: 3600, dec: .2, bell: .3, rev: .5, dly: .5, pan: -.5 }); }
      else if (bar < 11) { pluck(t, n, .95 * g, { cut: 700 + 3600 * wob, dec: .12 + .12 * wob, bell: .12, rev: .14, dly: .2, pan }); pluck(t, n - 12, .8 * g, { cut: 700 + 1500 * wob, dec: .13, bell: .04, rev: .05, dly: 0, pan: -pan }); }
      else { pluck(t, n, 1.0 * g, { cut: 2600 + 1200 * u, dec: .16, bell: .22, rev: .16, dly: .2, pan }); pluck(t, n - 12, .8 * g, { cut: 1900, dec: .13, bell: .05, rev: .05, dly: 0, pan: -pan }); } }
    else if (bar < 17) pluck(t, n, .62 * (bar < 16 ? 1 : acc * (.7 + .5 * (i / 14))), { cut: bar < 16 ? 1500 : 1200 + 150 * i, dec: .42, bell: .8, rev: .6, dly: .4, pan: pan * 2 });
    else if (bar < 21) { pluck(t, n, 1.15 * acc * (i % 2 ? .5 : 1), { cut: 4200, dec: .16, bell: .24, rev: .18, dly: .2, pan }); pluck(t, n - 12, .62 * acc, { cut: 2000, dec: .14, bell: .05, rev: .06, dly: 0, pan: -pan }); if (i % 4 === 2) pluck(t, n + 12, .3, { cut: 4200, dec: .12, bell: .5, rev: .4, dly: .3, pan: -pan * 2 }); }
    else pluck(t, n, 1.1, { cut: 2100, dec: .6, bell: .85, rev: .6, dly: .3, pan, len: 2.4 }); }

  // ---- opening: air under the first digits
  pad(T(1), BAR, [62, 69], .35, { cut: [350, 800], att: 1.4 });
  for (const b of [2, 3]) pad(T(b), BAR - (b === 3 ? .1 : 0), C[HARM[b]], .8, { cut: b === 2 ? [420, 700] : [700, 1700], att: .08, rel: .15 });
  for (let q = 0; q < 8; q++) { tick(T(2, q), 1850, .35, .2); if (q >= 4) kick(T(2, q), .55, 1); } for (let i = 0; i < 15; i++) if (i % 2) shaker(T(3, i / 4), .4 + i / 25);
  riser(T(3), BAR - STEP, .55, { from: 250, to: 3200 });

  // ---- the mistake, the fix, the switch
  for (const [d, g] of [[0, 1], [.17, .8]]) m.sound(T(4) + d, .1, s => Math.tanh(3 * (Math.sin(TAU * 103.8 * s) + .8 * Math.sin(TAU * 110 * s))) * .15 * g * Math.min(1, s / .003) * Math.min(1, (.1 - s) / .02), { bus: 'fx', rev: 0 }); // two wrong notes, a semitone apart
  m.tapeStop(T(4) - STEP * .55); // the wrong digit drags the record to a stop
  riser(T(4, 2.5), BEAT * 1.0, .7, { from: 500, to: 9000 });

  // ---- drums, bass and chords for a bar of groove
  function groove(b, { big = 0, stabs = 1, hats = 1, fill = 0, bassOct = 0 } = {}) { const ch = HARM[b], r = ROOT[ch], c = C[ch];
    for (let q = 0; q < 4; q++) { if (!(fill && q === 3)) kick(T(b, q)); if (q % 2) clap(T(b, q), .85 + big * .15); if (hats) ohat(T(b, q + .5), .75 + big * .3); }
    if (fill) { kick(T(b, 3)); for (const [q, m] of [[3.25, 1], [3.5, 1.05], [3.75, 1.15]]) clap(T(b, q), .4 * m, .12); }
    for (let i = 0; i < 16; i++) { const sw = i % 2 ? .012 : 0; if (hats) hat(T(b, i / 4) + sw, [.35, .5, .3, .62][i % 4]); shaker(T(b, i / 4) + sw, [.5, .8, .55, 1][i % 4] * (.7 + big * .4)); }
    for (const [q, f] of [[.75, 1], [1.75, .7], [2.25, 1], [3.5, .8]]) tick(T(b, q), f > .9 ? 698.5 : 587.3, .5 * f, .4, .05); // two tuned blocks answer the card
    for (const [i, l, o, v] of [[0, .9, 0, .7], [2, .9, 0, 1], [3, .8, 0, .8], [6, .9, 0, 1], [7, .7, 12, .75], [10, .9, 0, 1], [11, .8, 0, .8], [13, .7, 12, .7], [14, 1.4, 0, 1]]) bass(T(b, i / 4), r + o, STEP * l, v, .75 + big * .5);
    if (stabs) for (const [i, v] of [[3, 1], [6, .75], [11, .9], [14, .6]]) stab(T(b, i / 4), c.slice(1), v * stabs * (.8 + big * .3), { cut: 1700 + big * 1300 });
    pad(T(b), BAR, c.slice(1), .55 + big * .4, { cut: [700 + big * 700, 900 + big * 900], att: .05, rel: .25 }); }
  boom(T(5), 1); crash(T(5), 1);
  groove(5, { stabs: 0 }); groove(6, { stabs: 0, fill: 1 }); groove(7, { stabs: 1.5 }); crash(T(7), .6); groove(8, { stabs: 1.5, fill: 1 }); groove(9, { big: .2 }); crash(T(9), .6); groove(10, { big: .25, fill: 1 });
  crash(T(11), .8); groove(11, { big: .5 }); groove(12, { big: .6 }); groove(13, { big: .7, fill: 1 }); riser(T(12), BAR * 2, .7);
  for (let b = 11; b < 14; b++) for (let i = 0; i < 16; i++) { const c = C[HARM[b]], m = c[1 + (i * 3) % 4] + (i % 8 > 4 ? 24 : 12); pluck(T(b, i / 4), m, .3 + .12 * (b - 11), { cut: 2600, dec: .1, bell: .25, rev: .3, dly: .3, pan: i % 2 ? .6 : -.6 }); }

  // ---- the breath: drums gone, one steady pulse that never stops
  boom(T(14), .4); for (const b of [14, 15, 16]) { pad(T(b), BAR - (b === 16 ? BEAT * .5 : 0), C[HARM[b]], b === 16 ? .95 : .6, { cut: b === 16 ? [900, 3600] : [600, 900], att: .25, rel: b === 16 ? .05 : .5 }); bass(T(b), ROOT[HARM[b]], b === 16 ? BAR * .8 : BAR * .96, .26, .1); for (let q = 0; q < 4; q++) if (!(b === 16 && q === 3)) { kick(T(b, q), .42, 1); tick(T(b, q), 1174.7, .4, 0, .06, .5); } }
  lead([[T(14, 1), BEAT * 1.5, 69], [T(14, 2.5), BEAT * 1.5, 70], [T(15), BEAT * 2, 72], [T(15, 2), BEAT * 1.9, 69]], .34);
  for (let i = 0; i < 14; i++) clap(T(16, i / 4), (.1 + .5 * (i / 14) ** 1.6), .15); riser(T(15, 2), BAR + BEAT * 1.4, 1.1);

  // ---- the peak: everything, and a tune on top
  boom(T(17), 1.15); crash(T(17), 1.2); for (let b = 17; b < 21; b++) groove(b, { big: 1, fill: b === 20 || b === 18 }); crash(T(19), .9);
  lead([[T(17), BEAT * 1.4, 74], [T(17, 1.5), BEAT * .5, 77], [T(17, 2), BEAT * 1.9, 81], [T(18), BEAT * 1.4, 79], [T(18, 1.5), BEAT * .5, 77], [T(18, 2), BEAT * 1.9, 74], [T(19), BEAT * 1.4, 77], [T(19, 1.5), BEAT * .5, 79], [T(19, 2), BEAT * 1.9, 81], [T(20), BEAT, 84], [T(20, 1), BEAT, 82], [T(20, 2), BEAT * 1.8, 79]], 1);
  for (let b = 17; b < 21; b++) for (let i = 0; i < 16; i += 1) { const c = C[HARM[b]]; pluck(T(b, i / 4), c[1 + (i * 3) % 4] + 24, .34, { cut: 3200, dec: .09, bell: .2, rev: .3, dly: .25, pan: i % 2 ? .65 : -.65 }); } riser(T(20, 1), BEAT * 3, .5);

  // ---- home: C goes to F, and the card number has the last word
  boom(T(21), .9); crash(T(21), .8); pad(T(21), 2.1, C.F69, 1.15, { cut: [2400, 500], att: .01, rel: 2.2, rev: .6 }); bass(T(21), 29, BAR * 1.05, .75, .5);
  for (const [k, m] of [65, 69, 72, 77, 81].entries()) pluck(T(22) + k * .022, m, .62, { cut: 2300, dec: .9, bell: .5, rev: .8, dly: .35, pan: (k - 2) * .3, len: 2.6 }); kick(T(22), .7, 1); // the mark lands

  // ---- silence, then the hit
  m.drop(T(5)); m.drop(T(17)); m.silence(T(21, -.25), T(21), .1);
};
