"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  Download,
  FileSpreadsheet,
  FileText,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  Upload,
} from "lucide-react";
import type { Locale } from "@/lib/i18n";
import {
  OFFICE_GROUPS,
  OFFICE_MAP,
  type OfficeGroupId,
  type OfficeToolId,
  getOfficeToolsByGroup,
} from "@/lib/officeSuiteCatalog";
import {
  type BusinessDocPayload,
  type DocConvertTarget,
  type LineItem,
  type PptxSlideInput,
  type TextCaseMode,
  buildEditablePptxDeck,
  calcDocTotals,
  colIndexToLetter,
  computeEvaluatedGrid,
  computeTextStats,
  convertDocumentContent,
  countFilePages,
  diffTextLines,
  encodeRtf,
  evaluateSheetCell,
  exportBusinessDocPdf,
  exportCertificatePng,
  exportGridToCsv,
  exportGridToXlsx,
  exportSlidesToPdf,
  exportTextToDocx,
  exportTextToPdf,
  extractTextFromUploadedDoc,
  formatJsonText,
  formatTextLines,
  formatXmlText,
  generateLoremIpsum,
  parseCsvText,
  parseSpreadsheetFile,
  renderMarkdownToHtml,
  stripRtf,
  transformTextCase,
  wrapDocumentHtml,
} from "@/lib/officeSuiteEngine";
import { formatBytes, triggerDownload } from "@/lib/utils";
import type { ScanGatePhase } from "./ScanGateOverlay";

interface OfficeSuiteStudioProps {
  locale: Locale;
  activeOfficeTool: OfficeToolId;
  onSelectOfficeTool: (toolId: OfficeToolId) => void;
  onRunScan: (phase: ScanGatePhase, label: string, onComplete?: () => void) => void;
  onNotify: (text: string, kind?: "info" | "success" | "error") => void;
  autoDownload: boolean;
}

const DEFAULT_GRID: string[][] = [
  ["Item", "Qty", "Unit Price", "Total"],
  ["Web Hosting", "2", "15", "=B2*C2"],
  ["Domain Name", "1", "12", "=B3*C3"],
  ["SSL Setup", "1", "20", "=B4*C4"],
  ["Subtotal", "", "", "=SUM(D2:D4)"],
  ["Average", "", "", "=AVG(D2:D4)"],
];

const DEFAULT_SLIDES: PptxSlideInput[] = [
  {
    id: "slide-1",
    title: "Quarterly Project Overview",
    bullets: "Key milestones completed on schedule\nLocal-first document workflow adopted\nZero external server dependency",
  },
  {
    id: "slide-2",
    title: "Next Quarter Priorities",
    bullets: "Expand client print templates\nFinalize multilingual documentation\nReview performance metrics",
  },
];

const DEFAULT_MARKDOWN = `# NagaFile Notes

Welcome to the **Markdown Editor**. Everything renders inside a sandboxed preview directly in your browser.

## Highlights
- Instant **bold**, *italic*, and \`inline code\`
- Safe live preview with zero tracking
- Export to \`.md\`, \`.html\`, or \`.pdf\`

> Tip: Use standard Markdown syntax and press Export when ready.
`;

const DEFAULT_HTML = `<!doctype html>
<html>
<head>
  <style>
    body { font-family: system-ui, sans-serif; padding: 24px; color: #0f172a; background: #f8fafc; }
    .card { background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px; max-width: 520px; }
    h1 { margin: 0 0 8px; font-size: 20px; }
    p { margin: 0; color: #475569; line-height: 1.5; }
  </style>
</head>
<body>
  <div class="card">
    <h1>Live Sandboxed HTML Preview</h1>
    <p>Edit the HTML or CSS on the left to inspect updates immediately in an isolated iframe.</p>
  </div>
</body>
</html>`;

const DEFAULT_JSON = `{
  "app": "NagaFile",
  "mode": "client-side",
  "modules": ["PDF", "Images", "ID Photos", "Office"],
  "privacy": {
    "localOnly": true,
    "aiEnabled": false
  }
}`;

const DEFAULT_XML = `<catalog>
  <tool id="1">
    <name>Word Editor</name>
    <format>DOCX</format>
  </tool>
  <tool id="2">
    <name>Excel Editor</name>
    <format>XLSX</format>
  </tool>
</catalog>`;

const DEFAULT_CSV = `Name,Department,City,Score
Amina Juma,Operations,Dar es Salaam,94
David Ochieng,Design,Nairobi,88
Claire Moreau,Finance,Lyon,91
Hassan Ali,Engineering,Arusha,96`;

const DEFAULT_ITEMS: LineItem[] = [
  { id: "it-1", description: "Brand & Print Layout Design", qty: 1, unitPrice: 120 },
  { id: "it-2", description: "Document Formatting Package", qty: 2, unitPrice: 35 },
];

const SUITE_HEADER: Record<Locale, { eyebrow: string; heading: string; badge: string }> = {
  en: {
    eyebrow: "Module 4 · Deterministic Client-Side · Zero AI",
    heading: "Document & Office Tools",
    badge: "29 Tools · 100% Local",
  },
  sw: {
    eyebrow: "Moduli 4 · Kihisabati Ndani ya Kivinjari · Bila AI",
    heading: "Zana za Nyaraka & Ofisi",
    badge: "Zana 29 · Ndani ya Kifaa",
  },
  fr: {
    eyebrow: "Module 4 · Traitement local déterministe · Sans IA",
    heading: "Outils Bureautique & Documents",
    badge: "29 Outils · 100% Local",
  },
};

function JsonNode({ label, value, depth = 0 }: { label?: string; value: unknown; depth?: number }) {
  const [open, setOpen] = useState(depth < 2);
  if (value !== null && typeof value === "object") {
    const isArr = Array.isArray(value);
    const entries = isArr
      ? value.map((v, i) => [String(i), v] as const)
      : Object.entries(value as Record<string, unknown>);
    return (
      <div className={depth > 0 ? "ml-4 border-l border-[var(--border-hairline)] pl-3" : ""}>
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="inline-flex items-center gap-1 py-0.5 font-mono text-xs text-[var(--ink)] hover:underline"
        >
          <span className="text-[var(--ink-muted)]">{open ? "▾" : "▸"}</span>
          {label !== undefined && <span className="font-semibold">{label}:</span>}
          <span className="text-[var(--ink-muted)]">
            {isArr ? `[${entries.length}]` : `{${entries.length}}`}
          </span>
        </button>
        {open && (
          <div>
            {entries.map(([k, v]) => (
              <JsonNode key={k} label={k} value={v} depth={depth + 1} />
            ))}
          </div>
        )}
      </div>
    );
  }
  const display =
    typeof value === "string"
      ? `"${value}"`
      : value === null
        ? "null"
        : String(value);
  return (
    <div className={`${depth > 0 ? "ml-4 pl-3" : ""} py-0.5 font-mono text-xs`}>
      {label !== undefined && <span className="text-[var(--ink-secondary)]">{label}: </span>}
      <span
        className={
          typeof value === "string"
            ? "text-emerald-700 dark:text-emerald-300"
            : typeof value === "number"
              ? "text-sky-700 dark:text-sky-300"
              : "text-amber-700 dark:text-amber-300"
        }
      >
        {display}
      </span>
    </div>
  );
}

