# Theme sheet: Monograph (`monograph`)

Fill this in and get it approved before writing CSS. Rules and limits: `THEMING.md`.
Write "default" to accept the framework's value for an optional choice.

## Identity
- **Idea and mood:** Cool drafting stock, a carbon typewriter ribbon, and one vermilion proof-mark. A working engineering-and-writing surface: monospace, clean, formal, typewriter-like, cleared of distraction in favour of the text itself. High contrast, low decoration. Cool near-black ink on a cool, faintly blue-grey paper, ruled with 1px hairlines and squared corners. Reads more drafting office than archive. The deliberate opposite of soft, rounded, textured or ambient interfaces.
- **Persona:** The engineer or technical writer in a monospace editor; the writer or editor on deadline who wants the page to disappear behind the words; the person running tasks, receipts, letters or studio paperwork; the maker in a design studio or art practice whose proofs, labels and colophons must read precisely; the reference reader scanning dense lists and tables; the person drilling rapid recall.
- **Purpose:** Best for code and technical writing, task management, and long-form reading; for distraction-free spaces; and for documents with editorial apparatus (receipts, letters, proofs, labels) and design-studio or art contexts. Its high contrast and low decoration suit daylight and bright neutral light. Avoid surfaces that depend on ambient texture or soft rounded shapes; avoid night use without its night version.
- **Tagline and description:** Cool drafting paper, crisp ink, vermilion marks, and monospace type. A drafting-office surface with sharp editorial corners, monospace as a first-class face, and no background pattern. Built for code, distraction-free writing, task management, dense lists, and fast drills.

## Night (required)
Pick one: **own night version** ("Monograph after dark", issue 22).
- **Why:** Monograph is a light theme people work and read in, and its v1.0 brief already flagged "avoid night use". Issue 22 gives it its own night version so the drafting-table world stays continuous after dark, instead of falling back to Magic's indigo-plum, and closes the 1.0 gap where every light theme borrowed one dark theme.
- **If own night version, what stays recognisably the same:** the same two materials, inverted. Cool carbon surfaces (`H≈260`, near-neutral, `L 12.5-24`) under cool paper-white ink (`H 255`, `L 78-90`): a blueprint negative, where the carbon dominates and the paper becomes the ink. Vermilion stays the single accent and proof-mark; sharp editorial radii, 1px hairlines and the tight shadow; the Archivo UI face, IBM Plex Mono and Newsreader; 140 ms motion; the mechanical keystrike and carriage-bell sound; `--bg-pattern: none`; the `stamp` celebration. Night changes colours only; fonts, geometry, motion and sound are inherited. Night colours are designed, not inverted.

## Colour (required)
Day surfaces are now a cool drafting stock (`H 255`, near-neutral) in place of the v1.0 warm `H 85` paper, so the theme reads engineering rather than archive; the cool carbon ink, the vermilion mark, the 2.0 additions (`info` and the six categories) and the geometry are kept. Two semantic fixes are made here so the palette passes the section 6 distinctness check: `--status-err` moved from oxblood `H 18` to crimson `H 5` (it sat `0.047` from the vermilion accent; now `0.064` day, `0.053` night, above the `0.05` floor), and `--status-ok` moved from `H 152` to a pine-teal `H 175` to clear the collision with the olive green `--category-2` (`H 115`). An independent colour-blind review then moved `--status-ok` to `L 48` day and `L 86` night and `--status-err` to `L 40` day, so success and error differ in lightness as well as hue (deuteranopia OKLab `0.027` to `0.074` day, `0.009` to `0.083` night), lifted `--accent-soft` to `L 94` so the day selected state reads against the `L 92` sunken rail, and replaced the v1.0 focus ring (which merely repeated the accent) with a neutral carbon ink ring, so keyboard focus reads on every surface and stays distinct on accent-filled controls, leaving vermilion as the only action colour. Those values are ahead of the 2026-12-19 approval and need re-approval. Every value below is in `oklch()` and passes every WCAG and APCA floor in every mode (validator clean, both modes). Status wording uses the optional `--status-{ok,err,warn,info}-text` tokens, which default to a readable, status-tinted mix of the status and the theme ink, so no per-theme value is needed.

