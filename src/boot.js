// RO-96 — Early boot code, kept as an external classic script.
//
// This file must load synchronously in <head> (before the app module) so the
// theme is applied before the first paint and startup errors are caught even
// when the module bundle cannot load. It contains no inline handlers so it is
// compatible with the strict Content-Security-Policy in index.html.
(function () {
  'use strict';

  // Keep the staging copy out of search engines. Production has its own
  // domain, so this does nothing there.
  if (location.hostname.endsWith('.github.io')) {
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex, nofollow';
    document.head.append(meta);
  }

  // RO-96: keep a simple log so a browser check can assert that startup
  // produced no Content-Security-Policy violations.
  window.__readoverCspViolations = [];
  window.addEventListener('securitypolicyviolation', (event) => {
    window.__readoverCspViolations.push({
      directive: event.violatedDirective,
      blockedURI: event.blockedURI,
    });
  });

  function isBenignLayoutError(error) {
    const message =
      (error && (error.message || (error.error && error.error.message) || (error.reason && (error.reason.message || error.reason)))) ||
      (error ? String(error) : '');
    return (
      !message ||
      /ResizeObserver loop/i.test(message) ||
      /ResizeObserver loop completed with undelivered notifications/i.test(message) ||
      /ResizeObserver loop limit exceeded/i.test(message)
    );
  }

  // Boot-time error trap: if an unhandled syntax or module error occurs during
  // load, show a clean recovery card instead of a blank, unresponsive screen.
  function handleBootError(error) {
    if (isBenignLayoutError(error)) return;
    const message =
      (error && (error.message || (error.error && error.error.message) || (error.reason && (error.reason.message || error.reason)))) ||
      (error ? String(error) : '');
    const box = document.getElementById('boot-error-boundary');
    if (!box) return;
    box.style.display = 'flex';
    const messageEl = document.getElementById('boot-error-msg');
    if (messageEl) messageEl.textContent = message || 'Module loading failed';
  }

  window.__readoverBootErrorHandler = handleBootError;
  window.__readoverDetachBootError = function () {
    if (!window.__readoverBootErrorHandler) return;
    window.removeEventListener('error', window.__readoverBootErrorHandler);
    window.removeEventListener('unhandledrejection', window.__readoverBootErrorHandler);
    window.__readoverBootErrorHandler = null;
  };
  window.addEventListener('error', handleBootError);
  window.addEventListener('unhandledrejection', handleBootError);

  function clearCachesAndReload() {
    const registrations =
      navigator.serviceWorker && navigator.serviceWorker.getRegistrations
        ? navigator.serviceWorker.getRegistrations().then((items) =>
            Promise.all(items.map((registration) => registration.unregister()))
          )
        : Promise.resolve();
    registrations
      .then(() => caches.keys())
      .then((keys) => Promise.all(keys.map((key) => caches.delete(key))))
      .then(() => location.reload())
      .catch(() => location.reload());
  }

  function wireRecoveryButtons() {
    const clear = document.getElementById('boot-clear-cache');
    const reload = document.getElementById('boot-reload');
    if (clear) clear.addEventListener('click', clearCachesAndReload);
    if (reload) reload.addEventListener('click', () => location.reload());
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', wireRecoveryButtons, { once: true });
  } else {
    wireRecoveryButtons();
  }
})();
