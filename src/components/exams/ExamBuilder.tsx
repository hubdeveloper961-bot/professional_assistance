"use client";

import { useEffect, useMemo, useState } from "react";
import { jsPDF } from "jspdf";
import {
  ClipboardList,
  Download,
  Eye,
  FileJson,
  FolderOpen,
  KeyRound,
  Plus,
  Printer,
  Shuffle,
  Trash2,
} from "lucide-react";

export type ExamQuestionType =
  | "mcq"
  | "true-false"
  | "fill-blank"
  | "matching"
  | "short-answer"
  | "essay"
  | "calculation";

export interface ExamQuestion {
  id: string;
  section: string;
  type: ExamQuestionType;
  prompt: string;
  marks: number;
  options?: string[]; // A-E for MCQ
  matchLeft?: string[];
  matchRight?: string[];
  diagramBox?: boolean;
  answerKey: string;
}

export interface ExamPaper {
  institution: string;
  examTitle: string;
  subject: string;
  courseCode: string;
  duration: string;
  termDate: string;
  examiner: string;
  instructions: string;
  questions: ExamQuestion[];
}

const QUESTION_TYPE_LABELS: Record<ExamQuestionType, string> = {
  mcq: "Multiple Choice (A–E)",
  "true-false": "True / False",
  "fill-blank": "Fill-in-the-Blank",
  matching: "Matching Pairs",
  "short-answer": "Short Answer",
  essay: "Structured / Essay",
  calculation: "Calculation / Diagram",
};

const STORAGE_KEY = "nagafile-exam-builder-v1";

function createStarterExam(): ExamPaper {
  return {
    institution: "St. Joseph College of Science & Technology",
    examTitle: "MID-SEMESTER EXAMINATION",
    subject: "Systems Analysis & Design",
    courseCode: "CS 204",
    duration: "2 Hours",
    termDate: "Semester I · 2026",
    examiner: "Department of Computing",
    instructions:
      "1. Answer ALL questions in Sections A and B.\n2. Write clearly and show all working for calculations.\n3. Mobile phones and unauthorized materials are prohibited.",
    questions: [
      {
        id: "q-1",
        section: "Section A — Objective Questions",
        type: "mcq",
        prompt: "Which diagram models the static database tables, primary keys, and foreign keys of a system?",
        marks: 2,
        options: [
          "Sequence Diagram",
          "Entity-Relationship Diagram (ERD)",
          "Use Case Diagram",
          "Gantt Chart",
        ],
        answerKey: "B — Entity-Relationship Diagram (ERD)",
      },
      {
        id: "q-2",
        section: "Section A — Objective Questions",
        type: "true-false",
        prompt: "In a Level-0 DFD (Context Diagram), internal data stores must always be drawn.",
        marks: 2,
        answerKey: "False — A Context Diagram shows only one system process and external entities.",
      },
      {
        id: "q-3",
        section: "Section A — Objective Questions",
        type: "fill-blank",
        prompt: "The relationship notation showing mandatory-one to many in Crow's Foot is written as ________.",
        marks: 2,
        answerKey: "1:N (One-to-Many)",
      },
      {
        id: "q-4",
        section: "Section B — Matching & Written",
        type: "matching",
        prompt: "Match each UML relationship with its meaning:",
        marks: 4,
        matchLeft: ["<<include>>", "<<extend>>", "Inheritance", "Composition"],
        matchRight: ["Optional behavior", "Mandatory shared step", "Whole-part lifecycle", "Is-a generalization"],
        answerKey: "1→B, 2→A, 3→D, 4→C",
      },
      {
        id: "q-5",
        section: "Section B — Matching & Written",
        type: "short-answer",
        prompt: "State two key differences between Block and Modified Block official letter formats.",
        marks: 5,
        answerKey: "Block aligns all elements flush left; Modified Block right-aligns sender address/date and keeps recipient left.",
      },
      {
        id: "q-6",
        section: "Section C — Design & Calculations",
        type: "calculation",
        prompt: "Compute the total float (slack) if ES = 4, Duration = 5, and LF = 12. Sketch the PERT node below.",
        marks: 10,
        diagramBox: true,
        answerKey: "EF = 4 + 5 = 9; LS = 12 - 5 = 7; Slack = LS - ES = 3 days.",
      },
    ],
  };
}