export function OfficeSuiteStudio({
  locale,
  activeOfficeTool,
  onSelectOfficeTool,
  onRunScan,
  onNotify,
  autoDownload: _autoDownload,
}: OfficeSuiteStudioProps) {
  void _autoDownload;
  const header = SUITE_HEADER[locale];
  const toolDef = OFFICE_MAP[activeOfficeTool];
  const activeGroup: OfficeGroupId = toolDef.group;
  const groupTools = useMemo(() => getOfficeToolsByGroup(activeGroup), [activeGroup]);

  // Common UI states
  const [copiedFlag, setCopiedFlag] = useState(false);

  // Shared helper to download + notify
  const deliverBlob = useCallback(
    (blob: Blob, fileName: string) => {
      const url = URL.createObjectURL(blob);
      triggerDownload(url, fileName);
      onNotify(`${fileName} (${formatBytes(blob.size)})`, "success");
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
    },
    [onNotify]
  );

  const copyText = useCallback(
    async (text: string) => {
      try {
        await navigator.clipboard.writeText(text);
        setCopiedFlag(true);
        onNotify("Copied to clipboard.", "success");
        window.setTimeout(() => setCopiedFlag(false), 1600);
      } catch {
        onNotify("Clipboard unavailable.", "error");
      }
    },
    [onNotify]
  );

  // 1. Word / TXT / RTF / Converter / Counter states
  const [docTitle, setDocTitle] = useState("Untitled Document");
  const [docText, setDocText] = useState(
    "# Project Summary\n\nWrite or paste your document content here. Export cleanly to DOCX, PDF, HTML, RTF, or TXT directly inside your browser.\n\n- Zero server uploads\n- Crisp deterministic formatting\n- Instant local download"
  );
  const [convertTarget, setConvertTarget] = useState<DocConvertTarget>("pdf");
  const [mergeList, setMergeList] = useState<Array<{ id: string; name: string; content: string }>>([]);
  const [mergeTarget, setMergeTarget] = useState<DocConvertTarget>("pdf");

  // 2. Markdown & HTML live sandboxed preview states
  const [mdText, setMdText] = useState(DEFAULT_MARKDOWN);
  const [mdPreviewHtml, setMdPreviewHtml] = useState<string>("");
  const [htmlCode, setHtmlCode] = useState(DEFAULT_HTML);

  useEffect(() => {
    if (activeOfficeTool !== "markdown-editor") return;
    let active = true;
    renderMarkdownToHtml(mdText).then((rendered) => {
      if (active) setMdPreviewHtml(wrapDocumentHtml("Markdown Preview", rendered));
    });
    return () => {
      active = false;
    };
  }, [activeOfficeTool, mdText]);

  // 3. Spreadsheet grid states
  const [sheetName, setSheetName] = useState("Sheet1");
  const [grid, setGrid] = useState<string[][]>(DEFAULT_GRID);
  const [selectedCell, setSelectedCell] = useState<{ r: number; c: number }>({ r: 4, c: 3 });
  const evaluatedGrid = useMemo(() => computeEvaluatedGrid(grid), [grid]);

  // 4. PowerPoint deck states
  const [deckTitle, setDeckTitle] = useState("Presentation Deck");
  const [slides, setSlides] = useState<PptxSlideInput[]>(DEFAULT_SLIDES);

  // 5. Data & Format states
  const [csvRaw, setCsvRaw] = useState(DEFAULT_CSV);
  const [csvSearch, setCsvSearch] = useState("");
  const [csvSortCol, setCsvSortCol] = useState<number | null>(null);
  const [csvSortAsc, setCsvSortAsc] = useState(true);
  const [jsonRaw, setJsonRaw] = useState(DEFAULT_JSON);
  const [xmlRaw, setXmlRaw] = useState(DEFAULT_XML);

  // 6. Diff & Page Counter states
  const [diffA, setDiffA] = useState("Line 1: Welcome to NagaFile\nLine 2: Local client-side processing\nLine 3: Version 1.0");
  const [diffB, setDiffB] = useState("Line 1: Welcome to NagaFile\nLine 2: Deterministic zero-AI processing\nLine 3: Version 1.0\nLine 4: Added Office Suite");
  const [pageCheckResult, setPageCheckResult] = useState<{
    fileName: string;
    pages: number;
    exact: boolean;
    note: string;
  } | null>(null);

  // 7. Formatter & Lorem states
  const [fmtTrim, setFmtTrim] = useState(true);
  const [fmtCollapseBlank, setFmtCollapseBlank] = useState(true);
  const [fmtDedupe, setFmtDedupe] = useState(false);
  const [fmtSort, setFmtSort] = useState<"none" | "asc" | "desc">("none");
  const [fmtNumberLines, setFmtNumberLines] = useState(false);
  const [loremMode, setLoremMode] = useState<"paragraphs" | "sentences" | "words">("paragraphs");
  const [loremCount, setLoremCount] = useState(3);
  const [loremOut, setLoremOut] = useState(() => generateLoremIpsum("paragraphs", 3));

  // 8. Business & Career template states
  const [biz, setBiz] = useState<BusinessDocPayload>({
    kind: "invoice-generator",
    fullName: "Amina Juma",
    orgName: "Naga Studio Ltd.",
    email: "hello@example.com",
    phone: "+255 700 000 000",
    address: "Dar es Salaam, Tanzania",
    recipientName: "David Ochieng",
    recipientOrg: "Horizon Press",
    docNumber: "INV-2026-014",
    date: new Date().toISOString().slice(0, 10),
    validUntil: "2027-01-15",
    paymentMethod: "Bank Transfer",
    currency: "USD",
    taxPct: 18,
    discount: 0,
    subject: "Certificate of Completion",
    summary:
      "Thank you for your business. For inquiries regarding this document, please reach out using the contact details above.",
    experience:
      "Senior Frontend Designer · Studio One (2022–Present)\nLed responsive web architecture, print automation, and multilingual UI delivery.\n\nJunior UI Developer · Civic Lab (2019–2022)\nBuilt lightweight client-side utilities and accessible form workflows.",
    education: "B.Sc. Computer Science · University of Dar es Salaam (2015–2019)",
    skills: "TypeScript, React, Next.js, Print Layout, Technical Writing, English & Kiswahili",
    signatureName: "Amina Juma",
    accentColor: "#0f172a",
    items: DEFAULT_ITEMS,
  });

  const fileUploadRef = useRef<HTMLInputElement | null>(null);
  const textStats = useMemo(() => computeTextStats(docText), [docText]);
  const diffResult = useMemo(() => diffTextLines(diffA, diffB), [diffA, diffB]);
  const csvRows = useMemo(() => parseCsvText(csvRaw), [csvRaw]);
  const jsonParsed = useMemo(() => {
    try {
      return { ok: true as const, value: JSON.parse(jsonRaw) };
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : "Invalid JSON" };
    }
  }, [jsonRaw]);
  const xmlStatus = useMemo(() => formatXmlText(xmlRaw, "pretty"), [xmlRaw]);

  const bizKind: BusinessDocPayload["kind"] =
    activeGroup === "business-docs"
      ? (activeOfficeTool as BusinessDocPayload["kind"])
      : biz.kind;
  const bizTotals = useMemo(() => calcDocTotals(biz.items, biz.taxPct, biz.discount), [biz.discount, biz.items, biz.taxPct]);

  const filteredCsvBody = useMemo(() => {
    const body = csvRows.slice(1);
    const q = csvSearch.trim().toLowerCase();
    const filtered = q
      ? body.filter((row) => row.some((cell) => cell.toLowerCase().includes(q)))
      : body;
    if (csvSortCol === null) return filtered;
    return [...filtered].sort((a, b) => {
      const va = a[csvSortCol] ?? "";
      const vb = b[csvSortCol] ?? "";
      const na = Number(va);
      const nb = Number(vb);
      const cmp =
        va !== "" && vb !== "" && Number.isFinite(na) && Number.isFinite(nb)
          ? na - nb
          : va.localeCompare(vb);
      return csvSortAsc ? cmp : -cmp;
    });
  }, [csvRows, csvSearch, csvSortAsc, csvSortCol]);

  const handleGenericFileUpload = useCallback(
    async (file: File | null | undefined) => {
      if (!file) return;
      onRunScan("upload", toolDef.scanTexts[locale], async () => {
        try {
          if (activeOfficeTool === "excel-editor" || activeOfficeTool === "excel-to-csv") {
            const parsed = await parseSpreadsheetFile(file);
            setSheetName(parsed.sheetName);
            setGrid(parsed.grid);
            if (activeOfficeTool === "excel-to-csv") {
              const csvBlob = exportGridToCsv(parsed.grid);
              setCsvRaw(await csvBlob.text());
            }
            onNotify(`Loaded ${file.name} (${parsed.grid.length} rows)`, "success");
          } else if (activeOfficeTool === "csv-viewer" || activeOfficeTool === "csv-to-excel") {
            const text = await file.text();
            setCsvRaw(text);
            setGrid(parseCsvText(text));
            onNotify(`Loaded ${file.name}`, "success");
          } else if (activeOfficeTool === "json-viewer" || activeOfficeTool === "json-formatter") {
            setJsonRaw(await file.text());
          } else if (activeOfficeTool === "xml-formatter") {
            setXmlRaw(await file.text());
          } else if (activeOfficeTool === "doc-page-counter") {
            const res = await countFilePages(file);
            setPageCheckResult({ fileName: file.name, ...res });
          } else if (activeOfficeTool === "doc-merger") {
            const content = await extractTextFromUploadedDoc(file);
            setMergeList((prev) => [
              ...prev,
              { id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, name: file.name, content },
            ]);
          } else if (activeOfficeTool === "markdown-editor") {
            setMdText(await file.text());
          } else if (activeOfficeTool === "html-editor") {
            setHtmlCode(await file.text());
          } else {
            const extracted = await extractTextFromUploadedDoc(file);
            setDocTitle(file.name.replace(/\.[^.]+$/, "") || "Document");
            setDocText(extracted);
            onNotify(`Loaded ${file.name}`, "success");
          }
        } catch (err) {
          onNotify(err instanceof Error ? err.message : "Could not read file.", "error");
        }
      });
    },
    [activeOfficeTool, locale, onNotify, onRunScan, toolDef.scanTexts]
  );

  const renderSpreadsheet = () => (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={sheetName}
            onChange={(e) => setSheetName(e.target.value)}
            className="w-36 rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-2.5 py-1.5 text-xs text-[var(--ink)]"
            placeholder="Sheet name"
          />
          <button
            type="button"
            onClick={() => fileUploadRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
          >
            <Upload className="h-3.5 w-3.5" />
            Import XLSX/CSV
          </button>
          <button
            type="button"
            onClick={() => setGrid((prev) => [...prev, Array(prev[0]?.length || 4).fill("")])}
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-2.5 py-1.5 text-xs text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
          >
            <Plus className="h-3.5 w-3.5" />
            Row
          </button>
          <button
            type="button"
            onClick={() => setGrid((prev) => prev.map((row) => [...row, ""]))}
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-2.5 py-1.5 text-xs text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
          >
            <Plus className="h-3.5 w-3.5" />
            Column
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              onRunScan("download", toolDef.scanTexts[locale], () => {
                deliverBlob(exportGridToCsv(grid), `${sheetName || "sheet"}.csv`);
              })
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() =>
              onRunScan("download", toolDef.scanTexts[locale], async () => {
                const blob = await exportGridToXlsx(sheetName || "Sheet1", grid);
                deliverBlob(blob, `${sheetName || "sheet"}.xlsx`);
              })
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--ink)] bg-[var(--ink)] px-3 py-1.5 text-xs font-semibold text-[var(--canvas)] hover:opacity-90"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            Export XLSX
          </button>
        </div>
      </div>

      {/* Formula Bar */}
      <div className="flex items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 py-2 text-xs">
        <span className="font-mono font-semibold text-[var(--ink)]">
          {colIndexToLetter(selectedCell.c)}
          {selectedCell.r + 1}
        </span>
        <span className="text-[var(--ink-muted)]">fx</span>
        <input
          type="text"
          value={grid[selectedCell.r]?.[selectedCell.c] ?? ""}
          onChange={(e) => {
            const val = e.target.value;
            setGrid((prev) =>
              prev.map((row, ri) => (ri === selectedCell.r ? row.map((c, ci) => (ci === selectedCell.c ? val : c)) : row))
            );
          }}
          placeholder="Value or formula e.g. =SUM(D2:D4), =AVG(...), =B2*C2"
          className="flex-1 bg-transparent font-mono text-xs text-[var(--ink)] outline-none"
        />
        <span className="hidden text-[11px] text-[var(--ink-muted)] sm:inline">
          = {evaluateSheetCell(grid[selectedCell.r]?.[selectedCell.c] ?? "", grid)}
        </span>
      </div>

      {/* Grid Table */}
      <div className="overflow-x-auto rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)]">
        <table className="w-full border-collapse text-xs">
          <thead>
            <tr className="bg-[var(--surface-subtle)] text-[var(--ink-muted)]">
              <th className="w-10 border-b border-r border-[var(--border-hairline)] py-1.5 font-mono font-medium">#</th>
              {(grid[0] || []).map((_, ci) => (
                <th key={ci} className="min-w-[110px] border-b border-r border-[var(--border-hairline)] py-1.5 font-mono font-medium">
                  {colIndexToLetter(ci)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {grid.map((row, ri) => (
              <tr key={ri}>
                <td className="border-b border-r border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-center font-mono text-[11px] text-[var(--ink-muted)]">
                  {ri + 1}
                </td>
                {row.map((cell, ci) => {
                  const isSel = selectedCell.r === ri && selectedCell.c === ci;
                  const display = isSel ? cell : evaluatedGrid[ri]?.[ci] ?? "";
                  const isFormula = cell.trim().startsWith("=");
                  return (
                    <td
                      key={ci}
                      className={`border-b border-r border-[var(--border-hairline)] p-0 ${
                        isSel ? "ring-2 ring-inset ring-[var(--ink)]" : ""
                      }`}
                    >
                      <input
                        type="text"
                        value={display}
                        onFocus={() => setSelectedCell({ r: ri, c: ci })}
                        onChange={(e) => {
                          const val = e.target.value;
                          setGrid((prev) =>
                            prev.map((r, rIdx) => (rIdx === ri ? r.map((c, cIdx) => (cIdx === ci ? val : c)) : r))
                          );
                        }}
                        className={`w-full bg-transparent px-2 py-1.5 text-xs outline-none ${
                          isFormula && !isSel ? "font-mono font-medium text-emerald-700 dark:text-emerald-300" : "text-[var(--ink)]"
                        }`}
                      />
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-[11px] text-[var(--ink-muted)]">
        Supported deterministic formulas: <code>=SUM(A1:A5)</code>, <code>=AVG(...)</code>, <code>=MIN(...)</code>,{" "}
        <code>=MAX(...)</code>, <code>=COUNT(...)</code>, and arithmetic like <code>=B2*C2</code> (zero eval).
      </p>
    </div>
  );

  const renderPptxEditor = () => (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <input
          type="text"
          value={deckTitle}
          onChange={(e) => setDeckTitle(e.target.value)}
          className="min-w-[200px] rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-3 py-1.5 text-sm font-medium text-[var(--ink)]"
        />
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() =>
              setSlides((prev) => [
                ...prev,
                { id: `slide-${Date.now()}`, title: `Slide ${prev.length + 1}`, bullets: "Add your key point here" },
              ])
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Slide
          </button>
          <button
            type="button"
            onClick={() =>
              onRunScan("download", toolDef.scanTexts[locale], async () => {
                const blob = await exportSlidesToPdf(slides);
                deliverBlob(blob, `${deckTitle || "presentation"}.pdf`);
              })
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
          >
            <Download className="h-3.5 w-3.5" />
            Export PDF
          </button>
          <button
            type="button"
            onClick={() =>
              onRunScan("download", toolDef.scanTexts[locale], async () => {
                const blob = await buildEditablePptxDeck(slides, deckTitle);
                deliverBlob(blob, `${deckTitle || "presentation"}.pptx`);
              })
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--ink)] bg-[var(--ink)] px-3 py-1.5 text-xs font-semibold text-[var(--canvas)] hover:opacity-90"
          >
            <Download className="h-3.5 w-3.5" />
            Export PPTX
          </button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {slides.map((slide, idx) => (
          <div key={slide.id} className="space-y-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-muted)]">
                Slide {idx + 1} / {slides.length}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() =>
                    setSlides((prev) => {
                      const next = [...prev];
                      [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                      return next;
                    })
                  }
                  className="rounded border border-[var(--border-hairline)] p-1 text-[var(--ink-secondary)] disabled:opacity-35"
                >
                  <ArrowUp className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  disabled={idx === slides.length - 1}
                  onClick={() =>
                    setSlides((prev) => {
                      const next = [...prev];
                      [next[idx], next[idx + 1]] = [next[idx + 1], next[idx]];
                      return next;
                    })
                  }
                  className="rounded border border-[var(--border-hairline)] p-1 text-[var(--ink-secondary)] disabled:opacity-35"
                >
                  <ArrowDown className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  disabled={slides.length <= 1}
                  onClick={() => setSlides((prev) => prev.filter((s) => s.id !== slide.id))}
                  className="rounded border border-[var(--border-hairline)] p-1 text-[var(--ink-secondary)] hover:text-red-500 disabled:opacity-35"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            </div>

            <input
              type="text"
              value={slide.title}
              onChange={(e) =>
                setSlides((prev) => prev.map((s) => (s.id === slide.id ? { ...s, title: e.target.value } : s)))
              }
              placeholder="Slide title"
              className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-3 py-1.5 text-sm font-semibold text-[var(--ink)]"
            />
            <textarea
              rows={4}
              value={slide.bullets}
              onChange={(e) =>
                setSlides((prev) => prev.map((s) => (s.id === slide.id ? { ...s, bullets: e.target.value } : s)))
              }
              placeholder="One bullet point per line..."
              className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-3 py-2 text-xs leading-relaxed text-[var(--ink)]"
            />

            {/* Mini 16:9 Slide Preview */}
            <div className="aspect-video rounded-lg border border-[var(--border-strong)] bg-white p-4 text-slate-900 shadow-inner">
              <div className="h-1 w-10 rounded-full bg-slate-900" />
              <p className="mt-2 truncate text-sm font-bold">{slide.title || `Slide ${idx + 1}`}</p>
              <ul className="mt-2 space-y-1 text-[10px] text-slate-600">
                {slide.bullets
                  .split(/\r?\n/)
                  .map((l) => l.trim())
                  .filter(Boolean)
                  .slice(0, 4)
                  .map((line, li) => (
                    <li key={li} className="truncate">
                      • {line.replace(/^[-•*]\s*/, "")}
                    </li>
                  ))}
              </ul>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const renderBusinessDocBuilder = () => {
    const isLineItemDoc =
      bizKind === "invoice-generator" ||
      bizKind === "receipt-generator" ||
      bizKind === "quotation-generator";
    const isCert = bizKind === "certificate-generator";
    const isResume = bizKind === "resume-maker";

    return (
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        {/* Form */}
        <div className="space-y-4 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-[11px]">
              <span className="text-[var(--ink-muted)]">Your Name / Signatory</span>
              <input
                type="text"
                value={biz.fullName}
                onChange={(e) => setBiz((p) => ({ ...p, fullName: e.target.value, signatureName: e.target.value }))}
                className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-2.5 py-1.5 text-xs text-[var(--ink)]"
              />
            </label>
            <label className="space-y-1 text-[11px]">
              <span className="text-[var(--ink-muted)]">Organization / Company</span>
              <input
                type="text"
                value={biz.orgName}
                onChange={(e) => setBiz((p) => ({ ...p, orgName: e.target.value }))}
                className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-2.5 py-1.5 text-xs text-[var(--ink)]"
              />
            </label>
            <label className="space-y-1 text-[11px]">
              <span className="text-[var(--ink-muted)]">Email</span>
              <input
                type="text"
                value={biz.email}
                onChange={(e) => setBiz((p) => ({ ...p, email: e.target.value }))}
                className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-2.5 py-1.5 text-xs text-[var(--ink)]"
              />
            </label>
            <label className="space-y-1 text-[11px]">
              <span className="text-[var(--ink-muted)]">Phone</span>
              <input
                type="text"
                value={biz.phone}
                onChange={(e) => setBiz((p) => ({ ...p, phone: e.target.value }))}
                className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-2.5 py-1.5 text-xs text-[var(--ink)]"
              />
            </label>

            {!isResume && (
              <>
                <label className="space-y-1 text-[11px]">
                  <span className="text-[var(--ink-muted)]">Recipient / Client Name</span>
                  <input
                    type="text"
                    value={biz.recipientName}
                    onChange={(e) => setBiz((p) => ({ ...p, recipientName: e.target.value }))}
                    className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-2.5 py-1.5 text-xs text-[var(--ink)]"
                  />
                </label>
                <label className="space-y-1 text-[11px]">
                  <span className="text-[var(--ink-muted)]">Recipient Org</span>
                  <input
                    type="text"
                    value={biz.recipientOrg}
                    onChange={(e) => setBiz((p) => ({ ...p, recipientOrg: e.target.value }))}
                    className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-2.5 py-1.5 text-xs text-[var(--ink)]"
                  />
                </label>
              </>
            )}

            <label className="space-y-1 text-[11px]">
              <span className="text-[var(--ink-muted)]">Date</span>
              <input
                type="date"
                value={biz.date}
                onChange={(e) => setBiz((p) => ({ ...p, date: e.target.value }))}
                className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-2.5 py-1.5 text-xs text-[var(--ink)]"
              />
            </label>
            <label className="space-y-1 text-[11px]">
              <span className="text-[var(--ink-muted)]">{isResume ? "Location" : "Document #"}</span>
              <input
                type="text"
                value={isResume ? biz.address : biz.docNumber}
                onChange={(e) =>
                  setBiz((p) => (isResume ? { ...p, address: e.target.value } : { ...p, docNumber: e.target.value }))
                }
                className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-2.5 py-1.5 text-xs text-[var(--ink)]"
              />
            </label>
          </div>

          {!isLineItemDoc && !isResume && (
            <label className="block space-y-1 text-[11px]">
              <span className="text-[var(--ink-muted)]">{isCert ? "Certificate Title" : "Subject"}</span>
              <input
                type="text"
                value={biz.subject}
                onChange={(e) => setBiz((p) => ({ ...p, subject: e.target.value }))}
                className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-2.5 py-1.5 text-xs text-[var(--ink)]"
              />
            </label>
          )}

          {isResume ? (
            <div className="space-y-3">
              <label className="block space-y-1 text-[11px]">
                <span className="text-[var(--ink-muted)]">Professional Summary</span>
                <textarea
                  rows={2}
                  value={biz.summary}
                  onChange={(e) => setBiz((p) => ({ ...p, summary: e.target.value }))}
                  className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-2.5 py-1.5 text-xs text-[var(--ink)]"
                />
              </label>
              <label className="block space-y-1 text-[11px]">
                <span className="text-[var(--ink-muted)]">Work Experience</span>
                <textarea
                  rows={4}
                  value={biz.experience}
                  onChange={(e) => setBiz((p) => ({ ...p, experience: e.target.value }))}
                  className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-2.5 py-1.5 text-xs text-[var(--ink)]"
                />
              </label>
              <label className="block space-y-1 text-[11px]">
                <span className="text-[var(--ink-muted)]">Education</span>
                <textarea
                  rows={2}
                  value={biz.education}
                  onChange={(e) => setBiz((p) => ({ ...p, education: e.target.value }))}
                  className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-2.5 py-1.5 text-xs text-[var(--ink)]"
                />
              </label>
              <label className="block space-y-1 text-[11px]">
                <span className="text-[var(--ink-muted)]">Skills & Languages</span>
                <input
                  type="text"
                  value={biz.skills}
                  onChange={(e) => setBiz((p) => ({ ...p, skills: e.target.value }))}
                  className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-2.5 py-1.5 text-xs text-[var(--ink)]"
                />
              </label>
            </div>
          ) : isLineItemDoc ? (
            <div className="space-y-3 border-t border-[var(--border-hairline)] pt-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[var(--ink)]">Line Items</span>
                <button
                  type="button"
                  onClick={() =>
                    setBiz((p) => ({
                      ...p,
                      items: [...p.items, { id: `it-${Date.now()}`, description: "Service / Item", qty: 1, unitPrice: 0 }],
                    }))
                  }
                  className="inline-flex items-center gap-1 rounded border border-[var(--border-hairline)] px-2 py-1 text-[11px] font-medium text-[var(--ink)]"
                >
                  <Plus className="h-3 w-3" /> Add Item
                </button>
              </div>
              <div className="space-y-2">
                {biz.items.map((item) => (
                  <div key={item.id} className="grid grid-cols-[1fr_60px_84px_28px] items-center gap-1.5">
                    <input
                      type="text"
                      value={item.description}
                      onChange={(e) =>
                        setBiz((p) => ({
                          ...p,
                          items: p.items.map((it) => (it.id === item.id ? { ...it, description: e.target.value } : it)),
                        }))
                      }
                      className="rounded border border-[var(--border-hairline)] bg-[var(--canvas)] px-2 py-1 text-xs text-[var(--ink)]"
                    />
                    <input
                      type="number"
                      value={item.qty}
                      onChange={(e) =>
                        setBiz((p) => ({
                          ...p,
                          items: p.items.map((it) => (it.id === item.id ? { ...it, qty: Number(e.target.value) || 0 } : it)),
                        }))
                      }
                      className="rounded border border-[var(--border-hairline)] bg-[var(--canvas)] px-2 py-1 text-xs text-[var(--ink)]"
                    />
                    <input
                      type="number"
                      value={item.unitPrice}
                      onChange={(e) =>
                        setBiz((p) => ({
                          ...p,
                          items: p.items.map((it) => (it.id === item.id ? { ...it, unitPrice: Number(e.target.value) || 0 } : it)),
                        }))
                      }
                      className="rounded border border-[var(--border-hairline)] bg-[var(--canvas)] px-2 py-1 text-xs text-[var(--ink)]"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setBiz((p) => ({ ...p, items: p.items.filter((it) => it.id !== item.id) }))
                      }
                      className="p-1 text-[var(--ink-muted)] hover:text-red-500"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-3 gap-2">
                <label className="space-y-1 text-[11px]">
                  <span className="text-[var(--ink-muted)]">Currency</span>
                  <select
                    value={biz.currency}
                    onChange={(e) => setBiz((p) => ({ ...p, currency: e.target.value }))}
                    className="w-full rounded border border-[var(--border-hairline)] bg-[var(--canvas)] px-2 py-1 text-xs text-[var(--ink)]"
                  >
                    <option value="USD">USD</option>
                    <option value="TZS">TZS</option>
                    <option value="KES">KES</option>
                    <option value="EUR">EUR</option>
                    <option value="GBP">GBP</option>
                  </select>
                </label>
                <label className="space-y-1 text-[11px]">
                  <span className="text-[var(--ink-muted)]">Tax (%)</span>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={biz.taxPct}
                    onChange={(e) => setBiz((p) => ({ ...p, taxPct: Number(e.target.value) || 0 }))}
                    className="w-full rounded border border-[var(--border-hairline)] bg-[var(--canvas)] px-2 py-1 text-xs text-[var(--ink)]"
                  />
                </label>
                <label className="space-y-1 text-[11px]">
                  <span className="text-[var(--ink-muted)]">Discount</span>
                  <input
                    type="number"
                    min={0}
                    value={biz.discount}
                    onChange={(e) => setBiz((p) => ({ ...p, discount: Number(e.target.value) || 0 }))}
                    className="w-full rounded border border-[var(--border-hairline)] bg-[var(--canvas)] px-2 py-1 text-xs text-[var(--ink)]"
                  />
                </label>
              </div>
              {bizKind === "receipt-generator" && (
                <label className="block space-y-1 text-[11px]">
                  <span className="text-[var(--ink-muted)]">Payment Method</span>
                  <input
                    type="text"
                    value={biz.paymentMethod}
                    onChange={(e) => setBiz((p) => ({ ...p, paymentMethod: e.target.value }))}
                    className="w-full rounded border border-[var(--border-hairline)] bg-[var(--canvas)] px-2 py-1 text-xs text-[var(--ink)]"
                  />
                </label>
              )}
              <label className="block space-y-1 text-[11px]">
                <span className="text-[var(--ink-muted)]">Notes / Terms</span>
                <textarea
                  rows={2}
                  value={biz.summary}
                  onChange={(e) => setBiz((p) => ({ ...p, summary: e.target.value }))}
                  className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-2.5 py-1.5 text-xs text-[var(--ink)]"
                />
              </label>
            </div>
          ) : (
            <label className="block space-y-1 text-[11px]">
              <span className="text-[var(--ink-muted)]">{isCert ? "Award Description" : "Letter Body"}</span>
              <textarea
                rows={7}
                value={biz.summary}
                onChange={(e) => setBiz((p) => ({ ...p, summary: e.target.value }))}
                className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-2.5 py-2 text-xs leading-relaxed text-[var(--ink)]"
              />
            </label>
          )}

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={() =>
                onRunScan("download", toolDef.scanTexts[locale], async () => {
                  const blob = await exportBusinessDocPdf({ ...biz, kind: bizKind });
                  deliverBlob(blob, `${bizKind}-${biz.docNumber || "doc"}.pdf`);
                })
              }
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[var(--ink)] bg-[var(--ink)] px-4 py-2.5 text-xs font-semibold text-[var(--canvas)] hover:opacity-90"
            >
              <Download className="h-3.5 w-3.5" />
              Export PDF
            </button>
            {isCert && (
              <button
                type="button"
                onClick={() =>
                  onRunScan("download", toolDef.scanTexts[locale], async () => {
                    const blob = await exportCertificatePng({ ...biz, kind: bizKind });
                    deliverBlob(blob, `certificate-${biz.recipientName || "award"}.png`);
                  })
                }
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-4 py-2.5 text-xs font-semibold text-[var(--ink)] hover:border-[var(--ink)]"
              >
                <Download className="h-3.5 w-3.5" />
                Export PNG
              </button>
            )}
          </div>
        </div>

        {/* Live Editorial Preview */}
        <div className="rounded-2xl border border-[var(--border-strong)] bg-white p-6 text-slate-900 shadow-sm">
          {isCert ? (
            <div className="flex min-h-[340px] flex-col items-center justify-between border-4 border-double border-slate-900 bg-[#fcfbf8] p-6 text-center">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-500">
                {biz.orgName || "ORGANIZATION"}
              </p>
              <div>
                <h3 className="font-serif text-2xl font-bold text-slate-900">{biz.subject || "Certificate"}</h3>
                <p className="mt-2 text-xs text-slate-500">This certificate is proudly presented to</p>
                <p className="mt-3 border-b border-slate-900 px-6 pb-1 font-serif text-xl italic text-slate-900">
                  {biz.recipientName || biz.fullName}
                </p>
                <p className="mx-auto mt-3 max-w-sm text-xs leading-relaxed text-slate-600">{biz.summary}</p>
              </div>
              <div className="flex w-full justify-between px-4 text-[11px] text-slate-700">
                <div className="border-t border-slate-400 px-4 pt-1">{biz.signatureName || biz.fullName}</div>
                <div className="border-t border-slate-400 px-4 pt-1">{biz.date}</div>
              </div>
            </div>
          ) : isResume ? (
            <div className="space-y-4">
              <div className="border-b border-slate-200 pb-3">
                <h3 className="text-xl font-bold tracking-tight">{biz.fullName || "Your Name"}</h3>
                <p className="text-[11px] text-slate-500">
                  {[biz.email, biz.phone, biz.address].filter(Boolean).join(" · ")}
                </p>
              </div>
              <div>
                <h4 className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">Summary</h4>
                <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed text-slate-700">{biz.summary}</p>
              </div>
              <div>
                <h4 className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">Experience</h4>
                <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed text-slate-700">{biz.experience}</p>
              </div>
              <div>
                <h4 className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">Education</h4>
                <p className="mt-1 whitespace-pre-wrap text-xs text-slate-700">{biz.education}</p>
              </div>
              <div>
                <h4 className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">Skills</h4>
                <p className="mt-1 text-xs text-slate-700">{biz.skills}</p>
              </div>
            </div>
          ) : isLineItemDoc ? (
            <div className="space-y-4">
              <div className="flex items-start justify-between border-b border-slate-200 pb-3">
                <div>
                  <h3 className="text-lg font-bold tracking-tight">
                    {bizKind === "receipt-generator"
                      ? "PAYMENT RECEIPT"
                      : bizKind === "quotation-generator"
                        ? "QUOTATION"
                        : "INVOICE"}
                  </h3>
                  <p className="font-mono text-[11px] text-slate-500">#{biz.docNumber}</p>
                </div>
                <div className="text-right text-[11px] text-slate-600">
                  <p className="font-semibold text-slate-900">{biz.orgName || biz.fullName}</p>
                  <p>{biz.email}</p>
                  <p>{biz.phone}</p>
                </div>
              </div>
              <div className="flex justify-between text-xs">
                <div>
                  <p className="text-[10px] font-semibold uppercase text-slate-400">
                    {bizKind === "receipt-generator" ? "Received From" : "Bill To"}
                  </p>
                  <p className="font-semibold">{biz.recipientName}</p>
                  <p className="text-slate-600">{biz.recipientOrg}</p>
                </div>
                <div className="text-right text-slate-600">
                  <p>Date: {biz.date}</p>
                  {bizKind === "receipt-generator" && <p>Method: {biz.paymentMethod}</p>}
                </div>
              </div>
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-y border-slate-200 bg-slate-50 text-[10px] uppercase text-slate-500">
                    <th className="py-1.5 text-left">Description</th>
                    <th className="py-1.5 text-right">Qty</th>
                    <th className="py-1.5 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {biz.items.map((it) => (
                    <tr key={it.id}>
                      <td className="py-1.5">{it.description}</td>
                      <td className="py-1.5 text-right">{it.qty}</td>
                      <td className="py-1.5 text-right font-mono">
                        {biz.currency} {((Number(it.qty) || 0) * (Number(it.unitPrice) || 0)).toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="ml-auto max-w-[200px] space-y-1 text-right text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span className="font-mono">
                    {biz.currency} {bizTotals.subtotal.toFixed(2)}
                  </span>
                </div>
                {biz.taxPct > 0 && (
                  <div className="flex justify-between text-slate-600">
                    <span>Tax ({biz.taxPct}%)</span>
                    <span className="font-mono">
                      {biz.currency} {bizTotals.tax.toFixed(2)}
                    </span>
                  </div>
                )}
                {bizTotals.discount > 0 && (
                  <div className="flex justify-between text-slate-600">
                    <span>Discount</span>
                    <span className="font-mono">
                      -{biz.currency} {bizTotals.discount.toFixed(2)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between border-t border-slate-900 pt-1.5 text-sm font-bold">
                  <span>Total</span>
                  <span className="font-mono">
                    {biz.currency} {bizTotals.total.toFixed(2)}
                  </span>
                </div>
              </div>
              {biz.summary && <p className="border-t border-slate-100 pt-3 text-[11px] text-slate-500">{biz.summary}</p>}
            </div>
          ) : (
            <div className="space-y-4 text-xs leading-relaxed">
              <div className="border-b border-slate-200 pb-3">
                <p className="text-sm font-bold">{biz.orgName || biz.fullName}</p>
                <p className="text-[11px] text-slate-500">
                  {[biz.address, biz.email, biz.phone].filter(Boolean).join(" · ")}
                </p>
              </div>
              <p className="text-slate-600">{biz.date}</p>
              <div>
                <p className="font-semibold">{biz.recipientName}</p>
                <p className="text-slate-600">{biz.recipientOrg}</p>
              </div>
              <p className="font-semibold">Subject: {biz.subject}</p>
              <p className="whitespace-pre-wrap text-slate-700">{biz.summary}</p>
              <div className="pt-4">
                <p>Sincerely,</p>
                <p className="mt-4 font-semibold">{biz.signatureName || biz.fullName}</p>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <section className="space-y-6">
      {/* Hidden multi-purpose file picker */}
      <input
        ref={fileUploadRef}
        type="file"
        accept=".txt,.md,.html,.htm,.rtf,.docx,.pdf,.csv,.tsv,.xlsx,.xls,.json,.xml"
        className="hidden"
        onChange={(e) => {
          handleGenericFileUpload(e.target.files?.[0]);
          e.target.value = "";
        }}
      />

      {/* Header */}
      <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-muted)]">
            {header.eyebrow}
          </p>
          <h2 className="mt-1 font-display text-2xl font-semibold tracking-tight text-[var(--ink)] sm:text-3xl">
            {header.heading}
          </h2>
        </div>
        <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 py-1 text-[11px] font-medium text-[var(--ink-secondary)]">
          <ShieldCheck className="h-3.5 w-3.5" />
          {header.badge}
        </span>
      </div>

      {/* Wrapped Sub-group Tabs (NO horizontal scrolling) */}
      <div className="space-y-2.5 border-y border-[var(--border-hairline)] py-3">
        <div className="grid grid-cols-2 gap-1.5 sm:flex sm:flex-wrap">
          {OFFICE_GROUPS.map((group) => {
            const active = group.id === activeGroup;
            const count = getOfficeToolsByGroup(group.id).length;
            return (
              <button
                key={group.id}
                type="button"
                onClick={() => {
                  const first = getOfficeToolsByGroup(group.id)[0];
                  if (first) onSelectOfficeTool(first.id);
                }}
                className={`whitespace-nowrap rounded-lg border px-3 py-1.5 text-left text-xs font-medium transition-colors sm:text-center ${
                  active
                    ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]"
                    : "border-[var(--border-hairline)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink)]"
                }`}
              >
                {group.labels[locale]} ({count})
              </button>
            );
          })}
        </div>

        {/* Wrapped Tool Buttons */}
        <div className="grid grid-cols-2 gap-1.5 sm:flex sm:flex-wrap">
          {groupTools.map((item) => {
            const active = item.id === activeOfficeTool;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectOfficeTool(item.id)}
                className={`whitespace-nowrap rounded-md border px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
                  active
                    ? "border-[var(--border-strong)] bg-[var(--surface-subtle)] text-[var(--ink)] ring-1 ring-[var(--ink)]"
                    : "border-[var(--border-hairline)] bg-transparent text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]"
                }`}
              >
                {item.labels[locale]}
              </button>
            );
          })}
        </div>

        <p className="text-xs text-[var(--ink-muted)]">{toolDef.summaries[locale]}</p>
      </div>

      {/* TOOL BODY */}
      {activeOfficeTool === "excel-editor" ? (
        renderSpreadsheet()
      ) : activeOfficeTool === "pptx-editor" ? (
        renderPptxEditor()
      ) : activeGroup === "business-docs" ? (
        renderBusinessDocBuilder()
      ) : activeOfficeTool === "markdown-editor" ? (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => fileUploadRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--ink)]"
            >
              <Upload className="h-3.5 w-3.5" /> Open .md
            </button>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => deliverBlob(new Blob([mdText], { type: "text/markdown" }), "notes.md")}
                className="rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--ink)]"
              >
                Export .md
              </button>
              <button
                type="button"
                onClick={async () => {
                  const html = await renderMarkdownToHtml(mdText);
                  deliverBlob(new Blob([wrapDocumentHtml("Notes", html)], { type: "text/html" }), "notes.html");
                }}
                className="rounded-lg border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--ink)]"
              >
                Export .html
              </button>
              <button
                type="button"
                onClick={() =>
                  onRunScan("download", toolDef.scanTexts[locale], async () => {
                    const blob = await exportTextToPdf("Markdown Document", mdText);
                    deliverBlob(blob, "notes.pdf");
                  })
                }
                className="rounded-lg border border-[var(--ink)] bg-[var(--ink)] px-3 py-1.5 text-xs font-semibold text-[var(--canvas)]"
              >
                Export .pdf
              </button>
            </div>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <textarea
              rows={16}
              value={mdText}
              onChange={(e) => setMdText(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--canvas)] p-3 font-mono text-xs leading-relaxed text-[var(--ink)]"
            />
            <iframe
              sandbox=""
              title="Sandboxed Markdown Preview"
              srcDoc={mdPreviewHtml}
              className="min-h-[340px] w-full rounded-xl border border-[var(--border-strong)] bg-white"
            />
          </div>
        </div>
      ) : activeOfficeTool === "html-editor" ? (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => fileUploadRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--ink)]"
            >
              <Upload className="h-3.5 w-3.5" /> Open .html
            </button>
            <button
              type="button"
              onClick={() => deliverBlob(new Blob([htmlCode], { type: "text/html;charset=utf-8" }), "page.html")}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--ink)] bg-[var(--ink)] px-3 py-1.5 text-xs font-semibold text-[var(--canvas)]"
            >
              <Download className="h-3.5 w-3.5" /> Export .html
            </button>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <textarea
              rows={16}
              value={htmlCode}
              onChange={(e) => setHtmlCode(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--canvas)] p-3 font-mono text-xs leading-relaxed text-[var(--ink)]"
            />
            <iframe
              sandbox=""
              title="Sandboxed HTML Preview"
              srcDoc={htmlCode}
              className="min-h-[340px] w-full rounded-xl border border-[var(--border-strong)] bg-white"
            />
          </div>
        </div>
      ) : activeOfficeTool === "csv-viewer" ||
        activeOfficeTool === "csv-to-excel" ||
        activeOfficeTool === "excel-to-csv" ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => fileUploadRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--ink)]"
              >
                <Upload className="h-3.5 w-3.5" />
                {activeOfficeTool === "excel-to-csv" ? "Upload XLSX / XLS" : "Upload CSV"}
              </button>
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-[var(--ink-muted)]" />
                <input
                  type="text"
                  value={csvSearch}
                  onChange={(e) => setCsvSearch(e.target.value)}
                  placeholder="Filter rows..."
                  className="rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] py-1.5 pl-8 pr-3 text-xs text-[var(--ink)]"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() =>
                  onRunScan("download", toolDef.scanTexts[locale], () => {
                    deliverBlob(new Blob(["\uFEFF" + csvRaw], { type: "text/csv;charset=utf-8" }), "data.csv");
                  })
                }
                className="rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--ink)]"
              >
                Export CSV
              </button>
              <button
                type="button"
                onClick={() =>
                  onRunScan("download", toolDef.scanTexts[locale], async () => {
                    const blob = await exportGridToXlsx("Data", parseCsvText(csvRaw));
                    deliverBlob(blob, "data.xlsx");
                  })
                }
                className="rounded-lg border border-[var(--ink)] bg-[var(--ink)] px-3 py-1.5 text-xs font-semibold text-[var(--canvas)]"
              >
                Export XLSX
              </button>
            </div>
          </div>

          <textarea
            rows={5}
            value={csvRaw}
            onChange={(e) => setCsvRaw(e.target.value)}
            className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--canvas)] p-3 font-mono text-xs text-[var(--ink)]"
          />

          <div className="overflow-x-auto rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)]">
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="bg-[var(--surface-subtle)] text-left text-[var(--ink-secondary)]">
                  {(csvRows[0] || []).map((col, ci) => (
                    <th key={ci} className="border-b border-[var(--border-hairline)] px-3 py-2 font-semibold">
                      <button
                        type="button"
                        onClick={() => {
                          if (csvSortCol === ci) setCsvSortAsc((a) => !a);
                          else {
                            setCsvSortCol(ci);
                            setCsvSortAsc(true);
                          }
                        }}
                        className="inline-flex items-center gap-1 hover:text-[var(--ink)]"
                      >
                        {col || `Col ${ci + 1}`}
                        {csvSortCol === ci ? (csvSortAsc ? "↑" : "↓") : ""}
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {filteredCsvBody.slice(0, 120).map((row, ri) => (
                  <tr key={ri}>
                    {(csvRows[0] || []).map((_, ci) => (
                      <td key={ci} className="px-3 py-2 text-[var(--ink)]">
                        {row[ci] ?? ""}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : activeOfficeTool === "json-viewer" || activeOfficeTool === "json-formatter" ? (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => fileUploadRef.current?.click()}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-3 py-1.5 text-xs text-[var(--ink)]"
              >
                <Upload className="h-3.5 w-3.5" /> Open JSON
              </button>
              <button
                type="button"
                onClick={() => {
                  const res = formatJsonText(jsonRaw, "pretty2");
                  setJsonRaw(res.output);
                  onNotify(res.ok ? "Formatted (2 spaces)." : res.error || "Invalid JSON", res.ok ? "success" : "error");
                }}
                className="rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-3 py-1.5 text-xs text-[var(--ink)]"
              >
                Beautify (2sp)
              </button>
              <button
                type="button"
                onClick={() => {
                  const res = formatJsonText(jsonRaw, "pretty4");
                  setJsonRaw(res.output);
                  onNotify(res.ok ? "Formatted (4 spaces)." : res.error || "Invalid JSON", res.ok ? "success" : "error");
                }}
                className="rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-3 py-1.5 text-xs text-[var(--ink)]"
              >
                Beautify (4sp)
              </button>
              <button
                type="button"
                onClick={() => {
                  const res = formatJsonText(jsonRaw, "minify");
                  setJsonRaw(res.output);
                  onNotify(res.ok ? "Minified JSON." : res.error || "Invalid JSON", res.ok ? "success" : "error");
                }}
                className="rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-3 py-1.5 text-xs text-[var(--ink)]"
              >
                Minify
              </button>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => copyText(jsonRaw)}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] px-3 py-1.5 text-xs text-[var(--ink)]"
              >
                {copiedFlag ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />} Copy
              </button>
              <button
                type="button"
                onClick={() => deliverBlob(new Blob([jsonRaw], { type: "application/json" }), "data.json")}
                className="rounded-lg border border-[var(--ink)] bg-[var(--ink)] px-3 py-1.5 text-xs font-semibold text-[var(--canvas)]"
              >
                Download
              </button>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <textarea
              rows={15}
              value={jsonRaw}
              onChange={(e) => setJsonRaw(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--canvas)] p-3 font-mono text-xs text-[var(--ink)]"
            />
            <div className="max-h-[360px] overflow-auto rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] p-4">
              {jsonParsed.ok ? (
                <JsonNode value={jsonParsed.value} />
              ) : (
                <p className="font-mono text-xs text-red-500">Syntax Error: {jsonParsed.error}</p>
              )}
            </div>
          </div>
        </div>
      ) : activeOfficeTool === "xml-formatter" ? (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => fileUploadRef.current?.click()}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-3 py-1.5 text-xs text-[var(--ink)]"
              >
                <Upload className="h-3.5 w-3.5" /> Open XML
              </button>
              <button
                type="button"
                onClick={() => {
                  const res = formatXmlText(xmlRaw, "pretty");
                  setXmlRaw(res.output);
                  onNotify(res.ok ? "Formatted XML." : res.error || "Invalid XML", res.ok ? "success" : "error");
                }}
                className="rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-3 py-1.5 text-xs text-[var(--ink)]"
              >
                Pretty Print
              </button>
              <button
                type="button"
                onClick={() => {
                  const res = formatXmlText(xmlRaw, "minify");
                  setXmlRaw(res.output);
                  onNotify(res.ok ? "Minified XML." : res.error || "Invalid XML", res.ok ? "success" : "error");
                }}
                className="rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-3 py-1.5 text-xs text-[var(--ink)]"
              >
                Minify
              </button>
            </div>
            <button
              type="button"
              onClick={() => deliverBlob(new Blob([xmlRaw], { type: "application/xml" }), "data.xml")}
              className="rounded-lg border border-[var(--ink)] bg-[var(--ink)] px-3 py-1.5 text-xs font-semibold text-[var(--canvas)]"
            >
              Download XML
            </button>
          </div>
          <p className={`text-xs ${xmlStatus.ok ? "text-emerald-700 dark:text-emerald-300" : "text-red-500"}`}>
            {xmlStatus.ok ? "Valid XML structure" : `XML Error: ${xmlStatus.error}`}
          </p>
          <textarea
            rows={14}
            value={xmlRaw}
            onChange={(e) => setXmlRaw(e.target.value)}
            className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--canvas)] p-3 font-mono text-xs text-[var(--ink)]"
          />
        </div>
      ) : activeOfficeTool === "doc-comparison" ? (
        <div className="space-y-4">
          <div className="grid gap-3 md:grid-cols-2">
            <label className="space-y-1 text-[11px]">
              <span className="font-semibold text-[var(--ink-muted)]">Original Text (A)</span>
              <textarea
                rows={7}
                value={diffA}
                onChange={(e) => setDiffA(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--canvas)] p-3 font-mono text-xs text-[var(--ink)]"
              />
            </label>
            <label className="space-y-1 text-[11px]">
              <span className="font-semibold text-[var(--ink-muted)]">Revised Text (B)</span>
              <textarea
                rows={7}
                value={diffB}
                onChange={(e) => setDiffB(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--canvas)] p-3 font-mono text-xs text-[var(--ink)]"
              />
            </label>
          </div>

          <div className="flex flex-wrap gap-3 text-xs">
            <span className="rounded bg-emerald-500/15 px-2 py-0.5 font-medium text-emerald-700 dark:text-emerald-300">
              +{diffResult.added} added
            </span>
            <span className="rounded bg-red-500/15 px-2 py-0.5 font-medium text-red-700 dark:text-red-300">
              -{diffResult.removed} removed
            </span>
            <span className="rounded bg-amber-500/15 px-2 py-0.5 font-medium text-amber-700 dark:text-amber-300">
              ~{diffResult.changed} changed
            </span>
          </div>

          <div className="overflow-x-auto rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)]">
            <table className="w-full border-collapse font-mono text-[11px]">
              <tbody>
                {diffResult.rows.map((row, idx) => (
                  <tr
                    key={idx}
                    className={
                      row.status === "added"
                        ? "bg-emerald-500/10"
                        : row.status === "removed"
                          ? "bg-red-500/10"
                          : row.status === "changed"
                            ? "bg-amber-500/10"
                            : ""
                    }
                  >
                    <td className="w-8 border-b border-r border-[var(--border-hairline)] px-2 py-1 text-right text-[var(--ink-muted)]">
                      {row.lineA ?? ""}
                    </td>
                    <td className="w-1/2 border-b border-r border-[var(--border-hairline)] px-2 py-1 text-[var(--ink)]">
                      {row.textA}
                    </td>
                    <td className="w-8 border-b border-r border-[var(--border-hairline)] px-2 py-1 text-right text-[var(--ink-muted)]">
                      {row.lineB ?? ""}
                    </td>
                    <td className="w-1/2 border-b border-[var(--border-hairline)] px-2 py-1 text-[var(--ink)]">
                      {row.textB}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : activeOfficeTool === "doc-merger" ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => fileUploadRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-2 text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
            >
              <Upload className="h-3.5 w-3.5" /> Add TXT / MD / HTML / RTF / DOCX
            </button>
            <div className="flex items-center gap-2">
              <select
                value={mergeTarget}
                onChange={(e) => setMergeTarget(e.target.value as DocConvertTarget)}
                className="rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-2.5 py-1.5 text-xs text-[var(--ink)]"
              >
                <option value="pdf">PDF</option>
                <option value="docx">DOCX</option>
                <option value="txt">TXT</option>
                <option value="md">Markdown</option>
                <option value="html">HTML</option>
              </select>
              <button
                type="button"
                disabled={mergeList.length === 0}
                onClick={() =>
                  onRunScan("download", toolDef.scanTexts[locale], async () => {
                    const combined = mergeList.map((f) => `--- ${f.name} ---\n\n${f.content}`).join("\n\n");
                    const { blob, ext } = await convertDocumentContent("Merged Document", combined, mergeTarget);
                    deliverBlob(blob, `merged-documents.${ext}`);
                  })
                }
                className="rounded-lg border border-[var(--ink)] bg-[var(--ink)] px-3.5 py-1.5 text-xs font-semibold text-[var(--canvas)] disabled:opacity-40"
              >
                Merge & Export
              </button>
            </div>
          </div>

          {mergeList.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface)] p-8 text-center text-xs text-[var(--ink-muted)]">
              Add 2 or more text, Markdown, HTML, RTF, or DOCX files to combine them in order.
            </div>
          ) : (
            <div className="divide-y divide-[var(--border-hairline)] rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)]">
              {mergeList.map((item, idx) => (
                <div key={item.id} className="flex items-center justify-between gap-2 px-3 py-2 text-xs">
                  <div className="flex items-center gap-2 truncate">
                    <FileText className="h-4 w-4 shrink-0 text-[var(--ink-muted)]" />
                    <span className="truncate font-medium text-[var(--ink)]">{item.name}</span>
                    <span className="text-[11px] text-[var(--ink-muted)]">
                      ({item.content.length.toLocaleString()} chars)
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() =>
                        setMergeList((prev) => {
                          const next = [...prev];
                          [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                          return next;
                        })
                      }
                      className="rounded border border-[var(--border-hairline)] p-1 disabled:opacity-35"
                    >
                      <ArrowUp className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === mergeList.length - 1}
                      onClick={() =>
                        setMergeList((prev) => {
                          const next = [...prev];
                          [next[idx], next[idx + 1]] = [next[idx + 1], next[idx]];
                          return next;
                        })
                      }
                      className="rounded border border-[var(--border-hairline)] p-1 disabled:opacity-35"
                    >
                      <ArrowDown className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setMergeList((prev) => prev.filter((x) => x.id !== item.id))}
                      className="rounded border border-[var(--border-hairline)] p-1 hover:text-red-500"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : activeOfficeTool === "lorem-ipsum-generator" ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={loremMode}
              onChange={(e) => setLoremMode(e.target.value as "paragraphs" | "sentences" | "words")}
              className="rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-3 py-1.5 text-xs text-[var(--ink)]"
            >
              <option value="paragraphs">Paragraphs</option>
              <option value="sentences">Sentences</option>
              <option value="words">Words</option>
            </select>
            <input
              type="number"
              min={1}
              max={50}
              value={loremCount}
              onChange={(e) => setLoremCount(Math.max(1, Math.min(50, Number(e.target.value) || 1)))}
              className="w-20 rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-2.5 py-1.5 text-xs text-[var(--ink)]"
            />
            <button
              type="button"
              onClick={() => setLoremOut(generateLoremIpsum(loremMode, loremCount))}
              className="rounded-lg border border-[var(--ink)] bg-[var(--ink)] px-3.5 py-1.5 text-xs font-semibold text-[var(--canvas)]"
            >
              Generate
            </button>
            <button
              type="button"
              onClick={() => copyText(loremOut)}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-3 py-1.5 text-xs text-[var(--ink)]"
            >
              {copiedFlag ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />} Copy
            </button>
            <button
              type="button"
              onClick={() => deliverBlob(new Blob([loremOut], { type: "text/plain" }), "lorem-ipsum.txt")}
              className="rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-3 py-1.5 text-xs text-[var(--ink)]"
            >
              Download TXT
            </button>
          </div>
          <textarea
            rows={12}
            readOnly
            value={loremOut}
            className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4 text-sm leading-relaxed text-[var(--ink)]"
          />
        </div>
      ) : (
        /* Shared workspace for Word / TXT / RTF Editors, Doc Converter, Page/Word/Char Counters, Case Converter & Text Formatter */
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={docTitle}
                onChange={(e) => setDocTitle(e.target.value)}
                placeholder="Document title"
                className="w-48 rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-3 py-1.5 text-xs font-medium text-[var(--ink)]"
              />
              <button
                type="button"
                onClick={() => fileUploadRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
              >
                <Upload className="h-3.5 w-3.5" />
                {activeOfficeTool === "doc-page-counter" ? "Upload PDF / DOCX / TXT" : "Open File"}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {activeOfficeTool === "doc-converter" && (
                <>
                  <select
                    value={convertTarget}
                    onChange={(e) => setConvertTarget(e.target.value as DocConvertTarget)}
                    className="rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-2.5 py-1.5 text-xs text-[var(--ink)]"
                  >
                    <option value="pdf">To PDF</option>
                    <option value="docx">To DOCX</option>
                    <option value="html">To HTML</option>
                    <option value="md">To Markdown</option>
                    <option value="rtf">To RTF</option>
                    <option value="txt">To TXT</option>
                  </select>
                  <button
                    type="button"
                    onClick={() =>
                      onRunScan("download", toolDef.scanTexts[locale], async () => {
                        const { blob, ext } = await convertDocumentContent(docTitle, docText, convertTarget);
                        deliverBlob(blob, `${docTitle || "document"}.${ext}`);
                      })
                    }
                    className="rounded-lg border border-[var(--ink)] bg-[var(--ink)] px-3 py-1.5 text-xs font-semibold text-[var(--canvas)]"
                  >
                    Convert & Download
                  </button>
                </>
              )}

              {activeOfficeTool === "word-editor" && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      onRunScan("download", toolDef.scanTexts[locale], async () => {
                        const blob = await exportTextToDocx(docTitle, docText);
                        deliverBlob(blob, `${docTitle || "document"}.docx`);
                      })
                    }
                    className="rounded-lg border border-[var(--ink)] bg-[var(--ink)] px-3 py-1.5 text-xs font-semibold text-[var(--canvas)]"
                  >
                    Export DOCX
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onRunScan("download", toolDef.scanTexts[locale], async () => {
                        const blob = await exportTextToPdf(docTitle, docText);
                        deliverBlob(blob, `${docTitle || "document"}.pdf`);
                      })
                    }
                    className="rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--ink)]"
                  >
                    Export PDF
                  </button>
                </>
              )}

              {activeOfficeTool === "rtf-editor" && (
                <button
                  type="button"
                  onClick={() =>
                    deliverBlob(
                      new Blob([encodeRtf(docText)], { type: "application/rtf;charset=utf-8" }),
                      `${docTitle || "document"}.rtf`
                    )
                  }
                  className="rounded-lg border border-[var(--ink)] bg-[var(--ink)] px-3 py-1.5 text-xs font-semibold text-[var(--canvas)]"
                >
                  Export RTF
                </button>
              )}

              <button
                type="button"
                onClick={() => copyText(docText)}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-3 py-1.5 text-xs text-[var(--ink)]"
              >
                {copiedFlag ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />} Copy
              </button>

              {activeOfficeTool === "txt-editor" && (
                <button
                  type="button"
                  onClick={() =>
                    deliverBlob(new Blob([docText], { type: "text/plain;charset=utf-8" }), `${docTitle || "notes"}.txt`)
                  }
                  className="rounded-lg border border-[var(--ink)] bg-[var(--ink)] px-3 py-1.5 text-xs font-semibold text-[var(--canvas)]"
                >
                  Save TXT
                </button>
              )}
            </div>
          </div>

          {activeOfficeTool === "doc-page-counter" && pageCheckResult && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--ink)] bg-[var(--surface)] px-4 py-3 text-xs">
              <div>
                <p className="font-semibold text-[var(--ink)]">
                  {pageCheckResult.fileName} — {pageCheckResult.pages} page(s)
                </p>
                <p className="text-[11px] text-[var(--ink-muted)]">{pageCheckResult.note}</p>
              </div>
              <span className="rounded-full bg-[var(--surface-subtle)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--ink)]">
                {pageCheckResult.exact ? "Exact Count" : "Estimated"}
              </span>
            </div>
          )}

          {activeOfficeTool === "text-case-converter" && (
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: "upper", label: "UPPERCASE" },
                  { id: "lower", label: "lowercase" },
                  { id: "title", label: "Title Case" },
                  { id: "sentence", label: "Sentence case" },
                  { id: "camel", label: "camelCase" },
                  { id: "snake", label: "snake_case" },
                ] as Array<{ id: TextCaseMode; label: string }>
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setDocText((prev) => transformTextCase(prev, m.id))}
                  className="rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--ink)] hover:border-[var(--ink)]"
                >
                  {m.label}
                </button>
              ))}
            </div>
          )}

          {activeOfficeTool === "text-formatter" && (
            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3.5 py-2.5 text-xs text-[var(--ink-secondary)]">
              <label className="inline-flex items-center gap-1.5">
                <input type="checkbox" checked={fmtTrim} onChange={(e) => setFmtTrim(e.target.checked)} className="accent-[var(--ink)]" />
                Trim spaces
              </label>
              <label className="inline-flex items-center gap-1.5">
                <input type="checkbox" checked={fmtCollapseBlank} onChange={(e) => setFmtCollapseBlank(e.target.checked)} className="accent-[var(--ink)]" />
                Remove blank lines
              </label>
              <label className="inline-flex items-center gap-1.5">
                <input type="checkbox" checked={fmtDedupe} onChange={(e) => setFmtDedupe(e.target.checked)} className="accent-[var(--ink)]" />
                Deduplicate
              </label>
              <label className="inline-flex items-center gap-1.5">
                <input type="checkbox" checked={fmtNumberLines} onChange={(e) => setFmtNumberLines(e.target.checked)} className="accent-[var(--ink)]" />
                Number lines
              </label>
              <select
                value={fmtSort}
                onChange={(e) => setFmtSort(e.target.value as "none" | "asc" | "desc")}
                className="rounded border border-[var(--border-hairline)] bg-[var(--canvas)] px-2 py-1 text-xs text-[var(--ink)]"
              >
                <option value="none">No Sort</option>
                <option value="asc">Sort A–Z</option>
                <option value="desc">Sort Z–A</option>
              </select>
              <button
                type="button"
                onClick={() =>
                  setDocText((prev) =>
                    formatTextLines(prev, {
                      trim: fmtTrim,
                      collapseBlank: fmtCollapseBlank,
                      dedupe: fmtDedupe,
                      sort: fmtSort,
                      numberLines: fmtNumberLines,
                    })
                  )
                }
                className="rounded-lg border border-[var(--ink)] bg-[var(--ink)] px-3 py-1 text-xs font-semibold text-[var(--canvas)]"
              >
                Apply
              </button>
            </div>
          )}

          {activeOfficeTool === "word-editor" && (
            <div className="flex flex-wrap gap-1.5">
              {[
                { label: "H1", prefix: "# " },
                { label: "H2", prefix: "## " },
                { label: "Bullet", prefix: "- " },
                { label: "Strip RTF", prefix: "__STRIP_RTF__" },
              ].map((b) => (
                <button
                  key={b.label}
                  type="button"
                  onClick={() => {
                    if (b.prefix === "__STRIP_RTF__") {
                      setDocText((prev) => stripRtf(prev));
                    } else {
                      setDocText((prev) => `${prev}\n${b.prefix}`);
                    }
                  }}
                  className="rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
                >
                  {b.label}
                </button>
              ))}
            </div>
          )}

          <textarea
            rows={12}
            value={docText}
            onChange={(e) => setDocText(e.target.value)}
            className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--canvas)] p-4 text-sm leading-relaxed text-[var(--ink)]"
          />

          {/* Live Deterministic Counters Grid */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-8">
            {[
              { label: "Words", val: textStats.words.toLocaleString() },
              { label: "Characters", val: textStats.chars.toLocaleString() },
              { label: "No Spaces", val: textStats.charsNoSpaces.toLocaleString() },
              { label: "UTF-8 Bytes", val: textStats.utf8Bytes.toLocaleString() },
              { label: "Sentences", val: textStats.sentences.toLocaleString() },
              { label: "Paragraphs", val: textStats.paragraphs.toLocaleString() },
              { label: "Est. Pages", val: String(textStats.estimatedPages) },
              { label: "Read Time", val: `${textStats.readingTimeMin} min` },
            ].map((s) => (
              <div
                key={s.label}
                className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] px-3 py-2.5"
              >
                <p className="text-[10px] uppercase tracking-[0.1em] text-[var(--ink-muted)]">{s.label}</p>
                <p className="mt-0.5 font-mono text-sm font-semibold text-[var(--ink)]">{s.val}</p>
              </div>
            ))}
          </div>

          {activeOfficeTool === "char-counter" && (
            <div className="grid gap-2 sm:grid-cols-3">
              {[
                { label: "X / Twitter (280)", limit: 280 },
                { label: "SMS Segment (160)", limit: 160 },
                { label: "LinkedIn Post (3000)", limit: 3000 },
              ].map((g) => {
                const pct = Math.min(100, Math.round((textStats.chars / g.limit) * 100));
                const over = textStats.chars > g.limit;
                return (
                  <div key={g.label} className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-3 text-xs">
                    <div className="flex justify-between">
                      <span className="text-[var(--ink-secondary)]">{g.label}</span>
                      <span className={`font-mono ${over ? "text-red-500" : "text-[var(--ink)]"}`}>
                        {textStats.chars}/{g.limit}
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--surface-subtle)]">
                      <div
                        className={`h-full transition-all ${over ? "bg-red-500" : "bg-[var(--ink)]"}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