| Choice | Day | Night (own night version only) |
|---|---|---|
| Browser chrome | `#f1f4f7` | `#0c0d10` |
| Surfaces: sunken, canvas, surface, elevated | `oklch(92.0% 0.006 255)`; `oklch(96.5% 0.005 255)`; `oklch(98.4% 0.004 255)`; `oklch(99.2% 0.003 255)` | `oklch(12.5% 0.006 260)`; `oklch(16.0% 0.006 260)`; `oklch(20.0% 0.007 260)`; `oklch(24.0% 0.007 260)` |
| Text: primary, secondary, muted | `oklch(19.0% 0.006 260)`; `oklch(37.0% 0.007 260)`; `oklch(47.0% 0.006 260)` | `oklch(90.0% 0.006 255)`; `oklch(82.0% 0.006 255)`; `oklch(78.0% 0.006 255)` |
| Borders and focus: subtle, strong, focus | `oklch(84.0% 0.006 255)`; `oklch(52.0% 0.008 260)`; `oklch(30.0% 0.008 260)` (focus = carbon ink) | `oklch(30.0% 0.007 260)`; `oklch(60.0% 0.008 255)`; `oklch(90.0% 0.006 255)` (focus = paper ink) |
| Accent: fill, hover, soft, ink | `oklch(46.0% 0.165 25)`; `oklch(39.0% 0.155 25)`; `oklch(94.0% 0.028 25)`; `oklch(98.5% 0.004 255)` | `oklch(79.0% 0.110 25)`; `oklch(84.0% 0.080 25)`; `oklch(30.0% 0.050 25)`; `oklch(16.0% 0.040 25)` |
| Status: ok, error, warning, info, with inks | ok `oklch(48.0% 0.075 175)` / ink `oklch(98.5% 0.004 175)`; err `oklch(40.0% 0.150 5)` / ink `oklch(98.5% 0.004 5)`; warn `oklch(79.0% 0.135 84)` / ink `oklch(22.0% 0.025 80)`; info `oklch(45.0% 0.045 235)` / ink `oklch(98.5% 0.004 235)` | ok `oklch(86.0% 0.090 175)` / ink `oklch(16.0% 0.030 175)`; err `oklch(77.0% 0.115 0)` / ink `oklch(13.0% 0.030 0)`; warn `oklch(84.0% 0.130 85)` / ink `oklch(22.0% 0.040 80)`; info `oklch(79.0% 0.045 235)` / ink `oklch(16.0% 0.030 235)` |
| Categories 1 to 6: blue, green, orange, purple, rose, teal | `oklch(45.0% 0.110 258)`; `oklch(47.0% 0.085 115)`; `oklch(53.0% 0.125 58)`; `oklch(44.0% 0.100 300)`; `oklch(50.0% 0.130 355)`; `oklch(48.0% 0.075 190)` | `oklch(79.0% 0.090 258)`; `oklch(84.0% 0.085 115)`; `oklch(82.0% 0.100 58)`; `oklch(80.0% 0.090 300)`; `oklch(82.0% 0.095 355)`; `oklch(80.0% 0.070 190)` |
| Category ink | `oklch(98.0% 0.004 255)` | `oklch(14.0% 0.007 260)` |

## Type, shape, motion (required)
Shared by both modes (a night version inherits these).
- **UI font and mono font:** UI `"Archivo", "IBM Plex Sans", "Helvetica Neue", system-ui, -apple-system, var(--font-cjk-sans, sans-serif)`, bundled as `font.woff2` (Archivo, SIL OFL): a plain, slightly condensed technical grotesque for the drafting-office mood, paired with the mono. Mono `"IBM Plex Mono", ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace`, **bundled** as `font-mono.woff2` (IBM Plex Mono, SIL OFL). Monospace is a first-class face here, not just for timers: it carries code, numerals, IDs and tabular data, so it is delivered, not merely declared.
- **Reading font:** `"Newsreader", "Iowan Old Style", "Times New Roman", "Liberation Serif", var(--font-cjk-serif, serif)` at line height `1.72`, **bundled** as `font-reading.woff2` (Newsreader, SIL OFL), as Earthy Forest bundles Literata. Delivered, not merely declared: section 11's promise is kept.
- **Radii (small, medium, large), border width, elevated shadow:** `0.125rem` / `0.25rem` / `0.375rem`; `1px`; `0 2px 10px oklch(19% 0.006 260 / 0.08)`.
- **Motion duration and easing:** `140ms`, `cubic-bezier(0.2, 0, 0, 1)`; `--motion-scalar` and `--motion-distance` are `1`.

