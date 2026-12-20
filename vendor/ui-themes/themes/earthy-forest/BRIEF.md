# Theme sheet: Earthy Forest (`earthy-forest`)

Fill this in and get it approved before writing CSS. Rules and limits: `THEMING.md`.
Write "default" to accept the framework's value for an optional choice.

## Identity
- **Idea and mood:** Warm linen and unbleached parchment under dappled light. A quiet botanical field notebook, moss on old stone, a wooden reading desk: low-glare, grounded and tactile, never rustic-kitsch. The deliberate opposite of clinical white or cool blue-grey.
- **Persona:** The long-form reader, who sits with text for hours and finds pure white fatiguing, and the steady everyday user, who wants quiet focus with nothing shouty or over-stimulating.
- **Purpose:** Best for long reading sessions, steady day-to-day focus, and warm or mixed ambient light. Avoid interfaces that tell states apart by shades of green alone, and night use without its night version.
- **Tagline and description:** Warm linen paper, deep moss, and low-glare calm. Sun-dappled moss accents on warm parchment surfaces with soft organic corners and subtle botanical texture. Designed for calm, low-glare reading and steady everyday focus.

## Night (required)
Pick one: **own night version** ("Earthy Forest after dark").
- **Why:** Earthy Forest is the default and the first theme apps show, so it needs a warm counterpart to keep the paper-and-forest world continuous at night instead of jumping to Magic's cool indigo-plum. It also closes the v1.0 gap where three light themes all fell back to one stylistically mismatched dark theme.
- **If own night version, what stays recognisably the same:** the same forest-at-dusk world, not Magic. Warm near-neutral bark surfaces (H≈102, very low chroma, L 14-19) and warm parchment-toned ink (L 88-92, C ≤ 0.03); the moss-to-leaf-green accent family; soft organic radii; Cabin and Literata; 220 ms motion; the earthy marimba sound; the `leaves` motif and the faint dot pattern. No stars, no indigo or plum. Night changes surfaces, text, borders, accent, info and categories; shadows, scrim, pattern and highlight may be tuned; fonts, geometry, motion and sound are inherited. Night colours are designed, not derived from the day values.

## Colour (required)
Day tokens are the reviewed v1.0 palette; `info` and the categories are new in 2.0, and the night column is the new night version. Every value below is in `oklch()` and passes every WCAG and APCA floor in `THEMING.md` section 6 in its own mode. Approved 2026-12-19; revised 2026-12-19 for the baseline review's semantic-separation pass (status-ok to a pine-teal `H 176`, category green to olive `H 108`, rose to `H 350`, info to a greyer blue `H 230`), so the day status and category values are ahead of the original approval and need re-approval. Status wording uses the optional `--status-ok/err/warn/info-text` tokens, which default to a readable, status-tinted mix of the status and the theme ink, so no per-theme value is needed and the warning fill is no longer used as text.

| Choice | Day | Night (own night version only) |
|---|---|---|
| Browser chrome | `#f3f2e9` | `#0e0d08` |
| Surfaces: sunken, canvas, surface, elevated | `oklch(92.0% 0.014 102)`; `oklch(96.0% 0.012 102)`; `oklch(98.5% 0.008 102)`; `oklch(99.2% 0.005 102)` | `oklch(12.0% 0.010 102)`; `oklch(16.0% 0.012 102)`; `oklch(21.0% 0.013 102)`; `oklch(25.0% 0.013 102)` |
| Text: primary, secondary, muted | `oklch(24.0% 0.024 145)`; `oklch(39.0% 0.026 140)`; `oklch(47.0% 0.022 130)` | `oklch(91.0% 0.020 95)`; `oklch(84.0% 0.016 95)`; `oklch(78.0% 0.013 95)` |
| Borders and focus: subtle, strong, focus | `oklch(85.0% 0.018 105)`; `oklch(57.0% 0.028 125)`; `oklch(30.0% 0.010 102)` | `oklch(28.0% 0.014 105)`; `oklch(60.0% 0.020 112)`; `oklch(90.0% 0.010 102)` |
| Accent: fill, hover, soft, ink | `oklch(42.0% 0.095 148)`; `oklch(36.0% 0.092 148)`; `oklch(90.5% 0.032 145)`; `oklch(98.0% 0.008 102)` | `oklch(76.0% 0.130 148)`; `oklch(82.0% 0.120 148)`; `oklch(28.0% 0.045 148)`; `oklch(16.0% 0.030 148)` |
| Status: ok, error, warning, info, with inks | ok `oklch(47.0% 0.085 176)` / ink `oklch(98.5% 0.006 176)`; err `oklch(40.0% 0.140 28)` / ink `oklch(98.5% 0.006 28)`; warn `oklch(79.0% 0.135 82)` / ink `oklch(24.0% 0.035 75)`; info `oklch(46.0% 0.032 230)` / ink `oklch(98.5% 0.006 230)` | ok `oklch(76.0% 0.110 176)` / ink `oklch(16.0% 0.030 176)`; err `oklch(80.0% 0.090 28)` / ink `oklch(9.0% 0.020 28)`; warn `oklch(84.0% 0.130 85)` / ink `oklch(22.0% 0.040 80)`; info `oklch(76.0% 0.035 230)` / ink `oklch(16.0% 0.030 230)` |
| Categories 1 to 6: blue, green, orange, purple, rose, teal | `oklch(46.0% 0.100 252)`; `oklch(53.0% 0.105 114)`; `oklch(53.0% 0.105 60)`; `oklch(42.0% 0.085 300)`; `oklch(52.0% 0.110 350)`; `oklch(46.0% 0.075 205)` | `oklch(78.0% 0.090 252)`; `oklch(86.0% 0.085 114)`; `oklch(83.0% 0.090 60)`; `oklch(84.0% 0.080 300)`; `oklch(86.0% 0.075 350)`; `oklch(80.0% 0.070 205)` |
| Category ink | `oklch(98.0% 0.006 102)` | `oklch(14.0% 0.020 102)` |

