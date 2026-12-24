# Placemaking Bangladesh: design notes

The rules the site is built to, so later changes stay in one voice. Values live in
`src/css/site.css`; this file explains them.

## Character

A serious, people-led non-profit with some play in it. Photographs of real people and
places, the logo's red and green, Bangla set large. Not cute, not corporate.

## Colour

| Token | Value | Use |
|---|---|---|
| `--green` | `#046B52` | headings, links, outlined buttons |
| `--deep` | `#06382C` | dark bands (stories, pull line) |
| `--red` | `#CB2B23` | the one main action per screen, accents |
| `--paper` | `#FBF7F0` | page ground |
| `--sand` | `#F1E6D4` | alternate bands |
| `--ink` | `#14211D` | body text, footer |

Red is for action and emphasis only. One filled red button per screen.

## Type

Sora for headings (700, tight tracking), Epilogue for text, Anek Bangla for Bangla words.
Body 18px (17px on phones), measure at most 64 characters.

## Layout

12-column grid inside a 1240px wrap. Three tiers:

- **Phone, up to 619px:** one column, full-width buttons.
- **Tablet, 620 to 900px:** columns come back (two-up stories and posts, three-up people,
  picture beside text). The menu stays behind the button, with *Get involved* always in
  the header.
- **Desktop, from 901px:** full menu, asymmetric splits, pictures that break section edges.

Rows of cards align at the top. Nothing is staggered.

## Motion and interaction

What a visitor should feel on the home page, in order, and what causes it:

1. **Arrival.** The headline rises once; the photograph leans slightly away from the pointer.
2. **Curiosity.** The জায়গা poster climbs over the edge of the photograph.
3. **Play (the peak).** *A place can be* holds still while the page scrolls through six
   places. The visitor's own scrolling changes the word and pushes the rickshaw wheel.
   The six ticks jump straight to a place.
4. **Substance.** What we do, with the illustration moving a little slower than the page.
5. **Recognition.** The list of placemakers fills in word by word, ending on *citizens*.
6. **Watching.** Stories rail: drag, arrows or swipe; a line shows where you are; one
   video plays at a time.
7. **Resolve.** The red band, one action.

Rules:

- One held (pinned) section per page at most, and only where scrolling drives something.
- No fade-in on every section. No scroll-jacking, no custom cursor, no tilt.
- Two neighbouring sections never use the same device.
- Everything works with motion turned off (`prefers-reduced-motion`) and without script:
  nothing is hidden, the held section becomes an ordinary band.
- Pointer effects only on devices with a mouse.

## Orientation

- The header never leaves. A thin red line under it fills as the page is read.
- Pages the visitor hovers are loaded in advance, so moving between pages is instant.

## Don't

- No violet, no gradients on text, no drop shadows without an offset and blur.
- No captions that explain a picture; credits go in the footer line.
- No invented numbers, quotes or partners.
- No second filled red button on one screen.
