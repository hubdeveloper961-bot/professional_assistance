"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Check, Command, CornerDownLeft, Pin, Search, X } from "lucide-react";
import type { Locale, Translations } from "@/lib/i18n";
import type { ToolId } from "@/lib/types";
import {
  TOOL_NAV_COPY,
  filterToolsByQuery,
  getCategoryForTool,
  getCategoryLabel,
  getQuickAccessTools,
} from "@/lib/toolNav";

import {
  PDF_SUITE_GROUPS,
  searchPdfSuiteTools,
  type PdfSuiteToolId,
} from "@/lib/pdfSuiteCatalog";
import {
  IMAGE_SUITE_GROUPS,
  searchImageSuiteTools,
  type ImageSuiteToolId,
} from "@/lib/imageSuiteCatalog";
import {
  ID_PHOTO_GROUPS,
  searchIdPhotoTools,
  type IdPhotoToolId,
} from "@/lib/idPhotoSuiteCatalog";
import {
  OFFICE_GROUPS,
  searchOfficeTools,
  type OfficeToolId,
} from "@/lib/officeSuiteCatalog";

interface CommandBarProps {
  activeTool: ToolId;
  onSelectTool: (tool: ToolId) => void;
  onSelectPdfSuiteTool?: (pdfToolId: PdfSuiteToolId) => void;
  onSelectImageSuiteTool?: (imgToolId: ImageSuiteToolId) => void;
  onSelectIdPhotoTool?: (idToolId: IdPhotoToolId) => void;
  onSelectOfficeTool?: (officeToolId: OfficeToolId) => void;
  onExecute: (raw: string) => void;
  pinnedTools: ToolId[];
  recentTools: ToolId[];
  locale: Locale;
  t: Translations;
}

type PaletteItem =
  | { key: string; kind: "tool"; toolId: ToolId; subtitle: string; isPinned?: boolean }
  | { key: string; kind: "pdf-suite"; pdfToolId: PdfSuiteToolId; label: string; subtitle: string }
  | { key: string; kind: "image-suite"; imgToolId: ImageSuiteToolId; label: string; subtitle: string }
  | { key: string; kind: "id-photo-suite"; idToolId: IdPhotoToolId; label: string; subtitle: string }
  | { key: string; kind: "office-suite"; officeToolId: OfficeToolId; label: string; subtitle: string }
  | { key: string; kind: "command"; command: string; label: string };

