"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { EditorState, Compartment } from "@codemirror/state";
import { EditorView, keymap, lineNumbers, highlightActiveLine, highlightActiveLineGutter } from "@codemirror/view";
import { defaultKeymap, history, historyKeymap, indentWithTab } from "@codemirror/commands";
import { defaultHighlightStyle, syntaxHighlighting, StreamLanguage } from "@codemirror/language";
import { html } from "@codemirror/lang-html";
import { css } from "@codemirror/lang-css";
import { javascript } from "@codemirror/lang-javascript";
import { json } from "@codemirror/lang-json";
import { xml } from "@codemirror/lang-xml";
import { sql } from "@codemirror/lang-sql";
import { python } from "@codemirror/lang-python";
import { markdown } from "@codemirror/lang-markdown";
import { yaml as yamlLang } from "@codemirror/lang-yaml";
import { php } from "@codemirror/lang-php";
import { shell } from "@codemirror/legacy-modes/mode/shell";
import { oneDark } from "@codemirror/theme-one-dark";
import YAML from "yaml";
import SparkMD5 from "spark-md5";
import { Check, Copy, Download, Play, RefreshCw } from "lucide-react";
import { useAppState } from "@/components/AppStateProvider";

type DevTab = "editor" | "formatters" | "encoders" | "security" | "css" | "utils";
type CodeLang =
  | "html"
  | "css"
  | "javascript"
  | "typescript"
  | "json"
  | "xml"
  | "sql"
  | "python"
  | "markdown"
  | "yaml"
  | "php"
  | "bash";

