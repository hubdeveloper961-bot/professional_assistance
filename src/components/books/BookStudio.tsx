"use client";

import { useEffect, useMemo, useState } from "react";
import { jsPDF } from "jspdf";
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Download,
  FileCode2,
  FileText,
  Plus,
  Printer,
  Trash2,
} from "lucide-react";

export type TrimPresetId = "a5" | "b5" | "a4" | "6x9";

export interface BookTrimSpec {
  id: TrimPresetId;
  label: string;
  wMm: number;
  hMm: number;
  marginMm: number;
}

export const BOOK_TRIM_PRESETS: BookTrimSpec[] = [
  { id: "a5", label: "A5 Paperback (148×210 mm)", wMm: 148, hMm: 210, marginMm: 16 },
  { id: "b5", label: "B5 Academic (176×250 mm)", wMm: 176, hMm: 250, marginMm: 18 },
  { id: "a4", label: "A4 Textbook (210×297 mm)", wMm: 210, hMm: 297, marginMm: 20 },
  { id: "6x9", label: "US Trade 6×9 in (152×229 mm)", wMm: 152.4, hMm: 228.6, marginMm: 16 },
];

export interface BookChapter {
  id: string;
  title: string;
  body: string;
  footnotes: string[];
}

export interface BookManuscript {
  title: string;
  subtitle: string;
  author: string;
  publisher: string;
  year: string;
  dedication: string;
  preface: string;
  appendix: string;
  trimId: TrimPresetId;
  includeToc: boolean;
  romanFrontMatter: boolean;
  chapters: BookChapter[];
}

const STORAGE_KEY = "nagafile-book-studio-v1";

function toRoman(num: number): string {
  const vals: Array<[number, string]> = [
    [10, "x"],
    [9, "ix"],
    [5, "v"],
    [4, "iv"],
    [1, "i"],
  ];
  let n = Math.max(1, num);
  let out = "";
  for (const [v, s] of vals) {
    while (n >= v) {
      out += s;
      n -= v;
    }
  }
  return out;
}

function createStarterBook(): BookManuscript {
  return {
    title: "Practical Systems Design",
    subtitle: "A Field Manual for Students & Builders",
    author: "Nickson H. Saidi",
    publisher: "Open Browser Press",
    year: "2026",
    dedication: "Dedicated to every student building resilient software with limited resources.",
    preface:
      "This manuscript demonstrates how structured requirements, clear diagrams, and disciplined documentation turn complex projects into dependable systems.",
    appendix:
      "Appendix A: Standard Modeling Checklist\n• Confirm system boundary and actors.\n• Verify primary/foreign keys in all ERD entities.\n• Ensure every DFD process has balanced inputs and outputs.",
    trimId: "a5",
    includeToc: true,
    romanFrontMatter: true,
    chapters: [
      {
        id: "ch-1",
        title: "Chapter 1 — Problem Identification",
        body: "Every strong engineering project begins with a crisp problem statement. Before drawing a single diagram, interview the actual users, observe their bottlenecks, and record measurable constraints.\n\nKeep scope boundaries explicit so expectations stay aligned across students, lecturers, and stakeholders.",
        footnotes: ["ISO/IEC/IEEE 29148:2018 Systems and Software Requirements Engineering."],
      },
      {
        id: "ch-2",
        title: "Chapter 2 — Modeling & Architecture",
        body: "Use Context Diagrams (Level 0) to separate your system from external entities, then expand into ERDs, UML Sequence flows, and BPMN swimlanes.\n\nSimple, readable diagrams always outperform overly dense charts.",
        footnotes: ["Pressman, R. S., Software Engineering: A Practitioner's Approach."],
      },
    ],
  };
}

