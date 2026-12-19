"use client";

import { useState } from "react";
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
import { calcSavedPercent, formatBytes, kindLabelSwahili } from "@/lib/utils";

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
}

function FileGlyph({ item }: { item: QueueItem }) {
  if (item.kind === "image" && item.previewUrl) {
    return (
      <div className="transparency-grid relative h-11 w-11 shrink-0 overflow-hidden rounded-md border border-[var(--border-hairline)]">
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
    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-[var(--ink-secondary)]">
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
    <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] overflow-hidden">
      {/* Queue header toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] px-4 py-3">
        <div className="flex items-center gap-2 text-xs">
          <span className="font-medium text-[var(--ink)] tabular-nums">
            Faili {items.length}
          </span>
          <span aria-hidden="true" className="text-[var(--ink-muted)]">·</span>
          <span className="text-[var(--ink-muted)] font-mono tabular-nums">
            {formatBytes(items.reduce((acc, it) => acc + it.size, 0))}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="queue-sort" className="sr-only">
            Panga orodha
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
            className="h-8 rounded-md border border-[var(--border-hairline)] bg-[var(--canvas)] px-2.5 text-xs text-[var(--ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] disabled:opacity-50"
          >
            <option value="" disabled>
              Panga kwa...
            </option>
            <option value="name-asc">Jina (A–Z)</option>
            <option value="name-desc">Jina (Z–A)</option>
            <option value="size-asc">Ndogo kwanza</option>
            <option value="size-desc">Kubwa kwanza</option>
            <option value="newest">Mpya kwanza</option>
          </select>

          <button
            type="button"
            disabled={disabled}
            onClick={onClearAll}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[var(--border-hairline)] px-2.5 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--ink)] whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Futa yote</span>
          </button>
        </div>
      </div>

      {/* Queue rows separated by clean hairline dividers */}
      <ul className="divide-y divide-[var(--border-hairline)]" role="list">
        {items.map((item, idx) => {
          const isSelected = item.id === selectedId;
          const isOver = overIndex === idx && dragIndex !== null && dragIndex !== idx;
          const hasOverride =
            Boolean(item.layoutOverride && Object.keys(item.layoutOverride).length > 0);
          const savedPct =
            typeof item.resultSize === "number"
              ? calcSavedPercent(item.size, item.resultSize)
              : null;

          return (
            <li
              key={item.id}
              draggable={!disabled}
              onDragStart={(e) => {
                setDragIndex(idx);
                e.dataTransfer.effectAllowed = "move";
                e.dataTransfer.setData("text/plain", String(idx));
              }}
              onDragOver={(e) => {
                e.preventDefault();
                e.dataTransfer.dropEffect = "move";
                if (overIndex !== idx) setOverIndex(idx);
              }}
              onDragLeave={() => {
                if (overIndex === idx) setOverIndex(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                const from = dragIndex ?? parseInt(e.dataTransfer.getData("text/plain"), 10);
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
              className={`group flex flex-col gap-2.5 px-4 py-3 sm:flex-row sm:items-center sm:justify-between transition-colors cursor-pointer ${
                isSelected ? "bg-[var(--surface-subtle)]/90" : "hover:bg-[var(--surface-subtle)]/50"
              } ${isOver ? "ring-1 ring-inset ring-[var(--ink)]" : ""} ${
                dragIndex === idx ? "opacity-50" : ""
              }`}
            >
              {/* Left cluster: Drag handle + editable order # + thumb + metadata */}
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <span
                  aria-hidden="true"
                  className="hidden sm:inline-flex cursor-grab active:cursor-grabbing text-[var(--ink-muted)] hover:text-[var(--ink)]"
                  title="Vuta kupanga upya"
                >
                  <GripVertical className="h-4 w-4" />
                </span>

                <input
                  type="number"
                  min={1}
                  max={items.length}
                  disabled={disabled}
                  aria-label={`Namba ya mpangilio ya ${item.name}`}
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
                  className="h-7 w-11 shrink-0 rounded-md border border-[var(--border-hairline)] bg-[var(--canvas)] text-center font-mono text-xs font-medium text-[var(--ink)] tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)]"
                />

                <FileGlyph item={item} />

                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-[var(--ink)]">
                    {item.name}
                  </p>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-[var(--ink-muted)]">
                    <span>{kindLabelSwahili(item.kind, item.ext)}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{formatBytes(item.size)}</span>
                    {item.width && item.height ? (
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
                        <span className="font-medium text-[var(--ink)]">Inaanza kwanza</span>
                      </>
                    ) : null}
                    {hasOverride && showLayoutAction ? (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[var(--ink-secondary)]">Mpangilio binafsi</span>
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
                        <span className="text-[var(--ink)]">Inachakatwa…</span>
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

              {/* Right cluster: reorder & utility actions */}
              <div
                className="flex items-center justify-end gap-1 shrink-0"
                onClick={(e) => e.stopPropagation()}
              >
                {showLayoutAction && onEditFileLayout && (
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => onEditFileLayout(item.id)}
                    className="h-7 rounded-md px-2 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--surface)] hover:text-[var(--ink)] whitespace-nowrap shrink-0"
                  >
                    Mpangilio
                  </button>
                )}

                {idx > 0 && (
                  <button
                    type="button"
                    disabled={disabled}
                    title="Weka #1 (ianze kwanza)"
                    aria-label={`Weka ${item.name} ianze kwanza`}
                    onClick={() => onMoveToFirst(idx)}
                    className="inline-flex h-7 items-center gap-1 rounded-md px-2 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--surface)] hover:text-[var(--ink)] whitespace-nowrap shrink-0 disabled:opacity-40"
                  >
                    <ArrowUpToLine className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="hidden lg:inline">Weka #1</span>
                  </button>
                )}

                <button
                  type="button"
                  disabled={disabled || idx === 0}
                  title="Sogeza juu"
                  aria-label={`Sogeza ${item.name} juu`}
                  onClick={() => onReorder(idx, idx - 1)}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--ink-secondary)] hover:bg-[var(--surface)] hover:text-[var(--ink)] disabled:opacity-30"
                >
                  <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  disabled={disabled || idx === items.length - 1}
                  title="Sogeza chini"
                  aria-label={`Sogeza ${item.name} chini`}
                  onClick={() => onReorder(idx, idx + 1)}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--ink-secondary)] hover:bg-[var(--surface)] hover:text-[var(--ink)] disabled:opacity-30"
                >
                  <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  disabled={disabled}
                  title="Ondoa faili"
                  aria-label={`Ondoa ${item.name}`}
                  onClick={() => onRemove(item.id)}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--ink-muted)] hover:bg-[var(--surface)] hover:text-red-600 dark:hover:text-red-400 disabled:opacity-30"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
