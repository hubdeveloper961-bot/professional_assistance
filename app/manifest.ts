import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "NagaFile — Free Digital Toolkit",
    short_name: "NagaFile",
    description:
      "The ultimate 100% free, client-side digital toolkit. 13 studios for PDF, images, passport photos, media, documents, design, diagrams, QR codes, developer tools, files, text, business, and education.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#070709",
    theme_color: "#070709",
    icons: [
      {
        src: "/brand/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/brand/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/brand/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
