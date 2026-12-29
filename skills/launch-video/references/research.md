# Research

Goal: one true, specific, surprising thing about this company that can carry 35 seconds.

## Gather

1. Find the official domain by searching. Then capture it:
   `node SKILL/scripts/capture.mjs P https://company.com https://company.com/product https://company.com/customers https://company.com/pricing`
   Open the images in `assets/shots`. Read `research/site.json` for headings, copy, colours, fonts and logos.
2. Read further, with web search and fetch: product and docs pages, the latest launch posts and changelog, the about page, funding or annual posts, customer stories, the founder's own words, and what users say on X, Hacker News, Reddit or review sites.
3. Look at the company's own videos and social posts so you know its tone, and so you don't repeat what it already made.

## Answer these in P/research.md, each with a source URL

- What does it do, in words a 12-year-old follows?
- **The core act:** who does what to what, and what is different afterwards? Which real objects, gestures, materials and sounds belong to that act? Look at photos of the real thing. [world.md](world.md) turns this into the look of the film.
- Who uses it, and what was their day like before?
- What single action in the product feels like magic? List the exact steps and the exact UI labels.
- What can it claim that competitors can't?
- Three hard numbers, copied exactly, with dates. Prefer the company's own page. If sources disagree, use the company's or drop it.
- Which customers, partners and integrations does it name publicly?
- Its tagline and five phrases it uses about itself. Which words does it never use?
- Personality: playful, clinical, rebellious, calm?
- What visual thing does it own: a shape in the logo, a mascot, a colour, an interface pattern?

## brand.json

| Field | How to choose |
|---|---|
| `accent` | The colour people associate with the brand, from buttons, logo and CSS variables. Not the page background |
| `accent2` | Its second colour, or leave empty |
| `mode` | `light` or `dark`, the default look. Films can mix both with `theme` per scene |
| `top`, `bottom` | Optional background gradient. Keep it a whisper: near-white to a light tint of the accent |
| `logo` | The symbol alone, as SVG. Check it by rendering it. The capture script saves the site's logos, or use `fetch.mjs logo P <company>` (then copy it to `assets/logo.svg`) |
| `wordmark` | Symbol plus name, if there is one |
| `fonts` | The site's fonts if they are on Google Fonts, otherwise the nearest match. Commercial font to try instead: Söhne or Suisse → Inter Tight or Geist. Circular or Cera → Figtree or Outfit. Gilroy → Urbanist. GT America → Schibsted Grotesk. Canela or Tiempos → Fraunces or Newsreader. Avoid plain Inter for display type unless the brand uses it |

`node SKILL/scripts/fetch.mjs font P "Figtree" 400,500,600,700,800`. Do this for display, body and mono.

## Assets

- Logos of integrations: `fetch.mjs logo P slack notion figma`. Open each one: some are white and vanish on white.
- Photos: `fetch.mjs stock P "..." --n 6`. With a free `PIXABAY_API_KEY` or `PEXELS_API_KEY` it searches those libraries and `fetch.mjs video` also works. Without a key it uses CC0 photos, limited to 10 searches a day. Search for a moment ("nurse tired night shift"), not a concept ("healthcare"). Reject anything that looks like stock: grins at camera, handshakes, glowing brains.
- Cutouts: `fetch.mjs cutout P in.jpg out.png`. Pick a photo with one clear subject on a plain background: busy scenes come out see-through, and the command says so. Check the edges at full size.
- Product screens are the best asset you have. Capture docs, demos and public dashboards. Never log in to anything.
