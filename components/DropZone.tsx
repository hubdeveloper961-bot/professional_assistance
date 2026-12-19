"use client";

import { useRef, useState } from "react";
import { Upload } from "lucide-react";
import type { ToolId } from "@/lib/types";
import { TOOL_SEO } from "@/lib/seo";
import { getAcceptString } from "@/lib/utils";

interface DropZoneProps {
  tool: ToolId;
  compact?: boolean;
  onFilesAdded: (files: FileList | File[]) => void;
}

export function DropZone({ tool, compact = false, onFilesAdded }: DropZoneProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const meta = TOOL_SEO[tool];

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!dragging) setDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onFilesAdded(e.dataTransfer.files);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      onFilesAdded(e.target.files);
      e.target.value = "";
    }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label="Pakia faili kwa kuvuta na kudondosha au kubonyeza"
      onClick={() => inputRef.current?.click()}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          inputRef.current?.click();
        }
      }}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`group relative flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] ${
        compact ? "px-6 py-6" : "px-6 py-14 sm:py-16"
      } ${
        dragging
          ? "border-[var(--ink)] bg-[var(--surface-subtle)]"
          : "border-[var(--border-strong)] bg-[var(--surface)] hover:border-[var(--ink)]"
      }`}
    >
      <input
        ref={inputRef}
        type="file"
        multiple
        accept={getAcceptString(tool)}
        onChange={handleChange}
        className="sr-only"
      />
      <div
        className={`flex items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-[var(--ink)] transition-transform duration-150 group-hover:-translate-y-0.5 ${
          compact ? "mb-2.5 h-9 w-9" : "mb-4 h-11 w-11"
        }`}
      >
        <Upload className={compact ? "h-4 w-4" : "h-5 w-5"} aria-hidden="true" />
      </div>
      <p
        className={`font-display font-medium text-[var(--ink)] ${
          compact ? "text-sm" : "text-base"
        }`}
      >
        {dragging
          ? "Achilia faili zako hapa"
          : compact
          ? "Ongeza faili zaidi kwa kuvuta au kubonyeza"
          : "Vuta na udondoshe faili hapa, au bonyeza kuchagua"}
      </p>
      <p className="mt-1.5 text-xs text-[var(--ink-muted)] tracking-wide">
        {meta.acceptedHint}
      </p>
      {!compact && (
        <p className="mt-3 text-xs text-[var(--ink-secondary)]">
          Unaweza kuchagua faili nyingi kwa pamoja na kupanga mpangilio wake baadaye.
        </p>
      )}
    </div>
  );
}
