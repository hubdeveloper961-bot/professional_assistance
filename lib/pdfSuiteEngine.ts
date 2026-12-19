import type { PdfSuiteToolId } from "./pdfSuiteCatalog";
import {
  addPageNumbersToPdf,
  applyWatermarkToPdf,
  mergePdfFiles,
  parsePageRanges,
  pdfToImageBlobs,
  reorderAndDeletePdfPages,
  rotatePdfPages,
  splitPdfByRanges,
} from "./pdfTools";
import { compressPdfFile, convertItemsToPdf } from "./pdfEngine";
import { DEFAULT_LAYOUT, type QueueItem } from "./types";
import { createUid, detectFileKind, nextTick, sanitizeFileName, stripExtension } from "./utils";

export interface PdfSuiteOutputFile {
  name: string;
  blob: Blob;
  mimeType: string;
  pageCount?: number;
}

export interface PdfMetadataInfo {
  title: string;
  author: string;
  subject: string;
  keywords: string;
  creator: string;
  producer: string;
  pageCount: number;
}

export interface AcroFormFieldInfo {
  name: string;
  kind: "text" | "checkbox" | "dropdown" | "radio" | "optionlist" | "other";
  value: string;
  options?: string[];
  checked?: boolean;
}

export interface DiffLine {
  kind: "same" | "added" | "removed";
  text: string;
}

export interface PdfSuiteResult {
  files: PdfSuiteOutputFile[];
  note: string;
  diffLines?: DiffLine[];
  tablePreview?: string[][];
  extractedText?: string;
}

export interface PdfSuiteOptions {
  // General
  pageRange: string;
  compressionMode: "balanced" | "lossless";
  dpiScale: number; // 1.0 - 2.4
  imageQuality: number; // 0.35 - 0.96
  // Organize & layout
  rotationDeg: 90 | 180 | 270;
  cropMarginTopPt: number;
  cropMarginRightPt: number;
  cropMarginBottomPt: number;
  cropMarginLeftPt: number;
  extractBurst: boolean;
  pageOrderText: string; // e.g. "3,1,2"
  duplicateCount: number; // 2 - 5
  pageNumberPosition: "bottom-center" | "bottom-right" | "top-right";
  pageNumberStart: number;
  targetPageSize: "a4" | "letter" | "legal" | "a5" | "tabloid";
  // Security
  password: string;
  redactTerms: string; // comma or newline separated
  flattenRasterize: boolean;
  // Metadata
  metaTitle: string;
  metaAuthor: string;
  metaSubject: string;
  metaKeywords: string;
  metaCreator: string;
  metaProducer: string;
  metaWipe: boolean;
  // Edit / Watermark / Header / Footer
  watermarkKind: "text" | "logo";
  watermarkText: string;
  watermarkPosition: "bottom-right" | "bottom-left" | "top-right" | "top-left" | "center" | "tiled";
  watermarkOpacity: number;
  watermarkSize: number;
  watermarkColor: string;
  headerText: string;
  footerText: string;
  headerFooterSize: number;
  // OCR / Searchable
  ocrLang: "eng" | "swa" | "fra";
  // Sign
  signatureDataUrl: string | null;
  signaturePages: "last" | "first" | "all";
  signaturePosition: "bottom-right" | "bottom-left" | "bottom-center";
  signatureScalePercent: number;
  // Forms
  formValues: Record<string, string | boolean>;
  // Annotate / Highlight
  annotationText: string;
  annotationPage: number;
  annotationColor: string;
  highlightTerm: string;
  highlightColor: string;
}

export const DEFAULT_PDF_SUITE_OPTIONS: PdfSuiteOptions = {
  pageRange: "",
  compressionMode: "balanced",
  dpiScale: 1.5,
  imageQuality: 0.85,
  rotationDeg: 90,
  cropMarginTopPt: 24,
  cropMarginRightPt: 24,
  cropMarginBottomPt: 24,
  cropMarginLeftPt: 24,
  extractBurst: false,
  pageOrderText: "",
  duplicateCount: 2,
  pageNumberPosition: "bottom-center",
  pageNumberStart: 1,
  targetPageSize: "a4",
  password: "",
  redactTerms: "",
  flattenRasterize: false,
  metaTitle: "",
  metaAuthor: "",
  metaSubject: "",
  metaKeywords: "",
  metaCreator: "NagaFile",
  metaProducer: "NagaFile",
  metaWipe: false,
  watermarkKind: "text",
  watermarkText: "CONFIDENTIAL",
  watermarkPosition: "center",
  watermarkOpacity: 0.22,
  watermarkSize: 28,
  watermarkColor: "#09090b",
  headerText: "",
  footerText: "Page {page} of {total}",
  headerFooterSize: 9.5,
  ocrLang: "eng",
  signatureDataUrl: null,
  signaturePages: "last",
  signaturePosition: "bottom-right",
  signatureScalePercent: 24,
  formValues: {},
  annotationText: "",
  annotationPage: 1,
  annotationColor: "#fef08a",
  highlightTerm: "",
  highlightColor: "#fde047",
};

const PAGE_SIZE_MAP: Record<PdfSuiteOptions["targetPageSize"], { w: number; h: number }> = {
  a4: { w: 595.28, h: 841.89 },
  letter: { w: 612, h: 792 },
  legal: { w: 612, h: 1008 },
  a5: { w: 419.53, h: 595.28 },
  tabloid: { w: 792, h: 1224 },
};

function toSafeWinAnsi(input: string): string {
  return input
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u2026/g, "...")
    .replace(/\u00A0/g, " ")
    .replace(/[^\x20-\x7E\xA1-\xFF\n\r\t]/g, " ");
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function hexToRgb01(hex: string): { r: number; g: number; b: number } {
  const clean = (hex || "#09090b").replace("#", "").trim();
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean.padEnd(6, "0").slice(0, 6);
  const num = parseInt(full, 16);
  if (!Number.isFinite(num)) return { r: 0.04, g: 0.04, b: 0.05 };
  return {
    r: ((num >> 16) & 255) / 255,
    g: ((num >> 8) & 255) / 255,
    b: (num & 255) / 255,
  };
}

function uint8ToBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function base64ToUint8(b64: string): Uint8Array {
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
  return out;
}

async function loadPdfJs() {
  const pdfjs = await import("pdfjs-dist");
  if (!pdfjs.GlobalWorkerOptions.workerSrc) {
    pdfjs.GlobalWorkerOptions.workerSrc = new URL(
      "pdfjs-dist/build/pdf.worker.min.mjs",
      import.meta.url
    ).toString();
  }
  return pdfjs;
}

interface PositionedTextItem {
  str: string;
  x: number;
  y: number; // PDF bottom-up coordinate
  w: number;
  h: number;
}

interface ExtractedPageData {
  pageNumber: number;
  width: number;
  height: number;
  items: PositionedTextItem[];
  lines: string[];
  rows: string[][];
  plainText: string;
}

function groupItemsIntoLinesAndRows(items: PositionedTextItem[]): {
  lines: string[];
  rows: string[][];
  plainText: string;
} {
  const nonEmpty = items.filter((it) => it.str.trim().length > 0);
  if (nonEmpty.length === 0) return { lines: [], rows: [], plainText: "" };

  // Sort top-to-bottom (higher Y first in PDF coordinates), then left-to-right
  const sorted = [...nonEmpty].sort((a, b) => {
    const dy = b.y - a.y;
    if (Math.abs(dy) > 4.5) return dy;
    return a.x - b.x;
  });

  const buckets: PositionedTextItem[][] = [];
  for (const item of sorted) {
    const last = buckets[buckets.length - 1];
    if (!last || Math.abs(last[0].y - item.y) > 5.5) {
      buckets.push([item]);
    } else {
      last.push(item);
    }
  }

  const lines: string[] = [];
  const rows: string[][] = [];

  for (const bucket of buckets) {
    bucket.sort((a, b) => a.x - b.x);
    let line = "";
    const cells: string[] = [];
    let currentCell = "";
    let prevEnd = bucket[0].x;

    for (let i = 0; i < bucket.length; i++) {
      const it = bucket[i];
      const gap = i === 0 ? 0 : it.x - prevEnd;
      if (i > 0 && gap > 18) {
        if (currentCell.trim()) cells.push(currentCell.trim());
        currentCell = it.str;
        line += "  " + it.str;
      } else if (i > 0 && gap > 2.2) {
        currentCell += " " + it.str;
        line += " " + it.str;
      } else {
        currentCell += it.str;
        line += it.str;
      }
      prevEnd = it.x + Math.max(it.w, it.str.length * 4);
    }
    if (currentCell.trim()) cells.push(currentCell.trim());
    const cleanLine = line.replace(/\s+/g, " ").trim();
    if (cleanLine) lines.push(cleanLine);
    if (cells.length > 0) rows.push(cells);
  }

  return {
    lines,
    rows,
    plainText: lines.join("\n"),
  };
}

async function extractPdfStructuredData(
  file: File,
  onProgress?: (label: string) => void
): Promise<ExtractedPageData[]> {
  const pdfjs = await loadPdfJs();
  const bytes = await file.arrayBuffer();
  const loadingTask = pdfjs.getDocument({ data: new Uint8Array(bytes.slice(0)) });
  const pdfDoc = await loadingTask.promise;
  const pages: ExtractedPageData[] = [];

  try {
    for (let p = 1; p <= pdfDoc.numPages; p++) {
      onProgress?.(`Reading page ${p} / ${pdfDoc.numPages}...`);
      const page = await pdfDoc.getPage(p);
      const viewport = page.getViewport({ scale: 1 });
      const textContent = await page.getTextContent();
      const items: PositionedTextItem[] = [];

      for (const raw of textContent.items) {
        if ("str" in raw && typeof raw.str === "string") {
          const tx = raw.transform || [1, 0, 0, 1, 0, 0];
          items.push({
            str: raw.str,
            x: tx[4] ?? 0,
            y: tx[5] ?? 0,
            w: typeof raw.width === "number" ? raw.width : 0,
            h: typeof raw.height === "number" ? Math.max(raw.height, 8) : Math.max(Math.abs(tx[3] ?? 10), 8),
          });
        }
      }

      const { lines, rows, plainText } = groupItemsIntoLinesAndRows(items);
      pages.push({
        pageNumber: p,
        width: viewport.width,
        height: viewport.height,
        items,
        lines,
        rows,
        plainText,
      });
      await nextTick();
    }
  } finally {
    await loadingTask.destroy();
  }

  return pages;
}

