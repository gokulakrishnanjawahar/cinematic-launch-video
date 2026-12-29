# Cinematic Launch Video

**Give Claude Code a company name. Get a launch film.**

![Clips from four films made with this skill](docs/demo.webp)

Claude researches the company, writes a story that only fits that company, builds the film in code, composes original music for it, checks its own frames and hands you a 1080p60 MP4 ready to post.

No templates, no video editor and no npm packages.

## Quick start

**1. Get the tools.** You need [Claude Code](https://claude.com/claude-code), [Node](https://nodejs.org) 22 or newer, ffmpeg, and Chrome, Edge, Brave or Chromium.

| System | Command for ffmpeg |
|---|---|
| macOS | `brew install ffmpeg` |
| Ubuntu, Debian | `sudo apt install ffmpeg` |
| Windows | `winget install ffmpeg` |

**2. Install the skill.** Type these inside Claude Code, one at a time:

```
/plugin marketplace add gokulakrishnanjawahar/cinematic-launch-video
```
```
/plugin install launch-video@cinematic-launch-video
```
```
/reload-plugins
```

**3. Ask for a film.** Open Claude Code in any folder and say:

```
Make a launch video for Supabase
```

Claude asks whether you want a voiceover, then gets to work. Your film lands in `launch-videos/supabase/out/final.mp4`.

<details>
<summary><b>Install without the plugin system</b></summary>

<br>

This gives you the short command `/launch-video Supabase`.

macOS and Linux:

```bash
git clone https://github.com/gokulakrishnanjawahar/cinematic-launch-video
mkdir -p ~/.claude/skills
cp -r cinematic-launch-video/skills/launch-video ~/.claude/skills/
```

Windows PowerShell:

```powershell
git clone https://github.com/gokulakrishnanjawahar/cinematic-launch-video
New-Item -ItemType Directory -Force "$HOME\.claude\skills"
Copy-Item -Recurse cinematic-launch-video\skills\launch-video "$HOME\.claude\skills\"
```

Then start a new Claude Code session.

</details>

## Every film gets its own idea

| | |
|---|---|
| ![Perplexity film](docs/films/perplexity.jpg) | ![Retrack film](docs/films/retrack.jpg) |
| **Perplexity.** Every bold claim gets an asterisk: says who? Perplexity is the asterisk that answers. | **Retrack.** An AI agent wears a new-hire badge that says DAY 1 forever, until it can remember. |
| ![Stripe film](docs/films/stripe.jpg) | ![Supabase film](docs/films/supabase.jpg) |
| **Stripe.** The 4242 test card has sixteen digits. So does a bar of music. The card number becomes the beat. | **Supabase.** An idea on Friday at 6:04 PM is a live app by Sunday at 11:58 PM. |

The Perplexity, Stripe and Supabase films are unofficial demos, not made or endorsed by those companies.

## What happens when you ask

1. **Research.** Claude reads the company's site, product and docs, and collects the real logo, colours, fonts and screenshots. Every fact is saved with its source.
2. **Story.** It writes three concepts and keeps the strongest. If the script still works with a competitor's name in it, it starts again.
3. **The company's world.** It names what the company really does and builds the objects, movements and cuts from that. Later it hides every word and logo and checks that the pictures still say so.
4. **Music.** It composes a new score, with a tune that comes from the company. Drops and cuts land together because picture and music share one clock.
5. **Picture.** Kinetic type, product screens, cursors, real 3D, camera moves and motion blur.
6. **Voice and sound.** An optional voiceover, and effects placed to the frame and tuned to the music.
7. **Review.** At least three rounds of looking at frames and fixing the weakest moments, then the final render.

**Allow plenty of time and tokens.** Claude looks at many frames and redoes what isn't good enough, so a film uses far more of your Claude plan than a normal chat. The final render alone takes about 5 to 15 minutes on a laptop.

## Direct it

Say what you want in the same message:

```
Make a launch video for Linear. Dark and calm, focus on speed, under 25 seconds, no voiceover.
```

Then ask for changes in plain words: "make the opening faster", "bigger drop at the reveal", "swap the third scene for the mobile app".

## Optional extras

Everything works without these.

### Better sound effects (free, a few clicks, once)

The first time you make a film, a checklist opens in your browser. Click a row, and Pixabay opens at the right search. Download a sound you like, and the skill trims, levels and files it. Every later film reuses that library.

Pixabay has no audio API and blocks scripts, so this part needs a person. Skip it and the skill uses CC0 (public domain) sounds instead.

### Voiceover with ElevenLabs

Say yes to a voiceover and Claude writes the script and casts a voice that suits the company, or lets you choose from three that read your film's own lines.

You need an [ElevenLabs](https://elevenlabs.io) key. Claude shows you one command to run in your own terminal, where you paste the key. **Never paste the key into the chat.** It stays in `~/.launch-video/.env` on your computer and is only sent to ElevenLabs. When you create it, allow Text to Speech, Voices (read) and User (read).

A film uses roughly 300 to 1,000 characters. The free plan doesn't allow commercial use and needs "elevenlabs.io" in the video title.

### Other settings

| Setting | What it adds |
|---|---|
| `PIXABAY_API_KEY` ([free](https://pixabay.com/api/docs/)) or `PEXELS_API_KEY` ([free](https://www.pexels.com/api/)) | Stock footage and more photos. Without one, photos come from CC0 sources, limited to 10 searches a day |
| [uv](https://docs.astral.sh/uv) | Cutting people and products out of photos. The first use downloads a 170 MB model |
| `CHROME_PATH` | The path to your browser, if it isn't found |
| `LAUNCH_VIDEO_HOME` | Where your sound library and key are kept. Default: `~/.launch-video` |

## If something goes wrong

| Problem | Fix |
|---|---|
| Not sure what is missing | Ask Claude: "run the launch video doctor script". It checks every tool and says how to install what's missing |
| Claude doesn't know the skill | Run `/reload-plugins` or start a new session |
| Browser not found | Install Chrome, or set `CHROME_PATH` |
| ElevenLabs refuses a voice | Free accounts can't use library voices. Ask for a different voice, or use a key from a paid account |
| The session stopped halfway | Ask Claude to carry on with the film in `launch-videos/<company>`. The research, story and scenes are saved there |

Built and tested on macOS. Linux and Windows are supported in the code but not tested yet, so reports are very welcome: [open an issue](https://github.com/gokulakrishnanjawahar/cinematic-launch-video/issues).

**Update** by running these in your terminal, then restarting Claude Code:

```bash
claude plugin marketplace update cinematic-launch-video
claude plugin update launch-video@cinematic-launch-video
```

**Remove** with `claude plugin uninstall launch-video@cinematic-launch-video`.

## Before you post

- **Say it's unofficial** if you don't work there. Films show the company's name, logo and screenshots, which belong to that company.
- **Check the facts.** Claude lists its sources in `research.md`. Read them yourself.
- **Listen once.** Claude can measure sound but can't hear it.
- **Credit what needs it.** `CREDITS.md` and `out/sound-credits.md` list what the film used.

## For developers

Each film is a folder you can edit by hand: `brand.json` (look), `film.js` (picture), `score.mjs` (the shared clock) and `soundtrack.mjs` (music). Run these from `skills/launch-video` in a clone of this repo, where `<film>` is the path to a film folder:

```bash
node scripts/doctor.mjs                      # check your setup
node scripts/compose.mjs <film>              # play and measure the score
node scripts/mix.mjs <film>                  # add sound effects and voice
node scripts/render.mjs <film> --preview     # play and scrub in your browser
node scripts/render.mjs <film> --every 0.5   # contact sheet
node scripts/render.mjs <film> --draft       # quick 540p cut
node scripts/render.mjs <film>               # final film
```

| Folder | What is in it |
|---|---|
| [`SKILL.md`](skills/launch-video/SKILL.md) | The steps Claude follows |
| [`references/`](skills/launch-video/references) | Guides on research, story, sound and quality, [every effect](skills/launch-video/references/effects.md), [every instrument](skills/launch-video/references/composing.md) and worked examples |
| [`engine/`](skills/launch-video/engine) | Draws the film in a browser, frame by frame |
| [`scripts/`](skills/launch-video/scripts) | Capture, compose, mix, check and render |

Pull requests are welcome. For anything visual, include a before and after frame.

## Licence

[MIT](LICENSE). [three.js](https://threejs.org) is included under its own MIT licence. Sounds, photos, fonts and logos are downloaded while a film is being made and keep their own licences. The MIT licence doesn't cover the company names and logos shown in the example films.
