# Theme sheet: Reading Room (`reading-room`)

Status: sheet approved 2026-12-26. Rules and limits: `THEMING.md`.

## Identity
- **Idea and mood:** A great Victorian British library rendered as modern software. Regal, aristocratic and expensive: limestone and vellum by day; mahogany, racing green and gilt after dark. Richness comes from deep colour, space and fine brass lines, not ornament.
- **Persona:** A collector or unhurried reader who keeps a well-ordered library.
- **Purpose:** best for bookshelves, catalogues, collections and long reading / avoid playful or high-urgency screens.
- **Tagline and description:** "Mahogany, racing green and gilt." A Victorian British library in a modern interface: vellum and mahogany by day, racing green and gilt by night, with fine brass rules and serif type.

## Night (required)
Own night version.
- **Why:** The library at dusk is the heart of the idea.
- **What stays recognisably the same:** Mahogany, brass, serif type, crisp corners.

## Colour (required)
| Choice | Day | Night |
|---|---|---|
| Browser chrome | `#e2dacc` | `#03150c` |
| Surfaces: sunken, canvas, surface, elevated | `oklch(86% 0.022 78)`, `oklch(89% 0.02 80)`, `oklch(95.5% 0.012 85)`, `oklch(98% 0.007 88)` | `oklch(14% 0.026 165)`, `oklch(17.5% 0.032 163)`, `oklch(21.5% 0.036 36)`, `oklch(25.5% 0.042 36)` |
| Text: primary, secondary, muted | `oklch(20% 0.025 40)`, `oklch(33% 0.028 42)`, `oklch(41% 0.028 48)` | `oklch(91.0% 0.014 82)`, `oklch(83.0% 0.016 78)`, `oklch(79.0% 0.015 74)` |
| Borders and focus: subtle, strong, focus | `oklch(77% 0.05 78)`, `oklch(52% 0.075 72)`, `oklch(48% 0.095 75)` | `oklch(36% 0.045 72)`, `oklch(60% 0.07 78)`, `oklch(76.0% 0.095 82)` |
| Accent: fill, hover, soft, ink | `oklch(32% 0.075 38)`, `oklch(26% 0.065 36)`, `oklch(87% 0.04 60)`, `oklch(95% 0.03 88)` | `oklch(78.0% 0.095 82)`, `oklch(82.0% 0.092 84)`, `oklch(28.0% 0.036 74)`, `oklch(18.0% 0.020 60)` |
| Status: ok, error, warning, info | `oklch(44.0% 0.100 156)`, `oklch(45% 0.17 27)`, `oklch(78.0% 0.125 82)`, `oklch(45.0% 0.100 252)` | `oklch(77.0% 0.105 156)`, `oklch(77.0% 0.130 28)`, `oklch(76.5% 0.145 55)`, `oklch(83.0% 0.082 250)` |
| Status inks: ok, error, warning, info | `oklch(98.0% 0.006 156)`, `oklch(98.0% 0.006 24)`, `oklch(21.0% 0.028 65)`, `oklch(98.0% 0.006 252)` | `oklch(17.0% 0.020 156)`, `oklch(17.0% 0.022 24)`, `oklch(18.0% 0.024 70)`, `oklch(17.0% 0.020 250)` |
| Categories 1 to 6 | `oklch(35.0% 0.065 262)`, `oklch(36.0% 0.055 156)`, `oklch(43.0% 0.090 48)`, `oklch(38.0% 0.072 320)`, `oklch(32.0% 0.075 14)`, `oklch(40.0% 0.058 216)` | `oklch(77.5% 0.085 258)`, `oklch(77.5% 0.045 156)`, `oklch(77.5% 0.065 55)`, `oklch(78% 0.09 320)`, `oklch(78% 0.085 12)`, `oklch(77.5% 0.07 210)` |
| Category ink | `oklch(97.0% 0.008 84)` | `oklch(16.0% 0.015 60)` |

## Type, shape, motion (required)
- **UI font and mono font:** Libre Caslon Text (a British serif, SIL OFL), bundled as `font.woff2` (400) and `font-bold.woff2` (700); IBM Plex Mono with system fallback.
- **Radii, border width, elevated shadow:** `0.125rem`, `0.25rem`, `0.375rem`; `1px`; day `0 1px 2px oklch(20% 0.030 40 / 0.14), 0 18px 40px oklch(20% 0.030 40 / 0.16)`, night `0 18px 40px oklch(4% 0.010 50 / 0.65)`.
- **Motion duration and easing:** `220ms`, `cubic-bezier(0.22, 1, 0.36, 1)`

## Sound (required)
- **Character:** A library at work: a wooden latch, a mantel clock, a heavy book.
- **Tap, success, error, complete:** low latch click; two rising chime notes; deep thud; four falling notes, the first Westminster chime phrase. Values in `theme.json`.

## Optional
| Choice | Day | Night |
|---|---|---|
| Hover and pressed | default | default |
| Scrim and resting shadow | default | default |
| Disabled, selection, links | default | default |
| Status text | default | default |
| Extra-small radius | default | |
| Reading font and line height | Literata 400 (SIL OFL), bundled as `font-reading.woff2`, 1.72 | |
| Highlight | `oklch(88.0% 0.065 86)` | `oklch(34.0% 0.062 82)` |
| Background pattern | none | none |
| Motifs and celebration | none for now | |

## Guardrails
- **Do:** keep brass as fine lines and focus; keep generous space; use deep colour sparingly by day.
- **Don't:** add wood or leather textures, faux-antique ornament or bright gradients.
- **Known trade-offs:** night category and status colours are lighter than real leather, to meet the contrast floors. Day has little green.

## Approval
- [x] Sheet approved
- [x] Validator passes in every mode
- [ ] Seen in the preview in every mode, cues heard
- [ ] Colour-blind simulation checked, and any indistinct pairs fixed
