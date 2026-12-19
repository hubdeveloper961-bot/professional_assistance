"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  FileArchive,
  FileText,
  Grid,
  Printer,
  Trash2,
  Upload,
} from "lucide-react";
import type { Locale } from "@/lib/i18n";
import {
  DEFAULT_GRID_OPTIONS,
  GRID_PAPER_SPECS,
  canvasToPngBlob,
  chunkItemsIntoPages,
  exportGridPagesPdf,
  getGridPaperDimsMm,
  presetToGridDims,
  renderGridPageCanvas,
  type GridPaperId,
  type GridPhotoItem,
  type GridPlannerOptions,
  type GridPresetId,
} from "@/lib/printGrid";
import { bundleFilesAsZip } from "@/lib/zipHelper";
import { createUid, formatBytes, triggerDownload } from "@/lib/utils";
import { ProgressRing } from "./ProgressRing";
import type { ScanGatePhase } from "./HolographicScanGate";

interface GridPrintStudioProps {
  locale: Locale;
  onNotify: (msg: string, kind?: "success" | "error" | "info") => void;
  onRunScan?: (phase: ScanGatePhase, action: () => void, label?: string) => void;
}

const COPY: Record<
  Locale,
  {
    addPhotos: string;
    emptyTitle: string;
    emptySub: string;
    pageLabel: (n: number, total: number) => string;
    prevPage: string;
    nextPage: string;
    movePageUp: string;
    movePageDown: string;
    gridPreset: string;
    custom: string;
    rows: string;
    cols: string;
    paperSize: string;
    orientation: string;
    portrait: string;
    landscape: string;
    widthMm: string;
    heightMm: string;
    margin: string;
    gutter: string;
    border: string;
    showCaptions: string;
    captionFilename: string;
    captionCustom: string;
    cutMarks: string;
    pageNumbers: string;
    dpi: string;
    printAll: string;
    exportPdf: string;
    exportZip: string;
    exportPng: string;
    photosList: (n: number) => string;
    clearAll: string;
    fitCover: string;
    fitContain: string;
    captionPlaceholder: string;
    pdfDone: (pages: number, size: string) => string;
    zipDone: (pages: number) => string;
    pngDone: (page: number) => string;
  }
