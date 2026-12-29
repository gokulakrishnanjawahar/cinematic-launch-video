# Sound

## The music is the film's spine

Measured across launch films that spread on X (20 to 88 seconds, with and without a voice), the soundtracks share this:

| | What they do |
|---|---|
| Tempo | 105 bpm for calm, voice-led films. 117 to 123 for confident ones. 128 to 130 for energy |
| Pulse | Steady and minimal, 5 to 8 hits a second. Tech house, deep house, electro. Few or no sung vocals |
| Tone | Sub and bass carry it, everything above 2 kHz is quiet. Dark and round, never tinny. Bass in the middle of the stereo field |
| The lift | Every one of them jumps by **9 dB or more within half a second**. The best ones do it exactly on a cut: the first cut, the logo or the reveal |
| Holding back | The strongest openings have no bass at all until that jump. Between sections, bass and drums drop out for 1 to 3 seconds, then return on a cut |
| Groove | Once it opens, it stays level, within about 2 to 5 dB. It doesn't wander |
| Ending | Drums and bass leave in the last 2 to 9 seconds, and the end rings out instead of being faded down mid-bar |

**Write the score yourself: [composing.md](composing.md).** That is the default for every film.

## Only when the user brings a track, or asks for a library one

No finished track does all this at the times your story needs. So edit it. Run `music.mjs P track.mp3` (a file of theirs), `music.mjs P` (the newest Pixabay track) or `music.mjs P --cc0`.

`music.mjs` prints tempo, key, energy per bar, and a fit score against those films. Then write the edit in `film.js`, in beats:

```js
music: { arc: [[0, 'quiet'], [16, 'break'], [20, 'full'], [56, 'build'], [64, 'peak'], [74, 'end']] },
```

| Mood | What the mixer does with the track |
|---|---|
| `quiet` | Finds a sparse part, takes the bass out, sits 11 dB down. For the opening |
| `build` | A part that climbs, bass thinned, getting brighter and louder |
| `break` | Drums and bass gone. The breath before something big |
| `full` | The strongest steady part. The groove |
| `peak` | The biggest part of the whole track |
| `end` | One last downbeat, then only its reverb. Put it about 2 seconds before the film ends, on the logo |

- `quiet`, `build` or `break` followed by `full` or `peak` makes a **drop**: the last half beat goes silent, then everything returns on the cut. Echoes and lead-ins of effects are held back in that gap too. `gap: 1` makes that silence a whole beat, `gap: 0` removes it. The picture must be there on the hit: start entrances about 0.1s before the cut (`pop(-.12)`), so the first frame isn't empty.
- Place the arc from the storyboard: `full` starts on the reveal, `peak` on the biggest picture, a `break` under the emotional or funny line. One big drop and one second lift is right for 35 seconds. Longer films get a `break` every 15 to 20 seconds.
- Start sections on multiples of 4 beats from the previous section, so phrases stay whole.
- The mixer cuts on bar lines, matches levels between sections, pulls the tone towards the range above, centres the bass, and tunes `sub`, `ding` and `shimmer` to the track's key. Turn off with `music: { tone: false }` or `s.cue(t, 'ding', { tune: false })`.
- `music.gain` moves the music against everything else (1 is the default).
- Under a voice, the mids step back by about 12 dB and the bass by about 4, so the beat keeps going. `mix.mjs` prints how far the voice sits above the music: 8 to 14 dB is right.

**Choosing the track matters more than editing it.** Ask for 2 or 3 downloads and run `music.mjs --rank`, which scores the whole library. Look for a clear beat, a bass line, a sparse intro and at least one breakdown, 2 minutes or longer. Search phrases to try: "minimal tech house", "deep house instrumental", "dark electro minimal", "future garage", "ambient electronic beat" for calm films. Skip anything described as corporate, uplifting, epic trailer or ukulele. Don't reuse the track of the last film.

After mixing, `qa.mjs` prints where the sound lifts and warns when it never opens up, when the lift misses a cut, or when it stops dead.

## Effects

Effects add most of their own cues. Add more with `s.cue(time, kind, { gain, pitch, pan, len })`, time in scene seconds.

| Kind | Use |
|---|---|
| `whoosh` | Scene changes and big moves. Its loudest point lands exactly on the cue |
| `swipe` | Small fast moves |
| `impact`, `sub` | Logo and number landings. Use both together, two or three times per film at most |
| `riser` | The build before a drop. `len` is how long it builds, and it ends at cue + len |
| `pop`, `tick` | Chips, cards and words arriving. Raise `pitch` a little on each one in a series |
| `click`, `key`, `slide` | Cursor, typing, dragging. Always in sync with the picture |
| `ding` | Success and notifications. Once |
| `glitch`, `shimmer`, `keys`, `shutter` | Decoding text, glow, the keyring, photo cuts |

- Every visible action makes a sound, and nothing makes a sound without a visible cause.
- Moving transitions get a soft whoosh by themselves. Silence one with `in: { type: 'blur', sound: false }`, and leave a few cuts silent so the loud ones count.
- Pan with position: left objects `pan: -.4`, right objects `pan: .4`.
- With a voiceover, effects drop by about 3 dB while someone speaks. That is automatic. Don't stack loud effects under a line. See [voice.md](voice.md).
- For one-off moments on top of the arc, in seconds: `shape: [[6, 7.95, 'muffle'], [23.8, 24, 'silence']]`. Muffle is the sound of music through a wall, good for being inside something, typing or thinking.
- Leave air. Two or three loud effects per film, and at least two moments where the music plays alone.

## Sources

1. **Pixabay (best).** `sounds.mjs pixabay --music "..."` opens a checklist. The user clicks a row, downloads, and the file is trimmed, levelled and filed in `~/.launch-video`. That library is reused for every later film. The Pixabay Content License allows use inside videos without credit. It doesn't allow sharing the files on their own, so never copy the library into a repository.
2. **CC0 (automatic).** `sounds.mjs cc0` and `music.mjs P --cc0`, which prints the list with fit scores. A fixed list of public-domain sounds and tracks. No account, no credit needed.
3. **The user's own files.** `sounds.mjs add impact hit.wav`, `music.mjs P track.mp3`.

You can't hear the mix, so check what you can measure: `mix.mjs` prints loudness, `qa.mjs` checks cuts against the beat, and `out/cues.json` lists every cue. Say plainly that the user should listen once before posting.
