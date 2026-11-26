#!/usr/bin/env node
/**
 * Zero-dependency CLI & module for validating Indian competitive exam
 * photographs, scanned signatures, and certificate PDFs locally.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SPECS_PATH = path.join(__dirname, 'specs', '2026-india-exam-specs.json');

const SOF_MARKERS = new Set([
  0xc0, 0xc1, 0xc2, 0xc3,
  0xc5, 0xc6, 0xc7,
  0xc9, 0xca, 0xcb,
  0xcd, 0xce, 0xcf,
]);

/** Load the bundled 2026 Indian exam upload spec dataset. */
export function loadSpecs() {
  return JSON.parse(fs.readFileSync(SPECS_PATH, 'utf8'));
}

/** Look up a single exam preset by id (e.g., "upsc-photo"). */
export function findPreset(presetId) {
  const { presets } = loadSpecs();
  return presets.find((item) => item.id === presetId) ?? null;
}

/**
 * Parse pixel dimensions from a JPEG Buffer by walking ITU-T T.81 marker segments.
 * Returns { width, height } or null if not a valid JPEG with a Start-of-Frame segment.
 */
export function parseJpegDimensions(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 4) return null;
  if (buffer[0] !== 0xff || buffer[1] !== 0xd8) return null;

  let offset = 2;
  while (offset < buffer.length) {
    if (buffer[offset] !== 0xff) return null;
    while (offset < buffer.length && buffer[offset] === 0xff) offset += 1;
    if (offset >= buffer.length) return null;

    const marker = buffer[offset];
    offset += 1;

    // Standalone markers without length prefix (RST0..RST7, SOI, EOI, TEM)
    if (marker === 0x00 || marker === 0x01 || marker === 0xd8 || marker === 0xd9 || (marker >= 0xd0 && marker <= 0xd7)) {
      if (marker === 0xd9) return null;
      continue;
    }

    if (offset + 2 > buffer.length) return null;
    const segmentLength = buffer.readUInt16BE(offset);
    if (segmentLength < 2 || offset + segmentLength > buffer.length) return null;

    if (SOF_MARKERS.has(marker)) {
      if (segmentLength < 7) return null;
      const height = buffer.readUInt16BE(offset + 3);
      const width = buffer.readUInt16BE(offset + 5);
      return { width, height };
    }

    // Start of Scan marks compressed entropy payload; stop header scan
    if (marker === 0xda) return null;
    offset += segmentLength;
  }

  return null;
}

/** Check whether a Buffer begins with a PDF header (%PDF-). */
export function isPdfBuffer(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 5) return false;
  return buffer.subarray(0, 5).toString('ascii') === '%PDF-';
}

/**
 * Validate raw bytes against an exam preset object.
 * Returns { ok, presetId, sizeKB, width, height, checks }.
 */
export function validateExamBuffer(buffer, preset) {
  if (!preset) throw new Error('Preset is required');
  const sizeKB = Number((buffer.length / 1024).toFixed(2));
  const checks = [];

  if (preset.kind === 'pdf') {
    const validPdf = isPdfBuffer(buffer);
    checks.push({
      name: 'format',
      ok: validPdf,
      expected: preset.formatLabel,
      actual: validPdf ? 'PDF (%PDF- header verified)' : 'Not a valid PDF file',
    });
  } else {
    const dims = parseJpegDimensions(buffer);
    const validJpg = dims !== null;
    checks.push({
      name: 'format',
      ok: validJpg,
      expected: preset.formatLabel,
      actual: validJpg ? 'JPG / JPEG verified' : 'Not a readable JPEG file',
    });

    if (validJpg) {
      const widthOk = dims.width >= preset.minWidth && dims.width <= preset.maxWidth;
      const heightOk = dims.height >= preset.minHeight && dims.height <= preset.maxHeight;
      checks.push({
        name: 'dimensions',
        ok: widthOk && heightOk,
        expected: `${preset.minWidth}-${preset.maxWidth}px W x ${preset.minHeight}-${preset.maxHeight}px H`,
        actual: `${dims.width}x${dims.height}px`,
      });
    }

    const kbOk = sizeKB >= preset.minKB && sizeKB <= preset.maxKB;
    checks.push({
      name: 'fileSizeKB',
      ok: kbOk,
      expected: `${preset.minKB}-${preset.maxKB} KB`,
      actual: `${sizeKB} KB`,
    });

    return {
      ok: checks.every((c) => c.ok),
      presetId: preset.id,
      sizeKB,
      width: dims?.width ?? null,
      height: dims?.height ?? null,
      checks,
    };
  }

  const kbOk = sizeKB >= preset.minKB && sizeKB <= preset.maxKB;
  checks.push({
    name: 'fileSizeKB',
    ok: kbOk,
    expected: `${preset.minKB}-${preset.maxKB} KB`,
    actual: `${sizeKB} KB`,
  });

  return {
    ok: checks.every((c) => c.ok),
    presetId: preset.id,
    sizeKB,
    width: null,
    height: null,
    checks,
  };
}

/** Read a file from disk and validate it against the given preset id. */
export function validateExamFile(filePath, presetId) {
  const preset = findPreset(presetId);
  if (!preset) {
    throw new Error(`Unknown preset "${presetId}". Run with --list to see valid preset ids.`);
  }
  const buffer = fs.readFileSync(filePath);
  return {
    ...validateExamBuffer(buffer, preset),
    file: path.resolve(filePath),
    browserToolUrl: preset.browserToolUrl,
  };
}

function runCli(argv) {
  if (argv.includes('--list')) {
    const { presets } = loadSpecs();
    for (const p of presets) {
      console.log(`${p.id.padEnd(16)} | ${p.minKB}-${p.maxKB} KB | ${p.dimensionLabel}`);
    }
    return 0;
  }

  const presetIndex = argv.indexOf('--preset');
  const presetId = presetIndex !== -1 ? argv[presetIndex + 1] : null;
  const positional = argv.filter((arg, idx) => idx !== presetIndex && idx !== presetIndex + 1 && !arg.startsWith('--'));
  const filePath = positional[0];

  if (!presetId || !filePath) {
    console.error('Usage: node validate.mjs --preset <preset-id> <file-path>');
    console.error('       node validate.mjs --list');
    return 2;
  }

  const result = validateExamFile(filePath, presetId);
  console.log(JSON.stringify(result, null, 2));
  return result.ok ? 0 : 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    process.exitCode = runCli(process.argv.slice(2));
  } catch (err) {
    console.error(err.message);
    process.exitCode = 2;
  }
}
