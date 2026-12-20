"use client";

import { useEffect, useState } from "react";
import JSZip from "jszip";
import { jsPDF } from "jspdf";
import { ArrowRightLeft, Download, FileUp, Info } from "lucide-react";
import { useAppState } from "@/components/AppStateProvider";

export type TransferMode = "pdf-to-pub" | "pub-to-pdf";

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

function escapeXml(str: string): string {
  return str
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function extractReadableStringsFromBinary(bytes: Uint8Array): string[] {
  const chunks: string[] = [];
  let asciiBuf = "";

  for (let i = 0; i < bytes.length; i++) {
    const b = bytes[i];
    if ((b >= 32 && b <= 126) || b === 10 || b === 9) {
      asciiBuf += String.fromCharCode(b);
    } else {
      if (asciiBuf.trim().length >= 8) {
        chunks.push(asciiBuf.trim());
      }
      asciiBuf = "";
    }
  }
  if (asciiBuf.trim().length >= 8) chunks.push(asciiBuf.trim());

  // Best-effort UTF-16LE scan for embedded Microsoft Publisher text blocks
  let u16Buf = "";
  for (let i = 0; i + 1 < bytes.length; i += 2) {
    const lo = bytes[i];
    const hi = bytes[i + 1];
    if (hi === 0 && ((lo >= 32 && lo <= 126) || lo === 10 || lo === 13)) {
      u16Buf += lo === 13 ? "\n" : String.fromCharCode(lo);
    } else {
      if (u16Buf.trim().length >= 10) {
        chunks.push(u16Buf.trim());
      }
      u16Buf = "";
    }
  }
  if (u16Buf.trim().length >= 10) chunks.push(u16Buf.trim());

  // Deduplicate and filter obvious binary/metadata noise
  const seen = new Set<string>();
  const cleaned: string[] = [];
  for (const raw of chunks) {
    const line = raw.replace(/\s+/g, " ").trim();
    if (line.length < 6) continue;
    if (/^[A-Za-z0-9+/=]{24,}$/.test(line)) continue;
    if (/^(Root Entry|CompObj|Contents|SummaryInformation|DocumentSummaryInformation|Quill|Escher)/i.test(line)) {
      continue;
    }
    if (!/[A-Za-z]{3,}/.test(line)) continue;
    if (!seen.has(line)) {
      seen.add(line);
      cleaned.push(line);
    }
    if (cleaned.length >= 400) break;
  }
  return cleaned;
}

export function PdfPubTransferCard({
  initialMode = "pdf-to-pub",
}: {
  initialMode?: TransferMode;
}) {
  const { t, translate, runScanTask } = useAppState();
  const [mode, setMode] = useState<TransferMode>(initialMode);
  const [file, setFile] = useState<File | null>(null);
  const [summary, setSummary] = useState<string>("");
  const [lastBlob, setLastBlob] = useState<{ blob: Blob; name: string } | null>(null);

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      setMode(initialMode);
      setFile(null);
      setSummary("");
      setLastBlob(null);
    });
    return () => window.cancelAnimationFrame(raf);
  }, [initialMode]);

  const handleConvert = async () => {
    if (!file) return;
    setSummary("");
    setLastBlob(null);

    if (mode === "pdf-to-pub") {
      await runScanTask(
        {
          title: t.pub.pdfToPub,
          fileName: file.name,
          fromExt: "PDF",
          toExt: "PUB",
          note: t.scan.pubNote,
        },
        async ({ signal, setProgress }) => {
          const buffer = await file.arrayBuffer();
          if (signal.aborted) return;
          setProgress(12);

          const pdfjs = await import("pdfjs-dist");
          if (typeof window !== "undefined" && !pdfjs.GlobalWorkerOptions.workerSrc) {
            pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;
          }

          const doc = await pdfjs.getDocument({ data: buffer }).promise;
          const totalPages = doc.numPages;
          const pages: Array<{ index: number; width: number; height: number; text: string }> = [];

          for (let i = 1; i <= totalPages; i++) {
            if (signal.aborted) return;
            const page = await doc.getPage(i);
            const vp = page.getViewport({ scale: 1 });
            const content = await page.getTextContent();
            const text = content.items
              .map((it) => ("str" in it ? it.str : ""))
              .join(" ")
              .replace(/\s+/g, " ")
              .trim();
            pages.push({
              index: i,
              width: Math.round(vp.width),
              height: Math.round(vp.height),
              text,
            });
            setProgress(12 + Math.round((i / totalPages) * 70));
          }

          const zip = new JSZip();
          const manifest = {
            format: "nagafile-open-pub",
            version: "1.0",
            sourceFile: file.name,
            pageCount: pages.length,
            compatibilityNote:
              "Structured open publishing package (.pub). Proprietary Microsoft Publisher binary editing requires desktop Publisher.",
            pages: pages.map((p) => ({
              page: p.index,
              widthPt: p.width,
              heightPt: p.height,
              textFile: `pages/page-${p.index}.txt`,
            })),
          };

          zip.file("manifest.json", JSON.stringify(manifest, null, 2));
          zip.file(
            "styles.css",
            "body{font-family:system-ui,sans-serif;line-height:1.5;color:#111;margin:24px;}section{border:1px solid #ddd;padding:20px;margin-bottom:18px;border-radius:8px;page-break-after:always;}"
          );

          const xhtmlSections = pages
            .map(
              (p) =>
                `  <section data-page="${p.index}" data-width="${p.width}" data-height="${p.height}">\n    <h2>Page ${p.index}</h2>\n    <p>${escapeXml(
                  p.text || "(Visual / image-based page — no embedded text layer detected.)"
                )}</p>\n  </section>`
            )
            .join("\n");

          zip.file(
            "content.xhtml",
            `<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE html>\n<html xmlns="http://www.w3.org/1999/xhtml">\n<head>\n  <meta charset="utf-8" />\n  <title>${escapeXml(
              file.name
            )}</title>\n  <link rel="stylesheet" href="styles.css" />\n</head>\n<body>\n${xhtmlSections}\n</body>\n</html>`
          );

          for (const p of pages) {
            zip.file(`pages/page-${p.index}.txt`, p.text);
          }

          setProgress(92);
          const outBlob = await zip.generateAsync({ type: "blob" });
          const base = file.name.replace(/\.pdf$/i, "") || "document";
          const outName = `${base}.pub`;

          setLastBlob({ blob: outBlob, name: outName });
          setSummary(translate("pub.pagesExtracted", { count: totalPages }));
          downloadBlob(outBlob, outName);
        }
      );
      return;
    }

    // PUB -> PDF (best-effort client parser for open .pub ZIP packages and binary OLE .pub streams)
    await runScanTask(
      {
        title: t.pub.pubToPdf,
        fileName: file.name,
        fromExt: "PUB",
        toExt: "PDF",
        note: t.scan.pubNote,
      },
      async ({ signal, setProgress }) => {
        const buffer = await file.arrayBuffer();
        if (signal.aborted) return;
        setProgress(18);

        const bytes = new Uint8Array(buffer);
        const sections: Array<{ heading: string; body: string }> = [];

        // Attempt open-container ZIP .pub first
        let parsedAsZip = false;
        if (bytes.length >= 2 && bytes[0] === 0x50 && bytes[1] === 0x4b) {
          try {
            const zip = await JSZip.loadAsync(buffer);
            const manifestFile = zip.file("manifest.json");
            const pageFiles = Object.keys(zip.files)
              .filter((k) => /^pages\/page-\d+\.txt$/i.test(k))
              .sort((a, b) => {
                const na = parseInt(a.match(/\d+/)?.[0] ?? "0", 10);
                const nb = parseInt(b.match(/\d+/)?.[0] ?? "0", 10);
                return na - nb;
              });

            if (pageFiles.length > 0) {
              for (const key of pageFiles) {
                const text = await zip.files[key].async("string");
                const num = key.match(/\d+/)?.[0] ?? "1";
                sections.push({
                  heading: `Page ${num}`,
                  body: text.trim() || "(No text layer on this page.)",
                });
              }
              parsedAsZip = true;
            } else if (manifestFile || zip.file("content.xhtml")) {
              const xhtml = await zip.file("content.xhtml")?.async("string");
              if (xhtml) {
                const stripped = xhtml
                  .replace(/<style[\s\S]*?<\/style>/gi, " ")
                  .replace(/<script[\s\S]*?<\/script>/gi, " ")
                  .replace(/<[^>]+>/g, " ")
                  .replace(/\s+/g, " ")
                  .trim();
                sections.push({
                  heading: "Extracted Publisher Content",
                  body: stripped || "(Empty XHTML package.)",
                });
                parsedAsZip = true;
              }
            }
          } catch {
            // Fall through to binary OLE/stream recovery
          }
        }

        setProgress(52);
        if (signal.aborted) return;

        if (!parsedAsZip) {
          const recovered = extractReadableStringsFromBinary(bytes);
          if (recovered.length > 0) {
            sections.push({
              heading: "Recovered Text & Metadata (Best-Effort)",
              body: recovered.join("\n\n"),
            });
          } else {
            sections.push({
              heading: "Compatibility Summary",
              body: `File: ${file.name}\nSize: ${(bytes.length / 1024).toFixed(1)} KB\n\nNo plain-text stream could be recovered directly in the browser from this proprietary binary .pub file.`,
            });
          }
        }

        setProgress(78);
        const pdf = new jsPDF({ unit: "pt", format: "a4" });
        const pageW = pdf.internal.pageSize.getWidth();
        const pageH = pdf.internal.pageSize.getHeight();
        const margin = 44;
        const maxW = pageW - margin * 2;

        sections.forEach((sec, idx) => {
          if (idx > 0) pdf.addPage();
          let y = margin;
          pdf.setFont("helvetica", "bold");
          pdf.setFontSize(13);
          pdf.text(sec.heading, margin, y);
          y += 16;

          pdf.setFont("helvetica", "normal");
          pdf.setFontSize(9);
          pdf.setTextColor(110);
          pdf.text(`Source: ${file.name}`, margin, y);
          y += 18;

          pdf.setTextColor(25);
          pdf.setFontSize(10.5);
          const lines = pdf.splitTextToSize(sec.body, maxW) as string[];
          for (const line of lines) {
            if (y > pageH - margin) {
              pdf.addPage();
              y = margin;
            }
            pdf.text(line, margin, y);
            y += 14;
          }
        });

        setProgress(94);
        const blob = pdf.output("blob");
        const base = file.name.replace(/\.pub$/i, "") || "publication";
        const outName = `${base}.pdf`;

        setLastBlob({ blob, name: outName });
        setSummary(translate("pub.pagesExtracted", { count: pdf.getNumberOfPages() }));
        downloadBlob(blob, outName);
      }
    );
  };

  return (
    <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface)]/95 p-4 sm:p-6 space-y-5 shadow-[var(--elevation-soft)]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[var(--border-hairline)]">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <ArrowRightLeft className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
            <h2 className="font-display text-base sm:text-lg font-semibold text-[var(--ink)]">
              {t.pub.title}
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-[var(--ink-secondary)] max-w-2xl">
            {t.pub.subtitle}
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {(["pdf-to-pub", "pub-to-pdf"] as TransferMode[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                setMode(m);
                setFile(null);
                setSummary("");
                setLastBlob(null);
              }}
              className={`min-h-9 rounded-lg border px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                mode === m
                  ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]"
                  : "border-[var(--border-hairline)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]"
              }`}
            >
              {m === "pdf-to-pub" ? t.pub.pdfToPub : t.pub.pubToPdf}
            </button>
          ))}
        </div>
      </div>

      {/* File picker zone */}
      <label className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-subtle)]/70 p-6 sm:p-8 text-center cursor-pointer transition-colors hover:border-[var(--ink)]">
        <FileUp className="h-6 w-6 text-[var(--ink-secondary)]" aria-hidden="true" />
        <span className="text-xs sm:text-sm font-medium text-[var(--ink)]">
          {file
            ? translate("pub.ready", { name: file.name })
            : mode === "pdf-to-pub"
            ? t.pub.dropPdf
            : t.pub.dropPub}
        </span>
        <span className="font-mono text-[11px] text-[var(--ink-muted)]">
          {mode === "pdf-to-pub" ? ".PDF → .PUB" : ".PUB → .PDF"}
        </span>
        <input
          type="file"
          accept={mode === "pdf-to-pub" ? ".pdf,application/pdf" : ".pub"}
          className="sr-only"
          onChange={(e) => {
            const f = e.target.files?.[0] ?? null;
            setFile(f);
            setSummary("");
            setLastBlob(null);
          }}
        />
      </label>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={!file}
            onClick={() => void handleConvert()}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[var(--ink)] px-5 text-xs font-semibold text-[var(--canvas)] transition-opacity hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <ArrowRightLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.pub.convertBtn}</span>
          </button>

          {lastBlob && (
            <button
              type="button"
              onClick={() => downloadBlob(lastBlob.blob, lastBlob.name)}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-emerald-600/40 bg-emerald-500/10 px-4 text-xs font-semibold text-emerald-700 dark:text-emerald-300"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{lastBlob.name}</span>
            </button>
          )}
        </div>

        {summary && (
          <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
            {summary}
          </p>
        )}
      </div>

      {/* Transparent client-side compatibility notice */}
      <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs leading-relaxed text-amber-900 dark:text-amber-200">
        <Info className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
        <p>{t.pub.note}</p>
      </div>
    </div>
  );
}
