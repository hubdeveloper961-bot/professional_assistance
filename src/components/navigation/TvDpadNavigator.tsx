"use client";

import { useEffect } from "react";

/**
 * TV / Remote D-Pad & Spatial Keyboard Navigator.
 * Enables ArrowUp / ArrowDown / ArrowLeft / ArrowRight spatial focus movement
 * across visible links, buttons, and [data-nf-focusable] cards on Smart TVs,
 * consoles, and desktop keyboard navigation without hijacking text inputs or canvas editors.
 */
export function TvDpadNavigator() {
  useEffect(() => {
    const isEditable = (el: EventTarget | null): boolean => {
      if (!(el instanceof HTMLElement)) return false;
      const tag = el.tagName;
      return (
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        el.isContentEditable ||
        Boolean(el.closest("[contenteditable='true'], .cm-editor, [role='slider'], [role='listbox']"))
      );
    };

    const getFocusableElements = (): HTMLElement[] => {
      const nodes = document.querySelectorAll<HTMLElement>(
        '[data-nf-focusable="true"], a[href], button:not([disabled])'
      );
      const out: HTMLElement[] = [];
      nodes.forEach((node) => {
        if (node.getAttribute("aria-hidden") === "true" || node.tabIndex === -1) return;
        const rect = node.getBoundingClientRect();
        if (rect.width < 8 || rect.height < 8) return;
        const style = window.getComputedStyle(node);
        if (style.visibility === "hidden" || style.display === "none") return;
        out.push(node);
      });
      return out;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
      if (
        e.key !== "ArrowUp" &&
        e.key !== "ArrowDown" &&
        e.key !== "ArrowLeft" &&
        e.key !== "ArrowRight"
      ) {
        return;
      }

      if (isEditable(e.target)) return;

      const active = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      // Only engage spatial D-pad movement when focused on a link/button/focusable card or body
      if (
        active &&
        active !== document.body &&
        !active.matches('a[href], button, [data-nf-focusable="true"]')
      ) {
        return;
      }

      // Skip inside interactive design/diagram stages where arrow keys nudge shapes
      if (active?.closest("[data-nf-arrow-trap='true']")) return;

      const items = getFocusableElements();
      if (items.length === 0) return;

      if (!active || active === document.body) {
        e.preventDefault();
        items[0].focus({ preventScroll: false });
        return;
      }

      const currRect = active.getBoundingClientRect();
      const cx = currRect.left + currRect.width / 2;
      const cy = currRect.top + currRect.height / 2;

      let best: HTMLElement | null = null;
      let bestScore = Infinity;

      for (const candidate of items) {
        if (candidate === active) continue;
        const r = candidate.getBoundingClientRect();
        const tx = r.left + r.width / 2;
        const ty = r.top + r.height / 2;
        const dx = tx - cx;
        const dy = ty - cy;

        const inDirection =
          (e.key === "ArrowRight" && dx > 12) ||
          (e.key === "ArrowLeft" && dx < -12) ||
          (e.key === "ArrowDown" && dy > 12) ||
          (e.key === "ArrowUp" && dy < -12);

        if (!inDirection) continue;

        const primary = e.key === "ArrowLeft" || e.key === "ArrowRight" ? Math.abs(dx) : Math.abs(dy);
        const cross = e.key === "ArrowLeft" || e.key === "ArrowRight" ? Math.abs(dy) : Math.abs(dx);
        const score = primary + cross * 2.25;

        if (score < bestScore) {
          bestScore = score;
          best = candidate;
        }
      }

      if (best) {
        e.preventDefault();
        best.focus({ preventScroll: false });
        best.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "nearest" });
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return null;
}
