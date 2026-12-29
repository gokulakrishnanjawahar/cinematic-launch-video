# Effects

The stage is 1920x1080, origin top left. All times are seconds **from the start of the scene**. Everything is a pure function of time: never use `Date`, `Math.random`, CSS transitions or timers. Use `rng(seed)`.

## Film

```js
import { ease, icon, alpha, mix, rng, spring, prog, lerp, clamp, wobble } from '/engine/index.js';
import { BPM, LEN, T } from '/project/score.mjs';        // the clock shared with the music, see composing.md
export default {
  bpm: BPM, beatOffset: 0, duration: LEN,
  scenes: film => [
    { id: 'hook', from: T(0), to: T(2), theme: 'dark', in: {...}, out: {...}, build: s => { ... } },   // T(bar, beat) is in seconds. build may be async
  ],
};
```

Scene options: `theme` is `light`, `dark`, `accent` or `{ ink, top, bottom, surface, line }`. `push` is the slow zoom per second (0.012 by default). `still: true` turns it off. `z` sets the stacking order when scenes overlap.

**Transitions**, `{ type, dur, dir, ease }`:

| Type | Set on | Look |
|---|---|---|
| `blur` | out and in | Defocus through the cut |
| `zoom` | out and in | Punch forward through the frame |
| `pull` | out and in | Fall back out of the frame |
| `whip` | out and in | Content flies sideways, background holds |
| `spin` | out and in | Twist through the cut |
| `flash` | out and/or in | White hit |
| `push`, `lift` | **in** only | Whole frame slides sideways or up |
| `iris` (`x`, `y`), `wipe` | **in** only | New scene opens from a point, or wipes across. Give `iris` a `w`, `h` and `radius` and it opens out of a button, card or pill of that size |
| `fade`, `black` | out | Content fades, or fade to black (film end) |

`s.said(line, 'word', fallback)` is the scene time when the voiceover says a word, see [voice.md](voice.md).

Scene values: `s.accent s.accent2 s.ink s.muted s.surface s.line s.dark s.dur s.beat(n) s.at(globalSeconds) s.brand`.

## Nodes

Everything visible is a node, and every method chains.

| Method | What it does |
|---|---|
| `.key([[t, {x, y, s, r, o, blur, rx, ry, sx, sy, skew}, ease], ...])` | Absolute keyframes. The ease belongs to the arrival at that key |
| `.pop(at, {from, f, z, blur})` `.rise(at, {y, x, dur, blur})` `.settle(at, {from, blur, dur})` `.fade(at, dur)` `.spring(prop, from, at)` | Entrances |
| `.drift({x, y, r, speed, seed})` `.push(rate)` `.press(at, depth)` | Life |
| `.out(at, 'blur' / 'up' / 'down' / 'shrink' / 'zoom' / 'fade', dur)` | Exit |
| `.mod((t, st) => { st.x += 10 })` | Any custom motion. Change `st`, don't replace it |
| `.tick(t => ...)` | Runs after drawing. Use for DOM changes, e.g. `n.el.style...` |

Eases: `linear in out inOut outQuint inQuint inOutQuint outExpo inExpo inOutExpo sine outBack hold`.

Basic makers: `s.div(html, css, {x, y, ax, ay, parent})`, `s.img(src, css, st)`, `s.group({x, y})`, `s.card(html, {w, h, ...})`. Pass `parent: group` to nest, and coordinates become relative to the group. `ax, ay` set the anchor (0.5 is the centre). `s.on(t => ...)` runs every frame. `await s.svg(src)` returns an SVG element to animate by hand.

## Kinetic type

`const h = s.text('Ship it *tonight*', { x, y, size, weight, align, max, leading, tracking, color, font, by })`
Markup: `*bold*  ^accent^  ~dim~  _second face_  \n`. The second face is `fonts.accent` in `brand.json`, set in italics: `fetch.mjs font P "Instrument Serif" 400 --italic`. `by: 'char'` splits into letters, which `type` and `scramble` need. For `align: 'left'`, x is the left edge.

| Method | Look |
|---|---|
| `.in(kind, {at, stagger, dur})` | `rise blur drop pop mask flip scatter track swing arc`. `arc` swings letters up a curve into the line, use it with `by: 'char'` |
| `.sweep({at, dur, from, to})` | Lands in the accent colour, ink floods across |
| `.grow({at, stagger, beats: [t, ...]})` | Words join one by one and the line re-centres |
| `.paint(node, {at, dur, rest})` | The logo or any node runs along the line and leaves the words behind it. `rest`: `away`, `start` or `end` |
| `.type({at, cps, recentre, caret, hide})` | Typewriter with a gradient caret. `h.typedAt` is when it ends |
| `.scramble({at, dur})` | Noise locks into words |
| `.split({at, after, gap, close})` | The line opens after word `after` so an object can sit inside it |
| `.wave({at, dur, amp})` | Words hop as something passes under them |
| `.shimmer({period})` | Light passes through dim text, for thinking states |
| `.outAll('up' / 'down' / 'blur', {at})` | Words leave one by one |
| `.word(i)` | The nodes of one word, to animate by hand |

They stack: `.grow().split().sweep()`.

## Backgrounds

`s.dotMatrix({density, opacity, mask})` living halftone. `s.dotGrid()` `s.lines()` `s.glow({colors, opacity})` drifting light, best on dark. `s.discs()` behind an end logo. `s.grain({opacity})` film grain.
`s.photo(src, {dim, from: {s, x, y}, to, tint, pos})` graded still with a camera move. `s.clip('assets/media/name', {dim, start})` real footage (extract it first with `fetch.mjs clip`).

