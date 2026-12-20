"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BookMarked,
  Check,
  Copy,
  Download,
  FolderPlus,
  Plus,
  Printer,
  Trash2,
} from "lucide-react";
import {
  CITATION_SOURCE_TYPES,
  CITATION_STYLES,
  createSampleCitationProject,
  exportSourcesToBibtex,
  exportSourcesToRis,
  formatInTextCitation,
  formatReferenceEntry,
  sortSourcesForStyle,
  type CitationAuthor,
  type CitationProject,
  type CitationSource,
  type CitationSourceType,
  type CitationStyleId,
} from "@/src/lib/citations/citationFormatter";

const STORAGE_KEY = "nagafile-citation-projects-v1";

function emptySource(type: CitationSourceType = "book"): CitationSource {
  return {
    id: `src-${Date.now()}`,
    type,
    authors: [{ first: "", last: "" }],
    year: String(new Date().getFullYear()),
    title: "",
    containerTitle: "",
    editors: "",
    publisher: "",
    location: "",
    edition: "",
    volume: "",
    issue: "",
    pages: "",
    doi: "",
    url: "",
    accessDate: "",
    institution: "",
    degree: "",
    reportNumber: "",
    jurisdiction: "",
    locator: "",
  };
}

export function CitationStudio({
  onNotify = () => {},
}: {
  onNotify?: (msg: string, kind?: "info" | "success" | "error") => void;
}) {
  const [projects, setProjects] = useState<CitationProject[]>(() => [createSampleCitationProject()]);
  const [activeProjectId, setActiveProjectId] = useState<string>("proj-default");
  const [style, setStyle] = useState<CitationStyleId>("apa7");
  const [draft, setDraft] = useState<CitationSource>(() => emptySource("journal"));
  const [editingId, setEditingId] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [newProjectName, setNewProjectName] = useState("");

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return;
        const parsed = JSON.parse(raw) as CitationProject[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          setProjects(parsed);
          setActiveProjectId(parsed[0].id);
          setStyle(parsed[0].defaultStyle || "apa7");
        }
      } catch {
        // ignore corrupt storage
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, []);

  const persist = (next: CitationProject[]) => {
    setProjects(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore quota errors
    }
  };

  const activeProject =
    projects.find((p) => p.id === activeProjectId) ?? projects[0];

  const sortedSources = useMemo(
    () => sortSourcesForStyle(activeProject.sources, style),
    [activeProject.sources, style]
  );

  const previewInText = useMemo(
    () => formatInTextCitation(draft, style, sortedSources.length + 1),
    [draft, style, sortedSources.length]
  );

  const previewRef = useMemo(
    () => formatReferenceEntry(draft, style, sortedSources.length + 1),
    [draft, style, sortedSources.length]
  );

  const updateProjectSources = (sources: CitationSource[]) => {
    const next = projects.map((p) =>
      p.id === activeProject.id
        ? { ...p, defaultStyle: style, sources, updatedAt: new Date().toISOString() }
        : p
    );
    persist(next);
  };

  const handleSaveSource = () => {
    if (!draft.title.trim()) {
      onNotify("Please enter a source title before saving.", "error");
      return;
    }
    if (editingId) {
      updateProjectSources(
        activeProject.sources.map((s) => (s.id === editingId ? { ...draft, id: editingId } : s))
      );
      setEditingId(null);
      onNotify("Updated reference entry.", "success");
    } else {
      updateProjectSources([...activeProject.sources, { ...draft, id: `src-${Date.now()}` }]);
      onNotify("Added reference to project library.", "success");
    }
    setDraft(emptySource(draft.type));
  };

  const handleEditSource = (src: CitationSource) => {
    setDraft({
      ...src,
      authors: src.authors.length > 0 ? src.authors.map((a) => ({ ...a })) : [{ first: "", last: "" }],
    });
    setEditingId(src.id);
  };

  const handleDeleteSource = (id: string) => {
    updateProjectSources(activeProject.sources.filter((s) => s.id !== id));
    if (editingId === id) {
      setEditingId(null);
      setDraft(emptySource("book"));
    }
  };

  const handleCreateProject = () => {
    const name = newProjectName.trim() || `Project ${projects.length + 1}`;
    const created: CitationProject = {
      id: `proj-${Date.now()}`,
      name,
      defaultStyle: style,
      sources: [],
      updatedAt: new Date().toISOString(),
    };
    persist([created, ...projects]);
    setActiveProjectId(created.id);
    setNewProjectName("");
    onNotify(`Created citation project "${name}".`, "success");
  };

  const handleDeleteProject = () => {
    if (projects.length <= 1) {
      onNotify("Keep at least one project in the library.", "info");
      return;
    }
    const next = projects.filter((p) => p.id !== activeProject.id);
    persist(next);
    setActiveProjectId(next[0].id);
  };

  const copyText = (text: string, key: string) => {
    void navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKey(key);
    onNotify("Copied to clipboard.", "success");
    window.setTimeout(() => setCopiedKey((curr) => (curr === key ? null : curr)), 1600);
  };

  const downloadFile = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const updateAuthor = (idx: number, field: keyof CitationAuthor, val: string) => {
    setDraft((prev) => ({
      ...prev,
      authors: prev.authors.map((a, i) => (i === idx ? { ...a, [field]: val } : a)),
    }));
  };

  const fullBibliographyText = sortedSources
    .map((s, i) => formatReferenceEntry(s, style, i + 1))
    .join("\n\n");

  const slug = activeProject.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "references";

  return (
    <div className="space-y-4">
      {/* Top Toolbar: Project Library + Style Switcher */}
      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-3.5 space-y-3 print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <BookMarked className="h-4 w-4 text-[var(--ink)]" aria-hidden="true" />
            <h2 className="font-display text-sm font-semibold text-[var(--ink)]">
              Citation &amp; References Studio
            </h2>
            <span className="font-mono text-[11px] text-[var(--ink-muted)]">
              ({activeProject.sources.length} sources · local library)
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <select
              aria-label="Select citation project"
              value={activeProject.id}
              onChange={(e) => {
                setActiveProjectId(e.target.value);
                const found = projects.find((p) => p.id === e.target.value);
                if (found) setStyle(found.defaultStyle);
              }}
              className="h-8 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 text-xs font-medium"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.sources.length})
                </option>
              ))}
            </select>
            <input
              type="text"
              value={newProjectName}
              onChange={(e) => setNewProjectName(e.target.value)}
              placeholder="New project..."
              className="h-8 w-32 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-2 text-xs"
            />
            <button
              type="button"
              onClick={handleCreateProject}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 text-xs font-medium hover:bg-[var(--surface-subtle)]"
            >
              <FolderPlus className="h-3.5 w-3.5" /> Add
            </button>
            <button
              type="button"
              onClick={handleDeleteProject}
              aria-label="Delete project"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-hairline)] text-[var(--ink-muted)] hover:text-red-600"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* All 7 Citation Styles */}
        <div className="flex flex-wrap gap-1.5">
          {CITATION_STYLES.map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => setStyle(st.id)}
              className={`min-h-8 rounded-lg border px-2.5 text-xs font-medium whitespace-nowrap ${
                style === st.id
                  ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]"
                  : "border-[var(--border-hairline)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]"
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {/* LEFT: Source Entry Form */}
        <div className="xl:col-span-5 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4 space-y-3 text-xs print:hidden">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-semibold text-[var(--ink)]">
              {editingId ? "Edit Source" : "Add New Source"}
            </h3>
            <select
              aria-label="Source type"
              value={draft.type}
              onChange={(e) => setDraft((p) => ({ ...p, type: e.target.value as CitationSourceType }))}
              className="h-8 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-2 text-xs font-medium"
            >
              {CITATION_SOURCE_TYPES.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.label}
                </option>
              ))}
            </select>
          </div>

          {/* Authors */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-medium text-[var(--ink-secondary)]">Author(s)</span>
              <button
                type="button"
                onClick={() => setDraft((p) => ({ ...p, authors: [...p.authors, { first: "", last: "" }] }))}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-sky-700 dark:text-sky-300"
              >
                <Plus className="h-3 w-3" /> Add Author
              </button>
            </div>
            {draft.authors.map((a, idx) => (
              <div key={idx} className="grid grid-cols-[1fr_1fr_auto] gap-1.5">
                <input
                  value={a.first}
                  onChange={(e) => updateAuthor(idx, "first", e.target.value)}
                  placeholder="First name"
                  className="h-8 rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-2"
                />
                <input
                  value={a.last}
                  onChange={(e) => updateAuthor(idx, "last", e.target.value)}
                  placeholder="Last name"
                  className="h-8 rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-2"
                />
                {draft.authors.length > 1 && (
                  <button
                    type="button"
                    aria-label="Remove author"
                    onClick={() =>
                      setDraft((p) => ({ ...p, authors: p.authors.filter((_, i) => i !== idx) }))
                    }
                    className="h-8 w-8 inline-flex items-center justify-center rounded border border-[var(--border-hairline)] text-[var(--ink-muted)] hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-[1fr_92px] gap-2">
            <label className="block space-y-1">
              <span className="text-[11px] text-[var(--ink-muted)]">Title *</span>
              <input
                value={draft.title}
                onChange={(e) => setDraft((p) => ({ ...p, title: e.target.value }))}
                placeholder="Book, article, report, or page title"
                className="h-8 w-full rounded border border-[var(--border-strong)] bg-[var(--surface)] px-2.5"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[11px] text-[var(--ink-muted)]">Year</span>
              <input
                value={draft.year}
                onChange={(e) => setDraft((p) => ({ ...p, year: e.target.value }))}
                placeholder="2026"
                className="h-8 w-full rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-2 tabular-nums"
              />
            </label>
          </div>

          {(draft.type === "journal" ||
            draft.type === "chapter" ||
            draft.type === "website" ||
            draft.type === "conference") && (
            <label className="block space-y-1">
              <span className="text-[11px] text-[var(--ink-muted)]">
                {draft.type === "journal"
                  ? "Journal Name"
                  : draft.type === "chapter"
                    ? "Edited Book Title"
                    : draft.type === "conference"
                      ? "Conference / Proceedings"
                      : "Website / Organization Name"}
              </span>
              <input
                value={draft.containerTitle ?? ""}
                onChange={(e) => setDraft((p) => ({ ...p, containerTitle: e.target.value }))}
                className="h-8 w-full rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-2.5"
              />
            </label>
          )}

          {draft.type === "chapter" && (
            <label className="block space-y-1">
              <span className="text-[11px] text-[var(--ink-muted)]">Editor(s)</span>
              <input
                value={draft.editors ?? ""}
                onChange={(e) => setDraft((p) => ({ ...p, editors: e.target.value }))}
                placeholder="e.g., A. Smith & B. Lee"
                className="h-8 w-full rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-2.5"
              />
            </label>
          )}

          <div className="grid grid-cols-2 gap-2">
            {(draft.type === "book" || draft.type === "chapter" || draft.type === "report" || draft.type === "conference") && (
              <label className="block space-y-1">
                <span className="text-[11px] text-[var(--ink-muted)]">Publisher</span>
                <input
                  value={draft.publisher ?? ""}
                  onChange={(e) => setDraft((p) => ({ ...p, publisher: e.target.value }))}
                  className="h-8 w-full rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-2"
                />
              </label>
            )}
            {(draft.type === "book" || draft.type === "chapter" || draft.type === "report") && (
              <label className="block space-y-1">
                <span className="text-[11px] text-[var(--ink-muted)]">City / Location</span>
                <input
                  value={draft.location ?? ""}
                  onChange={(e) => setDraft((p) => ({ ...p, location: e.target.value }))}
                  className="h-8 w-full rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-2"
                />
              </label>
            )}
            {draft.type === "book" && (
              <label className="block space-y-1">
                <span className="text-[11px] text-[var(--ink-muted)]">Edition</span>
                <input
                  value={draft.edition ?? ""}
                  onChange={(e) => setDraft((p) => ({ ...p, edition: e.target.value }))}
                  placeholder="e.g., 3rd"
                  className="h-8 w-full rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-2"
                />
              </label>
            )}
            {(draft.type === "thesis" || draft.type === "report") && (
              <label className="block space-y-1">
                <span className="text-[11px] text-[var(--ink-muted)]">Institution / Agency</span>
                <input
                  value={draft.institution ?? ""}
                  onChange={(e) => setDraft((p) => ({ ...p, institution: e.target.value }))}
                  className="h-8 w-full rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-2"
                />
              </label>
            )}
            {draft.type === "thesis" && (
              <label className="block space-y-1">
                <span className="text-[11px] text-[var(--ink-muted)]">Degree Type</span>
                <input
                  value={draft.degree ?? ""}
                  onChange={(e) => setDraft((p) => ({ ...p, degree: e.target.value }))}
                  placeholder="Master's thesis"
                  className="h-8 w-full rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-2"
                />
              </label>
            )}
            {draft.type === "report" && (
              <label className="block space-y-1">
                <span className="text-[11px] text-[var(--ink-muted)]">Report No.</span>
                <input
                  value={draft.reportNumber ?? ""}
                  onChange={(e) => setDraft((p) => ({ ...p, reportNumber: e.target.value }))}
                  className="h-8 w-full rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-2"
                />
              </label>
            )}
            {draft.type === "legal" && (
              <label className="block space-y-1 col-span-2">
                <span className="text-[11px] text-[var(--ink-muted)]">Jurisdiction / Court / Statute</span>
                <input
                  value={draft.jurisdiction ?? ""}
                  onChange={(e) => setDraft((p) => ({ ...p, jurisdiction: e.target.value }))}
                  className="h-8 w-full rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-2"
                />
              </label>
            )}
            {draft.type === "journal" && (
              <>
                <label className="block space-y-1">
                  <span className="text-[11px] text-[var(--ink-muted)]">Volume</span>
                  <input
                    value={draft.volume ?? ""}
                    onChange={(e) => setDraft((p) => ({ ...p, volume: e.target.value }))}
                    className="h-8 w-full rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-2"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-[11px] text-[var(--ink-muted)]">Issue</span>
                  <input
                    value={draft.issue ?? ""}
                    onChange={(e) => setDraft((p) => ({ ...p, issue: e.target.value }))}
                    className="h-8 w-full rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-2"
                  />
                </label>
              </>
            )}
            {(draft.type === "journal" || draft.type === "chapter" || draft.type === "conference") && (
              <label className="block space-y-1">
                <span className="text-[11px] text-[var(--ink-muted)]">Pages</span>
                <input
                  value={draft.pages ?? ""}
                  onChange={(e) => setDraft((p) => ({ ...p, pages: e.target.value }))}
                  placeholder="12–28"
                  className="h-8 w-full rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-2"
                />
              </label>
            )}
            <label className="block space-y-1">
              <span className="text-[11px] text-[var(--ink-muted)]">In-Text Page (optional)</span>
              <input
                value={draft.locator ?? ""}
                onChange={(e) => setDraft((p) => ({ ...p, locator: e.target.value }))}
                placeholder="42"
                className="h-8 w-full rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-2"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <label className="block space-y-1">
              <span className="text-[11px] text-[var(--ink-muted)]">DOI</span>
              <input
                value={draft.doi ?? ""}
                onChange={(e) => setDraft((p) => ({ ...p, doi: e.target.value }))}
                placeholder="10.xxxx/..."
                className="h-8 w-full rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-2 font-mono text-[11px]"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[11px] text-[var(--ink-muted)]">URL</span>
              <input
                value={draft.url ?? ""}
                onChange={(e) => setDraft((p) => ({ ...p, url: e.target.value }))}
                placeholder="https://..."
                className="h-8 w-full rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-2 font-mono text-[11px]"
              />
            </label>
          </div>

          {draft.type === "website" && (
            <label className="block space-y-1">
              <span className="text-[11px] text-[var(--ink-muted)]">Access Date</span>
              <input
                value={draft.accessDate ?? ""}
                onChange={(e) => setDraft((p) => ({ ...p, accessDate: e.target.value }))}
                placeholder="December 20, 2026"
                className="h-8 w-full rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-2"
              />
            </label>
          )}

          {/* Live Preview of Draft */}
          <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-2.5 space-y-1.5">
            <div className="text-[10px] font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
              Live Preview ({CITATION_STYLES.find((s) => s.id === style)?.shortLabel})
            </div>
            <p className="text-[11px]">
              <strong>In-Text:</strong> {previewInText}
            </p>
            <p className="text-[11px] leading-relaxed">
              <strong>Reference:</strong> {previewRef}
            </p>
          </div>

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={handleSaveSource}
              className="flex-1 min-h-9 rounded-lg bg-[var(--ink)] px-3 text-xs font-semibold text-[var(--canvas)] hover:opacity-90"
            >
              {editingId ? "Update Reference" : "Add to Reference List"}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setDraft(emptySource("book"));
                }}
                className="min-h-9 rounded-lg border border-[var(--border-hairline)] px-3 text-xs"
              >
                Cancel
              </button>
            )}
          </div>
        </div>

        {/* RIGHT: Auto-Sorted Reference List + Exports */}
        <div className="xl:col-span-7 space-y-3">
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] pb-2.5 print:hidden">
              <h3 className="text-sm font-semibold text-[var(--ink)]">
                {activeProject.name} — Reference List ({sortedSources.length})
              </h3>
              <div className="flex flex-wrap gap-1.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => copyText(fullBibliographyText, "all")}
                  className="inline-flex min-h-8 items-center gap-1 rounded-lg bg-[var(--ink)] px-2.5 font-semibold text-[var(--canvas)]"
                >
                  {copiedKey === "all" ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  Copy All
                </button>
                <button
                  type="button"
                  onClick={() => downloadFile(exportSourcesToBibtex(sortedSources), `${slug}.bib`, "application/x-bibtex")}
                  className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-[var(--border-strong)] px-2.5 font-medium"
                >
                  <Download className="h-3 w-3" /> BibTeX
                </button>
                <button
                  type="button"
                  onClick={() => downloadFile(exportSourcesToRis(sortedSources), `${slug}.ris`, "application/x-research-info-systems")}
                  className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-[var(--border-strong)] px-2.5 font-medium"
                >
                  <Download className="h-3 w-3" /> RIS
                </button>
                <button
                  type="button"
                  onClick={() => downloadFile(JSON.stringify(activeProject, null, 2), `${slug}.citations.json`, "application/json")}
                  className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-[var(--border-hairline)] px-2.5 font-medium"
                >
                  JSON
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-[var(--border-hairline)] px-2.5 font-medium"
                >
                  <Printer className="h-3 w-3" /> Print
                </button>
              </div>
            </div>

            {sortedSources.length === 0 ? (
              <p className="py-10 text-center text-xs text-[var(--ink-muted)]">
                No references added yet. Use the form to add books, journals, websites, theses, or reports.
              </p>
            ) : (
              <div className="space-y-2.5">
                {sortedSources.map((src, idx) => {
                  const refText = formatReferenceEntry(src, style, idx + 1);
                  const inText = formatInTextCitation(src, style, idx + 1);
                  return (
                    <div
                      key={src.id}
                      className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-3 space-y-2"
                    >
                      <p className="pl-6 -indent-6 text-xs leading-relaxed text-[var(--ink)]">{refText}</p>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] print:hidden">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded bg-[var(--surface)] border border-[var(--border-hairline)] px-2 py-0.5 font-mono text-[10px]">
                            In-text: {inText}
                          </span>
                          <button
                            type="button"
                            onClick={() => copyText(inText, `it-${src.id}`)}
                            className="font-medium text-sky-700 dark:text-sky-300 hover:underline"
                          >
                            {copiedKey === `it-${src.id}` ? "Copied!" : "Copy In-Text"}
                          </button>
                          <button
                            type="button"
                            onClick={() => copyText(refText, `rf-${src.id}`)}
                            className="font-medium text-[var(--ink-secondary)] hover:underline"
                          >
                            {copiedKey === `rf-${src.id}` ? "Copied!" : "Copy Ref"}
                          </button>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleEditSource(src)}
                            className="font-medium text-[var(--ink)] hover:underline"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteSource(src.id)}
                            aria-label="Delete source"
                            className="text-[var(--ink-muted)] hover:text-red-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
