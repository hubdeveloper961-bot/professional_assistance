/**
 * Pure client-side Document & Office Engine (Module 4 — ZERO AI / ZERO servers).
 * Heavy libraries (docx, xlsx, jszip, marked, jspdf, pdf-lib, mammoth) are lazy-loaded.
 */

export function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function escapeXml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function stripHtmlToText(html: string): string {
  if (typeof window !== "undefined" && typeof DOMParser !== "undefined") {
    const doc = new DOMParser().parseFromString(html, "text/html");
    return (doc.body.innerText || doc.body.textContent || "").trim();
  }
  return html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

export function wrapDocumentHtml(title: string, bodyHtml: string): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${escapeHtml(title)}</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #111827; line-height: 1.65; max-width: 780px; margin: 32px auto; padding: 0 24px; }
  h1, h2, h3 { letter-spacing: -0.02em; margin: 1.2em 0 0.4em; }
  table { border-collapse: collapse; width: 100%; margin: 16px 0; }
  th, td { border: 1px solid #d1d5db; padding: 8px 10px; text-align: left; }
  pre, code { background: #f3f4f6; border-radius: 4px; font-family: ui-monospace, SFMono-Regular, monospace; }
  pre { padding: 12px; overflow-x: auto; }
  code { padding: 2px 4px; font-size: 0.9em; }
  blockquote { border-left: 3px solid #9ca3af; padding-left: 12px; color: #4b5563; margin: 12px 0; }
</style>
</head>
<body>${bodyHtml}</body>
</html>`;
}

// ---------------------------------------------------------------------------
// 1. WORD / TEXT / PDF / RTF EXPORTS
// ---------------------------------------------------------------------------

export async function exportTextToDocx(title: string, text: string): Promise<Blob> {
  const docx = await import("docx");
  const lines = text.split(/\r?\n/);
  const children = [
    new docx.Paragraph({
      heading: docx.HeadingLevel.HEADING_1,
      children: [new docx.TextRun({ text: title || "Document", bold: true })],
    }),
    ...lines.map((line) => {
      const trimmed = line.trim();
      if (trimmed.startsWith("## ")) {
        return new docx.Paragraph({
          heading: docx.HeadingLevel.HEADING_2,
          children: [new docx.TextRun(trimmed.slice(3))],
        });
      }
      if (trimmed.startsWith("# ")) {
        return new docx.Paragraph({
          heading: docx.HeadingLevel.HEADING_1,
          children: [new docx.TextRun(trimmed.slice(2))],
        });
      }
      if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
        return new docx.Paragraph({
          bullet: { level: 0 },
          children: [new docx.TextRun(trimmed.slice(2))],
        });
      }
      return new docx.Paragraph({
        children: [new docx.TextRun(line)],
      });
    }),
  ];

  const doc = new docx.Document({
    sections: [{ properties: {}, children }],
  });
  return docx.Packer.toBlob(doc);
}

export async function exportTextToPdf(title: string, text: string): Promise<Blob> {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "mm", format: "a4", compress: true });
  const margin = 18;
  const maxWidth = 210 - margin * 2;
  let y = 20;

  if (title.trim()) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    const titleLines = doc.splitTextToSize(title.trim(), maxWidth) as string[];
    doc.text(titleLines, margin, y);
    y += titleLines.length * 7 + 4;
    doc.setDrawColor(210, 214, 220);
    doc.line(margin, y - 2, 210 - margin, y - 2);
    y += 4;
  }

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10.5);
  const paragraphs = text.split(/\r?\n/);

  for (const para of paragraphs) {
    if (!para.trim()) {
      y += 4;
      if (y > 277) {
        doc.addPage();
        y = 20;
      }
      continue;
    }
    const wrapped = doc.splitTextToSize(para, maxWidth) as string[];
    for (const line of wrapped) {
      if (y > 277) {
        doc.addPage();
        y = 20;
      }
      doc.text(line, margin, y);
      y += 5.4;
    }
  }

  return doc.output("blob");
}

export function encodeRtf(text: string): string {
  const escaped = text
    .replace(/\\/g, "\\\\")
    .replace(/\{/g, "\\{")
    .replace(/\}/g, "\\}")
    .replace(/\r?\n/g, "\\par\n");
  // Encode non-ASCII characters as RTF \uN?
  let out = "";
  for (let i = 0; i < escaped.length; i++) {
    const code = escaped.charCodeAt(i);
    if (code > 127) {
      const signed = code > 32767 ? code - 65536 : code;
      out += `\\u${signed}?`;
    } else {
      out += escaped[i];
    }
  }
  return `{\\rtf1\\ansi\\deff0{\\fonttbl{\\f0 Calibri;}}\\f0\\fs22\n${out}\n}`;
}

export function stripRtf(raw: string): string {
  return raw
    .replace(/\\par[d]?/g, "\n")
    .replace(/\\line/g, "\n")
    .replace(/\\tab/g, "\t")
    .replace(/\\u(-?\d+)\??/g, (_, n) => {
      const code = Number(n);
      return String.fromCharCode(code < 0 ? code + 65536 : code);
    })
    .replace(/\\'([0-9a-fA-F]{2})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/\{\\[^{}]*\}/g, "")
    .replace(/\\[a-zA-Z]+-?\d* ?/g, "")
    .replace(/[{}]/g, "")
    .trim();
}

export async function renderMarkdownToHtml(markdown: string): Promise<string> {
  const { marked } = await import("marked");
  const result = await marked.parse(markdown, { gfm: true, breaks: true });
  return typeof result === "string" ? result : "";
}

// ---------------------------------------------------------------------------
// 2. SPREADSHEET FORMULA ENGINE (safe recursive descent — NO eval) & XLSX/CSV
// ---------------------------------------------------------------------------

export function colIndexToLetter(index: number): string {
  let n = index;
  let label = "";
  while (n >= 0) {
    label = String.fromCharCode((n % 26) + 65) + label;
    n = Math.floor(n / 26) - 1;
  }
  return label;
}

export function parseCellRef(ref: string): { row: number; col: number } | null {
  const m = /^([A-Za-z]+)(\d+)$/.exec(ref.trim());
  if (!m) return null;
  const colStr = m[1].toUpperCase();
  let col = 0;
  for (let i = 0; i < colStr.length; i++) {
    col = col * 26 + (colStr.charCodeAt(i) - 64);
  }
  const row = parseInt(m[2], 10) - 1;
  col -= 1;
  if (row < 0 || col < 0) return null;
  return { row, col };
}

function getNumericRangeValues(
  spec: string,
  grid: string[][],
  depth: number
): number[] {
  const values: number[] = [];
  const parts = spec.split(",").map((p) => p.trim()).filter(Boolean);
  for (const part of parts) {
    if (part.includes(":")) {
      const [startStr, endStr] = part.split(":");
      const a = parseCellRef(startStr);
      const b = parseCellRef(endStr);
      if (a && b) {
        const rMin = Math.min(a.row, b.row);
        const rMax = Math.max(a.row, b.row);
        const cMin = Math.min(a.col, b.col);
        const cMax = Math.max(a.col, b.col);
        for (let r = rMin; r <= rMax; r++) {
          for (let c = cMin; c <= cMax; c++) {
            const raw = grid[r]?.[c] ?? "";
            const evaled = evaluateSheetCell(raw, grid, depth + 1);
            const n = Number(evaled);
            if (evaled !== "" && Number.isFinite(n)) values.push(n);
          }
        }
      }
    } else {
      const ref = parseCellRef(part);
      if (ref) {
        const raw = grid[ref.row]?.[ref.col] ?? "";
        const evaled = evaluateSheetCell(raw, grid, depth + 1);
        const n = Number(evaled);
        if (evaled !== "" && Number.isFinite(n)) values.push(n);
      } else {
        const n = Number(part);
        if (Number.isFinite(n)) values.push(n);
      }
    }
  }
  return values;
}

function evalSafeArithmetic(expr: string): number {
  const tokens = expr.match(/\d+(?:\.\d+)?|[+\-*/()]/g);
  if (!tokens || tokens.length === 0) return NaN;
  let pos = 0;

  const parseExpr = (): number => {
    let left = parseTerm();
    while (pos < tokens.length && (tokens[pos] === "+" || tokens[pos] === "-")) {
      const op = tokens[pos++];
      const right = parseTerm();
      left = op === "+" ? left + right : left - right;
    }
    return left;
  };

  const parseTerm = (): number => {
    let left = parseFactor();
    while (pos < tokens.length && (tokens[pos] === "*" || tokens[pos] === "/")) {
      const op = tokens[pos++];
      const right = parseFactor();
      left = op === "*" ? left * right : right === 0 ? NaN : left / right;
    }
    return left;
  };

  const parseFactor = (): number => {
    const tok = tokens[pos];
    if (tok === "(") {
      pos++;
      const val = parseExpr();
      if (tokens[pos] === ")") pos++;
      return val;
    }
    if (tok === "-") {
      pos++;
      return -parseFactor();
    }
    if (tok === "+") {
      pos++;
      return parseFactor();
    }
    pos++;
    return Number(tok);
  };

  const res = parseExpr();
  return Number.isFinite(res) ? res : NaN;
}

export function evaluateSheetCell(raw: string, grid: string[][], depth = 0): string {
  if (depth > 8) return "#CYCLE";
  const trimmed = (raw ?? "").trim();
  if (!trimmed.startsWith("=")) return raw ?? "";

  const body = trimmed.slice(1).trim();
  const fnMatch = /^(SUM|AVG|AVERAGE|MIN|MAX|COUNT)\(([^)]*)\)$/i.exec(body);
  if (fnMatch) {
    const fn = fnMatch[1].toUpperCase();
    const nums = getNumericRangeValues(fnMatch[2], grid, depth + 1);
    if (fn === "COUNT") return String(nums.length);
    if (nums.length === 0) return "0";
    let result = 0;
    if (fn === "SUM") result = nums.reduce((a, b) => a + b, 0);
    else if (fn === "AVG" || fn === "AVERAGE") result = nums.reduce((a, b) => a + b, 0) / nums.length;
    else if (fn === "MIN") result = Math.min(...nums);
    else if (fn === "MAX") result = Math.max(...nums);
    return Number.isInteger(result) ? String(result) : result.toFixed(2).replace(/\.?0+$/, "");
  }

  // Replace cell refs with evaluated numbers
  const substituted = body.replace(/[A-Za-z]+\d+/g, (tok) => {
    const ref = parseCellRef(tok);
    if (!ref) return "0";
    const val = evaluateSheetCell(grid[ref.row]?.[ref.col] ?? "0", grid, depth + 1);
    const num = Number(val);
    return Number.isFinite(num) ? String(num) : "0";
  });

  if (!/^[\d\s.+\-*/()]+$/.test(substituted)) return "#ERR";
  const num = evalSafeArithmetic(substituted);
  if (!Number.isFinite(num)) return "#ERR";
  return Number.isInteger(num) ? String(num) : num.toFixed(2).replace(/\.?0+$/, "");
}

export function computeEvaluatedGrid(grid: string[][]): string[][] {
  return grid.map((row) => row.map((cell) => evaluateSheetCell(cell, grid)));
}

export async function parseSpreadsheetFile(file: File): Promise<{ sheetName: string; grid: string[][] }> {
  const XLSX = await import("xlsx");
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: "array" });
  const sheetName = wb.SheetNames[0] || "Sheet1";
  const ws = wb.Sheets[sheetName];
  const aoa = XLSX.utils.sheet_to_json<Array<string | number | boolean | null>>(ws, {
    header: 1,
    defval: "",
  });
  const grid = aoa.map((row) => row.map((cell) => (cell === null || cell === undefined ? "" : String(cell))));
  return { sheetName, grid: grid.length > 0 ? grid : [[""]] };
}

export async function exportGridToXlsx(sheetName: string, grid: string[][]): Promise<Blob> {
  const XLSX = await import("xlsx");
  const evaluated = computeEvaluatedGrid(grid);
  const typed = evaluated.map((row) =>
    row.map((cell) => {
      if (cell.trim() !== "" && /^-?\d+(?:\.\d+)?$/.test(cell.trim())) {
        return Number(cell);
      }
      return cell;
    })
  );
  const ws = XLSX.utils.aoa_to_sheet(typed);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, (sheetName || "Sheet1").slice(0, 31));
  const out = XLSX.write(wb, { bookType: "xlsx", type: "array" });
  return new Blob([out], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
}

export function exportGridToCsv(grid: string[][]): Blob {
  const evaluated = computeEvaluatedGrid(grid);
  const lines = evaluated.map((row) =>
    row
      .map((cell) => {
        const s = String(cell ?? "");
        if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
        return s;
      })
      .join(",")
  );
  return new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
}

export function parseCsvText(raw: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    const next = raw[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\r" && next === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
      i++;
    } else if (ch === "\n" || ch === "\r") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += ch;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows.length > 0 ? rows : [[""]];
}

// ---------------------------------------------------------------------------
// 3. EDITABLE OPENXML .PPTX DECK BUILDER (using JSZip — zero Node warnings)
// ---------------------------------------------------------------------------

export interface PptxSlideInput {
  id: string;
  title: string;
  bullets: string;
}

export async function buildEditablePptxDeck(slides: PptxSlideInput[], deckTitle = "Presentation"): Promise<Blob> {
  const JSZip = (await import("jszip")).default;
  const zip = new JSZip();
  const safeSlides = slides.length > 0 ? slides : [{ id: "1", title: deckTitle, bullets: "" }];

  const slideOverrides = safeSlides
    .map(
      (_, i) =>
        `<Override PartName="/ppt/slides/slide${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>`
    )
    .join("");

  zip.file(
    "[Content_Types].xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/>
  <Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/>
  <Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/>
  <Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>
  <Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>
  ${slideOverrides}
</Types>`
  );

  zip.file(
    "_rels/.rels",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="ppt/presentation.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>
</Relationships>`
  );

  zip.file(
    "docProps/core.xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <dc:title>${escapeXml(deckTitle)}</dc:title>
  <dc:creator>NagaFile</dc:creator>
</cp:coreProperties>`
  );

  const sldIdLst = safeSlides
    .map((_, i) => `<p:sldId id="${256 + i}" r:id="rId${i + 3}"/>`)
    .join("");

  zip.file(
    "ppt/presentation.xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:presentation xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst>
  <p:sldIdLst>${sldIdLst}</p:sldIdLst>
  <p:sldSz cx="12192000" cy="6858000" type="screen16x9"/>
  <p:notesSz cx="6858000" cy="9144000"/>
</p:presentation>`
  );

  const presRels = safeSlides
    .map(
      (_, i) =>
        `<Relationship Id="rId${i + 3}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide${i + 1}.xml"/>`
    )
    .join("");

  zip.file(
    "ppt/_rels/presentation.xml.rels",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="slideMasters/slideMaster1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="theme/theme1.xml"/>
  ${presRels}
</Relationships>`
  );

  zip.file(
    "ppt/theme/theme1.xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="NagaFile">
  <a:themeElements>
    <a:clrScheme name="NagaFile">
      <a:dk1><a:srgbClr val="0F172A"/></a:dk1><a:lt1><a:srgbClr val="FFFFFF"/></a:lt1>
      <a:dk2><a:srgbClr val="334155"/></a:dk2><a:lt2><a:srgbClr val="F8FAFC"/></a:lt2>
      <a:accent1><a:srgbClr val="111827"/></a:accent1><a:accent2><a:srgbClr val="475569"/></a:accent2>
      <a:accent3><a:srgbClr val="64748B"/></a:accent3><a:accent4><a:srgbClr val="94A3B8"/></a:accent4>
      <a:accent5><a:srgbClr val="CBD5E1"/></a:accent5><a:accent6><a:srgbClr val="E2E8F0"/></a:accent6>
      <a:hlink><a:srgbClr val="0F172A"/></a:hlink><a:folHlink><a:srgbClr val="475569"/></a:folHlink>
    </a:clrScheme>
    <a:fontScheme name="NagaFile"><a:majorFont><a:latin typeface="Calibri"/></a:majorFont><a:minorFont><a:latin typeface="Calibri"/></a:minorFont></a:fontScheme>
    <a:fmtScheme name="NagaFile"><a:fillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:fillStyleLst><a:lnStyleLst><a:ln w="9525"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln></a:lnStyleLst><a:effectStyleLst><a:effectStyle><a:effectLst/></a:effectStyle></a:effectStyleLst><a:bgFillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:bgFillStyleLst></a:fmtScheme>
  </a:themeElements>
</a:theme>`
  );

  zip.file(
    "ppt/slideMasters/slideMaster1.xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sldMaster xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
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
<p:sldLayout xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" type="blank">
  <p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/></p:spTree></p:cSld>
</p:sldLayout>`
  );

  zip.file(
    "ppt/slideLayouts/_rels/slideLayout1.xml.rels",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="../slideMasters/slideMaster1.xml"/>
</Relationships>`
  );

  safeSlides.forEach((slide, idx) => {
    const bulletParas = slide.bullets
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
      .map(
        (line) =>
          `<a:p><a:pPr lvl="0" marL="285750" indent="-285750"><a:buChar char="•"/></a:pPr><a:r><a:rPr lang="en-US" sz="2000" dirty="0"><a:solidFill><a:srgbClr val="334155"/></a:solidFill></a:rPr><a:t>${escapeXml(line.replace(/^[-•*]\s*/, ""))}</a:t></a:r></a:p>`
      )
      .join("");

    zip.file(
      `ppt/slides/slide${idx + 1}.xml`,
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld>
    <p:bg><p:bgPr><a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill><a:effectLst/></p:bgPr></p:bg>
    <p:spTree>
      <p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>
      <p:grpSpPr/>
      <p:sp>
        <p:nvSpPr><p:cNvPr id="2" name="Title"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr>
        <p:spPr>
          <a:xfrm><a:off x="685800" y="640080"/><a:ext cx="10820400" cy="1143000"/></a:xfrm>
          <a:prstGeom prst="rect"><a:avLst/></a:prstGeom>
        </p:spPr>
        <p:txBody>
          <a:bodyPr wrap="square"/>
          <a:p><a:r><a:rPr lang="en-US" sz="3600" b="1" dirty="0"><a:solidFill><a:srgbClr val="0F172A"/></a:solidFill></a:rPr><a:t>${escapeXml(slide.title || `Slide ${idx + 1}`)}</a:t></a:r></a:p>
        </p:txBody>
      </p:sp>
      <p:sp>
        <p:nvSpPr><p:cNvPr id="3" name="Content"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr>
        <p:spPr>
          <a:xfrm><a:off x="685800" y="2057400"/><a:ext cx="10820400" cy="4000000"/></a:xfrm>
          <a:prstGeom prst="rect"><a:avLst/></a:prstGeom>
        </p:spPr>
        <p:txBody>
          <a:bodyPr wrap="square"/>
          ${bulletParas || `<a:p><a:endParaRPr lang="en-US"/></a:p>`}
        </p:txBody>
      </p:sp>
    </p:spTree>
  </p:cSld>
</p:sld>`
    );

    zip.file(
      `ppt/slides/_rels/slide${idx + 1}.xml.rels`,
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>
</Relationships>`
    );
  });

  return zip.generateAsync({
    type: "blob",
    mimeType: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  });
}

export async function exportSlidesToPdf(slides: PptxSlideInput[]): Promise<Blob> {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: [297, 167] });

  slides.forEach((slide, i) => {
    if (i > 0) doc.addPage([297, 167], "landscape");
    doc.setFillColor(255, 255, 255);
    doc.rect(0, 0, 297, 167, "F");
    doc.setFillColor(15, 23, 42);
    doc.rect(0, 0, 297, 4, "F");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(26);
    doc.setTextColor(15, 23, 42);
    const tLines = doc.splitTextToSize(slide.title || `Slide ${i + 1}`, 255) as string[];
    doc.text(tLines, 22, 32);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(14);
    doc.setTextColor(51, 65, 85);
    let y = 32 + tLines.length * 11 + 12;
    const bullets = slide.bullets.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    for (const b of bullets) {
      const text = `•  ${b.replace(/^[-•*]\s*/, "")}`;
      const wrapped = doc.splitTextToSize(text, 250) as string[];
      doc.text(wrapped, 22, y);
      y += wrapped.length * 7.5 + 3.5;
      if (y > 148) break;
    }

    doc.setFontSize(9);
    doc.setTextColor(148, 163, 184);
    doc.text(`${i + 1} / ${slides.length}`, 275, 158, { align: "right" });
  });

  return doc.output("blob");
}