export function BookStudio({
  onNotify = () => {},
}: {
  onNotify?: (msg: string, kind?: "info" | "success" | "error") => void;
}) {
  const [book, setBook] = useState<BookManuscript>(() => createStarterBook());
  const [activeId, setActiveId] = useState<string>("ch-1"); // or "front" | "appendix"

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as BookManuscript;
          if (parsed && Array.isArray(parsed.chapters) && parsed.chapters.length > 0) {
            setBook(parsed);
            setActiveId(parsed.chapters[0].id);
          }
        }
      } catch {
        // ignore
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, []);

  const persist = (next: BookManuscript) => {
    setBook(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const trim = BOOK_TRIM_PRESETS.find((t) => t.id === book.trimId) ?? BOOK_TRIM_PRESETS[0];

  const wordCount = useMemo(() => {
    const all = [
      book.dedication,
      book.preface,
      book.appendix,
      ...book.chapters.flatMap((c) => [c.title, c.body, ...c.footnotes]),
    ].join(" ");
    return all.trim() ? all.trim().split(/\s+/).length : 0;
  }, [book]);

  const activeChapter = book.chapters.find((c) => c.id === activeId) ?? null;

  const addChapter = () => {
    const n = book.chapters.length + 1;
    const ch: BookChapter = {
      id: `ch-${Date.now()}`,
      title: `Chapter ${n} — Untitled`,
      body: "Write your chapter text here...",
      footnotes: [],
    };
    persist({ ...book, chapters: [...book.chapters, ch] });
    setActiveId(ch.id);
    onNotify(`Added Chapter ${n}.`, "success");
  };

  const updateChapter = (id: string, patch: Partial<BookChapter>) => {
    persist({
      ...book,
      chapters: book.chapters.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    });
  };

  const moveChapter = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= book.chapters.length) return;
    const next = [...book.chapters];
    [next[idx], next[target]] = [next[target], next[idx]];
    persist({ ...book, chapters: next });
  };

  const removeChapter = (id: string) => {
    if (book.chapters.length <= 1) {
      onNotify("A book needs at least one chapter.", "info");
      return;
    }
    const next = book.chapters.filter((c) => c.id !== id);
    persist({ ...book, chapters: next });
    setActiveId(next[0].id);
  };

  const exportMarkdown = () => {
    const parts = [
      `# ${book.title}`,
      book.subtitle ? `*${book.subtitle}*` : "",
      `**Author:** ${book.author} | **Publisher:** ${book.publisher} (${book.year})`,
      "---",
      book.dedication ? `## Dedication\n\n${book.dedication}` : "",
      book.preface ? `## Preface\n\n${book.preface}` : "",
      book.includeToc
        ? `## Table of Contents\n\n${book.chapters.map((c, i) => `${i + 1}. ${c.title}`).join("\n")}`
        : "",
      ...book.chapters.map((c) => {
        const notes = c.footnotes.length
          ? `\n\n---\n**Footnotes**\n${c.footnotes.map((fn, fi) => `${fi + 1}. ${fn}`).join("\n")}`
          : "";
        return `## ${c.title}\n\n${c.body}${notes}`;
      }),
      book.appendix ? `## Appendix\n\n${book.appendix}` : "",
    ]
      .filter(Boolean)
      .join("\n\n");

    const blob = new Blob([parts], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${book.title.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "book"}.md`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify("Exported Markdown manuscript.", "success");
  };

  const exportHtml = () => {
    const esc = (s: string) =>
      s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(book.title)}</title><style>body{font-family:Georgia,serif;max-width:680px;margin:40px auto;line-height:1.7;padding:0 20px;color:#111}h1,h2{page-break-before:auto}hr{border:0;border-top:1px solid #ddd;margin:28px 0}.fn{font-size:12px;color:#444;border-top:1px solid #ccc;margin-top:20px;padding-top:8px}</style></head><body><h1>${esc(book.title)}</h1><p><em>${esc(book.subtitle)}</em></p><p>${esc(book.author)} · ${esc(book.publisher)} (${esc(book.year)})</p><hr>${book.dedication ? `<h2>Dedication</h2><p>${esc(book.dedication)}</p>` : ""}${book.preface ? `<h2>Preface</h2><p>${esc(book.preface)}</p>` : ""}${book.includeToc ? `<h2>Table of Contents</h2><ul>${book.chapters.map((c) => `<li>${esc(c.title)}</li>`).join("")}</ul>` : ""}${book.chapters.map((c) => `<h2>${esc(c.title)}</h2>${c.body.split(/\n\n+/).map((p) => `<p>${esc(p)}</p>`).join("")}${c.footnotes.length ? `<div class="fn">${c.footnotes.map((fn, i) => `<div>[${i + 1}] ${esc(fn)}</div>`).join("")}</div>` : ""}`).join("<hr>")}${book.appendix ? `<hr><h2>Appendix</h2><p>${esc(book.appendix).replace(/\n/g, "<br>")}</p>` : ""}</body></html>`;
    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${book.title.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "book"}.html`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify("Exported standalone HTML book.", "success");
  };

  const exportPdf = () => {
    const pdf = new jsPDF({ unit: "mm", format: [trim.wMm, trim.hMm] });
    const m = trim.marginMm;
    const maxW = trim.wMm - m * 2;
    const frontPages: number[] = [];
    const tocEntries: Array<{ title: string; bodyPage: number }> = [];

    const footerNum = (label: string) => {
      pdf.setFont("times", "normal");
      pdf.setFontSize(8.5);
      pdf.setTextColor(100);
      pdf.text(label, trim.wMm / 2, trim.hMm - 8, { align: "center" });
      pdf.setTextColor(0);
    };

    // Title Page (front matter)
    frontPages.push(pdf.getNumberOfPages());
    pdf.setFont("times", "bold");
    pdf.setFontSize(19);
    pdf.text(pdf.splitTextToSize(book.title, maxW), trim.wMm / 2, trim.hMm * 0.34, { align: "center" });
    pdf.setFont("times", "italic");
    pdf.setFontSize(11);
    if (book.subtitle) {
      pdf.text(pdf.splitTextToSize(book.subtitle, maxW), trim.wMm / 2, trim.hMm * 0.44, { align: "center" });
    }
    pdf.setFont("times", "normal");
    pdf.setFontSize(11);
    pdf.text(book.author, trim.wMm / 2, trim.hMm * 0.68, { align: "center" });
    pdf.setFontSize(9);
    pdf.text(`${book.publisher} · ${book.year}`, trim.wMm / 2, trim.hMm * 0.84, { align: "center" });

    // Dedication
    if (book.dedication.trim()) {
      pdf.addPage();
      frontPages.push(pdf.getNumberOfPages());
      pdf.setFont("times", "italic");
      pdf.setFontSize(10.5);
      pdf.text(pdf.splitTextToSize(book.dedication, maxW - 12), trim.wMm / 2, trim.hMm * 0.4, { align: "center" });
    }

    // Preface
    if (book.preface.trim()) {
      pdf.addPage();
      frontPages.push(pdf.getNumberOfPages());
      pdf.setFont("times", "bold");
      pdf.setFontSize(13);
      pdf.text("Preface", m, m + 6);
      pdf.setFont("times", "normal");
      pdf.setFontSize(10);
      pdf.text(pdf.splitTextToSize(book.preface, maxW), m, m + 16);
    }

    // Reserve TOC page if enabled
    let tocPageIndex = -1;
    if (book.includeToc) {
      pdf.addPage();
      tocPageIndex = pdf.getNumberOfPages();
      frontPages.push(tocPageIndex);
    }

    const bodyStartPage = pdf.getNumberOfPages() + 1;

    // Body Chapters (Arabic numbering)
    for (const ch of book.chapters) {
      pdf.addPage();
      const bodyPageNum = pdf.getNumberOfPages() - bodyStartPage + 1;
      tocEntries.push({ title: ch.title, bodyPage: bodyPageNum });
      let y = m + 8;
      pdf.setFont("times", "bold");
      pdf.setFontSize(13.5);
      const tLines = pdf.splitTextToSize(ch.title, maxW);
      pdf.text(tLines, m, y);
      y += tLines.length * 6 + 4;

      pdf.setFont("times", "normal");
      pdf.setFontSize(10);
      const paras = ch.body.split(/\n\n+/);
      for (const p of paras) {
        const lines = pdf.splitTextToSize(p.trim(), maxW);
        for (const line of lines) {
          if (y > trim.hMm - m - 16) {
            pdf.addPage();
            y = m + 4;
          }
          pdf.text(line, m, y);
          y += 4.9;
        }
        y += 3;
      }

      if (ch.footnotes.length > 0) {
        const fnYStart = Math.max(y + 4, trim.hMm - m - 6 - ch.footnotes.length * 4);
        if (fnYStart > trim.hMm - m - 4) {
          pdf.addPage();
          y = m + 4;
        } else {
          y = fnYStart;
        }
        pdf.setDrawColor(160);
        pdf.line(m, y - 2, m + maxW * 0.45, y - 2);
        pdf.setFontSize(8);
        ch.footnotes.forEach((fn, fi) => {
          const fnLines = pdf.splitTextToSize(`${fi + 1}. ${fn}`, maxW);
          pdf.text(fnLines, m, y + 1.5);
          y += fnLines.length * 3.6;
        });
      }
    }

    // Appendix
    if (book.appendix.trim()) {
      pdf.addPage();
      tocEntries.push({ title: "Appendix", bodyPage: pdf.getNumberOfPages() - bodyStartPage + 1 });
      pdf.setFont("times", "bold");
      pdf.setFontSize(13);
      pdf.text("Appendix", m, m + 8);
      pdf.setFont("times", "normal");
      pdf.setFontSize(9.5);
      pdf.text(pdf.splitTextToSize(book.appendix, maxW), m, m + 18);
    }

    // Fill TOC now that real Arabic page numbers are known
    if (tocPageIndex > 0) {
      pdf.setPage(tocPageIndex);
      pdf.setFont("times", "bold");
      pdf.setFontSize(13);
      pdf.text("Table of Contents", m, m + 8);
      pdf.setFont("times", "normal");
      pdf.setFontSize(9.5);
      let ty = m + 18;
      tocEntries.forEach((entry) => {
        pdf.text(entry.title, m, ty);
        pdf.text(String(entry.bodyPage), trim.wMm - m, ty, { align: "right" });
        ty += 6;
      });
    }

    // Stamp Roman front matter + Arabic body page numbers
    const totalPages = pdf.getNumberOfPages();
    for (let p = 1; p <= totalPages; p++) {
      pdf.setPage(p);
      if (frontPages.includes(p)) {
        if (book.romanFrontMatter && p > 1) footerNum(toRoman(p - 1));
      } else {
        footerNum(String(p - bodyStartPage + 1));
      }
    }

    pdf.save(`${book.title.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "book"}-${trim.id}.pdf`);
    onNotify(`Exported ${trim.id.toUpperCase()} book PDF with Roman/Arabic numbering.`, "success");
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-3.5 space-y-2.5 print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-[var(--ink)]" />
            <h2 className="font-display text-sm font-semibold text-[var(--ink)]">
              Book Authoring Studio
            </h2>
            <span className="font-mono text-[11px] text-[var(--ink-muted)] tabular-nums">
              {book.chapters.length} chapters · {wordCount} words · ~{Math.max(3, Math.ceil(wordCount / 260))} pp
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <select
              aria-label="Trim size preset"
              value={book.trimId}
              onChange={(e) => persist({ ...book, trimId: e.target.value as TrimPresetId })}
              className="h-8 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-2 font-medium"
            >
              {BOOK_TRIM_PRESETS.map((t) => (
                <option key={t.id} value={t.id}>{t.label}</option>
              ))}
            </select>
            <button type="button" onClick={exportPdf} className="inline-flex min-h-8 items-center gap-1 rounded-lg bg-[var(--ink)] px-3 font-semibold text-[var(--canvas)]">
              <Download className="h-3.5 w-3.5" /> PDF
            </button>
            <button type="button" onClick={exportMarkdown} className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 font-medium">
              <FileText className="h-3.5 w-3.5" /> .md
            </button>
            <button type="button" onClick={exportHtml} className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 font-medium">
              <FileCode2 className="h-3.5 w-3.5" /> HTML
            </button>
            <button type="button" onClick={() => window.print()} className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-2.5">
              <Printer className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-[11px]">
          <label className="inline-flex items-center gap-1.5">
            <input type="checkbox" checked={book.includeToc} onChange={(e) => persist({ ...book, includeToc: e.target.checked })} />
            Auto Table of Contents
          </label>
          <label className="inline-flex items-center gap-1.5">
            <input type="checkbox" checked={book.romanFrontMatter} onChange={(e) => persist({ ...book, romanFrontMatter: e.target.checked })} />
            Roman numerals (i, ii, iii) for front matter + Arabic for chapters
          </label>
        </div>
      </div>

      {/* Editor Layout */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {/* LEFT: Book Outline */}
        <aside className="xl:col-span-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-3 space-y-2 text-xs print:hidden">
          <button
            type="button"
            onClick={() => setActiveId("front")}
            className={`w-full rounded-lg border px-2.5 py-2 text-left font-medium ${
              activeId === "front" ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]" : "border-[var(--border-hairline)] hover:border-[var(--border-strong)]"
            }`}
          >
            Front Matter (Title · Dedication · Preface)
          </button>

          <div className="pt-1 space-y-1">
            <div className="flex items-center justify-between px-1 text-[10.5px] font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
              <span>Chapters</span>
              <button type="button" onClick={addChapter} className="inline-flex items-center gap-0.5 text-sky-700 dark:text-sky-300 normal-case">
                <Plus className="h-3 w-3" /> Add
              </button>
            </div>
            {book.chapters.map((ch, idx) => (
              <div
                key={ch.id}
                className={`flex items-center gap-1 rounded-lg border px-2 py-1.5 ${
                  activeId === ch.id ? "border-[var(--ink)] bg-[var(--surface-subtle)] font-semibold" : "border-[var(--border-hairline)]"
                }`}
              >
                <button type="button" onClick={() => setActiveId(ch.id)} className="flex-1 truncate text-left">
                  {ch.title}
                </button>
                <button type="button" onClick={() => moveChapter(idx, -1)} aria-label="Move up" className="text-[var(--ink-muted)] hover:text-[var(--ink)]"><ArrowUp className="h-3 w-3" /></button>
                <button type="button" onClick={() => moveChapter(idx, 1)} aria-label="Move down" className="text-[var(--ink-muted)] hover:text-[var(--ink)]"><ArrowDown className="h-3 w-3" /></button>
                <button type="button" onClick={() => removeChapter(ch.id)} aria-label="Delete chapter" className="text-[var(--ink-muted)] hover:text-red-600"><Trash2 className="h-3 w-3" /></button>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setActiveId("appendix")}
            className={`w-full rounded-lg border px-2.5 py-2 text-left font-medium ${
              activeId === "appendix" ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]" : "border-[var(--border-hairline)] hover:border-[var(--border-strong)]"
            }`}
          >
            Back Matter (Appendix)
          </button>
        </aside>

        {/* RIGHT: Manuscript Pane */}
        <div className="xl:col-span-9 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4 sm:p-5 space-y-3 text-xs">
          {activeId === "front" && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <label className="space-y-1">
                  <span className="text-[11px] text-[var(--ink-muted)]">Book Title</span>
                  <input value={book.title} onChange={(e) => persist({ ...book, title: e.target.value })} className="h-9 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3 font-semibold" />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-[var(--ink-muted)]">Subtitle</span>
                  <input value={book.subtitle} onChange={(e) => persist({ ...book, subtitle: e.target.value })} className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-3" />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-[var(--ink-muted)]">Author</span>
                  <input value={book.author} onChange={(e) => persist({ ...book, author: e.target.value })} className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-3" />
                </label>
                <div className="grid grid-cols-[1fr_90px] gap-2">
                  <label className="space-y-1">
                    <span className="text-[11px] text-[var(--ink-muted)]">Publisher</span>
                    <input value={book.publisher} onChange={(e) => persist({ ...book, publisher: e.target.value })} className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-3" />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[11px] text-[var(--ink-muted)]">Year</span>
                    <input value={book.year} onChange={(e) => persist({ ...book, year: e.target.value })} className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-2 tabular-nums" />
                  </label>
                </div>
              </div>
              <label className="block space-y-1">
                <span className="text-[11px] text-[var(--ink-muted)]">Dedication</span>
                <textarea rows={2} value={book.dedication} onChange={(e) => persist({ ...book, dedication: e.target.value })} className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] p-2.5" />
              </label>
              <label className="block space-y-1">
                <span className="text-[11px] text-[var(--ink-muted)]">Preface</span>
                <textarea rows={5} value={book.preface} onChange={(e) => persist({ ...book, preface: e.target.value })} className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] p-2.5 leading-relaxed" />
              </label>
            </div>
          )}

          {activeId === "appendix" && (
            <label className="block space-y-1">
              <span className="text-sm font-semibold text-[var(--ink)]">Appendix / Back Matter</span>
              <textarea rows={14} value={book.appendix} onChange={(e) => persist({ ...book, appendix: e.target.value })} className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] p-3 font-serif text-sm leading-relaxed" />
            </label>
          )}

          {activeChapter && (
            <div className="space-y-3">
              <input
                value={activeChapter.title}
                onChange={(e) => updateChapter(activeChapter.id, { title: e.target.value })}
                className="h-10 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3 font-display text-base font-semibold"
              />
              <textarea
                rows={13}
                value={activeChapter.body}
                onChange={(e) => updateChapter(activeChapter.id, { body: e.target.value })}
                placeholder="Write chapter paragraphs separated by blank lines..."
                className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] p-3.5 font-serif text-sm leading-relaxed"
              />
              <div className="space-y-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-3">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[var(--ink)]">Chapter Footnotes ({activeChapter.footnotes.length})</span>
                  <button
                    type="button"
                    onClick={() => updateChapter(activeChapter.id, { footnotes: [...activeChapter.footnotes, "Source note..."] })}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-sky-700 dark:text-sky-300"
                  >
                    <Plus className="h-3 w-3" /> Add Footnote
                  </button>
                </div>
                {activeChapter.footnotes.map((fn, fi) => (
                  <div key={fi} className="flex items-center gap-2">
                    <span className="font-mono text-[10px] text-[var(--ink-muted)]">[{fi + 1}]</span>
                    <input
                      value={fn}
                      onChange={(e) => {
                        const next = [...activeChapter.footnotes];
                        next[fi] = e.target.value;
                        updateChapter(activeChapter.id, { footnotes: next });
                      }}
                      className="flex-1 h-7 rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-2 text-[11px]"
                    />
                    <button
                      type="button"
                      aria-label="Delete footnote"
                      onClick={() =>
                        updateChapter(activeChapter.id, { footnotes: activeChapter.footnotes.filter((_, i) => i !== fi) })
                      }
                      className="text-[var(--ink-muted)] hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
