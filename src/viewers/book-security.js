// RO-96 — Book content is hostile by default.
//
// EPUB/MOBI/FB2/CBZ files are user-supplied documents. foliate-js renders
// reflowable and fixed-layout sections in `blob:` iframes whose sandbox keeps
// `allow-same-origin allow-scripts` for a WebKit event bug (see
// vendor/foliate-js-78914ae/paginator.js and fixed-layout.js). Without a
// defence, a book's <script> or inline `on*` handler could run with access to
// this origin and read the tokens in localStorage.
//
// Defence in depth:
//   1. index.html's Content-Security-Policy already limits the app itself to
//      `script-src 'self'`; local-scheme (blob:/data:) documents inherit that
//      policy in Chromium/WebKit/Firefox.
//   2. Every book document gets its own CSP <meta> (`script-src 'none'`), so
//      even a browser that did not inherit the parent policy cannot execute a
//      script in the book frame.
//   3. Script elements, inline event handlers, `javascript:` URLs, `srcdoc`
//      frames and manifest script items are stripped/refused before the blob
//      URL is created.
//
// This module is intentionally DOM-free: foliate dispatches the serialised
// chapter as a string, so the same code runs in the browser and in Node tests.

export const BOOK_CSP = [
  "default-src 'none'",
  "script-src 'none'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
  "style-src 'self' 'unsafe-inline' blob: data:",
  "img-src 'self' blob: data: https:",
  "font-src 'self' blob: data:",
  "media-src 'self' blob: data:",
  "frame-src 'none'",
  "connect-src 'none'",
].join('; ');

const BOOK_DOCUMENT_TYPES = new Set([
  'application/xhtml+xml',
  'text/html',
  'image/svg+xml',
]);

const URL_ATTRIBUTES = new Set([
  'href',
  'src',
  'xlink:href',
  'action',
  'formaction',
  'poster',
  'data',
]);

export const isBookDocumentType = (type) =>
  BOOK_DOCUMENT_TYPES.has(String(type || '').toLowerCase());

/** Decode the numeric character references a browser would decode in a URL. */
function decodeCharacterReferences(value) {
  return value
    .replace(/&#(x?)([0-9a-f]+);?/gi, (_, hex, number) =>
      String.fromCharCode(parseInt(number, hex ? 16 : 10))
    )
    .replace(/&colon;?/gi, ':')
    .replace(/&(?:tab|newline);?/gi, ' ');
}

function isDangerousUrl(value) {
  // URLs strip ASCII whitespace/control characters before parsing the scheme,
  // so "java\nscript:" must be caught too.
  const compact = decodeCharacterReferences(value).replace(/[\s\u0000-\u001f]+/g, '');
  return /^(?:javascript|vbscript):/i.test(compact);
}

function unquote(raw) {
  if (raw.length >= 2) {
    const first = raw[0];
    const last = raw[raw.length - 1];
    if ((first === '"' && last === '"') || (first === "'" && last === "'")) {
      return raw.slice(1, -1);
    }
  }
  return raw;
}

