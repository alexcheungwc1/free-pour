# Free Pour design specification

Follows the Free Birdie specification (`golf-gps/DESIGN.md`): Apple's guidelines first, 8-point grid, one type scale, layered glass, a hero on every tab, the floating tab bar and the same gestures. `tools/design.test.js` checks the measurable rules. This file lists only what differs.

## Color
Burgundy replaces green. `--go` fills the one main button per view and always carries white text. `--accent` colors text, icons and bars, and is lighter in dark mode so it stays readable. Light-mode glow is weaker than Free Birdie's, because strong burgundy light turns pink on white.

Each wine type has a color mark. The type is also written out, so color is never the only signal. Drinking windows are always words, with green, amber or red as a second cue.

## Hierarchy
| Tab | Read first | Press |
|---|---|---|
| Cellar | The bottle to drink next | Open this bottle |
| Scan | What are you looking at? | Scan a label |
| Taste | Your average rating | None: this is for reading |
| Pair | What are you having? | What should I open? |

## Hero
Shows the label photo of the bottle to drink next, or the built-in vineyard when it has none.

## Works without Claude
Everything except reading photos and open questions runs on the phone. Where Claude is used, the screen says so and what is sent.
