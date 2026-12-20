// Insights: one note per idea, made by selecting text anywhere (a book, a PDF, a note,
// an export). And the inbox: exports from other readers and the older grouped
// Highlights/<Book>.md files, whose highlights wait as seeds until they become insights.
//
// An insight file:
//
//   ---
//   title: The best ideas arrive when you revisit…
//   date: 2026-10-11 11:54 +0100
//   source: Atomic Habits
//   tags: []
//   ---
//
//   > The best ideas arrive when you revisit what you wrote.
//   >
//   > — Atomic Habits, Chapter 3, p. 42
//   <!-- readover {"book":"gh:tope/books|Atomic Habits.epub","at":"epubcfi(…)"} -->
//
//   The thought written when it was saved, if any.
import * as store from './store.js';
import * as library from './library.js';
import { parseFrontmatter, newNotePath, newNoteText, formatGardenNoteBody, extractInsightComponents, addToSection, addRelatedLink } from './notefile.js';
import { entries } from './notes-index.js';
import { ANCHOR_RE, extractHighlights } from './markdown.js';
import { parseImport } from './imports.js';
import * as dataSync from './sync.js';
import { validateBinaryPayload, cloneBlob } from './utils/binary.js';
import { toast } from './ui/overlay.js';

export { formatGardenNoteBody, extractInsightComponents, addToSection, addRelatedLink };


/* ---------- Where new notes and books go ---------- */

/** The library new notes and insights are saved to (Settings → Reading/Garden). */
export function notesHome() {
  const prefs = store.getPrefs();
  const sources = store.getSources();
  const pick = (id) => {
    if (!id) return null;
    if (id === library.DEVICE_ID) return library.deviceSource(false) || { id: library.DEVICE_ID, type: 'device', name: 'This device', virtual: true };
    return sources.find((s) => s.id === id && library.canWrite(s));
  };
  return (
    pick(prefs.notesHome) ||
    pick(prefs.newNotesHome) ||
    pick(prefs.highlightHome) || // the older setting, for books
    dataSync.dataHome() ||
    sources.find((s) => s.type !== 'device' && library.canWrite(s)) ||
    // The on-device notebook, without creating it just by asking.
    library.deviceSource(false) || { id: library.DEVICE_ID, type: 'device', name: 'This device', virtual: true }
  );
}

/** Backward compatible alias for notesHome */
export const newNotesHome = notesHome;

/** The archive where acquired EPUBs, PDFs, and books are stored. */
/** Whether a source can store binary book files (GitHub is excluded per decision 0002). */
export function canStoreBooks(src) {
  if (!src) return false;
  if (src.type === 'device') return true;
  if (src.type === 'github') return false;
  if (src.type === 'local') return src.mode === 'handle';
  return (src.type === 's3' || src.type === 'r2' || src.type === 'dropbox' || src.type === 'webdav') && library.canWrite(src);
}

/**
 * The library where acquired/ingested books (EPUBs/PDFs) are stored.
 * Defaults to S3/R2, then another book-capable library, else This device. Never GitHub.
 */
export function booksHome() {
  const prefs = store.getPrefs();
  const sources = store.getSources();
  const pick = (id) => {
    if (!id) return null;
    if (id === library.DEVICE_ID) return library.deviceSource(false) || { id: library.DEVICE_ID, type: 'device', name: 'This device', virtual: true };
    const found = sources.find((s) => s.id === id);
    return canStoreBooks(found) ? found : null;
  };
  return (
    pick(prefs.booksHome) ||
    pick(prefs.acquiredBooksHome) ||
    sources.find((s) => (s.type === 's3' || s.type === 'r2') && library.canWrite(s)) ||
    sources.find((s) => s.type !== 'device' && canStoreBooks(s)) ||
    library.deviceSource(true)
  );
}

/**
 * The base folder where authored notes live within the connected library (Settings → Notes base folder).
 * Defaults to '' (root of the library).
 */
export function notesFolder() {
  const v = store.getPrefs().notesFolder;
  return v == null ? '' : String(v).trim().replace(/^\/+|\/+$/g, '');
}

/**
 * Computes the full base directory for notes within a library (combining src.root and notesFolder).
 */
export function notesRoot(src = null) {
  const target = src || notesHome();
  const root = String(target?.root || '').replace(/^\/+|\/+$/g, '');
  const base = notesFolder();
  return [root, base].filter(Boolean).join('/');
}

/**
 * The folder insights and clips go to (Settings → Highlights folder). Highlights/ unless
 * chosen; '' is the base level of the library.
 */
