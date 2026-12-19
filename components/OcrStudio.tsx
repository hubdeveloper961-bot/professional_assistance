"use client";

import { useRef, useState } from "react";
import { Check, Copy, Download, ScanText, Upload } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import { sanitizeFileName, stripExtension, triggerDownload } from "@/lib/utils";
import { ProgressRing } from "./ProgressRing";
import type { ScanGatePhase } from "./HolographicScanGate";

interface OcrStudioProps {
  locale: Locale;
  onNotify: (msg: string, kind?: "success" | "error" | "info") => void;
  onRunScan?: (phase: ScanGatePhase, action: () => void, label?: string) => void;
}

const OCR_COPY: Record<
  Locale,
  {
    upload: string;
    uploadHint: string;
    langLabel: string;
    extract: string;
    working: string;
    copy: string;
    copied: string;
    downloadTxt: string;
    placeholder: string;
    done: string;
    emptyErr: string;
    error: string;
  }
> = {
  sw: {
    upload: "Pakia picha ya maandishi",
    uploadHint: "JPG · PNG · WEBP",
    langLabel: "Lugha ya maandishi",
    extract: "Soma maandishi (OCR)",
    working: "Inasoma maandishi…",
    copy: "Nakili",
    copied: "Imenakiliwa",
    downloadTxt: "Pakua .TXT",
    placeholder: "Maandishi yaliyotolewa yataonekana hapa…",
    done: "Maandishi yametolewa kikamilifu.",
    emptyErr: "Hakuna maandishi yaliyotambuliwa kwenye picha hii.",
    error: "Imeshindikana kusoma picha hii.",
  },
  en: {
    upload: "Upload image with text",
    uploadHint: "JPG · PNG · WEBP",
    langLabel: "Document language",
    extract: "Extract text (OCR)",
    working: "Recognizing text…",
    copy: "Copy",
    copied: "Copied",
    downloadTxt: "Download .TXT",
    placeholder: "Extracted text will appear here…",
    done: "Text extracted successfully.",
    emptyErr: "No readable text was detected in this image.",
    error: "Could not run OCR on this image.",
  },
  fr: {
    upload: "Importer une image avec texte",
    uploadHint: "JPG · PNG · WEBP",
    langLabel: "Langue du document",
    extract: "Extraire le texte (OCR)",
    working: "Reconnaissance en cours…",
    copy: "Copier",
    copied: "Copié",
    downloadTxt: "Télécharger .TXT",
    placeholder: "Le texte extrait s'affichera ici…",
    done: "Texte extrait avec succès.",
    emptyErr: "Aucun texte lisible détecté sur cette image.",
    error: "Impossible d'analyser cette image.",
  },
};

