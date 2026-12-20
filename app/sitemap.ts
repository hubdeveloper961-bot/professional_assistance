import type { MetadataRoute } from "next";

const BASE_URL = "https://nagafile.vercel.app";

const STUDIO_SLUGS = [
  "pdf",
  "image",
  "passport",
  "media",
  "docs",
  "design",
  "qr",
  "dev",
  "files",
  "text",
  "business",
  "education",
  "diagrams",
];

export default function sitemap(): MetadataRoute.Sitemap {
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${BASE_URL}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${BASE_URL}/all-tools`, changeFrequency: "weekly", priority: 0.95 },
    { url: `${BASE_URL}/ceo`, changeFrequency: "weekly", priority: 0.85 },
    { url: `${BASE_URL}/favorites`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${BASE_URL}/history`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${BASE_URL}/settings`, changeFrequency: "monthly", priority: 0.4 },
    { url: `${BASE_URL}/about`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE_URL}/privacy`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE_URL}/studio/design/wire`, changeFrequency: "weekly", priority: 0.9 },
  ];

  const studioRoutes: MetadataRoute.Sitemap = STUDIO_SLUGS.map((slug) => ({
    url: `${BASE_URL}/studio/${slug}`,
    changeFrequency: "weekly",
    priority: 0.9,
  }));

  return [...staticRoutes, ...studioRoutes];
}