export function highlightsFolder() {
  const v = store.getPrefs().highlightsFolder;
  return v == null ? 'Highlights' : String(v).trim().replace(/^\/+|\/+$/g, '');
}

/**
 * The subfolder where WebP images and sketches are stored. attachments/ unless
 * chosen; '' is the top level of the library.
 */
export function attachmentsFolder() {
  const v = store.getPrefs().attachmentsFolder;
  return v == null ? 'attachments' : String(v).replace(/^\/+|\/+$/g, '');
}

/**
 * The subfolder where EPUBs and PDFs are stored. books/ unless
 * chosen; '' is the top level of the library.
 */
export function booksFolder() {
  const v = store.getPrefs().booksFolder;
  return v == null ? 'books' : String(v).replace(/^\/+|\/+$/g, '');
}

/**
 * Commits an acquired or ingested book binary into the booksHome vault.
 * Writes to IndexedDB and triggers cloud upload if a remote adapter is active.
 */
export async function saveBookToVault({ blob, file, filename, title = '', author = '', format = '', sourceId = null, folder = null }) {
  const rawPayload = blob || file;
  if (!rawPayload) {
    throw new Error('Upload failed: no book file or binary payload provided.');
  }

  // Pre-flight inspection & clone
  const { body: validatedPayload, size: payloadSize } = await validateBinaryPayload(rawPayload);

  const actualFilename = filename || file?.name || '';
  const requestedSource = sourceId ? store.getSource(sourceId) : null;
  let targetSource = requestedSource || booksHome();
  if (!canStoreBooks(targetSource)) {
    targetSource = library.deviceSource(true);
  }
  if (targetSource.type === 'device') {
    targetSource = library.deviceSource(true);
  }
  const ext = format === 'pdf' ? 'pdf' : (format === 'epub' ? 'epub' : (actualFilename?.split('.').pop()?.toLowerCase() || 'epub'));
  const safeFilename = actualFilename || (title ? `${String(title).replace(/[^a-zA-Z0-9_\-]/g, '_')}.${ext}` : `book-${Date.now()}.${ext}`);
  const destFolder = folder != null ? String(folder).replace(/^\/+|\/+$/g, '') : booksFolder();
  const root = String(targetSource.root || '').replace(/^\/+|\/+$/g, '');
  const combinedFolder = [root, destFolder].filter(Boolean).join('/');
  const path = [combinedFolder, safeFilename].filter(Boolean).join('/');
  const itemKey = store.keyOf(targetSource.id, path);

  const item = {
    key: itemKey,
    sourceId: targetSource.id,
    path,
    folder: combinedFolder,
    name: safeFilename,
    kind: ext === 'pdf' ? 'pdf' : 'epub',
    sha: `vault:${Date.now()}`,
    size: payloadSize,
    addedAt: Date.now(),
  };

  // Cache locally in IndexedDB
  await store.items.put(item);
  await store.blobs.put({
    key: itemKey,
    sourceId: targetSource.id,
    sha: item.sha,
    blob: cloneBlob(validatedPayload),
  });

  if (title || author) {
    const existingThumb = await store.thumbs.get(itemKey);
    await store.thumbs.put({
      ...(existingThumb || {}),
      key: itemKey,
      sourceId: targetSource.id,
      sha: item.sha,
      title: title || existingThumb?.title || safeFilename.replace(/\.[^.]+$/, ''),
      author: author || existingThumb?.author || '',
    });
  }

  // Upload to remote storage if connected (Fail-Fast Upload Rejection & Rollback)
  if (targetSource && targetSource.type !== 'device') {
    try {
      if (targetSource.type === 'dropbox') {
        const { putAttachment } = await import('./sources/dropbox.js');
        await putAttachment(targetSource, path, cloneBlob(validatedPayload));
      } else if (targetSource.type === 'webdav') {
        const { putFile } = await import('./sources/webdav.js');
        await putFile(targetSource, path, cloneBlob(validatedPayload));
      } else if (targetSource.type === 's3' || targetSource.type === 'r2') {
        const { putFile } = await import('./sources/s3.js');
        await putFile(targetSource, path, cloneBlob(validatedPayload));
      } else if (targetSource.type === 'local' && targetSource.mode === 'handle') {
        const { writeBlob } = await import('./sources/local.js');
        await writeBlob(targetSource, path, cloneBlob(validatedPayload));
      }
    } catch (uploadErr) {
      // Roll back local items so we don't report success or leave corrupt/0-byte ghost on the shelf
      await store.items.delete(itemKey).catch(() => {});
      await store.blobs.delete(itemKey).catch(() => {});
      await store.thumbs.delete(itemKey).catch(() => {});
      throw uploadErr;
    }
  }

  // Pre-generate cover thumbnail
  try {
    const { getCover } = await import('./covers.js');
    await getCover(item);
  } catch {}

  window.dispatchEvent(new CustomEvent('readover:shelf-refresh'));
  if (targetSource.type === 'device' && typeof document !== 'undefined' && typeof document.getElementById === 'function' && document.getElementById('toast')) {
    toast(`Saved "${title || safeFilename}" on This device`);
  }

  return item;
}

