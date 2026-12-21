"use client";

import { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  Copy,
  Download,
  FileText,
  FolderOpen,
  Layers,
  LayoutGrid,
  Plus,
  Presentation,
  Printer,
  Scissors,
  Search,
  Trash2,
} from "lucide-react";
import { ResizableStudioFrame } from "@/src/components/shell/ResizableStudioFrame";
import {
  DECK_CATEGORIES,
  MASTER_LAYOUTS,
  PRESENTATION_TEMPLATES,
  PRESENTATION_TEMPLATE_COUNT,
  PRESENTATION_THEMES,
  getThemeById,
  type DeckCategoryId,
  type DeckSlide,
  type MasterLayoutId,
  type TransitionPreset,
} from "@/src/lib/office/presentationTemplates";
import {
  EXPORT_SUPPORT_MATRIX,
  downloadBlob,
  exportDeckToPdf,
  exportDeckToPptx,
  exportWordToDocx,
  exportWordToOdt,
  exportWordToPdf,
  mergePdfFiles,
  renderSlideSvg,
  transformPdfFile,
  wordToHtml,
  wordToMarkdown,
  wordToRtf,
  type WordDocumentState,
} from "@/src/lib/publishing/publishingEngine";

type PubMode = "word" | "slides" | "pdf" | "dtp" | "matrix";

const INITIAL_WORD_DOC: WordDocumentState = {
  title: "Annual Operations & Publishing Brief",
  headerText: "NagaFile Publishing Suite · Internal Review",
  footerText: "Confidential · Prepared 2026",
  showPageNumbers: true,
  showToc: true,
  stylePreset: "editorial",
  blocks: [
    { id: "b1", type: "h1", text: "1. Executive Summary" },
    {
      id: "b2",
      type: "p",
      text: "This unified publishing workspace combines structured Word authoring, 108 presentation master decks, PDF page manipulation, and multi-column desktop publishing directly in the browser.",
    },
    { id: "b3", type: "h2", text: "1.1 Key Highlights" },
    {
      id: "b4",
      type: "quote",
      text: "Every export stays deterministic, print-ready, and free of hidden server dependencies.",
    },
  ],
  tableHeaders: ["Deliverable", "Format", "Status"],
  tableRows: [
    ["Board Narrative", "DOCX / PDF", "Ready"],
    ["Keynote Deck", "PPTX / SVG", "Ready"],
    ["Tri-Fold Brochure", "Print PDF", "Draft"],
  ],
  footnotes: [
    { id: "fn1", label: "1", text: "Client-side DOCX, PPTX, ODT, and PDF packages generated locally." },
  ],
  comments: [
    { id: "cm1", author: "Editor", text: "Confirm final Q4 figures before distribution.", resolved: false },
  ],
};

interface DtpState {
  preset: "flyer" | "brochure" | "newsletter" | "booklet";
  columns: 1 | 2 | 3 | 4;
  showBleedCrop: boolean;
  showCmykGuides: boolean;
  headline: string;
  subline: string;
  bodyCols: string[];
  accentColor: string;
}

const INITIAL_DTP: DtpState = {
  preset: "brochure",
  columns: 3,
  showBleedCrop: true,
  showCmykGuides: true,
  headline: "Modern Studio Capabilities",
  subline: "Print-safe multi-column publishing · Bleed & crop guide ready",
  bodyCols: [
    "Panel 1 — Brand Systems: Crisp vector marks, deterministic spacing grids, and accessible typography calibrated for both screen and press.",
    "Panel 2 — Publications: Reports, executive decks, academic monographs, and brochures formatted with consistent margins and hierarchy.",
    "Panel 3 — Production: Export cleanly to PDF, SVG, PNG, DOCX, or PPTX with zero layout shift or clipped labels.",
  ],
  accentColor: "#0284c7",
};