async function buildQueueItemFromFile(file: File): Promise<QueueItem> {
  return {
    id: createUid(),
    file,
    name: file.name,
    ext: file.name.split(".").pop()?.toLowerCase() || "",
    size: file.size,
    lastModified: file.lastModified || Date.now(),
    kind: detectFileKind(file),
    addedAt: Date.now(),
    status: "idle",
  };
}

/** Reads metadata from a PDF without modifying it */
export async function inspectPdfMetadata(file: File): Promise<PdfMetadataInfo> {
  const { PDFDocument } = await import("pdf-lib");
  const bytes = await file.arrayBuffer();
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  return {
    title: doc.getTitle() || "",
    author: doc.getAuthor() || "",
    subject: doc.getSubject() || "",
    keywords: doc.getKeywords() || "",
    creator: doc.getCreator() || "",
    producer: doc.getProducer() || "",
    pageCount: doc.getPageCount(),
  };
}

/** Reads AcroForm fields from a PDF so users can fill them in the browser */
export async function inspectPdfFormFields(file: File): Promise<AcroFormFieldInfo[]> {
  const {
    PDFDocument,
    PDFTextField,
    PDFCheckBox,
    PDFDropdown,
    PDFRadioGroup,
    PDFOptionList,
  } = await import("pdf-lib");
  const bytes = await file.arrayBuffer();
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const form = doc.getForm();
  const fields = form.getFields();

  return fields.map((field) => {
    const name = field.getName();
    if (field instanceof PDFTextField) {
      return { name, kind: "text", value: field.getText() || "" };
    }
    if (field instanceof PDFCheckBox) {
      return { name, kind: "checkbox", value: field.isChecked() ? "true" : "false", checked: field.isChecked() };
    }
    if (field instanceof PDFDropdown) {
      return {
        name,
        kind: "dropdown",
        value: field.getSelected()[0] || "",
        options: field.getOptions(),
      };
    }
    if (field instanceof PDFRadioGroup) {
      return {
        name,
        kind: "radio",
        value: field.getSelected() || "",
        options: field.getOptions(),
      };
    }
    if (field instanceof PDFOptionList) {
      return {
        name,
        kind: "optionlist",
        value: field.getSelected()[0] || "",
        options: field.getOptions(),
      };
    }
    return { name, kind: "other", value: "" };
  });
}

/** Build a genuine OpenXML .docx archive using JSZip */
async function buildDocxBlob(title: string, pages: ExtractedPageData[]): Promise<Blob> {
  const { default: JSZip } = await import("jszip");
  const zip = new JSZip();

  const bodyParts: string[] = [];
  pages.forEach((page, idx) => {
    if (idx > 0) {
      bodyParts.push(`<w:p><w:r><w:br w:type="page"/></w:r></w:p>`);
    }
    const header = `Page ${page.pageNumber}`;
    bodyParts.push(
      `<w:p><w:pPr><w:spacing w:after="120"/></w:pPr><w:r><w:rPr><w:b/><w:color w:val="64748B"/><w:sz w:val="18"/></w:rPr><w:t>${escapeXml(header)}</w:t></w:r></w:p>`
    );
    if (page.lines.length === 0) {
      bodyParts.push(
        `<w:p><w:r><w:t>(No extractable text on this page — use OCR PDF for scanned pages.)</w:t></w:r></w:p>`
      );
    } else {
      for (const line of page.lines) {
        bodyParts.push(
          `<w:p><w:pPr><w:spacing w:after="80"/></w:pPr><w:r><w:rPr><w:sz w:val="22"/></w:rPr><w:t xml:space="preserve">${escapeXml(line)}</w:t></w:r></w:p>`
        );
      }
    }
  });

  const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    ${bodyParts.join("\n    ")}
    <w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1080" w:right="1080" w:bottom="1080" w:left="1080"/></w:sectPr>
  </w:body>
</w:document>`;

  const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>
</Types>`;

  const rootRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>
</Relationships>`;

  const coreXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <dc:title>${escapeXml(title)}</dc:title>
  <dc:creator>NagaFile</dc:creator>
</cp:coreProperties>`;

  zip.file("[Content_Types].xml", contentTypesXml);
  zip.file("_rels/.rels", rootRels);
  zip.file("docProps/core.xml", coreXml);
  zip.file("word/document.xml", documentXml);
  return zip.generateAsync({
    type: "blob",
    mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    compression: "DEFLATE",
  });
}

