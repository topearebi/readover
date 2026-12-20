// js/appearance.js — the shared view over ThemeEngine for the standard appearance controls (ui-themes 2.0).
// It renders engine state into the elements an app provides and calls engine setters back. It holds no rules and no
// storage: the engine remains the only switchboard (THEMING.md section 7). Every control is optional; passing an
// element shows that control, omitting it hides it. Apps keep their own markup, classes, strings and mount points.

export const DEFAULT_LABELS = {
  theme: 'Theme',
  mode: 'Colour mode',
  modeAuto: 'Follow the device',
  modeLight: 'Always day',
  modeDark: 'Always night',
  nightTheme: 'Night theme',
  nightNone: 'None',
  cycle: 'Switch theme',
  toggleMode: 'Switch day or night',
};

/** One option per theme, in manifest order. */
export function themeOptions(themes) {
  return themes.map((t) => ({ value: t.id, label: t.name }));
}

/** "None" plus every theme that has a night version. */
export function nightOptions(themes, labels = DEFAULT_LABELS) {
  return [
    { value: '', label: labels.nightNone },
    ...themes.filter((t) => t.modes.includes('dark')).map((t) => ({ value: t.id, label: t.name })),
  ];
}

/** The three colour modes. */
export function modeOptions(labels = DEFAULT_LABELS) {
  return [
    { value: 'auto', label: labels.modeAuto },
    { value: 'light', label: labels.modeLight },
    { value: 'dark', label: labels.modeDark },
  ];
}

/** Replace a select's options with `{ value, label }[]`. */
export function fillSelect(select, options) {
  select.replaceChildren(
    ...options.map(({ value, label }) => new Option(label, value)),
  );
}

/**
 * Wire the standard appearance controls to a ThemeEngine.
 * @param {object} engine a ThemeEngine (already initialised)
 * @param {object} [controls]
 * @param {HTMLSelectElement} [controls.themeSelect]
 * @param {HTMLSelectElement} [controls.modeControl] auto | light | dark
 * @param {HTMLSelectElement} [controls.nightSelect] None + dark-capable themes
 * @param {HTMLButtonElement} [controls.cycleButton] next theme
 * @param {HTMLButtonElement} [controls.modeButton] toggle day/night
 * @param {object} [controls.labels] overrides for DEFAULT_LABELS
 * @returns {{ destroy: () => void }}
 */
export function mountAppearance(engine, {
  themeSelect = null,
  modeControl = null,
  nightSelect = null,
  cycleButton = null,
  modeButton = null,
  labels = {},
} = {}) {
  const L = { ...DEFAULT_LABELS, ...labels };
  const themes = engine.getThemes();
  if (themeSelect) fillSelect(themeSelect, themeOptions(themes));
  if (modeControl) fillSelect(modeControl, modeOptions(L));
  if (nightSelect) fillSelect(nightSelect, nightOptions(themes, L));

  if (themeSelect) themeSelect.setAttribute('aria-label', L.theme);
  if (modeControl) modeControl.setAttribute('aria-label', L.mode);
  if (nightSelect) nightSelect.setAttribute('aria-label', L.nightTheme);
  if (cycleButton) cycleButton.setAttribute('aria-label', L.cycle);
  if (modeButton) modeButton.setAttribute('aria-label', L.toggleMode);

  const onTheme = () => engine.setTheme(themeSelect.value);
  const onMode = () => engine.setColorMode(modeControl.value);
  const onNight = () => engine.setNightTheme(nightSelect.value || null);
  const onCycle = () => {
    const list = engine.getThemes();
    const idx = list.findIndex((t) => t.id === engine.getState().themeId);
    engine.setTheme((list[(idx + 1) % list.length] ?? list[0]).id);
  };
  const onToggle = () => engine.setColorMode(engine.getState().mode === 'dark' ? 'light' : 'dark');

  const render = () => {
    const state = engine.getState();
    if (themeSelect) themeSelect.value = state.themeId;
    if (modeControl) modeControl.value = state.colorMode;
    if (nightSelect) nightSelect.value = state.nightThemeId ?? '';
    if (modeButton) {
      // Show the toggle only when pressing it would change the resolved state: a light and a dark
      // result must both be reachable (THEMING.md section 7).
      const canLight = state.theme.modes.includes('light');
      const canDark = state.theme.modes.includes('dark') || Boolean(state.nightThemeId);
      const changesSomething =
        state.theme.modes.length > 1 || state.nightThemeId !== state.themeId;
      modeButton.hidden = !(canLight && canDark && changesSomething);
      modeButton.setAttribute('aria-pressed', String(state.mode === 'dark'));
    }
  };

  themeSelect?.addEventListener('change', onTheme);
  modeControl?.addEventListener('change', onMode);
  nightSelect?.addEventListener('change', onNight);
  cycleButton?.addEventListener('click', onCycle);
  modeButton?.addEventListener('click', onToggle);
  window.addEventListener('ui-theme:change', render);
  render();

  return {
    destroy() {
      themeSelect?.removeEventListener('change', onTheme);
      modeControl?.removeEventListener('change', onMode);
      nightSelect?.removeEventListener('change', onNight);
      cycleButton?.removeEventListener('click', onCycle);
      modeButton?.removeEventListener('click', onToggle);
      window.removeEventListener('ui-theme:change', render);
    },
  };
}
