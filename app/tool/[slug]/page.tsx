import { Suspense } from "react";
import { redirect } from "next/navigation";
import { findToolByIdOrSlug, getToolHref } from "@/src/lib/navigation/toolRoutes";
import { SmartRouteRecovery } from "@/src/components/navigation/SmartRouteRecovery";

async function ToolRedirect({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const exact = findToolByIdOrSlug(slug);
  if (exact) {
    redirect(getToolHref(exact));
  }
  return <SmartRouteRecovery attemptedPath={`/tool/${slug}`} />;
}

export default function ToolSlugPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense fallback={<div className="nf-container py-16 text-center text-sm text-[var(--ink-muted)]">Matching your tool link…</div>}>
      <ToolRedirect params={params} />
    </Suspense>
  );
}