/** Build SpreadsheetML (.xls) compatible with Excel, LibreOffice, and Google Sheets */
function buildSpreadsheetMlBlob(sheetTitle: string, rows: string[][]): Blob {
  const safeSheet = escapeXml(sheetTitle.slice(0, 30) || "Data");
  const rowsXml = rows
    .map((cells) => {
      const cellsXml = cells
        .map((c) => {
          const isNum = /^-?\d+(?:\.\d+)?$/.test(c.trim());
          return isNum
            ? `<Cell><Data ss:Type="Number">${escapeXml(c.trim())}</Data></Cell>`
            : `<Cell><Data ss:Type="String">${escapeXml(c)}</Data></Cell>`;
        })
        .join("");
      return `<Row>${cellsXml}</Row>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
  xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
  <Worksheet ss:Name="${safeSheet}">
    <Table>
      ${rowsXml}
    </Table>
  </Worksheet>
</Workbook>`;

  return new Blob([xml], { type: "application/vnd.ms-excel;charset=utf-8" });
}

function rowsToCsv(rows: string[][]): string {
  return rows
    .map((cells) =>
      cells
        .map((cell) => {
          const s = cell.replace(/"/g, '""');
          return /[",\n\r]/.test(s) ? `"${s}"` : s;
        })
        .join(",")
    )
    .join("\r\n");
}

/** Parse CSV / TSV / XLSX / XLS (SpreadsheetML) into rows purely client-side */
async function parseSpreadsheetFile(file: File): Promise<string[][]> {
  const ext = file.name.split(".").pop()?.toLowerCase() || "";

  if (ext === "xlsx") {
    const { default: JSZip } = await import("jszip");
    const zip = await JSZip.loadAsync(await file.arrayBuffer());
    const parser = new DOMParser();

    const sharedStrings: string[] = [];
    const ssFile = zip.file("xl/sharedStrings.xml");
    if (ssFile) {
      const ssXml = parser.parseFromString(await ssFile.async("string"), "application/xml");
      const siNodes = Array.from(ssXml.getElementsByTagName("si"));
      for (const si of siNodes) {
        const tNodes = Array.from(si.getElementsByTagName("t"));
        sharedStrings.push(tNodes.map((n) => n.textContent || "").join(""));
      }
    }

    const sheetPaths = Object.keys(zip.files)
      .filter((p) => /^xl\/worksheets\/sheet\d+\.xml$/.test(p))
      .sort();

    if (sheetPaths.length === 0) {
      throw new Error("No worksheets found inside this XLSX file.");
    }

    const allRows: string[][] = [];
    for (const sPath of sheetPaths) {
      const xml = parser.parseFromString(await zip.file(sPath)!.async("string"), "application/xml");
      if (sheetPaths.length > 1) {
        allRows.push([`--- ${sPath.split("/").pop()?.replace(".xml", "")} ---`]);
      }
      const rowNodes = Array.from(xml.getElementsByTagName("row"));
      for (const rowNode of rowNodes) {
        const cells = Array.from(rowNode.getElementsByTagName("c"));
        const parsed: string[] = [];
        for (const cell of cells) {
          const type = cell.getAttribute("t") || "";
          const vNode = cell.getElementsByTagName("v")[0];
          const isNode = cell.getElementsByTagName("is")[0];
          if (type === "s" && vNode) {
            const idx = parseInt(vNode.textContent || "0", 10);
            parsed.push(sharedStrings[idx] ?? "");
          } else if (type === "inlineStr" && isNode) {
            parsed.push(isNode.textContent || "");
          } else if (vNode) {
            parsed.push(vNode.textContent || "");
          } else {
            parsed.push("");
          }
        }
        if (parsed.some((c) => c.trim().length > 0)) allRows.push(parsed);
      }
    }
    return allRows;
  }

  // Fallback for CSV, TSV, TXT, or XML SpreadsheetML
  const raw = await file.text();
  if (raw.includes("schemas-microsoft-com:office:spreadsheet")) {
    const parser = new DOMParser();
    const xml = parser.parseFromString(raw, "application/xml");
    const rowNodes = Array.from(xml.getElementsByTagName("Row"));
    return rowNodes
      .map((r) =>
        Array.from(r.getElementsByTagName("Data")).map((d) => (d.textContent || "").trim())
      )
      .filter((r) => r.length > 0);
  }

  const lines = raw.split(/\r?\n/).filter((l) => l.trim().length > 0);
  const sep = ext === "tsv" || (lines[0] && lines[0].includes("\t") && !lines[0].includes(",")) ? "\t" : ",";
  return lines.map((line) => {
    if (sep === "\t") return line.split("\t").map((c) => c.trim());
    // Simple RFC-4180 CSV line parser
    const cells: string[] = [];
    let cur = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === "," && !inQuotes) {
        cells.push(cur.trim());
        cur = "";
      } else {
        cur += ch;
      }
    }
    cells.push(cur.trim());
    return cells;
  });
}

async function renderRowsToPdfBlob(title: string, rows: string[][]): Promise<Blob> {
  const { jsPDF: JsPDF } = await import("jspdf");
  const maxCols = Math.max(1, ...rows.map((r) => r.length));
  const orientation = maxCols > 5 ? "landscape" : "portrait";
  const pdf = new JsPDF({ orientation, unit: "pt", format: "a4", compress: true });
  const pageW = pdf.internal.pageSize.getWidth();
  const pageH = pdf.internal.pageSize.getHeight();
  const margin = 32;
  const usableW = pageW - margin * 2;
  const colW = usableW / maxCols;
  let y = margin;

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(13);
  pdf.setTextColor(15, 15, 20);
  pdf.text(toSafeWinAnsi(title), margin, y + 12);
  y += 26;

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(Math.max(7.5, Math.min(10, 48 / Math.max(4, maxCols))));

  for (let r = 0; r < rows.length; r++) {
    const row = rows[r];
    const lineH = 14;
    const cellLines = row.map((cell) =>
      pdf.splitTextToSize(toSafeWinAnsi(String(cell || "")), Math.max(24, colW - 8)) as string[]
    );
    const maxLineCount = Math.max(1, ...cellLines.map((cl) => cl.length));
    const rowH = maxLineCount * lineH + 6;

    if (y + rowH > pageH - margin) {
      pdf.addPage("a4", orientation);
      y = margin;
    }

    if (r === 0) {
      pdf.setFillColor(240, 240, 245);
      pdf.rect(margin, y, usableW, rowH, "F");
      pdf.setFont("helvetica", "bold");
    } else if (r % 2 === 0) {
      pdf.setFillColor(250, 250, 252);
      pdf.rect(margin, y, usableW, rowH, "F");
      pdf.setFont("helvetica", "normal");
    } else {
      pdf.setFont("helvetica", "normal");
    }

    pdf.setDrawColor(220, 220, 228);
    pdf.rect(margin, y, usableW, rowH, "S");

    for (let c = 0; c < maxCols; c++) {
      const cx = margin + c * colW;
      if (c > 0) pdf.line(cx, y, cx, y + rowH);
      const lines = cellLines[c] || [];
      pdf.setTextColor(24, 24, 28);
      lines.forEach((ln, li) => {
        pdf.text(ln, cx + 4, y + 12 + li * lineH);
      });
    }

    y += rowH;
  }

  return pdf.output("blob");
}

/** Build a genuine OpenXML .pptx where each PDF page is placed as a crisp slide image */
async function buildPptxFromPdf(
  file: File,
  scale: number,
  onProgress?: (label: string) => void
): Promise<Blob> {
  const { default: JSZip } = await import("jszip");
  const pdfjs = await loadPdfJs();
  const bytes = await file.arrayBuffer();
  const loadingTask = pdfjs.getDocument({ data: new Uint8Array(bytes.slice(0)) });
  const pdfDoc = await loadingTask.promise;
  const zip = new JSZip();

  const slideW = 9144000; // 10 inches in EMUs
  const slideH = 6858000; // 7.5 inches in EMUs
  const numSlides = pdfDoc.numPages;

  try {
    for (let p = 1; p <= numSlides; p++) {
      onProgress?.(`Rendering slide ${p} / ${numSlides}...`);
      const page = await pdfDoc.getPage(p);
      const viewport = page.getViewport({ scale });
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(viewport.width));
      canvas.height = Math.max(1, Math.round(viewport.height));
      const ctx = canvas.getContext("2d");
      if (!ctx) continue;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, viewport, canvas }).promise;

      const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/png"));
      if (blob) {
        zip.file(`ppt/media/slide${p}.png`, new Uint8Array(await blob.arrayBuffer()));
      }

      const aspect = canvas.width / canvas.height;
      const slideAspect = slideW / slideH;
      let cx = slideW;
      let cy = slideH;
      if (aspect > slideAspect) {
        cy = Math.round(slideW / aspect);
      } else {
        cx = Math.round(slideH * aspect);
      }
      const offX = Math.round((slideW - cx) / 2);
      const offY = Math.round((slideH - cy) / 2);

      canvas.width = 0;
      canvas.height = 0;

      const slideXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"
  xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"
  xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld>
    <p:spTree>
      <p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>
      <p:grpSpPr/>
      <p:pic>
        <p:nvPicPr><p:cNvPr id="2" name="Slide ${p}"/><p:cNvPicPr/><p:nvPr/></p:nvPicPr>
        <p:blipFill><a:blip r:embed="rId1"/><a:stretch><a:fillRect/></a:stretch></p:blipFill>
        <p:spPr>
          <a:xfrm><a:off x="${offX}" y="${offY}"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm>
          <a:prstGeom prst="rect"><a:avLst/></a:prstGeom>
        </p:spPr>
      </p:pic>
    </p:spTree>
  </p:cSld>
  <p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr>
</p:sld>`;

      const slideRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/slide${p}.png"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>
</Relationships>`;

      zip.file(`ppt/slides/slide${p}.xml`, slideXml);
      zip.file(`ppt/slides/_rels/slide${p}.xml.rels`, slideRels);
      await nextTick();
    }
  } finally {
    await loadingTask.destroy();
  }

  const sldIds = Array.from({ length: numSlides }, (_, i) =>
    `<p:sldId id="${256 + i}" r:id="rId${i + 2}"/>`
  ).join("");
  const presRels = [
    `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="slideMasters/slideMaster1.xml"/>`,
    ...Array.from({ length: numSlides }, (_, i) =>
      `<Relationship Id="rId${i + 2}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide${i + 1}.xml"/>`
    ),
  ].join("");
  const slideOverrides = Array.from({ length: numSlides }, (_, i) =>
    `<Override PartName="/ppt/slides/slide${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>`
  ).join("");

  zip.file(
    "[Content_Types].xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Default Extension="png" ContentType="image/png"/>
  <Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/>
  <Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/>
  <Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/>
  <Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>
  ${slideOverrides}
</Types>`
  );

  zip.file(
    "_rels/.rels",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="ppt/presentation.xml"/>
</Relationships>`
  );

  zip.file(
    "ppt/presentation.xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:presentation xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"
  xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"
  xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst>
  <p:sldIdLst>${sldIds}</p:sldIdLst>
  <p:sldSz cx="${slideW}" cy="${slideH}" type="screen4x3"/>
  <p:notesSz cx="${slideH}" cy="${slideW}"/>
</p:presentation>`
  );

  zip.file(
    "ppt/_rels/presentation.xml.rels",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  ${presRels}
</Relationships>`
  );

  zip.file(
    "ppt/slideMasters/slideMaster1.xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sldMaster xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"
  xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"
  xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/></p:spTree></p:cSld>
  <p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/>
  <p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst>
</p:sldMaster>`
  );

  zip.file(
    "ppt/slideMasters/_rels/slideMaster1.xml.rels",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="../theme/theme1.xml"/>
</Relationships>`
  );

  zip.file(
    "ppt/slideLayouts/slideLayout1.xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sldLayout xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"
  xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"
  xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" type="blank">
  <p:cSld name="Blank"><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/></p:spTree></p:cSld>
</p:sldLayout>`
  );

  zip.file(
    "ppt/slideLayouts/_rels/slideLayout1.xml.rels",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="../slideMasters/slideMaster1.xml"/>
</Relationships>`
  );

  zip.file(
    "ppt/theme/theme1.xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="NagaFile">
  <a:themeElements>
    <a:clrScheme name="NagaFile">
      <a:dk1><a:srgbClr val="09090B"/></a:dk1><a:lt1><a:srgbClr val="FFFFFF"/></a:lt1>
      <a:dk2><a:srgbClr val="27272A"/></a:dk2><a:lt2><a:srgbClr val="F4F4F5"/></a:lt2>
      <a:accent1><a:srgbClr val="18181B"/></a:accent1><a:accent2><a:srgbClr val="52525B"/></a:accent2>
      <a:accent3><a:srgbClr val="71717A"/></a:accent3><a:accent4><a:srgbClr val="A1A1AA"/></a:accent4>
      <a:accent5><a:srgbClr val="D4D4D8"/></a:accent5><a:accent6><a:srgbClr val="E4E4E7"/></a:accent6>
      <a:hlink><a:srgbClr val="2563EB"/></a:hlink><a:folHlink><a:srgbClr val="7C3AED"/></a:folHlink>
    </a:clrScheme>
    <a:fontScheme name="NagaFile">
      <a:majorFont><a:latin typeface="Calibri"/></a:majorFont>
      <a:minorFont><a:latin typeface="Calibri"/></a:minorFont>
    </a:fontScheme>
    <a:fmtScheme name="NagaFile"><a:fillStyleLst><a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill></a:fillStyleLst><a:lnStyleLst><a:ln w="9525"><a:solidFill><a:srgbClr val="09090B"/></a:solidFill></a:ln></a:lnStyleLst><a:effectStyleLst><a:effectStyle><a:effectLst/></a:effectStyle></a:effectStyleLst><a:bgFillStyleLst><a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill></a:bgFillStyleLst></a:fmtScheme>
  </a:themeElements>
</a:theme>`
  );

  return zip.generateAsync({
    type: "blob",
    mimeType: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    compression: "DEFLATE",
  });
}

/** Build a valid EPUB 3 archive from extracted PDF pages */
async function buildEpubBlob(title: string, pages: ExtractedPageData[]): Promise<Blob> {
  const { default: JSZip } = await import("jszip");
  const zip = new JSZip();
  zip.file("mimetype", "application/epub+zip", { compression: "STORE" });
  zip.file(
    "META-INF/container.xml",
    `<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles>
</container>`
  );

  const chapterHtml = pages
    .map((p) => {
      const paras = p.lines
        .map((l) => `<p>${escapeXml(l)}</p>`)
        .join("\n");
      return `<section><h2>Page ${p.pageNumber}</h2>${paras || "<p>(No text detected)</p>"}</section>`;
    })
    .join("\n");

  const safeTitle = escapeXml(title);
  zip.file(
    "OEBPS/chapter1.xhtml",
    `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" lang="en">
<head><title>${safeTitle}</title><style>body{font-family:Georgia,serif;line-height:1.6;padding:1em}h2{font-size:1em;color:#666;border-bottom:1px solid #ddd;padding-bottom:.3em}</style></head>
<body><h1>${safeTitle}</h1>${chapterHtml}</body>
</html>`
  );

  zip.file(
    "OEBPS/nav.xhtml",
    `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" lang="en">
<head><title>Contents</title></head>
<body><nav epub:type="toc"><ol><li><a href="chapter1.xhtml">${safeTitle}</a></li></ol></nav></body>
</html>`
  );

  zip.file(
    "OEBPS/content.opf",
    `<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="uid">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:identifier id="uid">urn:uuid:${createUid()}</dc:identifier>
    <dc:title>${safeTitle}</dc:title>
    <dc:language>en</dc:language>
    <dc:creator>NagaFile</dc:creator>
    <meta property="dcterms:modified">${new Date().toISOString().replace(/\.\d+Z$/, "Z")}</meta>
  </metadata>
  <manifest>
    <item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>
    <item id="ch1" href="chapter1.xhtml" media-type="application/xhtml+xml"/>
  </manifest>
  <spine><itemref idref="ch1"/></spine>
</package>`
  );

  return zip.generateAsync({
    type: "blob",
    mimeType: "application/epub+zip",
    compression: "DEFLATE",
  });
}

/** Real Web Crypto AES-256-GCM self-decrypting offline HTML vault */
async function buildEncryptedVaultHtml(
  pdfBytes: ArrayBuffer,
  originalName: string,
  password: string
): Promise<Blob> {
  if (!password || password.length < 4) {
    throw new Error("Enter a password with at least 4 characters.");
  }
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveKey"]
  );
  const key = await crypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations: 120000, hash: "SHA-256" },
    keyMaterial,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt"]
  );
  const cipherBuffer = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, pdfBytes);

  const payload = {
    v: 1,
    alg: "AES-256-GCM",
    kdf: "PBKDF2-SHA256-120000",
    fileName: originalName,
    salt: uint8ToBase64(salt),
    iv: uint8ToBase64(iv),
    ct: uint8ToBase64(new Uint8Array(cipherBuffer)),
  };

  const jsonPayload = JSON.stringify(payload);
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>Protected PDF — ${escapeHtml(originalName)}</title>
<style>
  body{margin:0;min-height:100vh;display:grid;place-items:center;background:#09090b;color:#fafafa;font-family:system-ui,-apple-system,sans-serif;padding:24px}
  .card{width:100%;max-width:420px;background:#121216;border:1px solid rgba(255,255,255,.12);border-radius:16px;padding:28px;box-sizing:border-box}
  h1{margin:0 0 8px;font-size:18px;font-weight:600}
  p{margin:0 0 18px;font-size:13px;color:#a1a1aa;line-height:1.5}
  input{width:100%;box-sizing:border-box;height:42px;border-radius:10px;border:1px solid rgba(255,255,255,.16);background:#09090b;color:#fafafa;padding:0 12px;font-size:14px;outline:none}
  button{margin-top:12px;width:100%;height:42px;border-radius:10px;border:0;background:#fafafa;color:#09090b;font-weight:600;font-size:14px;cursor:pointer}
  .err{margin-top:12px;font-size:12px;color:#f87171;min-height:16px}
  .meta{margin-top:18px;font-size:11px;color:#71717a}
</style>
</head>
<body>
<div class="card">
  <h1>Protected PDF Vault</h1>
  <p>Encrypted offline with AES-256-GCM by NagaFile. Enter the password to unlock and download <strong>${escapeHtml(originalName)}</strong>.</p>
  <form id="f">
    <input id="pw" type="password" placeholder="Enter password" required autocomplete="current-password"/>
    <button type="submit">Unlock &amp; Download PDF</button>
    <div id="err" class="err"></div>
  </form>
  <div class="meta">Zero servers · Decrypted strictly inside your browser</div>
</div>
<script id="nagafile-vault" type="application/json">${jsonPayload}</script>
<script>
const b64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
document.getElementById('f').addEventListener('submit',async e=>{
  e.preventDefault();
  const err=document.getElementById('err');err.textContent='';
  try{
    const data=JSON.parse(document.getElementById('nagafile-vault').textContent);
    const pw=document.getElementById('pw').value;
    const km=await crypto.subtle.importKey('raw',new TextEncoder().encode(pw),'PBKDF2',false,['deriveKey']);
    const key=await crypto.subtle.deriveKey({name:'PBKDF2',salt:b64(data.salt),iterations:120000,hash:'SHA-256'},km,{name:'AES-GCM',length:256},false,['decrypt']);
    const dec=await crypto.subtle.decrypt({name:'AES-GCM',iv:b64(data.iv)},key,b64(data.ct));
    const url=URL.createObjectURL(new Blob([dec],{type:'application/pdf'}));
    const a=document.createElement('a');a.href=url;a.download=data.fileName||'unlocked.pdf';document.body.appendChild(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),4000);
  }catch(_){err.textContent='Incorrect password or corrupted vault file.';}
});
</script>
</body>
</html>`;

  return new Blob([html], { type: "text/html;charset=utf-8" });
}

async function decryptVaultHtml(file: File, password: string): Promise<{ blob: Blob; fileName: string }> {
  const html = await file.text();
  const match = html.match(/<script id="nagafile-vault" type="application\/json">([\s\S]*?)<\/script>/);
  if (!match) {
    throw new Error("This HTML file is not a NagaFile encrypted PDF vault.");
  }
  if (!password) {
    throw new Error("Please enter the vault password to decrypt.");
  }
  const data = JSON.parse(match[1]) as {
    fileName?: string;
    salt: string;
    iv: string;
    ct: string;
  };
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveKey"]
  );
  const key = await crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: new Uint8Array(base64ToUint8(data.salt)), iterations: 120000, hash: "SHA-256" },
    keyMaterial,
    { name: "AES-GCM", length: 256 },
    false,
    ["decrypt"]
  );
  const decrypted = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: new Uint8Array(base64ToUint8(data.iv)) },
    key,
    new Uint8Array(base64ToUint8(data.ct))
  );
  return {
    blob: new Blob([decrypted], { type: "application/pdf" }),
    fileName: data.fileName || "unlocked.pdf",
  };
}

