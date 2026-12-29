// #156: Readover's thin adapter over the shared ui-themes 2.1 engine.
//
// The engine is the only switchboard: it resolves the theme and mode, writes
// data-theme / data-mode, owns the ui-theme / ui-theme-night / ui-color-mode
// keys, follows the device and keeps tabs in sync.
//
// Readover keeps its durable, cross-device preferences in readover.prefs.
// They seed the engine on boot and after a prefs sync, and engine changes are
// mirrored back under a loop guard. Theme ids are validated against the
// current manifest, so old 1.0 ids simply fall back to the app default rather
// than being aliased.
//
// The book reader's comfort themes (data-reader-theme) are a separate axis and
// are never touched here.
import { ThemeEngine } from '../vendor/ui-themes/js/theme-engine.js';
import { mountAppearance } from '../vendor/ui-themes/js/appearance.js';

export const DEFAULT_VISUAL_THEME = 'earthy-forest';

let enginePromise = null;
let applying = false;
let mirror = null;

function preferredMode(colorMode) {
  return colorMode === 'auto' ? 'system' : colorMode;
}

function currentThemeId(themes, id) {
  return themes.some((theme) => theme.id === id) ? id : DEFAULT_VISUAL_THEME;
}

async function ensureEngine() {
  if (!enginePromise) {
    const instance = new ThemeEngine({ basePath: './vendor/ui-themes', appGlyphSvg: null });
    enginePromise = instance
      .init()
      .then(() => instance)
      .catch((error) => {
        enginePromise = null;
        throw error;
      });
  }
  return enginePromise;
}

/**
 * Seed the engine from readover.prefs. `theme` is 'system' | 'light' | 'dark';
 * `visualTheme` is a current ui-themes id. Unknown or legacy ids fall back to
 * the app default without writing an app-local alias map.
 */
export async function applyThemePrefs(prefs = {}) {
  const e = await ensureEngine();
  applying = true;
  try {
    const theme = currentThemeId(e.getThemes(), prefs.visualTheme);
    const mode = prefs.theme === 'light' || prefs.theme === 'dark' ? prefs.theme : 'auto';
    e.setTheme(theme);
    e.setColorMode(mode);
    if (mirror && prefs.visualTheme !== theme) mirror.setPrefs({ visualTheme: theme });
  } finally {
    applying = false;
  }
}

/**
 * Start the engine, mount the shared appearance controls and mirror user
 * changes back into readover.prefs.
 */
export async function initTheme({ getPrefs, setPrefs }) {
  mirror = { getPrefs, setPrefs };
  const e = await ensureEngine();

  window.addEventListener('ui-theme:change', (event) => {
    if (applying) return;
    const state = event.detail || e.getState();
    if (!state) return;
    const prefs = getPrefs();
    const theme = preferredMode(state.colorMode);
    if (prefs.visualTheme !== state.themeId || prefs.theme !== theme) {
      setPrefs({ visualTheme: state.themeId, theme });
    }
  });

  mountAppearance(e, {
    themeSelect: document.getElementById('visual-theme-select'),
    modeControl: document.getElementById('theme-select'),
    nightSelect: document.getElementById('night-theme-select'),
    labels: { mode: 'Day or night' },
  });

  await applyThemePrefs(getPrefs());
  return e;
}
