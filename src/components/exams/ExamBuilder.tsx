"use client";

import { useEffect, useMemo, useState } from "react";
import { jsPDF } from "jspdf";
import {
  ClipboardList,
  Copy,
  Download,
  Eye,
  FileJson,
  FolderOpen,
  KeyRound,
  LayoutTemplate,
  Plus,
  Printer,
  Shuffle,
  Trash2,
  Undo2,
} from "lucide-react";
import {
  BUILT_IN_EXAM_TEMPLATES,
  DIFFICULTY_LABELS,
  PRIMARY_QUESTION_TYPES,
  QUESTION_COUNT_PRESETS,
  QUESTION_TYPE_LABELS,
  clonePaper,
  createQuestionTemplate,
  normalizeExamPaper,
  resizeExamToQuestionCount,
  type ExamDifficulty,
  type ExamPaper,
  type ExamQuestion,
  type ExamQuestionType,
  type ExamTemplateRecord,
} from "@/src/data/examTemplates";

export type { ExamDifficulty, ExamPaper, ExamQuestion, ExamQuestionType };

const STORAGE_KEY = "nagafile-exam-builder-v1";
const TEMPLATES_STORAGE_KEY = "nagafile-exam-templates-v1";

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
  const [exam, setExam] = useState<ExamPaper>(() =>
    clonePaper(BUILT_IN_EXAM_TEMPLATES[1].paper)
  );
  const [customTemplates, setCustomTemplates] = useState<ExamTemplateRecord[]>([]);
  const [undoPaper, setUndoPaper] = useState<ExamPaper | null>(null);
  const [showMarkingScheme, setShowMarkingScheme] = useState(false);
  const [showDifficultyOnPaper, setShowDifficultyOnPaper] = useState(false);
  const [showWeightsOnPaper, setShowWeightsOnPaper] = useState(true);
  const [randomizeOrder, setRandomizeOrder] = useState(false);
  const [shuffleSeed, setShuffleSeed] = useState(42);
  const [viewMode, setViewMode] = useState<"edit" | "preview">("edit");
  const [showTemplates, setShowTemplates] = useState(false);
  const [customCountInput, setCustomCountInput] = useState<string>("9");
  const [newTemplateName, setNewTemplateName] = useState<string>("");
  const [difficultyFilter, setDifficultyFilter] = useState<"all" | ExamDifficulty>("all");

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<ExamPaper>;
          const normalized = normalizeExamPaper(parsed);
          setExam(normalized);
          setCustomCountInput(String(normalized.questions.length));
        }
      } catch {
        // safe fallback to built-in midterm starter
      }
      try {
        const rawTpl = localStorage.getItem(TEMPLATES_STORAGE_KEY);
        if (rawTpl) {
          const parsedTpl = JSON.parse(rawTpl) as ExamTemplateRecord[];
          if (Array.isArray(parsedTpl)) {
            setCustomTemplates(
              parsedTpl
                .filter((t) => t && typeof t.id === "string" && t.paper)
                .map((t) => ({
                  ...t,
                  isBuiltIn: false,
                  paper: normalizeExamPaper(t.paper),
                }))
            );
          }
        }
      } catch {
        // ignore corrupt saved templates
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, []);

  const persist = (next: ExamPaper, saveUndo = false) => {
    if (saveUndo) setUndoPaper(clonePaper(exam));
    setExam(next);
    setCustomCountInput(String(next.questions.length));
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore quota errors
    }
  };

  const persistCustomTemplates = (next: ExamTemplateRecord[]) => {
    setCustomTemplates(next);
    try {
      localStorage.setItem(TEMPLATES_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore quota errors
    }
  };

  const allTemplates = useMemo(
    () => [...BUILT_IN_EXAM_TEMPLATES, ...customTemplates],
    [customTemplates]
  );

  const totalMarks = useMemo(
    () => exam.questions.reduce((sum, q) => sum + (Number(q.marks) || 0), 0),
    [exam.questions]
  );

  const difficultyStats = useMemo(() => {
    const counts: Record<ExamDifficulty, number> = { easy: 0, medium: 0, hard: 0 };
    const marks: Record<ExamDifficulty, number> = { easy: 0, medium: 0, hard: 0 };
    for (const q of exam.questions) {
      counts[q.difficulty] = (counts[q.difficulty] ?? 0) + 1;
      marks[q.difficulty] = (marks[q.difficulty] ?? 0) + (Number(q.marks) || 0);
    }
    return { counts, marks };
  }, [exam.questions]);

  const sectionNames = useMemo(() => {
    const set = new Set<string>();
    for (const q of exam.questions) set.add(q.section);
    return Array.from(set);
  }, [exam.questions]);

  const sectionTotals = useMemo(() => {
    const map = new Map<string, number>();
    for (const q of exam.questions) {
      map.set(q.section, (map.get(q.section) ?? 0) + (Number(q.marks) || 0));
    }
    return map;
  }, [exam.questions]);

  const totalConfiguredWeight = useMemo(
    () =>
      sectionNames.reduce(
        (sum, s) => sum + (Number(exam.sectionWeights[s]) || 0),
        0
      ),
    [exam.sectionWeights, sectionNames]
  );

  const groupedSections = useMemo(() => {
    const groups = new Map<string, ExamQuestion[]>();
    for (const q of exam.questions) {
      const list = groups.get(q.section) ?? [];
      list.push(q);
      groups.set(q.section, list);
    }
    return Array.from(groups.entries()).map(([section, qs]) => {
      const marks = sectionTotals.get(section) ?? 0;
      const targetWeight = Number(exam.sectionWeights[section]) || 0;
      const actualPct = totalMarks > 0 ? Math.round((marks / totalMarks) * 100) : 0;
      return {
        section,
        marks,
        targetWeight,
        actualPct,
        questions: randomizeOrder
          ? deterministicShuffle(qs, shuffleSeed + section.length)
          : qs,
      };
    });
  }, [exam.questions, exam.sectionWeights, randomizeOrder, sectionTotals, shuffleSeed, totalMarks]);

  const visibleEditQuestions = useMemo(() => {
    if (difficultyFilter === "all") return exam.questions;
    return exam.questions.filter((q) => q.difficulty === difficultyFilter);
  }, [exam.questions, difficultyFilter]);

  const addQuestion = (type: ExamQuestionType) => {
    const lastSection =
      exam.questions[exam.questions.length - 1]?.section || "Section A — Questions";
    const existingNums = exam.questions
      .map((item) => Number(item.id.replace(/\D+/g, "")))
      .filter((n) => Number.isFinite(n));
    const nextNum =
      (existingNums.length > 0 ? Math.max(...existingNums) : exam.questions.length) + 1;
    const q = createQuestionTemplate(`q-${nextNum}`, lastSection, type, "medium");
    persist({ ...exam, questions: [...exam.questions, q] });
    onNotify(`Added ${QUESTION_TYPE_LABELS[type]}.`, "success");
  };

  const applyQuestionCount = (count: number) => {
    const clamped = Math.max(1, Math.min(200, Math.round(count)));
    if (clamped === exam.questions.length) {
      setCustomCountInput(String(clamped));
      return;
    }
    const next = resizeExamToQuestionCount(exam, clamped);
    persist(next, true);
    onNotify(
      clamped > exam.questions.length
        ? `Expanded exam to ${clamped} questions.`
        : `Trimmed exam to ${clamped} questions (Undo available).`,
      "success"
    );
  };

  const updateQuestion = (id: string, patch: Partial<ExamQuestion>) => {
    persist({
      ...exam,
      questions: exam.questions.map((q) => (q.id === id ? { ...q, ...patch } : q)),
    });
  };

  const removeQuestion = (id: string) => {
    if (exam.questions.length <= 1) {
      onNotify("An exam paper must have at least one question.", "info");
      return;
    }
    persist(
      { ...exam, questions: exam.questions.filter((q) => q.id !== id) },
      true
    );
  };

  const updateSectionWeight = (section: string, value: number) => {
    const safe = Math.max(0, Math.min(100, Number(value) || 0));
    persist({
      ...exam,
      sectionWeights: {
        ...exam.sectionWeights,
        [section]: safe,
      },
    });
  };

  const autoBalanceWeights = () => {
    const nextWeights: Record<string, number> = {};
    for (const s of sectionNames) {
      const m = sectionTotals.get(s) ?? 0;
      nextWeights[s] = totalMarks > 0 ? Math.round((m / totalMarks) * 100) : 0;
    }
    persist({ ...exam, sectionWeights: nextWeights });
    onNotify("Synced section weights to current marks.", "success");
  };

  const loadTemplate = (tpl: ExamTemplateRecord) => {
    persist(clonePaper(tpl.paper), true);
    setShowTemplates(false);
    onNotify(`Loaded "${tpl.name}" template.`, "success");
  };

  const cloneTemplate = (tpl: ExamTemplateRecord) => {
    const id = `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const copy: ExamTemplateRecord = {
      id,
      name: `${tpl.name} (Copy)`,
      style: "custom",
      description: `Cloned from ${tpl.name} · ${tpl.paper.questions.length} questions.`,
      isBuiltIn: false,
      updatedAt: new Date().toISOString(),
      paper: clonePaper(tpl.paper),
    };
    persistCustomTemplates([copy, ...customTemplates]);
    onNotify(`Cloned "${tpl.name}" to your custom templates.`, "success");
  };

  const saveCurrentAsTemplate = () => {
    const name = newTemplateName.trim() || `${exam.courseCode || "Custom"} Template`;
    const id = `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const tpl: ExamTemplateRecord = {
      id,
      name,
      style: "custom",
      description: `${exam.questions.length} Qs · ${totalMarks} marks · ${exam.duration}`,
      isBuiltIn: false,
      updatedAt: new Date().toISOString(),
      paper: clonePaper(exam),
    };
    persistCustomTemplates([tpl, ...customTemplates]);
    setNewTemplateName("");
    onNotify(`Saved "${name}" to templates.`, "success");
  };

  const renameCustomTemplate = (id: string, name: string) => {
    persistCustomTemplates(
      customTemplates.map((t) =>
        t.id === id ? { ...t, name, updatedAt: new Date().toISOString() } : t
      )
    );
  };

  const deleteCustomTemplate = (id: string) => {
    persistCustomTemplates(customTemplates.filter((t) => t.id !== id));
    onNotify("Deleted custom template.", "info");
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
    const instLines = pdf.splitTextToSize(exam.institution.toUpperCase(), maxW);
    pdf.text(instLines, pageW / 2, y, { align: "center" });
    y += instLines.length * 5.2 + 1;

    pdf.setFontSize(11);
    pdf.text(
      `${exam.examTitle}${includeKey ? " — MARKING SCHEME" : ""}`,
      pageW / 2,
      y,
      { align: "center" }
    );
    y += 5.5;

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(9.5);
    const metaText = `${exam.courseCode}: ${exam.subject}  |  ${exam.termDate}  |  Time: ${exam.duration}  |  Total: ${totalMarks} Marks`;
    const metaLines = pdf.splitTextToSize(metaText, maxW);
    pdf.text(metaLines, pageW / 2, y, { align: "center" });
    y += metaLines.length * 4.5 + 1.5;

    pdf.setDrawColor(20);
    pdf.setLineWidth(0.5);
    pdf.line(margin, y, pageW - margin, y);
    y += 6;

    if (!includeKey && exam.instructions.trim()) {
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(9);
      pdf.text("INSTRUCTIONS:", margin, y);
      y += 4;
      pdf.setFont("helvetica", "normal");
      const instTextLines = pdf.splitTextToSize(exam.instructions, maxW);
      pdf.text(instTextLines, margin, y);
      y += instTextLines.length * 4.2 + 4;
    }

    let qNum = 1;
    for (const grp of groupedSections) {
      ensureSpace(16);
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(10.5);
      const weightLabel =
        showWeightsOnPaper && grp.targetWeight > 0
          ? ` — Weight: ${grp.targetWeight}%`
          : "";
      const secTitle = `${grp.section} (${grp.marks} Marks${weightLabel})`;
      pdf.text(pdf.splitTextToSize(secTitle, maxW), margin, y);
      y += 6;

      for (const q of grp.questions) {
        ensureSpace(20);
        if (q.type === "practical" && q.scenario?.trim()) {
          pdf.setFillColor(244, 245, 247);
          const scenLines = pdf.splitTextToSize(`Scenario: ${q.scenario}`, maxW - 8);
          const boxH = scenLines.length * 4 + 4;
          ensureSpace(boxH + 8);
          pdf.rect(margin + 2, y - 3, maxW - 4, boxH, "F");
          pdf.setFont("helvetica", "italic");
          pdf.setFontSize(8.8);
          pdf.text(scenLines, margin + 5, y + 1);
          y += boxH + 2;
        }

        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(9.5);
        const diffTag =
          includeKey || showDifficultyOnPaper
            ? ` · ${DIFFICULTY_LABELS[q.difficulty]}`
            : "";
        const promptLines = pdf.splitTextToSize(
          `${qNum}. ${q.prompt}  [${q.marks} mk${diffTag}]`,
          maxW
        );
        pdf.text(promptLines, margin, y);
        y += promptLines.length * 4.5 + 1.5;

        pdf.setFont("helvetica", "normal");
        if (q.type === "mcq" && q.options) {
          q.options.forEach((opt, i) => {
            const lbl = String.fromCharCode(65 + i);
            const optLines = pdf.splitTextToSize(`${lbl}. ${opt}`, maxW - 8);
            ensureSpace(optLines.length * 4.3);
            pdf.text(optLines, margin + 5, y);
            y += optLines.length * 4.3;
          });
        } else if (q.type === "true-false") {
          pdf.text("[  ] True     [  ] False", margin + 5, y);
          y += 5;
        } else if (q.type === "fill-blank" && !includeKey) {
          pdf.setDrawColor(160);
          pdf.line(margin + 5, y + 3, pageW - margin - 20, y + 3);
          pdf.setDrawColor(20);
          y += 6;
        } else if (q.type === "matching" && q.matchLeft && q.matchRight) {
          const rows = Math.max(q.matchLeft.length, q.matchRight.length);
          for (let r = 0; r < rows; r++) {
            ensureSpace(5);
            const l = q.matchLeft[r] ? `${r + 1}. ${q.matchLeft[r]}` : "";
            const rr = q.matchRight[r]
              ? `${String.fromCharCode(65 + r)}. ${q.matchRight[r]}`
              : "";
            pdf.text(pdf.splitTextToSize(l, maxW / 2 - 6), margin + 5, y);
            pdf.text(pdf.splitTextToSize(rr, maxW / 2 - 6), pageW / 2 + 4, y);
            y += 4.6;
          }
        } else if (
          !includeKey &&
          (q.type === "short-answer" || q.type === "essay" || q.type === "practical")
        ) {
          const lineCount = q.type === "essay" ? 6 : q.type === "practical" ? 4 : 2;
          for (let l = 0; l < lineCount; l++) {
            ensureSpace(6);
            pdf.setDrawColor(190);
            pdf.line(margin + 4, y + 3, pageW - margin, y + 3);
            y += 6;
          }
          pdf.setDrawColor(20);
        }

        if (!includeKey && q.diagramBox) {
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
          const ansLines = pdf.splitTextToSize(
            `Answer Key: ${q.answerKey}`,
            maxW - 6
          );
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
      pdf.text(`Page ${p} of ${totalPages}`, pageW / 2, pageH - 9, {
        align: "center",
      });
    }

    const base =
      exam.courseCode.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "exam";
    pdf.save(`${base}${includeKey ? "-marking-scheme" : "-paper"}.pdf`);
    onNotify(
      `Exported ${includeKey ? "Marking Scheme" : "Exam Paper"} PDF.`,
      "success"
    );
  };

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(exam, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${
      exam.courseCode.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "exam"
    }.nagaexam.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const importJson = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as Partial<ExamPaper>;
        if (!Array.isArray(parsed.questions))
          throw new Error("Invalid exam JSON.");
        persist(normalizeExamPaper(parsed), true);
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
      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-3.5 space-y-3 print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <ClipboardList className="h-4 w-4 shrink-0 text-[var(--ink)]" />
            <h2 className="font-display text-sm font-semibold text-[var(--ink)]">
              Exam Builder
            </h2>
            <span className="text-[11px] font-mono text-[var(--ink-muted)] tabular-nums">
              {exam.questions.length} Qs · {totalMarks} marks · Easy {difficultyStats.counts.easy} · Medium {difficultyStats.counts.medium} · Hard {difficultyStats.counts.hard}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <button
              type="button"
              onClick={() => setShowTemplates((v) => !v)}
              className={`inline-flex min-h-8 items-center gap-1.5 rounded-lg border px-2.5 font-medium whitespace-nowrap ${
                showTemplates
                  ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]"
                  : "border-[var(--border-strong)] bg-[var(--surface)] text-[var(--ink)]"
              }`}
            >
              <LayoutTemplate className="h-3.5 w-3.5" /> Templates ({allTemplates.length})
            </button>
            <button
              type="button"
              onClick={() => setViewMode(viewMode === "edit" ? "preview" : "edit")}
              className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 font-medium whitespace-nowrap"
            >
              <Eye className="h-3.5 w-3.5" />{" "}
              {viewMode === "edit" ? "Paper Preview" : "Back to Edit"}
            </button>
            <button
              type="button"
              onClick={() => setShowMarkingScheme((v) => !v)}
              className={`inline-flex min-h-8 items-center gap-1.5 rounded-lg border px-2.5 font-semibold whitespace-nowrap ${
                showMarkingScheme
                  ? "border-emerald-600 bg-emerald-700 text-white"
                  : "border-[var(--border-hairline)] bg-[var(--surface)] text-[var(--ink-secondary)]"
              }`}
            >
              <KeyRound className="h-3.5 w-3.5" /> Key {showMarkingScheme ? "On" : "Off"}
            </button>
            <button
              type="button"
              onClick={() => {
                setRandomizeOrder((r) => !r);
                setShuffleSeed((s) => s + 17);
              }}
              className={`inline-flex min-h-8 items-center gap-1.5 rounded-lg border px-2.5 font-medium whitespace-nowrap ${
                randomizeOrder
                  ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]"
                  : "border-[var(--border-hairline)] bg-[var(--surface)]"
              }`}
            >
              <Shuffle className="h-3.5 w-3.5" /> {randomizeOrder ? "Shuffled" : "Shuffle"}
            </button>
            {undoPaper && (
              <button
                type="button"
                onClick={() => {
                  persist(undoPaper);
                  setUndoPaper(null);
                  onNotify("Restored previous exam state.", "info");
                }}
                className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 font-medium whitespace-nowrap"
              >
                <Undo2 className="h-3.5 w-3.5" /> Undo
              </button>
            )}
          </div>
        </div>

        {/* Exact Question Count Selector */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-medium text-[var(--ink-secondary)] me-1">
              Question count:
            </span>
            {QUESTION_COUNT_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => applyQuestionCount(preset)}
                className={`min-h-7 rounded-md border px-2.5 font-mono text-[11px] font-medium tabular-nums ${
                  exam.questions.length === preset
                    ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]"
                    : "border-[var(--border-hairline)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]"
                }`}
              >
                {preset}
              </button>
            ))}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                applyQuestionCount(Number(customCountInput) || exam.questions.length);
              }}
              className="inline-flex items-center gap-1 ms-1"
            >
              <input
                type="number"
                min={1}
                max={200}
                aria-label="Custom question count"
                value={customCountInput}
                onChange={(e) => setCustomCountInput(e.target.value)}
                className="h-7 w-16 rounded-md border border-[var(--border-strong)] bg-[var(--surface)] px-2 font-mono text-[11px] tabular-nums"
              />
              <button
                type="submit"
                className="min-h-7 rounded-md border border-[var(--border-strong)] bg-[var(--surface)] px-2 text-[11px] font-medium hover:bg-[var(--ink)] hover:text-[var(--canvas)]"
              >
                Set
              </button>
            </form>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <button
              type="button"
              onClick={() => exportPdf(false)}
              className="inline-flex min-h-7 items-center gap-1 rounded bg-[var(--ink)] px-2.5 font-semibold text-[var(--canvas)] whitespace-nowrap"
            >
              <Download className="h-3 w-3" /> Student PDF
            </button>
            <button
              type="button"
              onClick={() => exportPdf(true)}
              className="inline-flex min-h-7 items-center gap-1 rounded border border-emerald-600/50 bg-emerald-500/10 px-2.5 font-semibold text-emerald-800 dark:text-emerald-200 whitespace-nowrap"
            >
              <KeyRound className="h-3 w-3" /> Key PDF
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex min-h-7 items-center gap-1 rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-2 whitespace-nowrap"
            >
              <Printer className="h-3 w-3" /> Print
            </button>
            <button
              type="button"
              onClick={exportJson}
              className="inline-flex min-h-7 items-center gap-1 rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-2 whitespace-nowrap"
            >
              <FileJson className="h-3 w-3" /> Save
            </button>
            <label className="inline-flex min-h-7 cursor-pointer items-center gap-1 rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-2 whitespace-nowrap">
              <FolderOpen className="h-3 w-3" /> Load
              <input
                type="file"
                accept=".json"
                className="sr-only"
                onChange={(e) => {
                  importJson(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </label>
          </div>
        </div>

        {/* Add Question Type Row */}
        <div className="flex flex-wrap items-center gap-1.5 border-t border-[var(--border-hairline)] pt-2 text-[11px]">
          <span className="text-[var(--ink-muted)] me-1">Add question:</span>
          {PRIMARY_QUESTION_TYPES.map((qt) => (
            <button
              key={qt}
              type="button"
              onClick={() => addQuestion(qt)}
              className="inline-flex min-h-7 items-center gap-1 rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-2 font-medium hover:border-[var(--border-strong)] whitespace-nowrap"
            >
              <Plus className="h-3 w-3" /> {QUESTION_TYPE_LABELS[qt]}
            </button>
          ))}
        </div>
      </div>

      {/* Ready-to-Use Templates Library */}
      {showTemplates && (
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4 space-y-4 print:hidden">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h3 className="font-display text-sm font-semibold text-[var(--ink)]">
                Exam Templates
              </h3>
              <p className="text-xs text-[var(--ink-muted)]">
                Select any preset to start fast, clone it to create your own editable version, or save your current paper.
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={newTemplateName}
                onChange={(e) => setNewTemplateName(e.target.value)}
                placeholder="Template name..."
                className="h-8 w-44 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 text-xs"
              />
              <button
                type="button"
                onClick={saveCurrentAsTemplate}
                className="min-h-8 rounded-lg bg-[var(--ink)] px-3 text-xs font-semibold text-[var(--canvas)] whitespace-nowrap"
              >
                Save Current
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {allTemplates.map((tpl) => {
              const tplMarks = tpl.paper.questions.reduce(
                (s, q) => s + (Number(q.marks) || 0),
                0
              );
              return (
                <div
                  key={tpl.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)]/60 p-3.5 text-xs"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      {tpl.isBuiltIn ? (
                        <h4 className="font-display text-sm font-semibold text-[var(--ink)] truncate">
                          {tpl.name}
                        </h4>
                      ) : (
                        <input
                          value={tpl.name}
                          onChange={(e) =>
                            renameCustomTemplate(tpl.id, e.target.value)
                          }
                          aria-label="Custom template name"
                          className="h-7 flex-1 min-w-0 rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-2 font-display text-xs font-semibold text-[var(--ink)]"
                        />
                      )}
                      <span className="text-[11px] font-mono text-[var(--ink-muted)] shrink-0">
                        {tpl.isBuiltIn ? "Preset" : "Custom"}
                      </span>
                    </div>
                    <p className="text-[11px] text-[var(--ink-secondary)] leading-relaxed nf-wrap-anywhere">
                      {tpl.description}
                    </p>
                    <p className="text-[11px] font-mono text-[var(--ink-muted)] tabular-nums">
                      {tpl.paper.questions.length} Qs · {tplMarks} marks · {tpl.paper.duration}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => loadTemplate(tpl)}
                      className="min-h-8 flex-1 rounded-lg bg-[var(--ink)] px-2.5 text-[11px] font-semibold text-[var(--canvas)]"
                    >
                      Use Template
                    </button>
                    <button
                      type="button"
                      onClick={() => cloneTemplate(tpl)}
                      title="Clone template"
                      className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 text-[11px] font-medium"
                    >
                      <Copy className="h-3 w-3" /> Clone
                    </button>
                    {!tpl.isBuiltIn && (
                      <button
                        type="button"
                        onClick={() => deleteCustomTemplate(tpl.id)}
                        aria-label={`Delete ${tpl.name}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] text-[var(--ink-muted)] hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {viewMode === "edit" ? (
        <div className="space-y-4">
          {/* Paper Metadata */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4 text-xs">
            <label className="space-y-1 sm:col-span-2">
              <span className="text-[11px] text-[var(--ink-muted)]">
                School / Institution
              </span>
              <input
                value={exam.institution}
                onChange={(e) => persist({ ...exam, institution: e.target.value })}
                className="h-8 w-full rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-2.5 font-semibold"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] text-[var(--ink-muted)]">
                Exam Title
              </span>
              <input
                value={exam.examTitle}
                onChange={(e) => persist({ ...exam, examTitle: e.target.value })}
                className="h-8 w-full rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-2.5"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] text-[var(--ink-muted)]">
                Course Code
              </span>
              <input
                value={exam.courseCode}
                onChange={(e) => persist({ ...exam, courseCode: e.target.value })}
                className="h-8 w-full rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-2.5 font-mono"
              />
            </label>
            <label className="space-y-1 sm:col-span-2">
              <span className="text-[11px] text-[var(--ink-muted)]">
                Subject / Paper Name
              </span>
              <input
                value={exam.subject}
                onChange={(e) => persist({ ...exam, subject: e.target.value })}
                className="h-8 w-full rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-2.5"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] text-[var(--ink-muted)]">
                Duration
              </span>
              <input
                value={exam.duration}
                onChange={(e) => persist({ ...exam, duration: e.target.value })}
                className="h-8 w-full rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-2.5"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] text-[var(--ink-muted)]">
                Term / Date
              </span>
              <input
                value={exam.termDate}
                onChange={(e) => persist({ ...exam, termDate: e.target.value })}
                className="h-8 w-full rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-2.5"
              />
            </label>
            <label className="space-y-1 sm:col-span-2 lg:col-span-4">
              <span className="text-[11px] text-[var(--ink-muted)]">
                Candidate Instructions
              </span>
              <textarea
                rows={2}
                value={exam.instructions}
                onChange={(e) =>
                  persist({ ...exam, instructions: e.target.value })
                }
                className="w-full rounded border border-[var(--border-hairline)] bg-[var(--surface)] p-2 text-xs"
              />
            </label>
          </div>

          {/* Section Weights & Difficulty Controls */}
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-xs font-semibold text-[var(--ink)]">
                  Section Weights & Blueprint
                </h3>
                <p className="text-[11px] text-[var(--ink-muted)]">
                  Target weights sum:{" "}
                  <span
                    className={`font-mono font-semibold tabular-nums ${
                      totalConfiguredWeight === 100
                        ? "text-emerald-700 dark:text-emerald-400"
                        : "text-amber-700 dark:text-amber-400"
                    }`}
                  >
                    {totalConfiguredWeight}%
                  </span>
                  {totalConfiguredWeight !== 100 && " (target 100% for balanced papers)"}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-[11px]">
                <label className="inline-flex cursor-pointer items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={showWeightsOnPaper}
                    onChange={(e) => setShowWeightsOnPaper(e.target.checked)}
                  />
                  <span>Show weights on paper</span>
                </label>
                <label className="inline-flex cursor-pointer items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={showDifficultyOnPaper}
                    onChange={(e) => setShowDifficultyOnPaper(e.target.checked)}
                  />
                  <span>Show difficulty on paper</span>
                </label>
                <button
                  type="button"
                  onClick={autoBalanceWeights}
                  className="min-h-7 rounded-md border border-[var(--border-strong)] px-2.5 font-medium hover:bg-[var(--surface-subtle)]"
                >
                  Sync from Marks
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {groupedSections.map((grp) => (
                <div
                  key={grp.section}
                  className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)]/60 px-3 py-2"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-[var(--ink)] truncate">
                      {grp.section}
                    </p>
                    <p className="font-mono text-[11px] text-[var(--ink-muted)] tabular-nums">
                      {grp.questions.length} Qs · {grp.marks} mk ({grp.actualPct}% actual)
                    </p>
                  </div>
                  <label className="inline-flex items-center gap-1 shrink-0 text-[11px]">
                    <span className="text-[var(--ink-muted)]">Target</span>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={grp.targetWeight}
                      onChange={(e) =>
                        updateSectionWeight(grp.section, Number(e.target.value))
                      }
                      className="h-7 w-14 rounded border border-[var(--border-strong)] bg-[var(--surface)] px-1.5 text-end font-mono tabular-nums"
                    />
                    <span className="text-[var(--ink-muted)]">%</span>
                  </label>
                </div>
              ))}
            </div>

            {/* Difficulty Filter Bar */}
            <div className="flex flex-wrap items-center gap-1.5 border-t border-[var(--border-hairline)] pt-2.5">
              <span className="text-[11px] text-[var(--ink-muted)] me-1">
                Filter difficulty:
              </span>
              {(["all", "easy", "medium", "hard"] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setDifficultyFilter(lvl)}
                  className={`min-h-7 rounded-md border px-2.5 text-[11px] font-medium ${
                    difficultyFilter === lvl
                      ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]"
                      : "border-[var(--border-hairline)] bg-[var(--surface)] text-[var(--ink-secondary)]"
                  }`}
                >
                  {lvl === "all"
                    ? `All (${exam.questions.length})`
                    : `${DIFFICULTY_LABELS[lvl]} (${difficultyStats.counts[lvl]})`}
                </button>
              ))}
            </div>
          </div>

          {/* Question Cards */}
          <div className="space-y-3">
            {visibleEditQuestions.map((q) => {
              const globalIdx = exam.questions.findIndex((item) => item.id === q.id);
              return (
                <div
                  key={q.id}
                  className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-3.5 space-y-2.5 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 min-w-0">
                      <span className="font-mono font-bold text-[var(--ink)] tabular-nums">
                        Q{globalIdx + 1}
                      </span>
                      <select
                        aria-label="Question type"
                        value={q.type}
                        onChange={(e) => {
                          const nextType = e.target.value as ExamQuestionType;
                          updateQuestion(q.id, {
                            type: nextType,
                            options:
                              nextType === "mcq" && !q.options
                                ? ["Option A", "Option B", "Option C", "Option D"]
                                : q.options,
                            matchLeft:
                              nextType === "matching" && !q.matchLeft
                                ? ["Term 1", "Term 2"]
                                : q.matchLeft,
                            matchRight:
                              nextType === "matching" && !q.matchRight
                                ? ["Definition A", "Definition B"]
                                : q.matchRight,
                            scenario:
                              nextType === "practical" && !q.scenario
                                ? "Describe the practical case or lab scenario here."
                                : q.scenario,
                          });
                        }}
                        className="h-7 rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2 text-[11px] font-medium"
                      >
                        {PRIMARY_QUESTION_TYPES.map((qt) => (
                          <option key={qt} value={qt}>
                            {QUESTION_TYPE_LABELS[qt]}
                          </option>
                        ))}
                      </select>
                      <select
                        aria-label="Difficulty"
                        value={q.difficulty}
                        onChange={(e) =>
                          updateQuestion(q.id, {
                            difficulty: e.target.value as ExamDifficulty,
                          })
                        }
                        className="h-7 rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2 text-[11px] font-medium"
                      >
                        <option value="easy">Easy</option>
                        <option value="medium">Medium</option>
                        <option value="hard">Hard</option>
                      </select>
                      <input
                        value={q.section}
                        onChange={(e) =>
                          updateQuestion(q.id, { section: e.target.value })
                        }
                        placeholder="Section header"
                        className="h-7 w-48 max-w-full rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-2 text-[11px]"
                      />
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <label className="inline-flex items-center gap-1 text-[11px]">
                        Marks:
                        <input
                          type="number"
                          min={1}
                          max={100}
                          value={q.marks}
                          onChange={(e) =>
                            updateQuestion(q.id, {
                              marks: Math.max(1, Number(e.target.value) || 1),
                            })
                          }
                          className="h-7 w-14 rounded border border-[var(--border-strong)] bg-[var(--surface)] px-1.5 font-mono tabular-nums"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => removeQuestion(q.id)}
                        aria-label="Remove question"
                        className="text-[var(--ink-muted)] hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {q.type === "practical" && (
                    <label className="block space-y-1">
                      <span className="text-[11px] text-[var(--ink-muted)]">
                        Case / Practical Scenario Context
                      </span>
                      <textarea
                        rows={2}
                        value={q.scenario ?? ""}
                        onChange={(e) =>
                          updateQuestion(q.id, { scenario: e.target.value })
                        }
                        className="w-full rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)]/70 p-2 text-[11px]"
                      />
                    </label>
                  )}

                  <textarea
                    rows={2}
                    value={q.prompt}
                    onChange={(e) =>
                      updateQuestion(q.id, { prompt: e.target.value })
                    }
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
                          onClick={() =>
                            updateQuestion(q.id, {
                              options: [
                                ...(q.options ?? []),
                                `Option ${String.fromCharCode(
                                  65 + (q.options?.length ?? 0)
                                )}`,
                              ],
                            })
                          }
                          className="h-7 rounded border border-dashed border-[var(--border-strong)] text-[11px] font-medium"
                        >
                          + Add Option {String.fromCharCode(65 + (q.options?.length ?? 0))}
                        </button>
                      )}
                    </div>
                  )}

                  {q.type === "matching" && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <span className="text-[11px] text-[var(--ink-muted)]">
                          Column A (one per line)
                        </span>
                        <textarea
                          rows={3}
                          value={(q.matchLeft ?? []).join("\n")}
                          onChange={(e) =>
                            updateQuestion(q.id, {
                              matchLeft: e.target.value.split("\n"),
                            })
                          }
                          className="w-full rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-1.5 text-[11px]"
                        />
                      </div>
                      <div className="space-y-1">
                        <span className="text-[11px] text-[var(--ink-muted)]">
                          Column B (one per line)
                        </span>
                        <textarea
                          rows={3}
                          value={(q.matchRight ?? []).join("\n")}
                          onChange={(e) =>
                            updateQuestion(q.id, {
                              matchRight: e.target.value.split("\n"),
                            })
                          }
                          className="w-full rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-1.5 text-[11px]"
                        />
                      </div>
                    </div>
                  )}

                  {(q.type === "calculation" || q.type === "practical") && (
                    <label className="inline-flex items-center gap-1.5 text-[11px]">
                      <input
                        type="checkbox"
                        checked={Boolean(q.diagramBox)}
                        onChange={(e) =>
                          updateQuestion(q.id, { diagramBox: e.target.checked })
                        }
                      />
                      Include Diagram / Working Box on student paper
                    </label>
                  )}

                  <label className="block space-y-0.5 rounded-lg border border-emerald-500/25 bg-emerald-500/5 p-2">
                    <span className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
                      Marking Scheme / Model Answer
                    </span>
                    <input
                      value={q.answerKey}
                      onChange={(e) =>
                        updateQuestion(q.id, { answerKey: e.target.value })
                      }
                      className="w-full bg-transparent text-[11px] focus:outline-none"
                    />
                  </label>
                </div>
              );
            })}
            {visibleEditQuestions.length === 0 && (
              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-6 text-center text-xs text-[var(--ink-muted)]">
                No questions match the selected difficulty filter.
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Clean Printable A4 Preview */
        <div className="nf-print-sheet mx-auto max-w-3xl rounded-xl border border-[var(--border-strong)] bg-white p-6 sm:p-8 text-slate-900 shadow-sm space-y-5">
          <div className="border-b-2 border-slate-900 pb-3 text-center space-y-1">
            <h3 className="text-base font-bold uppercase tracking-wide nf-wrap-anywhere">
              {exam.institution}
            </h3>
            <p className="text-sm font-bold nf-wrap-anywhere">
              {exam.examTitle} {showMarkingScheme ? "— MARKING SCHEME" : ""}
            </p>
            <p className="text-xs text-slate-700 nf-wrap-anywhere">
              {exam.courseCode}: {exam.subject} · {exam.termDate} · Duration:{" "}
              {exam.duration} · <strong>Total: {totalMarks} Marks</strong>
            </p>
          </div>
          {!showMarkingScheme && (
            <div className="rounded border border-slate-300 bg-slate-50 p-3 text-xs whitespace-pre-line nf-wrap-anywhere">
              <strong>INSTRUCTIONS:</strong>
              {"\n"}
              {exam.instructions}
            </div>
          )}
          {groupedSections.map((grp) => (
            <div key={grp.section} className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-300 pb-1 text-xs font-bold uppercase">
                <span className="nf-wrap-anywhere">{grp.section}</span>
                <span className="font-mono tabular-nums shrink-0">
                  {grp.marks} Marks
                  {showWeightsOnPaper && grp.targetWeight > 0
                    ? ` · ${grp.targetWeight}% weight`
                    : ""}
                </span>
              </div>
              {grp.questions.map((q) => {
                runningNum += 1;
                return (
                  <div key={q.id} className="space-y-1.5 text-xs break-inside-avoid">
                    {q.type === "practical" && q.scenario?.trim() && (
                      <div className="rounded border border-slate-200 bg-slate-50 px-3 py-2 text-[11.5px] italic text-slate-700 nf-wrap-anywhere">
                        <strong>Case Scenario:</strong> {q.scenario}
                      </div>
                    )}
                    <p className="font-semibold nf-wrap-anywhere">
                      {runningNum}. {q.prompt}{" "}
                      <span className="text-slate-600 font-normal">
                        [{q.marks} mk
                        {showMarkingScheme || showDifficultyOnPaper
                          ? ` · ${DIFFICULTY_LABELS[q.difficulty]}`
                          : ""}
                        ]
                      </span>
                    </p>
                    {q.type === "mcq" && q.options && (
                      <ul className="pl-5 space-y-0.5 nf-wrap-anywhere">
                        {q.options.map((opt, i) => (
                          <li key={i}>
                            {String.fromCharCode(65 + i)}. {opt}
                          </li>
                        ))}
                      </ul>
                    )}
                    {q.type === "true-false" && (
                      <p className="pl-5 text-slate-600">
                        ☐ True &nbsp;&nbsp; ☐ False
                      </p>
                    )}
                    {q.type === "fill-blank" && !showMarkingScheme && (
                      <div className="ml-5 h-5 border-b border-dashed border-slate-400" />
                    )}
                    {q.type === "matching" && q.matchLeft && q.matchRight && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pl-5 text-[11.5px]">
                        <div className="space-y-0.5 nf-wrap-anywhere">
                          {q.matchLeft.map((l, i) => (
                            <div key={i}>
                              {i + 1}. {l}
                            </div>
                          ))}
                        </div>
                        <div className="space-y-0.5 nf-wrap-anywhere">
                          {q.matchRight.map((r, i) => (
                            <div key={i}>
                              {String.fromCharCode(65 + i)}. {r}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    {!showMarkingScheme &&
                      (q.type === "short-answer" ||
                        q.type === "essay" ||
                        q.type === "practical") && (
                        <div className="ml-5 space-y-3 pt-1">
                          {Array.from({
                            length:
                              q.type === "essay"
                                ? 5
                                : q.type === "practical"
                                ? 3
                                : 2,
                          }).map((_, li) => (
                            <div
                              key={li}
                              className="h-3 border-b border-slate-300"
                            />
                          ))}
                        </div>
                      )}
                    {!showMarkingScheme && q.diagramBox && (
                      <div className="ml-5 h-24 rounded border border-dashed border-slate-400 p-2 text-[10px] text-slate-400">
                        Diagram / Working Space
                      </div>
                    )}
                    {showMarkingScheme && (
                      <p className="ml-5 rounded bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-[11px] font-medium text-emerald-900 nf-wrap-anywhere">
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
