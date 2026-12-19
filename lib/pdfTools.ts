import { rasterizeLockedLogoToPngBytes } from "./brand";
import { nextTick } from "./utils";

export type WatermarkPosition =
  | "bottom-right"
  | "bottom-left"
  | "top-right"
  | "top-left"
  | "center"
  | "tiled";

export interface WatermarkOptions {
  kind: "text" | "logo";
  text: string;
  position: WatermarkPosition;
  opacity: number; // 0.08 to 1.0
  sizePercent: number; // 8 to 50 (% of page/image width)
  color: string; // hex for text
}

export type PageNumberPosition = "bottom-center" | "bottom-right" | "top-right";

/** Parses ranges like "1-3, 5, 8-10" into 0-based unique sorted indices */
export function parsePageRanges(rangeStr: string, totalPages: number): number[] {
  const cleaned = rangeStr.trim();
  if (!cleaned) {
    return Array.from({ length: totalPages }, (_, i) => i);
  }
  const indices = new Set<number>();
  const parts = cleaned.split(/[,;]+/);
  for (const raw of parts) {
    const token = raw.trim();
    if (!token) continue;
    const rangeMatch = token.match(/^(\d+)\s*-\s*(\d+)$/);
    if (rangeMatch) {
      const start = Math.max(1, parseInt(rangeMatch[1], 10));
      const end = Math.min(totalPages, parseInt(rangeMatch[2], 10));
      if (start <= end) {
        for (let p = start; p <= end; p++) indices.add(p - 1);
      } else {
        for (let p = end; p <= start; p++) indices.add(p - 1);
      }
      continue;
    }
    const single = parseInt(token, 10);
    if (Number.isFinite(single) && single >= 1 && single <= totalPages) {
      indices.add(single - 1);
    }
  }
  return Array.from(indices).sort((a, b) => a - b);
}

export async function getPdfPageCount(file: File): Promise<number> {
  const { PDFDocument } = await import("pdf-lib");
  const bytes = await file.arrayBuffer();
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  return doc.getPageCount();
}

export async function mergePdfFiles(
  files: File[],
  onProgress?: (current: number, total: number, name: string) => void
): Promise<Blob> {
  const { PDFDocument } = await import("pdf-lib");
  const merged = await PDFDocument.create();
  merged.setCreator("NagaFile");
  merged.setProducer("NagaFile");

  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    onProgress?.(i + 1, files.length, file.name);
    const bytes = await file.arrayBuffer();
    const src = await PDFDocument.load(bytes, { ignoreEncryption: true });
    const copied = await merged.copyPages(src, src.getPageIndices());
    for (const page of copied) {
      merged.addPage(page);
    }
    await nextTick();
  }

  const outBytes = await merged.save({ useObjectStreams: true });
  return new Blob([new Uint8Array(outBytes)], { type: "application/pdf" });
}

export async function splitPdfByRanges(
  file: File,
  rangeStr: string
): Promise<{ blob: Blob; extractedCount: number; totalPages: number }> {
  const { PDFDocument } = await import("pdf-lib");
  const bytes = await file.arrayBuffer();
  const src = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const totalPages = src.getPageCount();
  const indices = parsePageRanges(rangeStr, totalPages);

  if (indices.length === 0) {
    throw new Error("No matching pages found for the selected range.");
  }

  const out = await PDFDocument.create();
  out.setCreator("NagaFile");
  out.setProducer("NagaFile");
  const copied = await out.copyPages(src, indices);
  for (const page of copied) {
    out.addPage(page);
  }

  const outBytes = await out.save({ useObjectStreams: true });
  return {
    blob: new Blob([new Uint8Array(outBytes)], { type: "application/pdf" }),
    extractedCount: indices.length,
    totalPages,
  };
}

export async function rotatePdfPages(
  file: File,
  rotationDeg: 90 | 180 | 270,
  rangeStr = ""
): Promise<{ blob: Blob; rotatedCount: number; totalPages: number }> {
  const { PDFDocument, degrees } = await import("pdf-lib");
  const bytes = await file.arrayBuffer();
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  doc.setCreator("NagaFile");
  doc.setProducer("NagaFile");
  const pages = doc.getPages();
  const targets = new Set(parsePageRanges(rangeStr, pages.length));

  let rotatedCount = 0;
  pages.forEach((page, idx) => {
    if (targets.has(idx)) {
      const current = page.getRotation().angle;
      page.setRotation(degrees((current + rotationDeg) % 360));
      rotatedCount += 1;
    }
  });

  const outBytes = await doc.save({ useObjectStreams: true });
  return {
    blob: new Blob([new Uint8Array(outBytes)], { type: "application/pdf" }),
    rotatedCount,
    totalPages: pages.length,
  };
}

