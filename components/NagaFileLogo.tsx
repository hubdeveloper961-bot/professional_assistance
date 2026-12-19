"use client";

export const LOCKED_NAGAFILE_LOGO_SRC = "/nagafile-logo.svg";

interface NagaFileLogoProps {
  size?: number;
  className?: string;
}

/**
 * Locked static brand logo for NagaFile.
 * Always renders the bundled /nagafile-logo.svg asset with zero runtime overrides.
 */
export function NagaFileLogo({ size = 28, className = "" }: NagaFileLogoProps) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={LOCKED_NAGAFILE_LOGO_SRC}
      alt="NagaFile"
      width={size}
      height={size}
      draggable={false}
      className={`shrink-0 select-none rounded-[7px] ${className}`}
      style={{ width: size, height: size }}
    />
  );
}
