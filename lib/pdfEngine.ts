import type { jsPDF } from "jspdf";
import type { CompressToolOptions, LayoutConfig, QueueItem } from "./types";
import { renderImageToPageDataUrl } from "./imageProcessor";
import { nextTick, resolveLayout } from "./utils";

const PAGE_DIMS_PT: Record<"a4" | "letter", { w: number; h: number }> = {
  a4: { w: 595.28, h: 841.89 },
  letter: { w: 612, h: 792 },
};

export function computePageDimensions(
  layout: LayoutConfig,
  itemWidth?: number,
  itemHeight?: number
): { width: number; height: number } {
  const swapped = layout.rotation === 90 || layout.rotation === 270;
  const effW = swapped ? itemHeight : itemWidth;
  const effH = swapped ? itemWidth : itemHeight;

  if (layout.pageSize === "auto" && effW && effH && effW > 0 && effH > 0) {
    // 96px ≈ 72pt + margins, bounded sensibly so pages remain print-friendly
    const pad = layout.marginPt * 2;
    const rawW = effW * 0.75 + pad;
    const rawH = effH * 0.75 + pad;
    const maxPt = 1600;
    const scale = Math.max(rawW, rawH) > maxPt ? maxPt / Math.max(rawW, rawH) : 1;
    return {
      width: Math.max(120, Math.round(rawW * scale)),
      height: Math.max(120, Math.round(rawH * scale)),
    };
  }

  const base = layout.pageSize === "letter" ? PAGE_DIMS_PT.letter : PAGE_DIMS_PT.a4;
  let orientation: "portrait" | "landscape" =
    layout.orientation === "landscape" ? "landscape" : "portrait";

  if (layout.orientation === "auto" && effW && effH) {
    orientation = effW > effH ? "landscape" : "portrait";
  }

  return orientation === "landscape"
    ? { width: base.h, height: base.w }
    : { width: base.w, height: base.h };
}

interface TextBlock {
  type: "h1" | "h2" | "h3" | "p" | "li" | "image";
  text?: string;
  src?: string;
}

function parseHtmlToBlocks(html: string): TextBlock[] {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, "text/html");
  const blocks: TextBlock[] = [];

  const walk = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      const txt = node.textContent?.replace(/\s+/g, " ").trim();
      if (txt) blocks.push({ type: "p", text: txt });
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const el = node as HTMLElement;
    const tag = el.tagName.toLowerCase();

    if (["script", "style", "noscript", "head", "meta", "link"].includes(tag)) return;

    if (tag === "img") {
      const src = el.getAttribute("src") || "";
      if (src.startsWith("data:image/")) {
        blocks.push({ type: "image", src });
      }
      return;
    }
    if (tag === "h1" || tag === "h2" || tag === "h3") {
      const txt = el.textContent?.replace(/\s+/g, " ").trim();
      if (txt) blocks.push({ type: tag, text: txt });
      return;
    }
    if (tag === "li") {
      const txt = el.textContent?.replace(/\s+/g, " ").trim();
      if (txt) blocks.push({ type: "li", text: `• ${txt}` });
      return;
    }
    if (tag === "p" || tag === "blockquote" || tag === "pre") {
      const imgs = el.querySelectorAll("img");
      imgs.forEach((im) => {
        const src = im.getAttribute("src") || "";
        if (src.startsWith("data:image/")) {
          blocks.push({ type: "image", src });
        }
      });
      const txt = el.textContent?.replace(/\s+/g, " ").trim();
      if (txt) blocks.push({ type: "p", text: txt });
      return;
    }
    if (tag === "tr") {
      const cells = Array.from(el.querySelectorAll("th,td"))
        .map((c) => c.textContent?.replace(/\s+/g, " ").trim() || "")
        .filter(Boolean);
      if (cells.length) blocks.push({ type: "p", text: cells.join("  |  ") });
      return;
    }

    for (const child of Array.from(el.childNodes)) {
      walk(child);
    }
  };

  walk(doc.body);
  return blocks;
}

