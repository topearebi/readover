// Service worker update flow.
//
// A new version installs but waits: it never takes over a page the user is
// working in. The page shows a banner; only a tab where the user tapped
// "Update now" reloads, and only after checking for unsaved writing.
//
// Kept out of app.js so it can be tested without a browser.

import { VERSION } from './version.js';

const BANNER_ID = 'sw-update-banner';

/**
 * True when the user has writing on screen that a reload would lose.
 * A textarea or contenteditable with text in it, or a writer title with text in
 * it, that is not hidden (itself or via an ancestor).
 *
 * Only `hidden` is skipped, not `inert`: an overlay over the writer makes it
 * inert while its text is still unsaved. A closed writer is `hidden`.
 */
export function hasUnsavedWriting(doc = document) {
  const nodes = doc.querySelectorAll('textarea, [contenteditable]');
  for (const node of nodes) {
    if (node.hidden || node.closest?.('[hidden]')) continue;
    const text = node.tagName === 'TEXTAREA' ? node.value : node.textContent;
    if (text && text.trim()) return true;
  }
  const title = doc.getElementById('writer-title');
  if (title && !title.closest?.('[hidden]') && title.value && title.value.trim()) return true;
  return false;
}

/**
 * Wire the update banner and the reload-on-controllerchange rule.
 *
 * A tab reloads on `controllerchange` only if the user tapped "Update now" in
 * that tab. Every other tab keeps running, even though the worker changed; its
 * banner stays, and its button reloads that tab (with the same unsaved-writing
 * check).
 *
 * Returns a small controller so tests can drive it.
 */
export function initSwUpdate({
  registration = null,
  navigator: nav = typeof navigator !== 'undefined' ? navigator : null,
  window: win = typeof window !== 'undefined' ? window : null,
  document: doc = typeof document !== 'undefined' ? document : null,
  toast: showToast = null,
  reload = null,
} = {}) {
  const doReload = reload || (() => win?.location?.reload?.());
  let askedToUpdate = false;

  const banner = () => doc?.getElementById?.(BANNER_ID) || null;

  function showBanner() {
    const b = banner();
    if (!b) return;
    const verEl = doc.getElementById('sw-update-version');
    if (verEl) verEl.textContent = `v${VERSION}`;
    b.hidden = false;
    b.classList?.add('is-visible');
  }

  function hideBanner() {
    const b = banner();
    if (!b) return;
    b.classList?.remove('is-visible');
    b.hidden = true;
  }

  function updateNow() {
    if (hasUnsavedWriting(doc)) {
      showToast?.('Save or discard your writing before updating.');
      return false;
    }
    askedToUpdate = true;
    if (registration?.waiting) {
      registration.waiting.postMessage({ type: 'SKIP_WAITING' });
    } else {
      doReload();
    }
    return true;
  }

  function dismiss() {
    hideBanner();
  }

  function onControllerChange() {
    if (!askedToUpdate) return;
    askedToUpdate = false;
    doReload();
  }

  const updateBtn = doc?.getElementById?.('sw-update-btn');
  if (updateBtn) updateBtn.onclick = updateNow;
  const dismissBtn = doc?.getElementById?.('sw-dismiss-btn');
  if (dismissBtn) dismissBtn.onclick = dismiss;

  // A worker already waiting when the page loads.
  if (registration?.waiting) showBanner();

  registration?.addEventListener?.('updatefound', () => {
    const newWorker = registration.installing;
    if (!newWorker) return;
    newWorker.addEventListener('statechange', () => {
      if (newWorker.state === 'installed' && nav?.serviceWorker?.controller) {
        showBanner();
      }
    });
  });

  nav?.serviceWorker?.addEventListener?.('controllerchange', onControllerChange);

  return { showBanner, hideBanner, updateNow, dismiss, onControllerChange, askedToUpdate: () => askedToUpdate };
}
