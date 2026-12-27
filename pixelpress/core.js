/* Shared image sizing, naming and ZIP helpers. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.PixelCore = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const formats = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp'
  };
  const extensions = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };

  function imageType(file) {
    if (Object.prototype.hasOwnProperty.call(formats, file.type)) return file.type;
    const ext = String(file.name || '').split('.').pop().toLowerCase();
    return extensions[ext] || '';
  }

  function dimension(value) {
    if (value === '' || value == null) return null;
    const n = Number(value);
    if (!Number.isInteger(n) || n < 1 || n > 16384) throw new Error('尺寸须为 1 至 16384 之间的整数。');
    return n;
  }

  function targetSize(sourceWidth, sourceHeight, width, height, keepRatio, maxPixels) {
    if (!(sourceWidth > 0 && sourceHeight > 0)) throw new Error('无法读取图片尺寸。');
    const w = dimension(width);
    const h = dimension(height);
    let outWidth = sourceWidth;
    let outHeight = sourceHeight;
    if (keepRatio) {
      const scale = Math.min(1, w ? w / sourceWidth : Infinity, h ? h / sourceHeight : Infinity);
      if (Number.isFinite(scale)) {
        outWidth = Math.max(1, Math.round(sourceWidth * scale));
        outHeight = Math.max(1, Math.round(sourceHeight * scale));
      }
    } else {
      outWidth = w || sourceWidth;
      outHeight = h || sourceHeight;
    }
    const pixelLimit = maxPixels > 0 ? maxPixels : 64000000;
    if (outWidth > 16384 || outHeight > 16384 || outWidth * outHeight > pixelLimit) {
      throw new Error(`输出尺寸过大，请将图片宽高控制在 16384 像素以内，总像素不超过 ${Math.round(pixelLimit / 10000)} 万（可填写较小的输出宽高）。`);
    }
    return { width: outWidth, height: outHeight };
  }

  function outputName(name, type) {
    const base = String(name).replace(/\.[^.]*$/, '') || 'image';
    return `${base}-edited.${formats[type] || 'png'}`;
  }

  function uniqueNames(names) {
    const used = new Set();
    return names.map(name => {
      let candidate = name;
      const dot = name.lastIndexOf('.');
      const base = dot > 0 ? name.slice(0, dot) : name;
      const ext = dot > 0 ? name.slice(dot) : '';
      let i = 2;
      while (used.has(candidate.toLowerCase())) candidate = `${base}-${i++}${ext}`;
      used.add(candidate.toLowerCase());
      return candidate;
    });
  }

  function formatBytes(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  // Detect animated WebP (ANIM chunk / VP8X animation flag) and APNG (acTL chunk).
  function isAnimated(bytes) {
    const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes || []);
    const tag = (o, t) => t.split('').every((c, i) => b[o + i] === c.charCodeAt(0));
    if (b.length >= 21 && tag(0, 'RIFF') && tag(8, 'WEBP')) {
      let o = 12;
      while (o + 8 <= b.length) {
        const size = b[o + 4] | (b[o + 5] << 8) | (b[o + 6] << 16) | (b[o + 7] << 24);
        if (tag(o, 'ANIM')) return true;
        if (tag(o, 'VP8X') && o + 9 <= b.length && (b[o + 8] & 0x02)) return true;
        if (size < 0) break;
        o += 8 + size + (size % 2);
      }
      return false;
    }
    if (b.length >= 8 && b[0] === 0x89 && tag(1, 'PNG')) {
      let o = 8;
      while (o + 8 <= b.length) {
        const size = (b[o] << 24) | (b[o + 1] << 16) | (b[o + 2] << 8) | b[o + 3];
        if (tag(o + 4, 'acTL')) return true;
        if (tag(o + 4, 'IDAT') || size < 0) break;
        o += 12 + size;
      }
    }
    return false;
  }

  const crcTable = Uint32Array.from({ length: 256 }, (_, i) => {
    let n = i;
    for (let j = 0; j < 8; j++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
    return n >>> 0;
  });
  function crc32(bytes) {
    let crc = 0xffffffff;
    for (const byte of bytes) crc = crcTable[(crc ^ byte) & 255] ^ (crc >>> 8);
    return (crc ^ 0xffffffff) >>> 0;
  }

  // ZIP entries use the stored method. Image files are already compressed.
  async function makeZip(entries) {
    if (entries.length > 65535) throw new Error('文件数量超过 ZIP 支持的上限。');
    const encoder = new TextEncoder();
    const local = [];
    const central = [];
    let offset = 0;
    let centralSize = 0;
    const now = new Date();
    const dosTime = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
    const dosDate = ((Math.max(1980, now.getFullYear()) - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
    for (const entry of entries) {
      const name = encoder.encode(entry.name);
      const bytes = new Uint8Array(await entry.blob.arrayBuffer());
      if (name.length > 65535 || bytes.length > 0xffffffff || offset + 30 + name.length + bytes.length > 0xffffffff) {
        throw new Error('文件过大，无法打包为普通 ZIP。');
      }
      const crc = crc32(bytes);
      const h = new Uint8Array(30 + name.length);
      const v = new DataView(h.buffer);
      v.setUint32(0, 0x04034b50, true); v.setUint16(4, 20, true); v.setUint16(6, 0x800, true);
      v.setUint16(10, dosTime, true); v.setUint16(12, dosDate, true);
      v.setUint32(14, crc, true); v.setUint32(18, bytes.length, true); v.setUint32(22, bytes.length, true);
      v.setUint16(26, name.length, true); h.set(name, 30);
      const c = new Uint8Array(46 + name.length);
      const cv = new DataView(c.buffer);
      cv.setUint32(0, 0x02014b50, true); cv.setUint16(4, 20, true); cv.setUint16(6, 20, true);
      cv.setUint16(8, 0x800, true); cv.setUint16(12, dosTime, true); cv.setUint16(14, dosDate, true);
      cv.setUint32(16, crc, true); cv.setUint32(20, bytes.length, true); cv.setUint32(24, bytes.length, true);
      cv.setUint16(28, name.length, true); cv.setUint32(42, offset, true); c.set(name, 46);
      local.push(h, bytes); central.push(c);
      offset += h.length + bytes.length; centralSize += c.length;
    }
    if (offset + centralSize > 0xffffffff) throw new Error('压缩包过大，请分批下载。');
    const end = new Uint8Array(22);
    const ev = new DataView(end.buffer);
    ev.setUint32(0, 0x06054b50, true); ev.setUint16(8, entries.length, true); ev.setUint16(10, entries.length, true);
    ev.setUint32(12, centralSize, true); ev.setUint32(16, offset, true);
    return new Blob([...local, ...central, end], { type: 'application/zip' });
  }

  return { formats, imageType, targetSize, outputName, uniqueNames, formatBytes, isAnimated, crc32, makeZip };
});
