# Voiceover

ElevenLabs reads the script. It needs the user's own key: `voice.mjs status` tells you if there is one. If not, show the user the two steps it prints and carry on. **Never ask for the key in chat, never print it, never look for one in other projects.** A film without a voice must still work, so never make the story depend on it.

## Should this film have a voice?

The user decides, in the first question of the skill. If nobody could answer: yes when a key is set, no when it isn't or when the idea is pure rhythm. X plays videos muted, so every scene must still make sense with the sound off.

## Write

- **Don't read the screen aloud.** The voice adds what the picture can't: the wit, the doubt, the reason. Screen: "Octopuses have three hearts*". Voice, after the asterisk lands: "Allegedly." One exception: the last line can be both seen and heard.
- 35 to 65 words for 35 seconds. The voice should talk for 40 to 65% of the film. Leave the drop, the biggest visual and at least two other moments to the music.
- Write for the ear: short sentences, contractions, one idea each. Read it in your head at normal speed. No lists, no slogans in a row.
- A callback beats a claim. Let a late line answer an early one.
- Spell out what could be misread: "one point three million", "A P I". Same rules on truth as the screen: every claim needs a source.

**Pick one of two jobs for the voice**, and keep to it:

- **Wit.** Few lines, a lot of air, for 20 to 40 second films. The voice comments, the picture tells.
- **Guide.** For 50 to 80 second product films. The voice walks through one real task, and every sentence is answered by an action on screen within half a second: "Need a change?" and the change happens. Use `s.said()` to lock them together. Questions work well, because the picture gets to answer.

## Cast

Decide the character before searching: who is this speaking, to whom, in what mood? Take it from the brand's own tone and the story, not from habit. A dry museum guide, an excited friend and a calm engineer make three different films. Avoid the big movie trailer voice.

```bash
node SKILL/scripts/voice.mjs find "warm dry curious storyteller" --accent british --n 6
node SKILL/scripts/voice.mjs audition P id1,id2,id3     # your real lines in each voice, on a page the user can play
```

`find` works without a key for the default voices. With a key it also searches the shared library, which needs a paid plan to use. Search by character, not only by accent: `--search deadpan`, `--search wry`. Voices the plan can't use are skipped in an audition. If it says the key is a free account and the user pays for ElevenLabs, the key came from another account: ask them to make one in the paid account and save it with `voice.mjs key`. If a key can't read the plan, record what the user tells you with `voice.mjs plan paid`. You can't hear them, so choose from the labels, shortlist two or three that differ in more than name, and run an audition. Who picks was also settled in that first question. If the user chooses, wait for their answer. If you pick, take the best fit and tell them how to change it. Never use a voice that imitates a real person without their permission.

## Put it in film.js

```js
voice: { id: 'JBFqnCBsd6RMkjVDRZzb', name: 'George', model: 'eleven_v4', settings: { stability: .42, style: .25 }, lines: [
  { at: .15, text: 'Octopuses have three hearts.' },
  { at: 2.3, text: '[dry] Allegedly.' },
  { at: 6.5, text: 'That star usually means... don\'t ask.', until: 9.1 },   // until = must be finished by
] },
```

`at` is in seconds from the start of the film. `voice` can also be `film => ({...})` to use `film.beat(n)`. Each line may set its own `settings`, `seed` and `gain`.

- **Direction:** `eleven_v4` and `eleven_v3` follow short tags such as `[whispers]`, `[dry]`, `[laughs]`. Use one or two per film. Punctuation also directs: `...` waits, a full stop lands. Other models get the tags removed.
- **Settings:** lower `stability` (.3 to .45) is livelier, higher (.6 and up) is steadier. `style` above .4 gets theatrical. `speed` runs from .7 to 1.2, and 1 is nearly always right.
- **Placement:** start 0.1 to 0.3s after the picture changes, not on the cut. Finish at least 0.4s before the drop (set `until`), because a word in the silent gap kills the hit: on a real film it cut the lift from 28 dB to under 9. Then let the drop play alone for a second. `qa.mjs` says so when the biggest lift is no longer on a cut.

## Make it

```bash
node SKILL/scripts/voice.mjs P --dry    # the script with estimated times. Free. Fix every TOO LONG first
node SKILL/scripts/voice.mjs P          # makes the lines and prints what each one used. Unchanged lines cost nothing
node SKILL/scripts/mix.mjs P            # places them, ducks the music under them, masters
node SKILL/scripts/render.mjs P --remux # film already rendered? this swaps the sound in seconds
```

Lines are trimmed, levelled and sped up by at most 8% to fit. If one is still marked too long, shorten the sentence. Don't raise `speed`. To redo a flat reading, change its `seed`.

To land a visual on a spoken word: `s.said(1, 'hearts', 1.2)` gives the scene time when line 1 says "hearts", or 1.2 until the voice exists.

## Before posting

- Tell the user which voice it is, how many characters were used, and that they should listen once.
- **Free ElevenLabs plan:** no commercial use, and "elevenlabs.io" must be in the video's title. Paid plans include a commercial licence. `status` and the sound credits say which applies.
- It's an AI voice. Say so where the platform asks.