export function OcrStudio({ locale, onNotify, onRunScan }: OcrStudioProps) {
  const c = OCR_COPY[locale];
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [ocrLang, setOcrLang] = useState<"eng" | "swa" | "fra">(
    locale === "sw" ? "swa" : locale === "fr" ? "fra" : "eng"
  );
  const [text, setText] = useState("");
  const [isRunning, setIsRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [copied, setCopied] = useState(false);

  const handleSelectFile = (f: File) => {
    const apply = () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setFile(f);
      setPreviewUrl(URL.createObjectURL(f));
      setText("");
    };
    if (onRunScan) onRunScan("upload", apply, f.name);
    else apply();
  };

  const executeOcr = async () => {
    if (!file || isRunning) return;
    setIsRunning(true);
    setProgress(8);
    try {
      const Tesseract = await import("tesseract.js");
      const result = await Tesseract.recognize(file, ocrLang, {
        logger: (m) => {
          if (typeof m.progress === "number") {
            setProgress(Math.round(m.progress * 100));
          }
        },
      });
      const out = (result.data.text || "").trim();
      setText(out);
      if (!out) {
        onNotify(c.emptyErr, "info");
      } else {
        onNotify(c.done, "success");
      }
    } catch {
      onNotify(c.error, "error");
    } finally {
      setIsRunning(false);
      setProgress(0);
    }
  };

  const handleRunOcr = () => {
    if (!file || isRunning) return;
    if (onRunScan) onRunScan("ocr", () => void executeOcr(), file.name);
    else void executeOcr();
  };

  const handleCopy = async () => {
    if (!text) return;
    await navigator.clipboard.writeText(text).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  const handleDownloadTxt = () => {
    if (!text) return;
    const base = file ? sanitizeFileName(stripExtension(file.name)) : "nagafile-ocr";
    const fileName = `${base}.txt`;
    const exec = () => {
      const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      triggerDownload(url, fileName);
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    };
    if (onRunScan) onRunScan("download", exec, fileName);
    else exec();
  };

  return (
    <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
      {/* Left: Image Upload + Preview */}
      <div className="surface-luxury space-y-4 rounded-2xl p-5 lg:col-span-6">
        <input
          ref={fileRef}
          type="file"
          accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
          className="sr-only"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handleSelectFile(f);
            e.target.value = "";
          }}
        />
        {previewUrl ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="truncate font-medium text-[var(--ink)]">{file?.name}</span>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="inline-flex h-7 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] px-2.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)]"
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{c.upload}</span>
              </button>
            </div>
            <div className="flex items-center justify-center overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={previewUrl}
                alt={file?.name || "OCR source"}
                className="max-h-[300px] w-auto rounded object-contain"
              />
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex min-h-[220px] w-full flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-subtle)]/40 px-6 py-10 text-center hover:border-[var(--ink)] hover:bg-[var(--surface-subtle)]/70"
          >
            <ScanText className="mb-3 h-6 w-6 text-[var(--ink-secondary)]" aria-hidden="true" />
            <span className="text-sm font-medium text-[var(--ink)]">{c.upload}</span>
            <span className="mt-1.5 font-mono text-[11px] text-[var(--ink-muted)]">{c.uploadHint}</span>
          </button>
        )}

        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]">
              {c.langLabel}
            </label>
            <select
              value={ocrLang}
              onChange={(e) => setOcrLang(e.target.value as "eng" | "swa" | "fra")}
              className="h-10 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-3 text-xs text-[var(--ink)] outline-none focus:border-[var(--ink)]"
            >
              <option value="eng">English</option>
              <option value="swa">Kiswahili</option>
              <option value="fra">Français</option>
            </select>
          </div>
          <button
            type="button"
            disabled={!file || isRunning}
            onClick={handleRunOcr}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[var(--ink)] px-5 text-xs sm:text-sm font-medium text-[var(--canvas)] hover:opacity-92 disabled:opacity-35 whitespace-nowrap"
          >
            {isRunning ? (
              <>
                <ProgressRing percent={progress} size={16} strokeWidth={2} />
                <span>{c.working} {progress}%</span>
              </>
            ) : (
              <>
                <ScanText className="h-4 w-4" aria-hidden="true" />
                <span>{c.extract}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Right: Extracted Text */}
      <div className="surface-luxury space-y-4 rounded-2xl p-5 lg:col-span-6">
        <textarea
          rows={11}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={c.placeholder}
          className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--canvas)] p-3.5 font-mono text-xs leading-relaxed text-[var(--ink)] outline-none focus:border-[var(--ink)]"
        />
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={!text}
            onClick={handleCopy}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-3.5 text-xs font-medium text-[var(--ink)] hover:border-[var(--border-strong)] disabled:opacity-35"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
            ) : (
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{copied ? c.copied : c.copy}</span>
          </button>
          <button
            type="button"
            disabled={!text}
            onClick={handleDownloadTxt}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--ink)] px-4 text-xs font-medium text-[var(--canvas)] hover:opacity-92 disabled:opacity-35"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{c.downloadTxt}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