> = {
  sw: {
    addPhotos: "Ongeza picha",
    emptyTitle: "Pakia picha za kupanga kwenye gridi",
    emptySub: "Chagua picha nyingi — kurasa mpya huundwa kiotomatiki (Ukurasa 1, 2, …).",
    pageLabel: (n, t) => `Ukurasa ${n} / ${t}`,
    prevPage: "Nyuma",
    nextPage: "Mbele",
    movePageUp: "Hamisha ukurasa juu",
    movePageDown: "Hamisha ukurasa chini",
    gridPreset: "Mpangilio wa gridi",
    custom: "Maalum",
    rows: "Safu mlalo (Rows)",
    cols: "Safu wima (Cols)",
    paperSize: "Karatasi",
    orientation: "Mwelekeo",
    portrait: "Wima",
    landscape: "Mlalo",
    widthMm: "Upana (mm)",
    heightMm: "Urefu (mm)",
    margin: "Pambizo",
    gutter: "Nafasi kati",
    border: "Mpaka",
    showCaptions: "Onyesha maelezo (Captions)",
    captionFilename: "Jina la faili",
    captionCustom: "Maalum",
    cutMarks: "Alama za kukata",
    pageNumbers: "Namba za kurasa",
    dpi: "Ubora DPI",
    printAll: "Chapisha kurasa zote",
    exportPdf: "Pakua PDF",
    exportZip: "ZIP ya PNG",
    exportPng: "PNG ukurasa huu",
    photosList: (n) => `Picha zote (${n})`,
    clearAll: "Futa zote",
    fitCover: "Jaza",
    fitContain: "Toshea",
    captionPlaceholder: "Andika maelezo…",
    pdfDone: (pages, size) => `PDF ya kurasa ${pages} imetayarishwa (${size}).`,
    zipDone: (pages) => `ZIP yenye kurasa ${pages} imepakuliwa.`,
    pngDone: (page) => `Ukurasa ${page} (PNG) umepakuliwa.`,
  },
  en: {
    addPhotos: "Add photos",
    emptyTitle: "Upload photos to build your print grid",
    emptySub: "Select multiple photos — overflow pages (Page 1, Page 2…) are created automatically.",
    pageLabel: (n, t) => `Page ${n} / ${t}`,
    prevPage: "Prev",
    nextPage: "Next",
    movePageUp: "Move page earlier",
    movePageDown: "Move page later",
    gridPreset: "Grid preset",
    custom: "Custom",
    rows: "Rows",
    cols: "Columns",
    paperSize: "Paper size",
    orientation: "Orientation",
    portrait: "Portrait",
    landscape: "Landscape",
    widthMm: "Width (mm)",
    heightMm: "Height (mm)",
    margin: "Margin",
    gutter: "Gutter / gap",
    border: "Border",
    showCaptions: "Show captions / labels",
    captionFilename: "Filename",
    captionCustom: "Custom",
    cutMarks: "Cut marks",
    pageNumbers: "Page numbers",
    dpi: "Export DPI",
    printAll: "Print all pages",
    exportPdf: "Export PDF",
    exportZip: "All pages ZIP",
    exportPng: "This page PNG",
    photosList: (n) => `Photos & cells (${n})`,
    clearAll: "Clear all",
    fitCover: "Fill",
    fitContain: "Fit",
    captionPlaceholder: "Label text…",
    pdfDone: (pages, size) => `Multi-page PDF (${pages} pages, ${size}) ready.`,
    zipDone: (pages) => `Downloaded ZIP of ${pages} page PNGs.`,
    pngDone: (page) => `Downloaded Page ${page} as PNG.`,
  },
  fr: {
    addPhotos: "Ajouter des photos",
    emptyTitle: "Importez des photos pour composer la grille",
    emptySub: "Les pages supplémentaires (Page 1, Page 2…) sont créées automatiquement.",
    pageLabel: (n, t) => `Page ${n} / ${t}`,
    prevPage: "Préc.",
    nextPage: "Suiv.",
    movePageUp: "Avancer la page",
    movePageDown: "Reculer la page",
    gridPreset: "Modèle de grille",
    custom: "Perso",
    rows: "Lignes",
    cols: "Colonnes",
    paperSize: "Papier",
    orientation: "Orientation",
    portrait: "Portrait",
    landscape: "Paysage",
    widthMm: "Largeur (mm)",
    heightMm: "Hauteur (mm)",
    margin: "Marge",
    gutter: "Espacement",
    border: "Bordure",
    showCaptions: "Afficher légendes",
    captionFilename: "Nom fichier",
    captionCustom: "Perso",
    cutMarks: "Traits de coupe",
    pageNumbers: "Numéros de page",
    dpi: "Résolution DPI",
    printAll: "Imprimer tout",
    exportPdf: "Exporter PDF",
    exportZip: "ZIP des PNG",
    exportPng: "PNG page actuelle",
    photosList: (n) => `Photos & cases (${n})`,
    clearAll: "Tout effacer",
    fitCover: "Remplir",
    fitContain: "Ajuster",
    captionPlaceholder: "Légende…",
    pdfDone: (pages, size) => `PDF multi-pages (${pages} pages, ${size}) prêt.`,
    zipDone: (pages) => `ZIP de ${pages} pages téléchargé.`,
    pngDone: (page) => `Page ${page} téléchargée en PNG.`,
  },
};

const PRESET_LIST: Array<{ id: GridPresetId; label: string }> = [
  { id: "1x2", label: "1×2" },
  { id: "2x2", label: "2×2" },
  { id: "2x3", label: "2×3" },
  { id: "3x3", label: "3×3" },
  { id: "3x4", label: "3×4" },
  { id: "custom", label: "Custom" },
];

