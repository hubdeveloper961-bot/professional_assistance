"use client";

import { useEffect, useMemo, useState } from "react";
import { jsPDF } from "jspdf";
import { CheckSquare, Download, Plus, Trash2 } from "lucide-react";

export type BizTab = "documents" | "finance" | "dates" | "planner";
type DocKind = "INVOICE" | "RECEIPT" | "QUOTATION" | "PURCHASE ORDER";

interface LineItem {
  id: string;
  desc: string;
  qty: number;
  price: number;
}

interface Task {
  id: string;
  text: string;
  done: boolean;
}

export function BusinessStudio({ initialTab }: { initialTab?: BizTab } = {}) {
  const [tab, setTab] = useState<BizTab>(initialTab ?? "documents");

  useEffect(() => {
    if (initialTab) {
      const raf = window.requestAnimationFrame(() => setTab(initialTab));
      return () => window.cancelAnimationFrame(raf);
    }
    const h = window.location.hash.replace(/^#/, "");
    if (["documents", "finance", "dates", "planner"].includes(h)) {
      const raf = window.requestAnimationFrame(() => setTab(h as BizTab));
      return () => window.cancelAnimationFrame(raf);
    }
  }, [initialTab]);

  // Document builder
  const [docKind, setDocKind] = useState<DocKind>("INVOICE");
  const [docNum, setDocNum] = useState("INV-2026-001");
  const [fromName, setFromName] = useState("NagaFile Studio");
  const [toName, setToName] = useState("Client Name");
  const [currency, setCurrency] = useState("USD");
  const [taxRate, setTaxRate] = useState(18);
  const [items, setItems] = useState<LineItem[]>([
    { id: "1", desc: "Design & Setup Service", qty: 1, price: 250 },
    { id: "2", desc: "Hosting Consultation", qty: 2, price: 75 },
  ]);

  // Finance calcs
  const [cost, setCost] = useState(100);
  const [sell, setSell] = useState(145);
  const [vatAmount, setVatAmount] = useState(1000);
  const [vatPct, setVatPct] = useState(18);
  const [discountPrice, setDiscountPrice] = useState(200);
  const [discountPct, setDiscountPct] = useState(15);
  const [grossSalary, setGrossSalary] = useState(2500);
  const [deductionPct, setDeductionPct] = useState(12);

  // Unit & Date calcs
  const [unitVal, setUnitVal] = useState(10);
  const [unitPair, setUnitPair] = useState("km-mi");
  const [dateA, setDateA] = useState("2026-01-01");
  const [dateB, setDateB] = useState("2026-12-31");
  const [birthDate, setBirthDate] = useState("2000-06-15");

  // Planner
  const [tasks, setTasks] = useState<Task[]>([]);
  const [taskInput, setTaskInput] = useState("");

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      try {
        const saved = localStorage.getItem("nagafile-planner-tasks");
        if (saved) setTasks(JSON.parse(saved));
      } catch {
        // ignore
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, []);

  const persistTasks = (next: Task[]) => {
    setTasks(next);
    try {
      localStorage.setItem("nagafile-planner-tasks", JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const subtotal = useMemo(() => items.reduce((s, it) => s + it.qty * it.price, 0), [items]);
  const taxVal = useMemo(() => (subtotal * taxRate) / 100, [subtotal, taxRate]);
  const grandTotal = subtotal + taxVal;

  const generateDocPdf = () => {
    const doc = new jsPDF({ unit: "pt", format: "a4" });
    doc.setFont("helvetica", "bold");
    doc.setFontSize(22);
    doc.text(docKind, 40, 60);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);
    doc.text(`Reference: ${docNum}`, 40, 82);
    doc.text(`Date: ${new Date().toISOString().slice(0, 10)}`, 40, 98);
    doc.setFont("helvetica", "bold");
    doc.text("From:", 40, 134);
    doc.text("Bill To:", 320, 134);
    doc.setFont("helvetica", "normal");
    doc.text(fromName, 40, 150);
    doc.text(toName, 320, 150);

    let y = 195;
    doc.setFont("helvetica", "bold");
    doc.text("Description", 40, y);
    doc.text("Qty", 360, y, { align: "right" });
    doc.text("Unit", 450, y, { align: "right" });
    doc.text("Total", 550, y, { align: "right" });
    doc.line(40, y + 6, 555, y + 6);
    y += 26;
    doc.setFont("helvetica", "normal");
    items.forEach((it) => {
      doc.text(it.desc.slice(0, 48), 40, y);
      doc.text(String(it.qty), 360, y, { align: "right" });
      doc.text(`${currency} ${it.price.toFixed(2)}`, 450, y, { align: "right" });
      doc.text(`${currency} ${(it.qty * it.price).toFixed(2)}`, 550, y, { align: "right" });
      y += 22;
    });
    doc.line(40, y + 6, 555, y + 6);
    y += 28;
    doc.text(`Subtotal: ${currency} ${subtotal.toFixed(2)}`, 550, y, { align: "right" });
    y += 18;
    doc.text(`Tax / VAT (${taxRate}%): ${currency} ${taxVal.toFixed(2)}`, 550, y, { align: "right" });
    y += 22;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.text(`Total: ${currency} ${grandTotal.toFixed(2)}`, 550, y, { align: "right" });
    doc.save(`${docNum.toLowerCase().replace(/[^a-z0-9-_]/g, "-")}.pdf`);
  };

  const unitConverted = useMemo(() => {
    switch (unitPair) {
      case "km-mi": return `${(unitVal * 0.621371).toFixed(4)} mi`;
      case "mi-km": return `${(unitVal / 0.621371).toFixed(4)} km`;
      case "kg-lb": return `${(unitVal * 2.20462).toFixed(4)} lb`;
      case "lb-kg": return `${(unitVal / 2.20462).toFixed(4)} kg`;
      case "c-f": return `${((unitVal * 9) / 5 + 32).toFixed(2)} °F`;
      case "f-c": return `${(((unitVal - 32) * 5) / 9).toFixed(2)} °C`;
      case "mb-gb": return `${(unitVal / 1024).toFixed(4)} GB`;
      default: return `${unitVal}`;
    }
  }, [unitVal, unitPair]);

  const dateDiff = useMemo(() => {
    const a = new Date(dateA);
    const b = new Date(dateB);
    if (isNaN(a.getTime()) || isNaN(b.getTime())) return { days: 0, workdays: 0 };
    const start = a <= b ? a : b;
    const end = a <= b ? b : a;
    const days = Math.round((end.getTime() - start.getTime()) / 86400000);
    let workdays = 0;
    const cur = new Date(start);
    while (cur <= end) {
      const day = cur.getDay();
      if (day !== 0 && day !== 6) workdays++;
      cur.setDate(cur.getDate() + 1);
      if (workdays > 10000) break;
    }
    return { days, workdays };
  }, [dateA, dateB]);

  const ageYears = useMemo(() => {
    const b = new Date(birthDate);
    if (isNaN(b.getTime())) return 0;
    const now = new Date();
    let age = now.getFullYear() - b.getFullYear();
    const m = now.getMonth() - b.getMonth();
    if (m < 0 || (m === 0 && now.getDate() < b.getDate())) age--;
    return Math.max(0, age);
  }, [birthDate]);

  const tabs: Array<{ id: BizTab; label: string }> = [
    { id: "documents", label: "Invoice / Receipt / PO" },
    { id: "finance", label: "Profit / VAT / Payroll" },
    { id: "dates", label: "Units / Date / Age" },
    { id: "planner", label: "Daily Planner" },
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

      {tab === "documents" && (
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <select value={docKind} onChange={(e) => setDocKind(e.target.value as DocKind)} className="h-9 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-2.5">
              <option value="INVOICE">Invoice</option>
              <option value="RECEIPT">Receipt</option>
              <option value="QUOTATION">Quotation</option>
              <option value="PURCHASE ORDER">Purchase Order</option>
            </select>
            <input value={docNum} onChange={(e) => setDocNum(e.target.value)} placeholder="Doc #" className="h-9 rounded-lg border border-[var(--border-strong)] px-2.5" />
            <input value={currency} onChange={(e) => setCurrency(e.target.value)} placeholder="Currency" className="h-9 rounded-lg border border-[var(--border-strong)] px-2.5" />
            <input type="number" value={taxRate} onChange={(e) => setTaxRate(Number(e.target.value) || 0)} placeholder="Tax %" className="h-9 rounded-lg border border-[var(--border-strong)] px-2.5" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <input value={fromName} onChange={(e) => setFromName(e.target.value)} placeholder="From (Your Business)" className="h-9 rounded-lg border border-[var(--border-strong)] px-2.5" />
            <input value={toName} onChange={(e) => setToName(e.target.value)} placeholder="Bill To (Client)" className="h-9 rounded-lg border border-[var(--border-strong)] px-2.5" />
          </div>

          <div className="space-y-2">
            {items.map((it) => (
              <div key={it.id} className="grid grid-cols-1 sm:grid-cols-[1fr_80px_110px_40px] gap-2 text-xs items-center">
                <input
                  value={it.desc}
                  onChange={(e) => setItems(items.map((x) => (x.id === it.id ? { ...x, desc: e.target.value } : x)))}
                  placeholder="Item description"
                  className="h-9 rounded-lg border border-[var(--border-hairline)] px-2.5"
                />
                <input
                  type="number"
                  min={1}
                  value={it.qty}
                  onChange={(e) => setItems(items.map((x) => (x.id === it.id ? { ...x, qty: Number(e.target.value) || 0 } : x)))}
                  className="h-9 rounded-lg border border-[var(--border-hairline)] px-2.5 tabular-nums"
                />
                <input
                  type="number"
                  value={it.price}
                  onChange={(e) => setItems(items.map((x) => (x.id === it.id ? { ...x, price: Number(e.target.value) || 0 } : x)))}
                  className="h-9 rounded-lg border border-[var(--border-hairline)] px-2.5 tabular-nums"
                />
                <button
                  type="button"
                  onClick={() => setItems(items.filter((x) => x.id !== it.id))}
                  aria-label="Remove line"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)]"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() => setItems([...items, { id: String(Date.now()), desc: "New Item", qty: 1, price: 0 }])}
              className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-[var(--border-hairline)] px-3 text-xs font-medium"
            >
              <Plus className="h-3.5 w-3.5" /> Add item
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border-hairline)] pt-4">
            <div className="text-xs space-y-0.5 tabular-nums">
              <p className="text-[var(--ink-secondary)]">Subtotal: {currency} {subtotal.toFixed(2)}</p>
              <p className="text-[var(--ink-secondary)]">Tax ({taxRate}%): {currency} {taxVal.toFixed(2)}</p>
              <p className="font-display text-base font-semibold text-[var(--ink)]">Total: {currency} {grandTotal.toFixed(2)}</p>
            </div>
            <button
              type="button"
              onClick={generateDocPdf}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[var(--ink)] px-4 text-xs font-semibold text-[var(--canvas)]"
            >
              <Download className="h-3.5 w-3.5" />
              Download {docKind} PDF
            </button>
          </div>
        </div>
      )}

      {tab === "finance" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4 space-y-2.5">
            <h3 className="font-display text-sm font-semibold">Profit & Margin</h3>
            <div className="grid grid-cols-2 gap-2">
              <input type="number" value={cost} onChange={(e) => setCost(Number(e.target.value) || 0)} placeholder="Cost" className="h-9 rounded-lg border border-[var(--border-strong)] px-2.5 tabular-nums" />
              <input type="number" value={sell} onChange={(e) => setSell(Number(e.target.value) || 0)} placeholder="Selling price" className="h-9 rounded-lg border border-[var(--border-strong)] px-2.5 tabular-nums" />
            </div>
            <p className="tabular-nums text-[var(--ink-secondary)]">
              Profit: <strong className="text-[var(--ink)]">{(sell - cost).toFixed(2)}</strong> · Margin:{" "}
              <strong className="text-[var(--ink)]">{sell ? (((sell - cost) / sell) * 100).toFixed(1) : "0"}%</strong> · Markup:{" "}
              <strong className="text-[var(--ink)]">{cost ? (((sell - cost) / cost) * 100).toFixed(1) : "0"}%</strong>
            </p>
          </div>

          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4 space-y-2.5">
            <h3 className="font-display text-sm font-semibold">VAT / Sales Tax</h3>
            <div className="grid grid-cols-2 gap-2">
              <input type="number" value={vatAmount} onChange={(e) => setVatAmount(Number(e.target.value) || 0)} placeholder="Net Amount" className="h-9 rounded-lg border border-[var(--border-strong)] px-2.5 tabular-nums" />
              <input type="number" value={vatPct} onChange={(e) => setVatPct(Number(e.target.value) || 0)} placeholder="VAT %" className="h-9 rounded-lg border border-[var(--border-strong)] px-2.5 tabular-nums" />
            </div>
            <p className="tabular-nums text-[var(--ink-secondary)]">
              Tax: <strong className="text-[var(--ink)]">{((vatAmount * vatPct) / 100).toFixed(2)}</strong> · Total:{" "}
              <strong className="text-[var(--ink)]">{(vatAmount * (1 + vatPct / 100)).toFixed(2)}</strong>
            </p>
          </div>

          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4 space-y-2.5">
            <h3 className="font-display text-sm font-semibold">Discount Calculator</h3>
            <div className="grid grid-cols-2 gap-2">
              <input type="number" value={discountPrice} onChange={(e) => setDiscountPrice(Number(e.target.value) || 0)} className="h-9 rounded-lg border border-[var(--border-strong)] px-2.5 tabular-nums" />
              <input type="number" value={discountPct} onChange={(e) => setDiscountPct(Number(e.target.value) || 0)} className="h-9 rounded-lg border border-[var(--border-strong)] px-2.5 tabular-nums" />
            </div>
            <p className="tabular-nums text-[var(--ink-secondary)]">
              Save: <strong className="text-[var(--ink)]">{((discountPrice * discountPct) / 100).toFixed(2)}</strong> · Final:{" "}
              <strong className="text-[var(--ink)]">{(discountPrice * (1 - discountPct / 100)).toFixed(2)}</strong>
            </p>
          </div>

          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4 space-y-2.5">
            <h3 className="font-display text-sm font-semibold">Payroll Estimate</h3>
            <div className="grid grid-cols-2 gap-2">
              <input type="number" value={grossSalary} onChange={(e) => setGrossSalary(Number(e.target.value) || 0)} placeholder="Gross" className="h-9 rounded-lg border border-[var(--border-strong)] px-2.5 tabular-nums" />
              <input type="number" value={deductionPct} onChange={(e) => setDeductionPct(Number(e.target.value) || 0)} placeholder="Deduction %" className="h-9 rounded-lg border border-[var(--border-strong)] px-2.5 tabular-nums" />
            </div>
            <p className="tabular-nums text-[var(--ink-secondary)]">
              Deductions: <strong className="text-[var(--ink)]">{((grossSalary * deductionPct) / 100).toFixed(2)}</strong> · Net:{" "}
              <strong className="text-[var(--ink)]">{(grossSalary * (1 - deductionPct / 100)).toFixed(2)}</strong>
            </p>
          </div>
        </div>
      )}

      {tab === "dates" && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4 space-y-2.5">
            <h3 className="font-display text-sm font-semibold">Unit Converter</h3>
            <input type="number" value={unitVal} onChange={(e) => setUnitVal(Number(e.target.value) || 0)} className="h-9 w-full rounded-lg border border-[var(--border-strong)] px-2.5 tabular-nums" />
            <select value={unitPair} onChange={(e) => setUnitPair(e.target.value)} className="h-9 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-2.5">
              <option value="km-mi">Kilometers → Miles</option>
              <option value="mi-km">Miles → Kilometers</option>
              <option value="kg-lb">Kilograms → Pounds</option>
              <option value="lb-kg">Pounds → Kilograms</option>
              <option value="c-f">Celsius → Fahrenheit</option>
              <option value="f-c">Fahrenheit → Celsius</option>
              <option value="mb-gb">MB → GB</option>
            </select>
            <p className="font-mono text-sm font-semibold text-[var(--ink)] tabular-nums">{unitConverted}</p>
          </div>

          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4 space-y-2.5">
            <h3 className="font-display text-sm font-semibold">Date & Working Days</h3>
            <input type="date" value={dateA} onChange={(e) => setDateA(e.target.value)} className="h-9 w-full rounded-lg border border-[var(--border-strong)] px-2.5" />
            <input type="date" value={dateB} onChange={(e) => setDateB(e.target.value)} className="h-9 w-full rounded-lg border border-[var(--border-strong)] px-2.5" />
            <p className="tabular-nums text-[var(--ink-secondary)]">
              <strong className="text-[var(--ink)]">{dateDiff.days}</strong> days · <strong className="text-[var(--ink)]">{dateDiff.workdays}</strong> working days
            </p>
          </div>

          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4 space-y-2.5">
            <h3 className="font-display text-sm font-semibold">Age Calculator</h3>
            <input type="date" value={birthDate} onChange={(e) => setBirthDate(e.target.value)} className="h-9 w-full rounded-lg border border-[var(--border-strong)] px-2.5" />
            <p className="font-display text-lg font-semibold tabular-nums text-[var(--ink)]">{ageYears} years old</p>
          </div>
        </div>
      )}

      {tab === "planner" && (
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4 space-y-4">
          <div className="flex gap-2">
            <input
              value={taskInput}
              onChange={(e) => setTaskInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && taskInput.trim()) {
                  persistTasks([{ id: String(Date.now()), text: taskInput.trim(), done: false }, ...tasks]);
                  setTaskInput("");
                }
              }}
              placeholder="Add a daily task (saved locally)..."
              className="h-10 flex-1 rounded-lg border border-[var(--border-strong)] px-3 text-sm"
            />
            <button
              type="button"
              onClick={() => {
                if (!taskInput.trim()) return;
                persistTasks([{ id: String(Date.now()), text: taskInput.trim(), done: false }, ...tasks]);
                setTaskInput("");
              }}
              className="min-h-10 rounded-lg bg-[var(--ink)] px-4 text-xs font-semibold text-[var(--canvas)]"
            >
              Add
            </button>
          </div>
          {tasks.length === 0 ? (
            <p className="text-xs text-[var(--ink-muted)] py-4 text-center">No tasks yet. Everything stays stored in your browser.</p>
          ) : (
            <ul className="divide-y divide-[var(--border-hairline)]">
              {tasks.map((task) => (
                <li key={task.id} className="flex items-center justify-between gap-2 py-2.5 text-sm">
                  <button
                    type="button"
                    onClick={() => persistTasks(tasks.map((t) => (t.id === task.id ? { ...t, done: !t.done } : t)))}
                    className={`flex items-center gap-2 text-start ${task.done ? "line-through text-[var(--ink-muted)]" : "text-[var(--ink)]"}`}
                  >
                    <CheckSquare className="h-4 w-4 shrink-0" />
                    <span>{task.text}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => persistTasks(tasks.filter((t) => t.id !== task.id))}
                    aria-label="Delete task"
                    className="text-[var(--ink-muted)] hover:text-[var(--ink)]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
