"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpToLine,
  FileCode2,
  FileSpreadsheet,
  FileText,
  GripVertical,
  Image as ImageIcon,
  Presentation,
  Trash2,
  X,
} from "lucide-react";
import type { QueueItem } from "@/lib/types";
import type { Translations } from "@/lib/i18n";
import { calcSavedPercent, formatBytes } from "@/lib/utils";

export type SortMode = "name-asc" | "name-desc" | "size-asc" | "size-desc" | "newest";

interface FileQueueProps {
  items: QueueItem[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onReorder: (fromIndex: number, toIndex: number) => void;
  onMoveToFirst: (index: number) => void;
  onRemove: (id: string) => void;
  onClearAll: () => void;
  onSort: (mode: SortMode) => void;
  onEditFileLayout?: (id: string) => void;
  showLayoutAction?: boolean;
  disabled?: boolean;
  t: Translations;
}

const ROW_SPRING = { type: "spring" as const, stiffness: 460, damping: 36, mass: 0.75 };

function FileGlyph({ item }: { item: QueueItem }) {
  if (item.kind === "image" && item.previewUrl) {
    return (
      <div className="transparency-grid relative h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-[var(--border-hairline)]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={item.previewUrl}
          alt={item.name}
          className="h-full w-full object-cover"
          loading="lazy"
        />
      </div>
    );
  }

  let Icon = FileText;
  if (item.kind === "pptx") Icon = Presentation;
  else if (item.kind === "html") Icon = FileCode2;
  else if (item.kind === "image") Icon = ImageIcon;
  else if (item.kind === "docx") Icon = FileSpreadsheet;

  return (
    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-[var(--ink-secondary)]">
      <Icon className="h-4.5 w-4.5" aria-hidden="true" />
    </div>
  );
}

export function FileQueue({
  items,
  selectedId,
  onSelect,
  onReorder,
  onMoveToFirst,
  onRemove,
  onClearAll,
  onSort,
  onEditFileLayout,
  showLayoutAction = false,
  disabled = false,
  t,
}: FileQueueProps) {
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);
  const [editingOrder, setEditingOrder] = useState<{ id: string; value: string } | null>(null);

  if (items.length === 0) return null;

  const commitOrderNumber = (currentIndex: number, raw: string) => {
    setEditingOrder(null);
    const parsed = parseInt(raw, 10);
    if (!Number.isFinite(parsed)) return;
    const clamped = Math.max(1, Math.min(items.length, parsed));
    if (clamped - 1 !== currentIndex) {
      onReorder(currentIndex, clamped - 1);
    }
  };

