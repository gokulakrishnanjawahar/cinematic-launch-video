# Composing the score

Every film gets its own music, written in code for its story. Cuts, drops and silences land to the millisecond because the picture and the music read the same clock. There is nothing to license.

## The files

| File in `P` | Holds |
|---|---|
| `score.mjs` | The clock: `BPM`, `LEN`, `T(bar, beat)` in seconds, `SECTIONS`, and any moments both sides need, such as key presses. `film.js` imports it from `/project/score.mjs` |
| `soundtrack.mjs` | The music: `title`, `key`, `setup`, and `export default (m, score) => { ... }`, where `m` is the studio below |

```bash
node SKILL/scripts/compose.mjs P    # plays it, measures it, writes music/score.wav and out/music.png
```

[example-score.mjs](example-score.mjs) and [example-soundtrack.mjs](example-soundtrack.mjs) are the full score of a finished film. Read them once for how much detail good takes. Never reuse the tune, the chords or the groove.

## Write it in this order

1. **Find the motif in the company.** The best tune is one only this company could have: a number everyone in that world knows, the rhythm of its name, the pattern in its logo, the sound its product makes. `m.spell('4242', 'D5')` turns any text or number into notes. Two to eight notes are enough. It opens the film alone, and it has the last word.
2. **Choose the character**, from the company's personality.

| Feels | Tempo | Groove | Colours to start from |
|---|---|---|---|
| Confident, precise | 118 to 126 | Four on the floor, offbeat hats, syncopated bass | pluck, stab, round bass |
| Playful, warm | 98 to 112 | Loose kick and snare, swing .15 to .25 | string, epiano, mallet, snap |
| Calm, human | 84 to 100 | Half time, few drums, long notes | epiano, choir, string, sub bass |
| Fast, technical | 128 to 134 | Straight 16ths, tight claps | acid or fm bass, pluck, rim |
| Dark, serious | 100 to 120 | Low toms, wide gaps, reese bass | bell, organ, pad |
| Grand | 120 to 128 | Broken kick, late drop | choir, lead, stab, boom |

3. **Differ from the last film.** Open the `soundtrack.mjs` of earlier films next to this one. Change at least three of: tempo by 8 or more, key and mode, kick pattern, bass kind, lead instrument, shape of the motif.
4. **Lay out the sections** on whole bars, in groups of 2 or 4, so that every section starts on a cut.

| Section | What plays |
|---|---|
| Opening, 2 to 6 bars | The motif alone, then one layer at a time. No bass, no real kick |
| Last bar before the drop | Riser, thinner chords, then `m.drop(t)`: half a beat of total silence |
| Drop | `boom` and `crash` on the cut, full drums and bass. Keep the tune modest: weight does the work |
| Groove, in 2 bar steps | Every 2 bars something changes: chords come in, the tune drops an octave, a filter opens, a counter-rhythm answers |
| Breath, 1 to 3 bars | Drums and bass leave. The motif at half speed, one pad, one steady pulse |
| Peak, 3 to 4 bars | A second, bigger drop. Everything, plus a new tune on top that has not been heard before |
| End, 2 bars | One last hit, the home chord ringing, the motif slower. At least 2 seconds of tail |

5. **Give the story its own sounds.** An error is two wrong notes and `m.tapeStop(t)`. Being inside something is `m.muffle(from, to)`. Whatever happens on screen happens in the music on the same step.
6. **Run it, read the table, look at `out/music.png`, fix, repeat.** Expect four to eight rounds.

## The studio

`t` is in seconds, `m.T(bar, beat)`. `n` is a MIDI note: `m.note('D3')` is 50. `v` is loudness, about 0 to 1.2. Every option has a default.

