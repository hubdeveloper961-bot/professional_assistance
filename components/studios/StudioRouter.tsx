"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { jsPDF } from "jspdf";
import { Camera, Download, X } from "lucide-react";
import { getStudioBySlug, type StudioSlug } from "@/data/tools";
import { useAppState } from "@/components/AppStateProvider";
import { ToolLayout } from "@/components/ToolLayout";
import { PdfSuiteStudio } from "@/components/PdfSuiteStudio";
import { ImageSuiteStudio } from "@/components/ImageSuiteStudio";
import { IdPhotoSuiteStudio } from "@/components/IdPhotoSuiteStudio";
import { OfficeSuiteStudio } from "@/components/OfficeSuiteStudio";
import { OcrStudio } from "@/components/OcrStudio";
import { CareerDocsBuilder } from "@/components/CareerDocsBuilder";
import { LetterBuilder } from "@/components/LetterBuilder";
import { NagaUnifiedStudio } from "@/src/components/studio/NagaUnifiedStudio";
import { DesignCanvasStudio } from "@/components/DesignCanvasStudio";
import { CreativeStudio } from "@/components/CreativeStudio";
import type { StudioWorkspaceId } from "@/src/lib/design/workspaceProfiles";
import { QrEnhancedStudio, type QrTab } from "./QrEnhancedStudio";
import { MediaEnhancedStudio, type MediaTab } from "./MediaEnhancedStudio";
import { DevStudio, type DevTab } from "./DevStudio";
import { FilesStudio, type FileTab } from "./FilesStudio";
import { TextStudio, type TextTab } from "./TextStudio";
import { BusinessStudio, type BizTab } from "./BusinessStudio";
import { EducationStudio, type EduTab } from "./EducationStudio";
import { PdfPubTransferCard, type TransferMode } from "./PdfPubTransferCard";
import {
  TOOL_ROUTE_HASH_EVENT,
  extractHashFromHref,
  extractQueryFromHref,
} from "@/src/lib/navigation/toolRoutes";
import { CitationStudio } from "@/src/components/citations/CitationStudio";
import { ExamBuilder } from "@/src/components/exams/ExamBuilder";
import { BookStudio } from "@/src/components/books/BookStudio";
import { PublishingSuiteWorkspace } from "@/src/components/publishing/PublishingSuiteWorkspace";
import type { DocumentCategory } from "@/data/documentsTemplates";
import type { DiagramTypeId } from "@/src/lib/diagrams/diagramSchemas";
import type { Locale } from "@/lib/i18n";
import type { PdfSuiteToolId } from "@/lib/pdfSuiteCatalog";
import { isValidPdfSuiteToolId } from "@/lib/pdfSuiteCatalog";
import type { ImageSuiteToolId } from "@/lib/imageSuiteCatalog";
import { isValidImageSuiteToolId } from "@/lib/imageSuiteCatalog";
import type { IdPhotoToolId } from "@/lib/idPhotoSuiteCatalog";
import { isValidIdPhotoToolId } from "@/lib/idPhotoSuiteCatalog";
import type { OfficeToolId } from "@/lib/officeSuiteCatalog";
import { isValidOfficeToolId } from "@/lib/officeSuiteCatalog";
import { ProStudioBar, type StudioWorkspaceKey } from "@/src/components/shell/ProStudioShell";

