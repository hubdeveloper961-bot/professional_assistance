"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { EditorState, Compartment } from "@codemirror/state";
import {
  EditorView,
  keymap,
  lineNumbers,
  highlightActiveLine,
  highlightActiveLineGutter,
} from "@codemirror/view";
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
import { marked } from "marked";
import YAML from "yaml";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Code2,
  Columns2,
  Copy,
  Download,
  Eye,
  Info,
  Play,
  Printer,
  RefreshCw,
  ShieldAlert,
} from "lucide-react";
import { useAppState } from "@/components/AppStateProvider";

export type CodeLang =
  | "html"
  | "css"
  | "javascript"
  | "svg"
  | "markdown"
  | "json"
  | "xml"
  | "typescript"
  | "python"
  | "sql"
  | "yaml"
  | "bash"
  | "php";

type ViewMode = "edit" | "view" | "split" | "print";
type ExecTier = "live" | "syntax" | "static";

interface LangMeta {
  id: CodeLang;
  label: string;
  ext: string;
  tier: ExecTier;
  starter: string;
}

interface RuleMessage {
  level: "ok" | "warn" | "error";
  line?: number;
  message: string;
}

const LANG_META: LangMeta[] = [
  {
    id: "html",
    label: "HTML",
    ext: "html",
    tier: "live",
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
    <p>Edit this HTML and switch between Edit, View-Only, Split, and Print.</p>
    <button onclick="document.getElementById('out').textContent = 'Clicked at ' + new Date().toLocaleTimeString()">Test Click</button>
    <p id="out"></p>
  </div>
</body>
</html>`,
  },
  {
    id: "css",
    label: "CSS",
    ext: "css",
    tier: "live",
    starter: `.demo-card {
  display: grid;
  gap: 0.75rem;
  padding: 1.5rem;
  border-radius: 16px;
  background: linear-gradient(135deg, #ffffff 0%, #f1f5f9 100%);
  border: 1px solid rgba(15, 23, 42, 0.12);
  box-shadow: 0 12px 24px -12px rgba(15, 23, 42, 0.2);
}
.demo-title { font-size: 1.25rem; font-weight: 700; color: #0f172a; margin: 0; }
.demo-btn { background: #059669; color: #fff; border: 0; border-radius: 10px; padding: 10px 16px; font-weight: 600; width: fit-content; }`,
  },
  {
    id: "javascript",
    label: "JavaScript",
    ext: "js",
    tier: "live",
    starter: `function formatCurrency(amount, currency = "USD") {
  return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(amount);
}

console.log("Total:", formatCurrency(1250.5));
console.log("TZS sample:", formatCurrency(45000, "TZS"));`,
  },
  {
    id: "svg",
    label: "SVG",
    ext: "svg",
    tier: "live",
    starter: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 120" width="280" height="120">
  <rect width="280" height="120" rx="18" fill="#09090b" />
  <circle cx="58" cy="60" r="26" fill="#10b981" />
  <text x="100" y="56" fill="#ffffff" font-family="system-ui,sans-serif" font-size="22" font-weight="700">NagaFile</text>
  <text x="100" y="78" fill="#a1a1aa" font-family="system-ui,sans-serif" font-size="12">100% Free Vector Preview</text>
</svg>`,
  },
  {
    id: "markdown",
    label: "Markdown",
    ext: "md",
    tier: "live",
    starter: `# NagaFile Notes

Write **clean** documentation offline and switch to **View-Only** or **Print / Export** anytime.

- Zero uploads
- Zero accounts
- 100% free forever

> Tip: Tables, lists, headings, and code blocks render safely inside a sandboxed preview.

\`\`\`js
console.log("Hello local Markdown!");
\`\`\``,
  },
  {
    id: "json",
    label: "JSON",
    ext: "json",
    tier: "live",
    starter: `{\n  "app": "NagaFile",\n  "free": true,\n  "clientSide": true,\n  "studios": 12,\n  "languages": 10\n}`,
  },
  {
    id: "xml",
    label: "XML",
    ext: "xml",
    tier: "live",
    starter: `<?xml version="1.0" encoding="UTF-8"?>\n<toolkit name="NagaFile">\n  <studio id="dev">Developer Tools</studio>\n  <studio id="pdf">PDF &amp; Publishing</studio>\n</toolkit>`,
  },
  {
    id: "typescript",
    label: "TypeScript",
    ext: "ts",
    tier: "syntax",
    starter: `export interface InvoiceItem {
  label: string;
  qty: number;
  unitPrice: number;
}

export const calcTotal = (items: InvoiceItem[]): number =>
  items.reduce((sum, item) => sum + item.qty * item.unitPrice, 0);`,
  },
  {
    id: "python",
    label: "Python",
    ext: "py",
    tier: "syntax",
    starter: `def fibonacci(n: int) -> list[int]:
    seq = [0, 1]
    while len(seq) < n:
        seq.append(seq[-1] + seq[-2])
    return seq[:n]

print(fibonacci(10))`,
  },
  {
    id: "sql",
    label: "SQL",
    ext: "sql",
    tier: "syntax",
    starter: `SELECT customer_name, COUNT(*) AS orders, SUM(total_amount) AS revenue
FROM orders
WHERE status = 'paid'
GROUP BY customer_name
ORDER BY revenue DESC
LIMIT 10;`,
  },
  {
    id: "yaml",
    label: "YAML",
    ext: "yaml",
    tier: "syntax",
    starter: `name: nagafile\nversion: 2.0\nprivacy:\n  uploads: false\n  tracking: false\n  offlineReady: true`,
  },
  {
    id: "bash",
    label: "Bash / Shell",
    ext: "sh",
    tier: "syntax",
    starter: `#!/usr/bin/env bash\nset -euo pipefail\n\necho "Listing project files:"\nls -lh\n`,
  },
  {
    id: "php",
    label: "PHP",
    ext: "php",
    tier: "static",
    starter: `<?php
function greet(string $name): string {
    return "Hello, " . htmlspecialchars($name, ENT_QUOTES, 'UTF-8') . "!";
}

echo greet("NagaFile");
`,
  },
];

function langExtension(lang: CodeLang) {
  switch (lang) {
    case "html":
      return html();
    case "css":
      return css();
    case "javascript":
      return javascript();
    case "svg":
    case "xml":
      return xml();
    case "typescript":
      return javascript({ typescript: true });
    case "json":
      return json();
    case "sql":
      return sql();
    case "python":
      return python();
    case "markdown":
      return markdown();
    case "yaml":
      return yamlLang();
    case "php":
      return php();
    case "bash":
      return StreamLanguage.define(shell);
  }
}

function escapeHtml(raw: string): string {
  return raw
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function downloadTextFile(content: string, filename: string, mime = "text/plain;charset=utf-8") {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function prettyXml(raw: string): { formatted: string; error: string } {
  if (typeof DOMParser === "undefined") return { formatted: raw, error: "" };
  const parser = new DOMParser();
  const doc = parser.parseFromString(raw, "text/xml");
  const errNode = doc.querySelector("parsererror");
  if (errNode) {
    return { formatted: "", error: errNode.textContent?.trim() || "Invalid XML syntax." };
  }
  let indent = 0;
  const formatted = raw
    .replace(/>\s*</g, ">\n<")
    .split("\n")
    .map((line) => {
      const t = line.trim();
      if (!t) return "";
      if (/^<\//.test(t)) indent = Math.max(0, indent - 1);
      const out = "  ".repeat(indent) + t;
      if (/^<[^!?/][^>]*[^/]>$/.test(t) && !t.includes("</")) indent++;
      return out;
    })
    .filter(Boolean)
    .join("\n");
  return { formatted, error: "" };
}

function checkDelimiters(code: string, commentPrefixes: string[]): RuleMessage[] {
  const issues: RuleMessage[] = [];
  const stack: Array<{ ch: string; line: number }> = [];
  const match: Record<string, string> = { ")": "(", "}": "{", "]": "[" };
  const lines = code.split("\n");
  let inSingle = false;
  let inDouble = false;

  lines.forEach((rawLine, idx) => {
    const lineNo = idx + 1;
    const trimmed = rawLine.trim();
    if (commentPrefixes.some((p) => trimmed.startsWith(p))) return;

    for (let i = 0; i < rawLine.length; i++) {
      const ch = rawLine[i];
      const prev = i > 0 ? rawLine[i - 1] : "";
      if (ch === "'" && !inDouble && prev !== "\\") inSingle = !inSingle;
      else if (ch === '"' && !inSingle && prev !== "\\") inDouble = !inDouble;
      else if (!inSingle && !inDouble) {
        if (ch === "(" || ch === "{" || ch === "[") {
          stack.push({ ch, line: lineNo });
        } else if (ch === ")" || ch === "}" || ch === "]") {
          const top = stack.pop();
          if (!top || top.ch !== match[ch]) {
            issues.push({
              level: "error",
              line: lineNo,
              message: `Unexpected closing "${ch}" without matching "${match[ch]}".`,
            });
          }
        }
      }
    }
  });

  if (inSingle) issues.push({ level: "error", message: "Unclosed single-quoted string (')." });
  if (inDouble) issues.push({ level: "error", message: 'Unclosed double-quoted string (").' });
  stack.forEach((item) => {
    issues.push({
      level: "error",
      line: item.line,
      message: `Unclosed "${item.ch}" opened on line ${item.line}.`,
    });
  });

  return issues;
}

function analyzeSyntaxRules(lang: CodeLang, code: string): RuleMessage[] {
  const lines = code.split("\n");
  const issues: RuleMessage[] = [];

  if (lang === "yaml") {
    try {
      YAML.parse(code);
      issues.push({ level: "ok", message: "Valid YAML document parsed cleanly in the browser." });
    } catch (e) {
      issues.push({
        level: "error",
        message: e instanceof Error ? e.message : "Invalid YAML syntax.",
      });
    }
    return issues;
  }

  if (lang === "typescript") {
    issues.push(...checkDelimiters(code, ["//", "/*"]));
    if (/\bany\b/.test(code)) {
      issues.push({
        level: "warn",
        message: 'Learning tip: prefer specific types or "unknown" instead of "any" for safer TypeScript.',
      });
    }
    if (!/\b(interface|type|const|let|function|export|import|class)\b/.test(code)) {
      issues.push({
        level: "warn",
        message: "Tip: declare types or functions using interface, type, const, or function.",
      });
    }
  } else if (lang === "python") {
    issues.push(...checkDelimiters(code, ["#"]));
    let hasTabs = false;
    let hasSpaces = false;
    lines.forEach((line, idx) => {
      const lineNo = idx + 1;
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) return;
      if (/^\t+/.test(line)) hasTabs = true;
      if (/^ +/.test(line)) hasSpaces = true;
      if (/^(def|class|if|elif|else|for|while|try|except|finally|with)\b/.test(trimmed)) {
        if (!trimmed.includes(":") && !trimmed.endsWith("\\")) {
          issues.push({
            level: "error",
            line: lineNo,
            message: `Python block statement likely missing trailing ":" on line ${lineNo}.`,
          });
        }
      }
      if (/\bprint\s+["']/.test(trimmed)) {
        issues.push({
          level: "warn",
          line: lineNo,
          message: `Python 3 requires parentheses around print(...) on line ${lineNo}.`,
        });
      }
    });
    if (hasTabs && hasSpaces) {
      issues.push({
        level: "error",
        message: "Mixed tabs and spaces detected for indentation (PEP 8 recommends 4 spaces).",
      });
    }
  } else if (lang === "sql") {
    issues.push(...checkDelimiters(code, ["--", "/*"]));
    const stripped = code.replace(/--.*$/gm, "").trim();
    if (stripped && !stripped.endsWith(";")) {
      issues.push({
        level: "warn",
        message: 'SQL query does not end with a semicolon ";".',
      });
    }
    if (/\bDELETE\s+FROM\b/i.test(stripped) && !/\bWHERE\b/i.test(stripped)) {
      issues.push({
        level: "warn",
        message: "Safety tip: DELETE FROM without a WHERE clause removes every row in the table.",
      });
    }
    if (/\bUPDATE\b/i.test(stripped) && !/\bWHERE\b/i.test(stripped)) {
      issues.push({
        level: "warn",
        message: "Safety tip: UPDATE without a WHERE clause modifies every row in the table.",
      });
    }
    if (/\bSELECT\b/i.test(stripped) && !/\bFROM\b/i.test(stripped)) {
      issues.push({
        level: "warn",
        message: "Note: SELECT statement has no FROM clause (only valid for scalar expressions).",
      });
    }
  } else if (lang === "bash") {
    issues.push(...checkDelimiters(code, ["#"]));
    if (!code.trimStart().startsWith("#!")) {
      issues.push({
        level: "warn",
        message: 'Tip: start shell scripts with a shebang such as "#!/usr/bin/env bash".',
      });
    }
    const ifCount = (code.match(/\bif\b/g) ?? []).length;
    const fiCount = (code.match(/\bfi\b/g) ?? []).length;
    if (ifCount !== fiCount) {
      issues.push({
        level: "error",
        message: `Unbalanced if/fi blocks: found ${ifCount} "if" and ${fiCount} "fi".`,
      });
    }
    const doCount = (code.match(/\bdo\b/g) ?? []).length;
    const doneCount = (code.match(/\bdone\b/g) ?? []).length;
    if (doCount !== doneCount) {
      issues.push({
        level: "error",
        message: `Unbalanced do/done blocks: found ${doCount} "do" and ${doneCount} "done".`,
      });
    }
  } else if (lang === "php") {
    issues.push(...checkDelimiters(code, ["//", "#"]));
    if (!code.includes("<?php") && !code.includes("<?=")) {
      issues.push({
        level: "warn",
        message: 'PHP files usually open with "<?php" before executable statements.',
      });
    }
    lines.forEach((line, idx) => {
      const t = line.trim();
      if (!t || t.startsWith("//") || t.startsWith("#") || t.startsWith("<?")) return;
      if (/^(echo|return)\b/.test(t) && !t.endsWith(";") && !t.endsWith("{") && !t.endsWith(",")) {
        issues.push({
          level: "error",
          line: idx + 1,
          message: `Possible missing semicolon ";" at end of line ${idx + 1}.`,
        });
      }
    });
    issues.push({
      level: "ok",
      message: "Static learning check finished. PHP is not executed in the browser.",
    });
  }

  return issues;
}

function buildCssPreviewDoc(userCss: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<style>
  body { font-family: system-ui, sans-serif; margin: 0; padding: 24px; background: #f8fafc; color: #0f172a; }
  ${userCss}
</style>
</head>
<body>
  <div class="demo-card panel">
    <h3 class="demo-title">CSS Live Sandbox</h3>
    <p style="margin:0;color:#475569;font-size:14px;">Edit <code>.demo-card</code>, <code>.panel</code>, <code>.demo-title</code>, or <code>.demo-btn</code> to see updates safely.</p>
    <button class="demo-btn" type="button">Sample Button</button>
  </div>
</body>
</html>`;
}

function buildJsRunnerDoc(userJs: string): string {
  const safeCode = JSON.stringify(userJs).replace(/<\//g, "<\\/");
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<style>
  body { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; margin: 0; padding: 14px; background: #09090b; color: #e4e4e7; font-size: 13px; line-height: 1.6; }
  .line { padding: 4px 8px; border-bottom: 1px solid rgba(255,255,255,0.08); white-space: pre-wrap; word-break: break-word; }
  .warn { color: #fcd34d; }
  .err { color: #fca5a5; background: rgba(239,68,68,0.12); }
  .empty { color: #71717a; font-style: italic; }
</style>
</head>
<body>
<div id="log"></div>
<script>
(function() {
  var out = document.getElementById('log');
  var count = 0;
  function write(cls, args) {
    count++;
    var div = document.createElement('div');
    div.className = 'line ' + cls;
    div.textContent = Array.prototype.map.call(args, function(a) {
      if (typeof a === 'object') {
        try { return JSON.stringify(a, null, 2); } catch (e) { return String(a); }
      }
      return String(a);
    }).join(' ');
    out.appendChild(div);
  }
  console.log = function() { write('', arguments); };
  console.info = function() { write('', arguments); };
  console.warn = function() { write('warn', arguments); };
  console.error = function() { write('err', arguments); };
  try {
    (new Function(${safeCode}))();
    if (count === 0) {
      var e = document.createElement('div');
      e.className = 'empty';
      e.textContent = '(Executed cleanly with no console output.)';
      out.appendChild(e);
    }
  } catch (err) {
    write('err', ['Runtime Error:', err && err.message ? err.message : err]);
  }
})();
</script>
</body>
</html>`;
}

function buildMarkdownPreviewDoc(md: string): string {
  const rendered = marked.parse(md, { async: false }) as string;
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<style>
  body { font-family: system-ui, -apple-system, sans-serif; padding: 24px; line-height: 1.65; color: #18181b; background: #fff; max-width: 72ch; margin: 0 auto; }
  h1, h2, h3 { line-height: 1.25; margin-top: 1.2em; }
  code { background: #f4f4f5; padding: 2px 5px; border-radius: 4px; font-size: 0.9em; }
  pre { background: #09090b; color: #f4f4f5; padding: 14px; border-radius: 10px; overflow-x: auto; }
  pre code { background: transparent; color: inherit; padding: 0; }
  blockquote { border-left: 3px solid #10b981; margin: 1em 0; padding: 4px 14px; color: #52525b; background: #f4f4f5; border-radius: 0 8px 8px 0; }
  table { border-collapse: collapse; width: 100%; }
  th, td { border: 1px solid #e4e4e7; padding: 8px 10px; text-align: left; }
</style>
</head>
<body>${rendered}</body>
</html>`;
}

function buildSvgPreviewDoc(svg: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<style>
  html, body { height: 100%; margin: 0; }
  body { display: flex; align-items: center; justify-content: center; background: repeating-conic-gradient(#f4f4f5 0% 25%, #ffffff 0% 50%) 50% / 18px 18px; padding: 16px; box-sizing: border-box; }
  svg { max-width: 100%; max-height: 100%; height: auto; }
</style>
</head>
<body>${svg}</body>
</html>`;
}

function buildPrintDocument(meta: LangMeta, code: string, extraHtml?: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>NagaFile — ${escapeHtml(meta.label)} Snippet</title>
<style>
  body { font-family: system-ui, -apple-system, sans-serif; color: #09090b; margin: 28px; line-height: 1.5; }
  header { border-bottom: 1px solid #d4d4d8; padding-bottom: 10px; margin-bottom: 18px; display: flex; justify-content: space-between; align-items: baseline; }
  h1 { font-size: 18px; margin: 0; }
  span { font-size: 12px; color: #52525b; }
  pre { background: #f4f4f5; border: 1px solid #e4e4e7; border-radius: 8px; padding: 14px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12px; white-space: pre-wrap; word-break: break-word; }
  .preview { border: 1px solid #e4e4e7; border-radius: 8px; padding: 16px; margin-top: 16px; }
</style>
</head>
<body>
  <header>
    <h1>NagaFile Code Studio · ${escapeHtml(meta.label)}</h1>
    <span>snippet.${escapeHtml(meta.ext)}</span>
  </header>
  <pre>${escapeHtml(code)}</pre>
  ${extraHtml ? `<div class="preview">${extraHtml}</div>` : ""}
</body>
</html>`;
}

function CodeMirrorPane({
  value,
  language,
  darkTheme,
  readOnly,
  onChange,
}: {
  value: string;
  language: CodeLang;
  darkTheme: boolean;
  readOnly: boolean;
  onChange: (next: string) => void;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const langCompRef = useRef(new Compartment());
  const themeCompRef = useRef(new Compartment());
  const readOnlyCompRef = useRef(new Compartment());
  const editableCompRef = useRef(new Compartment());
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
        readOnlyCompRef.current.of(EditorState.readOnly.of(readOnly)),
        editableCompRef.current.of(EditorView.editable.of(!readOnly)),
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
    viewRef.current?.dispatch({
      effects: [
        readOnlyCompRef.current.reconfigure(EditorState.readOnly.of(readOnly)),
        editableCompRef.current.reconfigure(EditorView.editable.of(!readOnly)),
      ],
    });
  }, [readOnly]);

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

export function CodePlayground() {
  const { isDark, t } = useAppState();
  const [lang, setLang] = useState<CodeLang>("html");
  const [code, setCode] = useState<string>(LANG_META[0].starter);
  const [runCode, setRunCode] = useState<string>(LANG_META[0].starter);
  const [mode, setMode] = useState<ViewMode>("split");
  const [editorDark, setEditorDark] = useState<boolean>(true);
  const [copied, setCopied] = useState(false);
  const [printError, setPrintError] = useState("");
  const printFrameRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => setEditorDark(isDark));
    return () => window.cancelAnimationFrame(raf);
  }, [isDark]);

  const meta = useMemo(() => LANG_META.find((l) => l.id === lang)!, [lang]);

  const handleLangChange = (next: CodeLang) => {
    const nextMeta = LANG_META.find((l) => l.id === next)!;
    setLang(next);
    setCode(nextMeta.starter);
    setRunCode(nextMeta.starter);
    setPrintError("");
  };

  const handleFormat = () => {
    if (lang === "json") {
      try {
        const formatted = JSON.stringify(JSON.parse(code), null, 2);
        setCode(formatted);
        setRunCode(formatted);
      } catch {
        // leave unchanged
      }
    } else if (lang === "yaml") {
      try {
        const formatted = YAML.stringify(YAML.parse(code));
        setCode(formatted);
        setRunCode(formatted);
      } catch {
        // leave unchanged
      }
    } else if (lang === "xml") {
      const res = prettyXml(code);
      if (res.formatted) {
        setCode(res.formatted);
        setRunCode(res.formatted);
      }
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      // ignore clipboard errors
    }
  };

  const jsonCheck = useMemo(() => {
    if (lang !== "json") return { formatted: "", error: "" };
    try {
      return { formatted: JSON.stringify(JSON.parse(code), null, 2), error: "" };
    } catch (e) {
      return { formatted: "", error: e instanceof Error ? e.message : "Invalid JSON" };
    }
  }, [lang, code]);

  const xmlCheck = useMemo(() => {
    if (lang !== "xml") return { formatted: "", error: "" };
    return prettyXml(code);
  }, [lang, code]);

  const ruleMessages = useMemo(() => {
    if (meta.tier === "live") return [] as RuleMessage[];
    return analyzeSyntaxRules(lang, code);
  }, [meta.tier, lang, code]);

  const printDoc = useMemo(() => {
    const mdHtml = lang === "markdown" ? (marked.parse(code, { async: false }) as string) : undefined;
    return buildPrintDocument(meta, code, mdHtml);
  }, [meta, code, lang]);

  const handlePrintNow = () => {
    setPrintError("");
    const frame = printFrameRef.current;
    if (!frame?.contentWindow) {
      setPrintError(t.playground.printError);
      return;
    }
    try {
      frame.contentWindow.focus();
      frame.contentWindow.print();
    } catch {
      setPrintError(t.playground.printError);
    }
  };

  const liveSrcDoc = useMemo(() => {
    if (lang === "html") return runCode;
    if (lang === "css") return buildCssPreviewDoc(code);
    if (lang === "javascript") return buildJsRunnerDoc(runCode);
    if (lang === "svg") return buildSvgPreviewDoc(code);
    if (lang === "markdown") return buildMarkdownPreviewDoc(code);
    return "";
  }, [lang, code, runCode]);

  const tierStyle =
    meta.tier === "live"
      ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
      : meta.tier === "syntax"
      ? "border-sky-500/35 bg-sky-500/10 text-sky-700 dark:text-sky-300"
      : "border-amber-500/35 bg-amber-500/10 text-amber-800 dark:text-amber-200";

  const renderOutputPane = () => {
    if (lang === "json") {
      return (
        <div className="overflow-hidden rounded-xl border border-[var(--border-strong)] bg-[var(--surface)]">
          <div className="flex items-center justify-between border-b border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 py-1.5 text-[11px] font-medium text-[var(--ink-secondary)]">
            <span>{t.playground.formattedTitle} (JSON)</span>
            <span className={jsonCheck.error ? "text-red-600 dark:text-red-400" : "text-emerald-600 dark:text-emerald-400"}>
              {jsonCheck.error ? "Invalid" : "Valid JSON"}
            </span>
          </div>
          {jsonCheck.error ? (
            <div className="p-4 text-xs text-red-700 dark:text-red-300 bg-red-500/10 font-mono">
              {jsonCheck.error}
            </div>
          ) : (
            <pre dir="ltr" className="h-[346px] overflow-auto p-3 text-xs font-mono text-[var(--ink)] whitespace-pre-wrap">
              {jsonCheck.formatted}
            </pre>
          )}
        </div>
      );
    }

    if (lang === "xml") {
      return (
        <div className="overflow-hidden rounded-xl border border-[var(--border-strong)] bg-[var(--surface)]">
          <div className="flex items-center justify-between border-b border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 py-1.5 text-[11px] font-medium text-[var(--ink-secondary)]">
            <span>{t.playground.formattedTitle} (XML)</span>
            <span className={xmlCheck.error ? "text-red-600 dark:text-red-400" : "text-emerald-600 dark:text-emerald-400"}>
              {xmlCheck.error ? "Invalid" : "Valid XML"}
            </span>
          </div>
          {xmlCheck.error ? (
            <div className="p-4 text-xs text-red-700 dark:text-red-300 bg-red-500/10 font-mono whitespace-pre-wrap">
              {xmlCheck.error}
            </div>
          ) : (
            <pre dir="ltr" className="h-[346px] overflow-auto p-3 text-xs font-mono text-[var(--ink)] whitespace-pre-wrap">
              {xmlCheck.formatted}
            </pre>
          )}
        </div>
      );
    }

    if (meta.tier === "live") {
      const allowScripts = lang === "html" || lang === "javascript";
      return (
        <div className="overflow-hidden rounded-xl border border-[var(--border-strong)] bg-white">
          <div className="flex items-center justify-between border-b border-black/10 bg-zinc-100 px-3 py-1.5 text-[11px] font-medium text-zinc-700">
            <span>
              {lang === "javascript" ? t.playground.consoleTitle : t.playground.previewTitle} ({meta.label})
            </span>
            <span className="font-mono text-[10px] text-zinc-500">
              {allowScripts ? 'sandbox="allow-scripts"' : 'sandbox=""'}
            </span>
          </div>
          <iframe
            title={`${meta.label} sandboxed preview`}
            sandbox={allowScripts ? "allow-scripts" : ""}
            srcDoc={liveSrcDoc}
            className="h-[346px] w-full border-0 bg-white"
          />
        </div>
      );
    }

    const errors = ruleMessages.filter((m) => m.level === "error").length;
    const warns = ruleMessages.filter((m) => m.level === "warn").length;

    return (
      <div className="overflow-hidden rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] flex flex-col h-[380px]">
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 py-2 text-[11px] font-medium text-[var(--ink-secondary)]">
          <span>{t.playground.feedbackTitle}</span>
          <span className="font-mono">
            {errors} error · {warns} tip
          </span>
        </div>
        <div className="flex-1 overflow-auto p-3 space-y-2">
          <p className="text-[11px] text-[var(--ink-muted)]">{t.playground.syntaxHint}</p>

          {ruleMessages.length === 0 ? (
            <div className="flex items-start gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-800 dark:text-emerald-200">
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{t.playground.noIssues}</span>
            </div>
          ) : (
            ruleMessages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex items-start gap-2 rounded-lg border p-2.5 text-xs ${
                  msg.level === "error"
                    ? "border-red-500/35 bg-red-500/10 text-red-800 dark:text-red-200"
                    : msg.level === "warn"
                    ? "border-amber-500/35 bg-amber-500/10 text-amber-900 dark:text-amber-200"
                    : "border-emerald-500/35 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200"
                }`}
              >
                {msg.level === "error" ? (
                  <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                ) : msg.level === "warn" ? (
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                )}
                <div className="space-y-0.5">
                  {msg.line && (
                    <span className="font-mono text-[10px] uppercase opacity-80">Line {msg.line}</span>
                  )}
                  <p>{msg.message}</p>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Top Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <label className="text-xs font-medium text-[var(--ink-secondary)]" htmlFor="code-lang">
            {t.playground.language}:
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

          <span className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold ${tierStyle}`}>
            <Info className="h-3 w-3 shrink-0" aria-hidden="true" />
            {meta.tier === "live"
              ? t.playground.tiers.live
              : meta.tier === "syntax"
              ? t.playground.tiers.syntax
              : t.playground.tiers.static}
          </span>

          <button
            type="button"
            onClick={() => setEditorDark((v) => !v)}
            className="min-h-9 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-2.5 text-xs font-medium text-[var(--ink-secondary)] hover:border-[var(--border-strong)]"
          >
            {editorDark ? t.playground.themeDark : t.playground.themeLight}
          </button>
        </div>

        {/* Action buttons */}
        <div className="flex flex-wrap items-center gap-1.5">
          {(lang === "json" || lang === "yaml" || lang === "xml") && (
            <button
              type="button"
              onClick={handleFormat}
              className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-2.5 text-xs font-medium text-[var(--ink-secondary)] hover:border-[var(--border-strong)]"
            >
              {t.playground.format}
            </button>
          )}
          {(lang === "html" || lang === "javascript") && (
            <button
              type="button"
              onClick={() => setRunCode(code)}
              className="inline-flex min-h-8 items-center gap-1.5 rounded-lg bg-[var(--ink)] px-3 text-xs font-semibold text-[var(--canvas)]"
            >
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              {t.playground.runPreview}
            </button>
          )}
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-2.5 text-xs font-medium text-[var(--ink-secondary)] hover:border-[var(--border-strong)]"
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? t.common.copied : t.common.copy}</span>
          </button>
          <button
            type="button"
            onClick={() => downloadTextFile(code, `snippet.${meta.ext}`)}
            className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-2.5 text-xs font-medium text-[var(--ink-secondary)] hover:border-[var(--border-strong)]"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            {t.playground.download}
          </button>
          <button
            type="button"
            onClick={() => {
              setCode(meta.starter);
              setRunCode(meta.starter);
            }}
            className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-2.5 text-xs font-medium text-[var(--ink-secondary)] hover:border-[var(--border-strong)]"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            {t.playground.reset}
          </button>
        </div>
      </div>

      {/* 4 View Modes Bar */}
      <div className="flex flex-wrap items-center gap-1.5 border-y border-[var(--border-hairline)] py-2">
        {(
          [
            { id: "edit", label: t.playground.modes.edit, Icon: Code2 },
            { id: "view", label: t.playground.modes.view, Icon: Eye },
            { id: "split", label: t.playground.modes.split, Icon: Columns2 },
            { id: "print", label: t.playground.modes.print, Icon: Printer },
          ] as Array<{ id: ViewMode; label: string; Icon: typeof Code2 }>
        ).map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              if (id === "view" || id === "split") setRunCode(code);
              setMode(id);
            }}
            className={`inline-flex min-h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
              mode === id
                ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]"
                : "border-[var(--border-hairline)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink)]"
            }`}
          >
            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* Honest Server-Only PHP Banner */}
      {lang === "php" && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs leading-relaxed text-amber-950 dark:text-amber-100">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>{t.playground.phpBanner}</p>
        </div>
      )}

      {/* View-Only hint */}
      {mode === "view" && (
        <div className="flex items-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 py-2 text-xs text-[var(--ink-secondary)]">
          <Eye className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{t.playground.readOnlyHint}</span>
        </div>
      )}

      {/* Main Content Area by Mode */}
      {mode === "edit" && (
        <CodeMirrorPane
          value={code}
          language={lang}
          darkTheme={editorDark}
          readOnly={false}
          onChange={setCode}
        />
      )}

      {mode === "split" && (
        <div className="grid gap-4 lg:grid-cols-2">
          <CodeMirrorPane
            value={code}
            language={lang}
            darkTheme={editorDark}
            readOnly={false}
            onChange={setCode}
          />
          {renderOutputPane()}
        </div>
      )}

      {mode === "view" && (
        <div className="grid gap-4 lg:grid-cols-2">
          <CodeMirrorPane
            value={code}
            language={lang}
            darkTheme={editorDark}
            readOnly={true}
            onChange={() => {}}
          />
          {renderOutputPane()}
        </div>
      )}

      {mode === "print" && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={handlePrintNow}
              className="inline-flex min-h-9 items-center gap-2 rounded-lg bg-[var(--ink)] px-4 text-xs font-semibold text-[var(--canvas)] hover:opacity-90"
            >
              <Printer className="h-4 w-4" aria-hidden="true" />
              <span>{t.playground.modes.print}</span>
            </button>
            <button
              type="button"
              onClick={() => downloadTextFile(printDoc, `nagafile-${lang}-print.html`, "text/html;charset=utf-8")}
              className="inline-flex min-h-9 items-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--ink-secondary)] hover:border-[var(--border-strong)]"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>HTML</span>
            </button>
          </div>
          {printError && <p className="text-xs text-red-600 dark:text-red-400">{printError}</p>}
          <div className="overflow-hidden rounded-xl border border-[var(--border-strong)] bg-white">
            <iframe
              ref={printFrameRef}
              title="Printable code preview"
              sandbox="allow-modals allow-same-origin"
              srcDoc={printDoc}
              className="h-[460px] w-full border-0 bg-white"
            />
          </div>
        </div>
      )}
    </div>
  );
}
