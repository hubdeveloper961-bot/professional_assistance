"use client";

import { useEffect, useState } from "react";
import JSZip from "jszip";
import SparkMD5 from "spark-md5";
import { Download, FileArchive, FolderTree, Hash, Scissors, Trash2 } from "lucide-react";

export type FileTab = "zip" | "tar" | "rename" | "split" | "hash" | "analyze";

function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function fmtBytes(n: number) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

function parseTarBuffer(buffer: ArrayBuffer): Array<{ name: string; size: number; data: Uint8Array }> {
  const view = new Uint8Array(buffer);
  const entries: Array<{ name: string; size: number; data: Uint8Array }> = [];
  const dec = new TextDecoder();
  let offset = 0;

  while (offset + 512 <= view.length) {
    const header = view.subarray(offset, offset + 512);
    if (header.every((b) => b === 0)) break;
    const rawName = dec.decode(header.subarray(0, 100)).replace(/\0.*$/, "");
    const rawSize = dec.decode(header.subarray(124, 136)).replace(/\0.*$/, "").trim();
    const size = parseInt(rawSize, 8) || 0;
    const typeFlag = header[156];
    offset += 512;
    if (rawName && (typeFlag === 0 || typeFlag === 48)) {
      entries.push({ name: rawName, size, data: view.slice(offset, offset + size) });
    }
    offset += Math.ceil(size / 512) * 512;
  }
  return entries;
}