| Notes | |
|---|---|
| `m.chord('Dm9', 3)` | Notes of a chord, lowest first, spread wide with no clashes. Kinds: m, 7, m7, maj7, 9, m9, maj9, add9, sus2, sus4, 7sus4, 9sus4, 6, 69, m11, 5, dim. `'F/A'` sets the bass |
| `m.bassOf('Dm9')` | Its bass note in the right range |
| `m.spell(text, 'D5', 'pentaMinor')` | Text or digits as a tune. Scales: minor, major, dorian, lydian, mixolydian, phrygian, pentaMinor, pentaMajor |

| Play | Sound |
|---|---|
| `pluck(t, n, v, { cut, dec, bell, pan, rev, dly })` | Glass and wood. `cut` is brightness in Hz, `dec` length |
| `string(t, n, v, { damp, bright })` | Plucked string: guitar, harp, koto |
| `epiano(t, n, v, { dec, bark })` | Electric piano |
| `mallet` `bell` `(t, n, v, { dec })` | Marimba, soft bell |
| `stab(t, notes, v, { cut, dec })` | Short bright chord |
| `pad(t, dur, notes, v, { cut: [from, to], att, rel })` | Wide warm chord whose filter moves |
| `choir(t, dur, notes, v, { vowel: 'ah' / 'oh' / 'oo' })` `organ(t, dur, notes, v)` | Voices, organ |
| `lead([[t, dur, n], ...], v)` | One singing voice that glides |
| `bass(t, n, dur, v, bright, kind)` | `round` `sub` `reese` `acid` `fm` |
| `kick(t, v, soft)` `snare` `clap` `snap` `rim` `hat` `ohat` `shaker` `(t, v)`, `tom(t, n, v)`, `tick(t, hz, v)` | Drums. A soft kick is a heartbeat and doesn't pump |
| `riser(t, dur, v)` `fall(t, dur, v)` `boom(t, v)` `crash(t, v)` | Builds and hits |
| `sound(t, dur, (s, i) => value or [l, r], { bus, pan, rev, dly, v })` | Anything else: a card reader's beep, a modem, a doorbell. Build at least one from the company's world |

| Patterns and shaping | |
|---|---|
| `m.drums(bar, { kick: 'x...x...x...x...', clap: '....x.......x...', hat: 'x-o-x-o-x-o-x-o-' }, v)` | 16 letters a bar: `x` hit, `X` accent, `o` medium, `-` ghost, `.` rest. Names: kick, thud (soft kick), clap, snare, snap, rim, hat, ohat, shaker |
| `m.seq(bar, 'x..x..x.', (t, v, i) => ...)` | The same for any instrument |
| `m.drop(t, beats)` | Silence that ends exactly at `t`. Sound effects keep out of it too |
| `m.silence(from, to, keep)` `m.tapeStop(t, dur)` `m.muffle(from, to)` | Shape the whole record |
| `setup` | `{ seed, space: reverb seconds, echo: beats, swing: 0 to .3, pump: 0 to 1, levels: { drums, bass, keys, pads, lead, fx, wet } }` |

## What goes wrong

- **The same tune at the same height for 40 seconds** tires people, even when it is good. Change its octave, filter, accents or instrument in every section. `compose.mjs` warns when one note never leaves.
- **Two notes a semitone apart** in one chord, or a bass note that isn't in the chord. Use `chord()` and `bassOf()`, and check tune notes against each chord by hand.
- **Machine-gun 16ths.** Give the four steps of a beat different loudness, about 1, .3, .6, .4.
- **Everything loud.** The drop is made by what was missing before it. The opening should sit 8 dB or more below the groove.
- **Too bright.** Films that spread sound dark: most of the energy is under 150 Hz. The first line of the table shows it.
- **Too much reverb in the groove.** Keep `rev` under .25 there, and save the long tails for the breath and the end.
- **Vocals, or anything that sounds like a known song.** Write new tunes.

If the user brings their own track, or asks for a library one, use `music.mjs` instead: see [sound.md](sound.md). You can't hear the result. Say so, and ask them to listen once.
