"use client";

import { useState } from "react";
import { LOCKED_LOGO_PATH } from "@/lib/brand";

export const LOCKED_NAGAFILE_LOGO_SRC = LOCKED_LOGO_PATH;

interface NagaFileLogoProps {
  size?: number;
  className?: string;
}

/**
 * Locked static brand logo for NagaFile.
 * Renders the bundled white serpent/7 + star emblem inside a crisp obsidian container
 * for high contrast in Light Mode and seamless integration in Dark Mode.
 * Zero runtime overrides, uploads, or hide controls allowed.
 */
export function NagaFileLogo({ size = 28, className = "" }: NagaFileLogoProps) {
  const [failed, setFailed] = useState(false);
  const radiusPx = Math.max(4, Math.round(size * 0.24));

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden bg-[#060607] ring-1 ring-black/15 shadow-xs dark:ring-white/12 select-none ${className}`}
      style={{ width: size, height: size, borderRadius: radiusPx }}
    >
      {failed ? (
        <span
          aria-label="NagaFile"
          className="font-display font-bold leading-none text-white"
          style={{ fontSize: Math.max(10, Math.round(size * 0.5)) }}
        >
          7
        </span>
      ) : (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src={LOCKED_NAGAFILE_LOGO_SRC}
          alt="NagaFile"
          width={size}
          height={size}
          draggable={false}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover object-center select-none"
        />
      )}
    </span>
  );
}
