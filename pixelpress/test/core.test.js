const test = require('node:test');
const assert = require('node:assert/strict');
const core = require('../core.js');

test('recognizes supported image types and extensions', () => {
  assert.equal(core.imageType({ type: 'image/webp', name: 'a' }), 'image/webp');
  assert.equal(core.imageType({ type: '', name: 'photo.JPEG' }), 'image/jpeg');
  assert.equal(core.imageType({ type: '', name: 'notes.txt' }), '');
});

test('fits within bounds while preserving aspect ratio', () => {
  assert.deepEqual(core.targetSize(4000, 3000, '1200', '800', true), { width: 1067, height: 800 });
  assert.deepEqual(core.targetSize(4000, 3000, '', '600', true), { width: 800, height: 600 });
  assert.deepEqual(core.targetSize(4000, 3000, '', '', true), { width: 4000, height: 3000 });
  assert.deepEqual(core.targetSize(4000, 3000, '800', '800', false), { width: 800, height: 800 });
});

test('rejects invalid and excessive output dimensions', () => {
  for (const w of ['0', '-1', '1.5', '16385', 'abc']) {
    assert.throws(() => core.targetSize(100, 100, w, '', true));
  }
  assert.throws(() => core.targetSize(100, 100, '10000', '10000', false));
  assert.throws(() => core.targetSize(0, 100, '', '', true));
});

test('creates predictable and unique output names', () => {
  assert.equal(core.outputName('山景.final.jpeg', 'image/webp'), '山景.final-edited.webp');
  assert.deepEqual(core.uniqueNames(['a.jpg', 'A.jpg', 'a-2.jpg']), ['a.jpg', 'A-2.jpg', 'a-2-2.jpg']);
  assert.equal(core.formatBytes(1024), '1.0 KB');
});

test('writes a ZIP with UTF-8 filenames, correct CRC and central directory', async () => {
  const bytes = new TextEncoder().encode('hello');
  assert.equal(core.crc32(bytes), 0x3610a686);
  const zip = await core.makeZip([{ name: '图片.png', blob: new Blob([bytes]) }]);
  const data = new Uint8Array(await zip.arrayBuffer());
  const view = new DataView(data.buffer);
  assert.equal(view.getUint32(0, true), 0x04034b50);
  assert.equal(view.getUint16(6, true), 0x800);
  assert.equal(view.getUint32(14, true), core.crc32(bytes));
  const nameLength = view.getUint16(26, true);
  assert.equal(new TextDecoder().decode(data.slice(30, 30 + nameLength)), '图片.png');
  const end = data.length - 22;
  assert.equal(view.getUint32(end, true), 0x06054b50);
  assert.equal(view.getUint16(end + 10, true), 1);
  assert.equal(view.getUint32(view.getUint32(end + 16, true), true), 0x02014b50);
});