function deterministicShuffle<T>(items: T[], seed: number): T[] {
  const arr = [...items];
  let s = seed || 1;
  for (let i = arr.length - 1; i > 0; i--) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const j = s % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function ExamBuilder({
  onNotify = () => {},
}: {
  onNotify?: (msg: string, kind?: "info" | "success" | "error") => void;
}) {
  const [exam, setExam] = useState<ExamPaper>(() => createStarterExam());
  const [showMarkingScheme, setShowMarkingScheme] = useState(false);
  const [randomizeOrder, setRandomizeOrder] = useState(false);
  const [shuffleSeed, setShuffleSeed] = useState(42);
  const [viewMode, setViewMode] = useState<"edit" | "preview">("edit");

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as ExamPaper;
          if (parsed && Array.isArray(parsed.questions)) setExam(parsed);
        }
      } catch {
        // ignore
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, []);

  const persist = (next: ExamPaper) => {
    setExam(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const totalMarks = useMemo(
    () => exam.questions.reduce((sum, q) => sum + (Number(q.marks) || 0), 0),
    [exam.questions]
  );

  const sectionTotals = useMemo(() => {
    const map = new Map<string, number>();
    for (const q of exam.questions) {
      map.set(q.section, (map.get(q.section) ?? 0) + (Number(q.marks) || 0));
    }
    return map;
  }, [exam.questions]);

  const groupedSections = useMemo(() => {
    const groups = new Map<string, ExamQuestion[]>();
    for (const q of exam.questions) {
      const list = groups.get(q.section) ?? [];
      list.push(q);
      groups.set(q.section, list);
    }
    return Array.from(groups.entries()).map(([section, qs]) => ({
      section,
      marks: sectionTotals.get(section) ?? 0,
      questions: randomizeOrder ? deterministicShuffle(qs, shuffleSeed + section.length) : qs,
    }));
  }, [exam.questions, randomizeOrder, sectionTotals, shuffleSeed]);

  const addQuestion = (type: ExamQuestionType) => {
    const lastSection = exam.questions[exam.questions.length - 1]?.section || "Section A — Questions";
    const existingNums = exam.questions
      .map((item) => Number(item.id.replace(/\D+/g, "")))
      .filter((n) => Number.isFinite(n));
    const nextNum = (existingNums.length > 0 ? Math.max(...existingNums) : exam.questions.length) + 1;
    const q: ExamQuestion = {
      id: `q-${nextNum}`,
      section: lastSection,
      type,
      prompt: `New ${QUESTION_TYPE_LABELS[type]} question...`,
      marks: type === "essay" || type === "calculation" ? 10 : type === "matching" ? 4 : 2,
      options: type === "mcq" ? ["Option A", "Option B", "Option C", "Option D"] : undefined,
      matchLeft: type === "matching" ? ["Term 1", "Term 2"] : undefined,
      matchRight: type === "matching" ? ["Definition A", "Definition B"] : undefined,
      diagramBox: type === "calculation",
      answerKey: "Model answer / marking rubric.",
    };
    persist({ ...exam, questions: [...exam.questions, q] });
    onNotify(`Added ${QUESTION_TYPE_LABELS[type]}.`, "success");
  };

  const updateQuestion = (id: string, patch: Partial<ExamQuestion>) => {
    persist({
      ...exam,
      questions: exam.questions.map((q) => (q.id === id ? { ...q, ...patch } : q)),
    });
  };

  const removeQuestion = (id: string) => {
    persist({ ...exam, questions: exam.questions.filter((q) => q.id !== id) });
  };

  const exportPdf = (includeKey: boolean) => {
    const pdf = new jsPDF({ unit: "mm", format: "a4" });
    const pageW = pdf.internal.pageSize.getWidth();
    const pageH = pdf.internal.pageSize.getHeight();
    const margin = 16;
    const maxW = pageW - margin * 2;
    let y = 18;

    const ensureSpace = (needed = 12) => {
      if (y + needed > pageH - 18) {
        pdf.addPage();
        y = 18;
      }
    };

    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(13);
    pdf.text(exam.institution.toUpperCase(), pageW / 2, y, { align: "center" });
    y += 6;
    pdf.setFontSize(11);
    pdf.text(
      `${exam.examTitle}${includeKey ? " — MARKING SCHEME" : ""}`,
      pageW / 2,
      y,
      { align: "center" }
    );
    y += 6;
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(9.5);
    pdf.text(
      `${exam.courseCode}: ${exam.subject}   |   ${exam.termDate}   |   Time: ${exam.duration}   |   Total: ${totalMarks} Marks`,
      pageW / 2,
      y,
      { align: "center" }
    );
    y += 5;
    pdf.line(margin, y, pageW - margin, y);
    y += 6;

    if (!includeKey && exam.instructions.trim()) {
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(9);
      pdf.text("INSTRUCTIONS:", margin, y);
      y += 4;
      pdf.setFont("helvetica", "normal");
      const instLines = pdf.splitTextToSize(exam.instructions, maxW);
      pdf.text(instLines, margin, y);
      y += instLines.length * 4.2 + 4;
    }

    let qNum = 1;
    for (const grp of groupedSections) {
      ensureSpace(16);
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(10.5);
      pdf.text(`${grp.section} (${grp.marks} Marks)`, margin, y);
      y += 6;

      for (const q of grp.questions) {
        ensureSpace(22);
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(9.5);
        const promptLines = pdf.splitTextToSize(`${qNum}. ${q.prompt}  [${q.marks} mk]`, maxW);
        pdf.text(promptLines, margin, y);
        y += promptLines.length * 4.5 + 1.5;

        pdf.setFont("helvetica", "normal");
        if (q.type === "mcq" && q.options) {
          q.options.forEach((opt, i) => {
            ensureSpace(5);
            const lbl = String.fromCharCode(65 + i);
            pdf.text(`   ${lbl}. ${opt}`, margin + 2, y);
            y += 4.3;
          });
        } else if (q.type === "true-false") {
          pdf.text("   [  ] True     [  ] False", margin + 2, y);
          y += 5;
        } else if (q.type === "matching" && q.matchLeft && q.matchRight) {
          const rows = Math.max(q.matchLeft.length, q.matchRight.length);
          for (let r = 0; r < rows; r++) {
            ensureSpace(5);
            const l = q.matchLeft[r] ? `${r + 1}. ${q.matchLeft[r]}` : "";
            const rr = q.matchRight[r] ? `${String.fromCharCode(65 + r)}. ${q.matchRight[r]}` : "";
            pdf.text(`   ${l}`, margin + 2, y);
            pdf.text(rr, pageW / 2 + 4, y);
            y += 4.5;
          }
        } else if (!includeKey && (q.type === "short-answer" || q.type === "essay")) {
          const lineCount = q.type === "essay" ? 5 : 2;
          for (let l = 0; l < lineCount; l++) {
            ensureSpace(6);
            pdf.setDrawColor(190);
            pdf.line(margin + 4, y + 3, pageW - margin, y + 3);
            y += 6;
          }
          pdf.setDrawColor(0);
        } else if (!includeKey && q.diagramBox) {
          ensureSpace(28);
          pdf.rect(margin + 4, y, maxW - 8, 22);
          pdf.setFontSize(8);
          pdf.text("Diagram / Working Space", margin + 7, y + 4);
          pdf.setFontSize(9.5);
          y += 26;
        }

        if (includeKey) {
          ensureSpace(8);
          pdf.setFont("helvetica", "italic");
          pdf.setTextColor(15, 118, 110);
          const ansLines = pdf.splitTextToSize(`Answer Key: ${q.answerKey}`, maxW - 6);
          pdf.text(ansLines, margin + 4, y);
          pdf.setTextColor(0, 0, 0);
          pdf.setFont("helvetica", "normal");
          y += ansLines.length * 4.2 + 2;
        }
        y += 3;
        qNum += 1;
      }
      y += 2;
    }

    const totalPages = pdf.getNumberOfPages();
    for (let p = 1; p <= totalPages; p++) {
      pdf.setPage(p);
      pdf.setFontSize(8);
      pdf.setTextColor(120);
      pdf.text(`Page ${p} of ${totalPages}`, pageW / 2, pageH - 9, { align: "center" });
    }

    const base = exam.courseCode.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "exam";
    pdf.save(`${base}${includeKey ? "-marking-scheme" : "-paper"}.pdf`);
    onNotify(`Exported ${includeKey ? "Marking Scheme" : "Exam Paper"} PDF.`, "success");
  };

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(exam, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${exam.courseCode.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "exam"}.nagaexam.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const importJson = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as ExamPaper;
        if (!Array.isArray(parsed.questions)) throw new Error("Invalid exam JSON.");
        persist(parsed);
        onNotify("Imported exam paper.", "success");
      } catch {
        onNotify("Could not read exam JSON file.", "error");
      }
    };
    reader.readAsText(file);
  };

  let runningNum = 0;

  return (
    <div className="space-y-4">
      {/* Top Toolbar */}
      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-3.5 space-y-2.5 print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ClipboardList className="h-4 w-4 text-[var(--ink)]" />
            <h2 className="font-display text-sm font-semibold text-[var(--ink)]">
              Teacher Exam Builder
            </h2>
            <span className="rounded bg-[var(--surface)] border border-[var(--border-hairline)] px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums">
              {exam.questions.length} Qs · {totalMarks} Marks
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <button
              type="button"
              onClick={() => setViewMode(viewMode === "edit" ? "preview" : "edit")}
              className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 font-medium"
            >
              <Eye className="h-3.5 w-3.5" /> {viewMode === "edit" ? "Paper Preview" : "Back to Edit"}
            </button>
            <button
              type="button"
              onClick={() => setShowMarkingScheme((v) => !v)}
              className={`inline-flex min-h-8 items-center gap-1 rounded-lg border px-2.5 font-semibold ${
                showMarkingScheme
                  ? "border-emerald-600 bg-emerald-700 text-white"
                  : "border-[var(--border-hairline)] bg-[var(--surface)] text-[var(--ink-secondary)]"
              }`}
            >
              <KeyRound className="h-3.5 w-3.5" /> Marking Scheme {showMarkingScheme ? "ON" : "OFF"}
            </button>
            <button
              type="button"
              onClick={() => {
                setRandomizeOrder((r) => !r);
                setShuffleSeed((s) => s + 17);
              }}
              className={`inline-flex min-h-8 items-center gap-1 rounded-lg border px-2.5 font-medium ${
                randomizeOrder
                  ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]"
                  : "border-[var(--border-hairline)] bg-[var(--surface)]"
              }`}
            >
              <Shuffle className="h-3.5 w-3.5" /> {randomizeOrder ? "Randomized" : "Randomize"}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-2 text-[11px]">
          <div className="flex flex-wrap gap-1.5">
            {(Object.keys(QUESTION_TYPE_LABELS) as ExamQuestionType[]).map((qt) => (
              <button
                key={qt}
                type="button"
                onClick={() => addQuestion(qt)}
                className="inline-flex min-h-7 items-center gap-1 rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-2 font-medium hover:border-[var(--border-strong)]"
              >
                <Plus className="h-3 w-3" /> {QUESTION_TYPE_LABELS[qt].split(" ")[0]}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button type="button" onClick={() => exportPdf(false)} className="inline-flex min-h-7 items-center gap-1 rounded bg-[var(--ink)] px-2.5 font-semibold text-[var(--canvas)]">
              <Download className="h-3 w-3" /> Student PDF
            </button>
            <button type="button" onClick={() => exportPdf(true)} className="inline-flex min-h-7 items-center gap-1 rounded border border-emerald-600/50 bg-emerald-500/10 px-2.5 font-semibold text-emerald-800 dark:text-emerald-200">
              <KeyRound className="h-3 w-3" /> Key PDF
            </button>
            <button type="button" onClick={() => window.print()} className="inline-flex min-h-7 items-center gap-1 rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-2">
              <Printer className="h-3 w-3" /> Print
            </button>
            <button type="button" onClick={exportJson} className="inline-flex min-h-7 items-center gap-1 rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-2">
              <FileJson className="h-3 w-3" /> Save
            </button>
            <label className="inline-flex min-h-7 cursor-pointer items-center gap-1 rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-2">
              <FolderOpen className="h-3 w-3" /> Load
              <input type="file" accept=".json" className="sr-only" onChange={(e) => { importJson(e.target.files?.[0]); e.target.value = ""; }} />
            </label>
          </div>
        </div>
      </div>

      {viewMode === "edit" ? (
        <div className="space-y-4">
          {/* Paper Metadata */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4 text-xs">
            <label className="space-y-1 sm:col-span-2">
              <span className="text-[10.5px] text-[var(--ink-muted)]">School / Institution</span>
              <input value={exam.institution} onChange={(e) => persist({ ...exam, institution: e.target.value })} className="h-8 w-full rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-2 font-semibold" />
            </label>
            <label className="space-y-1">
              <span className="text-[10.5px] text-[var(--ink-muted)]">Exam Title</span>
              <input value={exam.examTitle} onChange={(e) => persist({ ...exam, examTitle: e.target.value })} className="h-8 w-full rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-2" />
            </label>
            <label className="space-y-1">
              <span className="text-[10.5px] text-[var(--ink-muted)]">Course Code</span>
              <input value={exam.courseCode} onChange={(e) => persist({ ...exam, courseCode: e.target.value })} className="h-8 w-full rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-2 font-mono" />
            </label>
            <label className="space-y-1 sm:col-span-2">
              <span className="text-[10.5px] text-[var(--ink-muted)]">Subject / Paper Name</span>
              <input value={exam.subject} onChange={(e) => persist({ ...exam, subject: e.target.value })} className="h-8 w-full rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-2" />
            </label>
            <label className="space-y-1">
              <span className="text-[10.5px] text-[var(--ink-muted)]">Duration</span>
              <input value={exam.duration} onChange={(e) => persist({ ...exam, duration: e.target.value })} className="h-8 w-full rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-2" />
            </label>
            <label className="space-y-1">
              <span className="text-[10.5px] text-[var(--ink-muted)]">Term / Date</span>
              <input value={exam.termDate} onChange={(e) => persist({ ...exam, termDate: e.target.value })} className="h-8 w-full rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-2" />
            </label>
            <label className="space-y-1 sm:col-span-2 lg:col-span-4">
              <span className="text-[10.5px] text-[var(--ink-muted)]">Candidate Instructions</span>
              <textarea rows={2} value={exam.instructions} onChange={(e) => persist({ ...exam, instructions: e.target.value })} className="w-full rounded border border-[var(--border-hairline)] bg-[var(--surface)] p-2 text-xs" />
            </label>
          </div>

          {/* Question Cards */}
          <div className="space-y-3">
            {exam.questions.map((q, idx) => (
              <div key={q.id} className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-3.5 space-y-2.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-bold text-[var(--ink)]">Q{idx + 1}</span>
                    <select
                      aria-label="Question type"
                      value={q.type}
                      onChange={(e) => updateQuestion(q.id, { type: e.target.value as ExamQuestionType })}
                      className="h-7 rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2 text-[11px] font-medium"
                    >
                      {(Object.keys(QUESTION_TYPE_LABELS) as ExamQuestionType[]).map((qt) => (
                        <option key={qt} value={qt}>{QUESTION_TYPE_LABELS[qt]}</option>
                      ))}
                    </select>
                    <input
                      value={q.section}
                      onChange={(e) => updateQuestion(q.id, { section: e.target.value })}
                      placeholder="Section header"
                      className="h-7 w-48 rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-2 text-[11px]"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="inline-flex items-center gap-1 text-[11px]">
                      Marks:
                      <input
                        type="number"
                        min={1}
                        max={100}
                        value={q.marks}
                        onChange={(e) => updateQuestion(q.id, { marks: Math.max(1, Number(e.target.value) || 1) })}
                        className="h-7 w-14 rounded border border-[var(--border-strong)] bg-[var(--surface)] px-1.5 font-mono tabular-nums"
                      />
                    </label>
                    <button type="button" onClick={() => removeQuestion(q.id)} aria-label="Remove question" className="text-[var(--ink-muted)] hover:text-red-600">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <textarea
                  rows={2}
                  value={q.prompt}
                  onChange={(e) => updateQuestion(q.id, { prompt: e.target.value })}
                  className="w-full rounded border border-[var(--border-hairline)] bg-[var(--surface)] p-2 text-xs font-medium"
                />

                {q.type === "mcq" && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {(q.options ?? []).map((opt, oi) => (
                      <input
                        key={oi}
                        value={opt}
                        onChange={(e) => {
                          const next = [...(q.options ?? [])];
                          next[oi] = e.target.value;
                          updateQuestion(q.id, { options: next });
                        }}
                        placeholder={`Option ${String.fromCharCode(65 + oi)}`}
                        className="h-7 rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2 text-[11px]"
                      />
                    ))}
                    {(q.options?.length ?? 0) < 5 && (
                      <button
                        type="button"
                        onClick={() => updateQuestion(q.id, { options: [...(q.options ?? []), `Option ${String.fromCharCode(65 + (q.options?.length ?? 0))}`] })}
                        className="h-7 rounded border border-dashed border-[var(--border-strong)] text-[11px] font-medium"
                      >
                        + Add Option E
                      </button>
                    )}
                  </div>
                )}

                {q.type === "matching" && (
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <span className="text-[10px] text-[var(--ink-muted)]">Column A (one per line)</span>
                      <textarea
                        rows={3}
                        value={(q.matchLeft ?? []).join("\n")}
                        onChange={(e) => updateQuestion(q.id, { matchLeft: e.target.value.split("\n") })}
                        className="w-full rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-1.5 text-[11px]"
                      />
                    </div>
                    <div className="space-y-1">
                      <span className="text-[10px] text-[var(--ink-muted)]">Column B (one per line)</span>
                      <textarea
                        rows={3}
                        value={(q.matchRight ?? []).join("\n")}
                        onChange={(e) => updateQuestion(q.id, { matchRight: e.target.value.split("\n") })}
                        className="w-full rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-1.5 text-[11px]"
                      />
                    </div>
                  </div>
                )}

                {q.type === "calculation" && (
                  <label className="inline-flex items-center gap-1.5 text-[11px]">
                    <input
                      type="checkbox"
                      checked={Boolean(q.diagramBox)}
                      onChange={(e) => updateQuestion(q.id, { diagramBox: e.target.checked })}
                    />
                    Include empty Diagram / Working Box on student paper
                  </label>
                )}

                <label className="block space-y-0.5 rounded-lg border border-emerald-500/25 bg-emerald-500/5 p-2">
                  <span className="text-[10px] font-semibold text-emerald-800 dark:text-emerald-300">
                    Marking Scheme / Model Answer
                  </span>
                  <input
                    value={q.answerKey}
                    onChange={(e) => updateQuestion(q.id, { answerKey: e.target.value })}
                    className="w-full bg-transparent text-[11px] focus:outline-none"
                  />
                </label>
              </div>
            ))}
          </div>
        </div>
      ) : (
        /* Clean Printable A4 Preview */
        <div className="mx-auto max-w-3xl rounded-xl border border-[var(--border-strong)] bg-white p-8 text-slate-900 shadow-sm space-y-5">
          <div className="border-b-2 border-slate-900 pb-3 text-center space-y-1">
            <h3 className="text-base font-bold uppercase tracking-wide">{exam.institution}</h3>
            <p className="text-sm font-bold">
              {exam.examTitle} {showMarkingScheme ? "— MARKING SCHEME" : ""}
            </p>
            <p className="text-xs text-slate-700">
              {exam.courseCode}: {exam.subject} · {exam.termDate} · Duration: {exam.duration} ·{" "}
              <strong>Total: {totalMarks} Marks</strong>
            </p>
          </div>
          {!showMarkingScheme && (
            <div className="rounded border border-slate-300 bg-slate-50 p-3 text-xs whitespace-pre-line">
              <strong>INSTRUCTIONS:</strong>
              {"\n"}
              {exam.instructions}
            </div>
          )}
          {groupedSections.map((grp) => (
            <div key={grp.section} className="space-y-3">
              <div className="flex items-center justify-between border-b border-slate-300 pb-1 text-xs font-bold uppercase">
                <span>{grp.section}</span>
                <span>({grp.marks} Marks)</span>
              </div>
              {grp.questions.map((q) => {
                runningNum += 1;
                return (
                  <div key={q.id} className="space-y-1.5 text-xs">
                    <p className="font-semibold">
                      {runningNum}. {q.prompt} <span className="text-slate-600">[{q.marks} mk]</span>
                    </p>
                    {q.type === "mcq" && q.options && (
                      <ul className="pl-5 space-y-0.5">
                        {q.options.map((opt, i) => (
                          <li key={i}>{String.fromCharCode(65 + i)}. {opt}</li>
                        ))}
                      </ul>
                    )}
                    {q.type === "true-false" && <p className="pl-5 text-slate-600">☐ True &nbsp;&nbsp; ☐ False</p>}
                    {q.type === "matching" && q.matchLeft && q.matchRight && (
                      <div className="grid grid-cols-2 gap-4 pl-5 text-[11.5px]">
                        <div className="space-y-0.5">
                          {q.matchLeft.map((l, i) => <div key={i}>{i + 1}. {l}</div>)}
                        </div>
                        <div className="space-y-0.5">
                          {q.matchRight.map((r, i) => <div key={i}>{String.fromCharCode(65 + i)}. {r}</div>)}
                        </div>
                      </div>
                    )}
                    {!showMarkingScheme && q.diagramBox && (
                      <div className="ml-5 h-24 rounded border border-dashed border-slate-400 p-2 text-[10px] text-slate-400">
                        Diagram / Working Space
                      </div>
                    )}
                    {showMarkingScheme && (
                      <p className="ml-5 rounded bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-[11px] font-medium text-emerald-900">
                        Answer Key: {q.answerKey}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