/** Pick a non-colliding path in `targetFolder` so a shared/opened note never replaces an existing one. */
async function uniqueIncomingNotePath(sourceId, targetFolder, filename) {
  const pending = new Set((await store.outbox.all().catch(() => [])).map((p) => store.keyOf(p.sourceId, p.path)));
  const dot = filename.lastIndexOf('.');
  const stem = dot > 0 ? filename.slice(0, dot) : filename;
  const ext = dot > 0 ? filename.slice(dot) : '';

  let suffix = 1;
  while (true) {
    const candidateName = suffix === 1 ? filename : `${stem}-${suffix}${ext}`;
    const candidatePath = targetFolder ? `${targetFolder}/${candidateName}` : candidateName;
    const candidateKey = store.keyOf(sourceId, candidatePath);
    const exists = (await store.items.get(candidateKey)) || pending.has(candidateKey);
    if (!exists) return { path: candidatePath, name: candidateName, key: candidateKey };
    suffix++;
  }
}

/**
 * Commits a shared or opened Markdown note file to the user's chosen notes library.
 * On GitHub, queues in outbox (kept and sent later if offline).
 * On write failure, keeps locally with a `local-unsent:` sha and informs the user.
 */
export async function commitIncomingNote(file, text) {
  const title = file.name.replace(/\.[^.]+$/, '').replace(/[_]+/g, ' ');
  const home = notesHome();
  const base = notesFolder();
  const hl = highlightsFolder();
  const targetFolder = [base, hl].filter(Boolean).join('/');
  const { path: targetPath, name: finalName, key: itemKey } = await uniqueIncomingNotePath(home.id, targetFolder, file.name);
  const src = store.getSource(home.id) || home;
  const canToast = typeof document !== 'undefined' && typeof document.getElementById === 'function' && Boolean(document.getElementById('toast'));

  if (src && library.canWrite(src)) {
    try {
      const saved = await library.writeNote(src, targetPath, text);
      const item = (saved && saved.key ? saved : await store.items.get(itemKey)) || {
        key: itemKey,
        sourceId: src.id,
        path: targetPath,
        folder: targetFolder,
        name: finalName,
        kind: 'note',
        addedAt: Date.now(),
      };
      if (canToast) toast(`Saved “${title}” to notes`);
      return { item, synced: true, error: null };
    } catch (err) {
      console.warn('Could not write note to remote sync adapter:', err);
      const localSha = `local-unsent:${Date.now()}`;
      const localItem = {
        key: itemKey,
        sourceId: src.id,
        path: targetPath,
        folder: targetFolder,
        name: finalName,
        kind: 'note',
        sha: localSha,
        addedAt: Date.now(),
      };
      await store.items.put(localItem);
      await store.content.put({ key: itemKey, sourceId: src.id, sha: localSha, text });
      if (canToast) toast(`Saved “${title}” on this device only (${err?.message || 'upload failed'})`);
      return { item: localItem, synced: false, error: err };
    }
  }

  const localSha = `local-unsent:${Date.now()}`;
  const localItem = {
    key: itemKey,
    sourceId: home.id,
    path: targetPath,
    folder: targetFolder,
    name: finalName,
    kind: 'note',
    sha: localSha,
    addedAt: Date.now(),
  };
  await store.items.put(localItem);
  await store.content.put({ key: itemKey, sourceId: home.id, sha: localSha, text });
  if (canToast) toast(`Saved “${title}” on this device only`);
  return { item: localItem, synced: false, error: null };
}

/* ---------- Making an insight ---------- */