function CameraDocScanner() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [active, setActive] = useState(false);
  const [shots, setShots] = useState<string[]>([]);
  const [err, setErr] = useState("");
  const streamRef = useRef<MediaStream | null>(null);

  const startCam = async () => {
    setErr("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
      setActive(true);
    } catch {
      setErr("Camera access unavailable. You can also upload a photo below.");
    }
  };

  const stopCam = () => {
    streamRef.current?.getTracks().forEach((tr) => tr.stop());
    streamRef.current = null;
    setActive(false);
  };

  useEffect(() => () => stopCam(), []);

  const capture = () => {
    const v = videoRef.current;
    if (!v || !v.videoWidth) return;
    const c = document.createElement("canvas");
    c.width = v.videoWidth;
    c.height = v.videoHeight;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(v, 0, 0);
    setShots((prev) => [...prev, c.toDataURL("image/jpeg", 0.9)]);
  };

  const handleUpload = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") setShots((prev) => [...prev, reader.result as string]);
    };
    reader.readAsDataURL(file);
  };

  const exportPdf = () => {
    if (shots.length === 0) return;
    const doc = new jsPDF({ unit: "pt", format: "a4" });
    shots.forEach((src, idx) => {
      if (idx > 0) doc.addPage();
      doc.addImage(src, "JPEG", 24, 24, 547, 794, undefined, "FAST");
    });
    doc.save("nagafile-scanned-doc.pdf");
  };

  return (
    <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-5 space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={active ? stopCam : () => void startCam()} className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[var(--ink)] px-4 text-xs font-semibold text-[var(--canvas)]">
          <Camera className="h-4 w-4" />
          {active ? "Stop Camera" : "Open Camera Scanner"}
        </button>
        {active && (
          <button type="button" onClick={capture} className="min-h-10 rounded-lg border border-[var(--border-strong)] px-4 text-xs font-semibold">
            Capture Page
          </button>
        )}
        <label className="inline-flex min-h-10 cursor-pointer items-center rounded-lg border border-[var(--border-hairline)] px-3 text-xs font-medium hover:border-[var(--border-strong)]">
          <span>Upload Page Photo</span>
          <input type="file" accept="image/*" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) handleUpload(f); }} />
        </label>
      </div>
      {err && <p className="text-xs text-amber-600">{err}</p>}
      <video ref={videoRef} autoPlay playsInline className={`max-h-72 w-full rounded-lg bg-black ${active ? "block" : "hidden"}`} />
      {shots.length > 0 && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {shots.map((s, i) => (
              <div key={i} className="rounded-lg overflow-hidden border border-[var(--border-hairline)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={s} alt={`Scanned page ${i + 1}`} className="h-28 w-full object-cover" />
              </div>
            ))}
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={exportPdf} className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[var(--ink)] px-4 text-xs font-semibold text-[var(--canvas)]">
              <Download className="h-3.5 w-3.5" /> Save {shots.length} Page(s) as PDF
            </button>
            <button type="button" onClick={() => setShots([])} className="min-h-10 rounded-lg border border-[var(--border-hairline)] px-3 text-xs">
              Clear
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function StudioRouter({
  slug,
  initialDesignWorkspace,
}: {
  slug: StudioSlug;
  initialDesignWorkspace?: StudioWorkspaceId;
}) {
  const { locale, t, settings, runScanTask } = useAppState();
  const searchParams = useSearchParams();
  const modeParam = searchParams.get("mode");
  const tabParam = searchParams.get("tab");
  const presetParam = searchParams.get("preset");
  const stencilParam = searchParams.get("stencil");
  const studio = getStudioBySlug(slug);

  const legacyLocale: Locale = locale === "sw" || locale === "fr" ? locale : "en";

  const [pdfTool, setPdfTool] = useState<PdfSuiteToolId>("merge-pdf");
  const [pdfTab, setPdfTab] = useState<"suite" | "pub">("suite");
  const [pubMode, setPubMode] = useState<TransferMode>("pdf-to-pub");
  const [imageTool, setImageTool] = useState<ImageSuiteToolId>("image-converter");
  const [idTool, setIdTool] = useState<IdPhotoToolId>("passport-photo-maker");
  const [officeTool, setOfficeTool] = useState<OfficeToolId>("word-editor");
  const [docsTab, setDocsTab] = useState<"career" | "letters" | "office" | "ocr" | "scanner" | "exams" | "books" | "citations" | "publishing">(() => {
    const tKey = (tabParam ?? "").toLowerCase();
    if (tKey === "publishing" || tKey === "slides" || tKey === "decks" || tKey === "pptx" || tKey === "dtp") return "publishing";
    if (tKey === "letters" || tKey === "letter") return "letters";
    if (tKey === "ocr") return "ocr";
    if (tKey === "scanner") return "scanner";
    if (tKey === "office") return "office";
    if (tKey === "exams" || tKey === "exam") return "exams";
    if (tKey === "books" || tKey === "book") return "books";
    if (tKey === "citations" || tKey === "cite" || tKey === "references") return "citations";
    return "career";
  });
  const [careerCategory, setCareerCategory] = useState<DocumentCategory>(() =>
    (tabParam ?? "").toLowerCase() === "resume" ? "resume" : "cv"
  );
  const [designTab, setDesignTab] = useState<"studio" | "canvas" | "quick">(() => {
    const tKey = (tabParam ?? "").toLowerCase();
    if (tKey === "canvas") return "canvas";
    if (tKey === "quick") return "quick";
    return "studio";
  });
  const [designWorkspaceOverride, setDesignWorkspaceOverride] = useState<StudioWorkspaceId | undefined>(undefined);
  const [mediaTab, setMediaTab] = useState<MediaTab | undefined>(undefined);
  const [qrTab, setQrTab] = useState<QrTab | undefined>(undefined);
  const [devTab, setDevTab] = useState<DevTab | undefined>(undefined);
  const [fileTab, setFileTab] = useState<FileTab | undefined>(undefined);
  const [textTab, setTextTab] = useState<TextTab | undefined>(undefined);
  const [bizTab, setBizTab] = useState<BizTab | undefined>(undefined);
  const [eduTab, setEduTab] = useState<EduTab | undefined>(undefined);
  const [diagramInitial, setDiagramInitial] = useState<DiagramTypeId | undefined>(undefined);
  const [activeToolRegistryId, setActiveToolRegistryId] = useState<string | undefined>(undefined);
  const [toolResetKey, setToolResetKey] = useState<number>(0);
  const [notice, setNotice] = useState<{ text: string; kind: "info" | "success" | "error" } | null>(null);
  // Shared Pro Studio Shell layout state
  const [leftCollapsed, setLeftCollapsed] = useState(false);
  const [rightCollapsed, setRightCollapsed] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);
  const [resetSignal, setResetSignal] = useState(0);

  const handleResetStudioLayout = useCallback(() => {
    setLeftCollapsed(false);
    setRightCollapsed(false);
    setPreviewMode(false);
    setResetSignal((s) => s + 1);
  }, []);

  const applyRouteStateForSlug = useCallback((rawHash: string, rawQuery = "") => {
    const hash = rawHash.replace(/^#/, "").trim().toLowerCase();
    const qs = new URLSearchParams(rawQuery);
    const activeTab = (qs.get("tab") ?? tabParam ?? "").trim().toLowerCase();
    const activeMode = (qs.get("mode") ?? modeParam ?? "").trim().toLowerCase();
    const activePreset = (qs.get("preset") ?? presetParam ?? "").trim().toLowerCase();
    const activeStencil = (qs.get("stencil") ?? stencilParam ?? "").trim().toLowerCase();

    if (slug === "pdf") {
      if (activeMode === "pub-to-pdf" || activeMode === "pdf-to-pub") {
        setPubMode(activeMode);
        setPdfTab("pub");
      } else if (hash === "pub-transfer" || activeTab === "pub") {
        setPdfTab("pub");
      } else if (hash.startsWith("pdf-suite/")) {
        const sub = hash.slice("pdf-suite/".length);
        if (isValidPdfSuiteToolId(sub)) setPdfTool(sub);
        setPdfTab("suite");
      } else if (activePreset && isValidPdfSuiteToolId(activePreset)) {
        setPdfTool(activePreset);
        setPdfTab("suite");
      } else if (hash === "pdf") {
        setPdfTool("jpg-to-pdf");
        setPdfTab("suite");
      }
    } else if (slug === "image") {
      const candidate = activePreset || hash;
      if (isValidImageSuiteToolId(candidate)) setImageTool(candidate);
    } else if (slug === "passport") {
      const candidate = activePreset || hash;
      if (isValidIdPhotoToolId(candidate)) setIdTool(candidate);
    } else if (slug === "media") {
      const valid: MediaTab[] = ["workbench", "timeline", "studio", "subtitle-tools", "audio-tools", "frame-tools"];
      const candidate = (activeTab || hash) as MediaTab;
      if (valid.includes(candidate)) setMediaTab(candidate);
    } else if (slug === "docs") {
      const token = activeTab || hash;
      if (token === "publishing" || token === "slides" || token === "decks" || token === "pptx" || token === "dtp") setDocsTab("publishing");
      else if (token === "ocr") setDocsTab("ocr");
      else if (token === "scanner") setDocsTab("scanner");
      else if (token === "letter" || token === "letters") setDocsTab("letters");
      else if (token === "exams" || token === "exam") setDocsTab("exams");
      else if (token === "books" || token === "book") setDocsTab("books");
      else if (token === "citations" || token === "cite" || token === "references") setDocsTab("citations");
      else if (token === "resume") {
        setDocsTab("career");
        setCareerCategory("resume");
      } else if (token === "cv" || token === "career-builder" || token === "career") {
        setDocsTab("career");
        setCareerCategory("cv");
      } else if (token === "office") {
        setDocsTab("office");
        if (activePreset && isValidOfficeToolId(activePreset)) setOfficeTool(activePreset);
      } else if (isValidOfficeToolId(hash)) {
        setDocsTab("office");
        setOfficeTool(hash);
      }
    } else if (slug === "design") {
      const directWorkspaces: StudioWorkspaceId[] = ["poster", "logo", "flyer", "banner", "cards", "frame", "craft", "wire"];
      const token = activeTab || hash;
      if (token === "quick") setDesignTab("quick");
      else if (token === "fabric" || token === "canvas") setDesignTab("canvas");
      else if (activePreset && directWorkspaces.includes(activePreset as StudioWorkspaceId)) {
        setDesignTab("studio");
        setDesignWorkspaceOverride(activePreset as StudioWorkspaceId);
      } else if (directWorkspaces.includes(token as StudioWorkspaceId)) {
        setDesignTab("studio");
        setDesignWorkspaceOverride(token as StudioWorkspaceId);
      } else if (token === "diagram" || token === "studio" || token === "naga-design" || token === "prototype") {
        setDesignTab("studio");
      }
    } else if (slug === "qr") {
      const valid: QrTab[] = ["qr", "barcode", "bulk", "reader"];
      const candidate = (activeTab || hash) as QrTab;
      if (valid.includes(candidate)) setQrTab(candidate);
      else setQrTab("qr");
    } else if (slug === "dev") {
      const valid: DevTab[] = ["editor", "formatters", "encoders", "security", "css", "utils"];
      const candidate = (activeTab || hash) as DevTab;
      if (valid.includes(candidate)) setDevTab(candidate);
    } else if (slug === "files") {
      const valid: FileTab[] = ["zip", "tar", "rename", "split", "hash", "analyze"];
      const candidate = (activeTab || hash) as FileTab;
      if (valid.includes(candidate)) setFileTab(candidate);
    } else if (slug === "text") {
      const valid: TextTab[] = ["counter", "transform", "diff", "export"];
      const candidate = (activeTab || hash) as TextTab;
      if (valid.includes(candidate)) setTextTab(candidate);
    } else if (slug === "business") {
      const valid: BizTab[] = ["documents", "finance", "dates", "planner"];
      const candidate = (activeTab || hash) as BizTab;
      if (valid.includes(candidate)) setBizTab(candidate);
    } else if (slug === "education") {
      const token = activeTab || hash;
      const eduTabs: EduTab[] = ["citations", "exam", "book", "calc", "gpa", "chemistry", "study"];
      if (eduTabs.includes(token as EduTab)) {
        setEduTab(token as EduTab);
      } else if (token === "cite" || token === "references") {
        setEduTab("citations");
      } else if (token === "exams") {
        setEduTab("exam");
      } else if (token === "books") {
        setEduTab("book");
      }
    } else if (slug === "diagrams") {
      const rawDiag = activeTab || activePreset || activeStencil || hash;
      const normalized = rawDiag === "use-case" ? "usecase" : rawDiag;
      const valid: DiagramTypeId[] = ["flowchart", "erd", "uml", "usecase", "dfd", "ipo", "swimlane", "engineering"];
      if (valid.includes(normalized as DiagramTypeId)) {
        setDiagramInitial(normalized as DiagramTypeId);
      }
    }
  }, [slug, modeParam, tabParam, presetParam, stencilParam]);

  useEffect(() => {
    const syncFromLocation = () => {
      applyRouteStateForSlug(window.location.hash, window.location.search.replace(/^\?/, ""));
    };

    const onCustomRoute = (ev: Event) => {
      const detail = (ev as CustomEvent<{ href?: string; path?: string; query?: string; hash?: string }>).detail;
      if (!detail) return;
      if (!detail.path || detail.path === window.location.pathname) {
        setNotice(null);
        const nextHash = detail.hash ?? extractHashFromHref(detail.href ?? "");
        const nextQuery = detail.query ?? extractQueryFromHref(detail.href ?? "");
        applyRouteStateForSlug(nextHash, nextQuery);
        setToolResetKey((k) => k + 1);
      }
    };

    const raf = window.requestAnimationFrame(syncFromLocation);
    window.addEventListener("hashchange", syncFromLocation);
    window.addEventListener("popstate", syncFromLocation);
    window.addEventListener(TOOL_ROUTE_HASH_EVENT, onCustomRoute);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("hashchange", syncFromLocation);
      window.removeEventListener("popstate", syncFromLocation);
      window.removeEventListener(TOOL_ROUTE_HASH_EVENT, onCustomRoute);
    };
  }, [applyRouteStateForSlug]);

  const handleSelectRelated = useCallback((href: string, toolId: string) => {
    setNotice(null);
    setActiveToolRegistryId(toolId);
    const hash = extractHashFromHref(href);
    const query = extractQueryFromHref(href);
    const path = href.split(/[?#]/)[0];
    if (typeof window !== "undefined" && path === window.location.pathname) {
      applyRouteStateForSlug(hash, query);
      setToolResetKey((k) => k + 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, [applyRouteStateForSlug]);

  const handleNotify = useCallback((text: string, kind: "info" | "success" | "error" = "info") => {
    setNotice({ text, kind });
    setTimeout(() => setNotice((curr) => (curr?.text === text ? null : curr)), 4500);
  }, []);

  const inferTransferExts = useCallback((phase: string, label?: string): { fromExt?: string; toExt?: string } => {
    const extMatch = label?.match(/\.([a-z0-9]{2,5})\b/i);
    const src = extMatch?.[1]?.toUpperCase();
    if (phase === "pdf") return { fromExt: src || "PDF", toExt: "PDF" };
    if (phase === "convert") return { fromExt: src || "FILE", toExt: slug === "image" ? "WEBP" : "PDF" };
    if (phase === "compress") return { fromExt: src || (slug === "image" ? "PNG" : "PDF"), toExt: src || (slug === "image" ? "WEBP" : "PDF") };
    if (phase === "ocr") return { fromExt: src || "IMG", toExt: "TXT" };
    if (phase === "video") return { fromExt: src || "MP4", toExt: "MP4" };
    if (phase === "audio") return { fromExt: src || "WAV", toExt: "MP3" };
    if (phase === "passport") return { fromExt: src || "JPG", toExt: "PRINT" };
    if (phase === "qr") return { fromExt: "DATA", toExt: "PNG" };
    if (phase === "download") return { fromExt: undefined, toExt: src || undefined };
    return { fromExt: src, toExt: undefined };
  }, [slug]);

  const runScanInline = useCallback(
    (
      phase: unknown,
      arg2?: unknown,
      arg3?: unknown
    ) => {
      // Handle both legacy signatures: (phase, label, task) and (phase, task, label)
      const isArg2Fn = typeof arg2 === "function";
      const task = (isArg2Fn ? arg2 : arg3) as (() => unknown | Promise<unknown>) | undefined;
      const label = (isArg2Fn ? arg3 : arg2) as string | undefined;
      const phaseKey = typeof phase === "string" ? phase : "convert";

      if (phaseKey === "upload") {
        void task?.();
        return;
      }

      const { fromExt, toExt } = inferTransferExts(phaseKey, label);
      void runScanTask(
        {
          title: label || undefined,
          fileName: label && label.includes(".") ? label : undefined,
          fromExt,
          toExt,
        },
        async () => {
          if (task) await task();
        }
      );
    },
    [inferTransferExts, runScanTask]
  );

  if (!studio) return null;

  const localized = t.studios[slug];
  const note = slug === "passport" ? t.common.passportNote : undefined;

  const showProStudioBar =
    slug === "design" ||
    slug === "media" ||
    slug === "docs" ||
    slug === "education" ||
    slug === "pdf" ||
    slug === "image" ||
    slug === "diagrams";

  const activeStudioKey: StudioWorkspaceKey =
    slug === "design" && designTab === "canvas"
      ? "vector"
      : slug === "media"
      ? "media"
      : slug === "docs" || slug === "pdf" || slug === "image"
      ? "slides"
      : slug === "education"
      ? "exams"
      : "design";

  const hasSplitPanes =
    (slug === "design" && designTab === "canvas") ||
    (slug === "docs" && docsTab === "publishing");

  return (
    <ToolLayout
      toolId={`studio-${slug}`}
      activeToolId={activeToolRegistryId}
      studio={slug}
      title={localized.title}
      description={localized.short}
      note={note}
      onSelectRelated={handleSelectRelated}
    >
      {showProStudioBar && (
        <ProStudioBar
          activeWorkspace={activeStudioKey}
          defaultProjectTitle={localized.title}
          previewMode={previewMode}
          onTogglePreview={() => setPreviewMode((p) => !p)}
          leftCollapsed={previewMode || leftCollapsed}
          onToggleLeft={hasSplitPanes ? () => { setPreviewMode(false); setLeftCollapsed((v) => !v); } : undefined}
          rightCollapsed={previewMode || rightCollapsed}
          onToggleRight={hasSplitPanes ? () => { setPreviewMode(false); setRightCollapsed((v) => !v); } : undefined}
          onResetLayout={hasSplitPanes ? handleResetStudioLayout : undefined}
        />
      )}

      {notice && (
        <div
          role={notice.kind === "error" ? "alert" : "status"}
          className={`mb-4 flex items-start justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
            notice.kind === "error"
              ? "border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-300"
              : notice.kind === "success"
              ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
              : "border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-[var(--ink)]"
          }`}
        >
          <span>{notice.text}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="Dismiss notification"
            className="shrink-0 opacity-70 hover:opacity-100"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {slug === "pdf" && (
        <div className="space-y-5">
          <div className="flex flex-wrap gap-1.5 border-b border-[var(--border-hairline)] pb-3">
            <button
              type="button"
              onClick={() => setPdfTab("suite")}
              className={`min-h-9 rounded-lg border px-3 text-xs font-medium whitespace-nowrap shrink-0 ${
                pdfTab === "suite"
                  ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]"
                  : "border-[var(--border-hairline)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]"
              }`}
            >
              {t.studios.pdf.title} (45)
            </button>
            <button
              type="button"
              onClick={() => setPdfTab("pub")}
              className={`min-h-9 rounded-lg border px-3 text-xs font-medium whitespace-nowrap shrink-0 ${
                pdfTab === "pub"
                  ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]"
                  : "border-[var(--border-hairline)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]"
              }`}
            >
              {t.pub.pdfToPub} / {t.pub.pubToPdf}
            </button>
          </div>

          {pdfTab === "pub" ? (
            <PdfPubTransferCard initialMode={pubMode} />
          ) : (
            <PdfSuiteStudio
              locale={legacyLocale}
              uxMode="pro"
              autoDownload={settings.autoDownload}
              multiDownloadMode={settings.defaultZipExport ? "zip" : "sequential"}
              activePdfTool={pdfTool}
              onSelectPdfTool={setPdfTool}
              onRunScan={runScanInline}
              onNotify={handleNotify}
            />
          )}
        </div>
      )}

      {slug === "image" && (
        <ImageSuiteStudio
          locale={legacyLocale}
          uxMode="pro"
          autoDownload={settings.autoDownload}
          multiDownloadMode={settings.defaultZipExport ? "zip" : "sequential"}
          activeImageTool={imageTool}
          onSelectImageTool={setImageTool}
          onRunScan={runScanInline}
          onNotify={handleNotify}
        />
      )}

      {slug === "passport" && (
        <IdPhotoSuiteStudio
          locale={legacyLocale}
          activeIdPhotoTool={idTool}
          onSelectIdPhotoTool={setIdTool}
          onRunScan={runScanInline}
          onNotify={handleNotify}
          autoDownload={settings.autoDownload}
        />
      )}

      {slug === "media" && (
        <MediaEnhancedStudio
          key={`media-${mediaTab ?? "default"}-${toolResetKey}`}
          locale={legacyLocale}
          initialTab={mediaTab}
          onNotify={handleNotify}
        />
      )}

      {slug === "docs" && (
        <div className="space-y-5">
          <div className="flex flex-wrap gap-1.5 border-b border-[var(--border-hairline)] pb-3 print:hidden">
            {[
              { id: "publishing", label: "Publishing & Decks (108)" },
              { id: "career", label: "CV & Resume Builder (22)" },
              { id: "letters", label: "Official Letters Engine (14)" },
              { id: "exams", label: "Exam Builder" },
              { id: "books", label: "Book Studio" },
              { id: "citations", label: "Citations" },
              { id: "office", label: "Office & Data Suite (29)" },
              { id: "ocr", label: "Offline OCR (tesseract.js)" },
              { id: "scanner", label: "Camera Document Scanner" },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() =>
                  setDocsTab(
                    item.id as "career" | "letters" | "office" | "ocr" | "scanner" | "exams" | "books" | "citations" | "publishing"
                  )
                }
                className={`min-h-9 rounded-lg border px-3 text-xs font-medium whitespace-nowrap shrink-0 ${
                  docsTab === item.id
                    ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]"
                    : "border-[var(--border-hairline)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {docsTab === "publishing" && (
            <PublishingSuiteWorkspace
              key={`docs-pub-${toolResetKey}`}
              onNotify={handleNotify}
              leftCollapsed={previewMode || leftCollapsed}
              rightCollapsed={previewMode || rightCollapsed}
              resetSignal={resetSignal}
            />
          )}
          {docsTab === "career" && (
            <CareerDocsBuilder
              key={`career-${careerCategory}-${toolResetKey}`}
              initialCategory={careerCategory}
              onNotify={handleNotify}
            />
          )}
          {docsTab === "letters" && (
            <LetterBuilder key={`letters-${toolResetKey}`} onNotify={handleNotify} />
          )}
          {docsTab === "exams" && (
            <ExamBuilder key={`docs-exams-${toolResetKey}`} onNotify={handleNotify} />
          )}
          {docsTab === "books" && (
            <BookStudio key={`docs-books-${toolResetKey}`} onNotify={handleNotify} />
          )}
          {docsTab === "citations" && (
            <CitationStudio key={`docs-citations-${toolResetKey}`} onNotify={handleNotify} />
          )}
          {docsTab === "office" && (
            <OfficeSuiteStudio
              locale={legacyLocale}
              activeOfficeTool={officeTool}
              onSelectOfficeTool={setOfficeTool}
              onRunScan={runScanInline}
              onNotify={handleNotify}
              autoDownload={settings.autoDownload}
            />
          )}
          {docsTab === "ocr" && <OcrStudio locale={legacyLocale} onNotify={handleNotify} />}
          {docsTab === "scanner" && <CameraDocScanner />}
        </div>
      )}

      {slug === "design" && (
        <div className="space-y-5">
          <div className="flex flex-wrap gap-1.5 border-b border-[var(--border-hairline)] pb-3">
            {[
              { id: "studio", label: "Unified Studio (Frame · Craft · Wire · Diagram)" },
              { id: "canvas", label: "Quick Vector Canvas" },
              { id: "quick", label: "Meme, Sticker & WA Tools" },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setDesignTab(item.id as "studio" | "canvas" | "quick")}
                className={`min-h-9 rounded-lg border px-3 text-xs font-medium whitespace-nowrap shrink-0 ${
                  designTab === item.id
                    ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]"
                    : "border-[var(--border-hairline)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
          {designTab === "studio" ? (
            <NagaUnifiedStudio
              onNotify={handleNotify}
              initialWorkspace={designWorkspaceOverride ?? initialDesignWorkspace}
            />
          ) : designTab === "canvas" ? (
            <DesignCanvasStudio
              onNotify={handleNotify}
              leftCollapsed={previewMode || leftCollapsed}
              rightCollapsed={previewMode || rightCollapsed}
              resetSignal={resetSignal}
            />
          ) : (
            <CreativeStudio
              locale={legacyLocale}
              autoDownload={settings.autoDownload}
              onNotify={handleNotify}
            />
          )}
        </div>
      )}

      {slug === "qr" && (
        <QrEnhancedStudio
          key={`qr-${qrTab ?? "default"}-${toolResetKey}`}
          locale={legacyLocale}
          initialTab={qrTab}
          onNotify={handleNotify}
        />
      )}
      {slug === "dev" && <DevStudio key={`dev-${devTab ?? "default"}-${toolResetKey}`} initialTab={devTab} />}
      {slug === "files" && <FilesStudio key={`files-${fileTab ?? "default"}-${toolResetKey}`} initialTab={fileTab} />}
      {slug === "text" && <TextStudio key={`text-${textTab ?? "default"}-${toolResetKey}`} initialTab={textTab} />}
      {slug === "business" && <BusinessStudio key={`biz-${bizTab ?? "default"}-${toolResetKey}`} initialTab={bizTab} />}
      {slug === "education" && (
        <EducationStudio
          key={`edu-${eduTab ?? "default"}-${toolResetKey}`}
          initialTab={eduTab}
          onNotify={handleNotify}
        />
      )}
      {slug === "diagrams" && (
        <NagaUnifiedStudio
          key={`diag-${diagramInitial ?? "default"}-${toolResetKey}`}
          onNotify={handleNotify}
          initialTab="diagram"
          initialDiagramType={diagramInitial}
        />
      )}
    </ToolLayout>
  );
}
