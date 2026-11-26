# India Exam Upload Specs & CLI Validator (2026)

Zero-dependency **Node.js CLI** and **machine-readable JSON dataset** of 2026 Indian competitive exam portal rules for **UPSC (OTR / CSE / NDA / CDS)**, **SSC (CGL / CHSL / GD / MTS)**, **IBPS (PO / Clerk / RRB / SBI)**, and **NTA (JEE Main / NEET UG / CUET)**.

Interactive browser checker: **[Tools360 2026 Indian Exam Photo, Signature & PDF Validator](https://www.tools360.in/exam-specs)** (zero uploads).

Verify photograph dimensions (`Width x Height` in pixels directly from JPEG `SOF` headers), PDF `%PDF-` headers, and exact KB size ranges offline before uploading to recruitment portals.

---

## Quick Start

### 1. List all 11 supported exam presets

```bash
node validate.mjs --list
```

### 2. Validate a photograph, signature, or PDF locally

```bash
node validate.mjs --preset upsc-photo ./candidate-photo.jpg
node validate.mjs --preset ssc-signature ./signature.jpg
node validate.mjs --preset upsc-pdf ./certificate.pdf
```

Exit code `0` means all checks pass; exit code `1` prints structured JSON showing the exact failing rule (`format`, `dimensions`, or `fileSizeKB`).

### 3. Use programmatically in Node.js (ESM)

```js
import { validateExamFile, loadSpecs } from './validate.mjs';

const report = validateExamFile('./photo.jpg', 'ibps-photo');
if (!report.ok) {
  console.error(report.checks);
}
```

---

## 2026 Exam Specification Summary

| Preset ID | Exam Portal | Document Type | Format | KB Range | Pixel / Physical Spec |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `upsc-photo` | UPSC (OTR / CSE / NDA / CDS) | Passport Photo | JPG/JPEG | 20–300 KB | 350×350 to 1000×1000 px |
| `upsc-signature` | UPSC (OTR / CSE / NDA / CDS) | Signature | JPG/JPEG | 20–300 KB | 350×350 to 1000×1000 px |
| `upsc-pdf` | UPSC (OTR / DAF) | Certificate PDF | PDF | 20–300 KB | A4 readable (150–200 DPI) |
| `ssc-photo` | SSC (CGL / CHSL / GD / MTS) | Passport Photo | JPG/JPEG | 20–50 KB | 3.5×4.5 cm (~413×531 px) |
| `ssc-signature` | SSC (CGL / CHSL / GD / MTS) | Signature | JPG/JPEG | 10–20 KB | 4.0×2.0 cm (~472×236 px) |
| `ssc-pdf` | SSC / State Recruitment | Certificate PDF | PDF | 15–200 KB | A4 portrait scan |
| `ibps-photo` | IBPS (PO / Clerk / RRB / SBI) | Passport Photo | JPG/JPEG | 20–50 KB | 200×230 px preferred |
| `ibps-signature` | IBPS (PO / Clerk / RRB / SBI) | Signature | JPG/JPEG | 10–20 KB | 140×60 px preferred |
| `nta-passport` | NTA (JEE Main / NEET UG / CUET) | Passport Photo | JPG/JPEG | 10–200 KB | 3.5×4.5 cm white background |
| `nta-signature` | NTA (JEE Main / NEET UG / CUET) | Signature | JPG/JPEG | 4–30 KB | Horizontal black-ink scan |
| `nta-pdf` | NTA / NSP / DigiLocker | Category PDF | PDF | 50–300 KB | 50–300 KB clean scan |

> Always cross-check against the latest official notification PDF for your specific exam cycle.

---

## Fixing Rejected Photos & Oversized PDFs Without Uploading Private Documents

Candidate photographs, scanned signatures, and Aadhaar/caste certificates contain sensitive PII. Instead of uploading documents to remote servers, you can fix dimensions and KB limits 100% locally inside your browser using **WebAssembly** on [Tools360](https://www.tools360.in/):

- **Resize photo/signature to exact pixel dimensions**: [Tools360 Image Resizer](https://www.tools360.in/tools/resize-image)
- **Hit exact 10–20 KB or 20–50 KB JPG targets**: [Tools360 Image Compressor](https://www.tools360.in/tools/compress-image)
- **Compress certificate PDFs under 200 KB / 300 KB**: [Tools360 PDF Compressor](https://www.tools360.in/tools/compress-pdf)
- **Build printable 300 DPI passport photo sheets**: [Tools360 Passport Photo Sheet Maker](https://www.tools360.in/tools/passport-photo-sheet)
- **Step-by-step written guide**: [2026 UPSC, SSC, IBPS & NTA Photo & Signature Size Guide](https://www.tools360.in/blog/upsc-ssc-photo-signature-size-guide-2026)
- **Zero-upload privacy model**: [Tools360 Client-Side Security Architecture](https://www.tools360.in/security)

---

## Running Tests

```bash
npm test
```

## License

MIT © 2026 Neeraj Gupta ([Tools360](https://www.tools360.in/))
