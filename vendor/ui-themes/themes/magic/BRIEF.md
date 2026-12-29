# Theme sheet: Magic (`magic`)

Fill this in and get it approved before writing CSS. Rules and limits: `THEMING.md`.
Write "default" to accept the framework's value for an optional choice.

## Identity
- **Idea and mood:** A scholar-craftsman's study at night: an astrolabe on the desk, a grimoire of diagrams, gold leaf on midnight indigo, a hand-drawn chart of forms and their combinations. This is the strong, systemic kind of magic: craft and diligence raised to art, the magic of years of study and of intricate structure exactly understood. Rich and exacting, deliberately human, never whimsical sparkle and never machine-uniform. Intricate by intent.
- **Persona:** The maker-scholar who studies systems (languages, taxonomies, mathematics, patterns); the engineer or analyst who finds elegance in structure; the late-night reader and maker who wants depth and low glare, and who values intricate work over slick sameness.
- **Purpose:** Best for night-time reading and study, deep low-light focus, reference and analysis, and late-night creative work. Avoid bright-daylight use (Magic is night-only) and contexts that need plain, unadorned chrome: this theme is ornate on purpose.
- **Tagline and description:** Midnight indigo, gold leaf, and intricate order. Deep indigo surfaces with warm parchment ink, a gold-leaf accent, jewel-toned states and a faint constellation lattice. The systemic magic of craft and precision, for working in the dark.

## Night (required)
Pick one: **night only**.
- **Why:** Magic is the one theme built for darkness itself; a light version would be a different theme, and it is the theme people choose when they want to work at night. Dark all day when chosen, and it shows at night for someone who chose it as their night theme. No other theme switches to it on its own.
- **What it must always hold:** warm parchment ink (`H 85`, `L 90-92`) on deep indigo (`H 282`, `L 14.5-26`), the gold-leaf accent (`H 95`), jewel-toned states and six jewel categories, the constellation lattice, `stars` celebration, and the rich inharmonic bells. No pure black, no pure white.

## Colour (required)
A night-only theme, so one set of values, in a single `[data-theme="magic"]` block with `color-scheme: dark` (THEMING section 4). Every value below is in `oklch()` and passes every WCAG and APCA floor in section 6 (validator clean). The focus ring is neutral parchment ink, not the accent (the convention set in the earlier reviews); the accent and the warning are deliberately pulled apart in hue (`H 95` gold vs `H 62` amber). An independent review pass raised the category chroma (the green, rose and teal especially) so the row reads as rich jewel tints rather than pastels within the APCA limit on the indigo canvas, and redrew the motif set as diagrammatic marks (a constellation chart, a crosshair, a hexagonal seal) rather than sparkles. Status wording uses the optional `--status-{ok,err,warn,info}-text` tokens, which default to a readable, status-tinted mix of the status and the theme ink.

| Choice | Value (night only) |
|---|---|
| Browser chrome | `#0f101e` |
| Surfaces: sunken, canvas, surface, elevated | `oklch(14.5% 0.026 282)`; `oklch(18.0% 0.030 282)`; `oklch(22.0% 0.034 282)`; `oklch(26.0% 0.038 282)` |
| Text: primary, secondary, muted | `oklch(92.0% 0.018 85)`; `oklch(84.0% 0.022 285)`; `oklch(79.0% 0.024 285)` |
| Borders and focus: subtle, strong, focus | `oklch(31.0% 0.034 282)`; `oklch(58.0% 0.044 284)`; `oklch(90.0% 0.020 85)` (focus = parchment ink) |
| Accent: fill, hover, soft, ink | `oklch(82.0% 0.125 95)`; `oklch(87.0% 0.110 95)`; `oklch(30.0% 0.058 82)`; `oklch(18.0% 0.032 282)` |
| Status: ok, error, warning, info, with inks | ok `oklch(84.0% 0.095 180)` / ink `oklch(16.0% 0.030 180)`; err `oklch(78.0% 0.115 20)` / ink `oklch(13.0% 0.030 20)`; warn `oklch(84.0% 0.110 62)` / ink `oklch(20.0% 0.040 60)`; info `oklch(78.0% 0.055 235)` / ink `oklch(16.0% 0.030 235)` |
| Categories 1 to 6: blue, green, orange, purple, rose, teal | `oklch(80.0% 0.100 268)`; `oklch(83.0% 0.115 142)`; `oklch(79.0% 0.118 42)`; `oklch(80.0% 0.110 305)`; `oklch(82.0% 0.110 355)`; `oklch(81.0% 0.115 220)` |
| Category ink | `oklch(14.0% 0.020 282)` |