**Light, best on near-black:** `s.horizon({colors, height, opacity})` coloured light rising from below and slowly changing. `s.bloom({at, dur, colors})` rings of colour bursting outward until they fill the frame, for the moment something gets made or right before a bright scene. `s.comet(d, {at, dur, len, width})` a white-hot line of light travelling along any path. `.head` is where it is now.

## Camera

`s.camera([[0, {s: 1.4, x: 700, y: 500}], [1.2, {s: 1, x: 960, y: 540}, 'outExpo']])` where x, y is the point in the centre of the lens. `s.shake(at, amp, dur)` on impacts.

## Product and interface

| Call | Notes |
|---|---|
| `s.cursor({kind: 'arrow' / 'hand', label, color, size, path: [[t, x, y, ease], ...], clicks: [t], tilt})` | `label` makes a named multiplayer cursor |
| `s.select(target, {handles: 'square' / 'round' / 'ticks', pad, fill, at, until})` | Selection frame that follows any text or node as it changes |
| `s.ripple(at, x, y)` | Click ring |
| `s.browser(src, {w, h, url, scroll: [[t, px], ...], dark, x, y, parent})` | Real screenshot in a window |
| `const g = s.tilt3d({x, y, rx, ry, r})` | Then `s.browser(..., {parent: g, x: 0, y: 0})` for perspective |
| `s.prompt(text, {at, cps, send, w, h, size})` | Types and sends. `.sent` is the time it is sent |
| `s.choices(title, items, {pick, click, cols, h, size})` | A hand picks one |
| `s.slider(title, {from, to, fmt, tags, drag, dur, fill})` | A hand drags, the number follows |
| `s.toast(title, body, {ico, at, x, y})` | Notification |
| `s.count(to, {from, fmt, at, dur, size, y})` | Rolls up and lands with an impact |
| `s.bars(data, {labels, hi, w, h})` | Growing bar chart. Real data only |
| `s.chip(label, {ico, img, size, bg})` `s.badge(img, {d, cover, halo})` `s.tile(img, {d})` | Pills, round logos, app icons |
| `s.code(src, {x, y, size, cps, blur, opacity, scroll})` | Code writing itself. Blur it to sit behind type |
| `s.crosshair(label, {x, y, w, h, ico, at})` | Survey lines and a glass label, for photos |

`icon(name, size, color)` gives an SVG string: `up right check plus x clock globe bolt search lock chart play spark mail terminal branch`, or pass any 24x24 stroke path.

## Groups in motion

`s.orbit(nodes, {x, y, rx, ry, speed, spin, spokes, collapse})` circles a centre, and `collapse` sucks everything in before a cut. `s.rail(nodes, {dx, dy, speed})` diagonal stream. `s.fan(nodes)` hand of cards. `s.marquee(nodes, {y, speed})` endless row. `s.wires(hub, nodes, {at, stagger})` curved connections with travelling pulses. `s.draw(d, {at, dur, arrow, dash, undo})` any path that draws itself. `s.glyphArc({glyphs})` symbols marching on an arc. `s.brackets(text)` brackets closing around a line. `s.scribble(text, {word, at})` a fast hand-drawn underline (`word: -1` is the last word).

In real depth:

- `s.row3d([{label, img}, ...], {copies, focus, x, y})` a long row of glass cards in perspective, and a wave lifts the one in focus. `focus: [[t, index], ...]` steers it. For "so many".
- `s.tileWall({src, cols, rows, block, leave})` tiles fly out of the dark and lock into a curved wall, the logo in pieces across the middle. `leave` blasts it apart. Give it a white logo.
- `s.ring3d(nodes, {rx, ry, speed, tilt, out})` screens or photos circling in depth, with a line of type in the middle.
- `s.slabs({n, top})` glass plates dropping into a stack, for layers. `top` is HTML for the top plate.
- `s.wheel(items, {pick, notes, at, dur})` a picker drum that spins and stops on one. `.lands` is when.

Pass fresh nodes: `s.orbit(names.map(n => s.badge(logo(n), { d: 150 })))`.

## Subjects and 3D

- `s.cutout('assets/media/person.png', {x, y, h, at})` stands on y. Add big type **before** it so the type passes behind.
- `s.logo({mode: 'assemble' / 'draw' / 'mask' / 'pop', h, y, src})`.
- `s.blueprint({h, at, dur})` the logo worked out like a drawing: guide lines, corner points, traced edges, then colour. Best with geometric marks.
- `await s.device(screenshot, {kind: 'laptop' / 'phone' / 'tablet' / 'monitor', x, y, w, h, pose, scroll})` the product on a lit, turning device. The laptop opens by itself. `pose: [[t, {rx, ry, s, x, y}, ease], ...]` in degrees moves it, `scroll: [[t, px], ...]` scrolls the page. Use a phone-width capture for the phone.
- `s.buildup(screenshot, {w, pieces: [[x, y, w, h], ...], at, stagger})` a real screenshot that makes itself: blocks of brand colour slide in and resolve into the interface. Measure the pieces on the image, in its pixels. `.done` is when it is whole.
- `await s.logo3d({material: 'gloss' / 'matte' / 'metal' / 'chrome', turns, depth, w, h})` your logo as a lit, bevelled object. Needs an SVG with solid fills.
- `await s.keyring({x, y, w, h, tileColor, discColor})` a swinging keyring where x, y is the ring's centre, so it can sit inside a `.split()` line.
- `await s.three({w, h, build: (scene, cam, THREE) => { ...; return t => { ... } }})` anything else, with studio lighting already set up. Use it to build this company's own object.

## Making your own

```js
const n = s.div(svgString, { width: '400px' }, { x: 960, y: 540 }).rise(.2);
n.tick(t => n.el.querySelector('path').style.strokeDashoffset = 900 * (1 - ease.outExpo(prog(t, .4, .9))));
s.cue(.4, 'swipe');
```