const LANG_META: Array<{ id: CodeLang; label: string; ext: string; starter: string }> = [
  {
    id: "html",
    label: "HTML",
    ext: "html",
    starter: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <style>
    body { font-family: system-ui, sans-serif; padding: 24px; background: #f8fafc; color: #0f172a; }
    .card { background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px; max-width: 420px; }
    button { background: #0f172a; color: #fff; border: 0; padding: 8px 16px; border-radius: 8px; cursor: pointer; }
  </style>
</head>
<body>
  <div class="card">
    <h2>Hello from NagaFile</h2>
    <p>Edit this HTML and see live updates right here.</p>
    <button onclick="document.getElementById('out').textContent = 'Clicked at ' + new Date().toLocaleTimeString()">Test Click</button>
    <p id="out"></p>
  </div>
</body>
</html>`,
  },
  { id: "css", label: "CSS", ext: "css", starter: `.panel {\n  display: grid;\n  gap: 1rem;\n  padding: 1.5rem;\n  border-radius: 14px;\n  background: #ffffff;\n  border: 1px solid rgba(9, 9, 11, 0.08);\n}` },
  { id: "javascript", label: "JavaScript", ext: "js", starter: `function formatCurrency(amount, currency = "USD") {\n  return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(amount);\n}\n\nconsole.log(formatCurrency(1250.5));` },
  { id: "typescript", label: "TypeScript", ext: "ts", starter: `export interface InvoiceItem {\n  label: string;\n  qty: number;\n  unitPrice: number;\n}\n\nexport const calcTotal = (items: InvoiceItem[]): number =>\n  items.reduce((sum, item) => sum + item.qty * item.unitPrice, 0);` },
  { id: "json", label: "JSON", ext: "json", starter: `{\n  "app": "NagaFile",\n  "free": true,\n  "clientSide": true,\n  "studios": 12\n}` },
  { id: "xml", label: "XML", ext: "xml", starter: `<?xml version="1.0" encoding="UTF-8"?>\n<toolkit name="NagaFile">\n  <studio id="dev">Developer Tools</studio>\n  <studio id="pdf">PDF Studio</studio>\n</toolkit>` },
  { id: "sql", label: "SQL", ext: "sql", starter: `SELECT customer_name, COUNT(*) AS orders, SUM(total_amount) AS revenue\nFROM orders\nWHERE status = 'paid'\nGROUP BY customer_name\nORDER BY revenue DESC\nLIMIT 10;` },
  { id: "python", label: "Python", ext: "py", starter: `def fibonacci(n: int) -> list[int]:\n    seq = [0, 1]\n    while len(seq) < n:\n        seq.append(seq[-1] + seq[-2])\n    return seq[:n]\n\nprint(fibonacci(10))` },
  { id: "markdown", label: "Markdown", ext: "md", starter: `# NagaFile Notes\n\nWrite **clean** documentation offline.\n\n- Zero uploads\n- Zero accounts\n- 100% free` },
  { id: "yaml", label: "YAML", ext: "yaml", starter: `name: nagafile\nversion: 2.0\nprivacy:\n  uploads: false\n  tracking: false\n  offlineReady: true` },
  { id: "php", label: "PHP", ext: "php", starter: `<?php\nfunction greet(string $name): string {\n    return "Hello, " . htmlspecialchars($name, ENT_QUOTES, 'UTF-8') . "!";\n}\n\necho greet("NagaFile");\n` },
  { id: "bash", label: "Bash / Shell", ext: "sh", starter: `#!/usr/bin/env bash\nset -euo pipefail\n\necho "Listing project files:"\nls -lh\n` },
];

function langExtension(lang: CodeLang) {
  switch (lang) {
    case "html": return html();
    case "css": return css();
    case "javascript": return javascript();
    case "typescript": return javascript({ typescript: true });
    case "json": return json();
    case "xml": return xml();
    case "sql": return sql();
    case "python": return python();
    case "markdown": return markdown();
    case "yaml": return yamlLang();
    case "php": return php();
    case "bash": return StreamLanguage.define(shell);
  }
}

function downloadTextFile(content: string, filename: string, mime = "text/plain;charset=utf-8") {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function CopyBtn({ value, label = "Copy" }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {
      // ignore
    }
  };
  return (
    <button
      type="button"
      onClick={copy}
      className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-2.5 text-xs font-medium text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink)]"
    >
      {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
      <span>{copied ? "Copied" : label}</span>
    </button>
  );
}

function CodeMirrorPane({
  value,
  language,
  darkTheme,
  onChange,
}: {
  value: string;
  language: CodeLang;
  darkTheme: boolean;
  onChange: (next: string) => void;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const langCompRef = useRef(new Compartment());
  const themeCompRef = useRef(new Compartment());
  const onChangeRef = useRef(onChange);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    if (!hostRef.current) return;
    const state = EditorState.create({
      doc: value,
      extensions: [
        lineNumbers(),
        highlightActiveLine(),
        highlightActiveLineGutter(),
        history(),
        keymap.of([...defaultKeymap, ...historyKeymap, indentWithTab]),
        syntaxHighlighting(defaultHighlightStyle, { fallback: true }),
        EditorView.lineWrapping,
        EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            onChangeRef.current(update.state.doc.toString());
          }
        }),
        langCompRef.current.of(langExtension(language)),
        themeCompRef.current.of(darkTheme ? oneDark : []),
        EditorView.theme({
          "&": { height: "380px", fontSize: "13px", fontFamily: "var(--font-mono)" },
          ".cm-scroller": { overflow: "auto" },
        }),
      ],
    });
    const view = new EditorView({ state, parent: hostRef.current });
    viewRef.current = view;
    return () => {
      view.destroy();
      viewRef.current = null;
    };
    // Only create editor once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    viewRef.current?.dispatch({
      effects: langCompRef.current.reconfigure(langExtension(language)),
    });
  }, [language]);

  useEffect(() => {
    viewRef.current?.dispatch({
      effects: themeCompRef.current.reconfigure(darkTheme ? oneDark : []),
    });
  }, [darkTheme]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const current = view.state.doc.toString();
    if (current !== value) {
      view.dispatch({ changes: { from: 0, to: current.length, insert: value } });
    }
  }, [value]);

  return (
    <div
      ref={hostRef}
      dir="ltr"
      className="overflow-hidden rounded-xl border border-[var(--border-strong)] bg-[var(--surface)]"
    />
  );
}

function hexToRgb(hex: string) {
  const clean = hex.replace("#", "");
  const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean;
  const num = parseInt(full, 16);
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

function rgbToHsl(r: number, g: number, b: number) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break;
      case g: h = (b - r) / d + 2; break;
      case b: h = (r - g) / d + 4; break;
    }
    h /= 6;
  }
  return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) };
}

