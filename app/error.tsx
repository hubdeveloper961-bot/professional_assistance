"use client";

import { useEffect } from "react";
import { RotateCcw } from "lucide-react";
import { SmartRouteRecovery } from "@/src/components/navigation/SmartRouteRecovery";

export default function RouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[NagaFile route recovery]", error);
  }, [error]);

  return (
    <div className="space-y-4">
      <div className="nf-container pt-6 flex justify-end">
        <button
          type="button"
          data-nf-focusable="true"
          onClick={() => reset()}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Retry This Workspace
        </button>
      </div>
      <SmartRouteRecovery contextHint="We kept your session safe — pick a workspace or retry." />
    </div>
  );
}
