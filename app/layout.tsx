import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, DM_Sans, JetBrains_Mono } from "next/font/google";
import { SITE_NAME, SITE_URL, TOOL_SEO, buildJsonLd } from "@/lib/seo";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-dm-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fafafb" },
    { media: "(prefers-color-scheme: dark)", color: "#09090b" },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: TOOL_SEO.pdf.title,
    template: `%s · ${SITE_NAME}`,
  },
  description: TOOL_SEO.pdf.description,
  keywords: [
    "geuza faili",
    "picha kwenda PDF",
    "JPG kwenda PDF",
    "Word kwenda PDF",
    "PPTX kwenda PDF",
    "banana picha",
    "punguza ukubwa wa PDF",
    "badili muundo wa picha",
    "WEBP kwenda PNG",
    "NagaFile",
  ],
  alternates: {
    canonical: SITE_URL,
  },
  openGraph: {
    type: "website",
    locale: "sw_TZ",
    siteName: SITE_NAME,
    url: SITE_URL,
    title: TOOL_SEO.pdf.title,
    description: TOOL_SEO.pdf.description,
  },
  twitter: {
    card: "summary_large_image",
    title: TOOL_SEO.pdf.title,
    description: TOOL_SEO.pdf.description,
  },
  robots: {
    index: true,
    follow: true,
  },
  icons: {
    icon: [{ url: "/assets/aistudio/Logo_56d2e009.png", type: "image/png" }],
    shortcut: "/assets/aistudio/Logo_56d2e009.png",
    apple: "/assets/aistudio/Logo_56d2e009.png",
  },
};

const themeInitScript = `
(function(){
  try {
    var saved = localStorage.getItem('nagafile-theme');
    var prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    if (saved === 'dark' || (!saved && prefersDark)) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  } catch (e) {}
})();
`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  const jsonLd = buildJsonLd();

  return (
    <html
      lang="sw"
      suppressHydrationWarning
      className={`${plusJakarta.variable} ${dmSans.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className="min-h-full flex flex-col bg-[var(--canvas)] text-[var(--ink)]">
        {children}
      </body>
    </html>
  );
}
