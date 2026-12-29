// js/theme-engine.js — ui-themes runtime engine (zero dependencies)

import { resolve, STORAGE_KEYS } from './resolve.js';

const CACHE_PREFIX = 'ui-themes-v';

export class ThemeEngine {
  #basePath;
  #manifest = null;
  #data = null;
  #stored = {};
  #state = null;
  #appDefault = null;
  #appGlyphSvg = null;
  #mql = null;
  #onOsChange = null;
  #onStorage = null;

  /**
   * The app's default theme is read from data-app-default on the theme-init.js tag, so both always agree.
   * @param {object} [options]
   * @param {string} [options.basePath='./vendor/ui-themes'] Base URL to vendored ui-themes folder
   * @param {string} [options.appGlyphSvg] Monochrome SVG markup using {{bg}} and {{accent}} tokens for dynamic favicon
   */
  constructor({ basePath = './vendor/ui-themes', appGlyphSvg = null } = {}) {
    this.#basePath = basePath.replace(/\/+$/, '');
    this.#appGlyphSvg = appGlyphSvg;
  }

  /** Load manifest, tidy saved choices, follow the device setting and apply. */
  async init(manifestData = null) {
    this.#manifest = manifestData || await this.#fetchManifest();
    this.#data = {
      defaultTheme: this.#manifest.defaultTheme,
      aliases: this.#manifest.aliases,
      themes: Object.fromEntries(this.#manifest.themes.map((t) => [t.id, t])),
    };
    this.#appDefault = document.querySelector('script[data-app-default]')?.dataset.appDefault;
    this.#stored = Object.fromEntries(
      Object.entries(STORAGE_KEYS).map(([name, key]) => [name, this.#readStorage(key)])
    );
    this.#migrate();
    await this.#purgeOldCaches();

    this.#mql = window.matchMedia('(prefers-color-scheme: dark)');
    this.#onOsChange = () => this.#apply();
    this.#mql.addEventListener('change', this.#onOsChange);

    // Another tab changing a saved choice fires `storage` here (never in the tab that made the change).
    this.#onStorage = (event) => {
      if (event.key !== null && !Object.values(STORAGE_KEYS).includes(event.key)) return;
      this.#stored = Object.fromEntries(
        Object.entries(STORAGE_KEYS).map(([name, key]) => [name, this.#readStorage(key)])
      );
      this.#apply();
    };
    if (typeof window.addEventListener === 'function') {
      window.addEventListener('storage', this.#onStorage);
    }

    this.#apply();
    return this.getState();
  }

  /** Choose the theme. Unknown ids are ignored. */
  setTheme(id) {
    const real = this.#canonical(id);
    if (real) this.#save('theme', real);
    return this.#apply();
  }

  /** Choose a different theme for night, or null to turn that off. */
  setNightTheme(id) {
    if (id === null) this.#save('night', null);
    else {
      const real = this.#canonical(id);
      if (real && this.#data.themes[real].modes.includes('dark')) this.#save('night', real);
    }
    return this.#apply();
  }

  /** "auto" follows the device; "light" or "dark" forces day or night. */
  setColorMode(mode) {
    if (mode === 'auto' || mode === 'light' || mode === 'dark') this.#save('colorMode', mode);
    return this.#apply();
  }

  getThemes() {
    return this.#manifest ? [...this.#manifest.themes] : [];
  }

  getState() {
    return { ...this.#state, theme: this.#data.themes[this.#state.activeId] };
  }

  destroy() {
    if (this.#mql && this.#onOsChange) {
      this.#mql.removeEventListener('change', this.#onOsChange);
    }
    if (this.#onStorage && typeof window.removeEventListener === 'function') {
      window.removeEventListener('storage', this.#onStorage);
    }
  }

  #canonical(id) {
    const real = this.#data.aliases[id] ?? id;
    return Object.hasOwn(this.#data.themes, real) ? real : null;
  }

  /** Rewrite 1.0 values and retired ids once. Unrecognised values are left alone. */
  #migrate() {
    const { theme, night, legacyLight } = this.#stored;
    if (!theme || theme === 'auto') {
      const pick = this.#canonical(legacyLight);
      if (pick || theme === 'auto') this.#save('theme', pick);
    } else if (this.#canonical(theme) && this.#canonical(theme) !== theme) {
      this.#save('theme', this.#canonical(theme));
    }
    if (this.#canonical(night) && this.#canonical(night) !== night) this.#save('night', this.#canonical(night));
    this.#save('legacyLight', null);
    try { localStorage.removeItem('ui-theme-dark'); } catch { /* ignore */ }
  }

  /** Kept in memory too, so choices still work when storage is blocked. */
  #save(name, value) {
    this.#stored[name] = value;
    try {
      if (value === null) localStorage.removeItem(STORAGE_KEYS[name]);
      else localStorage.setItem(STORAGE_KEYS[name], value);
    } catch { /* ignore */ }
  }

  #apply() {
    this.#state = resolve(this.#data, this.#stored, {
      appDefault: this.#appDefault,
      deviceDark: this.#mql.matches,
    });
    const meta = this.#data.themes[this.#state.activeId];
    document.documentElement.setAttribute('data-theme', meta.id);
    document.documentElement.setAttribute('data-mode', this.#state.mode);
    requestAnimationFrame(() => this.syncBrowserChrome());
    this.#lazyCacheAssets(meta);
    window.dispatchEvent(new CustomEvent('ui-theme:change', { detail: this.getState() }));
    return this.getState();
  }

  async #fetchManifest() {
    const res = await fetch(`${this.#basePath}/themes/manifest.json`);
    if (!res.ok) throw new Error(`ThemeEngine: failed to load manifest (${res.status})`);
    return res.json();
  }

  async #lazyCacheAssets(meta) {
    if (typeof caches === 'undefined' || !this.#manifest?.version) return;
    const urls = [meta.assets?.font, meta.assets?.motifs]
      .filter(Boolean)
      .map((p) => `${this.#basePath}/${p}`);

    if (urls.length === 0) return;

    try {
      const cache = await caches.open(`${CACHE_PREFIX}${this.#manifest.version}`);
      await Promise.all(urls.map(async (url) => {
        const hit = await cache.match(url);
        if (hit) return;
        const res = await fetch(url, { credentials: 'same-origin' });
        if (res.ok && res.type === 'basic') {
          await cache.put(url, res.clone());
        }
      }));
    } catch {
      // Offline or storage restricted; keep system fallbacks active
    }
  }

  async #purgeOldCaches() {
    if (typeof caches === 'undefined' || !this.#manifest?.version) return;
    const current = `${CACHE_PREFIX}${this.#manifest.version}`;
    try {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((k) => k.startsWith(CACHE_PREFIX) && k !== current)
          .map((k) => caches.delete(k))
      );
    } catch {
      // Ignore cache cleanup errors in restricted contexts
    }
  }

  syncBrowserChrome() {
    const cs = getComputedStyle(document.documentElement);
    const themeColor = cs.getPropertyValue('--theme-color').trim();
    const bgCanvas = cs.getPropertyValue('--bg-canvas').trim() || themeColor;
    const accent = cs.getPropertyValue('--accent').trim();

    if (themeColor) {
      document.documentElement.style.backgroundColor = themeColor;
      this.#updateThemeColorMeta(themeColor);
    }

    if (this.#appGlyphSvg) {
      const link = document.getElementById('ui-favicon');
      if (link) {
        const svg = this.#appGlyphSvg
          .replaceAll('{{bg}}', bgCanvas)
          .replaceAll('{{accent}}', accent);
        link.setAttribute('href', `data:image/svg+xml,${encodeURIComponent(svg)}`);
      }
    }
  }

  #updateThemeColorMeta(hex) {
    let meta = document.querySelector('meta[name="theme-color"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'theme-color';
      document.head.appendChild(meta);
    }
    meta.setAttribute('content', hex);
    requestAnimationFrame(() => {
      meta.setAttribute('content', hex);
    });
  }

  #readStorage(key) {
    try { return localStorage.getItem(key); } catch { return null; }
  }
}
