// Settings sheet: 4-Tab Workstation (Sources & Sync, Garden, Reading & Export, App & Device).
import * as store from '../store.js';
import * as library from '../library.js';
import { displayName, deviceNotesZip, canWrite as canWriteSrc } from '../library.js';
import * as github from '../sources/github.js';
import * as local from '../sources/local.js';
import * as dropbox from '../sources/dropbox.js';
import * as webdav from '../sources/webdav.js';
import * as s3 from '../sources/s3.js';
import { openSheet, el, toast } from './overlay.js';
import * as dataSync from '../sync.js';
import * as outbox from '../outbox.js';
import * as learn from '../learn.js';
import { newNotesHome, notesHome, notesFolder, booksHome, booksFolder, highlightsFolder, attachmentsFolder, canStoreBooks } from '../insights.js';
import { libraryTypes } from './types.js';
import { bookmarkletCode } from '../clip.js';
import { TOKEN_URL } from './setup.js';
import { VERSION } from '../version.js';

const $ = (id) => document.getElementById(id);

export function lastSyncText(id) {
  const t = Number(localStorage.getItem(`readover.lastSync.${id}`));
  if (!t) return 'Not synced yet';
  const mins = Math.round((Date.now() - t) / 60000);
  if (mins < 1) return 'Synced just now';
  if (mins < 60) return `Synced ${mins} min ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 48) return `Synced ${hrs} h ago`;
  return `Synced ${Math.round(hrs / 24)} days ago`;
}

export function cleanPath(val) {
  return (val || '').trim().replace(/\\/g, '/').replace(/^\/+|\/+$/g, '').replace(/\/+/g, '/');
}

export function cleanUrl(val) {
  return (val || '').trim().replace(/\/+$/, '');
}

export function formatDropboxLabel(d) {
  if (!d) return 'Dropbox';
  const name = (d.name || '').trim();
  if (name) {
    return name.startsWith('Dropbox') ? name : `Dropbox (${name})`;
  }
  return 'Dropbox';
}

export function formatS3Label(s) {
  if (!s) return 'S3 / R2';
  const name = (s.name || s.bucket || '').trim();
  return name ? `S3 / R2 (${name})` : 'S3 / R2 Vault';
}

let activeEditSourceFn = null;
export function openEditSource(src) {
  if (activeEditSourceFn) return activeEditSourceFn(src);
}

/** @param app { syncSource(src), addFolder(), reimport(src), sourcesChanged(), applyTheme() } */
export function initSettings(app) {
  const sheet = $('settings-sheet');
  const form = $('repo-form');
  const tokenInput = $('token-input');
  const appVerEl = $('app-version');
  if (appVerEl) appVerEl.textContent = VERSION;

  /* ---- Tab Navigation ---- */
  const tabButtons = Array.from(sheet.querySelectorAll('.settings-tab'));
  const tabPanels = Array.from(sheet.querySelectorAll('.settings-tab-panel'));

  function switchTab(targetId) {
    const valid = tabPanels.some((p) => p.id === targetId);
    const resolvedId = valid ? targetId : 'tab-sources';
    tabButtons.forEach((b) => {
      const active = b.dataset.tab === resolvedId;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-selected', active ? 'true' : 'false');
      b.setAttribute('tabindex', active ? '0' : '-1');
    });
    tabPanels.forEach((p) => {
      const active = p.id === resolvedId;
      p.hidden = !active;
      p.classList.toggle('is-active', active);
    });
  }

  tabButtons.forEach((btn, idx) => {
    btn.onclick = () => switchTab(btn.dataset.tab);
    btn.onkeydown = (e) => {
      let nextIdx = -1;
      if (e.key === 'ArrowRight') nextIdx = (idx + 1) % tabButtons.length;
      else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + tabButtons.length) % tabButtons.length;
      else if (e.key === 'Home') nextIdx = 0;
      else if (e.key === 'End') nextIdx = tabButtons.length - 1;
      if (nextIdx >= 0) {
        e.preventDefault();
        const nextBtn = tabButtons[nextIdx];
        switchTab(nextBtn.dataset.tab);
        nextBtn.focus();
      }
    };
  });

  /* ---- Render Sources ---- */
  async function renderSources() {
    const list = $('source-list');
    const sources = store.getSources();
    const counts = new Map();
    for (const it of await store.items.all()) counts.set(it.sourceId, (counts.get(it.sourceId) || 0) + 1);

    if (!sources.length) {
      list.replaceChildren(el('p', { class: 'empty-sources' }, 'Nothing yet. Connect a source below or start writing.'));
      return;
    }
    const rows = await Promise.all(
      sources.map(async (src) => {
        const n = counts.get(src.id) || 0;
        if (src.type === 'device') return deviceRow(src, n);
        const bits = [];
        if (src.type === 'github') {
          bits.push(`${src.owner}/${src.repo}${src.root ? `/${src.root}` : ''}${src.branch && src.branch !== 'main' ? ` (${src.branch})` : ''}`);
        } else if (src.type === 'dropbox') {
          bits.push('Dropbox (/Apps/Readover)');
          if (src.root) bits.push(src.root);
        } else if (src.type === 'webdav') {
          try {
            bits.push(`WebDAV (${new URL(src.url).hostname})`);
          } catch {
            bits.push('WebDAV');
          }
        } else if (src.type === 's3' || src.type === 'r2') {
          bits.push(`Bucket: ${src.bucket} (${src.type === 'r2' ? 'Cloudflare R2' : 'AWS S3'})`);
          bits.push('Object Vault');
        } else {
          bits.push(src.mode === 'handle' ? 'Local folder' : 'Imported folder');
        }
        bits.push(`${n} ${n === 1 ? 'item' : 'items'}`);
        bits.push(lastSyncText(src.id).replace(/^Synced /, ''));
        const detail = el('div', { class: 'source-detail' }, bits.join(' · '));

        if (src.type === 'github' && !github.canWrite(src)) detail.append(el('br'), 'Read-only (no token)');
        if (src.type === 'dropbox' && !dropbox.canWrite(src)) detail.append(el('br'), 'Read-only (no token)');
        if (src.type === 'webdav' && !webdav.canWrite(src)) detail.append(el('br'), 'Credentials missing');
        if ((src.type === 's3' || src.type === 'r2') && !s3.canWrite(src)) detail.append(el('br'), 'Keys missing');
        if (src.type === 'local' && src.mode === 'handle') {
          const perm = await local.permissionState(src).catch(() => 'missing');
          if (perm !== 'granted') detail.append(el('br'), el('span', { class: 'warn' }, 'Tap Refresh to allow access again'));
        }
        const actions = el('div', { class: 'source-actions' });
        const add = (label, fn, cls) => {
          const b = el('button', { class: cls }, label);
          b.onclick = fn;
          actions.append(b);
        };
        if (src.type === 'local' && src.mode === 'import') add('Re-import', () => app.reimport(src));
        else add('Refresh', () => app.syncSource(src, { userGesture: true }).then(renderSources));
        add('Edit', () => openEditSource(src), 'edit-source-btn');
        add('Remove', async () => {
          if (!confirm(`Remove "${displayName(src)}" from Readover? Your remote files aren't touched.`)) return;
          await store.removeSource(src.id);
          app.sourcesChanged();
          renderSources();
          renderHighlightHome();
        }, 'remove');
        return el('div', { class: 'source' }, el('div', { class: 'source-name' }, displayName(src)), detail, actions);
      })
    );
    list.replaceChildren(...rows);
  }

  /** Notes written before connecting anything. */
  function deviceRow(src, n) {
    const detail = el('div', { class: 'source-detail' }, `${n} ${n === 1 ? 'note' : 'notes'} · only in this browser`);
    const actions = el('div', { class: 'source-actions' });
    const move = el('button', {}, 'Move to…');
    move.onclick = async () => {
      const writable = store.getSources().filter((s) => s.type !== 'device' && canWriteSrc(s));
      if (!writable.length) {
        toast('Connect a writable library (Dropbox, WebDAV, or GitHub) first.');
        return;
      }
      const destSelect = el(
        'select',
        { class: 'field-input' },
        ...writable.map((s) => el('option', { value: s.id }, `${displayName(s)} (${s.type})`))
      );
      const folderInput = el('input', { type: 'text', placeholder: 'Optional subfolder (e.g. notes)', autocomplete: 'off' });
      const { sheet: openSheetModal } = await import('./sheet.js');
      const res = await openSheetModal({
        title: 'Move device notes to library',
        fields: [
          el('p', { class: 'hint' }, 'Transfer notes kept only on this device to a cloud library. Notes will be removed from this device and indexed under the chosen library.'),
          el('label', { class: 'field' }, 'Destination Library', destSelect),
          el('label', { class: 'field' }, 'Destination Folder', folderInput),
        ],
        submit: 'Move notes',
      });
      if (res.value !== 'ok') return;
      const targetId = destSelect.value;
      const targetFolder = folderInput.value.trim();
      toast('Moving notes…');
      try {
        const result = await library.moveNotesBetweenSources(src.id, targetId, {
          targetFolder,
          onProgress: (m) => toast(m),
        });
        toast(library.formatMoveSummary(result));
        app.sourcesChanged();
        renderSources();
        renderHighlightHome();
      } catch (err) {
        toast(`Failed to move notes: ${err.message}`);
      }
    };
    const download = el('button', {}, 'Download');
    download.onclick = async () => {
      const blob = await deviceNotesZip();
      const a = el('a', { href: URL.createObjectURL(blob), download: `readover-notes-${new Date().toISOString().slice(0, 10)}.zip` });
      document.body.append(a);
      a.click();
      a.remove();
    };
    const del = el('button', { class: 'remove' }, 'Delete');
    del.onclick = async () => {
      if (!confirm(`Delete ${n} ${n === 1 ? 'note' : 'notes'} kept only in this browser? This can't be undone.`)) return;
      await store.removeSource(src.id);
      app.sourcesChanged();
      renderSources();
      renderHighlightHome();
    };
    const edit = el('button', { class: 'edit-source-btn' }, 'Edit');
    edit.onclick = () => openEditSource(src);
    if (n) actions.append(move, download);
    actions.append(edit, del);
    return el('div', { class: 'source' }, el('div', { class: 'source-name' }, displayName(src)), detail, actions);
  }

  /* ---- Dedicated Edit Source Modal ---- */
  function doOpenEditSource(src) {
    if (!src) return;
    const dialog = $('edit-source-sheet');
    const editForm = $('edit-source-form');
    if (!dialog || !editForm) return;

    $('edit-source-id').value = src.id;
    $('edit-source-type').value = src.type;
    $('edit-source-title').textContent = `Edit ${displayName(src)}`;
    $('edit-source-name').value = src.name || displayName(src) || '';

    const rootWrap = $('edit-source-root-wrap');
    const rootInput = $('edit-source-root');
    const urlWrap = $('edit-source-url-wrap');
    const urlInput = $('edit-source-url');
    const branchWrap = $('edit-source-branch-wrap');
    const branchInput = $('edit-source-branch');
    const ignoreInput = $('edit-source-ignore');
    const s3Wrap = $('edit-source-s3-wrap');
    const endpointInput = $('edit-source-endpoint');
    const bucketInput = $('edit-source-bucket');
    const regionInput = $('edit-source-region');
    const accessKeyInput = $('edit-source-accesskey');
    const usernameWrap = $('edit-source-username-wrap');
    const usernameInput = $('edit-source-username');
    const credWrap = $('edit-source-credential-wrap');
    const credInput = $('edit-source-credential');
    const credLabel = $('edit-source-credential-label');
    const credHint = $('edit-source-cred-hint');
    const credToggle = $('edit-source-cred-toggle');

    // Reset password visibility state to masked
    if (credInput) {
      credInput.type = 'password';
      credInput.value = '';
    }
    const toggleUse = credToggle?.querySelector('use');
    if (toggleUse) toggleUse.setAttribute('href', '#i-eye');
    credToggle?.setAttribute('aria-pressed', 'false');

    if (src.type === 'github') {
      if (rootWrap) rootWrap.hidden = false;
      if (rootInput) rootInput.value = src.root || '';
      if (urlWrap) urlWrap.hidden = true;
      if (branchWrap) branchWrap.hidden = false;
      if (branchInput) branchInput.value = src.branch || '';
      if (ignoreInput) ignoreInput.value = src.ignore || '';
      if (s3Wrap) s3Wrap.hidden = true;
      if (usernameWrap) usernameWrap.hidden = true;
      if (credWrap) credWrap.hidden = false;
      if (credLabel) credLabel.textContent = 'GitHub Access Token';
      if (credInput) {
        credInput.placeholder = src.token ? '••••••••  (leave blank to keep current)' : 'Optional personal token';
        credInput.value = src.token || '';
      }
      if (credHint) credHint.textContent = 'Token is saved locally on this device.';
    } else if (src.type === 'dropbox') {
      if (rootWrap) rootWrap.hidden = false;
      if (rootInput) rootInput.value = src.root || '';
      if (urlWrap) urlWrap.hidden = true;
      if (branchWrap) branchWrap.hidden = true;
      if (s3Wrap) s3Wrap.hidden = true;
      if (usernameWrap) usernameWrap.hidden = true;
      if (credWrap) credWrap.hidden = false;
      if (credLabel) credLabel.textContent = 'Dropbox Access Token';
      if (credInput) {
        credInput.placeholder = src.token ? '••••••••  (leave blank to keep current)' : 'Dropbox access token';
        credInput.value = src.token || '';
      }
      if (credHint) credHint.textContent = 'OAuth or personal token with read/write access.';
    } else if (src.type === 'webdav') {
      if (rootWrap) rootWrap.hidden = true;
      if (urlWrap) urlWrap.hidden = false;
      if (urlInput) urlInput.value = src.url || '';
      if (branchWrap) branchWrap.hidden = true;
      if (s3Wrap) s3Wrap.hidden = true;
      if (usernameWrap) usernameWrap.hidden = false;
      if (usernameInput) usernameInput.value = src.username || '';
      if (credWrap) credWrap.hidden = false;
      if (credLabel) credLabel.textContent = 'WebDAV Password / App Password';
      if (credInput) {
        credInput.placeholder = src.password ? '••••••••  (leave blank to keep current)' : 'WebDAV password';
        credInput.value = src.password || '';
      }
      if (credHint) credHint.textContent = 'Basic auth credentials sent directly over HTTPS.';
    } else if (src.type === 's3' || src.type === 'r2') {
      if (rootWrap) rootWrap.hidden = false;
      if (rootInput) rootInput.value = src.root || '';
      if (urlWrap) urlWrap.hidden = true;
      if (branchWrap) branchWrap.hidden = true;
      if (s3Wrap) s3Wrap.hidden = false;
      if (endpointInput) endpointInput.value = src.endpoint || '';
      if (bucketInput) bucketInput.value = src.bucket || '';
      if (regionInput) regionInput.value = src.region || 'auto';
      if (accessKeyInput) accessKeyInput.value = src.accessKeyId || '';
      if (usernameWrap) usernameWrap.hidden = true;
      if (credWrap) credWrap.hidden = false;
      if (credLabel) credLabel.textContent = 'Secret Access Key';
      if (credInput) {
        credInput.placeholder = src.secretAccessKey ? '••••••••  (leave blank to keep current)' : 'AWS / R2 Secret Access Key';
        credInput.value = src.secretAccessKey || '';
      }
      if (credHint) credHint.textContent = 'Used for client-side AWS SigV4 signatures.';
    } else if (src.type === 'local') {
      if (rootWrap) rootWrap.hidden = false;
      if (rootInput) rootInput.value = src.root || '';
      if (urlWrap) urlWrap.hidden = true;
      if (branchWrap) branchWrap.hidden = true;
      if (s3Wrap) s3Wrap.hidden = true;
      if (usernameWrap) usernameWrap.hidden = true;
      if (credWrap) credWrap.hidden = true;
    } else {
      if (rootWrap) rootWrap.hidden = true;
      if (urlWrap) urlWrap.hidden = true;
      if (branchWrap) branchWrap.hidden = true;
      if (s3Wrap) s3Wrap.hidden = true;
      if (usernameWrap) usernameWrap.hidden = true;
      if (credWrap) credWrap.hidden = true;
    }

    editForm.onsubmit = async (e) => {
      e.preventDefault();
      const saveBtn = $('edit-source-save-btn');
      if (saveBtn) saveBtn.disabled = true;

      try {
        const patch = {
          name: $('edit-source-name')?.value.trim() || undefined,
        };

        if (src.type === 'github') {
          patch.root = cleanPath(rootInput?.value);
          patch.branch = branchInput?.value.trim() || 'main';
          patch.ignore = ignoreInput?.value.trim() || '';
          const tokenVal = credInput?.value.trim();
          if (tokenVal) patch.token = tokenVal;
          else if (!credInput?.placeholder.includes('keep current')) patch.token = '';
        } else if (src.type === 'dropbox') {
          patch.root = cleanPath(rootInput?.value);
          const tokenVal = credInput?.value.trim();
          if (tokenVal) patch.token = tokenVal;
          else if (!credInput?.placeholder.includes('keep current')) patch.token = '';
        } else if (src.type === 'webdav') {
          patch.url = cleanUrl(urlInput?.value);
          patch.username = usernameInput?.value.trim() || '';
          const passVal = credInput?.value.trim();
          if (passVal) patch.password = passVal;
          else if (!credInput?.placeholder.includes('keep current')) patch.password = '';
        } else if (src.type === 's3' || src.type === 'r2') {
          patch.endpoint = cleanUrl(endpointInput?.value);
          patch.bucket = bucketInput?.value.trim() || '';
          patch.region = regionInput?.value.trim() || 'auto';
          patch.root = cleanPath(rootInput?.value);
          patch.accessKeyId = accessKeyInput?.value.trim() || '';
          const secVal = credInput?.value.trim();
          if (secVal) patch.secretAccessKey = secVal;
          else if (!credInput?.placeholder.includes('keep current')) patch.secretAccessKey = '';
        } else if (src.type === 'local') {
          patch.root = cleanPath(rootInput?.value);
        }

        const updated = store.updateSource(src.id, patch);

        if (typeof dialog.close === 'function') dialog.close();

        app.sourcesChanged?.();
        await renderSources();
        renderHighlightHome();
        renderSync();
        toast(`Updated "${displayName(updated)}"`);
      } catch (err) {
        toast(`Could not update source: ${err.message}`);
      } finally {
        if (saveBtn) saveBtn.disabled = false;
      }
    };

    openSheet(dialog);
  }

  activeEditSourceFn = doOpenEditSource;

  const editCredInput = $('edit-source-credential');
  const editCredToggle = $('edit-source-cred-toggle');
  if (editCredToggle && editCredInput) {
    editCredToggle.onclick = () => {
      const isPass = editCredInput.type === 'password';
      editCredInput.type = isPass ? 'text' : 'password';
      const toggleUse = editCredToggle.querySelector('use');
      if (toggleUse) toggleUse.setAttribute('href', isPass ? '#i-hide' : '#i-eye');
      editCredToggle.setAttribute('aria-pressed', isPass ? 'true' : 'false');
    };
  }
  const editCancelBtn = $('edit-source-cancel-btn');
  const editSourceSheet = $('edit-source-sheet');
  if (editCancelBtn && editSourceSheet) {
    editCancelBtn.onclick = () => {
      if (typeof editSourceSheet.close === 'function') editSourceSheet.close();
    };
  }

  /* ---- GitHub Form ---- */
  function showForm(src = null) {
    form.hidden = false;
    form.reset();
    $('repo-form-title').textContent = src ? `Edit ${displayName(src)}` : 'Add a GitHub repo';
    form.elements.id.value = src?.id || '';
    if (src) {
      form.elements.repo.value = `${src.owner}/${src.repo}`;
      form.elements.branch.value = src.branch || '';
      form.elements.root.value = src.root || '';
      form.elements.ignore.value = src.ignore || '';
      form.elements.name.value = src.name || '';
      form.elements.token.value = src.token || '';
    }
    const moreOptions = form.querySelector('.more-options');
    if (moreOptions) moreOptions.open = Boolean(src && (src.root || src.ignore || src.token || (src.branch && src.branch !== 'main')));
    form.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    form.elements.repo.focus();
  }

  const cancelBtn = form.querySelector('[data-cancel]');
  if (cancelBtn) cancelBtn.onclick = () => (form.hidden = true);
  form.onsubmit = async (e) => {
    e.preventDefault();
    const f = form.elements;
    const parsed = github.parseRepoInput(f.repo.value);
    if (!parsed) {
      toast('Enter the repo as owner/repo, or paste its GitHub link.');
      return;
    }
    const submit = form.querySelector('[type=submit]');
    submit.disabled = true;
    const existing = f.id.value ? store.getSource(f.id.value) : null;
    const src = {
      ...(existing || {}),
      id: existing?.id || store.newId('gh'),
      type: 'github',
      owner: parsed.owner,
      repo: parsed.repo,
      branch: f.branch.value.trim() || parsed.branch,
      root: (f.root.value.trim() || parsed.root).replace(/^\/|\/$/g, ''),
      ignore: f.ignore.value.trim(),
      token: f.token.value.trim(),
      name: f.name.value.trim(),
    };
    try {
      if (!src.branch) src.branch = (await github.repoInfo(src)).defaultBranch;
      if (!src.name) src.name = src.root ? `${src.repo}/${src.root.split('/').pop()}` : src.repo;
      store.saveSource(src);
      form.hidden = true;
      app.sourcesChanged();
      await app.syncSource(src, { userGesture: true });
      if (dataSync.ensureDataHome()) dataSync.syncNow();
      renderSources();
      renderSync();
      renderHighlightHome();
    } catch (err) {
      toast(err.message);
    } finally {
      submit.disabled = false;
    }
  };

  $('add-repo-btn').onclick = () => showForm();
  $('add-folder-btn').onclick = () => app.addFolder().then(renderSources);
  $('folder-input').onchange = (e) => app.importFiles(e.target.files).then(renderSources);

  tokenInput.onchange = () => {
    store.setToken(tokenInput.value);
    toast(tokenInput.value.trim() ? 'Token saved on this device' : 'Token removed');
    if (dataSync.ensureDataHome()) dataSync.syncNow();
    renderToken();
    renderSources();
    renderSync();
    renderHighlightHome();
  };
  $('token-link').href = TOKEN_URL;

  let tokenCheck = 0;
  async function renderToken() {
    const box = $('token-status');
    const token = store.getToken();
    const mine = ++tokenCheck;
    if (!token) {
      box.replaceChildren('No token: public repos only, read-only.');
      return;
    }
    box.replaceChildren('Checking…');
    let text;
    try {
      const login = await github.whoami(token);
      text = login ? [el('span', { class: 'ok' }, `✓ Signed in as ${login}`)] : [el('span', { class: 'err' }, 'GitHub rejected this token. It may have expired.')];
    } catch {
      text = ['Saved. Will be checked when online.'];
    }
    if (mine === tokenCheck) box.replaceChildren(...text);
  }

  /* ---- Dropbox Integration ---- */
  const dbxAppKeyInput = $('dbx-app-key-input');
  const dbxAuthBtn = $('dbx-auth-btn');
  const dbxSaveTokenBtn = $('dbx-save-token-btn');

  function renderDropboxSettings() {
    if (dbxAppKeyInput) {
      dbxAppKeyInput.value = store.getPrefs().dropboxAppKey || '';
    }
    const redirectEl = $('dbx-current-redirect');
    if (redirectEl && typeof window !== 'undefined') {
      redirectEl.textContent = `${window.location.origin}${window.location.pathname}`;
    }
  }

  if (dbxAppKeyInput) {
    dbxAppKeyInput.onchange = () => {
      const val = dbxAppKeyInput.value.trim();
      store.setPrefs({ dropboxAppKey: val });
    };
  }

  if (dbxAuthBtn) {
    dbxAuthBtn.onclick = async () => {
      const clientId = (dbxAppKeyInput?.value.trim() || store.getPrefs().dropboxAppKey || '').trim();
      if (!clientId) {
        toast('Please enter your Dropbox App Key (Client ID) first.');
        dbxAppKeyInput?.focus();
        return;
      }
      store.setPrefs({ dropboxAppKey: clientId });
      dbxAuthBtn.disabled = true;
      try {
        const redirectUri = `${window.location.origin}${window.location.pathname}`;
        const { url } = await dropbox.createPKCEAuthUrl(clientId, redirectUri);
        // Direct redirect for universal PWA and mobile browser support
        window.location.href = url;
      } catch (err) {
        toast(err.message);
        dbxAuthBtn.disabled = false;
      }
    };
  }

  if (dbxSaveTokenBtn) {
    dbxSaveTokenBtn.onclick = async () => {
      const token = $('dbx-token-input')?.value.trim();
      if (!token) {
        toast('Please enter a Dropbox personal access token.');
        return;
      }
      dbxSaveTokenBtn.disabled = true;
      dbxSaveTokenBtn.textContent = 'Verifying…';
      try {
        const user = await dropbox.whoami(token);
        if (!user) {
          toast('Dropbox rejected this token. Check permissions: files.content.read, files.content.write, etc.');
          return;
        }
        const name = $('dbx-name-input')?.value.trim() || `Dropbox (${user})`;
        let src = store.getSources().find((s) => s.type === 'dropbox');
        if (!src) {
          src = {
            id: store.newId('dbx'),
            type: 'dropbox',
            token,
            name,
            root: '',
          };
        } else {
          src.token = token;
          src.name = name;
        }
        store.saveSource(src);
        $('dbx-token-input').value = '';
        $('accordion-dropbox').open = false;
        app.sourcesChanged();
        toast(`Connected ${name}! Syncing…`);
        await app.syncSource(src, { userGesture: true });
        renderSources();
        renderHighlightHome();
      } catch (err) {
        toast(`Dropbox connection failed: ${err.message}`);
      } finally {
        dbxSaveTokenBtn.disabled = false;
        dbxSaveTokenBtn.textContent = 'Connect with Token';
      }
    };
  }

  /* ---- WebDAV Integration ---- */
  sheet.querySelectorAll('[data-dav-preset]').forEach((b) => {
    b.onclick = () => {
      const preset = b.dataset.davPreset;
      const f = $('webdav-form').elements;
      if (preset === 'nextcloud') {
        f.url.value = 'https://cloud.example.com/remote.php/dav/files/USER/Notes';
        f.name.value = 'Nextcloud Notes';
      } else if (preset === 'koofr') {
        f.url.value = 'https://app.koofr.net/dav/Koofr/Notes';
        f.name.value = 'Koofr Notes';
      } else {
        f.url.value = '';
        f.name.value = '';
      }
    };
  });

  $('webdav-form').onsubmit = async (e) => {
    e.preventDefault();
    const f = $('webdav-form').elements;
    const url = f.url.value.trim();
    const username = f.username.value.trim();
    const password = f.password.value.trim();
    const name = f.name.value.trim() || (url ? `WebDAV (${new URL(url).hostname})` : 'WebDAV');

    const submit = $('webdav-save-btn');
    submit.disabled = true;
    const src = {
      id: store.newId('dav'),
      type: 'webdav',
      url,
      username,
      password,
      name,
    };

    try {
      toast('Testing WebDAV connection…');
      await webdav.testConnection(src);
      store.saveSource(src);
      $('webdav-form').reset();
      $('accordion-webdav').open = false;
      app.sourcesChanged();
      toast(`Connected ${name}! Syncing…`);
      await app.syncSource(src, { userGesture: true });
      renderSources();
      renderHighlightHome();
    } catch (err) {
      toast(err.message);
    } finally {
      submit.disabled = false;
    }
  };

  const davCancel = sheet.querySelector('[data-dav-cancel]');
  if (davCancel) {
    davCancel.onclick = () => {
      $('webdav-form').reset();
      $('accordion-webdav').open = false;
    };
  }

  /* ---- S3 / Cloudflare R2 Integration ---- */
  sheet.querySelectorAll('[data-s3-preset]').forEach((b) => {
    b.onclick = () => {
      const preset = b.dataset.s3Preset;
      const f = $('s3-form').elements;
      if (preset === 'r2') {
        f.endpoint.value = 'https://<account_id>.r2.cloudflarestorage.com';
        f.region.value = 'auto';
        f.name.value = 'Cloudflare R2 Books';
      } else if (preset === 's3') {
        f.endpoint.value = 'https://s3.us-east-1.amazonaws.com';
        f.region.value = 'us-east-1';
        f.name.value = 'AWS S3 Books';
      }
    };
  });

  $('s3-form').onsubmit = async (e) => {
    e.preventDefault();
    const f = $('s3-form').elements;
    const endpoint = f.endpoint.value.trim();
    const bucket = f.bucket.value.trim();
    const region = f.region.value.trim() || 'auto';
    const accessKeyId = f.accessKeyId.value.trim();
    const secretAccessKey = f.secretAccessKey.value.trim();
    const isR2 = endpoint.includes('r2.cloudflarestorage.com');
    const name = f.name.value.trim() || `${bucket} (${isR2 ? 'R2' : 'S3'})`;

    const submit = $('s3-save-btn');
    submit.disabled = true;
    const src = {
      id: store.newId('s3'),
      type: isR2 ? 'r2' : 's3',
      endpoint,
      bucket,
      region,
      accessKeyId,
      secretAccessKey,
      name,
    };

    try {
      toast('Testing S3/R2 bucket access…');
      await s3.testConnection(src);
      store.saveSource(src);
      $('s3-form').reset();
      $('accordion-s3').open = false;
      app.sourcesChanged();
      toast(`Connected ${name}! Scanning…`);
      await app.syncSource(src, { userGesture: true });
      renderSources();
      renderHighlightHome();
    } catch (err) {
      toast(err.message);
    } finally {
      submit.disabled = false;
    }
  };

  const s3Cancel = sheet.querySelector('[data-s3-cancel]');
  if (s3Cancel) {
    s3Cancel.onclick = () => {
      $('s3-form').reset();
      $('accordion-s3').open = false;
    };
  }

  /* ---- Sync between devices ---- */
  async function renderSync() {
    const select = $('data-home-select');
    const writable = store.getSources().filter((s) => {
      if (s.type === 'github') return github.canWrite(s);
      if (s.type === 'dropbox') return dropbox.canWrite(s);
      if (s.type === 'webdav') return webdav.canWrite(s);
      return false;
    });
    const home = dataSync.dataHome();
    select.replaceChildren(
      el('option', { value: '' }, 'This device only'),
      ...writable.map((s) => el('option', { value: s.id }, `${displayName(s)} (${s.type})`))
    );
    select.value = home?.id || '';
    select.disabled = !writable.length;

    const info = $('sync-info');
    const last = dataSync.lastSync();
    const homeName = home ? displayName(home) : '';
    if (!writable.length) info.textContent = 'Connect a writable library (Dropbox, WebDAV, or GitHub) for sync.';
    else if (!home) info.textContent = 'Not syncing.';
    else if (!last.at) info.textContent = `In ${homeName}/.readover`;
    else if (last.ok) info.textContent = `In ${homeName}/.readover · synced ${new Date(last.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    else info.textContent = `Couldn't sync: ${last.message}`;
    $('sync-now-btn').hidden = !home;

    const entries = await outbox.list();
    $('outbox-list').replaceChildren(
      ...entries.map((e) => {
        const name = e.path.split('/').pop();
        const discard = el('button', {}, 'Discard');
        discard.onclick = async () => {
          if (!confirm(`Discard your unsaved change to "${name}"? This can't be undone.`)) return;
          await outbox.discard(e.id);
          renderSync();
        };
        const retry = el('button', {}, 'Try again');
        retry.onclick = () => outbox.process({ retryErrors: true }).then(renderSync);
        return el(
          'div',
          { class: 'outbox-item' },
          el('p', {}, el('b', {}, name), ' ', e.error ? el('span', { class: 'err' }, `not saved: ${e.error}`) : 'waiting to save'),
          e.error ? retry : null,
          e.error ? discard : null
        );
      })
    );
  }

  $('data-home-select').onchange = (e) => {
    dataSync.chooseDataHome(e.target.value);
    if (e.target.value) {
      toast('Syncing…');
      dataSync.syncNow().then((r) => {
        toast(r.ok ? 'Synced' : `Couldn't sync: ${r.message}`);
        renderSync();
      });
    }
    renderSync();
  };
  $('sync-now-btn').onclick = async () => {
    const btn = $('sync-now-btn');
    btn.disabled = true;
    const r = await dataSync.syncNow();
    await outbox.process({ retryErrors: true });
    btn.disabled = false;
    toast(r.ok ? 'Synced' : `Couldn't sync: ${r.message}`);
    renderSync();
  };
  window.addEventListener('readover:sync', () => sheet.open && renderSync());
  window.addEventListener('readover:outbox', () => sheet.open && renderSync());

  /* ---- Garden Tab: Note & Book destinations ---- */
  function renderHighlightHome() {
    const sel = $('hl-home-select');
    const writable = store.getSources().filter((s) => s.type !== 'device' && canWriteSrc(s));
    const home = notesHome();
    if (sel) {
      sel.replaceChildren(
        ...writable.map((s) => el('option', { value: s.id }, displayName(s))),
        el('option', { value: 'device' }, 'This device')
      );
      sel.value = home.id;
    }

    const notesFolderInput = $('notes-folder-input');
    if (notesFolderInput) {
      notesFolderInput.value = notesFolder();
    }

    const hlFolderInput = $('hl-folder-input');
    if (hlFolderInput) {
      hlFolderInput.value = highlightsFolder();
    }

    function updateNotesHierarchyHint() {
      const hintEl = $('notes-hierarchy-hint');
      if (!hintEl) return;
      const base = (notesFolderInput ? notesFolderInput.value : notesFolder()).trim().replace(/^\/+|\/+$/g, '');
      const hl = (hlFolderInput ? hlFolderInput.value : highlightsFolder()).trim().replace(/^\/+|\/+$/g, '') || 'Highlights';
      const notesExample = base ? `${base}/{type}/...` : `{type}/... (root)`;
      const hlExample = base ? `${base}/${hl}/...` : `${hl}/...`;
      hintEl.textContent = `Notes: ${notesExample} • Highlights: ${hlExample}`;
    }

    if (notesFolderInput) {
      notesFolderInput.oninput = () => updateNotesHierarchyHint();
      notesFolderInput.onchange = (e) => {
        const val = e.target.value.trim().replace(/^\/+|\/+$/g, '');
        store.setPrefs({ notesFolder: val });
        updateNotesHierarchyHint();
        toast('Notes base folder updated');
      };
    }

    if (hlFolderInput) {
      hlFolderInput.oninput = () => updateNotesHierarchyHint();
      hlFolderInput.onchange = (e) => {
        const val = e.target.value.trim().replace(/^\/+|\/+$/g, '') || 'Highlights';
        store.setPrefs({ highlightsFolder: val });
        updateNotesHierarchyHint();
        toast('Highlights folder updated');
      };
    }

    if (sel) {
      sel.onchange = (e) => {
        store.setPrefs({ notesHome: e.target.value, newNotesHome: e.target.value });
        updateNotesHierarchyHint();
      };
    }

    updateNotesHierarchyHint();

    store.items
      .all()
      .then((all) => $('hl-folder-list')?.replaceChildren(...libraryTypes(all, home, notesFolder()).map((t) => el('option', { value: t }))))
      .catch(() => {});

    // Books & Monographs Destination
    const booksSel = $('books-home-select');
    if (booksSel) {
      const activeBooksHome = booksHome();
      const sources = store.getSources();
      const bookOptions = [];
      const s3Sources = sources.filter((s) => (s.type === 's3' || s.type === 'r2') && canWriteSrc(s));
      for (const s of s3Sources) {
        bookOptions.push(el('option', { value: s.id }, `Object Vault: ${displayName(s)}`));
      }
      const otherWritable = sources.filter((s) => s.type !== 's3' && s.type !== 'r2' && s.type !== 'device' && canStoreBooks(s));
      for (const s of otherWritable) {
        bookOptions.push(el('option', { value: s.id }, `${displayName(s)} (${s.type})`));
      }
      bookOptions.push(el('option', { value: 'device' }, 'This device only (offline blobs)'));
      booksSel.replaceChildren(...bookOptions);
      booksSel.value = activeBooksHome.id;
      booksSel.onchange = (e) => {
        store.setPrefs({ booksHome: e.target.value, acquiredBooksHome: e.target.value });
        toast('Books destination updated');
      };
    }

    // Books folder input
    const booksFolderInput = $('books-folder-input');
    if (booksFolderInput) {
      booksFolderInput.value = booksFolder();
      booksFolderInput.onchange = (e) => {
        const val = e.target.value.trim().replace(/^\/+|\/+$/g, '') || 'books';
        store.setPrefs({ booksFolder: val });
        toast('Books folder updated');
      };
    }

    // Attachments folder input
    const attFolderInput = $('attachments-folder-input');
    const attSel = $('attachments-dest-select');

    function updateAttachmentsDestHint() {
      const hintEl = $('attachments-dest-hint');
      if (!hintEl) return;
      const dest = attSel?.value || 'same-as-note';
      const folder = (attFolderInput?.value || attachmentsFolder() || 'attachments').trim().replace(/\\/g, '/').replace(/^\/+|\/+$/g, '') || 'attachments';

      let targetLabel = 'Same library as note';
      if (dest === 'dropbox') {
        const dbx = store.getSources().find((s) => s.type === 'dropbox' && canWriteSrc(s));
        targetLabel = dbx ? formatDropboxLabel(dbx) : 'Dropbox';
      } else if (dest === 's3' || dest === 'r2') {
        const s3 = store.getSources().find((s) => (s.type === 's3' || s.type === 'r2') && canWriteSrc(s));
        targetLabel = s3 ? formatS3Label(s3) : 'S3 / R2 Vault';
      } else if (dest === 'device') {
        targetLabel = 'This device';
      }

      hintEl.textContent = `Images will be stored in ${targetLabel} / ${folder} /`;
    }

    if (attFolderInput) {
      attFolderInput.value = attachmentsFolder();
      attFolderInput.oninput = () => updateAttachmentsDestHint();
      attFolderInput.onchange = (e) => {
        const val = e.target.value.trim().replace(/\\/g, '/').replace(/^\/+|\/+$/g, '') || 'attachments';
        store.setPrefs({ attachmentsFolder: val });
        updateAttachmentsDestHint();
        toast('Attachments folder updated');
      };
    }

    // Attachments & Media Destination
    if (attSel) {
      const prefs = store.getPrefs();
      const currentDest = prefs.attachmentsVault || prefs.attachmentsDestination || 'same-as-note';
      const options = [
        el('option', { value: 'same-as-note' }, 'Same library as note (default)'),
      ];
      const s3Sources = store.getSources().filter((s) => (s.type === 's3' || s.type === 'r2') && canWriteSrc(s));
      for (const s of s3Sources) {
        options.push(el('option', { value: 's3' }, formatS3Label(s)));
      }
      const dbxSources = store.getSources().filter((s) => s.type === 'dropbox' && canWriteSrc(s));
      for (const d of dbxSources) {
        options.push(el('option', { value: 'dropbox' }, formatDropboxLabel(d)));
      }
      options.push(el('option', { value: 'device' }, 'This device only'));
      attSel.replaceChildren(...options);
      attSel.value = currentDest === 'note-provider' ? 'same-as-note' : currentDest;
      attSel.onchange = (e) => {
        store.setPrefs({ attachmentsVault: e.target.value, attachmentsDestination: e.target.value === 'same-as-note' ? 'note-provider' : e.target.value });
        updateAttachmentsDestHint();
        toast('Attachment destination updated');
      };
      updateAttachmentsDestHint();
    }
  }

  /* ---- Reading Tab: Appearance & Habits ---- */
  $('mix-select').onchange = (e) => store.setPrefs({ highlightMix: Number(e.target.value) });
  $('break-select').onchange = (e) => store.setPrefs({ breakAfter: Number(e.target.value) });

  /* ---- Reading Tab: Export Suite ---- */
  const exportLocalBtn = $('export-local-data-btn');
  if (exportLocalBtn) {
    exportLocalBtn.onclick = async () => {
      exportLocalBtn.disabled = true;
      let url = '';
      try {
        const { blob, count, warnings } = await library.exportLocalDataZip();
        url = URL.createObjectURL(blob);
        const date = new Date().toISOString().slice(0, 10);
        const a = el('a', { href: url, download: `readover-local-backup-${date}.zip` });
        a.click();
        const warnText = warnings.length ? ` (${warnings.length} skipped — see manifest.json)` : '';
        toast(count ? `Exported ${count} local file${count === 1 ? '' : 's'}${warnText}` : 'Downloaded empty local backup (no local-only files)');
      } catch (err) {
        toast(`Export failed: ${err?.message || 'unknown error'}`);
      } finally {
        exportLocalBtn.disabled = false;
        if (url) setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
    };
  }

  $('export-share-test-btn').onclick = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Readover Note Export',
          text: 'Shared from Readover — intentional reading and digital gardening.',
          url: window.location.href,
        });
      } catch (err) {
        if (err.name !== 'AbortError') toast(err.message);
      }
    } else {
      await navigator.clipboard.writeText('Readover Note Export: intentional reading and digital gardening.');
      toast('Native OS share not supported in this desktop browser. Sample copied to clipboard.');
    }
  };

  $('export-copy-test-btn').onclick = async () => {
    const md = '# Note Sample for Publishing\n\n> "Knowledge is a garden, not a warehouse."\n\nFormatted dual-format payload ready for Substack or Medium.';
    const html = '<h1>Note Sample for Publishing</h1><blockquote><p>“Knowledge is a garden, not a warehouse.”</p></blockquote><p>Formatted dual-format payload ready for Substack or Medium.</p>';
    try {
      const blobHtml = new Blob([html], { type: 'text/html' });
      const blobText = new Blob([md], { type: 'text/plain' });
      const item = new ClipboardItem({
        'text/html': blobHtml,
        'text/plain': blobText,
      });
      await navigator.clipboard.write([item]);
      toast('Copied sample rich text + Markdown to clipboard!');
    } catch {
      await navigator.clipboard.writeText(md);
      toast('Copied Markdown note to clipboard!');
    }
  };

  $('export-print-btn').onclick = () => {
    window.print();
  };

  /* ---- App & Device Tab ---- */
  function renderLearning() {
    $('learn-toggle').checked = learn.enabled();
    const { more, less } = learn.describe();
    const box = $('learn-summary');
    if (!learn.enabled()) {
      box.replaceChildren(el('p', { class: 'hint' }, 'Off: a plain shuffle.'));
      return;
    }
    if (!more.length && !less.length) {
      box.replaceChildren(el('p', { class: 'hint' }, 'Nothing learned yet. On this device only.'));
      return;
    }
    const list = (label, rows) =>
      rows.length ? el('div', {}, el('p', { class: 'learn-label' }, label), el('ul', {}, ...rows.map((r) => el('li', {}, r.label)))) : null;
    box.replaceChildren(...[list('More of', more), list('Less of', less)].filter(Boolean));
  }
  $('learn-toggle').onchange = (e) => {
    store.setPrefs({ learn: e.target.checked });
    renderLearning();
  };
  $('learn-reset').onclick = () => {
    if (!confirm('Forget everything the feed has learned on this device?')) return;
    learn.reset();
    renderLearning();
    toast('The feed starts fresh');
  };

  $('clear-books-btn').onclick = async () => {
    const all = await store.blobs.all();
    await store.blobs.bulkDelete(all.map((b) => b.key));
    toast('Removed. Books and attachments re-download when opened.');
    showStorage();
  };
  $('reset-seen-btn').onclick = async () => {
    if (!confirm('Forget what you have seen? Favourites and hidden items stay.')) return;
    const rows = await store.state.all();
    await store.state.bulkPut(rows.map((r) => ({ ...r, lastSeen: 0, seen: 0 })));
    toast('Reading history cleared');
  };

  async function showStorage() {
    const info = $('storage-info');
    if (!navigator.storage?.estimate) {
      info.textContent = '';
      return;
    }
    const { usage = 0 } = await navigator.storage.estimate();
    const persisted = (await navigator.storage.persisted?.()) || false;
    const mb = (b) => (b / 1048576 < 1024 ? `${(b / 1048576).toFixed(1)} MB` : `${(b / 1073741824).toFixed(1)} GB`);
    info.textContent = `${mb(usage)} used${persisted ? ' · Persisted storage active' : ' · Tap to request persistent storage'}`;
    if (!persisted) {
      info.style.cursor = 'pointer';
      info.onclick = async () => {
        const granted = await navigator.storage.persist?.();
        toast(granted ? 'Storage persistence granted' : 'Browser declined persistence');
        showStorage();
      };
    }
  }

  const runDiagBtn = $('run-diagnostics-btn');
  if (runDiagBtn) {
    runDiagBtn.onclick = async () => {
      const { openDiagnostics } = await import('./diagnostics.js');
      openDiagnostics(app);
    };
  }

  /* ---- Clip from anywhere ---- */
  const clipLink = $('clip-bookmarklet');
  clipLink.href = bookmarkletCode();
  clipLink.onclick = (e) => {
    e.preventDefault();
    toast('Drag it to your bookmarks bar, then use it on a page');
  };
  $('clip-shortcut-url').textContent = `${new URL('./', location.href).href}#clip?text=…&url=…`;

  const iosCopyBtn = $('ios-shortcut-copy-btn');
  if (iosCopyBtn) {
    iosCopyBtn.onclick = async () => {
      const schemeUrl = `${new URL('./', location.href).href}#clip?text={text}&url={url}`;
      if (navigator.clipboard?.writeText) {
        try {
          await navigator.clipboard.writeText(schemeUrl);
          toast('Copied Shortcut URL scheme to clipboard!');
        } catch {
          toast(`Shortcut scheme: ${schemeUrl}`);
        }
      } else {
        toast(`Shortcut scheme: ${schemeUrl}`);
      }
    };
  }

  return {
    async open(initialTab = 'tab-sources') {
      switchTab(initialTab);
      const appVer = $('app-version');
      if (appVer) appVer.textContent = VERSION;
      const prefs = store.getPrefs();
      tokenInput.value = store.getToken();
      renderToken();
      $('mix-select').value = String(prefs.highlightMix >= 0.7 ? 0.8 : prefs.highlightMix > 0 ? 0.5 : 0);
      form.hidden = true;
      renderSources();
      renderDropboxSettings();
      renderSync();

      renderHighlightHome();
      renderLearning();
      $('break-select').value = String(prefs.breakAfter || 0);
      showStorage();
      const done = openSheet(sheet);
      if (!store.getSources().length) showForm();
      await done;
    },
    switchTab,
    refresh: renderSources,
    renderHighlightHome,
    openEditSource: doOpenEditSource,
  };
}
