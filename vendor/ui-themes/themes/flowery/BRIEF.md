# Theme sheet: Flowery (`flowery`)

Fill this in and get it approved before writing CSS. Rules and limits: `THEMING.md`.
Write "default" to accept the framework's value for an optional choice.

## Identity
- **Idea and mood:** A carefully kept scrapbook: pressed flowers, a sheet of soft handmade paper, a favourite pen, a petal kept from a good day. Warm cream paper with a blush hint, deep mulberry ink, berry-rose marks, generous petal corners and a faint blossom pattern. Cute, warm and homely, kept because it makes you happy. Soft and feminine without being saccharine or hard to read.
- **Persona:** The person who curates pretty things: a journal or planner keeper, a mood-board maker, a crafter or letter-writer. The reader who wants warmth and personality rather than a clinical surface, and the everyday user who wants their tools to feel friendly and cared-for.
- **Purpose:** Best for long-form reading with warmth, journalling and planning, light task and Hub use, gentle Rally focus sessions, and personal or craft-oriented spaces. Avoid dense data-dashboard contexts that need austerity, and never tell an action from an error by red-pink hue alone.
- **Tagline and description:** Pressed flowers, petal blush, and deep mulberry ink. Warm scrapbook paper with petal corners, a faint blossom pattern, and berry-rose marks. Made to feel hand-kept and homely while staying easy to read.

## Night (required)
Pick one: **own night version** ("Flowery after dark").
- **Why:** Flowery is a warm, homely theme people keep open for reading and planning, and its v1.0 brief already flagged "avoid night use". A own night version keeps the scrapbook world continuous after dark, instead of falling back to Magic's cool indigo-plum, and closes the 1.0 gap where every light theme borrowed one dark theme.
- **If own night version, what stays recognisably the same:** the same kept-by-lamplight scrapbook, not Magic. Warm deep plum-rose surfaces (`H≈340`, low chroma, `L 14-26`) under a warm petal-pink ink (`H 340`, `L 79-90`); the berry-rose accent family (brighter and lighter at night); generous petal radii, soft warm shadow and a warm scrim; Quicksand and Lora; buoyant 240 ms motion; the celesta-and-glockenspiel bells; the `petals` motif and the faint blossom pattern. No indigo or plum-blue. Night changes colours only; fonts, geometry, motion and sound are inherited. Night colours are designed, not inverted.

## Colour (required)
A fresh palette built for the scrapbook identity, in every role. Every value below is in `oklch()` and passes every WCAG and APCA floor in `THEMING.md` section 6 in its own mode (validator clean, both modes). The focus ring is neutral mulberry ink, not the accent, so keyboard focus reads on every surface and on accent-filled controls (the convention set in the Earthy Forest and Monograph reviews). An independent review pass lowered the night category chroma and stretched the night category lightness span, so the lamplit row reads as soft petals rather than bright candy, and redrew the background tile as a recognisable four-petal blossom instead of a dot cluster. Status wording uses the optional `--status-{ok,err,warn,info}-text` tokens, which default to a readable, status-tinted mix of the status and the theme ink, so no per-theme value is needed.

| Choice | Day | Night (own night version only) |
|---|---|---|
| Browser chrome | `#fcf0f0` | `#160f14` |
| Surfaces: sunken, canvas, surface, elevated | `oklch(93.0% 0.016 20)`; `oklch(96.5% 0.012 22)`; `oklch(98.4% 0.006 22)`; `oklch(99.2% 0.003 22)` | `oklch(14.0% 0.012 340)`; `oklch(18.0% 0.014 338)`; `oklch(22.0% 0.016 338)`; `oklch(26.0% 0.016 338)` |
| Text: primary, secondary, muted | `oklch(23.0% 0.042 342)`; `oklch(39.0% 0.040 342)`; `oklch(47.0% 0.032 345)` | `oklch(90.0% 0.020 340)`; `oklch(82.0% 0.018 340)`; `oklch(79.0% 0.016 340)` |
| Borders and focus: subtle, strong, focus | `oklch(86.5% 0.022 15)`; `oklch(58.0% 0.042 348)`; `oklch(30.0% 0.030 342)` (focus = mulberry ink) | `oklch(30.0% 0.014 340)`; `oklch(60.0% 0.020 340)`; `oklch(90.0% 0.010 340)` (focus = petal ink) |
| Accent: fill, hover, soft, ink | `oklch(43.0% 0.150 350)`; `oklch(38.0% 0.145 350)`; `oklch(92.5% 0.040 350)`; `oklch(98.5% 0.004 20)` | `oklch(79.0% 0.120 350)`; `oklch(84.0% 0.100 350)`; `oklch(30.0% 0.050 350)`; `oklch(16.0% 0.040 350)` |
| Status: ok, error, warning, info, with inks | ok `oklch(46.0% 0.085 172)` / ink `oklch(98.5% 0.005 172)`; err `oklch(44.0% 0.155 25)` / ink `oklch(98.5% 0.005 25)`; warn `oklch(80.0% 0.135 82)` / ink `oklch(23.0% 0.032 78)`; info `oklch(46.0% 0.050 235)` / ink `oklch(98.5% 0.005 235)` | ok `oklch(82.0% 0.085 172)` / ink `oklch(16.0% 0.030 172)`; err `oklch(78.0% 0.110 25)` / ink `oklch(14.0% 0.030 25)`; warn `oklch(85.0% 0.120 82)` / ink `oklch(22.0% 0.040 78)`; info `oklch(78.0% 0.050 226)` / ink `oklch(16.0% 0.030 226)` |
| Categories 1 to 6: blue, green, orange, purple, rose, teal | `oklch(48.0% 0.105 265)`; `oklch(50.0% 0.100 132)`; `oklch(54.0% 0.120 55)`; `oklch(47.0% 0.100 305)`; `oklch(55.0% 0.120 356)`; `oklch(50.0% 0.080 190)` | `oklch(78.5% 0.075 270)`; `oklch(85.0% 0.070 132)`; `oklch(81.0% 0.080 55)`; `oklch(82.0% 0.070 305)`; `oklch(88.0% 0.060 355)`; `oklch(79.0% 0.065 190)` |
| Category ink | `oklch(98.0% 0.005 20)` | `oklch(14.0% 0.015 340)` |