export async function reorderAndDeletePdfPages(
  file: File,
  orderedZeroBasedIndices: number[]
): Promise<{ blob: Blob; keptCount: number }> {
  if (orderedZeroBasedIndices.length === 0) {
    throw new Error("Keep at least one page before exporting.");
  }
  const { PDFDocument } = await import("pdf-lib");
  const bytes = await file.arrayBuffer();
  const src = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const max = src.getPageCount();
  const validIndices = orderedZeroBasedIndices.filter((i) => i >= 0 && i < max);
  if (validIndices.length === 0) {
    throw new Error("No valid pages selected.");
  }

  const out = await PDFDocument.create();
  out.setCreator("NagaFile");
  out.setProducer("NagaFile");
  const copied = await out.copyPages(src, validIndices);
  for (const page of copied) {
    out.addPage(page);
  }
  const outBytes = await out.save({ useObjectStreams: true });
  return {
    blob: new Blob([new Uint8Array(outBytes)], { type: "application/pdf" }),
    keptCount: validIndices.length,
  };
}

export async function addPageNumbersToPdf(
  file: File,
  position: PageNumberPosition = "bottom-center",
  startNumber = 1
): Promise<{ blob: Blob; totalPages: number }> {
  const { PDFDocument, StandardFonts, rgb } = await import("pdf-lib");
  const bytes = await file.arrayBuffer();
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  doc.setCreator("NagaFile");
  doc.setProducer("NagaFile");

  const font = await doc.embedFont(StandardFonts.Helvetica);
  const pages = doc.getPages();
  const total = pages.length;
  const start = Math.max(1, Math.floor(startNumber || 1));

  pages.forEach((page, idx) => {
    const { width, height } = page.getSize();
    const label = `${start + idx} / ${start + total - 1}`;
    const fontSize = 9.5;
    const textW = font.widthOfTextAtSize(label, fontSize);
    let x = (width - textW) / 2;
    let y = 18;
    if (position === "bottom-right") {
      x = width - textW - 24;
      y = 18;
    } else if (position === "top-right") {
      x = width - textW - 24;
      y = height - 24;
    }
    page.drawText(label, {
      x,
      y,
      size: fontSize,
      font,
      color: rgb(0.32, 0.32, 0.35),
      opacity: 0.85,
    });
  });

  const outBytes = await doc.save({ useObjectStreams: true });
  return {
    blob: new Blob([new Uint8Array(outBytes)], { type: "application/pdf" }),
    totalPages: total,
  };
}

export interface PdfPageImageOutput {
  name: string;
  blob: Blob;
  pageNumber: number;
}

export async function pdfToImageBlobs(
  file: File,
  format: "jpeg" | "png",
  scale = 1.6,
  quality = 0.9,
  onProgress?: (current: number, total: number) => void,
  shouldCancel?: () => boolean
): Promise<PdfPageImageOutput[]> {
  const pdfjs = await import("pdfjs-dist");
  if (!pdfjs.GlobalWorkerOptions.workerSrc) {
    pdfjs.GlobalWorkerOptions.workerSrc = new URL(
      "pdfjs-dist/build/pdf.worker.min.mjs",
      import.meta.url
    ).toString();
  }

  const bytes = await file.arrayBuffer();
  const loadingTask = pdfjs.getDocument({ data: new Uint8Array(bytes.slice(0)) });
  const pdfDoc = await loadingTask.promise;
  const outputs: PdfPageImageOutput[] = [];
  const baseName = file.name.replace(/\.[^.]+$/, "");
  const mime = format === "png" ? "image/png" : "image/jpeg";
  const ext = format === "png" ? "png" : "jpg";

  try {
    for (let p = 1; p <= pdfDoc.numPages; p++) {
      if (shouldCancel?.()) throw new Error("CANCELLED");
      onProgress?.(p, pdfDoc.numPages);
      const page = await pdfDoc.getPage(p);
      const viewport = page.getViewport({ scale });
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(viewport.width));
      canvas.height = Math.max(1, Math.round(viewport.height));
      const ctx = canvas.getContext("2d");
      if (!ctx) continue;

      if (format === "jpeg") {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }

      await page.render({ canvasContext: ctx, viewport, canvas }).promise;
      const blob = await new Promise<Blob | null>((res) =>
        canvas.toBlob((b) => res(b), mime, format === "png" ? undefined : quality)
      );
      canvas.width = 0;
      canvas.height = 0;

      if (blob) {
        outputs.push({
          name: `${baseName}-p${String(p).padStart(2, "0")}.${ext}`,
          blob,
          pageNumber: p,
        });
      }
      await nextTick();
    }
  } finally {
    await loadingTask.destroy();
  }

  return outputs;
}

