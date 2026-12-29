# The visual bar

What films that spread on X have in common, frame by frame.

## Ideas that lift a film above the rest

- **The company's core in every picture.** Hide the words and the logo: the objects and the way they move should still say what this company does. This is the difference between a beautiful film and a beautiful film *about them*. See [world.md](world.md).
- **One visual world.** Choose the light before the scenes: a coloured horizon under black, paper and ink, one flooding blue. Every scene lives in it, and it changes only when the story turns. Films feel expensive when a frame from second 5 and one from second 50 obviously belong together.
- **The logo is an actor, not a sticker.** It runs along a line and leaves the words behind it, arrives in pieces on a wall, gets worked out like a drawing, or grows from something in the story. Then it earns its last frame.
- **One object carries the cut.** A screen shrinks into a device, the device into a button, the button becomes the next scene. Aim for at least three cuts per film where something on screen survives the cut.
- **Three distances.** Show the product in the world (on a device), whole (the interface), and very close (one button, one row, one number). Close is where people start to believe it.
- **Make the claim physical.** "Too many tools" is a hundred cards tipping over. "All in one place" is tiles locking into a wall. If a line can only be shown as text, rewrite the line.
- **Things get made on screen.** Code turns into blocks, blocks into an interface. Finished screenshots that merely appear are the weakest option.
- **Two voices in type.** One clean sans for the facts and an italic serif for the feeling, on one or two words per film. Set `fonts.accent` in `brand.json`, unless the brand's own type already has this contrast.

## Where even famous films slip. Beat them here

Text at 3% of the frame height, unreadable on a phone. Interfaces too small to read. The same centred line fading in five times. Four seconds on one idea with nothing new. A spelling or grammar slip in the first line. A mix so quiet or so hot that it plays wrong next to other posts. A last scene that is only a logo on black for three seconds. Someone else's logo wall as the biggest visual. Fix every one of these before showing the film.

## Motion

- **Nothing is ever fully still.** Every scene has a slow push (on by default), and hero objects drift.
- **Fast out of the gate, long settle.** Use `outExpo`, `outQuint` and springs. Never linear, never plain ease-in-out for an entrance. Arrivals take 0.5 to 0.9s but cover 80% of the distance in the first 0.2s.
- **Hard cuts hidden inside motion.** The old scene accelerates away, the new one is already decelerating. No slow crossfades.
- **Overlap.** The next thing starts before the last one finishes. Stagger by 0.03 to 0.09s.
- **Real motion blur** comes from the renderer, so move things fast and far. Timid moves look cheap.
- **Cursors behave like people:** they arrive on an arc, pause, press, and something responds in the same frame.

## Type

- Display type is large (90 to 420px on a 1920 canvas), weight 500 to 700, tracking -0.02 to -0.05em. Medium weight at big sizes looks more expensive than black weight.
- The signature move: words land in the accent colour and ink sweeps across them (`.sweep()`). Use it on the lines that matter, not all of them.
- Lines grow word by word and re-centre as they grow (`.grow()`).
- Smallest readable text is 28px. Everything must survive a phone screen: UI text that matters is 40px or more.

## Colour and light

- One accent, used for the thing you want people to look at. The rest is ink, paper and tints.
- Backgrounds are never flat: a whisper of gradient plus one texture (dot field, grid, glow or photo). Never two loud textures at once.
- Shadows are wide, soft and offset down. Coloured halos only around the hero.
- Mix worlds: light scenes, dark scenes, one scene flooded with the accent, one in 3D, one photographic if it suits the story.

## Composition

- One focal point per moment, taking 40% or more of the frame. If someone paused here, would they screenshot it?
- Let things leave the frame. Crop windows, bleed type, overlap layers. Everything neatly centred and contained looks like slides.
- Use depth: background, type, subject, foreground cursor. Type passing behind a cutout is always worth it.
- Keep key text inside a 90px margin.

## What makes it look cheap. Check for each one

Floating cubes, particles, ribbons, rings or a globe that could belong to any tech company. Grey placeholder boxes. Emoji as icons. Purple-blue gradients nobody asked for. The same entrance on every scene. Tiny centred text in an empty frame. Rounded cards in a grid. Text over a busy photo without a grade. Low-resolution logos. Logos invisible on their background. Misaligned labels. Colliding cursors. A blank frame at the start of a scene. Straight-on product screenshots with unreadable text: crop to the part that matters or rebuild it.