/** Rewrite one opening tag, dropping code-execution markers. */
function cleanTag(tag) {
  if (/^<\s*[!/?]/.test(tag)) return tag; // closing tag, comment, doctype or PI
  const shape = /^<\s*([^\s/>]+)([\s\S]*)>$/.exec(tag);
  if (!shape) return tag;
  const [, name] = shape;
  let rest = shape[2];
  let selfClose = false;
  if (rest === '/' || /(?:^|[\s"'])\/$/.test(rest)) {
    selfClose = true;
    rest = rest.slice(0, -1);
  }

  const attributes = [];
  const attribute = /([^\s=/>]+)(?:\s*=\s*("[^"]*"|'[^']*'|[^\s>]+))?/g;
  let match;
  while ((match = attribute.exec(rest))) {
    const [, attributeName, rawValue] = match;
    const lower = attributeName.toLowerCase().replace(/^xmlns:/, '');

    // Inline event handlers (onclick, onerror, ONLOAD, …).
    if (/^on[a-z0-9_:-]*$/i.test(attributeName)) continue;
    // Nested inline documents can smuggle a script past a parent CSP.
    if (lower === 'srcdoc') continue;

    if (rawValue === undefined) {
      attributes.push(attributeName);
      continue;
    }
    const value = unquote(rawValue);
    if (URL_ATTRIBUTES.has(lower) && isDangerousUrl(value)) {
      attributes.push(`${attributeName}="#"`);
      continue;
    }
    attributes.push(`${attributeName}=${rawValue}`);
  }

  const suffix = selfClose ? ' /' : '';
  return `<${name}${attributes.length ? ` ${attributes.join(' ')}` : ''}${suffix}>`;
}

/** Walk real tags only, respecting quoted `>` characters, comments and CDATA. */
function rewriteTags(html, rewrite) {
  let out = '';
  let index = 0;
  while (index < html.length) {
    const start = html.indexOf('<', index);
    if (start < 0) {
      out += html.slice(index);
      break;
    }
    out += html.slice(index, start);

    // A bare `<` in prose (e.g. "2 < 3") is not a tag.
    if (!/[a-zA-Z!/?]/.test(html[start + 1] || '')) {
      out += '<';
      index = start + 1;
      continue;
    }

    const blockEnd = (marker, openLength) => {
      const end = html.indexOf(marker, start + openLength);
      return end < 0 ? html.length : end + marker.length;
    };
    if (html.startsWith('<!--', start)) {
      const end = blockEnd('-->', 4);
      out += html.slice(start, end);
      index = end;
      continue;
    }
    if (html.startsWith('<![CDATA[', start)) {
      const end = blockEnd(']]>', 9);
      out += html.slice(start, end);
      index = end;
      continue;
    }

    let cursor = start + 1;
    let quote = '';
    while (cursor < html.length) {
      const char = html[cursor];
      if (quote) {
        if (char === quote) quote = '';
      } else if (char === '"' || char === "'") {
        quote = char;
      } else if (char === '>') {
        break;
      }
      cursor++;
    }
    if (cursor >= html.length) {
      out += html.slice(start);
      break;
    }
    out += rewrite(html.slice(start, cursor + 1));
    index = cursor + 1;
  }
  return out;
}

function stripScriptElements(html) {
  return html
    .replace(
      /<(?:[a-z0-9_.-]+:)?script\b[^>]*>[\s\S]*?<\/\s*(?:[a-z0-9_.-]+:)?script\s*>/gi,
      ''
    )
    .replace(/<\/?(?:[a-z0-9_.-]+:)?script\b[^>]*>/gi, '');
}

/** Comments cannot run, but they could hide a fake <head> from the CSP injector. */
function stripComments(html) {
  return html.replace(/<!--[\s\S]*?-->/g, '');
}

/** Put the book policy before any content, so handlers later in the body are blocked. */
function injectCsp(html) {
  const meta = `<meta http-equiv="Content-Security-Policy" content="${BOOK_CSP}"/>`;
  const head = /<head\b[^>]*>/i.exec(html);
  if (head) {
    const at = head.index + head[0].length;
    return html.slice(0, at) + meta + html.slice(at);
  }
  const root = /<html\b[^>]*>/i.exec(html);
  if (root) {
    const at = root.index + root[0].length;
    return `${html.slice(0, at)}<head>${meta}</head>${html.slice(at)}`;
  }
  const declaration = /^\s*<\?xml[^>]*\?>/i.exec(html);
  const at = declaration ? declaration[0].length : 0;
  return `${html.slice(0, at)}<head>${meta}</head>${html.slice(at)}`;
}

/**
 * Strip every way a book document could run script, then (for HTML/XHTML)
 * prepend a CSP that forbids scripts entirely. SVG skips the <meta> because
 * SVG has no head; the parent policy plus the stripped markup still protect it.
 */
export function sanitizeBookHtml(html, type = 'application/xhtml+xml') {
  let safe = stripComments(stripScriptElements(String(html ?? '')));
  safe = rewriteTags(safe, cleanTag);
  if (String(type).toLowerCase() !== 'image/svg+xml') safe = injectCsp(safe);
  return safe;
}

/**
 * Attach RO-96 hardening to a foliate book before its sections are loaded.
 * EPUB (reflowable and fixed-layout) and MOBI expose `transformTarget` for
 * chapter resources; FB2 is converted to XHTML without a scriptable loader and
 * CBZ contains images only, so they return false here.
 */
export function installBookSecurity(book) {
  const target = book?.transformTarget;
  if (!target || typeof target.addEventListener !== 'function') return false;

  target.addEventListener('load', (event) => {
    const detail = event?.detail;
    if (detail && detail.isScript) detail.allow = false;
  });

  target.addEventListener('data', (event) => {
    const detail = event?.detail;
    if (!detail || !isBookDocumentType(detail.type)) return;
    detail.data = Promise.resolve(detail.data).then((data) =>
      typeof data === 'string' ? sanitizeBookHtml(data, detail.type) : data
    );
  });

  return true;
}
