// js/resolve.js — which theme and mode to show (THEMING.md section 7).
// Pure, and the only copy of the rules: theme-engine.js imports it and scripts/build.js inlines it into theme-init.js.

export function resolve(data, stored, env) {
  const canonical = (id) => (Object.hasOwn(data.aliases, id) ? data.aliases[id] : id);
  const known = (id) => {
    const real = id ? canonical(id) : null;
    return real && Object.hasOwn(data.themes, real) ? real : null;
  };
  const has = (id, mode) => data.themes[id].modes.includes(mode);

  // ui-theme-light is a 1.0 key: it was the day pick behind "auto".
  const legacy = !stored.theme || stored.theme === 'auto' ? known(stored.legacyLight) : null;
  const themeId = known(stored.theme) || legacy || known(env.appDefault) || data.defaultTheme;
  const night = known(stored.night);
  const nightThemeId = night && has(night, 'dark') ? night : null;
  const colorMode = stored.colorMode === 'light' || stored.colorMode === 'dark' ? stored.colorMode : 'auto';
  const wanted = colorMode === 'auto' ? (env.deviceDark ? 'dark' : 'light') : colorMode;

  const activeId = wanted === 'dark' && nightThemeId ? nightThemeId : themeId;
  const mode = has(activeId, wanted) ? wanted : data.themes[activeId].modes[0];
  return { themeId, nightThemeId, colorMode, activeId, mode };
}

export const STORAGE_KEYS = {
  theme: 'ui-theme',
  night: 'ui-theme-night',
  colorMode: 'ui-color-mode',
  legacyLight: 'ui-theme-light',
};