function getImageNaturalDims(src: string): Promise<{ width: number; height: number } | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

async function renderTextBlocksToPdf(
  pdf: jsPDF,
  blocks: TextBlock[],
  pageW: number,
  pageH: number,
  layout: LayoutConfig,
  bgColor: string,
  addPageFirst: boolean
): Promise<boolean> {
  const margin = Math.max(16, Math.min(layout.marginPt, Math.min(pageW, pageH) * 0.25));
  const contentW = Math.max(60, pageW - margin * 2);
  let y = margin;
  let addedAnyPage = false;

  const paintPage = (first: boolean) => {
    if (first && addPageFirst) {
      pdf.addPage([pageW, pageH], pageW > pageH ? "landscape" : "portrait");
    } else if (!first) {
      pdf.addPage([pageW, pageH], pageW > pageH ? "landscape" : "portrait");
    }
    if (bgColor && bgColor.toLowerCase() !== "#ffffff") {
      pdf.setFillColor(bgColor);
      pdf.rect(0, 0, pageW, pageH, "F");
    }
    addedAnyPage = true;
    y = margin;
  };

  paintPage(true);

  const safeBlocks = blocks.length > 0 ? blocks : [{ type: "p" as const, text: "(Faili hili halina maandishi yanayosomeka.)" }];

  for (const block of safeBlocks) {
    if (block.type === "image" && block.src) {
      const dims = await getImageNaturalDims(block.src);
      if (!dims) continue;
      const maxImgW = contentW;
      const maxImgH = Math.max(80, pageH - margin * 2);
      const scale = Math.min(maxImgW / dims.width, maxImgH / dims.height, 1);
      const drawW = dims.width * scale;
      const drawH = dims.height * scale;

      if (y + drawH > pageH - margin && y > margin + 2) {
        paintPage(false);
      }

      const drawX =
        layout.horizontalAlign === "left"
          ? margin
          : layout.horizontalAlign === "right"
          ? pageW - margin - drawW
          : margin + (contentW - drawW) / 2;

      const format = block.src.includes("image/png") ? "PNG" : "JPEG";
      try {
        pdf.addImage(block.src, format, drawX, y, drawW, drawH, undefined, "FAST");
        y += drawH + 12;
      } catch {
        // Skip unsupported inline image encodings gracefully
      }
      continue;
    }

    const text = (block.text || "").trim();
    if (!text) continue;

    let fontSize = 11;
    let fontStyle: "normal" | "bold" = "normal";
    let lineHeight = 15.5;
    let gapAfter = 8;

    if (block.type === "h1") {
      fontSize = 20;
      fontStyle = "bold";
      lineHeight = 25;
      gapAfter = 12;
    } else if (block.type === "h2") {
      fontSize = 15.5;
      fontStyle = "bold";
      lineHeight = 20;
      gapAfter = 10;
    } else if (block.type === "h3") {
      fontSize = 13;
      fontStyle = "bold";
      lineHeight = 17.5;
      gapAfter = 8;
    } else if (block.type === "li") {
      fontSize = 11;
      lineHeight = 15.5;
      gapAfter = 4;
    }

    pdf.setFont("helvetica", fontStyle);
    pdf.setFontSize(fontSize);
    pdf.setTextColor(20, 20, 24);

    const lines: string[] = pdf.splitTextToSize(text, contentW);
    for (const line of lines) {
      if (y + lineHeight > pageH - margin) {
        paintPage(false);
        pdf.setFont("helvetica", fontStyle);
        pdf.setFontSize(fontSize);
        pdf.setTextColor(20, 20, 24);
      }
      let x = margin;
      let align: "left" | "center" | "right" = "left";
      if (layout.horizontalAlign === "center") {
        x = pageW / 2;
        align = "center";
      } else if (layout.horizontalAlign === "right") {
        x = pageW - margin;
        align = "right";
      }
      pdf.text(line, x, y + fontSize * 0.85, { align });
      y += lineHeight;
    }
    y += gapAfter;
  }

  return addedAnyPage;
}

