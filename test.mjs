import test from 'node:test';
import assert from 'node:assert/strict';
import {
  loadSpecs,
  findPreset,
  parseJpegDimensions,
  validateExamBuffer,
} from './validate.mjs';

function buildMinimalJpeg(width, height, totalBytes) {
  const header = Buffer.from([
    0xff, 0xd8, // SOI
    0xff, 0xc0, // SOF0
    0x00, 0x0b, // length = 11
    0x08,       // precision
    (height >> 8) & 0xff, height & 0xff,
    (width >> 8) & 0xff, width & 0xff,
    0x01,       // 1 component
    0x01, 0x11, 0x00,
    0xff, 0xda, // SOS
    0x00, 0x08,
    0x01, 0x01, 0x00, 0x00, 0x3f, 0x00,
  ]);
  const eoi = Buffer.from([0xff, 0xd9]);
  const padSize = Math.max(0, totalBytes - header.length - eoi.length);
  return Buffer.concat([header, Buffer.alloc(padSize, 0x00), eoi]);
}

test('bundled dataset contains expected 11 official presets with HTTPS tool links', () => {
  const specs = loadSpecs();
  assert.equal(specs.presets.length, 11);
  for (const preset of specs.presets) {
    assert.ok(preset.id);
    assert.ok(preset.minKB > 0);
    assert.ok(preset.maxKB >= preset.minKB);
    assert.match(preset.browserToolUrl, /^https:\/\/www\.tools360\.in\/tools\//);
  }
});

test('parseJpegDimensions reads SOF0 width and height accurately', () => {
  const jpg = buildMinimalJpeg(413, 531, 30 * 1024);
  assert.deepEqual(parseJpegDimensions(jpg), { width: 413, height: 531 });
});

test('validateExamBuffer passes valid UPSC photo and fails oversized SSC photo', () => {
  const upscPhoto = findPreset('upsc-photo');
  const validBuf = buildMinimalJpeg(500, 500, 45 * 1024);
  assert.equal(validateExamBuffer(validBuf, upscPhoto).ok, true);

  const sscPhoto = findPreset('ssc-photo');
  const oversized = buildMinimalJpeg(413, 531, 80 * 1024);
  const res = validateExamBuffer(oversized, sscPhoto);
  assert.equal(res.ok, false);
  assert.equal(res.checks.find((c) => c.name === 'fileSizeKB').ok, false);
});

test('validateExamBuffer verifies PDF header and KB bounds cleanly', () => {
  const upscPdf = findPreset('upsc-pdf');
  const body = Buffer.concat([Buffer.from('%PDF-1.7\n'), Buffer.alloc(60 * 1024, 0x20)]);
  assert.equal(validateExamBuffer(body, upscPdf).ok, true);

  const nonPdf = Buffer.alloc(60 * 1024, 0x41);
  const bad = validateExamBuffer(nonPdf, upscPdf);
  assert.equal(bad.ok, false);
  assert.equal(bad.checks.find((c) => c.name === 'format').ok, false);
});