function decodeJwt(token: string) {
  const parts = token.trim().split(".");
  if (parts.length < 2) throw new Error("JWT must have at least 2 dot-separated segments.");
  const decodePart = (p: string) => {
    const b64 = p.replace(/-/g, "+").replace(/_/g, "/");
    const padded = b64 + "=".repeat((4 - (b64.length % 4)) % 4);
    return JSON.parse(atob(padded));
  };
  return { header: decodePart(parts[0]), payload: decodePart(parts[1]) };
}

function computeLineDiff(a: string, b: string) {
  const la = a.split("\n");
  const lb = b.split("\n");
  const max = Math.max(la.length, lb.length);
  const rows: Array<{ line: number; status: "same" | "changed" | "added" | "removed"; left: string; right: string }> = [];
  for (let i = 0; i < max; i++) {
    const left = la[i] ?? "";
    const right = lb[i] ?? "";
    if (i >= la.length) rows.push({ line: i + 1, status: "added", left, right });
    else if (i >= lb.length) rows.push({ line: i + 1, status: "removed", left, right });
    else if (left === right) rows.push({ line: i + 1, status: "same", left, right });
    else rows.push({ line: i + 1, status: "changed", left, right });
  }
  return rows;
}

export function DevStudio() {
  const { isDark } = useAppState();
  const [tab, setTab] = useState<DevTab>("editor");

  // Editor state
  const [lang, setLang] = useState<CodeLang>("html");
  const [code, setCode] = useState<string>(LANG_META[0].starter);
  const [editorDark, setEditorDark] = useState<boolean>(true);
  const [previewSrcDoc, setPreviewSrcDoc] = useState<string>(LANG_META[0].starter);

  // Sync hash on load
  useEffect(() => {
    const h = window.location.hash.replace(/^#/, "");
    if (["editor", "formatters", "encoders", "security", "css", "utils"].includes(h)) {
      const raf = window.requestAnimationFrame(() => setTab(h as DevTab));
      return () => window.cancelAnimationFrame(raf);
    }
  }, []);

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => setEditorDark(isDark));
    return () => window.cancelAnimationFrame(raf);
  }, [isDark]);

  // Formatters state
  const [fmtInput, setFmtInput] = useState(`{"name":"NagaFile","free":true,"studios":[1,2,3]}`);
  const [fmtOutput, setFmtOutput] = useState("");
  const [fmtError, setFmtError] = useState("");

  // Encoders state
  const [encInput, setEncInput] = useState("Hello NagaFile — 100% Free & Local!");
  const [encOutput, setEncOutput] = useState("");

  // Security state
  const [uuid, setUuid] = useState("");
  const [pwLen, setPwLen] = useState(20);
  const [pwSymbols, setPwSymbols] = useState(true);
  const [password, setPassword] = useState("");
  const [hashInput, setHashInput] = useState("NagaFile");
  const [hashes, setHashes] = useState<{ md5: string; sha1: string; sha256: string }>({ md5: "", sha1: "", sha256: "" });

  // CSS state
  const [colorHex, setColorHex] = useState("#2563eb");
  const [gradB, setGradB] = useState("#7c3aed");
  const [gradAngle, setGradAngle] = useState(135);
  const [shadowY, setShadowY] = useState(12);
  const [shadowBlur, setShadowBlur] = useState(28);
  const [radiusPx, setRadiusPx] = useState(16);

  // Utils state
  const [regexPattern, setRegexPattern] = useState("\\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}\\b");
  const [regexFlags, setRegexFlags] = useState("gi");
  const [regexText, setRegexText] = useState("Contact hello@example.com or support@nagafile.vercel.app for help.");
  const [unixInput, setUnixInput] = useState("1767225600");
  const [jwtInput, setJwtInput] = useState("eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6Ik5hZ2FGaWxlIiwiZnJlZSI6dHJ1ZX0.signature");
  const [diffA, setDiffA] = useState("const mode = 'local';\nconst uploads = false;\nconst cost = 0;");
  const [diffB, setDiffB] = useState("const mode = 'client-side';\nconst uploads = false;\nconst cost = 0;\nconst free = true;");

  const activeLangMeta = useMemo(() => LANG_META.find((l) => l.id === lang)!, [lang]);

  const handleLangChange = (next: CodeLang) => {
    setLang(next);
    const meta = LANG_META.find((l) => l.id === next)!;
    setCode(meta.starter);
    if (next === "html") setPreviewSrcDoc(meta.starter);
  };

  const handleFormatCode = () => {
    if (lang === "json") {
      try {
        setCode(JSON.stringify(JSON.parse(code), null, 2));
      } catch {
        // leave unchanged
      }
    } else if (lang === "yaml") {
      try {
        setCode(YAML.stringify(YAML.parse(code)));
      } catch {
        // leave unchanged
      }
    }
  };

  // Formatter handlers
  const runFormat = (mode: "json-pretty" | "json-min" | "json-to-yaml" | "yaml-to-json" | "xml-pretty" | "css-min" | "js-min" | "sql-upper") => {
    setFmtError("");
    try {
      switch (mode) {
        case "json-pretty":
          setFmtOutput(JSON.stringify(JSON.parse(fmtInput), null, 2));
          break;
        case "json-min":
          setFmtOutput(JSON.stringify(JSON.parse(fmtInput)));
          break;
        case "json-to-yaml":
          setFmtOutput(YAML.stringify(JSON.parse(fmtInput)));
          break;
        case "yaml-to-json":
          setFmtOutput(JSON.stringify(YAML.parse(fmtInput), null, 2));
          break;
        case "xml-pretty": {
          let indent = 0;
          const formatted = fmtInput
            .replace(/>\s*</g, ">\n<")
            .split("\n")
            .map((line) => {
              const t = line.trim();
              if (/^<\//.test(t)) indent = Math.max(0, indent - 1);
              const out = "  ".repeat(indent) + t;
              if (/^<[^!?/][^>]*[^/]>$/.test(t) && !t.includes("</")) indent++;
              return out;
            })
            .join("\n");
          setFmtOutput(formatted);
          break;
        }
        case "css-min":
        case "js-min":
          setFmtOutput(fmtInput.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s+/g, " ").trim());
          break;
        case "sql-upper": {
          const kws = ["select", "from", "where", "group by", "order by", "limit", "join", "left join", "inner join", "insert into", "values", "update", "set", "delete", "having", "as", "and", "or"];
          let out = fmtInput;
          kws.forEach((kw) => {
            out = out.replace(new RegExp(`\\b${kw}\\b`, "gi"), kw.toUpperCase());
          });
          setFmtOutput(out);
          break;
        }
      }
    } catch (e) {
      setFmtError(e instanceof Error ? e.message : "Invalid input");
    }
  };

  // Hash calculation
  useEffect(() => {
    let active = true;
    const compute = async () => {
      const md5 = SparkMD5.hash(hashInput);
      const data = new TextEncoder().encode(hashInput);
      const sha1Buf = await crypto.subtle.digest("SHA-1", data);
      const sha256Buf = await crypto.subtle.digest("SHA-256", data);
      const hex = (buf: ArrayBuffer) =>
        Array.from(new Uint8Array(buf))
          .map((b) => b.toString(16).padStart(2, "0"))
          .join("");
      if (active) setHashes({ md5, sha1: hex(sha1Buf), sha256: hex(sha256Buf) });
    };
    void compute();
    return () => { active = false; };
  }, [hashInput]);

  const generatePassword = () => {
    const chars =
      "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789" +
      (pwSymbols ? "!@#$%^&*()-_=+[]{}?" : "");
    const arr = new Uint32Array(pwLen);
    crypto.getRandomValues(arr);
    setPassword(Array.from(arr, (x) => chars[x % chars.length]).join(""));
  };

  const rgb = useMemo(() => hexToRgb(colorHex), [colorHex]);
  const hsl = useMemo(() => rgbToHsl(rgb.r, rgb.g, rgb.b), [rgb]);
  const cssSnippet = useMemo(
    () =>
      `background: linear-gradient(${gradAngle}deg, ${colorHex}, ${gradB});\nborder-radius: ${radiusPx}px;\nbox-shadow: 0 ${shadowY}px ${shadowBlur}px rgba(0, 0, 0, 0.22);`,
    [gradAngle, colorHex, gradB, radiusPx, shadowY, shadowBlur]
  );

  const regexResult = useMemo(() => {
    try {
      const safeFlags = regexFlags.includes("g") ? regexFlags : regexFlags + "g";
      const re = new RegExp(regexPattern, safeFlags);
      return { matches: Array.from(regexText.matchAll(re)).map((m) => m[0]), error: "" };
    } catch (e) {
      return { matches: [] as string[], error: e instanceof Error ? e.message : "Invalid regex" };
    }
  }, [regexPattern, regexFlags, regexText]);

  const unixDate = useMemo(() => {
    const n = Number(unixInput);
    if (!Number.isFinite(n)) return "Invalid timestamp";
    const ms = Math.abs(n) > 1e12 ? n : n * 1000;
    const d = new Date(ms);
    return isNaN(d.getTime()) ? "Invalid timestamp" : d.toISOString();
  }, [unixInput]);

  const jwtDecoded = useMemo(() => {
    try {
      return { data: decodeJwt(jwtInput), error: "" };
    } catch (e) {
      return { data: null, error: e instanceof Error ? e.message : "Invalid JWT" };
    }
  }, [jwtInput]);

  const diffRows = useMemo(() => computeLineDiff(diffA, diffB), [diffA, diffB]);

  const tabs: Array<{ id: DevTab; label: string }> = [
    { id: "editor", label: "Code Editor (12)" },
    { id: "formatters", label: "Format & YAML" },
    { id: "encoders", label: "Encoders" },
    { id: "security", label: "UUID & Hash" },
    { id: "css", label: "Color & CSS" },
    { id: "utils", label: "Regex / JWT / Diff" },
  ];

  return (
    <div className="space-y-5">
      {/* Sub-navigation */}
      <div className="flex flex-wrap gap-1.5 border-b border-[var(--border-hairline)] pb-3">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`min-h-9 rounded-lg border px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              tab === item.id
                ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]"
                : "border-[var(--border-hairline)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink)]"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* 1. 12-Language Code Editor */}
      {tab === "editor" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <label className="text-xs font-medium text-[var(--ink-secondary)]" htmlFor="code-lang">
                Language:
              </label>
              <select
                id="code-lang"
                value={lang}
                onChange={(e) => handleLangChange(e.target.value as CodeLang)}
                className="h-9 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--ink)]"
              >
                {LANG_META.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setEditorDark((v) => !v)}
                className="min-h-9 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--ink-secondary)] hover:border-[var(--border-strong)]"
              >
                Theme: {editorDark ? "Dark" : "Light"}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(lang === "json" || lang === "yaml") && (
                <button
                  type="button"
                  onClick={handleFormatCode}
                  className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-2.5 text-xs font-medium text-[var(--ink-secondary)] hover:border-[var(--border-strong)]"
                >
                  Format
                </button>
              )}
              {lang === "html" && (
                <button
                  type="button"
                  onClick={() => setPreviewSrcDoc(code)}
                  className="inline-flex min-h-8 items-center gap-1.5 rounded-lg bg-[var(--ink)] px-3 text-xs font-semibold text-[var(--canvas)]"
                >
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  Run Preview
                </button>
              )}
              <CopyBtn value={code} />
              <button
                type="button"
                onClick={() => downloadTextFile(code, `snippet.${activeLangMeta.ext}`)}
                className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-2.5 text-xs font-medium text-[var(--ink-secondary)] hover:border-[var(--border-strong)]"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Download
              </button>
              <button
                type="button"
                onClick={() => setCode(activeLangMeta.starter)}
                className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-2.5 text-xs font-medium text-[var(--ink-secondary)] hover:border-[var(--border-strong)]"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset
              </button>
            </div>
          </div>

          <div className={`grid gap-4 ${lang === "html" ? "lg:grid-cols-2" : "grid-cols-1"}`}>
            <CodeMirrorPane value={code} language={lang} darkTheme={editorDark} onChange={setCode} />
            {lang === "html" && (
              <div className="overflow-hidden rounded-xl border border-[var(--border-strong)] bg-white">
                <div className="flex items-center justify-between border-b border-black/10 bg-zinc-100 px-3 py-1.5 text-[11px] font-medium text-zinc-600">
                  <span>Live Sandboxed Preview</span>
                  <span>sandbox=&quot;allow-scripts&quot;</span>
                </div>
                <iframe
                  title="Live HTML preview"
                  sandbox="allow-scripts"
                  srcDoc={previewSrcDoc}
                  className="h-[346px] w-full border-0 bg-white"
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. Formatters & Converters */}
      {tab === "formatters" && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: "json-pretty", label: "Format JSON" },
              { id: "json-min", label: "Minify JSON" },
              { id: "json-to-yaml", label: "JSON → YAML" },
              { id: "yaml-to-json", label: "YAML → JSON" },
              { id: "xml-pretty", label: "Format XML" },
              { id: "css-min", label: "Minify CSS" },
              { id: "js-min", label: "Minify JS" },
              { id: "sql-upper", label: "Format SQL" },
            ].map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => runFormat(b.id as Parameters<typeof runFormat>[0])}
                className="min-h-9 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
              >
                {b.label}
              </button>
            ))}
          </div>
          {fmtError && <p className="text-xs font-medium text-red-600 dark:text-red-400">{fmtError}</p>}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <textarea
              dir="ltr"
              value={fmtInput}
              onChange={(e) => setFmtInput(e.target.value)}
              rows={12}
              placeholder="Paste JSON, XML, YAML, CSS, JS, or SQL..."
              className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] p-3 font-mono text-xs text-[var(--ink)] focus:outline-none focus:ring-2 focus:ring-[var(--ink)]/20"
            />
            <div className="space-y-2">
              <textarea
                dir="ltr"
                readOnly
                value={fmtOutput}
                rows={12}
                placeholder="Formatted output appears here..."
                className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-3 font-mono text-xs text-[var(--ink)]"
              />
              {fmtOutput && <CopyBtn value={fmtOutput} />}
            </div>
          </div>
        </div>
      )}

      {/* 3. Encoders */}
      {tab === "encoders" && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setEncOutput(btoa(unescape(encodeURIComponent(encInput))))}
              className="min-h-9 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-xs font-medium"
            >
              Base64 Encode
            </button>
            <button
              type="button"
              onClick={() => {
                try { setEncOutput(decodeURIComponent(escape(atob(encInput.trim())))); }
                catch { setEncOutput("Invalid Base64 input"); }
              }}
              className="min-h-9 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-xs font-medium"
            >
              Base64 Decode
            </button>
            <button
              type="button"
              onClick={() => setEncOutput(encodeURIComponent(encInput))}
              className="min-h-9 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-xs font-medium"
            >
              URL Encode
            </button>
            <button
              type="button"
              onClick={() => {
                try { setEncOutput(decodeURIComponent(encInput)); }
                catch { setEncOutput("Invalid URL-encoded input"); }
              }}
              className="min-h-9 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-xs font-medium"
            >
              URL Decode
            </button>
            <button
              type="button"
              onClick={() =>
                setEncOutput(
                  encInput.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
                )
              }
              className="min-h-9 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-xs font-medium"
            >
              HTML Escape
            </button>
            <button
              type="button"
              onClick={() =>
                setEncOutput(
                  encInput.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&")
                )
              }
              className="min-h-9 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-xs font-medium"
            >
              HTML Unescape
            </button>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <textarea
              dir="ltr"
              value={encInput}
              onChange={(e) => setEncInput(e.target.value)}
              rows={7}
              className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] p-3 font-mono text-xs text-[var(--ink)]"
            />
            <div className="space-y-2">
              <textarea
                dir="ltr"
                readOnly
                value={encOutput}
                rows={7}
                className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-3 font-mono text-xs text-[var(--ink)]"
              />
              {encOutput && <CopyBtn value={encOutput} />}
            </div>
          </div>
        </div>
      )}

      {/* 4. UUID, Password & Hash */}
      {tab === "security" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4 space-y-4">
            <h3 className="font-display text-sm font-semibold">UUID v4 Generator</h3>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setUuid(crypto.randomUUID())}
                className="min-h-9 rounded-lg bg-[var(--ink)] px-3.5 text-xs font-semibold text-[var(--canvas)]"
              >
                Generate UUID
              </button>
              {uuid && <CopyBtn value={uuid} />}
            </div>
            <p dir="ltr" className="font-mono text-xs break-all text-[var(--ink-secondary)]">
              {uuid || "Click Generate UUID"}
            </p>

            <hr className="border-[var(--border-hairline)]" />

            <h3 className="font-display text-sm font-semibold">Password Generator</h3>
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <label className="flex items-center gap-2">
                <span>Length: {pwLen}</span>
                <input
                  type="range"
                  min={8}
                  max={64}
                  value={pwLen}
                  onChange={(e) => setPwLen(Number(e.target.value))}
                  className="range-luxury w-28"
                />
              </label>
              <label className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={pwSymbols}
                  onChange={(e) => setPwSymbols(e.target.checked)}
                />
                <span>Symbols</span>
              </label>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={generatePassword}
                className="min-h-9 rounded-lg bg-[var(--ink)] px-3.5 text-xs font-semibold text-[var(--canvas)]"
              >
                Generate Password
              </button>
              {password && <CopyBtn value={password} />}
            </div>
            <p dir="ltr" className="font-mono text-xs break-all text-[var(--ink-secondary)]">
              {password || "Uses Web Crypto getRandomValues()"}
            </p>
          </div>

          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4 space-y-3">
            <h3 className="font-display text-sm font-semibold">MD5 / SHA-1 / SHA-256 Hash</h3>
            <input
              type="text"
              value={hashInput}
              onChange={(e) => setHashInput(e.target.value)}
              placeholder="Enter text to hash..."
              className="h-10 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3 font-mono text-xs"
            />
            {[
              { label: "MD5", val: hashes.md5 },
              { label: "SHA-1", val: hashes.sha1 },
              { label: "SHA-256", val: hashes.sha256 },
            ].map((row) => (
              <div key={row.label} className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium text-[var(--ink-muted)]">{row.label}</span>
                  <CopyBtn value={row.val} />
                </div>
                <p dir="ltr" className="rounded-lg bg-[var(--surface-subtle)] p-2 font-mono text-[11px] break-all text-[var(--ink)]">
                  {row.val}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 5. Color & CSS Generator */}
      {tab === "css" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4 space-y-4">
            <div className="grid grid-cols-2 gap-3 text-xs">
              <label className="space-y-1">
                <span className="text-[var(--ink-secondary)]">Primary Color</span>
                <div className="flex items-center gap-2">
                  <input type="color" value={colorHex} onChange={(e) => setColorHex(e.target.value)} className="h-9 w-12 rounded border border-[var(--border-hairline)]" />
                  <input type="text" value={colorHex} onChange={(e) => setColorHex(e.target.value)} className="h-9 w-full rounded-lg border border-[var(--border-strong)] px-2 font-mono text-xs" />
                </div>
              </label>
              <label className="space-y-1">
                <span className="text-[var(--ink-secondary)]">Gradient End</span>
                <div className="flex items-center gap-2">
                  <input type="color" value={gradB} onChange={(e) => setGradB(e.target.value)} className="h-9 w-12 rounded border border-[var(--border-hairline)]" />
                  <input type="text" value={gradB} onChange={(e) => setGradB(e.target.value)} className="h-9 w-full rounded-lg border border-[var(--border-strong)] px-2 font-mono text-xs" />
                </div>
              </label>
            </div>
            <div className="text-xs font-mono text-[var(--ink-secondary)] space-y-1">
              <p>HEX: {colorHex.toUpperCase()}</p>
              <p>RGB: rgb({rgb.r}, {rgb.g}, {rgb.b})</p>
              <p>HSL: hsl({hsl.h}, {hsl.s}%, {hsl.l}%)</p>
            </div>
            <div className="space-y-2 text-xs">
              <label className="block space-y-1">
                <span>Angle: {gradAngle}°</span>
                <input type="range" min={0} max={360} value={gradAngle} onChange={(e) => setGradAngle(Number(e.target.value))} className="range-luxury" />
              </label>
              <label className="block space-y-1">
                <span>Border Radius: {radiusPx}px</span>
                <input type="range" min={0} max={48} value={radiusPx} onChange={(e) => setRadiusPx(Number(e.target.value))} className="range-luxury" />
              </label>
              <label className="block space-y-1">
                <span>Shadow Offset Y: {shadowY}px · Blur: {shadowBlur}px</span>
                <input type="range" min={0} max={48} value={shadowBlur} onChange={(e) => { setShadowBlur(Number(e.target.value)); setShadowY(Math.round(Number(e.target.value) * 0.4)); }} className="range-luxury" />
              </label>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex h-48 items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-6">
              <div
                className="h-28 w-full max-w-xs"
                style={{
                  background: `linear-gradient(${gradAngle}deg, ${colorHex}, ${gradB})`,
                  borderRadius: `${radiusPx}px`,
                  boxShadow: `0 ${shadowY}px ${shadowBlur}px rgba(0, 0, 0, 0.22)`,
                }}
              />
            </div>
            <pre dir="ltr" className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-3 font-mono text-xs overflow-x-auto text-[var(--ink)]">
              {cssSnippet}
            </pre>
            <CopyBtn value={cssSnippet} label="Copy CSS" />
          </div>
        </div>
      )}

      {/* 6. Regex, Timestamp, JWT & Diff */}
      {tab === "utils" && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4 space-y-3">
              <h3 className="font-display text-sm font-semibold">Regex Tester</h3>
              <div className="flex gap-2">
                <input dir="ltr" value={regexPattern} onChange={(e) => setRegexPattern(e.target.value)} className="h-9 flex-1 rounded-lg border border-[var(--border-strong)] px-2.5 font-mono text-xs" />
                <input dir="ltr" value={regexFlags} onChange={(e) => setRegexFlags(e.target.value)} className="h-9 w-16 rounded-lg border border-[var(--border-strong)] px-2 font-mono text-xs text-center" />
              </div>
              <textarea value={regexText} onChange={(e) => setRegexText(e.target.value)} rows={3} className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-2.5 text-xs" />
              {regexResult.error ? (
                <p className="text-xs text-red-600">{regexResult.error}</p>
              ) : (
                <p className="text-xs text-[var(--ink-secondary)]">
                  Matches ({regexResult.matches.length}):{" "}
                  <span className="font-mono text-[var(--ink)]">{regexResult.matches.join(", ") || "None"}</span>
                </p>
              )}
            </div>

            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4 space-y-3">
              <h3 className="font-display text-sm font-semibold">Unix Timestamp</h3>
              <div className="flex gap-2">
                <input dir="ltr" value={unixInput} onChange={(e) => setUnixInput(e.target.value)} className="h-9 flex-1 rounded-lg border border-[var(--border-strong)] px-2.5 font-mono text-xs" />
                <button
                  type="button"
                  onClick={() => setUnixInput(String(Math.floor(Date.now() / 1000)))}
                  className="min-h-9 rounded-lg border border-[var(--border-hairline)] px-3 text-xs font-medium"
                >
                  Now
                </button>
              </div>
              <p dir="ltr" className="rounded-lg bg-[var(--surface-subtle)] p-2.5 font-mono text-xs text-[var(--ink)]">
                ISO: {unixDate}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4 space-y-3">
            <h3 className="font-display text-sm font-semibold">JWT Decoder (Local Only — Never Verifies Secrets)</h3>
            <textarea dir="ltr" value={jwtInput} onChange={(e) => setJwtInput(e.target.value)} rows={2} className="w-full rounded-lg border border-[var(--border-strong)] p-2.5 font-mono text-xs" />
            {jwtDecoded.error ? (
              <p className="text-xs text-red-600">{jwtDecoded.error}</p>
            ) : (
              <pre dir="ltr" className="rounded-lg bg-[var(--surface-subtle)] p-3 font-mono text-xs overflow-x-auto">
                {JSON.stringify(jwtDecoded.data, null, 2)}
              </pre>
            )}
          </div>

          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4 space-y-3">
            <h3 className="font-display text-sm font-semibold">Code Diff Checker</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <textarea dir="ltr" value={diffA} onChange={(e) => setDiffA(e.target.value)} rows={5} className="rounded-lg border border-[var(--border-strong)] p-2.5 font-mono text-xs" />
              <textarea dir="ltr" value={diffB} onChange={(e) => setDiffB(e.target.value)} rows={5} className="rounded-lg border border-[var(--border-strong)] p-2.5 font-mono text-xs" />
            </div>
            <div dir="ltr" className="overflow-x-auto rounded-lg border border-[var(--border-hairline)] font-mono text-xs">
              {diffRows.map((row) => (
                <div
                  key={row.line}
                  className={`grid grid-cols-[40px_1fr_1fr] gap-2 px-2 py-1 border-b border-[var(--border-hairline)] last:border-b-0 ${
                    row.status === "added"
                      ? "bg-emerald-500/12"
                      : row.status === "removed"
                      ? "bg-red-500/12"
                      : row.status === "changed"
                      ? "bg-amber-500/12"
                      : ""
                  }`}
                >
                  <span className="text-[var(--ink-muted)] tabular-nums">{row.line}</span>
                  <span className="truncate">{row.left}</span>
                  <span className="truncate">{row.right}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
