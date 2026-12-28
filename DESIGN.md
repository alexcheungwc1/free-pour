# Free Pour design specification

Shares Free Birdie's specification (`golf-gps/DESIGN.md`): 8-point grid, type scale, full-bleed heroes, layered glass, ambient light, floating tab bar and gestures. `tools/design.test.js` checks the measurable rules. This file lists what differs.

## Direction
- **Product:** a personal cellar book that says what to open and what to try next.
- **Character:** warm, unhurried, exact.
- **World:** a paper cellar ledger. Cream pages, burgundy ink, a little gold.
- **Moments:** the bottle to drink next, and the grape chart.
- **Signature:** the gold ribbon from the app icon. It marks starred wines and nothing else.

## Color
| Role | Light | Use |
|---|---|---|
| Primary | `#650320` | Main button, selection, leading bar |
| On primary | `#FFF7DF` | Text on burgundy and on heroes |
| Rating | `#E6AC08` | Stars and the starred ribbon, nothing else |
| Canvas, cards | `#FBF7F1`, `#FFFFFF` | Page and surfaces |
| Body, metadata | `#302127`, `#715F63` | Text |
| Ready, low stock | `#285940`, `#845400` | Drinking windows, always with words |

Dark mode keeps the roles with lighter text colors. Gold is too pale to read on white, so a number always sits beside a star.

## Light and glass
Every tab opens on the same vineyard at its own time of day. That picture, blurred to pure color, faintly lights the page behind the glass. Three layers, more solid as they rise: cards, floating controls, sheets.

## Type and motion
Size carries hierarchy. Weights are 400 and 500, with 600 only for the headline and key figures. One easing curve, `--ease`, with no bounce. Each tab icon acts out its tab once: the bottle pours, the scan line sweeps, the wine swirls, the lid lifts, the page writes itself.

Each wine type has a color mark. The type is also written out, so color is never the only signal. Drinking windows are always words, with green, amber or red as a second cue.

## Hierarchy
| Tab | Read first | Press |
|---|---|---|
| Cellar | The bottle to drink next | Open this bottle |
| Scan | What are you looking at? | Scan a label |
| Taste | Your average rating | None: this is for reading |
| Pair | What are you having? | What should I open? |
| Feed | The wine that best fits your taste, with its photo | Read about it |

## Swipes
On a wine in the Cellar list, right deletes (after confirming) and left stars. Both are also buttons on the wine. Everywhere else a sideways swipe changes tabs.

## Adding wine
Claude reading a photo is the only way to add one wine. Scan opens Claude at once with the question ready, and waits for the answer. The result shows what was read, then asks where it goes: tried, cellar or wishlist. Tried comes first, because the app is a record of taste before it is an inventory. There is no blank form; "Correct details" exists only to fix a wrong fact.

## Feed
Bottles, not headlines. The photo leads and the whole card opens the article. Photos load from the site that took them.

## Works without Claude
Everything except reading photos and open questions runs on the phone. Where Claude is used, the screen says so and what is sent.