export function CommandBar({
  activeTool,
  onSelectTool,
  onSelectPdfSuiteTool,
  onSelectImageSuiteTool,
  onSelectIdPhotoTool,
  onSelectOfficeTool,
  onExecute,
  pinnedTools,
  recentTools,
  locale,
  t,
}: CommandBarProps) {
  const navCopy = TOOL_NAV_COPY[locale];
  const [value, setValue] = useState("");
  const [open, setOpen] = useState(false);
  const [highlightIndex, setHighlightIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const wrapperRef = useRef<HTMLDivElement | null>(null);

  const trimmed = value.trim();

  // Global Ctrl/Cmd + K shortcut to open/focus search & command bar from any tool
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
        setOpen(true);
      }
      if (e.key === "Escape" && (open || document.activeElement === inputRef.current)) {
        setOpen(false);
        inputRef.current?.blur();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  // Close dropdown on outside click
  useEffect(() => {
    if (!open) return;
    const onMouseDown = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onMouseDown);
    return () => document.removeEventListener("mousedown", onMouseDown);
  }, [open]);

  const matchingTools = useMemo(
    () => filterToolsByQuery(trimmed, t, locale),
    [trimmed, t, locale]
  );

  const matchingPdfSuiteTools = useMemo(
    () => (trimmed ? searchPdfSuiteTools(trimmed, locale) : []),
    [trimmed, locale]
  );

  const matchingImageSuiteTools = useMemo(
    () => (trimmed ? searchImageSuiteTools(trimmed, locale) : []),
    [trimmed, locale]
  );

  const matchingIdPhotoTools = useMemo(
    () => (trimmed ? searchIdPhotoTools(trimmed, locale) : []),
    [trimmed, locale]
  );

  const matchingOfficeTools = useMemo(
    () => (trimmed ? searchOfficeTools(trimmed, locale) : []),
    [trimmed, locale]
  );

  const matchingCommands = useMemo(() => {
    if (!trimmed) return t.command.quickIntents;
    const q = trimmed.toLowerCase();
    return t.command.quickIntents.filter(
      (i) => i.label.toLowerCase().includes(q) || i.command.toLowerCase().includes(q)
    );
  }, [trimmed, t.command.quickIntents]);

  const quickAccess = useMemo(
    () => getQuickAccessTools(pinnedTools, recentTools, 4),
    [pinnedTools, recentTools]
  );

  // Build flat keyboard-navigable list matching the rendered sections
  const sections = useMemo(() => {
    const list: Array<{ title: string; items: PaletteItem[] }> = [];

    if (!trimmed) {
      if (quickAccess.length > 0) {
        list.push({
          title: navCopy.quickSection,
          items: quickAccess.map(({ id, isPinned }) => ({
            key: `quick-${id}`,
            kind: "tool",
            toolId: id,
            isPinned,
            subtitle: getCategoryLabel(getCategoryForTool(id), locale),
          })),
        });
      }
      list.push({
        title: navCopy.commandsSection,
        items: t.command.quickIntents.slice(0, 4).map((intent) => ({
          key: `cmd-${intent.command}`,
          kind: "command",
          command: intent.command,
          label: intent.label,
        })),
      });
    } else {
      if (matchingTools.length > 0) {
        list.push({
          title: navCopy.toolsSection,
          items: matchingTools.slice(0, 8).map((id) => ({
            key: `tool-${id}`,
            kind: "tool",
            toolId: id,
            isPinned: pinnedTools.includes(id),
            subtitle: `${getCategoryLabel(getCategoryForTool(id), locale)} · ${t.tools[id].acceptedHint}`,
          })),
        });
      }
      if (matchingPdfSuiteTools.length > 0) {
        const pdfSectionTitle =
          locale === "sw"
            ? "PDF Suite (Zana 45)"
            : locale === "fr"
            ? "Suite PDF (45 outils)"
            : "PDF Suite (45 tools)";
        list.push({
          title: pdfSectionTitle,
          items: matchingPdfSuiteTools.slice(0, 10).map((def) => {
            const grp = PDF_SUITE_GROUPS.find((g) => g.id === def.group);
            return {
              key: `pdf-suite-${def.id}`,
              kind: "pdf-suite" as const,
              pdfToolId: def.id,
              label: def.labels[locale],
              subtitle: grp ? `${grp.shortLabels[locale]} · ${def.summaries[locale]}` : def.summaries[locale],
            };
          }),
        });
      }
      if (matchingImageSuiteTools.length > 0) {
        const imgSectionTitle =
          locale === "sw"
            ? "Image Studio (Zana 40)"
            : locale === "fr"
            ? "Studio Photo (40 outils)"
            : "Image Studio (40 tools)";
        list.push({
          title: imgSectionTitle,
          items: matchingImageSuiteTools.slice(0, 10).map((def) => {
            const grp = IMAGE_SUITE_GROUPS.find((g) => g.id === def.group);
            return {
              key: `image-suite-${def.id}`,
              kind: "image-suite" as const,
              imgToolId: def.id,
              label: def.labels[locale],
              subtitle: grp ? `${grp.shortLabels[locale]} · ${def.summaries[locale]}` : def.summaries[locale],
            };
          }),
        });
      }
      if (matchingIdPhotoTools.length > 0) {
        const idTitle =
          locale === "sw"
            ? "Studio ya Pasipoti & ID (Zana 15)"
            : locale === "fr"
            ? "Studio Photo ID (15 outils)"
            : "Passport & ID Photo Studio (15 tools)";
        list.push({
          title: idTitle,
          items: matchingIdPhotoTools.slice(0, 8).map((def) => {
            const grp = ID_PHOTO_GROUPS.find((g) => g.id === def.group);
            return {
              key: `id-photo-suite-${def.id}`,
              kind: "id-photo-suite" as const,
              idToolId: def.id,
              label: def.labels[locale],
              subtitle: grp ? `${grp.shortLabels[locale]} · ${def.summaries[locale]}` : def.summaries[locale],
            };
          }),
        });
      }
      if (matchingOfficeTools.length > 0) {
        const officeTitle =
          locale === "sw"
            ? "Zana za Nyaraka & Ofisi (Zana 29)"
            : locale === "fr"
            ? "Outils Bureautique (29 outils)"
            : "Document & Office Tools (29 tools)";
        list.push({
          title: officeTitle,
          items: matchingOfficeTools.slice(0, 10).map((def) => {
            const grp = OFFICE_GROUPS.find((g) => g.id === def.group);
            return {
              key: `office-suite-${def.id}`,
              kind: "office-suite" as const,
              officeToolId: def.id,
              label: def.labels[locale],
              subtitle: grp ? `${grp.shortLabels[locale]} · ${def.summaries[locale]}` : def.summaries[locale],
            };
          }),
        });
      }
      if (matchingCommands.length > 0) {
        list.push({
          title: navCopy.commandsSection,
          items: matchingCommands.map((intent) => ({
            key: `cmd-${intent.command}`,
            kind: "command",
            command: intent.command,
            label: intent.label,
          })),
        });
      }
    }

    return list;
  }, [trimmed, quickAccess, navCopy, locale, t, matchingTools, matchingPdfSuiteTools, matchingImageSuiteTools, matchingIdPhotoTools, matchingOfficeTools, matchingCommands, pinnedTools]);

  const flatItems = useMemo(
    () => sections.flatMap((s) => s.items),
    [sections]
  );

  const safeHighlight = flatItems.length > 0 ? Math.min(highlightIndex, flatItems.length - 1) : 0;

  const activateItem = (item: PaletteItem) => {
    if (item.kind === "tool") {
      onSelectTool(item.toolId);
    } else if (item.kind === "pdf-suite") {
      if (onSelectPdfSuiteTool) onSelectPdfSuiteTool(item.pdfToolId);
      else onSelectTool("pdf-suite");
    } else if (item.kind === "image-suite") {
      if (onSelectImageSuiteTool) onSelectImageSuiteTool(item.imgToolId);
      else onSelectTool("image-suite");
    } else if (item.kind === "id-photo-suite") {
      if (onSelectIdPhotoTool) onSelectIdPhotoTool(item.idToolId);
      else onSelectTool("id-photo-suite");
    } else if (item.kind === "office-suite") {
      if (onSelectOfficeTool) onSelectOfficeTool(item.officeToolId);
      else onSelectTool("office-suite");
    } else {
      onExecute(item.command);
    }
    setValue("");
    setOpen(false);
    setHighlightIndex(0);
    inputRef.current?.blur();
  };

  const handleSubmit = () => {
    if (flatItems[safeHighlight]) {
      activateItem(flatItems[safeHighlight]);
      return;
    }
    if (!trimmed) return;
    onExecute(trimmed);
    setValue("");
    setOpen(false);
    setHighlightIndex(0);
    inputRef.current?.blur();
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
      setOpen(true);
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlightIndex((i) => (flatItems.length === 0 ? 0 : (i + 1) % flatItems.length));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlightIndex((i) =>
        flatItems.length === 0 ? 0 : (i - 1 + flatItems.length) % flatItems.length
      );
    }
  };

  let runningIndex = -1;

  return (
    <div ref={wrapperRef} className="relative">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSubmit();
        }}
        className={`surface-luxury flex h-11 items-center gap-2.5 rounded-xl px-3.5 transition-all duration-150 ${
          open
            ? "border-[var(--ink)] ring-2 ring-[var(--ink)]/10"
            : "hover:border-[var(--border-strong)]"
        }`}
      >
        <Search className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]" aria-hidden="true" />
        <label htmlFor="nagafile-command-input" className="sr-only">
          {navCopy.searchLabel}
        </label>
        <input
          ref={inputRef}
          id="nagafile-command-input"
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-controls="nagafile-command-results"
          aria-autocomplete="list"
          value={value}
          onFocus={() => {
            setOpen(true);
            setHighlightIndex(0);
          }}
          onChange={(e) => {
            setValue(e.target.value);
            setOpen(true);
            setHighlightIndex(0);
          }}
          onKeyDown={handleInputKeyDown}
          placeholder={navCopy.searchPlaceholder}
          className="h-full min-w-0 flex-1 bg-transparent text-xs sm:text-[13px] text-[var(--ink)] placeholder:text-[var(--ink-muted)] outline-none"
        />

        {trimmed ? (
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                setValue("");
                setHighlightIndex(0);
                inputRef.current?.focus();
              }}
              aria-label="Clear search"
              className="inline-flex h-6 w-6 items-center justify-center rounded-md text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <motion.button
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              whileTap={{ scale: 0.95 }}
              type="submit"
              className="inline-flex h-7 items-center gap-1 rounded-md bg-[var(--ink)] px-2.5 text-[11px] font-medium text-[var(--canvas)] whitespace-nowrap"
            >
              <span>
                {flatItems[safeHighlight]?.kind === "tool" ||
                flatItems[safeHighlight]?.kind === "pdf-suite" ||
                flatItems[safeHighlight]?.kind === "image-suite" ||
                flatItems[safeHighlight]?.kind === "id-photo-suite" ||
                flatItems[safeHighlight]?.kind === "office-suite"
                  ? navCopy.jumpLabel
                  : navCopy.runLabel}
              </span>
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </motion.button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => {
              inputRef.current?.focus();
              setOpen(true);
            }}
            className="hidden sm:inline-flex h-6 items-center gap-1 rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-1.5 font-mono text-[10px] font-medium text-[var(--ink-muted)] hover:text-[var(--ink)] shrink-0"
          >
            <Command className="h-2.5 w-2.5" aria-hidden="true" />
            <span>K</span>
          </button>
        )}
      </form>

      {/* Instant tool jump & command dropdown */}
      <AnimatePresence>
        {open && (
          <motion.div
            id="nagafile-command-results"
            role="listbox"
            initial={{ opacity: 0, y: 4, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 2, scale: 0.99 }}
            transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
            className="surface-glass absolute inset-x-0 top-[calc(100%+6px)] z-40 max-h-[65vh] overflow-y-auto rounded-xl border border-[var(--border-hairline)] shadow-[var(--elevation-lift)]"
          >
            {flatItems.length === 0 ? (
              <div className="px-4 py-5 text-center text-xs text-[var(--ink-muted)]">
                {navCopy.noResults}
              </div>
            ) : (
              <div className="divide-y divide-[var(--border-hairline)]">
                {sections.map((section) => (
                  <div key={section.title} className="p-1.5">
                    <p className="px-2.5 py-1.5 text-[11px] font-medium text-[var(--ink-muted)]">
                      {section.title}
                    </p>
                    <div className="space-y-0.5">
                      {section.items.map((item) => {
                        runningIndex += 1;
                        const currentIndex = runningIndex;
                        const isHighlighted = currentIndex === safeHighlight;

                        if (item.kind === "tool") {
                          const isCurrent = activeTool === item.toolId;
                          return (
                            <button
                              key={item.key}
                              type="button"
                              role="option"
                              aria-selected={isHighlighted}
                              onMouseEnter={() => setHighlightIndex(currentIndex)}
                              onMouseDown={(e) => {
                                e.preventDefault();
                                activateItem(item);
                              }}
                              className={`flex w-full items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-left text-xs transition-colors ${
                                isHighlighted
                                  ? "bg-[var(--surface-subtle)] text-[var(--ink)]"
                                  : "text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)]/70"
                              }`}
                            >
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5">
                                  {item.isPinned && (
                                    <Pin className="h-3 w-3 shrink-0 text-[var(--ink-muted)]" aria-hidden="true" />
                                  )}
                                  <span className="font-medium text-[var(--ink)] truncate">
                                    {t.tools[item.toolId].shortLabel}
                                  </span>
                                  {isCurrent && (
                                    <Check className="h-3 w-3 shrink-0 text-[var(--ink-muted)]" aria-hidden="true" />
                                  )}
                                </div>
                                <p className="mt-0.5 text-[11px] text-[var(--ink-muted)] truncate">
                                  {item.subtitle}
                                </p>
                              </div>
                              <span className="inline-flex items-center gap-1 text-[11px] text-[var(--ink-muted)] shrink-0">
                                <span>{navCopy.jumpLabel}</span>
                                <CornerDownLeft className="h-3 w-3" aria-hidden="true" />
                              </span>
                            </button>
                          );
                        }

                        if (item.kind === "pdf-suite") {
                          return (
                            <button
                              key={item.key}
                              type="button"
                              role="option"
                              aria-selected={isHighlighted}
                              onMouseEnter={() => setHighlightIndex(currentIndex)}
                              onMouseDown={(e) => {
                                e.preventDefault();
                                activateItem(item);
                              }}
                              className={`flex w-full items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-left text-xs transition-colors ${
                                isHighlighted
                                  ? "bg-[var(--surface-subtle)] text-[var(--ink)]"
                                  : "text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)]/70"
                              }`}
                            >
                              <div className="min-w-0 flex-1">
                                <span className="font-medium text-[var(--ink)] truncate block">
                                  {item.label}
                                </span>
                                <p className="mt-0.5 text-[11px] text-[var(--ink-muted)] truncate">
                                  {item.subtitle}
                                </p>
                              </div>
                              <span className="inline-flex items-center gap-1 text-[11px] text-[var(--ink-muted)] shrink-0">
                                <span>{navCopy.jumpLabel}</span>
                                <CornerDownLeft className="h-3 w-3" aria-hidden="true" />
                              </span>
                            </button>
                          );
                        }

                        if (
                          item.kind === "image-suite" ||
                          item.kind === "id-photo-suite" ||
                          item.kind === "office-suite"
                        ) {
                          return (
                            <button
                              key={item.key}
                              type="button"
                              role="option"
                              aria-selected={isHighlighted}
                              onMouseEnter={() => setHighlightIndex(currentIndex)}
                              onMouseDown={(e) => {
                                e.preventDefault();
                                activateItem(item);
                              }}
                              className={`flex w-full items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-left text-xs transition-colors ${
                                isHighlighted
                                  ? "bg-[var(--surface-subtle)] text-[var(--ink)]"
                                  : "text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)]/70"
                              }`}
                            >
                              <div className="min-w-0 flex-1">
                                <span className="font-medium text-[var(--ink)] truncate block">
                                  {item.label}
                                </span>
                                <p className="mt-0.5 text-[11px] text-[var(--ink-muted)] truncate">
                                  {item.subtitle}
                                </p>
                              </div>
                              <span className="inline-flex items-center gap-1 text-[11px] text-[var(--ink-muted)] shrink-0">
                                <span>{navCopy.jumpLabel}</span>
                                <CornerDownLeft className="h-3 w-3" aria-hidden="true" />
                              </span>
                            </button>
                          );
                        }

                        return (
                          <button
                            key={item.key}
                            type="button"
                            role="option"
                            aria-selected={isHighlighted}
                            onMouseEnter={() => setHighlightIndex(currentIndex)}
                            onMouseDown={(e) => {
                              e.preventDefault();
                              activateItem(item);
                            }}
                            className={`flex w-full items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-left text-xs transition-colors ${
                              isHighlighted
                                ? "bg-[var(--surface-subtle)] text-[var(--ink)]"
                                : "text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)]/70"
                            }`}
                          >
                            <span className="font-medium text-[var(--ink)] truncate">{item.label}</span>
                            <span className="font-mono text-[11px] text-[var(--ink-muted)] truncate max-w-[52%]">
                              {item.command}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="hidden sm:flex items-center justify-between border-t border-[var(--border-hairline)] bg-[var(--surface-subtle)]/40 px-3.5 py-1.5 text-[10px] text-[var(--ink-muted)]">
              <span>{navCopy.keyboardHint}</span>
              <span className="font-mono">Ctrl/Cmd + K</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
