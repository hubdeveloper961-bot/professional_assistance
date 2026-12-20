"use client";

import { useEffect, useMemo, useState } from "react";
import { marked } from "marked";
import { jsPDF } from "jspdf";
import { Check, Copy, Download } from "lucide-react";

export type TextTab = "counter" | "transform" | "diff" | "export";

function slugify(s: string) {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

function toTitleCase(s: string) {
  return s.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
}

function toCamelCase(s: string) {
  return s
    .toLowerCase()
    .replace(/[^a-zA-Z0-9]+(.)/g, (_, chr: string) => chr.toUpperCase());
}

export function TextStudio({ initialTab }: { initialTab?: TextTab } = {}) {
  const [tab, setTab] = useState<TextTab>(initialTab ?? "counter");

  useEffect(() => {
    if (initialTab) {
      const raf = window.requestAnimationFrame(() => setTab(initialTab));
      return () => window.cancelAnimationFrame(raf);
    }
    const h = window.location.hash.replace(/^#/, "");
    if (["counter", "transform", "diff", "export"].includes(h)) {
      const raf = window.requestAnimationFrame(() => setTab(h as TextTab));
      return () => window.cancelAnimationFrame(raf);
    }
  }, [initialTab]);
  const [text, setText] = useState(
    "NagaFile keeps every document private inside your browser.\nWrite, count, clean, sort, and export with zero uploads."
  );
  const [diffA, setDiffA] = useState("Line one\nLine two\nLine three");
  const [diffB, setDiffB] = useState("Line one\nLine TWO edited\nLine three\nLine four");
  const [copied, setCopied] = useState(false);

  const stats = useMemo(() => {
    const trimmed = text.trim();
    const words = trimmed ? trimmed.split(/\s+/).length : 0;
    const chars = text.length;
    const charsNoSpaces = text.replace(/\s/g, "").length;
    const sentences = trimmed ? (trimmed.match(/[.!?]+(\s|$)/g) || []).length || 1 : 0;
    const paragraphs = trimmed ? trimmed.split(/\n\s*\n/).filter(Boolean).length : 0;
    const lines = text ? text.split("\n").length : 0;
    const readMin = Math.max(1, Math.ceil(words / 200));
    return { words, chars, charsNoSpaces, sentences, paragraphs, lines, readMin };
  }, [text]);

  const htmlPreview = useMemo(() => marked.parse(text, { async: false }) as string, [text]);

  const copyText = async (val: string) => {
    try {
      await navigator.clipboard.writeText(val);
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {
      // ignore
    }
  };

  const exportPdf = () => {
    const doc = new jsPDF({ unit: "pt", format: "a4" });
    doc.setFont("helvetica", "normal");
    doc.setFontSize(12);
    const wrapped = doc.splitTextToSize(text || " ", 515);
    doc.text(wrapped, 40, 56);
    doc.save("nagafile-text.pdf");
  };

  const exportPng = () => {
    const canvas = document.createElement("canvas");
    const lines = text.split("\n");
    canvas.width = 1080;
    canvas.height = Math.max(400, 120 + lines.length * 36);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#09090b";
    ctx.font = "24px system-ui, sans-serif";
    lines.forEach((line, i) => {
      ctx.fillText(line.slice(0, 76), 56, 76 + i * 36);
    });
    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = "nagafile-text.png";
    a.click();
  };

  const diffRows = useMemo(() => {
    const a = diffA.split("\n");
    const b = diffB.split("\n");
    const max = Math.max(a.length, b.length);
    return Array.from({ length: max }, (_, i) => ({
      n: i + 1,
      left: a[i] ?? "",
      right: b[i] ?? "",
      same: (a[i] ?? "") === (b[i] ?? ""),
    }));
  }, [diffA, diffB]);

  const tabs: Array<{ id: TextTab; label: string }> = [
    { id: "counter", label: "Word Counter" },
    { id: "transform", label: "Case / Slug / Clean" },
    { id: "diff", label: "Diff Checker" },
    { id: "export", label: "MD ↔ HTML / PDF" },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-1.5 border-b border-[var(--border-hairline)] pb-3">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`min-h-9 rounded-lg border px-3 text-xs font-medium whitespace-nowrap shrink-0 ${
              tab === item.id
                ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]"
                : "border-[var(--border-hairline)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {(tab === "counter" || tab === "transform") && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
            {[
              ["Words", stats.words],
              ["Chars", stats.chars],
              ["No spaces", stats.charsNoSpaces],
              ["Sentences", stats.sentences],
              ["Paragraphs", stats.paragraphs],
              ["Lines", stats.lines],
              ["Read time", `${stats.readMin}m`],
            ].map(([label, val]) => (
              <div key={String(label)} className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-3">
                <p className="text-[11px] text-[var(--ink-muted)]">{label}</p>
                <p className="font-display text-lg font-semibold tabular-nums text-[var(--ink)]">{val}</p>
              </div>
            ))}
          </div>

          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={10}
            className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] p-4 text-sm text-[var(--ink)] focus:outline-none focus:ring-2 focus:ring-[var(--ink)]/15"
          />

          <div className="flex flex-wrap gap-1.5">
            <button type="button" onClick={() => setText(text.toUpperCase())} className="min-h-9 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-xs font-medium">UPPERCASE</button>
            <button type="button" onClick={() => setText(text.toLowerCase())} className="min-h-9 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-xs font-medium">lowercase</button>
            <button type="button" onClick={() => setText(toTitleCase(text))} className="min-h-9 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-xs font-medium">Title Case</button>
            <button type="button" onClick={() => setText(toCamelCase(text))} className="min-h-9 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-xs font-medium">camelCase</button>
            <button type="button" onClick={() => setText(slugify(text))} className="min-h-9 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-xs font-medium">url-slug</button>
            <button type="button" onClick={() => setText([...text].reverse().join(""))} className="min-h-9 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-xs font-medium">Reverse</button>
            <button type="button" onClick={() => setText(text.split("\n").sort((a, b) => a.localeCompare(b)).join("\n"))} className="min-h-9 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-xs font-medium">Sort Lines</button>
            <button type="button" onClick={() => setText(Array.from(new Set(text.split("\n"))).join("\n"))} className="min-h-9 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-xs font-medium">Remove Dupes</button>
            <button type="button" onClick={() => setText(text.replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim())} className="min-h-9 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-xs font-medium">Clean Spaces</button>
            <button type="button" onClick={() => void copyText(text)} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[var(--ink)] px-3.5 text-xs font-semibold text-[var(--canvas)]">
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
        </div>
      )}

      {tab === "diff" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <textarea value={diffA} onChange={(e) => setDiffA(e.target.value)} rows={6} className="rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] p-3 font-mono text-xs" />
            <textarea value={diffB} onChange={(e) => setDiffB(e.target.value)} rows={6} className="rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] p-3 font-mono text-xs" />
          </div>
          <div className="overflow-x-auto rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] font-mono text-xs">
            {diffRows.map((row) => (
              <div key={row.n} className={`grid grid-cols-[36px_1fr_1fr] gap-2 px-3 py-1.5 border-b border-[var(--border-hairline)] last:border-b-0 ${row.same ? "" : "bg-amber-500/12"}`}>
                <span className="text-[var(--ink-muted)] tabular-nums">{row.n}</span>
                <span className="truncate">{row.left}</span>
                <span className="truncate">{row.right}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "export" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <textarea value={text} onChange={(e) => setText(e.target.value)} rows={10} placeholder="Write Markdown or plain text..." className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] p-3 font-mono text-xs" />
            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-4 overflow-auto max-h-[260px]">
              <pre dir="ltr" className="font-mono text-xs whitespace-pre-wrap text-[var(--ink)]">
                {htmlPreview}
              </pre>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={exportPdf} className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[var(--ink)] px-4 text-xs font-semibold text-[var(--canvas)]">
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Export Text to PDF
            </button>
            <button type="button" onClick={exportPng} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-4 text-xs font-semibold text-[var(--ink)]">
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Export Text to PNG
            </button>
            <button type="button" onClick={() => void copyText(htmlPreview)} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-4 text-xs font-medium">
              Copy HTML Output
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