## Sound (required)
Shared by both modes. One voice, the four cues below.
- **Character:** crisp mechanical keystrike with a carriage bell. Dry and percussive, no sustain: a typewriter in a quiet room, matching the print-desk mood.
- **Tap, success, error, complete:**
  - tap: click, `noiseHz 2800`, `q 2.2`, `bodyHz 190`, decay `0.032`, gain `0.18`
  - success: click, `noiseHz 3400`, `q 2.5`, `bodyHz 420`, decay `0.045`, gain `0.16`, `bellHz 1760`
  - error: click, `noiseHz 950`, `q 1.5`, `bodyHz 120`, decay `0.06`, gain `0.18`
  - complete: bell, `f 1975.5`, `ratios [1, 2.76]`, decay `0.55`, gain `0.14`

## Optional
| Choice | Day | Night |
|---|---|---|
| Hover and pressed | default | default |
| Scrim and resting shadow | default | `oklch(8.0% 0.006 260 / 0.6)`; `0 1px 2px oklch(6.0% 0.006 260 / 0.4)` |
| Disabled, selection, links | default | default |
| Status text (ok, err, warn, info) | default | default |
| Extra-small radius | default | |
| Reading font and line height | `"Newsreader", "Iowan Old Style", "Times New Roman", "Liberation Serif", var(--font-cjk-serif, serif)` at `1.72`, bundled as `font-reading.woff2` | |
| Highlight | `oklch(91.5% 0.070 95)` | `color-mix(in oklab, var(--status-warn) 30%, var(--bg-surface))` |
| Background pattern | none | none |
| Motifs and celebration | `stamp`, at most 5 s | |

## Guardrails
- **Do:** keep vermilion for actions and proof-marks, used sparingly; pair `--accent`, every status fill and every category fill with its `-ink`; keep `--border-width` at `1px` and radii sharp; keep contrast high and decoration low, since the identity is the text; keep status and category meaning in an icon, label or number, never hue alone; keep night surfaces neutral carbon (`H≈260`) under cool paper-white ink (`H 255`).
- **Don't:** add texture, large radii or decorative motion; use `--status-warn` (about `1.8:1` on the day canvas) as text when `--status-warn-text` exists; let the cool surfaces read as a state cue; promise a Magic-style indigo-plum night; hardcode colours, fonts, radii or easing in app CSS.
- **Known trade-offs:** `--accent` (vermilion `H 25`) and `--status-err` (crimson `H 5`) are a red-family pair; the 2.0 pass moved err to `H 5` and the review moved it to `L 40` day (OKLab `0.047` → `0.083` day, `0.053` night), but every error state still carries an icon or label, so hue is never load-bearing. `--status-ok` (`H 175`) and `--category-2` (olive `H 115`) are the two green-family roles; they are well separated (`0.081` day, `0.090` night) and now differ in lightness too. The six categories can converge under red-green colour blindness (day blue vs purple `0.030`, rose vs teal `0.034`; night blue vs purple `0.020`, green vs orange `0.022`), so a category is never a bare dot: the chip keeps its number or label. The night vermilion is lighter and slightly less chromatic than the day mark (`L 79` vs `46`), so the "proof-mark" reads the same but is not an exact inversion. The six categories share one `--category-ink`, so their lightness span stays moderate (`44-53%` day, `79-84%` night). No night pattern, so a very large night window is flat by design. The UI face moved from IBM Plex Sans to Archivo; Plex Sans stays as the first fallback. Bundling Archivo, IBM Plex Mono and Newsreader puts three Latin WOFF2 files in the theme's assets; the section 11 guidance accepts that cost to keep the declared faces.

## Approval
- [x] Sheet approved (2026-12-19, re-approved after the review's status-lightness, accent-soft and focus-ring changes)
- [x] Validator passes in every mode (0 errors, 0 warnings, both modes)
- [x] Seen in the preview in every mode (both modes seen; cues not yet heard by ear)
- [x] Colour-blind simulation checked, and indistinct pairs fixed (independent review: night ok/err deuteranopia distance raised from `0.009` to `0.083`, day from `0.027` to `0.074`; day selected state lifted)
