# `ui-themes` Integration Playbook (2.0)

Agent-readable contract for wiring `ui-themes` into static, offline-first PWAs. Rules and reasons: `THEMING.md`
in the `ui-themes` repo. Apps on 1.0: follow its upgrade steps.

## 1. Prohibitions
- No raw colour values, font families, radii or easing curves in app CSS. Use `var(--...)`.
- Pair `--accent` with `--accent-ink`, and each `--status-*` with its `-ink`.
- No `oklch(from ...)`; tint with `color-mix(in oklab, ...)`.
- No unlayered theme CSS in Tailwind v4.
- No CDNs or submodules: vendor with `node scripts/sync.js <app-dir>`.
- No CJK web fonts; set `lang` on CJK text.
- No hardcoded theme ids and no app-written startup script.

Beyond the 1.0 tokens: `--status-info`(`-ink`), `--category-1` to `6` with `--category-ink`, `--state-hover`,
`--state-pressed`, `--bg-scrim`, `--shadow-1`, `--disabled-bg`, `--disabled-ink`, `--selection-bg`,
`--selection-ink`, `--link`, `--link-visited`, `--radius-xs`, `--radius-pill`, `--font-size-2xs` to `2xl`.
Each is described in the manifest's `tokens`. A themed section needs both `data-theme` and `data-mode`.

## 2. `<head>`

```html
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#f3f2e9">
<link id="ui-favicon" rel="icon" type="image/svg+xml" href="/favicon.svg">
<script src="./vendor/ui-themes/js/theme-init.js"></script>
<link rel="stylesheet" href="./vendor/ui-themes/themes/all.css">
```

Add `data-app-default="<id>"` to the script tag to change the theme used when nothing is saved.
Tailwind v4: `@import "./vendor/ui-themes/themes/all.css";` and map tokens with `@theme inline`.

## 3. Runtime

```js
import { ThemeEngine } from './vendor/ui-themes/js/theme-engine.js';
import { ThemeAudioEngine } from './vendor/ui-themes/js/audio-engine.js'; // omit in silent apps

const manifest = await (await fetch('./vendor/ui-themes/themes/manifest.json')).json();
const themes = new ThemeEngine({ appGlyphSvg }); // markup with {{bg}} and {{accent}}, or null
await themes.init(manifest);
const audio = new ThemeAudioEngine(manifest);
audio.play(themes.getState().activeId, 'success'); // call audio.unlock() in a user gesture first
```

Choices: `setTheme(id)`, `setNightTheme(id | null)`, `setColorMode('auto' | 'light' | 'dark')`.
`ui-theme:change` carries `themeId`, `nightThemeId`, `colorMode`, `activeId`, `mode`, `theme`.

## 4. App duties
- Follow the device by default.
- Offer the night theme as a setting that starts empty. List themes whose `modes` include `dark`.
- Show a light/dark button only if the chosen theme has both modes or a night theme is set. Offer "follow
  device" with it.
- Set `data-motion-profile` on `<body>` (`readover`, `rally`, `hub`, `reflex`).

## 5. Offline
Precache `theme-init.js`, `all.css`, `contract.css`, `core.css`, `manifest.json`, `resolve.js`,
`theme-engine.js`, `audio-engine.js` if used, and each theme's `assets.tokens` from the manifest. Fonts and motifs
are cached on first use. Bump the app's cache version after every sync.

## 6. Appearance controls (`js/appearance.js`)

`mountAppearance(engine, controls)` renders the standard appearance controls against an initialised `ThemeEngine`
and calls its setters back. It is a view: it holds no rules and no storage, and it is optional.

- Pass the elements the app owns; a control appears when its element is passed and is omitted otherwise.
- `themeSelect` and `modeControl` are `<select>`s (filled from `engine.getThemes()` and `auto`/`light`/`dark`);
  `nightSelect` is a `<select>` of `None` plus themes whose `modes` include `dark`; `cycleButton` and `modeButton`
  are `<button>`s.
- `mountAppearance` owns ARIA state on the elements it binds (`aria-pressed`/`aria-label`); the host app owns the
  visible copy and any announcement strategy. Pass `labels` to translate the strings it sets.
- The engine stays the only switchboard. On `ui-theme:change`, re-render only what the engine does not (labels,
  text); read `engine.getState()` for `themeId`, `nightThemeId`, `colorMode`, `activeId`, `mode`, `theme`.

```js
import { mountAppearance } from './vendor/ui-themes/js/appearance.js';
mountAppearance(engine, {
  themeSelect: document.querySelector('#theme'),
  modeControl: document.querySelector('#mode'),
  nightSelect: document.querySelector('#night'), // optional
  cycleButton: document.querySelector('#cycle'), // optional
  modeButton: document.querySelector('#toggle'), // optional
});
```

## 7. Sync checklist (every ui-themes release)

For each app that vendors ui-themes:

1. `cd <ui-themes-dir> && node scripts/sync.js <app-dir>` and confirm the lock version and commit.
2. Bump the app's Service Worker cache version.
3. Run the app's own checks (Hub: `typecheck`, `lint`, `test`, `check:contrast`, `build`, `check:bundle`; others as
   they define them).
4. Check the four rules: the engine is the only switchboard; the generated `theme-init.js` is the pre-paint; storage
   is the three keys; controls go through `mountAppearance`.
5. Load the app (both device settings, then offline) and publish.
