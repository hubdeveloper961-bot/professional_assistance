import { Suspense } from "react";
import { SmartRouteRecovery } from "@/src/components/navigation/SmartRouteRecovery";

export default function NotFound() {
  return (
    <Suspense
      fallback={
        <div className="nf-container py-16 text-center text-sm text-[var(--ink-muted)]">
          Matching your link to the closest NagaFile workspace…
        </div>
      }
    >
      <SmartRouteRecovery />
    </Suspense>
  );
}