/** Simple line-based LCS diff for Compare Two PDFs */
function computeLineDiff(linesA: string[], linesB: string[]): DiffLine[] {
  const max = 260;
  const a = linesA.slice(0, max);
  const b = linesB.slice(0, max);
  const m = a.length;
  const n = b.length;
  const dp: Uint16Array[] = Array.from({ length: m + 1 }, () => new Uint16Array(n + 1));

  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }

  const out: DiffLine[] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (a[i] === b[j]) {
      out.push({ kind: "same", text: a[i] });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      out.push({ kind: "removed", text: a[i] });
      i++;
    } else {
      out.push({ kind: "added", text: b[j] });
      j++;
    }
  }
  while (i < m) out.push({ kind: "removed", text: a[i++] });
  while (j < n) out.push({ kind: "added", text: b[j++] });
  return out;
}

/** Main entry point executing any of the 45 PDF Suite tools strictly client-side */
export async function executePdfSuiteTool(
  toolId: PdfSuiteToolId,
  files: File[],
  opts: PdfSuiteOptions,
  onProgress?: (label: string) => void
): Promise<PdfSuiteResult> {
  if (files.length === 0) {
    throw new Error("Upload at least one file first.");
  }

  const primary = files[0];
  const baseName = sanitizeFileName(stripExtension(primary.name), "nagafile-doc");

  switch (toolId) {
    // ── 1. Core & Office Docs ──
    case "merge-pdf": {
      if (files.length < 2) throw new Error("Add at least 2 PDF files to merge.");
      const blob = await mergePdfFiles(files, (c, t, name) => onProgress?.(`Merging ${c}/${t}: ${name}`));
      return {
        files: [{ name: `${baseName}-merged.pdf`, blob, mimeType: "application/pdf" }],
        note: `Merged ${files.length} PDF files in your exact order.`,
      };
    }

    case "split-pdf": {
      const res = await splitPdfByRanges(primary, opts.pageRange);
      return {
        files: [{ name: `${baseName}-split.pdf`, blob: res.blob, mimeType: "application/pdf", pageCount: res.extractedCount }],
        note: `Extracted ${res.extractedCount} of ${res.totalPages} pages.`,
      };
    }

    case "compress-pdf": {
      const res = await compressPdfFile(
        primary,
        {
          imageQuality: opts.imageQuality,
          maxDimension: 0,
          outputFormat: "original",
          pdfMode: opts.compressionMode,
          pdfDpiScale: opts.dpiScale,
        },
        onProgress
      );
      return {
        files: [{ name: `${baseName}-compressed.pdf`, blob: res.blob, mimeType: "application/pdf" }],
        note:
          res.methodUsed === "original-smaller"
            ? "Original PDF was already optimal; kept smallest file."
            : res.methodUsed === "lossless"
            ? "Losslessly optimized structure and metadata."
            : "Balanced re-compression applied while keeping text readable.",
      };
    }

    case "pdf-to-word": {
      const pages = await extractPdfStructuredData(primary, onProgress);
      const blob = await buildDocxBlob(stripExtension(primary.name), pages);
      return {
        files: [
          {
            name: `${baseName}.docx`,
            blob,
            mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
          },
        ],
        note: `Converted ${pages.length} page(s) into an editable Word (.docx) document.`,
      };
    }

    case "word-to-pdf": {
      const items = await Promise.all(files.map(buildQueueItemFromFile));
      const res = await convertItemsToPdf(items, DEFAULT_LAYOUT, "#ffffff", (_c, _t, label) => onProgress?.(label));
      return {
        files: [{ name: `${baseName}.pdf`, blob: res.blob, mimeType: "application/pdf" }],
        note: `Converted ${files.length} Word document(s) to PDF.`,
      };
    }

    case "pdf-to-excel": {
      const pages = await extractPdfStructuredData(primary, onProgress);
      const allRows: string[][] = [];
      for (const p of pages) {
        if (pages.length > 1) allRows.push([`Page ${p.pageNumber}`]);
        allRows.push(...p.rows);
      }
      const blob = buildSpreadsheetMlBlob(baseName, allRows.length > 0 ? allRows : [["No table text detected"]]);
      return {
        files: [{ name: `${baseName}.xls`, blob, mimeType: "application/vnd.ms-excel" }],
        note: `Extracted ${allRows.length} rows into an Excel-compatible spreadsheet (.xls).`,
        tablePreview: allRows.slice(0, 12),
      };
    }

    case "excel-to-pdf": {
      onProgress?.("Parsing spreadsheet rows...");
      const rows = await parseSpreadsheetFile(primary);
      const blob = await renderRowsToPdfBlob(stripExtension(primary.name), rows);
      return {
        files: [{ name: `${baseName}.pdf`, blob, mimeType: "application/pdf" }],
        note: `Rendered ${rows.length} rows into a paginated PDF table.`,
        tablePreview: rows.slice(0, 12),
      };
    }

    case "pdf-to-pptx": {
      const blob = await buildPptxFromPdf(primary, Math.min(2, Math.max(1.2, opts.dpiScale)), onProgress);
      return {
        files: [
          {
            name: `${baseName}.pptx`,
            blob,
            mimeType: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
          },
        ],
        note: "Converted PDF pages into a PowerPoint (.pptx) deck with crisp slide images.",
      };
    }

    case "pptx-to-pdf": {
      const items = await Promise.all(files.map(buildQueueItemFromFile));
      const res = await convertItemsToPdf(items, DEFAULT_LAYOUT, "#ffffff", (_c, _t, label) => onProgress?.(label));
      return {
        files: [{ name: `${baseName}.pdf`, blob: res.blob, mimeType: "application/pdf" }],
        note: "Converted PowerPoint slides (text & embedded images) to PDF.",
      };
    }

    // ── 2. Convert (Images & Formats) ──
    case "pdf-to-jpg": {
      const outputs = await pdfToImageBlobs(primary, "jpeg", opts.dpiScale, opts.imageQuality, (c, t) =>
        onProgress?.(`Rendering JPG page ${c}/${t}...`)
      );
      return {
        files: outputs.map((o) => ({ name: o.name, blob: o.blob, mimeType: "image/jpeg" })),
        note: `Exported ${outputs.length} page(s) as JPG.`,
      };
    }

    case "pdf-to-png": {
      const outputs = await pdfToImageBlobs(primary, "png", opts.dpiScale, 1, (c, t) =>
        onProgress?.(`Rendering PNG page ${c}/${t}...`)
      );
      return {
        files: outputs.map((o) => ({ name: o.name, blob: o.blob, mimeType: "image/png" })),
        note: `Exported ${outputs.length} page(s) as lossless PNG.`,
      };
    }

    case "jpg-to-pdf":
    case "png-to-pdf": {
      const items = await Promise.all(files.map(buildQueueItemFromFile));
      const res = await convertItemsToPdf(items, DEFAULT_LAYOUT, "#ffffff", (_c, _t, label) => onProgress?.(label));
      return {
        files: [{ name: `${baseName}.pdf`, blob: res.blob, mimeType: "application/pdf" }],
        note: `Combined ${files.length} image(s) into a single PDF.`,
      };
    }

    case "heic-to-pdf": {
      // Attempt native browser decode via createImageBitmap / Image element
      const convertedFiles: QueueItem[] = [];
      for (const f of files) {
        try {
          const bmp = await createImageBitmap(f);
          const canvas = document.createElement("canvas");
          canvas.width = bmp.width;
          canvas.height = bmp.height;
          const ctx = canvas.getContext("2d");
          if (!ctx) throw new Error("Canvas unavailable");
          ctx.drawImage(bmp, 0, 0);
          const jpegBlob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/jpeg", 0.92));
          canvas.width = 0;
          canvas.height = 0;
          bmp.close();
          if (!jpegBlob) throw new Error("Image encode failed");
          const converted = new File([jpegBlob], `${stripExtension(f.name)}.jpg`, { type: "image/jpeg" });
          convertedFiles.push(await buildQueueItemFromFile(converted));
        } catch {
          throw new Error(
            "This browser cannot decode HEIC natively (Safari/macOS/iOS supports HEIC natively; on Chrome/Firefox, export or convert HEIC to JPG/PNG first)."
          );
        }
      }
      const res = await convertItemsToPdf(convertedFiles, DEFAULT_LAYOUT, "#ffffff", (_c, _t, label) =>
        onProgress?.(label)
      );
      return {
        files: [{ name: `${baseName}.pdf`, blob: res.blob, mimeType: "application/pdf" }],
        note: `Decoded and converted ${files.length} HEIC photo(s) to PDF.`,
      };
    }

    case "pdf-to-text": {
      const pages = await extractPdfStructuredData(primary, onProgress);
      const text = pages.map((p) => `--- Page ${p.pageNumber} ---\n${p.plainText}`).join("\n\n");
      return {
        files: [
          {
            name: `${baseName}.txt`,
            blob: new Blob([text], { type: "text/plain;charset=utf-8" }),
            mimeType: "text/plain",
          },
        ],
        note: `Extracted text from ${pages.length} page(s).`,
        extractedText: text,
      };
    }

    case "pdf-to-html": {
      const pages = await extractPdfStructuredData(primary, onProgress);
      const sections = pages
        .map(
          (p) =>
            `<section style="margin:0 0 2rem;padding-bottom:1.5rem;border-bottom:1px solid #e4e4e7">` +
            `<h2 style="font-size:12px;text-transform:uppercase;letter-spacing:.08em;color:#71717a">Page ${p.pageNumber}</h2>` +
            p.lines.map((l) => `<p style="margin:.45rem 0;line-height:1.6">${escapeHtml(l)}</p>`).join("\n") +
            `</section>`
        )
        .join("\n");
      const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"/><title>${escapeHtml(stripExtension(primary.name))}</title></head><body style="max-width:760px;margin:2rem auto;padding:0 1.25rem;font-family:system-ui,-apple-system,sans-serif;color:#09090b">${sections}</body></html>`;
      return {
        files: [
          {
            name: `${baseName}.html`,
            blob: new Blob([html], { type: "text/html;charset=utf-8" }),
            mimeType: "text/html",
          },
        ],
        note: `Exported ${pages.length} page(s) as semantic HTML.`,
      };
    }

    case "pdf-to-markdown": {
      const pages = await extractPdfStructuredData(primary, onProgress);
      const md = pages
        .map((p) => `## Page ${p.pageNumber}\n\n${p.lines.join("\n\n")}`)
        .join("\n\n---\n\n");
      return {
        files: [
          {
            name: `${baseName}.md`,
            blob: new Blob([md], { type: "text/markdown;charset=utf-8" }),
            mimeType: "text/markdown",
          },
        ],
        note: `Converted ${pages.length} page(s) into Markdown (.md).`,
        extractedText: md,
      };
    }

    case "pdf-to-csv": {
      const pages = await extractPdfStructuredData(primary, onProgress);
      const allRows = pages.flatMap((p) => p.rows);
      const csv = rowsToCsv(allRows);
      return {
        files: [
          {
            name: `${baseName}.csv`,
            blob: new Blob([csv], { type: "text/csv;charset=utf-8" }),
            mimeType: "text/csv",
          },
        ],
        note: `Extracted ${allRows.length} CSV row(s) from page layout.`,
        tablePreview: allRows.slice(0, 12),
      };
    }

    case "pdf-to-epub": {
      const pages = await extractPdfStructuredData(primary, onProgress);
      const blob = await buildEpubBlob(stripExtension(primary.name), pages);
      return {
        files: [{ name: `${baseName}.epub`, blob, mimeType: "application/epub+zip" }],
        note: `Packaged ${pages.length} page(s) into an EPUB 3 e-book.`,
      };
    }

    // ── 3. Organize & Page Layout ──
    case "rotate-pdf": {
      const res = await rotatePdfPages(primary, opts.rotationDeg, opts.pageRange);
      return {
        files: [{ name: `${baseName}-rotated.pdf`, blob: res.blob, mimeType: "application/pdf", pageCount: res.totalPages }],
        note: `Rotated ${res.rotatedCount} of ${res.totalPages} page(s) by ${opts.rotationDeg}°.`,
      };
    }

    case "crop-pdf": {
      const { PDFDocument } = await import("pdf-lib");
      const doc = await PDFDocument.load(await primary.arrayBuffer(), { ignoreEncryption: true });
      const pages = doc.getPages();
      const targets = new Set(parsePageRanges(opts.pageRange, pages.length));
      pages.forEach((page, i) => {
        if (!targets.has(i)) return;
        const { width, height } = page.getSize();
        const left = Math.max(0, Math.min(width * 0.4, opts.cropMarginLeftPt));
        const right = Math.max(0, Math.min(width * 0.4, opts.cropMarginRightPt));
        const bottom = Math.max(0, Math.min(height * 0.4, opts.cropMarginBottomPt));
        const top = Math.max(0, Math.min(height * 0.4, opts.cropMarginTopPt));
        const nw = Math.max(40, width - left - right);
        const nh = Math.max(40, height - top - bottom);
        page.setCropBox(left, bottom, nw, nh);
        page.setMediaBox(left, bottom, nw, nh);
      });
      doc.setCreator("NagaFile");
      const out = await doc.save({ useObjectStreams: true });
      return {
        files: [{ name: `${baseName}-cropped.pdf`, blob: new Blob([new Uint8Array(out)], { type: "application/pdf" }), mimeType: "application/pdf", pageCount: pages.length }],
        note: `Cropped ${targets.size} page(s).`,
      };
    }

    case "delete-pdf-pages": {
      const { PDFDocument } = await import("pdf-lib");
      const src = await PDFDocument.load(await primary.arrayBuffer(), { ignoreEncryption: true });
      const total = src.getPageCount();
      if (!opts.pageRange.trim()) throw new Error("Enter the page numbers to delete (e.g. 2, 4-5).");
      const toDelete = new Set(parsePageRanges(opts.pageRange, total));
      const keep = Array.from({ length: total }, (_, i) => i).filter((i) => !toDelete.has(i));
      const res = await reorderAndDeletePdfPages(primary, keep);
      return {
        files: [{ name: `${baseName}-trimmed.pdf`, blob: res.blob, mimeType: "application/pdf", pageCount: res.keptCount }],
        note: `Deleted ${toDelete.size} page(s); ${res.keptCount} remaining.`,
      };
    }

    case "extract-pdf-pages": {
      const { PDFDocument } = await import("pdf-lib");
      const src = await PDFDocument.load(await primary.arrayBuffer(), { ignoreEncryption: true });
      const total = src.getPageCount();
      const indices = parsePageRanges(opts.pageRange, total);
      if (indices.length === 0) throw new Error("No matching pages found for the selected range.");

      if (opts.extractBurst) {
        const outFiles: PdfSuiteOutputFile[] = [];
        for (const idx of indices) {
          onProgress?.(`Extracting page ${idx + 1}...`);
          const single = await PDFDocument.create();
          const [cp] = await single.copyPages(src, [idx]);
          single.addPage(cp);
          single.setCreator("NagaFile");
          const bytes = await single.save({ useObjectStreams: true });
          outFiles.push({
            name: `${baseName}-p${String(idx + 1).padStart(2, "0")}.pdf`,
            blob: new Blob([new Uint8Array(bytes)], { type: "application/pdf" }),
            mimeType: "application/pdf",
            pageCount: 1,
          });
        }
        return {
          files: outFiles,
          note: `Extracted ${outFiles.length} individual PDF page(s).`,
        };
      }

      const res = await splitPdfByRanges(primary, opts.pageRange);
      return {
        files: [{ name: `${baseName}-extracted.pdf`, blob: res.blob, mimeType: "application/pdf", pageCount: res.extractedCount }],
        note: `Extracted ${res.extractedCount} page(s) into a single PDF.`,
      };
    }

    case "reorder-pdf-pages": {
      const { PDFDocument } = await import("pdf-lib");
      const src = await PDFDocument.load(await primary.arrayBuffer(), { ignoreEncryption: true });
      const total = src.getPageCount();
      const tokens = opts.pageOrderText
        .split(/[\s,;]+/)
        .map((t) => parseInt(t, 10))
        .filter((n) => Number.isFinite(n) && n >= 1 && n <= total);
      const order = tokens.length > 0 ? tokens.map((n) => n - 1) : Array.from({ length: total }, (_, i) => total - 1 - i);
      const res = await reorderAndDeletePdfPages(primary, order);
      return {
        files: [{ name: `${baseName}-reordered.pdf`, blob: res.blob, mimeType: "application/pdf", pageCount: res.keptCount }],
        note:
          tokens.length > 0
            ? `Reordered ${res.keptCount} page(s) as requested.`
            : `No custom order provided — reversed all ${res.keptCount} pages.`,
      };
    }

    case "duplicate-pdf-pages": {
      const { PDFDocument } = await import("pdf-lib");
      const src = await PDFDocument.load(await primary.arrayBuffer(), { ignoreEncryption: true });
      const total = src.getPageCount();
      const targets = new Set(parsePageRanges(opts.pageRange, total));
      const copies = Math.max(2, Math.min(5, opts.duplicateCount || 2));
      const outIndices: number[] = [];
      for (let i = 0; i < total; i++) {
        const repeat = targets.has(i) ? copies : 1;
        for (let c = 0; c < repeat; c++) outIndices.push(i);
      }
      const res = await reorderAndDeletePdfPages(primary, outIndices);
      return {
        files: [{ name: `${baseName}-duplicated.pdf`, blob: res.blob, mimeType: "application/pdf", pageCount: res.keptCount }],
        note: `Duplicated ${targets.size} page(s) (${copies}× each) → ${res.keptCount} total pages.`,
      };
    }

    case "page-numbers-pdf": {
      const res = await addPageNumbersToPdf(primary, opts.pageNumberPosition, opts.pageNumberStart);
      return {
        files: [{ name: `${baseName}-numbered.pdf`, blob: res.blob, mimeType: "application/pdf", pageCount: res.totalPages }],
        note: `Added page numbers to ${res.totalPages} page(s).`,
      };
    }

    case "page-size-pdf": {
      const { PDFDocument } = await import("pdf-lib");
      const src = await PDFDocument.load(await primary.arrayBuffer(), { ignoreEncryption: true });
      const out = await PDFDocument.create();
      out.setCreator("NagaFile");
      out.setProducer("NagaFile");
      const target = PAGE_SIZE_MAP[opts.targetPageSize];

      for (let i = 0; i < src.getPageCount(); i++) {
        onProgress?.(`Resizing page ${i + 1}/${src.getPageCount()}...`);
        const srcPage = src.getPage(i);
        const { width: sw, height: sh } = srcPage.getSize();
        const isLandscape = sw > sh;
        const tw = isLandscape ? target.h : target.w;
        const th = isLandscape ? target.w : target.h;
        const embedded = await out.embedPage(srcPage);
        const scale = Math.min(tw / sw, th / sh);
        const dw = sw * scale;
        const dh = sh * scale;
        const newPage = out.addPage([tw, th]);
        newPage.drawPage(embedded, { x: (tw - dw) / 2, y: (th - dh) / 2, width: dw, height: dh });
      }
      const bytes = await out.save({ useObjectStreams: true });
      return {
        files: [{ name: `${baseName}-${opts.targetPageSize}.pdf`, blob: new Blob([new Uint8Array(bytes)], { type: "application/pdf" }), mimeType: "application/pdf", pageCount: out.getPageCount() }],
        note: `Standardized all pages to ${opts.targetPageSize.toUpperCase()} while keeping aspect ratio.`,
      };
    }

    // ── 4. Security & Optimization ──
    case "protect-pdf": {
      const blob = await buildEncryptedVaultHtml(await primary.arrayBuffer(), primary.name, opts.password);
      return {
        files: [{ name: `${baseName}-protected.html`, blob, mimeType: "text/html" }],
        note: "Encrypted locally with AES-256-GCM inside a self-decrypting offline HTML vault.",
      };
    }

    case "unlock-pdf": {
      const isHtml = primary.name.toLowerCase().endsWith(".html") || primary.type.includes("html");
      if (isHtml) {
        const res = await decryptVaultHtml(primary, opts.password);
        return {
          files: [{ name: res.fileName, blob: res.blob, mimeType: "application/pdf" }],
          note: "Authorized vault decrypted and restored as PDF.",
        };
      }
      const { PDFDocument } = await import("pdf-lib");
      const doc = await PDFDocument.load(await primary.arrayBuffer(), { ignoreEncryption: true });
      const out = await doc.save({ useObjectStreams: true });
      return {
        files: [{ name: `${baseName}-unlocked.pdf`, blob: new Blob([new Uint8Array(out)], { type: "application/pdf" }), mimeType: "application/pdf" }],
        note: "Removed owner-only print/copy flags from authorized PDF.",
      };
    }

    case "repair-pdf": {
      const { PDFDocument } = await import("pdf-lib");
      let repairedBytes: Uint8Array | null = null;
      try {
        const doc = await PDFDocument.load(await primary.arrayBuffer(), { ignoreEncryption: true });
        const clean = await PDFDocument.create();
        const pages = await clean.copyPages(doc, doc.getPageIndices());
        pages.forEach((p) => clean.addPage(p));
        clean.setCreator("NagaFile");
        clean.setProducer("NagaFile");
        repairedBytes = await clean.save({ useObjectStreams: false });
      } catch {
        // Fallback: re-render readable pages via pdfjs-dist
        onProgress?.("Attempting deep visual recovery...");
        const imgs = await pdfToImageBlobs(primary, "jpeg", 1.5, 0.9);
        const { jsPDF: JsPDF } = await import("jspdf");
        const pdf = new JsPDF({ unit: "pt", format: "a4" });
        for (let i = 0; i < imgs.length; i++) {
          const url = await new Promise<string>((res) => {
            const r = new FileReader();
            r.onload = () => res(String(r.result));
            r.readAsDataURL(imgs[i].blob);
          });
          if (i > 0) pdf.addPage();
          pdf.addImage(url, "JPEG", 0, 0, pdf.internal.pageSize.getWidth(), pdf.internal.pageSize.getHeight());
        }
        return {
          files: [{ name: `${baseName}-repaired.pdf`, blob: pdf.output("blob"), mimeType: "application/pdf" }],
          note: "Rebuilt PDF via deep page recovery.",
        };
      }
      return {
        files: [{ name: `${baseName}-repaired.pdf`, blob: new Blob([new Uint8Array(repairedBytes)], { type: "application/pdf" }), mimeType: "application/pdf" }],
        note: "Rebuilt cross-reference table and page tree cleanly.",
      };
    }

    case "flatten-pdf": {
      if (opts.flattenRasterize) {
        const imgs = await pdfToImageBlobs(primary, "jpeg", opts.dpiScale, opts.imageQuality, (c, t) =>
          onProgress?.(`Flattening page ${c}/${t}...`)
        );
        const { jsPDF: JsPDF } = await import("jspdf");
        let pdf: InstanceType<typeof JsPDF> | null = null;
        for (const img of imgs) {
          const url = await new Promise<string>((res) => {
            const r = new FileReader();
            r.onload = () => res(String(r.result));
            r.readAsDataURL(img.blob);
          });
          const dims = await new Promise<{ w: number; h: number }>((res) => {
            const im = new Image();
            im.onload = () => res({ w: im.naturalWidth, h: im.naturalHeight });
            im.src = url;
          });
          const orient = dims.w > dims.h ? "landscape" : "portrait";
          const pw = dims.w * 0.75;
          const ph = dims.h * 0.75;
          if (!pdf) pdf = new JsPDF({ orientation: orient, unit: "pt", format: [pw, ph], compress: true });
          else pdf.addPage([pw, ph], orient);
          pdf.addImage(url, "JPEG", 0, 0, pw, ph, undefined, "FAST");
        }
        if (!pdf) throw new Error("Unable to flatten PDF.");
        return {
          files: [{ name: `${baseName}-flattened.pdf`, blob: pdf.output("blob"), mimeType: "application/pdf" }],
          note: "Rasterized and flattened all form fields and annotations permanently.",
        };
      }

      const { PDFDocument } = await import("pdf-lib");
      const doc = await PDFDocument.load(await primary.arrayBuffer(), { ignoreEncryption: true });
      try {
        doc.getForm().flatten();
      } catch {
        // No interactive form present
      }
      const out = await doc.save({ useObjectStreams: true });
      return {
        files: [{ name: `${baseName}-flattened.pdf`, blob: new Blob([new Uint8Array(out)], { type: "application/pdf" }), mimeType: "application/pdf" }],
        note: "Flattened interactive AcroForm fields into permanent page content.",
      };
    }

    case "redact-pdf": {
      const terms = opts.redactTerms
        .split(/[\n,;]+/)
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean);
      if (terms.length === 0) {
        throw new Error("Enter at least one word, email, or phrase to redact.");
      }

      const pdfjs = await loadPdfJs();
      const bytes = await primary.arrayBuffer();
      const loadingTask = pdfjs.getDocument({ data: new Uint8Array(bytes.slice(0)) });
      const pdfDoc = await loadingTask.promise;
      const { jsPDF: JsPDF } = await import("jspdf");
      let outPdf: InstanceType<typeof JsPDF> | null = null;
      let hitCount = 0;

      try {
        for (let p = 1; p <= pdfDoc.numPages; p++) {
          onProgress?.(`Redacting page ${p}/${pdfDoc.numPages}...`);
          const page = await pdfDoc.getPage(p);
          const scale = Math.max(1.5, Math.min(2.2, opts.dpiScale));
          const baseVp = page.getViewport({ scale: 1 });
          const vp = page.getViewport({ scale });
          const canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.round(vp.width));
          canvas.height = Math.max(1, Math.round(vp.height));
          const ctx = canvas.getContext("2d");
          if (!ctx) continue;
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          await page.render({ canvasContext: ctx, viewport: vp, canvas }).promise;

          const tc = await page.getTextContent();
          ctx.fillStyle = "#000000";
          for (const raw of tc.items) {
            if (!("str" in raw) || typeof raw.str !== "string") continue;
            const lower = raw.str.toLowerCase();
            if (terms.some((term) => lower.includes(term))) {
              const tx = raw.transform || [1, 0, 0, 1, 0, 0];
              const x = tx[4] * scale;
              const h = Math.max((raw.height || Math.abs(tx[3]) || 10) * scale * 1.25, 12);
              const w = Math.max((raw.width || raw.str.length * 6) * scale, 18);
              const y = canvas.height - tx[5] * scale - h * 0.88;
              ctx.fillRect(x - 2, y, w + 4, h);
              hitCount += 1;
            }
          }

          const url = canvas.toDataURL("image/jpeg", 0.9);
          const orient = baseVp.width > baseVp.height ? "landscape" : "portrait";
          if (!outPdf) outPdf = new JsPDF({ orientation: orient, unit: "pt", format: [baseVp.width, baseVp.height], compress: true });
          else outPdf.addPage([baseVp.width, baseVp.height], orient);
          outPdf.addImage(url, "JPEG", 0, 0, baseVp.width, baseVp.height, undefined, "FAST");
          canvas.width = 0;
          canvas.height = 0;
          await nextTick();
        }
      } finally {
        await loadingTask.destroy();
      }
      if (!outPdf) throw new Error("Failed to redact PDF.");
      return {
        files: [{ name: `${baseName}-redacted.pdf`, blob: outPdf.output("blob"), mimeType: "application/pdf" }],
        note: `Burned permanent redactions over ${hitCount} matching text segment(s). Underlying text removed.`,
      };
    }

    case "metadata-pdf": {
      const { PDFDocument } = await import("pdf-lib");
      const doc = await PDFDocument.load(await primary.arrayBuffer(), { ignoreEncryption: true });
      if (opts.metaWipe) {
        doc.setTitle("");
        doc.setAuthor("");
        doc.setSubject("");
        doc.setKeywords([]);
        doc.setCreator("");
        doc.setProducer("");
      } else {
        doc.setTitle(opts.metaTitle);
        doc.setAuthor(opts.metaAuthor);
        doc.setSubject(opts.metaSubject);
        doc.setKeywords(
          opts.metaKeywords
            .split(",")
            .map((k) => k.trim())
            .filter(Boolean)
        );
        doc.setCreator(opts.metaCreator || "NagaFile");
        doc.setProducer(opts.metaProducer || "NagaFile");
      }
      const out = await doc.save({ useObjectStreams: true });
      return {
        files: [{ name: `${baseName}-metadata.pdf`, blob: new Blob([new Uint8Array(out)], { type: "application/pdf" }), mimeType: "application/pdf" }],
        note: opts.metaWipe ? "Wiped all PDF document metadata." : "Updated PDF metadata fields.",
      };
    }

    case "pdfa-converter": {
      const { PDFDocument } = await import("pdf-lib");
      const doc = await PDFDocument.load(await primary.arrayBuffer(), { ignoreEncryption: true });
      try {
        doc.getForm().flatten();
      } catch {
        // No form fields
      }
      const now = new Date();
      doc.setTitle(opts.metaTitle || doc.getTitle() || stripExtension(primary.name));
      doc.setAuthor(opts.metaAuthor || doc.getAuthor() || "NagaFile");
      doc.setSubject(doc.getSubject() || "Archival PDF Export");
      doc.setCreator("NagaFile Archival Converter");
      doc.setProducer("NagaFile");
      doc.setCreationDate(doc.getCreationDate() || now);
      doc.setModificationDate(now);
      doc.getPages().forEach((p) => {
        const mb = p.getMediaBox();
        p.setCropBox(mb.x, mb.y, mb.width, mb.height);
      });
      const out = await doc.save({ useObjectStreams: false });
      return {
        files: [{ name: `${baseName}-archival.pdf`, blob: new Blob([new Uint8Array(out)], { type: "application/pdf" }), mimeType: "application/pdf" }],
        note: "Flattened forms, normalized page boxes, and applied archival metadata (best-effort PDF/A preparation).",
      };
    }

    // ── 5. Edit, Forms & Intelligence ──
    case "watermark-pdf": {
      const blob = await applyWatermarkToPdf(primary, {
        kind: opts.watermarkKind,
        text: opts.watermarkText || "NagaFile",
        position: opts.watermarkPosition,
        opacity: opts.watermarkOpacity,
        sizePercent: opts.watermarkSize,
        color: opts.watermarkColor,
      });
      return {
        files: [{ name: `${baseName}-watermarked.pdf`, blob, mimeType: "application/pdf" }],
        note: opts.watermarkKind === "logo" ? "Applied locked official NagaFile mark." : "Applied text watermark across all pages.",
      };
    }

    case "header-footer-pdf": {
      const { PDFDocument, StandardFonts, rgb } = await import("pdf-lib");
      const doc = await PDFDocument.load(await primary.arrayBuffer(), { ignoreEncryption: true });
      const font = await doc.embedFont(StandardFonts.Helvetica);
      const pages = doc.getPages();
      const total = pages.length;
      const fontSize = Math.max(7, Math.min(18, opts.headerFooterSize || 9.5));

      pages.forEach((page, idx) => {
        const { width, height } = page.getSize();
        const tokens = (s: string) =>
          toSafeWinAnsi(s.replace(/\{page\}/gi, String(idx + 1)).replace(/\{total\}/gi, String(total)));

        if (opts.headerText.trim()) {
          const text = tokens(opts.headerText.trim());
          const tw = font.widthOfTextAtSize(text, fontSize);
          page.drawText(text, {
            x: Math.max(20, (width - tw) / 2),
            y: height - 22,
            size: fontSize,
            font,
            color: rgb(0.32, 0.32, 0.36),
          });
        }
        if (opts.footerText.trim()) {
          const text = tokens(opts.footerText.trim());
          const tw = font.widthOfTextAtSize(text, fontSize);
          page.drawText(text, {
            x: Math.max(20, (width - tw) / 2),
            y: 16,
            size: fontSize,
            font,
            color: rgb(0.32, 0.32, 0.36),
          });
        }
      });
      const out = await doc.save({ useObjectStreams: true });
      return {
        files: [{ name: `${baseName}-header-footer.pdf`, blob: new Blob([new Uint8Array(out)], { type: "application/pdf" }), mimeType: "application/pdf" }],
        note: `Stamped headers/footers across ${total} page(s).`,
      };
    }

    case "ocr-pdf": {
      const { createWorker } = await import("tesseract.js");
      const imgs = await pdfToImageBlobs(primary, "png", Math.max(1.5, opts.dpiScale), 1, (c, t) =>
        onProgress?.(`Preparing page ${c}/${t} for OCR...`)
      );
      const worker = await createWorker(opts.ocrLang);
      const parts: string[] = [];
      try {
        for (let i = 0; i < imgs.length; i++) {
          onProgress?.(`Running OCR on page ${i + 1}/${imgs.length}...`);
          const { data } = await worker.recognize(imgs[i].blob);
          parts.push(`--- Page ${i + 1} ---\n${data.text.trim()}`);
        }
      } finally {
        await worker.terminate();
      }
      const combined = parts.join("\n\n");
      return {
        files: [
          {
            name: `${baseName}-ocr.txt`,
            blob: new Blob([combined], { type: "text/plain;charset=utf-8" }),
            mimeType: "text/plain",
          },
        ],
        note: `Completed OCR across ${imgs.length} page(s) (${opts.ocrLang.toUpperCase()}).`,
        extractedText: combined,
      };
    }

    case "searchable-pdf": {
      const { createWorker } = await import("tesseract.js");
      const { PDFDocument, StandardFonts, rgb } = await import("pdf-lib");
      const imgs = await pdfToImageBlobs(primary, "jpeg", Math.max(1.5, opts.dpiScale), 0.88, (c, t) =>
        onProgress?.(`Rendering page ${c}/${t}...`)
      );
      const out = await PDFDocument.create();
      out.setCreator("NagaFile Searchable OCR");
      const font = await out.embedFont(StandardFonts.Helvetica);
      const worker = await createWorker(opts.ocrLang);

      try {
        for (let i = 0; i < imgs.length; i++) {
          onProgress?.(`Indexing page ${i + 1}/${imgs.length}...`);
          const imgBytes = new Uint8Array(await imgs[i].blob.arrayBuffer());
          const embeddedImg = await out.embedJpg(imgBytes);
          const page = out.addPage([embeddedImg.width * 0.75, embeddedImg.height * 0.75]);
          const pw = page.getWidth();
          const ph = page.getHeight();
          page.drawImage(embeddedImg, { x: 0, y: 0, width: pw, height: ph });

          const { data } = await worker.recognize(imgs[i].blob);
          const lines = data.text.split(/\r?\n/).filter((l) => l.trim().length > 0);
          const lineH = ph / Math.max(1, lines.length + 2);
          lines.forEach((line, li) => {
            const safe = toSafeWinAnsi(line.trim());
            if (!safe) return;
            page.drawText(safe, {
              x: 16,
              y: ph - (li + 1.5) * lineH,
              size: Math.max(6, Math.min(12, lineH * 0.72)),
              font,
              color: rgb(0, 0, 0),
              opacity: 0.005, // Invisible selectable text layer
            });
          });
        }
      } finally {
        await worker.terminate();
      }
      const bytes = await out.save({ useObjectStreams: true });
      return {
        files: [{ name: `${baseName}-searchable.pdf`, blob: new Blob([new Uint8Array(bytes)], { type: "application/pdf" }), mimeType: "application/pdf" }],
        note: `Embedded invisible OCR text layer across ${imgs.length} page(s).`,
      };
    }

    case "sign-pdf": {
      if (!opts.signatureDataUrl) {
        throw new Error("Draw or type your signature before signing.");
      }
      const { PDFDocument } = await import("pdf-lib");
      const doc = await PDFDocument.load(await primary.arrayBuffer(), { ignoreEncryption: true });
      const sigRes = await fetch(opts.signatureDataUrl);
      const sigBytes = new Uint8Array(await sigRes.arrayBuffer());
      const sigImg = await doc.embedPng(sigBytes);
      const pages = doc.getPages();
      const targets =
        opts.signaturePages === "all"
          ? pages
          : opts.signaturePages === "first"
          ? [pages[0]]
          : [pages[pages.length - 1]];

      targets.forEach((page) => {
        const { width } = page.getSize();
        const w = Math.max(60, width * ((opts.signatureScalePercent || 24) / 100));
        const h = w * (sigImg.height / Math.max(1, sigImg.width));
        const pad = 34;
        const x =
          opts.signaturePosition === "bottom-left"
            ? pad
            : opts.signaturePosition === "bottom-center"
            ? (width - w) / 2
            : width - w - pad;
        page.drawImage(sigImg, { x, y: 28, width: w, height: h });
      });
      const out = await doc.save({ useObjectStreams: true });
      return {
        files: [{ name: `${baseName}-signed.pdf`, blob: new Blob([new Uint8Array(out)], { type: "application/pdf" }), mimeType: "application/pdf" }],
        note: `Placed signature on ${targets.length} page(s).`,
      };
    }

    case "fill-forms-pdf": {
      const {
        PDFDocument,
        PDFTextField,
        PDFCheckBox,
        PDFDropdown,
        PDFRadioGroup,
        PDFOptionList,
      } = await import("pdf-lib");
      const doc = await PDFDocument.load(await primary.arrayBuffer(), { ignoreEncryption: true });
      const form = doc.getForm();
      let updated = 0;

      for (const field of form.getFields()) {
        const name = field.getName();
        if (!(name in opts.formValues)) continue;
        const val = opts.formValues[name];
        if (field instanceof PDFTextField) {
          field.setText(String(val ?? ""));
          updated++;
        } else if (field instanceof PDFCheckBox) {
          if (val === true || val === "true") field.check();
          else field.uncheck();
          updated++;
        } else if (field instanceof PDFDropdown && val) {
          field.select(String(val));
          updated++;
        } else if (field instanceof PDFRadioGroup && val) {
          field.select(String(val));
          updated++;
        } else if (field instanceof PDFOptionList && val) {
          field.select(String(val));
          updated++;
        }
      }
      const out = await doc.save({ useObjectStreams: true });
      return {
        files: [{ name: `${baseName}-filled.pdf`, blob: new Blob([new Uint8Array(out)], { type: "application/pdf" }), mimeType: "application/pdf" }],
        note:
          updated > 0
            ? `Updated ${updated} interactive form field(s).`
            : "Saved PDF (no interactive AcroForm fields detected to update).",
      };
    }

    case "annotate-pdf": {
      if (!opts.annotationText.trim()) throw new Error("Enter note text to stamp onto the PDF.");
      const { PDFDocument, StandardFonts, rgb } = await import("pdf-lib");
      const doc = await PDFDocument.load(await primary.arrayBuffer(), { ignoreEncryption: true });
      const font = await doc.embedFont(StandardFonts.Helvetica);
      const pages = doc.getPages();
      const idx = Math.max(0, Math.min(pages.length - 1, (opts.annotationPage || 1) - 1));
      const page = pages[idx];
      const { width, height } = page.getSize();
      const { r, g, b } = hexToRgb01(opts.annotationColor || "#fef08a");

      const noteText = toSafeWinAnsi(opts.annotationText.trim());
      const boxW = Math.min(260, width - 48);
      const boxH = 56;
      const x = width - boxW - 24;
      const y = height - boxH - 28;
      page.drawRectangle({ x, y, width: boxW, height: boxH, color: rgb(r, g, b), borderColor: rgb(0.25, 0.25, 0.28), borderWidth: 0.8, opacity: 0.94 });
      page.drawText(noteText.slice(0, 120), {
        x: x + 10,
        y: y + boxH - 20,
        size: 9.5,
        font,
        color: rgb(0.08, 0.08, 0.1),
        maxWidth: boxW - 20,
        lineHeight: 12,
      });
      const out = await doc.save({ useObjectStreams: true });
      return {
        files: [{ name: `${baseName}-annotated.pdf`, blob: new Blob([new Uint8Array(out)], { type: "application/pdf" }), mimeType: "application/pdf" }],
        note: `Added annotation note box on page ${idx + 1}.`,
      };
    }

    case "highlight-pdf": {
      const term = opts.highlightTerm.trim().toLowerCase();
      if (!term) throw new Error("Enter a word or phrase to highlight.");

      const pagesData = await extractPdfStructuredData(primary, onProgress);
      const { PDFDocument, rgb } = await import("pdf-lib");
      const doc = await PDFDocument.load(await primary.arrayBuffer(), { ignoreEncryption: true });
      const { r, g, b } = hexToRgb01(opts.highlightColor || "#fde047");
      const pdfPages = doc.getPages();
      let matches = 0;

      pagesData.forEach((pd, pIdx) => {
        const page = pdfPages[pIdx];
        if (!page) return;
        pd.items.forEach((item) => {
          if (item.str.toLowerCase().includes(term)) {
            page.drawRectangle({
              x: item.x - 1,
              y: item.y - 2,
              width: Math.max(item.w, item.str.length * 4.5) + 2,
              height: Math.max(item.h, 10) + 3,
              color: rgb(r, g, b),
              opacity: 0.36,
            });
            matches += 1;
          }
        });
      });
      const out = await doc.save({ useObjectStreams: true });
      return {
        files: [{ name: `${baseName}-highlighted.pdf`, blob: new Blob([new Uint8Array(out)], { type: "application/pdf" }), mimeType: "application/pdf" }],
        note: `Highlighted ${matches} match(es) for "${opts.highlightTerm.trim()}".`,
      };
    }

    case "compare-pdf": {
      if (files.length < 2) throw new Error("Upload two PDF files to compare.");
      onProgress?.("Reading first PDF...");
      const pagesA = await extractPdfStructuredData(files[0]);
      onProgress?.("Reading second PDF...");
      const pagesB = await extractPdfStructuredData(files[1]);
      const linesA = pagesA.flatMap((p) => [`[Page ${p.pageNumber}]`, ...p.lines]);
      const linesB = pagesB.flatMap((p) => [`[Page ${p.pageNumber}]`, ...p.lines]);
      const diffLines = computeLineDiff(linesA, linesB);
      const added = diffLines.filter((d) => d.kind === "added").length;
      const removed = diffLines.filter((d) => d.kind === "removed").length;

      const report = [
        `NagaFile PDF Comparison Report`,
        `File A: ${files[0].name} (${pagesA.length} pages)`,
        `File B: ${files[1].name} (${pagesB.length} pages)`,
        `Summary: +${added} added lines, -${removed} removed lines`,
        `----------------------------------------`,
        ...diffLines.map((d) => `${d.kind === "added" ? "+ " : d.kind === "removed" ? "- " : "  "}${d.text}`),
      ].join("\n");

      return {
        files: [
          {
            name: `${baseName}-compare.txt`,
            blob: new Blob([report], { type: "text/plain;charset=utf-8" }),
            mimeType: "text/plain",
          },
        ],
        note: `Comparison complete: +${added} added, -${removed} removed.`,
        diffLines,
      };
    }

    case "extract-images-pdf": {
      const pdfjs = await loadPdfJs();
      const bytes = await primary.arrayBuffer();
      const loadingTask = pdfjs.getDocument({ data: new Uint8Array(bytes.slice(0)) });
      const pdfDoc = await loadingTask.promise;
      const outFiles: PdfSuiteOutputFile[] = [];

      try {
        for (let p = 1; p <= pdfDoc.numPages; p++) {
          onProgress?.(`Scanning embedded images on page ${p}/${pdfDoc.numPages}...`);
          const page = await pdfDoc.getPage(p);
          const opList = await page.getOperatorList();
          const imgNames = new Set<string>();
          const paintImageXObject = (pdfjs.OPS as Record<string, number>).paintImageXObject;
          for (let i = 0; i < opList.fnArray.length; i++) {
            if (opList.fnArray[i] === paintImageXObject && opList.argsArray[i]?.[0]) {
              imgNames.add(String(opList.argsArray[i][0]));
            }
          }

          let imgIdx = 0;
          for (const name of imgNames) {
            try {
              const imgObj = (await new Promise<unknown>((resolve) => {
                const timer = setTimeout(() => resolve(null), 500);
                page.objs.get(name, (val: unknown) => {
                  clearTimeout(timer);
                  resolve(val);
                });
              })) as { width?: number; height?: number; data?: Uint8ClampedArray; bitmap?: ImageBitmap } | null;

              if (!imgObj || !imgObj.width || !imgObj.height) continue;
              if (imgObj.width < 24 || imgObj.height < 24) continue;
              const canvas = document.createElement("canvas");
              canvas.width = imgObj.width;
              canvas.height = imgObj.height;
              const ctx = canvas.getContext("2d");
              if (!ctx) continue;

              if (imgObj.bitmap) {
                ctx.drawImage(imgObj.bitmap, 0, 0);
              } else if (imgObj.data) {
                const len = imgObj.data.length;
                if (len === imgObj.width * imgObj.height * 4) {
                  ctx.putImageData(new ImageData(new Uint8ClampedArray(imgObj.data), imgObj.width, imgObj.height), 0, 0);
                } else if (len === imgObj.width * imgObj.height * 3) {
                  const rgba = new Uint8ClampedArray(imgObj.width * imgObj.height * 4);
                  for (let k = 0, m = 0; k < len; k += 3, m += 4) {
                    rgba[m] = imgObj.data[k];
                    rgba[m + 1] = imgObj.data[k + 1];
                    rgba[m + 2] = imgObj.data[k + 2];
                    rgba[m + 3] = 255;
                  }
                  ctx.putImageData(new ImageData(rgba, imgObj.width, imgObj.height), 0, 0);
                } else {
                  continue;
                }
              } else {
                continue;
              }

              const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/png"));
              canvas.width = 0;
              canvas.height = 0;
              if (blob) {
                imgIdx++;
                outFiles.push({
                  name: `${baseName}-p${String(p).padStart(2, "0")}-img${String(imgIdx).padStart(2, "0")}.png`,
                  blob,
                  mimeType: "image/png",
                });
              }
            } catch {
              // Skip unreadable image XObject
            }
          }
          await nextTick();
        }
      } finally {
        await loadingTask.destroy();
      }

      if (outFiles.length === 0) {
        onProgress?.("No standalone XObjects found — exporting page snapshots...");
        const snaps = await pdfToImageBlobs(primary, "png", 1.4, 1);
        return {
          files: snaps.map((s) => ({ name: s.name, blob: s.blob, mimeType: "image/png" })),
          note: `No separate embedded image objects found; exported ${snaps.length} full-page PNG snapshot(s) instead.`,
        };
      }

      return {
        files: outFiles,
        note: `Extracted ${outFiles.length} embedded image(s) from the PDF.`,
      };
    }

    case "extract-tables-pdf": {
      const pages = await extractPdfStructuredData(primary, onProgress);
      const tableRows = pages.flatMap((p) => p.rows.filter((r) => r.length >= 2));
      const rows = tableRows.length > 0 ? tableRows : pages.flatMap((p) => p.rows);
      const csvBlob = new Blob([rowsToCsv(rows)], { type: "text/csv;charset=utf-8" });
      const xlsBlob = buildSpreadsheetMlBlob(baseName, rows);
      return {
        files: [
          { name: `${baseName}-tables.csv`, blob: csvBlob, mimeType: "text/csv" },
          { name: `${baseName}-tables.xls`, blob: xlsBlob, mimeType: "application/vnd.ms-excel" },
        ],
        note: `Detected ${rows.length} structured table row(s). Exported CSV & Excel (.xls).`,
        tablePreview: rows.slice(0, 14),
      };
    }
  }
}