function hexToRgb01(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace("#", "");
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean.padEnd(6, "0").slice(0, 6);
  const num = parseInt(full, 16);
  return {
    r: ((num >> 16) & 255) / 255,
    g: ((num >> 8) & 255) / 255,
    b: (num & 255) / 255,
  };
}

/** Stamps clean text or locked static NagaFile logo watermark across all PDF pages */
export async function applyWatermarkToPdf(
  source: File | Blob,
  opts: WatermarkOptions
): Promise<Blob> {
  const { PDFDocument, StandardFonts, degrees, rgb } = await import("pdf-lib");
  const bytes = await source.arrayBuffer();
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const pages = doc.getPages();
  const opacity = Math.max(0.05, Math.min(1, opts.opacity));

  if (opts.kind === "logo") {
    const raster = await rasterizeLockedLogoToPngBytes(320);
    if (!raster) {
      return new Blob([new Uint8Array(bytes)], { type: "application/pdf" });
    }
    const embedded = await doc.embedPng(raster.bytes);

    for (const page of pages) {
      const { width: pw, height: ph } = page.getSize();
      const targetW = Math.max(24, pw * (opts.sizePercent / 100));
      const targetH = targetW;
      const pad = 22;

      if (opts.position === "tiled") {
        const cols = 3;
        const rows = 4;
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const x = ((c + 0.5) / cols) * pw - targetW * 0.36;
            const y = ((r + 0.5) / rows) * ph - targetH * 0.36;
            page.drawImage(embedded, {
              x,
              y,
              width: targetW * 0.72,
              height: targetH * 0.72,
              opacity,
            });
          }
        }
      } else {
        let x = pw - targetW - pad;
        let y = pad;
        if (opts.position === "bottom-left") {
          x = pad;
          y = pad;
        } else if (opts.position === "top-left") {
          x = pad;
          y = ph - targetH - pad;
        } else if (opts.position === "top-right") {
          x = pw - targetW - pad;
          y = ph - targetH - pad;
        } else if (opts.position === "center") {
          x = (pw - targetW) / 2;
          y = (ph - targetH) / 2;
        }
        page.drawImage(embedded, { x, y, width: targetW, height: targetH, opacity });
      }
    }
  } else if (opts.kind === "text" && opts.text.trim()) {
    const font = await doc.embedFont(StandardFonts.HelveticaBold);
    const { r, g, b } = hexToRgb01(opts.color || "#09090b");
    const color = rgb(r, g, b);
    const label = opts.text.trim();

    for (const page of pages) {
      const { width: pw, height: ph } = page.getSize();
      const fontSize = Math.max(10, Math.min(72, Math.round((pw * opts.sizePercent) / 360)));
      const textW = font.widthOfTextAtSize(label, fontSize);
      const pad = 24;

      if (opts.position === "tiled") {
        const cols = 3;
        const rows = 4;
        for (let rIdx = 0; rIdx < rows; rIdx++) {
          for (let cIdx = 0; cIdx < cols; cIdx++) {
            page.drawText(label, {
              x: ((cIdx + 0.5) / cols) * pw - textW * 0.35,
              y: ((rIdx + 0.5) / rows) * ph,
              size: fontSize,
              font,
              color,
              opacity,
              rotate: degrees(28),
            });
          }
        }
      } else {
        let x = pw - textW - pad;
        let y = pad;
        if (opts.position === "bottom-left") {
          x = pad;
          y = pad;
        } else if (opts.position === "top-left") {
          x = pad;
          y = ph - fontSize - pad;
        } else if (opts.position === "top-right") {
          x = pw - textW - pad;
          y = ph - fontSize - pad;
        } else if (opts.position === "center") {
          x = (pw - textW) / 2;
          y = (ph - fontSize) / 2;
        }
        page.drawText(label, { x, y, size: fontSize, font, color, opacity });
      }
    }
  }

  const outBytes = await doc.save({ useObjectStreams: true });
  return new Blob([new Uint8Array(outBytes)], { type: "application/pdf" });
}