## Type, shape, motion (required)
- **UI font and mono font:** UI `"Spectral", "Iowan Old Style", Georgia, var(--font-cjk-serif, serif)`, bundled as `font.woff2` (400) and `font-bold.woff2` (700) (Spectral, SIL OFL): a screen-tuned scholarly serif, intricate and human, replacing the v1.0 `Outfit` (a uniform geometric sans, the most machine-like choice in the set). Mono `ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace`, not bundled.
- **Reading font:** `"EB Garamond", "Adobe Garamond Pro", Garamond, var(--font-cjk-serif, serif)` at line height `1.78`, **bundled** as `font-reading.woff2` (EB Garamond, SIL OFL): a warm old-style face for the grimoire feel. The v1.0 reading face (Cormorant Garamond) was declared but absent; bundling keeps the promise.
- **Radii (small, medium, large), border width, elevated shadow:** `0.375rem` / `0.5rem` / `0.75rem`; `1px`; `0 14px 36px oklch(6% 0.02 282 / 0.6)`. Tighter than v1.0's rounded corners: built and instrument-like, not bubbly.
- **Motion duration and easing:** `260ms`, `cubic-bezier(0.22, 1, 0.36, 1)`; `--motion-scalar` and `--motion-distance` are `1`.

## Sound (required)
- **Character:** a rich, singing-bowl bell with deliberately inharmonic partials (the ratios are not simple multiples), so the tone is hand-made and warm rather than a pure machine sine.
- **Tap, success, error, complete:**
  - tap: bell, `f 528`, `ratios [1, 2.41]`, decay `0.14`, gain `0.10`
  - success: bell, notes `[432, 648]`, step `0.08`, `ratios [1, 2.41, 3.98]`, decay `0.35`, gain `0.11`
  - error: bell, notes `[288, 256]`, step `0.09`, `ratios [1, 1.85]`, decay `0.22`, gain `0.11`
  - complete: bell, notes `[324, 432, 648, 864]`, step `0.11`, `ratios [1, 2.41, 3.98]`, decay `0.75`, gain `0.12`

## Optional
| Choice | Value |
|---|---|
| Hover and pressed | default |
| Scrim and resting shadow | default |
| Disabled, selection, links | default |
| Status text (ok, err, warn, info) | default |
| Extra-small radius | default |
| Reading font and line height | `"EB Garamond", "Adobe Garamond Pro", Garamond, var(--font-cjk-serif, serif)` at `1.78`, bundled as `font-reading.woff2` |
| Highlight | `oklch(35.0% 0.068 72)` (a deep gold-amber, not a bright wash) |
| Background pattern | faint constellation lattice, `48px` tile, gold ink `#e9b94d` (lines `6%`, nodes `12%`) |
| Motifs and celebration | `stars`, at most 5 s (read as charted constellations, not scatter) |

## Guardrails
- **Do:** keep the warm parchment ink and deep indigo; pair `--accent`, every status fill and every category fill with its `-ink`; keep the accent a gold leaf (`H 95`) and the warning an amber (`H 62`) so they never merge; keep the lattice faint and systematic; keep a number or label on every category chip.
- **Don't:** add sparkle for its own sake or cartoon stars; use `--status-warn` as text when `--status-warn-text` exists; tell an action from an error by hue alone; round the corners back up or make the surface pure black; hardcode colours, fonts, radii or easing in app CSS.
- **Known trade-offs:** the accent gold (`H 95`) and the amber warning (`H 62`) are the closest pair in the set (`0.071` normal) and converge under colour blindness, so warning states carry an icon or label. The six jewel categories also converge under red-green colour blindness (for example the blue and purple categories are `0.016` apart under deuteranopia), so a category chip keeps its number; a bare category dot is never shipped. Success (`H 180`) and the green category (`H 142`) are separated by hue and lightness (`0.072`). The palette is intentionally richer and less even than the neutral themes: that is the identity, and the contrast floors are what keep it readable.

## Approval
- [x] Sheet approved (2026-12-19, re-approved after the review's category-chroma and motif changes)
- [x] Validator passes (0 errors, 0 warnings)
- [x] Seen in the preview (cues not yet heard by ear)
- [x] Colour-blind simulation checked, and any indistinct pairs fixed (independent review; category chroma raised, motif set redrawn; chip numbers retained)