## Type, shape, motion (required)
Shared by both modes (a night version inherits these).
- **UI font and mono font:** UI `"Cabin", "Avenir Next", system-ui, -apple-system, var(--font-cjk-sans, sans-serif)`, bundled as `font.woff2` (Cabin, SIL OFL); mono `ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace`, not bundled. Cabin replaced Plus Jakarta Sans on 2026-12-19 (overused-default signal).
- **Reading font:** `"Literata", Charter, "Bitstream Charter", "Noto Serif", Georgia, var(--font-cjk-serif, serif)`, bundled as `font-reading.woff2` (Literata variable, SIL OFL), at line height `1.76`; delivered, not merely declared.
- **Radii (small, medium, large), border width, elevated shadow:** `0.5rem` / `0.875rem` / `1.375rem`; `1px`; `0 8px 24px oklch(28% 0.025 140 / 0.10)`.
- **Motion duration and easing:** `220ms`, `cubic-bezier(0.22, 0.85, 0.32, 1)`; `--motion-scalar` and `--motion-distance` are `1`.

## Sound (required)
Shared by both modes. One voice, the four cues below.
- **Character:** warm woody marimba with a soft mallet click; unhurried and natural, like a field recording, matching the low-glare mood.
- **Tap, success, error, complete:**
  - tap: marimba, `f 392`, decay `0.08`, gain `0.12`, clickHz `1600`
  - success: marimba, notes `[523.25, 659.25]`, step `0.07`, decay `0.18`, gain `0.14`, clickHz `1500`
  - error: marimba, `f 246.94` descending to `fEnd 196`, decay `0.16`, gain `0.14`, clickHz `900`
  - complete: marimba, notes `[392, 493.88, 587.33, 783.99]`, step `0.09`, decay `0.28`, gain `0.16`, clickHz `1400`

## Optional
| Choice | Day | Night |
|---|---|---|
| Hover and pressed | default | default |
| Scrim and resting shadow | default | `oklch(9.0% 0.012 102 / 0.6)`; `0 1px 2px oklch(8.0% 0.010 102 / 0.4)` |
| Disabled, selection, links | default | default |
| Extra-small radius | default | |
| Reading font and line height | `"Literata", Charter, "Bitstream Charter", "Noto Serif", Georgia, var(--font-cjk-serif, serif)` at `1.76` | |
| Highlight | `oklch(91.0% 0.065 96)` | `color-mix(in oklab, var(--status-warn) 34%, var(--bg-surface))` |
| Background pattern | faint dot, `32px` tile, ink `#215b2d` at `8%` | faint dot, `32px` tile, ink `#e9e5d5` at `6%` |
| Motifs and celebration | `leaves`, at most 5 s | |

## Guardrails
- **Do:** pair every success state with a checkmark or label; pair `--accent`, every status fill and every category fill with its `-ink`; keep night surfaces warm (`H ≈ 102`) and primary ink in the `88-92%` lightness band with `C ≤ 0.03`.
- **Don't:** use moss green on its own to mean correct; use a status fill as bare text when a `-text` variant exists (`--status-warn` is a fill only, about 1.6:1 on the canvas; use `--status-warn-text`); tell statuses or categories apart by hue alone; raise surface chroma to make the theme greener; promise a cool or Magic-style night; hardcode colours, fonts, radii or easing in app CSS.
- **Known trade-offs:** `--accent` (moss `H 148`), `--status-ok` (pine-teal `H 176`) and `--category-2` (olive `H 108`) are three green-family roles in a green theme. They are now separated by hue and lightness, but every one still carries an icon or label so hue is never load-bearing. The six categories share one `--category-ink`, so their lightness span is kept moderate (about `42-54%` day, `76-83%` night) rather than the wider stagger a per-category ink would allow. The night ink stays warm (`H 95`) while the day ink is green-leaning (`H 130-145`): this is deliberate, a warm parchment ink at night to cut blue light, but it does mean the two modes anchor to different ends of the palette.

## Approval
- [x] Sheet approved
- [x] Validator passes in every mode
- [ ] Seen in the preview in every mode, cues heard (both modes seen; sounds not yet heard by ear)