/** "The best ideas arrive when you revisit…": the first words of a quote. */
export function titleFromQuote(quote, words = 8) {
  const plain = String(quote || '')
    .replace(/[*_`=>#[\]]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  const all = plain.split(' ').filter(Boolean);
  const head = all.slice(0, words).join(' ').replace(/[\s,;:.!?…—–-]+$/, '');
  return all.length > words ? `${head}…` : head || 'Untitled insight';
}

/** The Markdown body of an insight: the quote, where it's from, a hidden anchor, your thought, and provenance. */
export function insightBody({ quote, attribution = '', anchor = null, thought = '', related = [], sourceTitle = '' }) {
  const lines = [];
  const cleanSource = String(sourceTitle || '').replace(/[*_`]/g, '').trim();
  const bookLink = cleanSource ? `[[${cleanSource}]]` : '';
  const locOnly = attribution.replace(new RegExp(`^${cleanSource}[,\\s]*`, 'i'), '').trim();

  // 1. Obsidian-compatible citation callout
  if (bookLink) {
    lines.push(`> [!quote]+ ${bookLink}${locOnly ? ` (${locOnly})` : ''}`);
  }
  for (const l of String(quote).trim().split(/\r?\n/)) {
    lines.push(l.trim() ? `> ${l.trim()}` : '>');
  }
  if (attribution) {
    const attr = bookLink ? `— ${bookLink}${locOnly ? `, ${locOnly}` : ''}` : `— ${attribution}`;
    lines.push('>', `> ${attr}`);
  }
  if (anchor) lines.push(`<!-- readover ${JSON.stringify(anchor)} -->`);

  const parts = [lines.join('\n')];
  const mine = String(thought || '').trim();
  if (mine) parts.push(mine);

  // 2. Deterministic Provenance section with jump-to-source deep link
  if (anchor?.book) {
    const jumpUrl = `readover://open?book=${encodeURIComponent(anchor.book)}&at=${encodeURIComponent(anchor.at || '')}`;
    const prov = [
      '## Source & Provenance',
      `- Source: ${bookLink || cleanSource || 'Book'}`,
      locOnly ? `- Location: ${locOnly}` : null,
      `- [Jump to passage in book](${jumpUrl})`,
    ].filter(Boolean);
    parts.push(prov.join('\n'));
  }

  if (related.length) {
    parts.push(`## Related\n\n${related.map((l) => `- ${l}`).join('\n')}`);
  }

  return parts.join('\n\n');
}

/**
 * Save a new insight note in the new-notes library, in the highlights folder.
 * @param o { quote, sourceTitle, attribution, anchor, thought, title, tags, meta (more frontmatter), related ([[links]]) }
 * @returns { item, where, file }  `file` is "<sourceKey>|<path>", as stored on book highlights.
 */
export async function createInsight({ quote, sourceTitle = '', attribution = '', anchor = null, thought = '', title = '', tags = [], meta = {}, related = [] }) {
  if (!String(quote || '').trim()) throw new Error('Nothing selected');
  let dest = newNotesHome();
  if (dest.virtual) dest = library.deviceSource(true);
  const finalTitle = String(title || '').trim() || titleFromQuote(quote);
  // Inside the library's root folder, combining base notes folder and highlights subfolder
  const root = String(dest.root || '').replace(/^\/+|\/+$/g, '');
  const base = [root, notesFolder()].filter(Boolean).join('/');
  const folder = [base, highlightsFolder()].filter(Boolean).join('/');
  const path = await newNotePath(folder, finalTitle.replace(/…$/, ''), async (p) => Boolean(await store.items.get(store.keyOf(dest.id, p))));

  // Highlight Metadata Contract: ensure type: highlight and deterministic coordinates
  const highlightMeta = {
    ...(sourceTitle ? { source: sourceTitle, book_title: sourceTitle } : {}),
    ...(anchor?.book ? { book_ref: anchor.book, book_format: anchor.format || (anchor.book.endsWith('.pdf') ? 'pdf' : 'epub') } : {}),
    ...(anchor?.at ? { locator: { type: anchor.format === 'pdf' ? 'pdf_page' : 'epubcfi', cfi: anchor.at, page: anchor.page, chapter: anchor.chapter } } : {}),
    ...meta,
  };
  if (!highlightMeta.type) highlightMeta.type = 'highlight';

  const text = newNoteText({
    title: finalTitle,
    tags,
    extra: highlightMeta,
    body: insightBody({ quote, attribution, anchor, thought, related, sourceTitle }),
  });
  const item = await library.writeNote(dest, path, text, { message: `Readover: new insight ${path}` });
  bump();
  return { item, where: dest.type === 'device' ? '' : library.displayName(dest), file: `${store.sourceKey(dest)}|${path}` };
}