export function PublishingSuiteWorkspace({
  onNotify = () => {},
  leftCollapsed = false,
  rightCollapsed = false,
  resetSignal = 0,
}: {
  onNotify?: (msg: string, kind?: "info" | "success" | "error") => void;
  leftCollapsed?: boolean;
  rightCollapsed?: boolean;
  resetSignal?: number;
}) {
  const [mode, setMode] = useState<PubMode>("slides");
  const [slideInspectorTab, setSlideInspectorTab] = useState<"slide" | "theme" | "notes">("slide");

  // 1. Word State
  const [wordDoc, setWordDoc] = useState<WordDocumentState>(INITIAL_WORD_DOC);
  const [newComment, setNewComment] = useState("");

  // 2. Presentations (108 Templates)
  const [deckCat, setDeckCat] = useState<DeckCategoryId | "all">("all");
  const [deckQuery, setDeckQuery] = useState("");
  const [activeTemplateId, setActiveTemplateId] = useState(PRESENTATION_TEMPLATES[0].id);
  const [deckTitle, setDeckTitle] = useState(PRESENTATION_TEMPLATES[0].title);
  const [themeId, setThemeId] = useState(PRESENTATION_TEMPLATES[0].defaultThemeId);
  const [slides, setSlides] = useState<DeckSlide[]>(() =>
    PRESENTATION_TEMPLATES[0].slides.map((s) => ({ ...s, bullets: [...s.bullets] }))
  );
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);

  // 3. PDF Manipulation State
  const [pdfFiles, setPdfFiles] = useState<File[]>([]);
  const [pdfPageRange, setPdfPageRange] = useState("");
  const [pdfRotate, setPdfRotate] = useState(0);
  const [pdfWatermark, setPdfWatermark] = useState("");
  const [pdfOverlayText, setPdfOverlayText] = useState("");
  const [pdfHighlight, setPdfHighlight] = useState(false);
  const [pdfCompress, setPdfCompress] = useState(true);
  const [pdfBusy, setPdfBusy] = useState(false);

  // 4. Desktop Publishing State
  const [dtp, setDtp] = useState<DtpState>(INITIAL_DTP);

  const activeTheme = useMemo(() => getThemeById(themeId), [themeId]);
  const activeSlide = slides[activeSlideIdx] ?? slides[0];

  const filteredDecks = useMemo(() => {
    const q = deckQuery.trim().toLowerCase();
    return PRESENTATION_TEMPLATES.filter((t) => {
      if (deckCat !== "all" && t.category !== deckCat) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.summary.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q)
      );
    });
  }, [deckCat, deckQuery]);

  const loadDeckTemplate = (tplId: string) => {
    const tpl = PRESENTATION_TEMPLATES.find((t) => t.id === tplId);
    if (!tpl) return;
    setActiveTemplateId(tpl.id);
    setDeckTitle(tpl.title);
    setThemeId(tpl.defaultThemeId);
    setSlides(tpl.slides.map((s) => ({ ...s, bullets: [...s.bullets], metrics: s.metrics?.map((m) => ({ ...m })) })));
    setActiveSlideIdx(0);
    onNotify(`Loaded presentation "${tpl.title}".`, "info");
  };

  const updateSlide = (patch: Partial<DeckSlide>) => {
    setSlides((prev) => prev.map((s, i) => (i === activeSlideIdx ? { ...s, ...patch } : s)));
  };

  const addSlide = () => {
    const next: DeckSlide = {
      id: `s-${Date.now()}`,
      layout: "three-pillar",
      kicker: `Section ${slides.length + 1}`,
      title: "New Slide Heading",
      subtitle: "Add supporting context or key takeaway.",
      bullets: ["Point one", "Point two", "Point three"],
      speakerNotes: "",
      transition: "fade",
    };
    setSlides((prev) => [...prev, next]);
    setActiveSlideIdx(slides.length);
  };

  const moveSlide = (dir: -1 | 1) => {
    const target = activeSlideIdx + dir;
    if (target < 0 || target >= slides.length) return;
    setSlides((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(activeSlideIdx, 1);
      copy.splice(target, 0, item);
      return copy;
    });
    setActiveSlideIdx(target);
  };

  const duplicateSlide = () => {
    const cur = slides[activeSlideIdx];
    if (!cur) return;
    const clone: DeckSlide = { ...cur, id: `s-${Date.now()}`, bullets: [...cur.bullets], metrics: cur.metrics?.map((m) => ({ ...m })) };
    setSlides((prev) => {
      const next = [...prev];
      next.splice(activeSlideIdx + 1, 0, clone);
      return next;
    });
    setActiveSlideIdx(activeSlideIdx + 1);
  };

  const deleteSlide = () => {
    if (slides.length <= 1) return;
    setSlides((prev) => prev.filter((_, i) => i !== activeSlideIdx));
    setActiveSlideIdx(Math.max(0, activeSlideIdx - 1));
  };

  const handleSlideRasterExport = (fmt: "png" | "jpeg") => {
    if (!activeSlide) return;
    const svgStr = renderSlideSvg(activeSlide, activeTheme, activeSlideIdx, slides.length);
    const svgBlob = new Blob([svgStr], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(svgBlob);
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = 1280;
      c.height = 720;
      const ctx = c.getContext("2d");
      if (ctx) {
        ctx.drawImage(img, 0, 0);
        c.toBlob(
          (b) => {
            if (b) downloadBlob(b, `slide-${activeSlideIdx + 1}.${fmt === "jpeg" ? "jpg" : "png"}`);
          },
          fmt === "jpeg" ? "image/jpeg" : "image/png",
          0.94
        );
      }
      URL.revokeObjectURL(url);
    };
    img.src = url;
    onNotify(`Exported slide ${activeSlideIdx + 1} as ${fmt.toUpperCase()}.`, "success");
  };

  const handleImportWordFile = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const raw = String(reader.result ?? "");
      try {
        if (file.name.endsWith(".json")) {
          const parsed = JSON.parse(raw) as WordDocumentState;
          if (Array.isArray(parsed.blocks)) {
            setWordDoc(parsed);
            onNotify(`Imported JSON document "${parsed.title}".`, "success");
            return;
          }
        }
      } catch {
        // fallback to plain text blocks
      }
      const lines = raw.split(/\r?\n/).filter((l) => l.trim().length > 0);
      setWordDoc((prev) => ({
        ...prev,
        title: file.name.replace(/\.[^.]+$/, ""),
        blocks: lines.slice(0, 60).map((l, idx) => ({
          id: `imp-${idx}`,
          type: l.startsWith("# ") ? "h1" : l.startsWith("## ") ? "h2" : l.startsWith("> ") ? "quote" : "p",
          text: l.replace(/^#+\s+|^>\s+/, ""),
        })),
      }));
      onNotify(`Imported "${file.name}".`, "success");
    };
    reader.readAsText(file);
  };

  const handleRunPdfMerge = async () => {
    if (pdfFiles.length < 2) {
      onNotify("Upload 2+ PDF files to merge.", "info");
      return;
    }
    setPdfBusy(true);
    try {
      const blob = await mergePdfFiles(pdfFiles);
      downloadBlob(blob, "merged-document.pdf");
      onNotify(`Merged ${pdfFiles.length} PDFs cleanly.`, "success");
    } catch {
      onNotify("Could not merge uploaded PDFs.", "error");
    } finally {
      setPdfBusy(false);
    }
  };

  const handleRunPdfTransform = async () => {
    if (pdfFiles.length === 0) {
      onNotify("Upload a PDF file first.", "info");
      return;
    }
    setPdfBusy(true);
    try {
      const { blob, pageCount } = await transformPdfFile(pdfFiles[0], {
        pageRange: pdfPageRange,
        rotateDeg: pdfRotate,
        watermarkText: pdfWatermark,
        overlayText: pdfOverlayText,
        highlightBand: pdfHighlight,
        compress: pdfCompress,
      });
      downloadBlob(blob, `edited-${pdfFiles[0].name}`);
      onNotify(`Exported processed PDF (${pageCount} page${pageCount === 1 ? "" : "s"}).`, "success");
    } catch {
      onNotify("Could not process PDF file.", "error");
    } finally {
      setPdfBusy(false);
    }
  };

  const exportDtpPdf = async () => {
    const { jsPDF } = await import("jspdf");
    const pdf = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
    const bleed = dtp.showBleedCrop ? 6 : 0;
    const inner = 12 + bleed;
    if (dtp.showBleedCrop) {
      pdf.setDrawColor(148, 163, 184);
      pdf.line(bleed, 0, bleed, 10);
      pdf.line(297 - bleed, 0, 297 - bleed, 10);
      pdf.line(0, bleed, 10, bleed);
      pdf.line(0, 210 - bleed, 10, 210 - bleed);
    }
    pdf.setFillColor(dtp.accentColor);
    pdf.rect(inner, inner, 297 - inner * 2, 3, "F");
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(24);
    pdf.setTextColor(15, 23, 42);
    pdf.text(dtp.headline, inner, inner + 16);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(11);
    pdf.setTextColor(71, 85, 105);
    pdf.text(dtp.subline, inner, inner + 24);
    const colGap = 8;
    const colW = (297 - inner * 2 - colGap * (dtp.columns - 1)) / dtp.columns;
    for (let c = 0; c < dtp.columns; c++) {
      const x = inner + c * (colW + colGap);
      pdf.setFillColor(248, 250, 252);
      pdf.rect(x, inner + 32, colW, 138 - bleed, "F");
      pdf.setFontSize(10.5);
      pdf.setTextColor(15, 23, 42);
      const copy = dtp.bodyCols[c] ?? "Editable column panel copy.";
      const lines = pdf.splitTextToSize(copy, colW - 8) as string[];
      pdf.text(lines, x + 4, inner + 42);
    }
    pdf.save(`nagafile-${dtp.preset}.pdf`);
    onNotify(`Exported ${dtp.preset} PDF${dtp.showBleedCrop ? " with crop marks" : ""}.`, "success");
  };

  const headingsForToc = wordDoc.blocks.filter((b) => b.type === "h1" || b.type === "h2" || b.type === "h3");

  return (
    <div className="space-y-4">
      {/* Mode Navigation Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-2">
        <div className="flex flex-wrap items-center gap-1">
          {(
            [
              { id: "slides", label: `Presentations (${PRESENTATION_TEMPLATE_COUNT})`, icon: Presentation },
              { id: "word", label: "Word Documents", icon: FileText },
              { id: "pdf", label: "PDF Studio", icon: Scissors },
              { id: "dtp", label: "Publisher & DTP", icon: LayoutGrid },
              { id: "matrix", label: "Export Matrix", icon: Layers },
            ] as Array<{ id: PubMode; label: string; icon: typeof FileText }>
          ).map((tab) => {
            const Icon = tab.icon;
            const active = mode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMode(tab.id)}
                className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-medium whitespace-nowrap transition-colors ${
                  active
                    ? "bg-[var(--ink)] text-[var(--canvas)]"
                    : "text-[var(--ink-secondary)] hover:bg-[var(--surface)] hover:text-[var(--ink)]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" /> {tab.label}
              </button>
            );
          })}
        </div>
        <span className="hidden lg:inline text-[11px] text-[var(--ink-muted)] pe-2">
          Client-side DOCX · PPTX · PDF · ODT · RTF · HTML · MD · SVG · JSON
        </span>
      </div>

      {/* ------------------------------------------------------------------ */}
      {/* 1. PRESENTATIONS / 108 TEMPLATES                                   */}
      {/* ------------------------------------------------------------------ */}
      {mode === "slides" && (
        <ResizableStudioFrame
          leftCollapsed={leftCollapsed}
          rightCollapsed={rightCollapsed}
          resetSignal={resetSignal}
          leftPanel={
            <div className="p-3 space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-[var(--ink)]">Deck Templates ({filteredDecks.length})</h3>
              </div>
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-[var(--ink-muted)]" />
                <input
                  value={deckQuery}
                  onChange={(e) => setDeckQuery(e.target.value)}
                  placeholder="Search 108 decks…"
                  className="h-8 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] pl-8 pr-2 text-[11px]"
                />
              </div>
              <select
                value={deckCat}
                onChange={(e) => setDeckCat(e.target.value as DeckCategoryId | "all")}
                className="h-8 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2 text-[11px]"
              >
                <option value="all">All 11 Categories ({PRESENTATION_TEMPLATE_COUNT})</option>
                {DECK_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>{c.label}</option>
                ))}
              </select>
              <div className="space-y-1.5">
                {filteredDecks.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => loadDeckTemplate(tpl.id)}
                    className={`w-full rounded-lg border p-2 text-left transition-colors ${
                      activeTemplateId === tpl.id
                        ? "border-[var(--accent-studio)] bg-[var(--accent-studio)] text-[var(--accent-studio-ink)]"
                        : "border-[var(--border-hairline)] bg-[var(--surface-subtle)] hover:border-[var(--border-strong)]"
                    }`}
                  >
                    <p className="text-[11px] font-semibold truncate">{tpl.title}</p>
                    <p className={`text-[10px] truncate ${activeTemplateId === tpl.id ? "opacity-80" : "text-[var(--ink-muted)]"}`}>
                      {tpl.summary}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          }
          centerStage={
            <div className="flex flex-col h-full">
              {/* Deck Header & Export Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] bg-[var(--panel-header)] px-3 py-2 text-xs">
                <input
                  value={deckTitle}
                  onChange={(e) => setDeckTitle(e.target.value)}
                  aria-label="Presentation deck title"
                  className="h-8 w-52 sm:w-64 rounded-md border border-[var(--border-hairline)] bg-[var(--surface)] px-2.5 text-xs font-semibold text-[var(--ink)]"
                />
                <div className="flex flex-wrap items-center gap-1">
                  <button type="button" onClick={async () => downloadBlob(await exportDeckToPptx(deckTitle, slides, activeTheme), `${deckTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.pptx`)} className="inline-flex h-8 items-center gap-1 rounded-md bg-[var(--accent-studio)] px-2.5 text-[11px] font-semibold text-[var(--accent-studio-ink)]"><Download className="h-3.5 w-3.5" /> PPTX</button>
                  <button type="button" onClick={async () => downloadBlob(await exportDeckToPdf(deckTitle, slides, activeTheme), `${deckTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.pdf`)} className="h-8 rounded-md border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 text-[11px] font-medium">PDF</button>
                  <button type="button" onClick={() => downloadBlob(new Blob([renderSlideSvg(activeSlide, activeTheme, activeSlideIdx, slides.length)], { type: "image/svg+xml" }), `slide-${activeSlideIdx + 1}.svg`)} className="h-8 rounded-md border border-[var(--border-hairline)] bg-[var(--surface)] px-2 text-[11px]">SVG</button>
                  <button type="button" onClick={() => handleSlideRasterExport("png")} className="h-8 rounded-md border border-[var(--border-hairline)] bg-[var(--surface)] px-2 text-[11px]">PNG</button>
                  <button type="button" onClick={() => handleSlideRasterExport("jpeg")} className="h-8 rounded-md border border-[var(--border-hairline)] bg-[var(--surface)] px-2 text-[11px]">JPG</button>
                  <button type="button" onClick={() => downloadBlob(new Blob([JSON.stringify({ deckTitle, themeId, slides }, null, 2)], { type: "application/json" }), `${deckTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.deck.json`)} className="h-8 rounded-md border border-[var(--border-hairline)] bg-[var(--surface)] px-2 text-[11px]">JSON</button>
                </div>
              </div>

              {/* 16:9 Live Master Slide Stage */}
              <div className="flex-1 flex items-center justify-center p-4 sm:p-8 min-h-[420px]">
                {activeSlide && (
                  <div
                    className="relative aspect-[16/9] w-full max-w-4xl overflow-hidden rounded-xl border border-black/15 shadow-2xl flex flex-col justify-between p-6 sm:p-10 transition-colors"
                    style={{ backgroundColor: activeTheme.bg, color: activeTheme.ink }}
                  >
                    <div className="absolute top-0 left-0 right-0 h-1.5" style={{ backgroundColor: activeTheme.accent }} />
                    <div className="space-y-3 min-w-0">
                      <p className="text-[11px] sm:text-xs font-semibold tracking-wide" style={{ color: activeTheme.accent }}>
                        {activeSlide.kicker}
                      </p>
                      <h2 className="font-display text-2xl sm:text-4xl font-bold leading-tight text-balance">
                        {activeSlide.title}
                      </h2>
                      <p className="text-xs sm:text-base max-w-2xl" style={{ color: activeTheme.muted }}>
                        {activeSlide.subtitle}
                      </p>
                    </div>

                    <div className="my-4 flex-1 flex items-center">
                      {activeSlide.layout === "chart-bar" ? (
                        <div className="grid grid-cols-4 gap-3 sm:gap-5 w-full items-end h-28 sm:h-36">
                          {[42, 68, 84, 96].map((val, i) => (
                            <div key={i} className="flex flex-col items-center gap-1.5 h-full justify-end">
                              <span className="font-mono text-xs tabular-nums" style={{ color: activeTheme.accent }}>{val}%</span>
                              <div className="w-full rounded-t" style={{ height: `${val}%`, backgroundColor: i === 3 ? activeTheme.accent : activeTheme.surface, border: `1px solid ${activeTheme.border}` }} />
                              <span className="text-[10px] truncate max-w-full" style={{ color: activeTheme.muted }}>{activeSlide.bullets[i] ?? `Q${i + 1}`}</span>
                            </div>
                          ))}
                        </div>
                      ) : activeSlide.layout === "kpi-grid" || activeSlide.layout === "three-pillar" ? (
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 w-full">
                          {(activeSlide.metrics ?? activeSlide.bullets.slice(0, 3).map((b, i) => ({ label: `Pillar 0${i + 1}`, value: b }))).map((m, i) => (
                            <div key={i} className="rounded-lg p-3 sm:p-4" style={{ backgroundColor: activeTheme.surface, border: `1px solid ${activeTheme.border}` }}>
                              <p className="text-[11px]" style={{ color: activeTheme.muted }}>{m.label}</p>
                              <p className="mt-1 font-display text-lg sm:text-2xl font-bold" style={{ color: activeTheme.accent }}>{m.value}</p>
                            </div>
                          ))}
                        </div>
                      ) : activeSlide.layout === "timeline-horiz" ? (
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 w-full">
                          {activeSlide.bullets.slice(0, 4).map((b, i) => (
                            <div key={i} className="rounded-lg p-3" style={{ backgroundColor: activeTheme.surface, border: `1px solid ${activeTheme.border}` }}>
                              <p className="font-mono text-[10px] font-semibold" style={{ color: activeTheme.accent }}>0{i + 1}</p>
                              <p className="mt-1 text-xs leading-snug">{b}</p>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <ul className="space-y-1.5 text-xs sm:text-base">
                          {activeSlide.bullets.map((b, i) => (
                            <li key={i} className="flex items-start gap-2">
                              <span style={{ color: activeTheme.accent }}>•</span>
                              <span>{b}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <div className="flex items-center justify-between text-[11px]" style={{ color: activeTheme.muted }}>
                      <span>{deckTitle}</span>
                      <span className="font-mono tabular-nums">{activeSlideIdx + 1} / {slides.length} · {activeSlide.layout} · {activeSlide.transition}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          }
          rightPanel={
            <div className="flex flex-col h-full text-xs">
              <div className="grid grid-cols-3 border-b border-[var(--border-hairline)] bg-[var(--panel-header)] p-1 gap-0.5">
                {(["slide", "theme", "notes"] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setSlideInspectorTab(tab)}
                    className={`h-7 rounded-md text-[11px] font-semibold capitalize transition-colors ${
                      slideInspectorTab === tab
                        ? "bg-[var(--surface)] text-[var(--ink)] border border-[var(--border-hairline)] shadow-xs"
                        : "text-[var(--ink-secondary)] hover:text-[var(--ink)]"
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
              <div className="p-3 space-y-2.5 flex-1 overflow-y-auto">
                {activeSlide && slideInspectorTab === "slide" && (
                  <>
                    <label className="block space-y-0.5">
                      <span className="text-[10px] text-[var(--ink-muted)]">Master Layout</span>
                      <select value={activeSlide.layout} onChange={(e) => updateSlide({ layout: e.target.value as MasterLayoutId })} className="h-8 w-full rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2 text-[11px]">
                        {MASTER_LAYOUTS.map((m) => (<option key={m.id} value={m.id}>{m.label}</option>))}
                      </select>
                    </label>
                    <label className="block space-y-0.5">
                      <span className="text-[10px] text-[var(--ink-muted)]">Transition Preset</span>
                      <select value={activeSlide.transition} onChange={(e) => updateSlide({ transition: e.target.value as TransitionPreset })} className="h-8 w-full rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2 text-[11px]">
                        <option value="none">None</option>
                        <option value="fade">Fade</option>
                        <option value="slide-left">Slide Left</option>
                        <option value="push-up">Push Up</option>
                        <option value="zoom">Zoom</option>
                      </select>
                    </label>
                    <label className="block space-y-0.5">
                      <span className="text-[10px] text-[var(--ink-muted)]">Kicker</span>
                      <input value={activeSlide.kicker} onChange={(e) => updateSlide({ kicker: e.target.value })} className="h-8 w-full rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2.5" />
                    </label>
                    <label className="block space-y-0.5">
                      <span className="text-[10px] text-[var(--ink-muted)]">Slide Title</span>
                      <input value={activeSlide.title} onChange={(e) => updateSlide({ title: e.target.value })} className="h-8 w-full rounded border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-2.5 font-semibold" />
                    </label>
                    <label className="block space-y-0.5">
                      <span className="text-[10px] text-[var(--ink-muted)]">Subtitle</span>
                      <input value={activeSlide.subtitle} onChange={(e) => updateSlide({ subtitle: e.target.value })} className="h-8 w-full rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2.5" />
                    </label>
                    <label className="block space-y-0.5">
                      <span className="text-[10px] text-[var(--ink-muted)]">Bullets (one per line)</span>
                      <textarea
                        rows={5}
                        value={activeSlide.bullets.join("\n")}
                        onChange={(e) => updateSlide({ bullets: e.target.value.split(/\r?\n/) })}
                        className="w-full rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-2 text-xs"
                      />
                    </label>
                  </>
                )}

                {slideInspectorTab === "theme" && (
                  <div className="space-y-2.5">
                    <h4 className="font-semibold text-[var(--ink)]">Presentation Theme</h4>
                    <div className="grid grid-cols-1 gap-1.5">
                      {PRESENTATION_THEMES.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setThemeId(t.id)}
                          className={`flex items-center justify-between rounded-lg border p-2 text-left transition-colors ${
                            themeId === t.id
                              ? "border-[var(--accent-studio)] bg-[var(--accent-studio)]/10 text-[var(--ink)]"
                              : "border-[var(--border-hairline)] bg-[var(--surface-subtle)] hover:border-[var(--border-strong)]"
                          }`}
                        >
                          <span className="text-[11px] font-medium">{t.name}</span>
                          <span
                            className="h-5 w-8 rounded border border-black/15 shrink-0"
                            style={{ background: `linear-gradient(135deg, ${t.bg} 55%, ${t.accent} 55%)` }}
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {activeSlide && slideInspectorTab === "notes" && (
                  <label className="block space-y-1">
                    <span className="font-semibold text-[var(--ink)]">Speaker Notes (Slide {activeSlideIdx + 1})</span>
                    <textarea
                      rows={10}
                      value={activeSlide.speakerNotes}
                      onChange={(e) => updateSlide({ speakerNotes: e.target.value })}
                      placeholder="Add presenter cues, timing, or talking points…"
                      className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-2.5 text-xs leading-relaxed"
                    />
                  </label>
                )}
              </div>
            </div>
          }
          bottomDock={
            <div className="flex flex-wrap items-center gap-2 px-3 py-2.5">
              <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--ink-muted)] shrink-0">
                Slides ({slides.length})
              </span>
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar flex-1 min-w-0">
                {slides.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setActiveSlideIdx(idx)}
                    className={`min-w-[116px] shrink-0 rounded-lg border px-2.5 py-2 text-left text-[10px] transition-colors ${
                      idx === activeSlideIdx
                        ? "border-[var(--accent-studio)] bg-[var(--accent-studio)] text-[var(--accent-studio-ink)]"
                        : "border-[var(--border-hairline)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]"
                    }`}
                  >
                    <p className="font-mono opacity-75">Slide {idx + 1}</p>
                    <p className="font-semibold truncate">{s.title}</p>
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button type="button" onClick={addSlide} className="inline-flex h-8 items-center gap-1 rounded-md border border-[var(--border-strong)] bg-[var(--surface)] px-2 text-[10.5px] font-medium"><Plus className="h-3 w-3" /> Add</button>
                <button type="button" onClick={duplicateSlide} aria-label="Duplicate slide" title="Duplicate slide" className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border-hairline)] bg-[var(--surface)]"><Copy className="h-3 w-3" /></button>
                <button type="button" onClick={() => moveSlide(-1)} aria-label="Move slide left" title="Move left" className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border-hairline)] bg-[var(--surface)]"><ArrowLeft className="h-3 w-3" /></button>
                <button type="button" onClick={() => moveSlide(1)} aria-label="Move slide right" title="Move right" className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border-hairline)] bg-[var(--surface)]"><ArrowRight className="h-3 w-3" /></button>
                <button type="button" onClick={deleteSlide} aria-label="Delete slide" title="Delete slide" className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-red-500/40 text-red-500 bg-[var(--surface)]"><Trash2 className="h-3 w-3" /></button>
              </div>
            </div>
          }
        />
      )}

      {/* ------------------------------------------------------------------ */}
      {/* 2. WORD DOCUMENTS                                                  */}
      {/* ------------------------------------------------------------------ */}
      {mode === "word" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start text-xs">
          <div className="lg:col-span-7 space-y-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <input
                value={wordDoc.title}
                onChange={(e) => setWordDoc({ ...wordDoc, title: e.target.value })}
                className="h-9 flex-1 min-w-[200px] rounded-lg border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-3 text-sm font-semibold"
              />
              <label className="inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-hairline)] px-2.5 text-[11px]">
                <FolderOpen className="h-3.5 w-3.5" /> Import
                <input type="file" accept=".txt,.md,.json,.html" className="sr-only" onChange={(e) => { handleImportWordFile(e.target.files?.[0]); e.target.value = ""; }} />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input value={wordDoc.headerText} onChange={(e) => setWordDoc({ ...wordDoc, headerText: e.target.value })} placeholder="Running Header" className="h-8 rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2" />
              <input value={wordDoc.footerText} onChange={(e) => setWordDoc({ ...wordDoc, footerText: e.target.value })} placeholder="Running Footer" className="h-8 rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2" />
            </div>

            <div className="flex flex-wrap items-center gap-3 text-[11px]">
              <label className="inline-flex items-center gap-1 cursor-pointer">
                <input type="checkbox" checked={wordDoc.showToc} onChange={(e) => setWordDoc({ ...wordDoc, showToc: e.target.checked })} /> Auto Table of Contents
              </label>
              <label className="inline-flex items-center gap-1 cursor-pointer">
                <input type="checkbox" checked={wordDoc.showPageNumbers} onChange={(e) => setWordDoc({ ...wordDoc, showPageNumbers: e.target.checked })} /> Page Numbers
              </label>
            </div>

            {wordDoc.showToc && headingsForToc.length > 0 && (
              <div className="rounded-lg bg-[var(--surface-subtle)] p-2.5 border border-[var(--border-hairline)]">
                <p className="font-semibold mb-1 inline-flex items-center gap-1"><BookOpen className="h-3 w-3" /> Table of Contents</p>
                <ul className="space-y-0.5 text-[11px] text-[var(--ink-secondary)]">
                  {headingsForToc.map((h) => (
                    <li key={h.id} className={h.type === "h2" ? "ps-3" : h.type === "h3" ? "ps-6" : "font-medium text-[var(--ink)]"}>
                      {h.text}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Blocks */}
            <div className="space-y-2">
              {wordDoc.blocks.map((b) => (
                <div key={b.id} className="flex items-start gap-2">
                  <select
                    value={b.type}
                    onChange={(e) => setWordDoc({ ...wordDoc, blocks: wordDoc.blocks.map((x) => (x.id === b.id ? { ...x, type: e.target.value as typeof b.type } : x)) })}
                    className="h-8 w-20 rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-1 text-[10px]"
                  >
                    <option value="h1">H1</option>
                    <option value="h2">H2</option>
                    <option value="h3">H3</option>
                    <option value="p">Body</option>
                    <option value="quote">Quote</option>
                  </select>
                  <textarea
                    rows={b.type === "p" ? 2 : 1}
                    value={b.text}
                    onChange={(e) => setWordDoc({ ...wordDoc, blocks: wordDoc.blocks.map((x) => (x.id === b.id ? { ...x, text: e.target.value } : x)) })}
                    className="flex-1 rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-1.5 text-xs"
                  />
                  <button type="button" onClick={() => setWordDoc({ ...wordDoc, blocks: wordDoc.blocks.filter((x) => x.id !== b.id) })} className="p-1.5 text-[var(--ink-muted)] hover:text-red-600"><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
              ))}
              <button
                type="button"
                onClick={() => setWordDoc({ ...wordDoc, blocks: [...wordDoc.blocks, { id: `b-${Date.now()}`, type: "p", text: "New paragraph text." }] })}
                className="inline-flex min-h-8 items-center gap-1 rounded border border-[var(--border-strong)] px-2.5 text-[11px] font-medium"
              >
                <Plus className="h-3 w-3" /> Add Block
              </button>
            </div>

            {/* Editable Table */}
            <div className="space-y-1.5 border-t border-[var(--border-hairline)] pt-3">
              <div className="flex items-center justify-between">
                <span className="font-semibold">Embedded Table</span>
                <button type="button" onClick={() => setWordDoc({ ...wordDoc, tableRows: [...wordDoc.tableRows, wordDoc.tableHeaders.map(() => "Value")] })} className="rounded border border-[var(--border-hairline)] px-2 py-0.5 text-[10px]">+ Row</button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-[11px] border border-[var(--border-hairline)]">
                  <thead className="bg-[var(--surface-subtle)]">
                    <tr>
                      {wordDoc.tableHeaders.map((h, ci) => (
                        <th key={ci} className="p-1 border border-[var(--border-hairline)]">
                          <input value={h} onChange={(e) => setWordDoc({ ...wordDoc, tableHeaders: wordDoc.tableHeaders.map((x, idx) => (idx === ci ? e.target.value : x)) })} className="w-full bg-transparent font-semibold" />
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {wordDoc.tableRows.map((row, ri) => (
                      <tr key={ri}>
                        {row.map((cell, ci) => (
                          <td key={ci} className="p-1 border border-[var(--border-hairline)]">
                            <input value={cell} onChange={(e) => setWordDoc({ ...wordDoc, tableRows: wordDoc.tableRows.map((r, rIdx) => (rIdx === ri ? r.map((c, cIdx) => (cIdx === ci ? e.target.value : c)) : r)) })} className="w-full bg-transparent" />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Right: Footnotes, Comments & Multi-Format Export */}
          <div className="lg:col-span-5 space-y-3">
            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4 space-y-2">
              <h3 className="font-semibold">Export Document (8 Formats)</h3>
              <div className="grid grid-cols-2 gap-1.5">
                <button type="button" onClick={async () => downloadBlob(await exportWordToDocx(wordDoc), "document.docx")} className="min-h-8 rounded-lg bg-[var(--ink)] text-[var(--canvas)] font-semibold">DOCX</button>
                <button type="button" onClick={async () => downloadBlob(await exportWordToPdf(wordDoc), "document.pdf")} className="min-h-8 rounded-lg border border-[var(--border-strong)] font-medium">PDF</button>
                <button type="button" onClick={async () => downloadBlob(await exportWordToOdt(wordDoc), "document.odt")} className="min-h-8 rounded-lg border border-[var(--border-hairline)]">ODT</button>
                <button type="button" onClick={() => downloadBlob(new Blob([wordToRtf(wordDoc)], { type: "application/rtf" }), "document.rtf")} className="min-h-8 rounded-lg border border-[var(--border-hairline)]">RTF</button>
                <button type="button" onClick={() => downloadBlob(new Blob([wordToHtml(wordDoc)], { type: "text/html" }), "document.html")} className="min-h-8 rounded-lg border border-[var(--border-hairline)]">HTML</button>
                <button type="button" onClick={() => downloadBlob(new Blob([wordToMarkdown(wordDoc)], { type: "text/markdown" }), "document.md")} className="min-h-8 rounded-lg border border-[var(--border-hairline)]">Markdown</button>
                <button type="button" onClick={() => downloadBlob(new Blob([wordToMarkdown(wordDoc).replace(/[#*>|`-]/g, "")], { type: "text/plain" }), "document.txt")} className="min-h-8 rounded-lg border border-[var(--border-hairline)]">TXT</button>
                <button type="button" onClick={() => downloadBlob(new Blob([JSON.stringify(wordDoc, null, 2)], { type: "application/json" }), "document.json")} className="min-h-8 rounded-lg border border-[var(--border-hairline)]">JSON</button>
              </div>
            </div>

            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4 space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold">Footnotes ({wordDoc.footnotes.length})</h3>
                <button type="button" onClick={() => setWordDoc({ ...wordDoc, footnotes: [...wordDoc.footnotes, { id: `fn-${Date.now()}`, label: String(wordDoc.footnotes.length + 1), text: "Citation or note text." }] })} className="rounded border border-[var(--border-hairline)] px-2 py-0.5 text-[10px]">+ Note</button>
              </div>
              {wordDoc.footnotes.map((fn) => (
                <div key={fn.id} className="flex items-center gap-1.5">
                  <span className="font-mono text-[10px] w-4">{fn.label}.</span>
                  <input value={fn.text} onChange={(e) => setWordDoc({ ...wordDoc, footnotes: wordDoc.footnotes.map((x) => (x.id === fn.id ? { ...x, text: e.target.value } : x)) })} className="flex-1 h-7 rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2 text-[11px]" />
                </div>
              ))}
            </div>

            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4 space-y-2">
              <h3 className="font-semibold">Review Comments ({wordDoc.comments.length})</h3>
              {wordDoc.comments.map((cm) => (
                <div key={cm.id} className="flex items-center justify-between gap-2 rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-2">
                  <span className={`text-[11px] ${cm.resolved ? "line-through opacity-60" : ""}`}><strong>{cm.author}:</strong> {cm.text}</span>
                  <button type="button" onClick={() => setWordDoc({ ...wordDoc, comments: wordDoc.comments.map((x) => (x.id === cm.id ? { ...x, resolved: !x.resolved } : x)) })} className="p-1"><Check className="h-3.5 w-3.5" /></button>
                </div>
              ))}
              <div className="flex gap-1.5">
                <input value={newComment} onChange={(e) => setNewComment(e.target.value)} placeholder="Add comment…" className="flex-1 h-8 rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2 text-[11px]" />
                <button type="button" onClick={() => { if (!newComment.trim()) return; setWordDoc({ ...wordDoc, comments: [...wordDoc.comments, { id: `cm-${Date.now()}`, author: "Reviewer", text: newComment.trim(), resolved: false }] }); setNewComment(""); }} className="rounded bg-[var(--ink)] px-2.5 text-[11px] font-medium text-[var(--canvas)]">Post</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* 3. PDF STUDIO (pdf-lib Real Manipulation)                          */}
      {/* ------------------------------------------------------------------ */}
      {mode === "pdf" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 text-xs">
          <div className="lg:col-span-6 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4 space-y-3">
            <h3 className="font-semibold text-sm">Upload PDFs (Merge, Split, Rotate, Annotate, Watermark, Compress)</h3>
            <label className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-subtle)] py-8 px-4 cursor-pointer text-center">
              <span className="font-medium">Choose one or multiple PDF files</span>
              <span className="text-[11px] text-[var(--ink-muted)] mt-1">100% browser-local processing via pdf-lib</span>
              <input type="file" accept="application/pdf" multiple className="sr-only" onChange={(e) => setPdfFiles(Array.from(e.target.files ?? []))} />
            </label>
            {pdfFiles.length > 0 && (
              <ul className="space-y-1">
                {pdfFiles.map((f, i) => (
                  <li key={`${f.name}-${i}`} className="flex items-center justify-between rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2.5 py-1.5">
                    <span className="truncate">{f.name}</span>
                    <span className="font-mono text-[10px] text-[var(--ink-muted)]">{Math.round(f.size / 1024)} KB</span>
                  </li>
                ))}
              </ul>
            )}
            <button type="button" disabled={pdfBusy || pdfFiles.length < 2} onClick={() => void handleRunPdfMerge()} className="min-h-9 w-full rounded-lg bg-[var(--ink)] text-[var(--canvas)] font-semibold disabled:opacity-40">
              Merge {pdfFiles.length} PDF(s) Into One File
            </button>
          </div>

          <div className="lg:col-span-6 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4 space-y-3">
            <h3 className="font-semibold text-sm">Edit First Uploaded PDF</h3>
            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-0.5">
                <span className="text-[10px] text-[var(--ink-muted)]">Split / Reorder Range (e.g. 1-2,4)</span>
                <input value={pdfPageRange} onChange={(e) => setPdfPageRange(e.target.value)} placeholder="All pages" className="h-8 w-full rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2" />
              </label>
              <label className="space-y-0.5">
                <span className="text-[10px] text-[var(--ink-muted)]">Rotate Pages</span>
                <select value={pdfRotate} onChange={(e) => setPdfRotate(Number(e.target.value))} className="h-8 w-full rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2">
                  <option value={0}>0° (No rotation)</option>
                  <option value={90}>90° Clockwise</option>
                  <option value={180}>180° Flip</option>
                  <option value={270}>270° Left</option>
                </select>
              </label>
            </div>
            <input value={pdfWatermark} onChange={(e) => setPdfWatermark(e.target.value)} placeholder="Diagonal Watermark Text (optional)" className="h-8 w-full rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2.5" />
            <input value={pdfOverlayText} onChange={(e) => setPdfOverlayText(e.target.value)} placeholder="Signature / Footer Text Overlay (optional)" className="h-8 w-full rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2.5" />
            <div className="flex flex-wrap gap-4 text-[11px]">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input type="checkbox" checked={pdfHighlight} onChange={(e) => setPdfHighlight(e.target.checked)} /> Top Highlight Annotation Band
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input type="checkbox" checked={pdfCompress} onChange={(e) => setPdfCompress(e.target.checked)} /> Compress Object Streams
              </label>
            </div>
            <button type="button" disabled={pdfBusy || pdfFiles.length === 0} onClick={() => void handleRunPdfTransform()} className="min-h-9 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface-subtle)] font-semibold disabled:opacity-40">
              {pdfBusy ? "Processing…" : "Apply Edits & Download PDF"}
            </button>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* 4. DESKTOP PUBLISHING / PUBLISHER                                  */}
      {/* ------------------------------------------------------------------ */}
      {mode === "dtp" && (
        <div className="space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-3">
            <div className="flex flex-wrap items-center gap-2">
              <select value={dtp.preset} onChange={(e) => setDtp({ ...dtp, preset: e.target.value as DtpState["preset"] })} className="h-8 rounded border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-2">
                <option value="flyer">Multi-Column Flyer</option>
                <option value="brochure">Tri-Fold Brochure</option>
                <option value="newsletter">Newsletter Sheet</option>
                <option value="booklet">Booklet Spread</option>
              </select>
              <select value={dtp.columns} onChange={(e) => setDtp({ ...dtp, columns: Number(e.target.value) as 1 | 2 | 3 | 4 })} className="h-8 rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2">
                {[1, 2, 3, 4].map((n) => (<option key={n} value={n}>{n} Column{n > 1 ? "s" : ""}</option>))}
              </select>
              <label className="inline-flex items-center gap-1 cursor-pointer"><input type="checkbox" checked={dtp.showBleedCrop} onChange={(e) => setDtp({ ...dtp, showBleedCrop: e.target.checked })} /> Bleed & Crop Marks</label>
              <label className="inline-flex items-center gap-1 cursor-pointer"><input type="checkbox" checked={dtp.showCmykGuides} onChange={(e) => setDtp({ ...dtp, showCmykGuides: e.target.checked })} /> Print-Safe CMYK Guides</label>
            </div>
            <div className="flex items-center gap-1.5">
              <button type="button" onClick={() => void exportDtpPdf()} className="inline-flex min-h-8 items-center gap-1 rounded-lg bg-[var(--ink)] px-3 font-semibold text-[var(--canvas)]"><Download className="h-3.5 w-3.5" /> Print PDF</button>
              <button type="button" onClick={() => window.print()} className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-[var(--border-strong)] px-2.5"><Printer className="h-3.5 w-3.5" /> Print</button>
            </div>
          </div>

          <div className={`relative rounded-xl bg-white text-slate-900 shadow-sm border border-[var(--border-hairline)] ${dtp.showBleedCrop ? "p-8" : "p-5"}`}>
            {dtp.showCmykGuides && <div className="pointer-events-none absolute inset-4 border border-dashed border-cyan-500/60" />}
            <div className="h-1.5 w-full mb-4" style={{ backgroundColor: dtp.accentColor }} />
            <input value={dtp.headline} onChange={(e) => setDtp({ ...dtp, headline: e.target.value })} className="w-full font-display text-2xl sm:text-3xl font-bold bg-transparent border-b border-transparent focus:border-slate-300 outline-none" />
            <input value={dtp.subline} onChange={(e) => setDtp({ ...dtp, subline: e.target.value })} className="w-full text-xs text-slate-500 bg-transparent mt-1 mb-5 outline-none" />
            <div className={`grid gap-4 ${dtp.columns === 1 ? "grid-cols-1" : dtp.columns === 2 ? "grid-cols-1 sm:grid-cols-2" : dtp.columns === 3 ? "grid-cols-1 sm:grid-cols-3" : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"}`}>
              {Array.from({ length: dtp.columns }, (_, i) => (
                <textarea
                  key={i}
                  rows={5}
                  value={dtp.bodyCols[i] ?? `Panel ${i + 1} editable copy.`}
                  onChange={(e) => {
                    const next = [...dtp.bodyCols];
                    next[i] = e.target.value;
                    setDtp({ ...dtp, bodyCols: next });
                  }}
                  className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-slate-800"
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* 5. MULTI-FORMAT EXPORT SUPPORT MATRIX                              */}
      {/* ------------------------------------------------------------------ */}
      {mode === "matrix" && (
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] overflow-hidden">
          <div className="p-4 border-b border-[var(--border-hairline)]">
            <h3 className="font-display text-base font-semibold text-[var(--ink)]">Import / Export Format Support Matrix</h3>
            <p className="text-xs text-[var(--ink-muted)] mt-0.5">All conversions execute locally in the browser with clear fidelity transparency.</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-[var(--surface-subtle)] text-[var(--ink-muted)]">
                <tr>
                  <th className="px-4 py-2.5 text-start font-medium">Format</th>
                  <th className="px-4 py-2.5 text-start font-medium">Extension</th>
                  <th className="px-4 py-2.5 text-start font-medium">Engine Mode</th>
                  <th className="px-4 py-2.5 text-start font-medium">Fidelity Note</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {EXPORT_SUPPORT_MATRIX.map((row) => (
                  <tr key={row.ext}>
                    <td className="px-4 py-2.5 font-semibold text-[var(--ink)]">{row.format}</td>
                    <td className="px-4 py-2.5 font-mono text-[var(--ink-secondary)]">{row.ext}</td>
                    <td className="px-4 py-2.5 text-[var(--ink-secondary)]">{row.mode}</td>
                    <td className="px-4 py-2.5 text-[var(--ink-muted)]">{row.fidelity}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