  return (
    <div className="surface-luxury rounded-2xl overflow-hidden">
      {/* Queue header toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] px-4 py-3 sm:px-5">
        <div className="flex items-center gap-2 text-xs">
          <span className="font-medium text-[var(--ink)] tabular-nums">
            {t.queue.filesCount(items.length)}
          </span>
          <span aria-hidden="true" className="text-[var(--ink-muted)]">·</span>
          <span className="text-[var(--ink-muted)] font-mono tabular-nums">
            {formatBytes(items.reduce((acc, it) => acc + it.size, 0))}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="queue-sort" className="sr-only">
            {t.queue.sortAria}
          </label>
          <select
            id="queue-sort"
            disabled={disabled}
            defaultValue=""
            onChange={(e) => {
              const val = e.target.value as SortMode;
              if (val) onSort(val);
              e.target.value = "";
            }}
            className="h-8 rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-2.5 text-xs text-[var(--ink)] transition-colors hover:border-[var(--border-strong)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] disabled:opacity-50"
          >
            <option value="" disabled>
              {t.queue.sortPlaceholder}
            </option>
            <option value="name-asc">{t.queue.sortNameAsc}</option>
            <option value="name-desc">{t.queue.sortNameDesc}</option>
            <option value="size-asc">{t.queue.sortSizeAsc}</option>
            <option value="size-desc">{t.queue.sortSizeDesc}</option>
            <option value="newest">{t.queue.sortNewest}</option>
          </select>

          <button
            type="button"
            disabled={disabled}
            onClick={onClearAll}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] px-2.5 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--ink)] whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.queue.clearAll}</span>
          </button>
        </div>
      </div>

      {/* Animated queue rows separated by 1px hairline dividers */}
      <ul className="divide-y divide-[var(--border-hairline)]" role="list">
        <AnimatePresence initial={false}>
          {items.map((item, idx) => {
            const isSelected = item.id === selectedId;
            const isOver = overIndex === idx && dragIndex !== null && dragIndex !== idx;
            const hasOverride = Boolean(
              item.layoutOverride && Object.keys(item.layoutOverride).length > 0
            );
            const savedPct =
              typeof item.resultSize === "number"
                ? calcSavedPercent(item.size, item.resultSize)
                : null;
            const loadingDims = item.kind === "image" && (!item.width || !item.height);

            return (
              <motion.li
                key={item.id}
                layout="position"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: dragIndex === idx ? 0.45 : 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={ROW_SPRING}
                draggable={!disabled}
                onDragStart={(e) => {
                  const ev = e as unknown as React.DragEvent;
                  setDragIndex(idx);
                  if (ev.dataTransfer) {
                    ev.dataTransfer.effectAllowed = "move";
                    ev.dataTransfer.setData("text/plain", String(idx));
                  }
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (e.dataTransfer) e.dataTransfer.dropEffect = "move";
                  if (overIndex !== idx) setOverIndex(idx);
                }}
                onDragLeave={() => {
                  if (overIndex === idx) setOverIndex(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  const from =
                    dragIndex ?? parseInt(e.dataTransfer?.getData("text/plain") || "", 10);
                  setDragIndex(null);
                  setOverIndex(null);
                  if (Number.isFinite(from) && from !== idx) {
                    onReorder(from, idx);
                  }
                }}
                onDragEnd={() => {
                  setDragIndex(null);
                  setOverIndex(null);
                }}
                onClick={() => onSelect(item.id)}
                className={`group flex flex-col gap-2.5 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5 transition-colors cursor-pointer ${
                  isSelected
                    ? "bg-[var(--surface-subtle)]/85"
                    : "hover:bg-[var(--surface-subtle)]/45"
                } ${isOver ? "ring-1 ring-inset ring-[var(--ink)]" : ""}`}
              >
                {/* Left cluster: Drag handle + editable order # + thumb + metadata */}
                <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3">
                  <span
                    aria-hidden="true"
                    className="inline-flex h-8 w-5 items-center justify-center cursor-grab active:cursor-grabbing text-[var(--ink-muted)] hover:text-[var(--ink)] touch-none shrink-0"
                    title={t.queue.dragTitle}
                  >
                    <GripVertical className="h-4 w-4" />
                  </span>

                  <input
                    type="number"
                    min={1}
                    max={items.length}
                    disabled={disabled}
                    aria-label={t.queue.orderAria(item.name)}
                    value={
                      editingOrder && editingOrder.id === item.id
                        ? editingOrder.value
                        : String(idx + 1)
                    }
                    onClick={(e) => e.stopPropagation()}
                    onFocus={() => setEditingOrder({ id: item.id, value: String(idx + 1) })}
                    onChange={(e) => setEditingOrder({ id: item.id, value: e.target.value })}
                    onBlur={(e) => commitOrderNumber(idx, e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        (e.target as HTMLInputElement).blur();
                      } else if (e.key === "Escape") {
                        setEditingOrder(null);
                      }
                    }}
                    className="h-8 w-11 shrink-0 rounded-md border border-[var(--border-hairline)] bg-[var(--canvas)] text-center font-mono text-xs font-medium text-[var(--ink)] tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)]"
                  />

                  <FileGlyph item={item} />

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-[var(--ink)]">
                      {item.name}
                    </p>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-[var(--ink-muted)]">
                      <span>{t.queue.kindLabel(item.kind, item.ext)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{formatBytes(item.size)}</span>
                      {loadingDims ? (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="shimmer-bar inline-block h-3 w-14 rounded align-middle" />
                        </>
                      ) : item.width && item.height ? (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            {item.width}×{item.height}
                          </span>
                        </>
                      ) : null}
                      {idx === 0 && items.length > 1 ? (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-medium text-[var(--ink)]">
                            {t.queue.startsFirst}
                          </span>
                        </>
                      ) : null}
                      {hasOverride && showLayoutAction ? (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[var(--ink-secondary)]">
                            {t.queue.customLayout}
                          </span>
                        </>
                      ) : null}
                      {typeof item.resultSize === "number" && savedPct !== null ? (
                        <>
                          <span aria-hidden="true">·</span>
                          <span
                            className={`font-mono tabular-nums font-medium ${
                              savedPct > 0
                                ? "text-emerald-600 dark:text-emerald-400"
                                : "text-[var(--ink-secondary)]"
                            }`}
                          >
                            → {formatBytes(item.resultSize)}
                            {savedPct > 0 ? ` (-${savedPct}%)` : ""}
                          </span>
                        </>
                      ) : null}
                      {item.status === "processing" ? (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[var(--ink)]">{t.queue.processing}</span>
                        </>
                      ) : null}
                      {item.status === "error" && item.errorMessage ? (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-red-600 dark:text-red-400">
                            {item.errorMessage}
                          </span>
                        </>
                      ) : null}
                    </div>
                  </div>
                </div>

                {/* Right cluster: touch-friendly reorder & utility actions */}
                <div
                  className="flex items-center justify-end gap-1 shrink-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  {showLayoutAction && onEditFileLayout && (
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => onEditFileLayout(item.id)}
                      className="h-8 rounded-md px-2.5 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--surface)] hover:text-[var(--ink)] whitespace-nowrap shrink-0 transition-colors"
                    >
                      {t.queue.layoutBtn}
                    </button>
                  )}

                  {idx > 0 && (
                    <button
                      type="button"
                      disabled={disabled}
                      title={t.queue.setFirstTitle}
                      aria-label={t.queue.setFirstTitle}
                      onClick={() => onMoveToFirst(idx)}
                      className="inline-flex h-8 items-center gap-1 rounded-md px-2 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--surface)] hover:text-[var(--ink)] whitespace-nowrap shrink-0 transition-colors disabled:opacity-40"
                    >
                      <ArrowUpToLine className="h-3.5 w-3.5" aria-hidden="true" />
                      <span className="hidden lg:inline">{t.queue.setFirstShort}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={disabled || idx === 0}
                    title={t.queue.moveUpTitle}
                    aria-label={t.queue.moveUpTitle}
                    onClick={() => onReorder(idx, idx - 1)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[var(--ink-secondary)] hover:bg-[var(--surface)] hover:text-[var(--ink)] transition-colors disabled:opacity-30"
                  >
                    <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    disabled={disabled || idx === items.length - 1}
                    title={t.queue.moveDownTitle}
                    aria-label={t.queue.moveDownTitle}
                    onClick={() => onReorder(idx, idx + 1)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[var(--ink-secondary)] hover:bg-[var(--surface)] hover:text-[var(--ink)] transition-colors disabled:opacity-30"
                  >
                    <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    disabled={disabled}
                    title={t.queue.removeTitle}
                    aria-label={t.queue.removeTitle}
                    onClick={() => onRemove(item.id)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[var(--ink-muted)] hover:bg-[var(--surface)] hover:text-red-600 dark:hover:text-red-400 transition-colors disabled:opacity-30"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ul>
    </div>
  );
}
