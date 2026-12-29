# The company's core, in every picture

Someone who sees five frames with no words and no logo should be able to guess what the company does. Not because the film explains it, but because everything on screen comes from that world and moves the way that business moves.

**Indirect, not literal.** A payments film doesn't need raining dollar signs. It needs things that get handed over, tapped, accepted and settled. Show the act, never a clip-art symbol of the act.

## 1. Name the core act

One sentence in `research.md`: who does what to what, and what is different afterwards. A verb, not a category.

| Weak | Strong |
|---|---|
| "Payments infrastructure" | Money leaves one person's hand and lands safely in another's, in a second |
| "Database platform" | Something is put away once and is there for everyone, exactly as it was left |
| "Search engine" | A question goes in, and one answer comes out of millions of pages |

## 2. Build the kit from it

Fill in this table in `storyboard.md`, before any scene. Look at the real thing first: the objects people touch, how they behave, the sounds they make.

| | Payments | Hosting | Design tool | Delivery | Security | AI agent |
|---|---|---|---|---|---|---|
| **Objects** | Card, terminal, receipt, coin edge, till drawer, ledger line | Server blades, cables, doors, lights that go green | Handles, pins, layers, paper, swatches | Parcel, label, route, doorstep | Lock pins, keys, seals, one door in a wall | Desk, inbox, tools on a wall, handover notes |
| **Motion** | Tap, pass over, land, settle, stack | Push, plug in, switch, spread outwards | Snap, align, duplicate, nudge | Pick up, sort, travel, arrive | Turn, click shut, refuse, let one through | Read, reach for a tool, act, hand back |
| **What a cut is** | A payment travelling from one scene to the next | A deploy: the old version slides out, the new one is live | A layer lifted off to show the next | The parcel leaves this frame and enters the next | A door closing behind you | One task finished, the next one picked up |
| **Material** | Embossed plastic, foil, thermal paper | Brushed metal, glass, indicator light | Paper, ink, acetate | Cardboard, tape, rubber belt | Steel, wax | Paper notes, soft light |
| **Sound** | Chip beep, paper tear, coin on wood | Relay click, fan rising | Snap, pencil | Tape, scanner, doorbell | Tumblers, bolt | Page turn, key taps |

Any other company: build its column the same way. Two questions that open it up: *what would be on the desk of the person who did this job fifty years ago?* and *what does the customer's hand do at the exact moment it works?*

## 3. Put it in the film

- **One hero object from that world, custom built** in 3D (`s.three`), detailed enough to look at for five seconds: the bevel of the card, the chip, the perforation of the receipt. It appears in the first three seconds, and it comes back.
- **At least two of every three scenes** show the act happening. In the rest, the light, the material or the movement still comes from the kit.
- **At least three cuts are the act itself.** The card taps, and the tap opens the next scene.
- **Numbers sit on things from that world.** A volume figure is a receipt that keeps printing, not a big white number over an abstract field.
- **Scale is the act repeated.** Not a crowd of cubes or a glowing globe: thousands of taps, each one landing.
- **Type can take part.** A total rolls like a till. A line is torn off like a receipt.
- **The ending completes the act.** The payment lands, and what it leaves behind is the logo.
- **The product is still real.** Rebuilt screens and true details sit inside this world.

A clever idea about something else (music, sport, space) is welcome as the way in, but the objects that carry it must belong to the company. If the idea needs a drum machine, card readers are the drum pads.

## 4. The wordless test

```bash
node SKILL/scripts/render.mjs P --stills <one time per scene> --wordless
```

This hides all words and logos (words painted onto a 3D object stay, so discount those). Read the contact sheet in `out/wordless` as a stranger and write down which industry each frame could belong to.

- Fewer than two in three frames point at the company's world: change the objects, not the captions.
- A frame would suit any tech company (floating cubes, particles, gradient ribbons, a globe, abstract rings): replace it, or make its pieces out of the kit.

Do it twice: on the first stills, while change is cheap, and again before the final render.

**Learn from this one.** A film for a payments company turned its test card number into a beat. The idea was right and the music was loved. But the hero was a drum machine, scale was a field of cubes and a globe, and with the words hidden it looked like a music app. The same film with card terminals as the pads, receipts printing in time and money crossing every cut would have said "payments" in every frame.