// ---------------------------------------------------------------------------
// 4. JSON / XML FORMATTERS & VALIDATORS
// ---------------------------------------------------------------------------

export function formatJsonText(
  raw: string,
  mode: "pretty2" | "pretty4" | "minify"
): { ok: boolean; output: string; error?: string } {
  try {
    const parsed = JSON.parse(raw);
    const indent = mode === "minify" ? undefined : mode === "pretty4" ? 4 : 2;
    return { ok: true, output: JSON.stringify(parsed, null, indent) };
  } catch (err) {
    return { ok: false, output: raw, error: err instanceof Error ? err.message : "Invalid JSON" };
  }
}

export function formatXmlText(
  raw: string,
  mode: "pretty" | "minify"
): { ok: boolean; output: string; error?: string } {
  if (typeof DOMParser !== "undefined") {
    const parser = new DOMParser();
    const doc = parser.parseFromString(raw, "application/xml");
    const errNode = doc.querySelector("parsererror");
    if (errNode) {
      return { ok: false, output: raw, error: errNode.textContent?.trim().slice(0, 180) || "Invalid XML syntax" };
    }
  }
  const compact = raw.replace(/>\s+</g, "><").trim();
  if (mode === "minify") {
    return { ok: true, output: compact };
  }
  let indent = 0;
  const formatted = compact
    .replace(/(>)(<)(\/*)/g, "$1\n$2$3")
    .split("\n")
    .map((line) => {
      let pad = 0;
      if (/^<\/\w/.test(line)) {
        indent = Math.max(0, indent - 1);
      } else if (/^<\w[^>]*[^\/]>$/.test(line) && !/<\/\w+>$/.test(line)) {
        pad = 1;
      }
      const res = "  ".repeat(indent) + line;
      indent += pad;
      return res;
    })
    .join("\n");
  return { ok: true, output: formatted };
}

// ---------------------------------------------------------------------------
// 5. DOCUMENT CONVERTER, MERGER, DIFF & COUNTERS
// ---------------------------------------------------------------------------

export async function extractTextFromUploadedDoc(file: File): Promise<string> {
  const ext = file.name.toLowerCase().split(".").pop() || "";
  if (ext === "docx") {
    const mammoth = await import("mammoth");
    const buf = await file.arrayBuffer();
    const res = await mammoth.extractRawText({ arrayBuffer: buf });
    return res.value || "";
  }
  if (ext === "pdf") {
    const { PDFDocument } = await import("pdf-lib");
    const buf = await file.arrayBuffer();
    const pdf = await PDFDocument.load(buf, { ignoreEncryption: true });
    return `[PDF Document: ${file.name} — ${pdf.getPageCount()} pages]`;
  }
  const raw = await file.text();
  if (ext === "rtf") return stripRtf(raw);
  if (ext === "html" || ext === "htm") return stripHtmlToText(raw);
  return raw;
}

export async function countFilePages(file: File): Promise<{ pages: number; exact: boolean; note: string }> {
  const ext = file.name.toLowerCase().split(".").pop() || "";
  if (ext === "pdf") {
    const { PDFDocument } = await import("pdf-lib");
    const buf = await file.arrayBuffer();
    const pdf = await PDFDocument.load(buf, { ignoreEncryption: true });
    return { pages: pdf.getPageCount(), exact: true, note: "Exact PDF page tree count" };
  }
  const text = await extractTextFromUploadedDoc(file);
  const words = countWordsFromString(text);
  const pages = Math.max(1, Math.ceil(words / 275));
  return { pages, exact: false, note: `Estimated from ${words.toLocaleString()} words (~275 words/page)` };
}

export type DocConvertTarget = "pdf" | "docx" | "html" | "md" | "rtf" | "txt";

export async function convertDocumentContent(
  title: string,
  text: string,
  target: DocConvertTarget
): Promise<{ blob: Blob; ext: string }> {
  switch (target) {
    case "pdf":
      return { blob: await exportTextToPdf(title, text), ext: "pdf" };
    case "docx":
      return { blob: await exportTextToDocx(title, text), ext: "docx" };
    case "html": {
      const rendered = await renderMarkdownToHtml(text);
      return { blob: new Blob([wrapDocumentHtml(title, rendered)], { type: "text/html;charset=utf-8" }), ext: "html" };
    }
    case "md":
      return { blob: new Blob([text], { type: "text/markdown;charset=utf-8" }), ext: "md" };
    case "rtf":
      return { blob: new Blob([encodeRtf(text)], { type: "application/rtf;charset=utf-8" }), ext: "rtf" };
    case "txt":
    default:
      return { blob: new Blob([text], { type: "text/plain;charset=utf-8" }), ext: "txt" };
  }
}

export interface DiffRow {
  lineA: number | null;
  lineB: number | null;
  textA: string;
  textB: string;
  status: "equal" | "removed" | "added" | "changed";
}

export function diffTextLines(a: string, b: string): { rows: DiffRow[]; added: number; removed: number; changed: number } {
  const linesA = a.split(/\r?\n/);
  const linesB = b.split(/\r?\n/);
  const rows: DiffRow[] = [];
  const maxLen = Math.max(linesA.length, linesB.length);
  let added = 0;
  let removed = 0;
  let changed = 0;

  for (let i = 0; i < maxLen; i++) {
    const hasA = i < linesA.length;
    const hasB = i < linesB.length;
    const textA = hasA ? linesA[i] : "";
    const textB = hasB ? linesB[i] : "";
    if (hasA && hasB) {
      if (textA === textB) {
        rows.push({ lineA: i + 1, lineB: i + 1, textA, textB, status: "equal" });
      } else {
        rows.push({ lineA: i + 1, lineB: i + 1, textA, textB, status: "changed" });
        changed++;
      }
    } else if (hasA) {
      rows.push({ lineA: i + 1, lineB: null, textA, textB: "", status: "removed" });
      removed++;
    } else {
      rows.push({ lineA: null, lineB: i + 1, textA: "", textB, status: "added" });
      added++;
    }
  }
  return { rows, added, removed, changed };
}

export function countWordsFromString(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export interface TextStats {
  words: number;
  chars: number;
  charsNoSpaces: number;
  utf8Bytes: number;
  sentences: number;
  paragraphs: number;
  lines: number;
  readingTimeMin: number;
  estimatedPages: number;
}

export function computeTextStats(text: string): TextStats {
  const words = countWordsFromString(text);
  const chars = text.length;
  const charsNoSpaces = text.replace(/\s/g, "").length;
  const utf8Bytes = new TextEncoder().encode(text).length;
  const sentences = text.trim() ? text.split(/[.!?]+/).filter((s) => s.trim().length > 0).length : 0;
  const paragraphs = text.trim() ? text.split(/\n\s*\n/).filter((p) => p.trim().length > 0).length : 0;
  const lines = text.length === 0 ? 0 : text.split(/\r?\n/).length;
  const readingTimeMin = Math.max(words > 0 ? 1 : 0, Math.ceil(words / 220));
  const estimatedPages = Math.max(words > 0 ? 1 : 0, Math.ceil(words / 275));
  return { words, chars, charsNoSpaces, utf8Bytes, sentences, paragraphs, lines, readingTimeMin, estimatedPages };
}

export type TextCaseMode = "upper" | "lower" | "title" | "sentence" | "camel" | "snake";

export function transformTextCase(text: string, mode: TextCaseMode): string {
  switch (mode) {
    case "upper":
      return text.toUpperCase();
    case "lower":
      return text.toLowerCase();
    case "title":
      return text.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
    case "sentence":
      return text.toLowerCase().replace(/(^\s*\w|[.!?]\s+\w)/g, (c) => c.toUpperCase());
    case "camel":
      return text
        .split(/\r?\n/)
        .map((line) => {
          const words = line.trim().split(/[^a-zA-Z0-9]+/).filter(Boolean);
          return words
            .map((w, i) => (i === 0 ? w.toLowerCase() : w[0].toUpperCase() + w.slice(1).toLowerCase()))
            .join("");
        })
        .join("\n");
    case "snake":
      return text
        .split(/\r?\n/)
        .map((line) =>
          line
            .trim()
            .replace(/([a-z])([A-Z])/g, "$1_$2")
            .replace(/[^a-zA-Z0-9]+/g, "_")
            .replace(/^_+|_+$/g, "")
            .toLowerCase()
        )
        .join("\n");
  }
}

export function formatTextLines(
  text: string,
  opts: {
    trim?: boolean;
    collapseBlank?: boolean;
    dedupe?: boolean;
    sort?: "none" | "asc" | "desc";
    numberLines?: boolean;
  }
): string {
  let lines = text.split(/\r?\n/);
  if (opts.trim) lines = lines.map((l) => l.trim().replace(/\s{2,}/g, " "));
  if (opts.collapseBlank) lines = lines.filter((l) => l.trim().length > 0);
  if (opts.dedupe) {
    const seen = new Set<string>();
    lines = lines.filter((l) => {
      if (seen.has(l)) return false;
      seen.add(l);
      return true;
    });
  }
  if (opts.sort === "asc") lines = [...lines].sort((a, b) => a.localeCompare(b));
  if (opts.sort === "desc") lines = [...lines].sort((a, b) => b.localeCompare(a));
  if (opts.numberLines) lines = lines.map((l, i) => `${i + 1}. ${l}`);
  return lines.join("\n");
}

const LOREM_WORDS = [
  "lorem", "ipsum", "dolor", "sit", "amet", "consectetur", "adipiscing", "elit", "sed", "do",
  "eiusmod", "tempor", "incididunt", "ut", "labore", "et", "dolore", "magna", "aliqua", "ut",
  "enim", "ad", "minim", "veniam", "quis", "nostrud", "exercitation", "ullamco", "laboris", "nisi",
  "ut", "aliquip", "ex", "ea", "commodo", "consequat", "duis", "aute", "irure", "in",
  "reprehenderit", "voluptate", "velit", "esse", "cillum", "eu", "fugiat", "nulla", "pariatur",
  "excepteur", "sint", "occaecat", "cupidatat", "non", "proident", "sunt", "culpa", "qui",
  "officia", "deserunt", "mollit", "anim", "id", "est", "laborum",
];

export function generateLoremIpsum(mode: "paragraphs" | "sentences" | "words", count: number): string {
  const n = Math.max(1, Math.min(50, Math.round(count || 1)));
  if (mode === "words") {
    const out: string[] = [];
    for (let i = 0; i < n; i++) out.push(LOREM_WORDS[i % LOREM_WORDS.length]);
    return out.join(" ");
  }
  const makeSentence = (seed: number, len = 12): string => {
    const out: string[] = [];
    for (let i = 0; i < len; i++) {
      out.push(LOREM_WORDS[(seed * 7 + i * 3) % LOREM_WORDS.length]);
    }
    const s = out.join(" ");
    return s[0].toUpperCase() + s.slice(1) + ".";
  };
  if (mode === "sentences") {
    return Array.from({ length: n }, (_, i) => makeSentence(i, 10 + (i % 5))).join(" ");
  }
  return Array.from({ length: n }, (_, p) =>
    Array.from({ length: 4 }, (__, s) => makeSentence(p * 4 + s, 11 + ((p + s) % 6))).join(" ")
  ).join("\n\n");
}

// ---------------------------------------------------------------------------
// 6. BUSINESS & CAREER TEMPLATE PDF/PNG GENERATORS (NO AI)
// ---------------------------------------------------------------------------

export interface LineItem {
  id: string;
  description: string;
  qty: number;
  unitPrice: number;
}

export interface BusinessDocPayload {
  kind:
    | "resume-maker"
    | "cover-letter-maker"
    | "invoice-generator"
    | "receipt-generator"
    | "quotation-generator"
    | "business-letter-generator"
    | "certificate-generator";
  fullName: string;
  orgName: string;
  email: string;
  phone: string;
  address: string;
  recipientName: string;
  recipientOrg: string;
  docNumber: string;
  date: string;
  validUntil: string;
  paymentMethod: string;
  currency: string;
  taxPct: number;
  discount: number;
  subject: string;
  summary: string;
  experience: string;
  education: string;
  skills: string;
  signatureName: string;
  accentColor: string;
  items: LineItem[];
}

export function calcDocTotals(items: LineItem[], taxPct: number, discount: number) {
  const subtotal = items.reduce((sum, it) => sum + (Number(it.qty) || 0) * (Number(it.unitPrice) || 0), 0);
  const tax = subtotal * (Math.max(0, Number(taxPct) || 0) / 100);
  const disc = Math.max(0, Number(discount) || 0);
  const total = Math.max(0, subtotal + tax - disc);
  return { subtotal, tax, discount: disc, total };
}

export async function exportBusinessDocPdf(data: BusinessDocPayload): Promise<Blob> {
  const { jsPDF } = await import("jspdf");

  if (data.kind === "certificate-generator") {
    const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
    doc.setFillColor(252, 251, 248);
    doc.rect(0, 0, 297, 210, "F");
    doc.setDrawColor(20, 24, 33);
    doc.setLineWidth(1.4);
    doc.rect(12, 12, 273, 186);
    doc.setDrawColor(148, 163, 184);
    doc.setLineWidth(0.35);
    doc.rect(16, 16, 265, 178);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(71, 85, 105);
    doc.text((data.orgName || "ORGANIZATION").toUpperCase(), 148.5, 42, { align: "center" });

    doc.setFont("times", "bold");
    doc.setFontSize(34);
    doc.setTextColor(15, 23, 42);
    doc.text(data.subject || "Certificate of Completion", 148.5, 68, { align: "center" });

    doc.setFont("helvetica", "normal");
    doc.setFontSize(12);
    doc.setTextColor(100, 116, 139);
    doc.text("This certificate is proudly presented to", 148.5, 86, { align: "center" });

    doc.setFont("times", "italic");
    doc.setFontSize(30);
    doc.setTextColor(15, 23, 42);
    doc.text(data.recipientName || data.fullName || "Recipient Name", 148.5, 108, { align: "center" });
    doc.setDrawColor(15, 23, 42);
    doc.setLineWidth(0.4);
    doc.line(74, 114, 223, 114);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(11.5);
    doc.setTextColor(51, 65, 85);
    const bodyLines = doc.splitTextToSize(data.summary || "", 190) as string[];
    doc.text(bodyLines, 148.5, 128, { align: "center" });

    // Footer signatures
    doc.setDrawColor(100, 116, 139);
    doc.line(48, 168, 110, 168);
    doc.line(187, 168, 249, 168);
    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42);
    doc.text(data.signatureName || data.fullName || "Authorized Signatory", 79, 175, { align: "center" });
    doc.text(data.date || "", 218, 175, { align: "center" });
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    doc.text(`Certificate ID: ${data.docNumber || "CERT-001"}`, 148.5, 186, { align: "center" });

    return doc.output("blob");
  }

  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const margin = 18;
  const maxW = 210 - margin * 2;
  let y = 20;

  // Header accent bar
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, 210, 3.5, "F");

  if (data.kind === "resume-maker") {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(22);
    doc.setTextColor(15, 23, 42);
    doc.text(data.fullName || "Your Name", margin, y + 2);
    y += 9;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(71, 85, 105);
    const contact = [data.email, data.phone, data.address].filter(Boolean).join("  ·  ");
    if (contact) doc.text(contact, margin, y);
    y += 6;
    doc.setDrawColor(203, 213, 225);
    doc.line(margin, y, 210 - margin, y);
    y += 8;

    const addSection = (heading: string, content: string) => {
      if (!content.trim()) return;
      if (y > 265) {
        doc.addPage();
        y = 20;
      }
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10.5);
      doc.setTextColor(15, 23, 42);
      doc.text(heading.toUpperCase(), margin, y);
      y += 5.5;
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.setTextColor(51, 65, 85);
      const lines = doc.splitTextToSize(content, maxW) as string[];
      for (const l of lines) {
        if (y > 278) {
          doc.addPage();
          y = 20;
        }
        doc.text(l, margin, y);
        y += 5;
      }
      y += 6;
    };

    addSection("Professional Summary", data.summary);
    addSection("Work Experience", data.experience);
    addSection("Education", data.education);
    addSection("Skills & Languages", data.skills);
    return doc.output("blob");
  }

  if (data.kind === "cover-letter-maker" || data.kind === "business-letter-generator") {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(15);
    doc.setTextColor(15, 23, 42);
    doc.text(data.orgName || data.fullName || "Sender", margin, y);
    y += 6;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(71, 85, 105);
    [data.address, [data.email, data.phone].filter(Boolean).join("  ·  ")].filter(Boolean).forEach((line) => {
      doc.text(line, margin, y);
      y += 4.5;
    });
    doc.setDrawColor(203, 213, 225);
    doc.line(margin, y + 2, 210 - margin, y + 2);
    y += 12;

    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42);
    if (data.date) {
      doc.text(data.date, margin, y);
      y += 8;
    }
    if (data.recipientName || data.recipientOrg) {
      doc.setFont("helvetica", "bold");
      doc.text(data.recipientName || "", margin, y);
      y += 5;
      doc.setFont("helvetica", "normal");
      if (data.recipientOrg) {
        doc.text(data.recipientOrg, margin, y);
        y += 5;
      }
      y += 5;
    }
    if (data.subject) {
      doc.setFont("helvetica", "bold");
      doc.text(`Subject: ${data.subject}`, margin, y);
      y += 9;
    }
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10.5);
    doc.setTextColor(30, 41, 59);
    const body = doc.splitTextToSize(data.summary || "", maxW) as string[];
    for (const l of body) {
      if (y > 274) {
        doc.addPage();
        y = 20;
      }
      doc.text(l, margin, y);
      y += 5.6;
    }
    y += 14;
    doc.text("Sincerely,", margin, y);
    y += 10;
    doc.setFont("helvetica", "bold");
    doc.text(data.signatureName || data.fullName || "", margin, y);
    return doc.output("blob");
  }

  // Invoice / Receipt / Quotation
  const heading =
    data.kind === "receipt-generator"
      ? "PAYMENT RECEIPT"
      : data.kind === "quotation-generator"
        ? "QUOTATION"
        : "INVOICE";

  doc.setFont("helvetica", "bold");
  doc.setFontSize(19);
  doc.setTextColor(15, 23, 42);
  doc.text(heading, margin, y + 2);
  doc.setFontSize(11);
  doc.text(data.orgName || data.fullName || "Company", 210 - margin, y, { align: "right" });
  y += 6;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text(`#${data.docNumber || "001"}`, margin, y + 2);
  doc.text([data.email, data.phone].filter(Boolean).join(" · "), 210 - margin, y, { align: "right" });
  y += 12;

  doc.setDrawColor(226, 232, 240);
  doc.line(margin, y, 210 - margin, y);
  y += 8;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text(data.kind === "receipt-generator" ? "RECEIVED FROM" : "BILL TO", margin, y);
  doc.text("DETAILS", 128, y);
  y += 5;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text(data.recipientName || "Client Name", margin, y);
  doc.text(`Date: ${data.date || ""}`, 128, y);
  y += 5;
  if (data.recipientOrg) doc.text(data.recipientOrg, margin, y);
  if (data.kind === "receipt-generator" && data.paymentMethod) {
    doc.text(`Method: ${data.paymentMethod}`, 128, y);
  } else if (data.validUntil) {
    doc.text(`${data.kind === "quotation-generator" ? "Valid Until" : "Due Date"}: ${data.validUntil}`, 128, y);
  }
  y += 12;

  // Table header
  doc.setFillColor(248, 250, 252);
  doc.rect(margin, y - 5, maxW, 8, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text("DESCRIPTION", margin + 2, y);
  doc.text("QTY", 125, y, { align: "right" });
  doc.text("UNIT PRICE", 156, y, { align: "right" });
  doc.text("AMOUNT", 210 - margin - 2, y, { align: "right" });
  y += 8;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  for (const item of data.items) {
    const amt = (Number(item.qty) || 0) * (Number(item.unitPrice) || 0);
    doc.text(item.description || "Item", margin + 2, y);
    doc.text(String(item.qty || 0), 125, y, { align: "right" });
    doc.text(`${data.currency} ${Number(item.unitPrice || 0).toFixed(2)}`, 156, y, { align: "right" });
    doc.text(`${data.currency} ${amt.toFixed(2)}`, 210 - margin - 2, y, { align: "right" });
    y += 7;
    doc.setDrawColor(241, 245, 249);
    doc.line(margin, y - 4, 210 - margin, y - 4);
  }

  const totals = calcDocTotals(data.items, data.taxPct, data.discount);
  y += 4;
  const rxLabel = 156;
  const rxVal = 210 - margin - 2;
  doc.setFontSize(10);
  doc.setTextColor(71, 85, 105);
  doc.text("Subtotal", rxLabel, y, { align: "right" });
  doc.text(`${data.currency} ${totals.subtotal.toFixed(2)}`, rxVal, y, { align: "right" });
  y += 6;
  if (data.taxPct > 0) {
    doc.text(`Tax (${data.taxPct}%)`, rxLabel, y, { align: "right" });
    doc.text(`${data.currency} ${totals.tax.toFixed(2)}`, rxVal, y, { align: "right" });
    y += 6;
  }
  if (totals.discount > 0) {
    doc.text("Discount", rxLabel, y, { align: "right" });
    doc.text(`- ${data.currency} ${totals.discount.toFixed(2)}`, rxVal, y, { align: "right" });
    y += 6;
  }
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text("TOTAL", rxLabel, y + 2, { align: "right" });
  doc.text(`${data.currency} ${totals.total.toFixed(2)}`, rxVal, y + 2, { align: "right" });

  if (data.summary.trim()) {
    y += 18;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(71, 85, 105);
    const noteLines = doc.splitTextToSize(data.summary, maxW) as string[];
    doc.text(noteLines, margin, y);
  }

  return doc.output("blob");
}

export async function exportCertificatePng(data: BusinessDocPayload): Promise<Blob> {
  const width = 1600;
  const height = 1131;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable.");

  ctx.fillStyle = "#fcfbf8";
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = "#141821";
  ctx.lineWidth = 10;
  ctx.strokeRect(56, 56, width - 112, height - 112);
  ctx.strokeStyle = "#94a3b8";
  ctx.lineWidth = 2.5;
  ctx.strokeRect(76, 76, width - 152, height - 152);

  ctx.textAlign = "center";
  ctx.fillStyle = "#475569";
  ctx.font = "600 28px system-ui, sans-serif";
  ctx.fillText((data.orgName || "ORGANIZATION").toUpperCase(), width / 2, 220);

  ctx.fillStyle = "#0f172a";
  ctx.font = "700 84px Georgia, serif";
  ctx.fillText(data.subject || "Certificate of Completion", width / 2, 355);

  ctx.fillStyle = "#64748b";
  ctx.font = "400 28px system-ui, sans-serif";
  ctx.fillText("This certificate is proudly presented to", width / 2, 455);

  ctx.fillStyle = "#0f172a";
  ctx.font = "italic 76px Georgia, serif";
  ctx.fillText(data.recipientName || data.fullName || "Recipient Name", width / 2, 575);

  ctx.strokeStyle = "#0f172a";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(410, 610);
  ctx.lineTo(width - 410, 610);
  ctx.stroke();

  ctx.fillStyle = "#334155";
  ctx.font = "400 28px system-ui, sans-serif";
  const words = (data.summary || "").split(/\s+/);
  let line = "";
  let y = 690;
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > 1060 && line) {
      ctx.fillText(line, width / 2, y);
      line = w;
      y += 42;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, width / 2, y);

  ctx.strokeStyle = "#64748b";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(260, 910);
  ctx.lineTo(610, 910);
  ctx.moveTo(width - 610, 910);
  ctx.lineTo(width - 260, 910);
  ctx.stroke();

  ctx.fillStyle = "#0f172a";
  ctx.font = "600 24px system-ui, sans-serif";
  ctx.fillText(data.signatureName || data.fullName || "Authorized Signatory", 435, 955);
  ctx.fillText(data.date || "", width - 435, 955);

  ctx.fillStyle = "#64748b";
  ctx.font = "400 20px monospace";
  ctx.fillText(`Certificate ID: ${data.docNumber || "CERT-001"}`, width / 2, 1020);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("PNG export failed"))), "image/png");
  });
}
