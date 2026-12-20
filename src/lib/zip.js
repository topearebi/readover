// A tiny .zip writer (stored, no compression). Supports UTF-8 text and raw binary
// entries without bundling an external zip library.
const crcTable = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = crcTable[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

const MAX_ZIP32_ENTRIES = 0xffff;
const MAX_ZIP32_SIZE = 0xffffffff;

export function sanitizeZipPath(rawPath) {
  const parts = String(rawPath || '')
    .replace(/\\/g, '/')
    .split('/')
    .filter((seg) => seg && seg !== '.' && seg !== '..');
  return parts.length ? parts.join('/') : 'file';
}

export function uniqueZipPath(rawPath, seenLower) {
  const clean = sanitizeZipPath(rawPath);
  if (!seenLower.has(clean.toLowerCase())) {
    seenLower.add(clean.toLowerCase());
    return clean;
  }
  const slash = clean.lastIndexOf('/');
  const dir = slash >= 0 ? clean.slice(0, slash + 1) : '';
  const base = slash >= 0 ? clean.slice(slash + 1) : clean;
  const dot = base.lastIndexOf('.');
  const stem = dot > 0 ? base.slice(0, dot) : base;
  const ext = dot > 0 ? base.slice(dot) : '';
  let n = 2;
  while (true) {
    const candidate = `${dir}${stem}-${n}${ext}`;
    if (!seenLower.has(candidate.toLowerCase())) {
      seenLower.add(candidate.toLowerCase());
      return candidate;
    }
    n++;
  }
}

/** files: [{ path, text } | { path, bytes: Uint8Array | ArrayBuffer }] → Blob (application/zip) */
export function makeZip(files) {
  if (!Array.isArray(files)) throw new TypeError('makeZip expects an array of files');
  if (files.length > MAX_ZIP32_ENTRIES) {
    throw new RangeError(`Cannot zip ${files.length} files (ZIP32 limit is ${MAX_ZIP32_ENTRIES})`);
  }
  const enc = new TextEncoder();
  const parts = [];
  const central = [];
  const seenLower = new Set();
  let offset = 0;
  const d = new Date();
  const dosTime = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
  const dosDate = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();

  for (const f of files) {
    const safePath = uniqueZipPath(f?.path, seenLower);
    const name = enc.encode(safePath);
    let data;
    if (f && 'bytes' in f && f.bytes !== undefined) {
      if (f.bytes instanceof Uint8Array) data = f.bytes;
      else if (f.bytes instanceof ArrayBuffer) data = new Uint8Array(f.bytes);
      else if (ArrayBuffer.isView(f.bytes)) data = new Uint8Array(f.bytes.buffer, f.bytes.byteOffset, f.bytes.byteLength);
      else throw new TypeError(`Invalid binary payload for "${safePath}"`);
    } else if (f && typeof f.text === 'string') {
      data = enc.encode(f.text);
    } else {
      throw new TypeError(`Missing text or bytes payload for "${safePath}"`);
    }

    if (data.length > MAX_ZIP32_SIZE || offset + 30 + name.length + data.length > MAX_ZIP32_SIZE) {
      throw new RangeError(`Zip exceeds ZIP32 4 GB limit at "${safePath}"`);
    }

    const crc = crc32(data);
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true);
    local.setUint16(4, 20, true);
    local.setUint16(6, 0x0800, true); // UTF-8 names
    local.setUint16(10, dosTime, true);
    local.setUint16(12, dosDate, true);
    local.setUint32(14, crc, true);
    local.setUint32(18, data.length, true);
    local.setUint32(22, data.length, true);
    local.setUint16(26, name.length, true);
    parts.push(local, name, data);

    const cen = new DataView(new ArrayBuffer(46));
    cen.setUint32(0, 0x02014b50, true);
    cen.setUint16(4, 20, true);
    cen.setUint16(6, 20, true);
    cen.setUint16(8, 0x0800, true);
    cen.setUint16(12, dosTime, true);
    cen.setUint16(14, dosDate, true);
    cen.setUint32(16, crc, true);
    cen.setUint32(20, data.length, true);
    cen.setUint32(24, data.length, true);
    cen.setUint16(28, name.length, true);
    cen.setUint32(42, offset, true);
    central.push(cen, name);
    offset += 30 + name.length + data.length;
  }

  const size = central.reduce((n, p) => n + (p.byteLength ?? p.length), 0);
  if (offset + size + 22 > MAX_ZIP32_SIZE) {
    throw new RangeError('Zip central directory exceeds ZIP32 4 GB limit');
  }
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, files.length, true);
  end.setUint16(10, files.length, true);
  end.setUint32(12, size, true);
  end.setUint32(16, offset, true);
  return new Blob([...parts, ...central, end], { type: 'application/zip' });
}
