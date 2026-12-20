/**
 * NagaFile — Real Client-Side PDF Compression Engine
 * Zero uploads, zero AI, deterministic local processing via pdf-lib + pdfjs-dist + jsPDF.
 * Always reports exact Before / After byte counts, progress %, and clear error messages.
 */

export type CompressPresetId = "extreme" | "balanced" | "lossless";

export interface CompressPresetSpec {
  id: CompressPresetId;
  label: string;
  description: string;
  dpiScale: number;
  jpegQuality: number;
  maxPagesRaster: number;
}

export const COMPRESS_PRESETS: Record<CompressPresetId, CompressPresetSpec> = {
  extreme: {
    id: "extreme",
    label: "Small File (WhatsApp / Email)",
    description: "Aggressive image compression for scans and photo-heavy PDFs.",
    dpiScale: 1.0,
    jpegQuality: 0.45,
    maxPagesRaster: 120,
  },
  balanced: {
    id: "balanced",
    label: "Balanced (Recommended)",
    description: "Cleans PDF structure and re-compresses pages for clear reading.",
    dpiScale: 1.35,
    jpegQuality: 0.68,
    maxPagesRaster: 120,
  },
  lossless: {
    id: "lossless",
    label: "Lossless (Keep Selectable Text)",
    description: "Strips bloat/metadata and optimizes object streams with zero blur.",
    dpiScale: 1.0,
    jpegQuality: 0.9,
    maxPagesRaster: 0,
  },
};

export interface CompressPdfOptions {
  preset?: CompressPresetId;
  dpiScale?: number;
  jpegQuality?: number;
  stripMetadata?: boolean;
  signal?: AbortSignal;
  onProgress?: (percent: number, label: string) => void;
}

export interface CompressPdfResult {
  blob: Blob;
  originalBytes: number;
  compressedBytes: number;
  savedBytes: number;
  savedPercent: number;
  pageCount: number;
  methodUsed: "raster-compressed" | "lossless-optimized" | "original-already-optimal";
  note: string;
  warning?: string;
}