## Type, shape, motion (required)
Shared by both modes (a night version inherits these).
- **UI font and mono font:** UI `"Quicksand", "Avenir Next", system-ui, -apple-system, var(--font-cjk-sans, sans-serif)`, bundled as `font.woff2` (Quicksand, SIL OFL): a rounded geometric sans, soft and friendly, distinct from the v1.0 `DM Sans`. Mono `ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace`, not bundled; Flowery is not a code theme.
- **Reading font:** `"Lora", Georgia, Gelasio, "DejaVu Serif", var(--font-cjk-serif, serif)` at line height `1.78`, **bundled** as `font-reading.woff2` (Lora, SIL OFL): the v1.0 reading face was declared but absent; bundling keeps the promise, as Earthy Forest bundles Literata.
- **Radii (small, medium, large), border width, elevated shadow:** `0.625rem` / `1.125rem` / `1.5rem`; `1px`; `0 10px 26px oklch(35% 0.05 350 / 0.10)`.
- **Motion duration and easing:** `240ms`, `cubic-bezier(0.22, 1, 0.36, 1)`; `--motion-scalar` and `--motion-distance` are `1`.

## Sound (required)
Shared by both modes. One voice, the four cues below.
- **Character:** bright celesta and glockenspiel bells, delicate and light, like a music box in a sunlit room.
- **Tap, success, error, complete:**
  - tap: bell, `f 880`, `ratios [1, 2]`, decay `0.09`, gain `0.09`
  - success: bell, notes `[659.25, 987.77]`, step `0.06`, `ratios [1, 2, 3]`, decay `0.22`, gain `0.10`
  - error: bell, notes `[440, 392]`, step `0.07`, `ratios [1, 1.5]`, decay `0.16`, gain `0.10`
  - complete: bell, notes `[523.25, 659.25, 783.99, 1046.5]`, step `0.08`, `ratios [1, 2]`, decay `0.42`, gain `0.11`

## Optional
| Choice | Day | Night |
|---|---|---|
| Hover and pressed | default | default |
| Scrim and resting shadow | default | `oklch(10.0% 0.012 340 / 0.6)`; `0 1px 2px oklch(8.0% 0.012 340 / 0.4)` |
| Disabled, selection, links | default | default |
| Status text (ok, err, warn, info) | default | default |
| Extra-small radius | default | |
| Reading font and line height | `"Lora", Georgia, Gelasio, "DejaVu Serif", var(--font-cjk-serif, serif)` at `1.78`, bundled as `font-reading.woff2` | |
| Highlight | `oklch(92.0% 0.065 86)` | `color-mix(in oklab, var(--status-warn) 30%, var(--bg-surface))` |
| Background pattern | four-petal blossom, `36px` tile, ink `#8c2960` at `8%` | four-petal blossom, `36px` tile, ink `#f0c9dd` at `7%` |
| Motifs and celebration | `petals`, at most 5 s | |

## Guardrails
- **Do:** pair `--accent`, every status fill and every category fill with its `-ink`; keep surface chroma delicate (`C ≤ 0.018` day) so it reads as paper, not pink; keep the deep mulberry ink; keep petal corners and the soft warm shadow; label destructive actions in words; keep a number or label on every category chip.
- **Don't:** raise surface chroma to make the theme pinker; use `--status-warn` (about `1.7:1` on the day canvas) as text when `--status-warn-text` exists; tell an action from an error by red-pink hue alone; promise a Magic-style indigo-plum night; hardcode colours, fonts, radii or easing in app CSS.
- **Known trade-offs:** `--accent` (berry-rose `H 350`) and `--category-5` (pink `H 356`) are the same family by design; they are separated mainly by lightness (accent `L 43`/`79` vs cat-5 `L 55`/`86`; normal OKLab `0.124` day, `0.084` night) and every category chip keeps a number, so a bare pink dot is never the only signal. `--accent` and `--status-err` (`H 25`) are two warm reds; they stay comfortably apart (`0.092` day, `0.071` night) and error states carry an icon or label. The six categories converge under red-green colour blindness (for example day blue vs purple `0.031` deuteranopia, rose vs teal `0.038` protanopia; night blue vs purple `0.018` protanopia), so a category is never a bare dot: the chip keeps its number or label.

## Approval
- [x] Sheet approved (2026-12-19, re-approved after the review's night-category and pattern changes)
- [x] Validator passes in every mode (0 errors, 0 warnings, both modes)
- [x] Seen in the preview in every mode (both modes seen; cues not yet heard by ear)
- [x] Colour-blind simulation checked, and indistinct pairs fixed (independent review: night category chroma lowered and lightness staggered, background tile redrawn as petals; chip numbers retained)
