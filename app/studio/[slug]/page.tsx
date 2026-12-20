import { Suspense } from "react";
import type { Metadata } from "next";
import { STUDIOS, getStudioBySlug, type StudioSlug } from "@/data/tools";
import { StudioRouter } from "@/components/studios/StudioRouter";
import { SmartRouteRecovery } from "@/src/components/navigation/SmartRouteRecovery";

export function generateStaticParams() {
  return STUDIOS.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  "use cache";
  const { slug } = await params;
  const studio = getStudioBySlug(slug);
  if (!studio) return { title: "Smart Link Recovery" };
  return {
    title: studio.title,
    description: studio.description,
    alternates: {
      canonical: `https://nagafile.vercel.app/studio/${studio.slug}`,
    },
    openGraph: {
      title: `${studio.title} · NagaFile`,
      description: studio.description,
      url: `https://nagafile.vercel.app/studio/${studio.slug}`,
      images: [{ url: "https://nagafile.vercel.app/brand/og-image.png", width: 1200, height: 630 }],
    },
  };
}

async function StudioContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const studio = getStudioBySlug(slug);
  if (!studio) return <SmartRouteRecovery attemptedPath={`/studio/${slug}`} />;
  return <StudioRouter slug={studio.slug as StudioSlug} />;
}

export default function StudioPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense fallback={<div className="nf-container py-10 text-sm text-[var(--ink-muted)]">Loading studio...</div>}>
      <StudioContent params={params} />
    </Suspense>
  );
}