export function GridPrintStudio({ locale, onNotify, onRunScan }: GridPrintStudioProps) {
  const c = COPY[locale];
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const previewUrlsRef = useRef<string[]>([]);

  const [items, setItems] = useState<GridPhotoItem[]>([]);
  const [options, setOptions] = useState<GridPlannerOptions>(DEFAULT_GRID_OPTIONS);
  const [activePage, setActivePage] = useState(0);
  const [busy, setBusy] = useState(false);
  const [printPageUrls, setPrintPageUrls] = useState<string[]>([]);

  useEffect(() => {
    const urls = previewUrlsRef.current;
    return () => {
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, []);

  const pages = useMemo(
    () => chunkItemsIntoPages(items, options.rows, options.cols),
    [items, options.rows, options.cols]
  );

  const safeActivePage = pages.length > 0 ? Math.min(activePage, pages.length - 1) : 0;
  const paperMm = useMemo(() => getGridPaperDimsMm(options), [options]);

  const handleAddFiles = (fileList: FileList | null) => {
    if (!fileList) return;
    const incoming = Array.from(fileList).filter(
      (f) => f.type.startsWith("image/") || /\.(jpg|jpeg|png|webp)$/i.test(f.name)
    );
    if (incoming.length === 0) return;

    const added: GridPhotoItem[] = incoming.map((file) => {
      const previewUrl = URL.createObjectURL(file);
      previewUrlsRef.current.push(previewUrl);
      return {
        id: createUid(),
        file,
        name: file.name,
        previewUrl,
        caption: file.name.replace(/\.[^.]+$/, ""),
        fit: "cover",
        alignX: 0.5,
        alignY: 0.5,
      };
    });
    const apply = () => setItems((prev) => [...prev, ...added]);
    if (onRunScan) {
      onRunScan("grid", apply, `${added.length} photo${added.length === 1 ? "" : "s"}`);
    } else {
      apply();
    }
  };

  // Render live canvas preview of active page
  useEffect(() => {
    if (pages.length === 0 || !previewCanvasRef.current) return;
    let cancelled = false;
    const pageItems = pages[safeActivePage] ?? [];
    renderGridPageCanvas(pageItems, safeActivePage, pages.length, options, 110)
      .then((rendered) => {
        if (cancelled || !previewCanvasRef.current) return;
        const target = previewCanvasRef.current;
        target.width = rendered.width;
        target.height = rendered.height;
        const ctx = target.getContext("2d");
        if (ctx) ctx.drawImage(rendered, 0, 0);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [pages, safeActivePage, options]);

  const swapPages = (fromPage: number, toPage: number) => {
    if (toPage < 0 || toPage >= pages.length || fromPage === toPage) return;
    const nextPages = [...pages];
    [nextPages[fromPage], nextPages[toPage]] = [nextPages[toPage], nextPages[fromPage]];
    setItems(nextPages.flat());
    setActivePage(toPage);
  };

  const moveItem = (idx: number, delta: number) => {
    const target = idx + delta;
    if (target < 0 || target >= items.length) return;
    setItems((prev) => {
      const next = [...prev];
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  };

  const duplicateItem = (idx: number) => {
    const orig = items[idx];
    if (!orig) return;
    const clone: GridPhotoItem = { ...orig, id: createUid() };
    setItems((prev) => [...prev.slice(0, idx + 1), clone, ...prev.slice(idx + 1)]);
  };

  const removeItem = (id: string) => {
    setItems((prev) => prev.filter((it) => it.id !== id));
  };

  const handleExportPdf = async () => {
    if (pages.length === 0 || busy) return;
    setBusy(true);
    try {
      const blob = await exportGridPagesPdf(pages, options);
      const fileName = `nagafile-grid-${options.cols}x${options.rows}-${pages.length}p.pdf`;
      const exec = () => {
        const url = URL.createObjectURL(blob);
        triggerDownload(url, fileName);
        window.setTimeout(() => URL.revokeObjectURL(url), 2000);
        onNotify(c.pdfDone(pages.length, formatBytes(blob.size)), "success");
      };
      if (onRunScan) onRunScan("grid", exec, fileName);
      else exec();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "PDF export failed.", "error");
    } finally {
      setBusy(false);
    }
  };

  const handleExportZip = async () => {
    if (pages.length === 0 || busy) return;
    setBusy(true);
    try {
      const files: Array<{ name: string; blob: Blob }> = [];
      for (let i = 0; i < pages.length; i++) {
        const canvas = await renderGridPageCanvas(pages[i], i, pages.length, options, options.dpi);
        const blob = await canvasToPngBlob(canvas);
        files.push({ name: `grid-page-${String(i + 1).padStart(2, "0")}.png`, blob });
      }
      const zip = await bundleFilesAsZip(files);
      const fileName = `nagafile-grid-pages.zip`;
      const exec = () => {
        const url = URL.createObjectURL(zip);
        triggerDownload(url, fileName);
        window.setTimeout(() => URL.revokeObjectURL(url), 2000);
        onNotify(c.zipDone(pages.length), "success");
      };
      if (onRunScan) onRunScan("grid", exec, fileName);
      else exec();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "ZIP export failed.", "error");
    } finally {
      setBusy(false);
    }
  };

  const handleExportCurrentPng = async () => {
    if (pages.length === 0 || busy) return;
    setBusy(true);
    try {
      const canvas = await renderGridPageCanvas(
        pages[safeActivePage],
        safeActivePage,
        pages.length,
        options,
        options.dpi
      );
      const blob = await canvasToPngBlob(canvas);
      const fileName = `nagafile-grid-page-${safeActivePage + 1}.png`;
      const exec = () => {
        const url = URL.createObjectURL(blob);
        triggerDownload(url, fileName);
        window.setTimeout(() => URL.revokeObjectURL(url), 1800);
        onNotify(c.pngDone(safeActivePage + 1), "success");
      };
      if (onRunScan) onRunScan("grid", exec, fileName);
      else exec();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "PNG export failed.", "error");
    } finally {
      setBusy(false);
    }
  };

  const handlePrintAll = async () => {
    if (pages.length === 0 || busy) return;
    setBusy(true);
    try {
      const urls: string[] = [];
      for (let i = 0; i < pages.length; i++) {
        const canvas = await renderGridPageCanvas(pages[i], i, pages.length, options, options.dpi);
        urls.push(canvas.toDataURL("image/png"));
      }
      const openPrint = () => {
        setPrintPageUrls(urls);
        window.setTimeout(() => window.print(), 140);
      };
      if (onRunScan) onRunScan("print", openPrint, `${pages.length} print page${pages.length === 1 ? "" : "s"}`);
      else openPrint();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Print failed.", "error");
    } finally {
      setBusy(false);
    }
  };

  const optBtn = (active: boolean) =>
    `inline-flex h-8 min-w-0 items-center justify-center rounded-lg border px-2 text-xs font-medium whitespace-nowrap transition-colors ${
      active
        ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]"
        : "border-[var(--border-hairline)] bg-[var(--canvas)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink)]"
    }`;

  const segBtn = (active: boolean) =>
    `flex-1 inline-flex h-8 min-w-0 items-center justify-center rounded-md px-2 text-xs font-medium whitespace-nowrap transition-colors ${
      active
        ? "bg-[var(--surface)] text-[var(--ink)] border border-[var(--border-hairline)] shadow-[0_1px_2px_rgba(0,0,0,0.06)]"
        : "text-[var(--ink-secondary)] border border-transparent hover:text-[var(--ink)]"
    }`;

  return (
    <>
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 print:hidden">
        {/* Left: Live Multi-Page Preview & Photo List */}
        <div className="space-y-5 lg:col-span-7 xl:col-span-8">
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
            className="sr-only"
            onChange={(e) => {
              handleAddFiles(e.target.files);
              e.target.value = "";
            }}
          />

          <div className="surface-luxury rounded-2xl p-4 sm:p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--ink)] px-3.5 text-xs font-medium text-[var(--canvas)] hover:opacity-92 whitespace-nowrap"
                >
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{c.addPhotos}</span>
                </button>
                {items.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setItems([]);
                      setActivePage(0);
                    }}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-3 text-xs font-medium text-[var(--ink-secondary)] hover:text-red-600 whitespace-nowrap"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{c.clearAll}</span>
                  </button>
                )}
              </div>

              {pages.length > 0 && (
                <div className="flex items-center gap-1.5 text-xs">
                  <button
                    type="button"
                    disabled={safeActivePage === 0}
                    onClick={() => setActivePage((p) => Math.max(0, p - 1))}
                    aria-label={c.prevPage}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] text-[var(--ink)] disabled:opacity-30"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <span className="min-w-[84px] text-center font-mono text-[var(--ink)] tabular-nums">
                    {c.pageLabel(safeActivePage + 1, pages.length)}
                  </span>
                  <button
                    type="button"
                    disabled={safeActivePage >= pages.length - 1}
                    onClick={() => setActivePage((p) => Math.min(pages.length - 1, p + 1))}
                    aria-label={c.nextPage}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] text-[var(--ink)] disabled:opacity-30"
                  >
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>

                  {pages.length > 1 && (
                    <>
                      <button
                        type="button"
                        disabled={safeActivePage === 0}
                        title={c.movePageUp}
                        onClick={() => swapPages(safeActivePage, safeActivePage - 1)}
                        className="ml-1 inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] text-[var(--ink-secondary)] hover:text-[var(--ink)] disabled:opacity-30"
                      >
                        <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        disabled={safeActivePage >= pages.length - 1}
                        title={c.movePageDown}
                        onClick={() => swapPages(safeActivePage, safeActivePage + 1)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] text-[var(--ink-secondary)] hover:text-[var(--ink)] disabled:opacity-30"
                      >
                        <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>

            {pages.length === 0 ? (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex min-h-[300px] w-full flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-subtle)]/40 px-6 py-12 text-center hover:border-[var(--ink)]"
              >
                <Grid className="mb-3 h-6 w-6 text-[var(--ink-secondary)]" aria-hidden="true" />
                <span className="text-sm font-medium text-[var(--ink)]">{c.emptyTitle}</span>
                <span className="mt-1.5 text-xs text-[var(--ink-muted)]">{c.emptySub}</span>
              </button>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-4 sm:p-6">
                  <canvas
                    ref={previewCanvasRef}
                    className="max-h-[480px] w-auto max-w-full rounded border border-[var(--border-strong)] bg-white shadow-sm"
                  />
                </div>
                <p className="text-center font-mono text-xs text-[var(--ink-muted)] tabular-nums">
                  {paperMm.widthMm}×{paperMm.heightMm} mm · {options.cols}×{options.rows} grid ·{" "}
                  {items.length} photos · {pages.length} page{pages.length === 1 ? "" : "s"}
                </p>

                {/* Page switcher strip when multi-page overflow occurs */}
                {pages.length > 1 && (
                  <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
                    {pages.map((_, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setActivePage(idx)}
                        className={optBtn(safeActivePage === idx)}
                      >
                        P{idx + 1} ({pages[idx].length})
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Per-cell queue list (alignment, captions, duplicate, reorder) */}
          {items.length > 0 && (
            <div className="surface-luxury rounded-2xl p-4 sm:p-5">
              <div className="mb-3 flex items-center justify-between text-xs">
                <span className="font-medium text-[var(--ink)]">{c.photosList(items.length)}</span>
                <span className="font-mono text-[var(--ink-muted)] tabular-nums">
                  {options.cols * options.rows}/page
                </span>
              </div>
              <div className="max-h-72 divide-y divide-[var(--border-hairline)] overflow-y-auto pr-1">
                {items.map((item, idx) => (
                  <div key={item.id} className="flex flex-wrap items-center gap-2.5 py-2.5">
                    <span className="w-6 text-center font-mono text-[11px] text-[var(--ink-muted)] tabular-nums">
                      {idx + 1}
                    </span>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.previewUrl}
                      alt={item.name}
                      className="h-10 w-10 rounded-md border border-[var(--border-hairline)] object-cover shrink-0"
                    />
                    <div className="min-w-[140px] flex-1">
                      <p className="truncate text-xs font-medium text-[var(--ink)]">{item.name}</p>
                      {options.showCaptions && options.captionStyle === "custom" && (
                        <input
                          type="text"
                          value={item.caption}
                          onChange={(e) =>
                            setItems((prev) =>
                              prev.map((row) =>
                                row.id === item.id ? { ...row, caption: e.target.value } : row
                              )
                            )
                          }
                          placeholder={c.captionPlaceholder}
                          className="mt-1 h-7 w-full rounded border border-[var(--border-hairline)] bg-[var(--canvas)] px-2 text-[11px] text-[var(--ink)]"
                        />
                      )}
                    </div>

                    {/* Per-cell fit toggle */}
                    <button
                      type="button"
                      onClick={() =>
                        setItems((prev) =>
                          prev.map((row) =>
                            row.id === item.id
                              ? { ...row, fit: row.fit === "cover" ? "contain" : "cover" }
                              : row
                          )
                        )
                      }
                      className="h-7 rounded-md border border-[var(--border-hairline)] bg-[var(--canvas)] px-2 text-[11px] font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)] whitespace-nowrap"
                    >
                      {item.fit === "cover" ? c.fitCover : c.fitContain}
                    </button>

                    {/* Cell vertical focus */}
                    <select
                      aria-label="Vertical alignment"
                      value={item.alignY}
                      onChange={(e) =>
                        setItems((prev) =>
                          prev.map((row) =>
                            row.id === item.id ? { ...row, alignY: Number(e.target.value) } : row
                          )
                        )
                      }
                      className="h-7 rounded-md border border-[var(--border-hairline)] bg-[var(--canvas)] px-1.5 text-[11px] text-[var(--ink-secondary)]"
                    >
                      <option value={0}>Top</option>
                      <option value={0.5}>Mid</option>
                      <option value={1}>Bot</option>
                    </select>

                    <div className="flex items-center gap-0.5">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveItem(idx, -1)}
                        className="rounded p-1.5 text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] disabled:opacity-30"
                      >
                        <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === items.length - 1}
                        onClick={() => moveItem(idx, 1)}
                        className="rounded p-1.5 text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] disabled:opacity-30"
                      >
                        <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => duplicateItem(idx)}
                        className="rounded p-1.5 text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)]"
                      >
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        className="rounded p-1.5 text-red-500 hover:bg-red-500/10"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: Grid Layout & Export Controls */}
        <aside className="surface-luxury space-y-5 rounded-2xl p-5 lg:col-span-5 xl:col-span-4 lg:sticky lg:top-20">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]">
              {c.gridPreset}
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {PRESET_LIST.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    if (p.id === "custom") {
                      setOptions((prev) => ({ ...prev, preset: "custom" }));
                    } else {
                      const dims = presetToGridDims(p.id);
                      setOptions((prev) => ({ ...prev, preset: p.id, ...dims }));
                      setActivePage(0);
                    }
                  }}
                  className={optBtn(options.preset === p.id)}
                >
                  {p.id === "custom" ? c.custom : p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[var(--ink-secondary)]">
                {c.rows}
              </label>
              <input
                type="number"
                min={1}
                max={8}
                value={options.rows}
                onChange={(e) =>
                  setOptions((prev) => ({
                    ...prev,
                    preset: "custom",
                    rows: Math.max(1, Math.min(8, Number(e.target.value) || 2)),
                  }))
                }
                className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-2.5 font-mono text-xs text-[var(--ink)]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[var(--ink-secondary)]">
                {c.cols}
              </label>
              <input
                type="number"
                min={1}
                max={8}
                value={options.cols}
                onChange={(e) =>
                  setOptions((prev) => ({
                    ...prev,
                    preset: "custom",
                    cols: Math.max(1, Math.min(8, Number(e.target.value) || 2)),
                  }))
                }
                className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-2.5 font-mono text-xs text-[var(--ink)]"
              />
            </div>
          </div>

          <div className="space-y-2.5 border-t border-[var(--border-hairline)] pt-4">
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-[var(--ink-secondary)]">
                  {c.paperSize}
                </label>
                <select
                  value={options.paper}
                  onChange={(e) =>
                    setOptions((prev) => ({ ...prev, paper: e.target.value as GridPaperId }))
                  }
                  className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-2.5 text-xs text-[var(--ink)]"
                >
                  {Object.values(GRID_PAPER_SPECS).map((spec) => (
                    <option key={spec.id} value={spec.id}>
                      {spec.id.toUpperCase()}
                    </option>
                  ))}
                  <option value="custom">{c.custom}</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-[var(--ink-secondary)]">
                  {c.orientation}
                </label>
                <div className="grid grid-cols-2 gap-1 rounded-lg bg-[var(--surface-subtle)] p-1">
                  <button
                    type="button"
                    onClick={() => setOptions((prev) => ({ ...prev, orientation: "portrait" }))}
                    className={segBtn(options.orientation === "portrait")}
                  >
                    {c.portrait}
                  </button>
                  <button
                    type="button"
                    onClick={() => setOptions((prev) => ({ ...prev, orientation: "landscape" }))}
                    className={segBtn(options.orientation === "landscape")}
                  >
                    {c.landscape}
                  </button>
                </div>
              </div>
            </div>

            {options.paper === "custom" && (
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[var(--ink-secondary)]">
                    {c.widthMm}
                  </label>
                  <input
                    type="number"
                    min={60}
                    max={600}
                    value={options.customWidthMm}
                    onChange={(e) =>
                      setOptions((prev) => ({
                        ...prev,
                        customWidthMm: Math.max(60, Math.min(600, Number(e.target.value) || 210)),
                      }))
                    }
                    className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-2.5 font-mono text-xs text-[var(--ink)]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[var(--ink-secondary)]">
                    {c.heightMm}
                  </label>
                  <input
                    type="number"
                    min={60}
                    max={600}
                    value={options.customHeightMm}
                    onChange={(e) =>
                      setOptions((prev) => ({
                        ...prev,
                        customHeightMm: Math.max(60, Math.min(600, Number(e.target.value) || 297)),
                      }))
                    }
                    className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-2.5 font-mono text-xs text-[var(--ink)]"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="space-y-3 border-t border-[var(--border-hairline)] pt-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="mb-1 flex justify-between text-[11px]">
                  <span className="text-[var(--ink-secondary)]">{c.margin}</span>
                  <span className="font-mono text-[var(--ink-muted)] tabular-nums">
                    {options.marginMm}mm
                  </span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={24}
                  step={1}
                  value={options.marginMm}
                  onChange={(e) =>
                    setOptions((prev) => ({ ...prev, marginMm: Number(e.target.value) }))
                  }
                  className="range-luxury"
                />
              </div>
              <div>
                <div className="mb-1 flex justify-between text-[11px]">
                  <span className="text-[var(--ink-secondary)]">{c.gutter}</span>
                  <span className="font-mono text-[var(--ink-muted)] tabular-nums">
                    {options.gutterMm}mm
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={14}
                  step={0.5}
                  value={options.gutterMm}
                  onChange={(e) =>
                    setOptions((prev) => ({ ...prev, gutterMm: Number(e.target.value) }))
                  }
                  className="range-luxury"
                />
              </div>
            </div>

            <div className="flex items-end gap-3">
              <div className="flex-1">
                <div className="mb-1 flex justify-between text-[11px]">
                  <span className="text-[var(--ink-secondary)]">{c.border}</span>
                  <span className="font-mono text-[var(--ink-muted)] tabular-nums">
                    {options.borderWidthMm.toFixed(1)}mm
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={2.4}
                  step={0.2}
                  value={options.borderWidthMm}
                  onChange={(e) =>
                    setOptions((prev) => ({ ...prev, borderWidthMm: Number(e.target.value) }))
                  }
                  className="range-luxury"
                />
              </div>
              <input
                type="color"
                aria-label={c.border}
                value={options.borderColor}
                onChange={(e) => setOptions((prev) => ({ ...prev, borderColor: e.target.value }))}
                className="h-7 w-7 cursor-pointer rounded border border-[var(--border-hairline)] bg-transparent p-0"
              />
            </div>

            <div className="space-y-2 text-xs text-[var(--ink-secondary)]">
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={options.showCaptions}
                  onChange={(e) =>
                    setOptions((prev) => ({ ...prev, showCaptions: e.target.checked }))
                  }
                  className="h-3.5 w-3.5 rounded accent-zinc-900 dark:accent-zinc-100"
                />
                <span>{c.showCaptions}</span>
              </label>

              {options.showCaptions && (
                <div className="grid grid-cols-2 gap-1 rounded-lg bg-[var(--surface-subtle)] p-1">
                  <button
                    type="button"
                    onClick={() => setOptions((prev) => ({ ...prev, captionStyle: "filename" }))}
                    className={segBtn(options.captionStyle === "filename")}
                  >
                    {c.captionFilename}
                  </button>
                  <button
                    type="button"
                    onClick={() => setOptions((prev) => ({ ...prev, captionStyle: "custom" }))}
                    className={segBtn(options.captionStyle === "custom")}
                  >
                    {c.captionCustom}
                  </button>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <label className="flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={options.showCutMarks}
                    onChange={(e) =>
                      setOptions((prev) => ({ ...prev, showCutMarks: e.target.checked }))
                    }
                    className="h-3.5 w-3.5 rounded accent-zinc-900 dark:accent-zinc-100"
                  />
                  <span>{c.cutMarks}</span>
                </label>
                <label className="flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={options.showPageNumbers}
                    onChange={(e) =>
                      setOptions((prev) => ({ ...prev, showPageNumbers: e.target.checked }))
                    }
                    className="h-3.5 w-3.5 rounded accent-zinc-900 dark:accent-zinc-100"
                  />
                  <span>{c.pageNumbers}</span>
                </label>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1 rounded-lg bg-[var(--surface-subtle)] p-1">
              {([150, 300] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setOptions((prev) => ({ ...prev, dpi: d }))}
                  className={segBtn(options.dpi === d)}
                >
                  {d} DPI
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2 border-t border-[var(--border-hairline)] pt-4">
            <motion.button
              whileTap={{ scale: 0.985 }}
              type="button"
              disabled={pages.length === 0 || busy}
              onClick={handleExportPdf}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[var(--ink)] px-4 text-sm font-medium text-[var(--canvas)] hover:opacity-92 disabled:opacity-35"
            >
              {busy ? (
                <ProgressRing percent={70} size={18} strokeWidth={2} />
              ) : (
                <FileText className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{c.exportPdf}</span>
            </motion.button>

            <button
              type="button"
              disabled={pages.length === 0 || busy}
              onClick={handlePrintAll}
              className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-3 text-xs font-medium text-[var(--ink)] hover:border-[var(--border-strong)] disabled:opacity-35"
            >
              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{c.printAll}</span>
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={pages.length === 0 || busy}
                onClick={handleExportCurrentPng}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2.5 text-xs font-medium text-[var(--ink)] hover:border-[var(--border-strong)] disabled:opacity-35 whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="truncate">{c.exportPng}</span>
              </button>
              <button
                type="button"
                disabled={pages.length === 0 || busy}
                onClick={handleExportZip}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2.5 text-xs font-medium text-[var(--ink)] hover:border-[var(--border-strong)] disabled:opacity-35 whitespace-nowrap"
              >
                <FileArchive className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="truncate">{c.exportZip}</span>
              </button>
            </div>
          </div>
        </aside>
      </div>

      {/* Multi-page print root shown only during window.print() */}
      {printPageUrls.length > 0 && (
        <div className="nagafile-print-root hidden print:block">
          {printPageUrls.map((url, idx) => (
            <div
              key={idx}
              className="nagafile-print-page"
              style={{
                width: `${paperMm.widthMm}mm`,
                height: `${paperMm.heightMm}mm`,
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={url}
                alt={`Grid print page ${idx + 1}`}
                style={{ width: "100%", height: "100%", objectFit: "contain", display: "block" }}
              />
            </div>
          ))}
        </div>
      )}
    </>
  );
}
