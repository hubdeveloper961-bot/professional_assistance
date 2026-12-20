"use client";

import { useEffect, useMemo, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { CitationStudio } from "@/src/components/citations/CitationStudio";
import { ExamBuilder } from "@/src/components/exams/ExamBuilder";
import { BookStudio } from "@/src/components/books/BookStudio";

export type EduTab = "citations" | "exam" | "book" | "calc" | "gpa" | "chemistry" | "study";

const ELEMENTS: Array<{ n: number; sym: string; name: string; mass: number }> = [
  { n: 1, sym: "H", name: "Hydrogen", mass: 1.008 },
  { n: 2, sym: "He", name: "Helium", mass: 4.0026 },
  { n: 6, sym: "C", name: "Carbon", mass: 12.011 },
  { n: 7, sym: "N", name: "Nitrogen", mass: 14.007 },
  { n: 8, sym: "O", name: "Oxygen", mass: 15.999 },
  { n: 11, sym: "Na", name: "Sodium", mass: 22.99 },
  { n: 12, sym: "Mg", name: "Magnesium", mass: 24.305 },
  { n: 13, sym: "Al", name: "Aluminium", mass: 26.982 },
  { n: 14, sym: "Si", name: "Silicon", mass: 28.085 },
  { n: 15, sym: "P", name: "Phosphorus", mass: 30.974 },
  { n: 16, sym: "S", name: "Sulfur", mass: 32.06 },
  { n: 17, sym: "Cl", name: "Chlorine", mass: 35.45 },
  { n: 19, sym: "K", name: "Potassium", mass: 39.098 },
  { n: 20, sym: "Ca", name: "Calcium", mass: 40.078 },
  { n: 26, sym: "Fe", name: "Iron", mass: 55.845 },
  { n: 29, sym: "Cu", name: "Copper", mass: 63.546 },
  { n: 30, sym: "Zn", name: "Zinc", mass: 65.38 },
  { n: 47, sym: "Ag", name: "Silver", mass: 107.868 },
  { n: 53, sym: "I", name: "Iodine", mass: 126.904 },
  { n: 79, sym: "Au", name: "Gold", mass: 196.967 },
];

const MASS_MAP = new Map(ELEMENTS.map((e) => [e.sym, e.mass]));

function calcMolarMass(formula: string): number | null {
  const re = /([A-Z][a-z]?)(\d*)/g;
  let m: RegExpExecArray | null;
  let total = 0;
  let matched = false;
  while ((m = re.exec(formula.trim())) !== null) {
    const mass = MASS_MAP.get(m[1]);
    if (mass === undefined) return null;
    total += mass * (m[2] ? Number(m[2]) : 1);
    matched = true;
  }
  return matched ? total : null;
}

function gcd(a: number, b: number): number {
  a = Math.abs(a); b = Math.abs(b);
  while (b) { const t = b; b = a % b; a = t; }
  return a || 1;
}

// Safe arithmetic evaluator without eval()
function safeCalc(expr: string): string {
  const cleaned = expr.replace(/[^0-9+\-*/().^%\s]/g, "");
  if (!cleaned.trim()) return "0";
  try {
    const fn = new Function(`"use strict"; return (${cleaned.replace(/\^/g, "**")});`);
    const res = fn();
    return typeof res === "number" && Number.isFinite(res) ? String(Number(res.toFixed(10))) : "Error";
  } catch {
    return "Error";
  }
}

interface CourseRow { id: string; name: string; credits: number; grade: number }
interface Card { id: string; q: string; a: string }

export function EducationStudio({
  initialTab,
  onNotify = () => {},
}: {
  initialTab?: EduTab;
  onNotify?: (msg: string, kind?: "info" | "success" | "error") => void;
}) {
  const [tab, setTab] = useState<EduTab>(initialTab ?? "citations");

  useEffect(() => {
    if (initialTab) {
      const raf = window.requestAnimationFrame(() => setTab(initialTab));
      return () => window.cancelAnimationFrame(raf);
    }
  }, [initialTab]);

  // Calculator
  const [expr, setExpr] = useState("(12 + 8) * 3");
  const [sciVal, setSciVal] = useState(30);
  const [fracA, setFracA] = useState([1, 2]);
  const [fracB, setFracB] = useState([1, 3]);
  const [radius, setRadius] = useState(5);

  // GPA
  const [courses, setCourses] = useState<CourseRow[]>([
    { id: "1", name: "Mathematics", credits: 4, grade: 4.0 },
    { id: "2", name: "Computer Science", credits: 3, grade: 3.7 },
    { id: "3", name: "Physics", credits: 3, grade: 3.3 },
  ]);

  // Chemistry
  const [formula, setFormula] = useState("H2O");
  const [elemQuery, setElemQuery] = useState("");

  // Study
  const [cards, setCards] = useState<Card[]>([{ id: "1", q: "What is HTTP 404?", a: "Not Found status code." }]);
  const [flipped, setFlipped] = useState<Record<string, boolean>>({});
  const [newQ, setNewQ] = useState("");
  const [newA, setNewA] = useState("");
  const [citeAuthor, setCiteAuthor] = useState("Doe, J.");
  const [citeYear, setCiteYear] = useState("2025");
  const [citeTitle, setCiteTitle] = useState("Modern Client-Side Web Tools");
  const [citePub, setCitePub] = useState("Open Web Press");

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      try {
        const saved = localStorage.getItem("nagafile-flashcards");
        if (saved) setCards(JSON.parse(saved));
      } catch {
        // ignore
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, []);

  const persistCards = (next: Card[]) => {
    setCards(next);
    try { localStorage.setItem("nagafile-flashcards", JSON.stringify(next)); } catch { /* ignore */ }
  };

  const gpa = useMemo(() => {
    const totalCredits = courses.reduce((s, c) => s + c.credits, 0);
    const totalPts = courses.reduce((s, c) => s + c.credits * c.grade, 0);
    return totalCredits ? totalPts / totalCredits : 0;
  }, [courses]);

  const sumNum = fracA[0] * fracB[1] + fracB[0] * fracA[1];
  const sumDen = fracA[1] * fracB[1] || 1;
  const g = gcd(sumNum, sumDen);

  const molar = useMemo(() => calcMolarMass(formula), [formula]);
  const filteredElements = useMemo(
    () => ELEMENTS.filter((e) => `${e.n} ${e.sym} ${e.name}`.toLowerCase().includes(elemQuery.trim().toLowerCase())),
    [elemQuery]
  );

  const apa = `${citeAuthor} (${citeYear}). ${citeTitle}. ${citePub}.`;
  const mla = `${citeAuthor} "${citeTitle}." ${citePub}, ${citeYear}.`;
  const chicago = `${citeAuthor} ${citeYear}. ${citeTitle}. ${citePub}.`;

  const tabs: Array<{ id: EduTab; label: string }> = [
    { id: "citations", label: "Citations & References" },
    { id: "exam", label: "Teacher Exam Builder" },
    { id: "book", label: "Book Authoring Studio" },
    { id: "calc", label: "Math & Geometry" },
    { id: "gpa", label: "GPA / CGPA" },
    { id: "chemistry", label: "Periodic & Molar Mass" },
    { id: "study", label: "Flashcards & Quick Cite" },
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

      {tab === "citations" && <CitationStudio onNotify={onNotify} />}
      {tab === "exam" && <ExamBuilder onNotify={onNotify} />}
      {tab === "book" && <BookStudio onNotify={onNotify} />}

      {tab === "calc" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4 space-y-2.5">
            <h3 className="font-display text-sm font-semibold">Expression Calculator</h3>
            <input dir="ltr" value={expr} onChange={(e) => setExpr(e.target.value)} className="h-10 w-full rounded-lg border border-[var(--border-strong)] px-3 font-mono text-sm" />
            <p className="font-display text-xl font-semibold tabular-nums">= {safeCalc(expr)}</p>
          </div>

          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4 space-y-2.5">
            <h3 className="font-display text-sm font-semibold">Scientific (degrees)</h3>
            <input type="number" value={sciVal} onChange={(e) => setSciVal(Number(e.target.value) || 0)} className="h-10 w-full rounded-lg border border-[var(--border-strong)] px-3 tabular-nums" />
            <p className="font-mono tabular-nums text-[var(--ink-secondary)]">
              sin: {Math.sin((sciVal * Math.PI) / 180).toFixed(4)} · cos: {Math.cos((sciVal * Math.PI) / 180).toFixed(4)} · √: {sciVal >= 0 ? Math.sqrt(sciVal).toFixed(4) : "N/A"} · log₁₀: {sciVal > 0 ? Math.log10(sciVal).toFixed(4) : "N/A"}
            </p>
          </div>

          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4 space-y-2.5">
            <h3 className="font-display text-sm font-semibold">Fraction Adder</h3>
            <div className="flex flex-wrap items-center gap-2">
              <input type="number" value={fracA[0]} onChange={(e) => setFracA([Number(e.target.value) || 0, fracA[1]])} className="h-9 w-16 rounded-lg border border-[var(--border-strong)] px-2 tabular-nums" />
              <span>/</span>
              <input type="number" value={fracA[1]} onChange={(e) => setFracA([fracA[0], Number(e.target.value) || 1])} className="h-9 w-16 rounded-lg border border-[var(--border-strong)] px-2 tabular-nums" />
              <span>+</span>
              <input type="number" value={fracB[0]} onChange={(e) => setFracB([Number(e.target.value) || 0, fracB[1]])} className="h-9 w-16 rounded-lg border border-[var(--border-strong)] px-2 tabular-nums" />
              <span>/</span>
              <input type="number" value={fracB[1]} onChange={(e) => setFracB([fracB[0], Number(e.target.value) || 1])} className="h-9 w-16 rounded-lg border border-[var(--border-strong)] px-2 tabular-nums" />
            </div>
            <p className="font-display text-base font-semibold tabular-nums">
              = {sumNum / g}/{sumDen / g} ({(sumNum / sumDen).toFixed(4)})
            </p>
          </div>

          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4 space-y-2.5">
            <h3 className="font-display text-sm font-semibold">Circle & Sphere Geometry</h3>
            <label className="flex items-center gap-2">
              <span>Radius (r):</span>
              <input type="number" value={radius} onChange={(e) => setRadius(Number(e.target.value) || 0)} className="h-9 w-24 rounded-lg border border-[var(--border-strong)] px-2 tabular-nums" />
            </label>
            <p className="font-mono tabular-nums text-[var(--ink-secondary)]">
              Area: {(Math.PI * radius * radius).toFixed(2)} · Circumf.: {(2 * Math.PI * radius).toFixed(2)} · Sphere Vol: {((4 / 3) * Math.PI * radius ** 3).toFixed(2)}
            </p>
          </div>
        </div>
      )}

      {tab === "gpa" && (
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4 space-y-4">
          <div className="space-y-2">
            {courses.map((c) => (
              <div key={c.id} className="grid grid-cols-1 sm:grid-cols-[1fr_100px_110px_40px] gap-2 text-xs items-center">
                <input value={c.name} onChange={(e) => setCourses(courses.map((x) => (x.id === c.id ? { ...x, name: e.target.value } : x)))} className="h-9 rounded-lg border border-[var(--border-hairline)] px-2.5" />
                <input type="number" min={1} value={c.credits} onChange={(e) => setCourses(courses.map((x) => (x.id === c.id ? { ...x, credits: Number(e.target.value) || 0 } : x)))} className="h-9 rounded-lg border border-[var(--border-hairline)] px-2.5 tabular-nums" />
                <select value={c.grade} onChange={(e) => setCourses(courses.map((x) => (x.id === c.id ? { ...x, grade: Number(e.target.value) } : x)))} className="h-9 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-2">
                  <option value={4.0}>A (4.0)</option>
                  <option value={3.7}>A- (3.7)</option>
                  <option value={3.3}>B+ (3.3)</option>
                  <option value={3.0}>B (3.0)</option>
                  <option value={2.7}>B- (2.7)</option>
                  <option value={2.3}>C+ (2.3)</option>
                  <option value={2.0}>C (2.0)</option>
                  <option value={1.0}>D (1.0)</option>
                  <option value={0}>F (0.0)</option>
                </select>
                <button type="button" onClick={() => setCourses(courses.filter((x) => x.id !== c.id))} aria-label="Remove course" className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)]">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--border-hairline)]">
            <button type="button" onClick={() => setCourses([...courses, { id: String(Date.now()), name: "Course", credits: 3, grade: 3.0 }])} className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-[var(--border-strong)] px-3 text-xs font-medium">
              <Plus className="h-3.5 w-3.5" /> Add Course
            </button>
            <p className="font-display text-xl font-semibold tabular-nums">GPA: {gpa.toFixed(2)} / 4.00</p>
          </div>
        </div>
      )}

      {tab === "chemistry" && (
        <div className="space-y-4">
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4 space-y-2">
            <h3 className="font-display text-sm font-semibold">Molecular Weight Calculator</h3>
            <div className="flex flex-wrap items-center gap-3">
              <input dir="ltr" value={formula} onChange={(e) => setFormula(e.target.value)} placeholder="e.g. H2O, CO2, NaCl, C6H12O6" className="h-10 rounded-lg border border-[var(--border-strong)] px-3 font-mono text-sm" />
              <span className="font-display text-lg font-semibold tabular-nums">
                {molar !== null ? `${molar.toFixed(3)} g/mol` : "Unknown element symbol"}
              </span>
            </div>
          </div>

          <div className="space-y-2">
            <input value={elemQuery} onChange={(e) => setElemQuery(e.target.value)} placeholder="Search common elements..." className="h-9 w-full max-w-xs rounded-lg border border-[var(--border-strong)] px-3 text-xs" />
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-2">
              {filteredElements.map((el) => (
                <button
                  key={el.n}
                  type="button"
                  onClick={() => setFormula((f) => `${f}${el.sym}`)}
                  className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-3 text-start hover:border-[var(--border-strong)]"
                >
                  <p className="text-[11px] text-[var(--ink-muted)] tabular-nums">{el.n}</p>
                  <p className="font-display text-lg font-bold text-[var(--ink)]">{el.sym}</p>
                  <p className="text-xs text-[var(--ink-secondary)] truncate">{el.name}</p>
                  <p className="font-mono text-[10px] text-[var(--ink-muted)] tabular-nums">{el.mass}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === "study" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4 space-y-3">
            <h3 className="font-display text-sm font-semibold">Flashcards (Tap to Flip)</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <input value={newQ} onChange={(e) => setNewQ(e.target.value)} placeholder="Question" className="h-9 rounded-lg border border-[var(--border-strong)] px-2.5" />
              <input value={newA} onChange={(e) => setNewA(e.target.value)} placeholder="Answer" className="h-9 rounded-lg border border-[var(--border-strong)] px-2.5" />
            </div>
            <button
              type="button"
              onClick={() => {
                if (!newQ.trim() || !newA.trim()) return;
                persistCards([{ id: String(Date.now()), q: newQ.trim(), a: newA.trim() }, ...cards]);
                setNewQ(""); setNewA("");
              }}
              className="min-h-9 rounded-lg bg-[var(--ink)] px-3.5 text-xs font-semibold text-[var(--canvas)]"
            >
              Add Flashcard
            </button>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {cards.map((c) => {
                const isFlip = !!flipped[c.id];
                return (
                  <div key={c.id} className="flex items-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-3">
                    <button
                      type="button"
                      onClick={() => setFlipped({ ...flipped, [c.id]: !isFlip })}
                      className="flex-1 text-start text-xs"
                    >
                      <span className="text-[10px] font-medium text-[var(--ink-muted)] block">{isFlip ? "Answer" : "Question"}</span>
                      <span className="font-medium text-[var(--ink)]">{isFlip ? c.a : c.q}</span>
                    </button>
                    <button type="button" onClick={() => persistCards(cards.filter((x) => x.id !== c.id))} aria-label="Delete card" className="text-[var(--ink-muted)] hover:text-[var(--ink)]">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4 space-y-3 text-xs">
            <h3 className="font-display text-sm font-semibold">Citation Formatter (APA / MLA / Chicago)</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input value={citeAuthor} onChange={(e) => setCiteAuthor(e.target.value)} placeholder="Author (Last, F.)" className="h-9 rounded-lg border border-[var(--border-strong)] px-2.5" />
              <input value={citeYear} onChange={(e) => setCiteYear(e.target.value)} placeholder="Year" className="h-9 rounded-lg border border-[var(--border-strong)] px-2.5" />
              <input value={citeTitle} onChange={(e) => setCiteTitle(e.target.value)} placeholder="Title" className="h-9 rounded-lg border border-[var(--border-strong)] px-2.5" />
              <input value={citePub} onChange={(e) => setCitePub(e.target.value)} placeholder="Publisher / Site" className="h-9 rounded-lg border border-[var(--border-strong)] px-2.5" />
            </div>
            <div className="space-y-2">
              <div className="rounded-lg bg-[var(--surface-subtle)] p-2.5"><strong>APA:</strong> {apa}</div>
              <div className="rounded-lg bg-[var(--surface-subtle)] p-2.5"><strong>MLA:</strong> {mla}</div>
              <div className="rounded-lg bg-[var(--surface-subtle)] p-2.5"><strong>Chicago:</strong> {chicago}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
