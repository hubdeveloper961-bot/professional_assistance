"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";

interface ResizableStudioFrameProps {
  leftPanel?: React.ReactNode;
  centerStage: React.ReactNode;
  rightPanel?: React.ReactNode;
  bottomDock?: React.ReactNode;
  leftCollapsed?: boolean;
  rightCollapsed?: boolean;
  resetSignal?: number;
}

const DEFAULT_LEFT = 276;
const DEFAULT_RIGHT = 286;

export function ResizableStudioFrame({
  leftPanel,
  centerStage,
  rightPanel,
  bottomDock,
  leftCollapsed = false,
  rightCollapsed = false,
  resetSignal = 0,
}: ResizableStudioFrameProps) {
  const [leftW, setLeftW] = useState(DEFAULT_LEFT);
  const [rightW, setRightW] = useState(DEFAULT_RIGHT);
  const draggingRef = useRef<"left" | "right" | null>(null);
  const startXRef = useRef(0);
  const startWRef = useRef(0);

  useEffect(() => {
    if (resetSignal === 0) return;
    const raf = window.requestAnimationFrame(() => {
      setLeftW(DEFAULT_LEFT);
      setRightW(DEFAULT_RIGHT);
    });
    return () => window.cancelAnimationFrame(raf);
  }, [resetSignal]);

  const startDrag = useCallback((side: "left" | "right", e: React.MouseEvent) => {
    draggingRef.current = side;
    startXRef.current = e.clientX;
    startWRef.current = side === "left" ? leftW : rightW;
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
  }, [leftW, rightW]);

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (!draggingRef.current) return;
      const dx = e.clientX - startXRef.current;
      if (draggingRef.current === "left") {
        setLeftW(Math.max(216, Math.min(420, startWRef.current + dx)));
      } else {
        setRightW(Math.max(220, Math.min(420, startWRef.current - dx)));
      }
    };
    const onUp = () => {
      if (!draggingRef.current) return;
      draggingRef.current = null;
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
  }, []);

  return (
    <div className="flex flex-col rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] overflow-hidden shadow-xs">
      {/* Main 3-Pane Split Row (stacks gracefully on tablet/mobile) */}
      <div className="flex flex-col xl:flex-row min-h-[580px] min-w-0">
        {leftPanel && !leftCollapsed && (
          <>
            <aside
              style={{ "--panel-w": `${leftW}px` } as React.CSSProperties}
              className="w-full xl:w-[var(--panel-w)] xl:shrink-0 border-b xl:border-b-0 xl:border-r border-[var(--border-hairline)] bg-[var(--surface)] overflow-y-auto max-h-[760px]"
            >
              {leftPanel}
            </aside>
            <div
              role="separator"
              aria-orientation="vertical"
              aria-label="Resize left panel"
              onMouseDown={(e) => startDrag("left", e)}
              className="hidden xl:block w-1 shrink-0 cursor-col-resize bg-transparent hover:bg-[var(--accent-studio)]/40 transition-colors"
            />
          </>
        )}

        {/* Center Studio Stage */}
        <main className="flex-1 min-w-0 bg-[var(--stage-bg)] overflow-auto flex flex-col">
          {centerStage}
        </main>

        {rightPanel && !rightCollapsed && (
          <>
            <div
              role="separator"
              aria-orientation="vertical"
              aria-label="Resize right inspector"
              onMouseDown={(e) => startDrag("right", e)}
              className="hidden xl:block w-1 shrink-0 cursor-col-resize bg-transparent hover:bg-[var(--accent-studio)]/40 transition-colors"
            />
            <aside
              style={{ "--panel-w": `${rightW}px` } as React.CSSProperties}
              className="w-full xl:w-[var(--panel-w)] xl:shrink-0 border-t xl:border-t-0 xl:border-l border-[var(--border-hairline)] bg-[var(--surface)] overflow-y-auto max-h-[760px]"
            >
              {rightPanel}
            </aside>
          </>
        )}
      </div>

      {/* Auto-Showing Contextual Bottom Dock (Timeline / Slide Sorter / Page Strip) */}
      {bottomDock && (
        <div className="border-t border-[var(--border-hairline)] bg-[var(--dock-bg)]">
          {bottomDock}
        </div>
      )}
    </div>
  );
}