/**
 * Extracts text paragraphs and embedded images from a PowerPoint (.pptx) ZIP archive
 * in slide order so users can convert PPTX -> PDF purely inside the browser.
 */
async function renderPptxToPdf(
  pdf: jsPDF,
  file: File,
  layout: LayoutConfig,
  bgColor: string,
  addPageFirst: boolean
): Promise<void> {
  const { default: JSZip } = await import("jszip");
  const buffer = await file.arrayBuffer();
  const zip = await JSZip.loadAsync(buffer);

  const slideNames = Object.keys(zip.files)
    .filter((p) => /^ppt\/slides\/slide\d+\.xml$/.test(p))
    .sort((a, b) => {
      const na = parseInt(a.match(/slide(\d+)\.xml$/)?.[1] || "0", 10);
      const nb = parseInt(b.match(/slide(\d+)\.xml$/)?.[1] || "0", 10);
      return na - nb;
    });

  // Slide-native landscape layout by default unless user explicitly chose portrait
  const effectiveLayout: LayoutConfig =
    layout.pageSize === "auto"
      ? { ...layout, orientation: "landscape", pageSize: "letter" }
      : layout;
  const { width: pageW, height: pageH } = computePageDimensions(effectiveLayout);

  const parser = new DOMParser();

  if (slideNames.length === 0) {
    await renderTextBlocksToPdf(
      pdf,
      [{ type: "p", text: `Hakuna slaidi zilizopatikana ndani ya ${file.name}.` }],
      pageW,
      pageH,
      effectiveLayout,
      bgColor,
      addPageFirst
    );
    return;
  }

  for (let s = 0; s < slideNames.length; s++) {
    const slidePath = slideNames[s];
    const xmlStr = await zip.file(slidePath)!.async("string");
    const xml = parser.parseFromString(xmlStr, "application/xml");

    // Gather paragraphs from <a:p> nodes preserving clean slide structure
    const paragraphs: string[] = [];
    const pNodes = Array.from(xml.getElementsByTagName("a:p"));
    for (const pNode of pNodes) {
      const tNodes = Array.from(pNode.getElementsByTagName("a:t"));
      const text = tNodes.map((n) => n.textContent || "").join("").trim();
      if (text) paragraphs.push(text);
    }

    // Also try resolving embedded image media for the slide
    const slideNum = slidePath.match(/slide(\d+)\.xml$/)?.[1];
    const relsPath = `ppt/slides/_rels/slide${slideNum}.xml.rels`;
    const imageDataUrls: string[] = [];
    if (zip.file(relsPath)) {
      try {
        const relsStr = await zip.file(relsPath)!.async("string");
        const relsXml = parser.parseFromString(relsStr, "application/xml");
        const relNodes = Array.from(relsXml.getElementsByTagName("Relationship"));
        for (const rel of relNodes) {
          const target = rel.getAttribute("Target") || "";
          const relType = rel.getAttribute("Type") || "";
          if (relType.includes("/image") && /\.(png|jpe?g|webp)$/i.test(target)) {
            const normalized = target.replace(/^\.\.\//, "ppt/").replace(/^\/+/, "");
            const mediaFile = zip.file(normalized);
            if (mediaFile) {
              const b64 = await mediaFile.async("base64");
              const ext = normalized.split(".").pop()?.toLowerCase() || "png";
              const mime = ext === "jpg" || ext === "jpeg" ? "image/jpeg" : ext === "webp" ? "image/webp" : "image/png";
              imageDataUrls.push(`data:${mime};base64,${b64}`);
            }
          }
        }
      } catch {
        // Ignore broken rels
      }
    }

    if (s > 0 || addPageFirst) {
      pdf.addPage([pageW, pageH], pageW > pageH ? "landscape" : "portrait");
    }

    pdf.setFillColor(bgColor || "#ffffff");
    pdf.rect(0, 0, pageW, pageH, "F");

    const margin = Math.max(24, Math.min(effectiveLayout.marginPt + 12, Math.min(pageW, pageH) * 0.16));
    const contentW = pageW - margin * 2;
    let y = margin;

    // Quiet slide header number
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(9);
    pdf.setTextColor(120, 120, 130);
    pdf.text(`Slaidi ${s + 1} / ${slideNames.length}`, pageW - margin, margin - 8 > 14 ? margin - 8 : 16, {
      align: "right",
    });

    if (paragraphs.length > 0) {
      const [title, ...body] = paragraphs;
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(22);
      pdf.setTextColor(15, 15, 20);
      const titleLines: string[] = pdf.splitTextToSize(title, contentW);
      for (const line of titleLines) {
        if (y + 28 > pageH - margin) break;
        const x =
          effectiveLayout.horizontalAlign === "center"
            ? pageW / 2
            : effectiveLayout.horizontalAlign === "right"
            ? pageW - margin
            : margin;
        pdf.text(line, x, y + 18, {
          align: effectiveLayout.horizontalAlign,
        });
        y += 28;
      }
      y += 10;

      // Subtle rule below slide title
      pdf.setDrawColor(228, 228, 231);
      pdf.line(margin, y, pageW - margin, y);
      y += 16;

      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(12.5);
      pdf.setTextColor(40, 40, 48);
      for (const para of body) {
        const lines: string[] = pdf.splitTextToSize(`• ${para}`, contentW);
        for (const line of lines) {
          if (y + 18 > pageH - margin) break;
          const x =
            effectiveLayout.horizontalAlign === "center"
              ? pageW / 2
              : effectiveLayout.horizontalAlign === "right"
              ? pageW - margin
              : margin;
          pdf.text(line, x, y + 11, {
            align: effectiveLayout.horizontalAlign,
          });
          y += 18;
        }
        y += 6;
      }
    }

    // Place up to 2 embedded slide images cleanly in the remaining vertical space
    const remainingH = pageH - margin - y - 8;
    if (imageDataUrls.length > 0 && remainingH > 80) {
      const count = Math.min(imageDataUrls.length, 2);
      const slotGap = 12;
      const slotW = (contentW - slotGap * (count - 1)) / count;
      for (let i = 0; i < count; i++) {
        const src = imageDataUrls[i];
        const dims = await getImageNaturalDims(src);
        if (!dims) continue;
        const scale = Math.min(slotW / dims.width, remainingH / dims.height);
        const drawW = dims.width * scale;
        const drawH = dims.height * scale;
        const slotX = margin + i * (slotW + slotGap);
        const dx = slotX + (slotW - drawW) / 2;
        const dy = y + (remainingH - drawH) / 2;
        try {
          pdf.addImage(
            src,
            src.includes("image/png") ? "PNG" : "JPEG",
            dx,
            dy,
            drawW,
            drawH,
            undefined,
            "FAST"
          );
        } catch {
          // Skip incompatible slide image
        }
      }
    }

    await nextTick();
  }
}

export interface ConvertPdfSingleResult {
  blob: Blob;
  hasPptxNote: boolean;
}

/**
 * Converts one or more QueueItems into a single PDF Blob, respecting exact queue order,
 * global layout, and per-file layout overrides. Lazy-loads jsPDF/Mammoth/JSZip on demand.
 */
export async function convertItemsToPdf(
  items: QueueItem[],
  globalLayout: LayoutConfig,
  backgroundColor: string,
  onProgress?: (current: number, total: number, label: string) => void,
  shouldCancel?: () => boolean
): Promise<ConvertPdfSingleResult> {
  if (items.length === 0) {
    throw new Error("Hakuna faili lililochaguliwa.");
  }

  const { jsPDF: JsPDF } = await import("jspdf");
  let pdf: jsPDF | null = null;
  let hasPptxNote = false;

  for (let i = 0; i < items.length; i++) {
    if (shouldCancel?.()) throw new Error("CANCELLED");

    const item = items[i];
    const layout = resolveLayout(globalLayout, item);
    onProgress?.(i + 1, items.length, `Inageuza: ${item.name}`);

    const dims = computePageDimensions(layout, item.width, item.height);
    const orientation = dims.width > dims.height ? "landscape" : "portrait";

    const ensurePdf = () => {
      const isFirst = pdf === null;
      if (!pdf) {
        pdf = new JsPDF({
          orientation,
          unit: "pt",
          format: [dims.width, dims.height],
          compress: true,
        });
      }
      return { instance: pdf, isFirst };
    };

    if (item.kind === "image") {
      const { instance, isFirst } = ensurePdf();
      if (!isFirst) {
        instance.addPage([dims.width, dims.height], orientation);
      }
      const { dataUrl, format } = await renderImageToPageDataUrl(
        item.file,
        dims.width,
        dims.height,
        layout,
        backgroundColor
      );
      instance.addImage(dataUrl, format, 0, 0, dims.width, dims.height, undefined, "FAST");
    } else if (item.kind === "docx") {
      const mammoth = await import("mammoth");
      const arrayBuffer = await item.file.arrayBuffer();
      const result = await mammoth.convertToHtml({ arrayBuffer });
      const blocks = parseHtmlToBlocks(result.value);
      const { instance, isFirst } = ensurePdf();
      await renderTextBlocksToPdf(instance, blocks, dims.width, dims.height, layout, backgroundColor, !isFirst);
    } else if (item.kind === "html") {
      const htmlStr = await item.file.text();
      const blocks = parseHtmlToBlocks(htmlStr);
      const { instance, isFirst } = ensurePdf();
      await renderTextBlocksToPdf(instance, blocks, dims.width, dims.height, layout, backgroundColor, !isFirst);
    } else if (item.kind === "txt") {
      const rawText = await item.file.text();
      const paragraphs = rawText.split(/\r?\n\s*\r?\n|\r?\n/).filter((line) => line.trim().length > 0);
      const blocks: TextBlock[] = paragraphs.map((p) => ({ type: "p", text: p }));
      const { instance, isFirst } = ensurePdf();
      await renderTextBlocksToPdf(instance, blocks, dims.width, dims.height, layout, backgroundColor, !isFirst);
    } else if (item.kind === "pptx") {
      hasPptxNote = true;
      const { instance, isFirst } = ensurePdf();
      await renderPptxToPdf(instance, item.file, layout, backgroundColor, !isFirst);
    }

    await nextTick();
  }

  if (!pdf) {
    throw new Error("Imeshindwa kuunda PDF.");
  }

  const blob = (pdf as jsPDF).output("blob");
  return { blob, hasPptxNote };
}

export interface PdfCompressionResult {
  blob: Blob;
  methodUsed: "balanced" | "lossless" | "original-smaller";
  note: string;
}

/**
 * Compresses/optimizes a PDF strictly client-side.
 * - "lossless": strips metadata & saves with object streams via pdf-lib.
 * - "balanced": tries rendering pages via lazy-loaded pdfjs-dist into compressed JPEGs
 *   and packing into a fresh jsPDF; falls back gracefully to pdf-lib lossless if needed.
 * Always keeps the smallest valid PDF so the user never receives a bloated file.
 */
export async function compressPdfFile(
  file: File,
  opts: CompressToolOptions,
  onProgress?: (label: string) => void
): Promise<PdfCompressionResult> {
  const originalBytes = await file.arrayBuffer();
  const originalSize = originalBytes.byteLength;

  // Step 1: pdf-lib lossless optimization
  onProgress?.("Inasafisha muundo wa PDF...");
  const { PDFDocument } = await import("pdf-lib");
  let losslessBlob: Blob | null = null;
  try {
    const doc = await PDFDocument.load(originalBytes, { ignoreEncryption: true });
    doc.setTitle("");
    doc.setAuthor("");
    doc.setSubject("");
    doc.setKeywords([]);
    doc.setCreator("HatiSafi");
    doc.setProducer("HatiSafi");
    const savedBytes = await doc.save({ useObjectStreams: true, addDefaultPage: false });
    losslessBlob = new Blob([new Uint8Array(savedBytes)], { type: "application/pdf" });
  } catch {
    losslessBlob = null;
  }

  // If user requested lossless mode, pick smaller of lossless vs original
  if (opts.pdfMode === "lossless") {
    if (losslessBlob && losslessBlob.size < originalSize) {
      return {
        blob: losslessBlob,
        methodUsed: "lossless",
        note: "Imebanwa bila kupoteza ubora wa maandishi.",
      };
    }
    return {
      blob: new Blob([originalBytes], { type: "application/pdf" }),
      methodUsed: "original-smaller",
      note: "PDF hii tayari ilikuwa imebanwa vyema; faili asili limehifadhiwa.",
    };
  }

  // Step 2: Balanced mode — try raster re-compression via pdfjs-dist
  let rasterBlob: Blob | null = null;
  try {
    onProgress?.("Inabana kurasa za PDF...");
    const pdfjs = await import("pdfjs-dist");
    if (!pdfjs.GlobalWorkerOptions.workerSrc) {
      pdfjs.GlobalWorkerOptions.workerSrc = new URL(
        "pdfjs-dist/build/pdf.worker.min.mjs",
        import.meta.url
      ).toString();
    }

    const loadingTask = pdfjs.getDocument({ data: new Uint8Array(originalBytes.slice(0)) });
    const pdfDoc = await loadingTask.promise;
    const { jsPDF: JsPDF } = await import("jspdf");

    let outPdf: jsPDF | null = null;
    const renderScale = Math.max(1, Math.min(2, opts.pdfDpiScale || 1.35));
    const quality = Math.max(0.25, Math.min(0.92, opts.imageQuality || 0.65));

    for (let p = 1; p <= pdfDoc.numPages; p++) {
      onProgress?.(`Inabana ukurasa ${p} / ${pdfDoc.numPages}...`);
      const page = await pdfDoc.getPage(p);
      const baseViewport = page.getViewport({ scale: 1 });
      const viewport = page.getViewport({ scale: renderScale });

      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(viewport.width));
      canvas.height = Math.max(1, Math.round(viewport.height));
      const ctx = canvas.getContext("2d");
      if (!ctx) continue;

      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      await page.render({ canvasContext: ctx, viewport, canvas }).promise;
      const dataUrl = canvas.toDataURL("image/jpeg", quality);
      const orientation = baseViewport.width > baseViewport.height ? "landscape" : "portrait";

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
      canvas.width = 0;
      canvas.height = 0;
      await nextTick();
    }

    await loadingTask.destroy();
    if (outPdf) {
      rasterBlob = outPdf.output("blob");
    }
  } catch {
    rasterBlob = null;
  }

  // Select the strictly smallest valid PDF
  const candidates: PdfCompressionResult[] = [
    {
      blob: new Blob([originalBytes], { type: "application/pdf" }),
      methodUsed: "original-smaller",
      note: "PDF hii tayari ilikuwa ndogo zaidi; faili asili limehifadhiwa.",
    },
  ];
  if (losslessBlob) {
    candidates.push({
      blob: losslessBlob,
      methodUsed: "lossless",
      note: "Imeboreshwa kwa pdf-lib bila kupoteza ukali wa maandishi.",
    });
  }
  if (rasterBlob) {
    candidates.push({
      blob: rasterBlob,
      methodUsed: "balanced",
      note: "Imebanwa kwa ubora wa kati ili kupunguza ukubwa wa kurasa.",
    });
  }

  candidates.sort((a, b) => a.blob.size - b.blob.size);
  return candidates[0];
}