function nextFrame(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

function formatKb(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

export function ensureLocalPdfWorker(pdfjs: typeof import("pdfjs-dist")): void {
  if (typeof window !== "undefined") {
    pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
  }
}

export async function compressPdf(
  file: File,
  options: CompressPdfOptions = {}
): Promise<CompressPdfResult> {
  const { signal, onProgress } = options;
  const presetId: CompressPresetId = options.preset ?? "balanced";
  const preset = COMPRESS_PRESETS[presetId];
  const dpiScale = Math.max(0.75, Math.min(2.2, options.dpiScale ?? preset.dpiScale));
  const jpegQuality = Math.max(0.25, Math.min(0.95, options.jpegQuality ?? preset.jpegQuality));
  const stripMetadata = options.stripMetadata ?? true;

  if (!file || file.size === 0) {
    throw new Error("The selected PDF file is empty. Please choose a valid PDF document.");
  }

  if (signal?.aborted) {
    throw new Error("CANCELLED");
  }

  onProgress?.(5, "Reading PDF bytes locally...");
  const originalBuffer = await file.arrayBuffer();
  const originalBytes = originalBuffer.byteLength;

  // Validate PDF header loosely (some valid PDFs have leading whitespace/BOM)
  const headerSlice = new Uint8Array(originalBuffer.slice(0, Math.min(1024, originalBytes)));
  const headerText = new TextDecoder("latin1").decode(headerSlice);
  if (!headerText.includes("%PDF-")) {
    throw new Error(
      "This file does not appear to be a valid PDF (%PDF header not found). Please upload a .pdf file."
    );
  }

  let pageCount = 0;
  let losslessBlob: Blob | null = null;
  let losslessError: string | null = null;

  // Step 1: Structural cleanup & object-stream optimization via pdf-lib
  onProgress?.(18, "Cleaning PDF structure and object streams...");
  try {
    const { PDFDocument } = await import("pdf-lib");
    const doc = await PDFDocument.load(originalBuffer.slice(0), {
      ignoreEncryption: true,
      updateMetadata: false,
    });
    pageCount = doc.getPageCount();
    if (pageCount === 0) {
      throw new Error("This PDF contains zero readable pages.");
    }
    if (stripMetadata) {
      doc.setTitle("");
      doc.setAuthor("");
      doc.setSubject("");
      doc.setKeywords([]);
      doc.setCreator("NagaFile");
      doc.setProducer("NagaFile");
    }
    const optimizedBytes = await doc.save({
      useObjectStreams: true,
      addDefaultPage: false,
      objectsPerTick: 50,
    });
    losslessBlob = new Blob([new Uint8Array(optimizedBytes)], { type: "application/pdf" });
  } catch (err) {
    losslessError = err instanceof Error ? err.message : "Could not parse PDF structure.";
    losslessBlob = null;
  }

  if (signal?.aborted) {
    throw new Error("CANCELLED");
  }

  // If user chose lossless mode, return the smaller of lossless vs original
  if (presetId === "lossless") {
    if (!losslessBlob && losslessError) {
      throw new Error(`Could not optimize this PDF: ${losslessError}`);
    }
    onProgress?.(100, "Done");
    if (losslessBlob && losslessBlob.size < originalBytes) {
      const saved = originalBytes - losslessBlob.size;
      return {
        blob: losslessBlob,
        originalBytes,
        compressedBytes: losslessBlob.size,
        savedBytes: saved,
        savedPercent: Math.round((saved / originalBytes) * 100),
        pageCount,
        methodUsed: "lossless-optimized",
        note: `Losslessly optimized structure: ${formatKb(originalBytes)} → ${formatKb(losslessBlob.size)} (-${Math.round((saved / originalBytes) * 100)}%). Text remains selectable.`,
      };
    }
    return {
      blob: new Blob([originalBuffer], { type: "application/pdf" }),
      originalBytes,
      compressedBytes: originalBytes,
      savedBytes: 0,
      savedPercent: 0,
      pageCount,
      methodUsed: "original-already-optimal",
      note: `Already optimal (${formatKb(originalBytes)}). Try "Balanced" or "Small File" for stronger image compression.`,
    };
  }

  // Step 2: Canvas / JPEG raster re-compression via local pdfjs-dist worker
  let rasterBlob: Blob | null = null;
  let rasterWarning: string | undefined;

  try {
    onProgress?.(28, "Preparing local PDF page renderer...");
    const pdfjs = await import("pdfjs-dist");
    ensureLocalPdfWorker(pdfjs);

    const loadingTask = pdfjs.getDocument({
      data: new Uint8Array(originalBuffer.slice(0)),
      useSystemFonts: true,
      disableFontFace: false,
    });

    const onAbort = () => {
      void loadingTask.destroy();
    };
    signal?.addEventListener("abort", onAbort, { once: true });

    try {
      const pdfDoc = await Promise.race([
        loadingTask.promise,
        new Promise<never>((_, reject) =>
          setTimeout(
            () => reject(new Error("PDF renderer timed out loading the document.")),
            25000
          )
        ),
      ]);

      pageCount = pageCount || pdfDoc.numPages;

      if (pdfDoc.numPages > preset.maxPagesRaster && preset.maxPagesRaster > 0) {
        rasterWarning = `This PDF has ${pdfDoc.numPages} pages (above ${preset.maxPagesRaster} safe browser raster limit). Applied lossless structural cleanup instead to prevent crashing.`;
      } else {
        const { jsPDF: JsPDF } = await import("jspdf");
        let outPdf: InstanceType<typeof JsPDF> | null = null;

        for (let p = 1; p <= pdfDoc.numPages; p++) {
          if (signal?.aborted) {
            throw new Error("CANCELLED");
          }
          const pct = Math.min(94, 30 + Math.round((p / pdfDoc.numPages) * 62));
          onProgress?.(pct, `Compressing page ${p} of ${pdfDoc.numPages}...`);

          const page = await pdfDoc.getPage(p);
          const baseViewport = page.getViewport({ scale: 1 });
          const renderViewport = page.getViewport({ scale: dpiScale });

          // Guard canvas memory on low-RAM phones
          const maxSide = 2200;
          const downFactor =
            Math.max(renderViewport.width, renderViewport.height) > maxSide
              ? maxSide / Math.max(renderViewport.width, renderViewport.height)
              : 1;

          const canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.round(renderViewport.width * downFactor));
          canvas.height = Math.max(1, Math.round(renderViewport.height * downFactor));
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            throw new Error("Browser 2D canvas context is unavailable.");
          }

          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, canvas.width, canvas.height);

          const effectiveViewport =
            downFactor < 1
              ? page.getViewport({ scale: dpiScale * downFactor })
              : renderViewport;

          await page.render({
            canvasContext: ctx,
            viewport: effectiveViewport,
            canvas,
          }).promise;

          const dataUrl = canvas.toDataURL("image/jpeg", jpegQuality);
          const orientation =
            baseViewport.width > baseViewport.height ? "landscape" : "portrait";

          if (!outPdf) {
            outPdf = new JsPDF({
              orientation,
              unit: "pt",
              format: [baseViewport.width, baseViewport.height],
              compress: true,
            });
          } else {
            outPdf.addPage([baseViewport.width, baseViewport.height], orientation);
          }

          outPdf.addImage(
            dataUrl,
            "JPEG",
            0,
            0,
            baseViewport.width,
            baseViewport.height,
            undefined,
            "FAST"
          );

          // Immediately free GPU/RAM backing store
          canvas.width = 0;
          canvas.height = 0;
          page.cleanup();
          await nextFrame();
        }

        if (outPdf) {
          onProgress?.(96, "Packaging compressed PDF...");
          rasterBlob = outPdf.output("blob");
        }
      }
    } finally {
      signal?.removeEventListener("abort", onAbort);
      await loadingTask.destroy().catch(() => {});
    }
  } catch (err) {
    if (err instanceof Error && err.message === "CANCELLED") {
      throw err;
    }
    const reason = err instanceof Error ? err.message : "Page re-compression failed.";
    rasterWarning = `Image re-compression skipped (${reason}). Used lossless cleanup instead.`;
  }

  onProgress?.(100, "Done");

  if (!rasterBlob && !losslessBlob) {
    throw new Error(
      losslessError
        ? `Unable to compress this PDF: ${losslessError}`
        : rasterWarning || "Unable to compress this PDF. It may be corrupted or password-locked."
    );
  }

  // Pick strictly the smallest valid PDF
  const candidates: Array<{
    blob: Blob;
    method: CompressPdfResult["methodUsed"];
    note: string;
  }> = [
    {
      blob: new Blob([originalBuffer], { type: "application/pdf" }),
      method: "original-already-optimal",
      note: `Already optimal at ${formatKb(originalBytes)}. Kept original file so quality isn't lost.`,
    },
  ];

  if (losslessBlob) {
    candidates.push({
      blob: losslessBlob,
      method: "lossless-optimized",
      note: `Structure cleaned: ${formatKb(originalBytes)} → ${formatKb(losslessBlob.size)} (text stays selectable).`,
    });
  }

  if (rasterBlob) {
    candidates.push({
      blob: rasterBlob,
      method: "raster-compressed",
      note: `Compressed pages (${Math.round(jpegQuality * 100)}% JPEG): ${formatKb(originalBytes)} → ${formatKb(rasterBlob.size)}.`,
    });
  }

  candidates.sort((a, b) => a.blob.size - b.blob.size);
  const winner = candidates[0];
  const savedBytes = Math.max(0, originalBytes - winner.blob.size);
  const savedPercent =
    originalBytes > 0 ? Math.round((savedBytes / originalBytes) * 100) : 0;

  return {
    blob: winner.blob,
    originalBytes,
    compressedBytes: winner.blob.size,
    savedBytes,
    savedPercent,
    pageCount,
    methodUsed: winner.method,
    note:
      savedBytes > 0
        ? `${winner.note} Saved ${formatKb(savedBytes)} (-${savedPercent}%).`
        : winner.note,
    warning: rasterWarning,
  };
}