/* ---------- The inbox ---------- */

/**
 * Is this note an inbox of highlights rather than an insight? Exports from other
 * readers, and the grouped highlight files Readover wrote before insights (they hold
 * Readover anchors but have neither `date` nor the `type` earlier insights carried).
 */
export function isInbox(text, path) {
  if (parseImport(text || '', path)) return true;
  const { meta, body } = parseFrontmatter(text || '');
  if (meta.type || meta.date) return false;
  return body.split(/\r?\n/).some((l) => ANCHOR_RE.test(l));
}

/**
 * Does this item qualify for "Make it a note"?
 * Strictly scoped to insights, highlights, and seed cards with quotes,
 * rather than appearing on ordinary plain notes.
 */
export function isInsightOrHighlight(item, note = null, rawText = '') {
  if (!item) return false;
  // Highlight cards or notes containing parsed highlights
  if (note?.highlights?.length > 0) return true;
  // Items in highlights folder
  const folder = String(item.folder || '').toLowerCase();
  if (folder === 'highlights' || folder.endsWith('/highlights')) return true;
  // Check text content for inbox or blockquotes
  const text = String(rawText || note?.body || '');
  if (isInbox(text, item.path)) return true;
  if (/<!--\s*readover\s+.*-->/i.test(text)) return true;
  if (/(?:^|\n)\s*>\s*.+/m.test(text)) return true;
  if (note?.meta?.source || note?.meta?.book) return true;
  return false;
}

const norm = (s) =>
  String(s || '')
    .replace(/[*_`=>[\]]/g, '')
    .replace(/[“”"‘’']/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

let version = 0;
let cache = null;
function bump() {
  version++;
}
if (typeof window !== 'undefined') window.addEventListener('readover:notes-changed', bump);

/**
 * Everything the inbox needs, worked out from the notes on this device:
 * quotes already turned into insights, and for each inbox file its highlights
 * with the ones still waiting (seeds).
 */
export async function inboxState() {
  const all = await entries();
  const signature = `${version}|${all.length}|${all.reduce((n, e) => n + (e.item.sha || '').length + (e.hasText ? 1 : 0), 0)}`;
  if (cache?.signature === signature) return cache;
  const quotes = [];
  const inboxes = new Map();
  for (const e of all) {
    if (!e.hasText) continue;
    const raw = (await store.content.get(e.item.key))?.text || '';
    if (isInbox(raw, e.item.path)) {
      const imported = parseImport(raw, e.item.path);
      inboxes.set(e.item.key, { item: e.item, highlights: imported ? imported.highlights : extractHighlights(parseFrontmatter(raw).body) });
    } else {
      // Quotes in your notes: blockquotes count as already taken in.
      for (const m of e.text.matchAll(/(?:^|\n)((?:\s*>.*(?:\n|$))+)/g)) {
        const lines = m[1].split('\n').map((l) => l.replace(/^\s*>\s?/, '')).filter((l) => !/^\s*(—|–|--)\s*\S/.test(l));
        const q = norm(lines.join(' '));
        if (q.length >= 12) quotes.push(q);
      }
    }
  }
  const taken = (h) => {
    const t = norm(h.text);
    return quotes.some((q) => t.includes(q) || q.includes(t));
  };
  for (const box of inboxes.values()) {
    box.seeds = box.highlights.filter((h) => !taken(h));
  }
  cache = { signature, inboxes, taken };
  return cache;
}

/** Seeds still waiting in one inbox file (all of its highlights if not known yet). */
export async function seedsOf(item) {
  const box = (await inboxState()).inboxes.get(item.key);
  return box ? box.seeds : null;
}

/** An insight (or any of your notes) that already quotes this text, or null. */
export async function findQuote(quote) {
  const q = norm(quote);
  if (q.length < 12) return null;
  for (const e of await entries()) {
    if (!e.hasText) continue;
    for (const m of e.text.matchAll(/(?:^|\n)((?:\s*>.*(?:\n|$))+)/g)) {
      const lines = m[1].split('\n').map((l) => l.replace(/^\s*>\s?/, '')).filter((l) => !/^\s*(—|–|--)\s*\S/.test(l));
      const t = norm(lines.join(' '));
      if (t.length >= 12 && (t.includes(q) || q.includes(t))) {
        const raw = (await store.content.get(e.item.key))?.text || '';
        if (!isInbox(raw, e.item.path)) return { item: e.item, title: e.title };
      }
    }
  }
  return null;
}