export function FilesStudio({ initialTab }: { initialTab?: FileTab } = {}) {
  const [tab, setTab] = useState<FileTab>(initialTab ?? "zip");

  useEffect(() => {
    if (initialTab) {
      const raf = window.requestAnimationFrame(() => setTab(initialTab));
      return () => window.cancelAnimationFrame(raf);
    }
    const h = window.location.hash.replace(/^#/, "");
    if (["zip", "tar", "rename", "split", "hash", "analyze"].includes(h)) {
      const raf = window.requestAnimationFrame(() => setTab(h as FileTab));
      return () => window.cancelAnimationFrame(raf);
    }
  }, [initialTab]);

  // ZIP state
  const [zipFiles, setZipFiles] = useState<File[]>([]);
  const [zipName, setZipName] = useState("nagafile-archive");
  const [zipEntries, setZipEntries] = useState<Array<{ name: string; size: number; blob: () => Promise<Blob> }>>([]);
  const [status, setStatus] = useState("");

  // TAR/GZIP state
  const [tarEntries, setTarEntries] = useState<Array<{ name: string; size: number; data: Uint8Array }>>([]);

  // Rename state
  const [renameFiles, setRenameFiles] = useState<File[]>([]);
  const [prefix, setPrefix] = useState("");
  const [suffix, setSuffix] = useState("");
  const [findTxt, setFindTxt] = useState("");
  const [replaceTxt, setReplaceTxt] = useState("");
  const [addNumbering, setAddNumbering] = useState(true);

  // Split / Merge state
  const [splitFile, setSplitFile] = useState<File | null>(null);
  const [chunkMb, setChunkMb] = useState(1);
  const [mergeParts, setMergeParts] = useState<File[]>([]);

  // Hash state
  const [hashResults, setHashResults] = useState<Array<{ name: string; size: number; md5: string; sha1: string; sha256: string; sha512: string }>>([]);
  const [expectedHash, setExpectedHash] = useState("");

  // Analyze & Folder tree state
  const [analyzedFiles, setAnalyzedFiles] = useState<Array<{ name: string; size: number; type: string; sha256: string }>>([]);
  const [treeInput, setTreeInput] = useState("src/\n  app/\n    page.tsx\n    layout.tsx\n  components/\n    Header.tsx\nREADME.md");

  const handleCreateZip = async () => {
    if (zipFiles.length === 0) return;
    setStatus("Creating ZIP...");
    const zip = new JSZip();
    for (const f of zipFiles) zip.file(f.name, await f.arrayBuffer());
    const blob = await zip.generateAsync({ type: "blob" });
    downloadBlob(blob, `${zipName.trim() || "archive"}.zip`);
    setStatus(`ZIP created (${fmtBytes(blob.size)})`);
  };

  const handleOpenZip = async (file: File) => {
    setStatus("Reading ZIP...");
    const zip = await JSZip.loadAsync(file);
    const list: Array<{ name: string; size: number; blob: () => Promise<Blob> }> = [];
    zip.forEach((relPath, entry) => {
      if (!entry.dir) {
        list.push({
          name: relPath,
          size: (entry as unknown as { _data?: { uncompressedSize?: number } })._data?.uncompressedSize ?? 0,
          blob: () => entry.async("blob"),
        });
      }
    });
    setZipEntries(list);
    setStatus(`Found ${list.length} file(s) inside ${file.name}`);
  };

  const handleExtractTarGz = async (file: File) => {
    setStatus("Decompressing...");
    try {
      const lower = file.name.toLowerCase();
      let rawBuf: ArrayBuffer;
      if (lower.endsWith(".gz") || lower.endsWith(".tgz")) {
        if (typeof DecompressionStream === "undefined") {
          setStatus("Your browser does not support native GZIP DecompressionStream.");
          return;
        }
        const ds = new DecompressionStream("gzip");
        rawBuf = await new Response(file.stream().pipeThrough(ds)).arrayBuffer();
        if (!lower.endsWith(".tar.gz") && !lower.endsWith(".tgz")) {
          const outName = file.name.replace(/\.gz$/i, "") || "extracted-file";
          downloadBlob(new Blob([rawBuf]), outName);
          setStatus(`Decompressed ${outName} (${fmtBytes(rawBuf.byteLength)})`);
          setTarEntries([]);
          return;
        }
      } else {
        rawBuf = await file.arrayBuffer();
      }
      const parsed = parseTarBuffer(rawBuf);
      setTarEntries(parsed);
      setStatus(`Extracted ${parsed.length} file(s) from ${file.name}`);
    } catch (e) {
      setStatus(e instanceof Error ? e.message : "Could not read archive.");
    }
  };

  const buildRenamedName = (original: string, index: number) => {
    const dot = original.lastIndexOf(".");
    const base = dot > 0 ? original.slice(0, dot) : original;
    const ext = dot > 0 ? original.slice(dot) : "";
    let next = findTxt ? base.split(findTxt).join(replaceTxt) : base;
    next = `${prefix}${next}${addNumbering ? `_${String(index + 1).padStart(2, "0")}` : ""}${suffix}`;
    return `${next}${ext}`;
  };

  const handleExportRenamedZip = async () => {
    if (renameFiles.length === 0) return;
    const zip = new JSZip();
    for (let i = 0; i < renameFiles.length; i++) {
      zip.file(buildRenamedName(renameFiles[i].name, i), await renameFiles[i].arrayBuffer());
    }
    const blob = await zip.generateAsync({ type: "blob" });
    downloadBlob(blob, "nagafile-renamed.zip");
    setStatus(`Renamed ${renameFiles.length} file(s) into ZIP.`);
  };

  const handleSplitFile = async () => {
    if (!splitFile) return;
    const sizeBytes = Math.max(1024, Math.round(chunkMb * 1024 * 1024));
    const zip = new JSZip();
    let idx = 0;
    for (let offset = 0; offset < splitFile.size; offset += sizeBytes) {
      idx++;
      const chunk = splitFile.slice(offset, offset + sizeBytes);
      zip.file(`${splitFile.name}.part${String(idx).padStart(3, "0")}`, await chunk.arrayBuffer());
    }
    const blob = await zip.generateAsync({ type: "blob" });
    downloadBlob(blob, `${splitFile.name}.parts.zip`);
    setStatus(`Split into ${idx} part(s) inside ZIP.`);
  };

  const handleMergeParts = async () => {
    if (mergeParts.length === 0) return;
    const sorted = [...mergeParts].sort((a, b) => a.name.localeCompare(b.name));
    const merged = new Blob(sorted);
    const outName = sorted[0].name.replace(/\.part\d+$/i, "") || "merged-file";
    downloadBlob(merged, outName);
    setStatus(`Merged ${sorted.length} parts into ${outName} (${fmtBytes(merged.size)})`);
  };

  const handleHashFiles = async (files: FileList | null) => {
    if (!files) return;
    const out = [];
    const hex = (b: ArrayBuffer) => Array.from(new Uint8Array(b)).map((x) => x.toString(16).padStart(2, "0")).join("");
    for (const f of Array.from(files)) {
      const buf = await f.arrayBuffer();
      const md5 = SparkMD5.ArrayBuffer.hash(buf);
      const [s1, s256, s512] = await Promise.all([
        crypto.subtle.digest("SHA-1", buf),
        crypto.subtle.digest("SHA-256", buf),
        crypto.subtle.digest("SHA-512", buf),
      ]);
      out.push({ name: f.name, size: f.size, md5, sha1: hex(s1), sha256: hex(s256), sha512: hex(s512) });
    }
    setHashResults(out);
  };

  const handleAnalyzeFiles = async (files: FileList | null) => {
    if (!files) return;
    const hex = (b: ArrayBuffer) => Array.from(new Uint8Array(b)).map((x) => x.toString(16).padStart(2, "0")).join("");
    const out = [];
    for (const f of Array.from(files)) {
      const buf = await f.arrayBuffer();
      const sha256 = hex(await crypto.subtle.digest("SHA-256", buf));
      out.push({ name: f.name, size: f.size, type: f.type || "unknown", sha256 });
    }
    setAnalyzedFiles(out);
  };

  const handleGenerateFolderZip = async () => {
    const zip = new JSZip();
    const lines = treeInput.split("\n").filter((l) => l.trim());
    const stack: string[] = [];
    for (const raw of lines) {
      const spaces = raw.search(/\S/);
      const depth = Math.floor(Math.max(0, spaces) / 2);
      const clean = raw.trim().replace(/^[-*│├└─\s]+/, "");
      stack.length = depth;
      if (clean.endsWith("/")) {
        stack.push(clean.slice(0, -1));
        zip.folder(stack.join("/"));
      } else {
        zip.file([...stack, clean].join("/"), "");
      }
    }
    const blob = await zip.generateAsync({ type: "blob" });
    downloadBlob(blob, "nagafile-folders.zip");
    setStatus("Folder structure ZIP created.");
  };

  const hashCounts = analyzedFiles.reduce<Record<string, number>>((acc, f) => {
    acc[f.sha256] = (acc[f.sha256] || 0) + 1;
    return acc;
  }, {});

  const tabs: Array<{ id: FileTab; label: string }> = [
    { id: "zip", label: "ZIP Create / Extract" },
    { id: "tar", label: "TAR / GZIP" },
    { id: "rename", label: "Bulk Renamer" },
    { id: "split", label: "Split / Merge" },
    { id: "hash", label: "Hash Verifier" },
    { id: "analyze", label: "Dupes & Tree" },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-1.5 border-b border-[var(--border-hairline)] pb-3">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => { setTab(item.id); setStatus(""); }}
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

      {status && (
        <p className="rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 py-2 text-xs text-[var(--ink)]">
          {status}
        </p>
      )}

      {tab === "zip" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4 space-y-3">
            <h3 className="flex items-center gap-2 font-display text-sm font-semibold">
              <FileArchive className="h-4 w-4" aria-hidden="true" />
              Create ZIP Archive
            </h3>
            <input type="file" multiple onChange={(e) => setZipFiles(Array.from(e.target.files ?? []))} className="text-xs w-full" />
            <input value={zipName} onChange={(e) => setZipName(e.target.value)} placeholder="Archive name" className="h-9 w-full rounded-lg border border-[var(--border-strong)] px-3 text-xs" />
            <p className="text-xs text-[var(--ink-muted)] tabular-nums">{zipFiles.length} file(s) selected</p>
            <button type="button" onClick={handleCreateZip} disabled={zipFiles.length === 0} className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[var(--ink)] px-4 text-xs font-semibold text-[var(--canvas)] disabled:opacity-40">
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Download ZIP
            </button>
          </div>

          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4 space-y-3">
            <h3 className="font-display text-sm font-semibold">Extract / Inspect ZIP</h3>
            <input type="file" accept=".zip" onChange={(e) => { const f = e.target.files?.[0]; if (f) void handleOpenZip(f); }} className="text-xs w-full" />
            <ul className="max-h-56 overflow-y-auto divide-y divide-[var(--border-hairline)]">
              {zipEntries.map((entry) => (
                <li key={entry.name} className="flex items-center justify-between gap-2 py-2 text-xs">
                  <span className="truncate">{entry.name}</span>
                  <button
                    type="button"
                    onClick={async () => downloadBlob(await entry.blob(), entry.name.split("/").pop() || entry.name)}
                    className="shrink-0 font-medium text-[var(--ink)] underline"
                  >
                    Save
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {tab === "tar" && (
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4 space-y-3">
          <h3 className="font-display text-sm font-semibold">TAR / GZIP (.tar, .gz, .tar.gz, .tgz) Extractor</h3>
          <input type="file" accept=".tar,.gz,.tgz" onChange={(e) => { const f = e.target.files?.[0]; if (f) void handleExtractTarGz(f); }} className="text-xs" />
          <ul className="max-h-64 overflow-y-auto divide-y divide-[var(--border-hairline)]">
            {tarEntries.map((entry, idx) => (
              <li key={`${entry.name}-${idx}`} className="flex items-center justify-between gap-2 py-2 text-xs">
                <span className="truncate">{entry.name} ({fmtBytes(entry.size)})</span>
                <button
                  type="button"
                  onClick={() => downloadBlob(new Blob([new Uint8Array(entry.data)]), entry.name.split("/").pop() || "file")}
                  className="shrink-0 font-medium underline"
                >
                  Save
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {tab === "rename" && (
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4 space-y-4">
          <input type="file" multiple onChange={(e) => setRenameFiles(Array.from(e.target.files ?? []))} className="text-xs" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
            <input value={prefix} onChange={(e) => setPrefix(e.target.value)} placeholder="Prefix" className="h-9 rounded-lg border border-[var(--border-strong)] px-3" />
            <input value={suffix} onChange={(e) => setSuffix(e.target.value)} placeholder="Suffix" className="h-9 rounded-lg border border-[var(--border-strong)] px-3" />
            <input value={findTxt} onChange={(e) => setFindTxt(e.target.value)} placeholder="Find text" className="h-9 rounded-lg border border-[var(--border-strong)] px-3" />
            <input value={replaceTxt} onChange={(e) => setReplaceTxt(e.target.value)} placeholder="Replace with" className="h-9 rounded-lg border border-[var(--border-strong)] px-3" />
          </div>
          <label className="inline-flex items-center gap-2 text-xs">
            <input type="checkbox" checked={addNumbering} onChange={(e) => setAddNumbering(e.target.checked)} />
            <span>Append sequence numbers (_01, _02...)</span>
          </label>
          {renameFiles.length > 0 && (
            <div className="space-y-2">
              <ul className="max-h-48 overflow-y-auto text-xs divide-y divide-[var(--border-hairline)]">
                {renameFiles.map((f, i) => (
                  <li key={`${f.name}-${i}`} className="py-1.5 flex justify-between gap-2">
                    <span className="truncate text-[var(--ink-muted)]">{f.name}</span>
                    <span className="truncate font-mono text-[var(--ink)]">{buildRenamedName(f.name, i)}</span>
                  </li>
                ))}
              </ul>
              <button type="button" onClick={handleExportRenamedZip} className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[var(--ink)] px-4 text-xs font-semibold text-[var(--canvas)]">
                Download Renamed ZIP
              </button>
            </div>
          )}
        </div>
      )}

      {tab === "split" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4 space-y-3">
            <h3 className="flex items-center gap-2 font-display text-sm font-semibold">
              <Scissors className="h-4 w-4" aria-hidden="true" />
              Split File Into Parts
            </h3>
            <input type="file" onChange={(e) => setSplitFile(e.target.files?.[0] ?? null)} className="text-xs" />
            <label className="flex items-center gap-2 text-xs">
              <span>Part size (MB):</span>
              <input type="number" min={0.1} step={0.5} value={chunkMb} onChange={(e) => setChunkMb(Number(e.target.value) || 1)} className="h-9 w-24 rounded-lg border border-[var(--border-strong)] px-2" />
            </label>
            <button type="button" onClick={handleSplitFile} disabled={!splitFile} className="min-h-10 rounded-lg bg-[var(--ink)] px-4 text-xs font-semibold text-[var(--canvas)] disabled:opacity-40">
              Split & Download ZIP
            </button>
          </div>
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4 space-y-3">
            <h3 className="font-display text-sm font-semibold">Merge Split Parts</h3>
            <input type="file" multiple onChange={(e) => setMergeParts(Array.from(e.target.files ?? []))} className="text-xs" />
            <p className="text-xs text-[var(--ink-muted)]">{mergeParts.length} part(s) selected (sorted alphabetically by name).</p>
            <button type="button" onClick={handleMergeParts} disabled={mergeParts.length === 0} className="min-h-10 rounded-lg bg-[var(--ink)] px-4 text-xs font-semibold text-[var(--canvas)] disabled:opacity-40">
              Merge & Download
            </button>
          </div>
        </div>
      )}

      {tab === "hash" && (
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4 space-y-3">
          <h3 className="flex items-center gap-2 font-display text-sm font-semibold">
            <Hash className="h-4 w-4" aria-hidden="true" />
            Checksum & Hash Verifier
          </h3>
          <div className="flex flex-wrap gap-3 items-center">
            <input type="file" multiple onChange={(e) => void handleHashFiles(e.target.files)} className="text-xs" />
            <input value={expectedHash} onChange={(e) => setExpectedHash(e.target.value)} placeholder="Optional expected hash to verify..." className="h-9 flex-1 min-w-[200px] rounded-lg border border-[var(--border-strong)] px-3 font-mono text-xs" />
          </div>
          {hashResults.map((r) => {
            const needle = expectedHash.trim().toLowerCase();
            const match = needle && [r.md5, r.sha1, r.sha256, r.sha512].some((h) => h.toLowerCase() === needle);
            return (
              <div key={r.name} className="rounded-lg bg-[var(--surface-subtle)] p-3 space-y-1 text-xs">
                <div className="flex justify-between gap-2 font-semibold">
                  <span>{r.name} ({fmtBytes(r.size)})</span>
                  {needle && (
                    <span className={match ? "text-emerald-600" : "text-red-600"}>
                      {match ? "Verified Match" : "Mismatch"}
                    </span>
                  )}
                </div>
                <p dir="ltr" className="font-mono text-[11px] break-all">MD5: {r.md5}</p>
                <p dir="ltr" className="font-mono text-[11px] break-all">SHA-1: {r.sha1}</p>
                <p dir="ltr" className="font-mono text-[11px] break-all">SHA-256: {r.sha256}</p>
              </div>
            );
          })}
        </div>
      )}

      {tab === "analyze" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4 space-y-3">
            <h3 className="flex items-center gap-2 font-display text-sm font-semibold">
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Duplicate Finder & Metadata Analyzer
            </h3>
            <input type="file" multiple onChange={(e) => void handleAnalyzeFiles(e.target.files)} className="text-xs" />
            <ul className="max-h-56 overflow-y-auto divide-y divide-[var(--border-hairline)] text-xs">
              {analyzedFiles.map((f, i) => (
                <li key={`${f.name}-${i}`} className="py-2 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{f.name}</p>
                    <p className="text-[11px] text-[var(--ink-muted)]">{fmtBytes(f.size)} · {f.type}</p>
                  </div>
                  {hashCounts[f.sha256] > 1 && (
                    <span className="text-[11px] font-semibold text-amber-600 shrink-0">Duplicate</span>
                  )}
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4 space-y-3">
            <h3 className="flex items-center gap-2 font-display text-sm font-semibold">
              <FolderTree className="h-4 w-4" aria-hidden="true" />
              Folder Structure Generator (ZIP)
            </h3>
            <textarea dir="ltr" value={treeInput} onChange={(e) => setTreeInput(e.target.value)} rows={7} className="w-full rounded-lg border border-[var(--border-strong)] p-2.5 font-mono text-xs" />
            <button type="button" onClick={handleGenerateFolderZip} className="min-h-10 rounded-lg bg-[var(--ink)] px-4 text-xs font-semibold text-[var(--canvas)]">
              Download Empty Folders ZIP
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
