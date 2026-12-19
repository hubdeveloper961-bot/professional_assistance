"use client";

import { useRef, useState } from "react";
import { motion } from "framer-motion";
import { Upload } from "lucide-react";
import type { ToolId } from "@/lib/types";
import type { Translations } from "@/lib/i18n";
import { getAcceptString } from "@/lib/utils";

interface DropZoneProps {
  tool: ToolId;
  compact?: boolean;
  onFilesAdded: (files: FileList | File[]) => void;
  t: Translations;
}

export function DropZone({ tool, compact = false, onFilesAdded, t }: DropZoneProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const meta = t.tools[tool];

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
    <motion.div
      role="button"
      tabIndex={0}
      aria-label={t.dropzone.aria}
      whileTap={{ scale: 0.994 }}
      animate={{ scale: dragging ? 1.008 : 1 }}
      transition={{ type: "spring", stiffness: 420, damping: 32 }}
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
      className={`group relative flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] ${
        compact ? "px-5 py-6 sm:px-6" : "px-6 py-14 sm:py-18"
      } ${
        dragging
          ? "border-[var(--ink)] bg-[var(--surface-subtle)] shadow-[var(--elevation-lift)]"
          : "border-[var(--border-strong)] bg-[var(--surface)]/90 shadow-[var(--elevation-soft)] hover:border-[var(--ink)] hover:bg-[var(--surface)]"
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
      <motion.div
        animate={{ y: dragging ? -4 : 0 }}
        transition={{ type: "spring", stiffness: 480, damping: 28 }}
        className={`flex items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-[var(--ink)] transition-transform duration-200 group-hover:-translate-y-0.5 ${
          compact ? "mb-2.5 h-9 w-9" : "mb-4 h-12 w-12"
        }`}
      >
        <Upload className={compact ? "h-4 w-4" : "h-5 w-5"} aria-hidden="true" />
      </motion.div>
      <p
        className={`font-display font-medium tracking-tight text-[var(--ink)] ${
          compact ? "text-sm" : "text-[15px] sm:text-base"
        }`}
      >
        {dragging
          ? t.dropzone.dragging
          : compact
          ? t.dropzone.compactPrompt
          : t.dropzone.prompt}
      </p>
      <p className="mt-1.5 font-mono text-[11px] text-[var(--ink-muted)] tracking-wide">
        {meta.acceptedHint}
      </p>
      {!compact && (
        <p className="mt-3 max-w-md text-xs leading-relaxed text-[var(--ink-secondary)]">
          {t.dropzone.hint}
        </p>
      )}
    </motion.div>
  );
}
