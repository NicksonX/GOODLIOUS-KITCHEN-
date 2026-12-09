# Goodlicious brand

A small identity system for the website. Concept only: the owner should approve it and have the name and logo checked for conflicts (trademark search with the Nigerian Trademarks Registry, and a quick check of local food brands) before commercial launch. Nothing here claims legal clearance.

## The idea

**Seeds.** The wordmark is hand-built from simple round strokes, so it feels friendly and fed, not corporate. The two dots on the i's and the drop at the end of the g are palm-gold "seeds". The same seed shows up around the site as bullet points, status dots and the tied-circle pattern.

That pattern comes from adire oniko, the Yoruba tie-dye technique where small seeds are tied into cloth before dyeing to leave rings. It ties the brand to something Nigerian without using a flag or a cliché.

**The ticket.** Event bookings start with an invitation card (the IV), so the quick-start form, the request receipt and the quote are styled as tickets with side notches and a perforated tear line.

## Logo files

All in `public/brand/`. Editable SVG, generated from geometry by `tools/logo.py`. Change the colours or spacing there and rerun `python3 tools/logo.py public/brand`.

| File | Use |
|---|---|
| `goodlicious-logo.svg` | Main horizontal lockup: icon plus wordmark, red on light backgrounds |
| `goodlicious-logo-reverse.svg` | On red, green or photo backgrounds |
| `goodlicious-logo-mono.svg` | One colour (ink), for stamps, receipts, single-colour print |
| `goodlicious-wordmark.svg` / `-reverse` / `-mono` | Wordmark alone, when the icon is already nearby |
| `goodlicious-icon.svg` | Compact icon: favicon, social avatar, app icon |
| `goodlicious-icon-mono.svg` | One-colour icon |
| `icon-192.png`, `icon-512.png` | PNG app icons for the web manifest |

`src/app/icon.svg` and `src/app/apple-icon.png` are the favicon and home-screen icon. `src/components/logo.tsx` has the same artwork inline for the header and footer.

### Clear space and minimum size

- Keep clear space around the logo equal to the height of the "o" (about a third of the icon height) on every side.
- Horizontal lockup: at least 120 px wide on screen, 30 mm in print.
- Wordmark alone: at least 90 px wide.
- Icon: works down to 16 px. Below 24 px, use the icon alone, never the wordmark.
- Don't stretch, outline, add shadows, recolour the seeds, or put the red logo on red or green. Use the reverse version instead.

## Colour

Red, yellow and white are the core, as briefed. Research on food branding is consistent that bright red and yellow over large areas read as fast food (McDonald's, Burger King), and that saturated colours tire the eye at scale. So the palette follows a 60-30-10 split: warm whites carry most of the page, butter and kraft tones support, and the strong red and gold are kept for actions and accents. Leaf green, the colour of ugu and plantain leaves, grounds the page in the footer and answer cards. It is a warm, yellow-leaning green, chosen to stay clearly apart from Chowdeck's teal-leaning green.

| Token | Hex | Role |
|---|---|---|
| `paper` | `#FFFCF5` | Page background (60%) |
| `white` | `#FFFFFF` | Cards, forms |
| `palm-soft` (butter) | `#FFF1CC` | Hero and soft panels (30%) |
| `line` (kraft) | `#E6D8C3` | Borders, dividers |
| `pepper` (stew red) | `#B8261E` | Primary buttons, key words (10%) |
| `pepper-dark` | `#962018` | Hover, error text |
| `palm` (palm gold) | `#F6B135` | Seeds, highlights, secondary buttons |
| `leaf` | `#2D5A27` | Footer, answer cards, selected chips |
| `ink` | `#2A1A14` | Text, outlines |
| `ink-soft` | `#5C4A41` | Secondary text |
| `blush` | `#FBE7E3` | Error and warning backgrounds |

### Contrast (WCAG 2.2)

| Pair | Ratio | Use |
|---|---|---|
| ink on paper | 16.3 : 1 | All text |
| ink-soft on paper | 8.2 : 1 | Secondary text |
| white on pepper | 6.3 : 1 | Button labels |
| pepper on paper | 6.2 : 1 | Red text, any size |
| pepper on butter | 5.6 : 1 | Red headline on the hero |
| ink on palm | 9.0 : 1 | Gold buttons |
| white on leaf | 8.1 : 1 | Footer text |
| palm on leaf | 4.3 : 1 | Large text and decoration only, never small text |
| pepper-dark on blush | 7.0 : 1 | Error messages |
| palm on paper | 1.8 : 1 | Decoration only (seed dots), never text |

Colour never carries meaning alone: status chips always have an icon and words.

## Type

**Bricolage Grotesque** (Google Fonts, Open Font License), loaded with `next/font` so there is one font file to download on slow connections.

- Display: weight 800, 75% width (condensed), tight leading. It has the feel of hand-painted shop signs. Used big and sparingly.
- Headings: weight 750, 85% width.
- Body: regular width, weight 400 to 600, 16 to 20 px, lines under about 65 characters.

## Voice

Taken from how Chowdeck talks to customers, then made our own: short sentences, plain words, "you" and "we", a question to open, one local line where it lands naturally, and no hype.

- Lead with a hook, then get practical. "Party dey? We go cook." Then say exactly what to do.
- Use one Pidgin line per page at most. The rest is plain English anyone can follow.
- Buttons say what happens: "Plan catering", "Send request", "Accept this quote".
- Be straight about money and bookings. A request is not a booking. Nothing is paid until a quote is accepted.
- Don't invent claims. No "best in Lagos", no promised response times, no review quotes, until they're real.
- Skip filler words: no "seamless", "elevate", "curated" or "experience".
- Errors say what to fix: "Add a landmark so we can find the venue."

## Photography

Real Goodlicious photos replace the stock ones as soon as they exist. Shoot in daylight, close on the food, with hands and serving spoons in frame: party trays, the big pot, the buffet line. Stock photos are always labelled "Illustrative photo". See IMAGE_SOURCES.md.
