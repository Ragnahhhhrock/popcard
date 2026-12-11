# PopCard design system: Sticker Playground

Chosen direction "C". Loud, friendly and tactile, like stickers on a notebook. Everything is built from the tokens below; extend this file before adding anything it does not cover.

## Colour
| Token | Hex | Use |
|---|---|---|
| `--ink` | `#14141f` | All text, every outline, hard shadows |
| `--yellow` | `#ffd23f` | Page ground, primary surfaces, theme-color |
| `--paper` | `#fff6e9` | Cards, panels, inputs |
| `--blue` | `#2b50ff` | Primary action, links |
| `--coral` | `#ff7a6b` | Stage disc, highlights, secondary accent |
| `--pink` | `#ff8fc2` | Accent fills |
| `--lav` | `#b9a7ff` | Accent fills |
| `--mint` | `#7ee0c3` | Accent fills, success |

Text on `--blue` is white. Text on every other fill is `--ink`. Never use grey text; use ink at full strength.

## Type
Baloo 2 (500, 600, 700, 800). Headlines 800, tight line height (1.0 to 1.05). Body 500 at 16 to 18px, line height 1.5. No other typefaces.

## Shape and depth
- Outlines: 3px ink on controls, 4px on panels and cards.
- Radius: 14px controls, 24px panels, 50% discs and badges.
- Shadows are hard, offset, ink, no blur: 4px 4px 0 on controls, 8px 8px 0 on panels. Hover lifts by 1px with a 1px longer shadow; press removes the shadow.
- Background texture: ink dots at about 13% opacity on a 28px grid (hero and share image only).

## Components
- **Button**: blue fill, white text, ink outline, hard shadow. Secondary: paper fill, ink text.
- **Panel**: paper fill, 4px outline, 24px radius, 8px shadow.
- **Badge** ("Part of 30 Products 30 Days"): yellow, 3px outline, coral round star mark.
- **Chip**: paper fill, 3px outline, pill radius.
- **Stage**: 3D card over a coral disc with a hard ink shadow.

## Motion
Short, springy, playful (pop, bounce, confetti). Always provide a `prefers-reduced-motion` alternative that shows the final state.

## Voice
Warm, plain, a little cheeky. Short sentences. Exclamation marks sparingly, one per headline at most. Say "pop-out card", never "pop-up".

## Assets
Favicon, app icons, share image (1200x630) and error pages all use yellow ground, ink outline, the star-over-open-card mark and Baloo 2. The share image source is `design/og-image.src.html`.
