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
import { QrEnhancedStudio } from "./QrEnhancedStudio";
import { MediaEnhancedStudio } from "./MediaEnhancedStudio";
import { DevStudio } from "./DevStudio";
import { FilesStudio } from "./FilesStudio";
import { TextStudio } from "./TextStudio";
import { BusinessStudio } from "./BusinessStudio";
import { EducationStudio, type EduTab } from "./EducationStudio";
import { PdfPubTransferCard, type TransferMode } from "./PdfPubTransferCard";
import type { Locale } from "@/lib/i18n";
import type { PdfSuiteToolId } from "@/lib/pdfSuiteCatalog";
import { isValidPdfSuiteToolId } from "@/lib/pdfSuiteCatalog";
import type { ImageSuiteToolId } from "@/lib/imageSuiteCatalog";
import { isValidImageSuiteToolId } from "@/lib/imageSuiteCatalog";
import type { IdPhotoToolId } from "@/lib/idPhotoSuiteCatalog";
import { isValidIdPhotoToolId } from "@/lib/idPhotoSuiteCatalog";
import type { OfficeToolId } from "@/lib/officeSuiteCatalog";
import { isValidOfficeToolId } from "@/lib/officeSuiteCatalog";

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
  const studio = getStudioBySlug(slug);

  const legacyLocale: Locale = locale === "sw" || locale === "fr" ? locale : "en";

  const [pdfTool, setPdfTool] = useState<PdfSuiteToolId>("merge-pdf");
  const [pdfTab, setPdfTab] = useState<"suite" | "pub">("suite");
  const [pubMode, setPubMode] = useState<TransferMode>("pdf-to-pub");
  const [imageTool, setImageTool] = useState<ImageSuiteToolId>("image-converter");
  const [idTool, setIdTool] = useState<IdPhotoToolId>("passport-photo-maker");
  const [officeTool, setOfficeTool] = useState<OfficeToolId>("word-editor");
  const [docsTab, setDocsTab] = useState<"career" | "letters" | "office" | "ocr" | "scanner">("career");
  const [designTab, setDesignTab] = useState<"studio" | "canvas" | "quick">("studio");
  const [designWorkspaceOverride, setDesignWorkspaceOverride] = useState<StudioWorkspaceId | undefined>(undefined);
  const [eduTab, setEduTab] = useState<EduTab | undefined>(undefined);
  const [notice, setNotice] = useState<{ text: string; kind: "info" | "success" | "error" } | null>(null);

  useEffect(() => {
    const syncFromLocation = () => {
      const hash = window.location.hash.replace(/^#/, "");
      if (slug === "pdf") {
        if (modeParam === "pub-to-pdf" || modeParam === "pdf-to-pub") {
          setPubMode(modeParam);
          setPdfTab("pub");
        } else if (hash === "pub-transfer") {
          setPdfTab("pub");
        } else if (hash.startsWith("pdf-suite/")) {
          const sub = hash.slice("pdf-suite/".length);
          if (isValidPdfSuiteToolId(sub)) setPdfTool(sub);
          setPdfTab("suite");
        }
      } else if (slug === "image" && isValidImageSuiteToolId(hash)) {
        setImageTool(hash);
      } else if (slug === "passport" && isValidIdPhotoToolId(hash)) {
        setIdTool(hash);
      } else if (slug === "docs") {
        if (hash === "ocr") setDocsTab("ocr");
        else if (hash === "scanner") setDocsTab("scanner");
        else if (hash === "letter" || hash === "letters") setDocsTab("letters");
        else if (hash === "career-builder" || hash === "cv" || hash === "resume") setDocsTab("career");
        else if (isValidOfficeToolId(hash)) {
          setDocsTab("office");
          setOfficeTool(hash);
        }
      } else if (slug === "design") {
        const directWorkspaces: StudioWorkspaceId[] = ["poster", "flyer", "banner", "cards", "frame", "craft", "wire"];
        if (hash === "quick") setDesignTab("quick");
        else if (hash === "fabric") setDesignTab("canvas");
        else if (directWorkspaces.includes(hash as StudioWorkspaceId)) {
          setDesignTab("studio");
          setDesignWorkspaceOverride(hash as StudioWorkspaceId);
        } else if (hash === "canvas" || hash === "studio" || hash === "naga-design" || hash === "prototype") {
          setDesignTab("studio");
        }
      } else if (slug === "education") {
        const eduTabs: EduTab[] = ["citations", "exam", "book", "calc", "gpa", "chemistry", "study"];
        if (eduTabs.includes(hash as EduTab)) {
          setEduTab(hash as EduTab);
        } else if (hash === "cite" || hash === "references") {
          setEduTab("citations");
        } else if (hash === "exams") {
          setEduTab("exam");
        } else if (hash === "books") {
          setEduTab("book");
        }
      }
    };

    const raf = window.requestAnimationFrame(syncFromLocation);
    window.addEventListener("hashchange", syncFromLocation);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("hashchange", syncFromLocation);
    };
  }, [slug, modeParam]);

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

  return (
    <ToolLayout
      toolId={`studio-${slug}`}
      studio={slug}
      title={localized.title}
      description={localized.short}
      note={note}
    >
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

      {slug === "media" && <MediaEnhancedStudio locale={legacyLocale} onNotify={handleNotify} />}

      {slug === "docs" && (
        <div className="space-y-5">
          <div className="flex flex-wrap gap-1.5 border-b border-[var(--border-hairline)] pb-3 print:hidden">
            {[
              { id: "career", label: "CV & Resume Builder (13)" },
              { id: "letters", label: "Official Letters Engine (12)" },
              { id: "office", label: "Office & Data Suite (29)" },
              { id: "ocr", label: "Offline OCR (tesseract.js)" },
              { id: "scanner", label: "Camera Document Scanner" },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setDocsTab(item.id as "career" | "letters" | "office" | "ocr" | "scanner")}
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

          {docsTab === "career" && <CareerDocsBuilder onNotify={handleNotify} />}
          {docsTab === "letters" && <LetterBuilder onNotify={handleNotify} />}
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
            <DesignCanvasStudio onNotify={handleNotify} />
          ) : (
            <CreativeStudio
              locale={legacyLocale}
              autoDownload={settings.autoDownload}
              onNotify={handleNotify}
            />
          )}
        </div>
      )}

      {slug === "qr" && <QrEnhancedStudio locale={legacyLocale} onNotify={handleNotify} />}
      {slug === "dev" && <DevStudio />}
      {slug === "files" && <FilesStudio />}
      {slug === "text" && <TextStudio />}
      {slug === "business" && <BusinessStudio />}
      {slug === "education" && <EducationStudio initialTab={eduTab} onNotify={handleNotify} />}
      {slug === "diagrams" && <NagaUnifiedStudio onNotify={handleNotify} initialTab="diagram" />}
    </ToolLayout>
  );
}
