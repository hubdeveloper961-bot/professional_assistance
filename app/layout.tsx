import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, DM_Sans, JetBrains_Mono } from "next/font/google";
import { AppStateProvider } from "@/components/AppStateProvider";
import { SiteHeader } from "@/components/SiteHeader";
import { PubPdfQuickBar } from "@/components/PubPdfQuickBar";
import { SiteFooter } from "@/components/SiteFooter";
import { OfflineIndicator } from "@/components/PWAInstallButton";
import { DraftGridBackdrop } from "@/components/DraftGridBackdrop";
import { TvDpadNavigator } from "@/src/components/navigation/TvDpadNavigator";
import "./globals.css";

const SITE_URL = "https://nagafile.vercel.app";
const DEFAULT_TITLE = "NagaFile — The Ultimate 100% Free Digital Toolkit";
const DEFAULT_DESCRIPTION =
  "100% free, private, client-side digital toolkit with 13 studios: PDF, Image, Passport Photo, Video/Audio, Docs & OCR, Design (NagaFrame/NagaCraft/NagaWire), NagaDiagram, QR/Barcode, 12-Language Code Editor, Files, Text, Business & Education.";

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
    { media: "(prefers-color-scheme: light)", color: "#f8f8fa" },
    { media: "(prefers-color-scheme: dark)", color: "#070709" },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: DEFAULT_TITLE,
    template: "%s · NagaFile",
  },
  description: DEFAULT_DESCRIPTION,
  manifest: "/manifest.webmanifest",
  applicationName: "NagaFile",
  keywords: [
    "NagaFile",
    "free online tools",
    "PDF merger",
    "compress PDF",
    "image converter",
    "passport photo maker",
    "QR code generator",
    "barcode generator",
    "code editor",
    "JSON formatter",
    "ZIP extractor",
    "invoice generator",
    "GPA calculator",
    "offline OCR",
    "client-side toolkit",
  ],
  alternates: {
    canonical: SITE_URL,
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "NagaFile",
  },
  icons: {
    icon: [
      { url: "/brand/nagafile-logo.svg", type: "image/svg+xml" },
      { url: "/brand/icon-16.png", sizes: "16x16", type: "image/png" },
      { url: "/brand/icon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/brand/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/brand/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    shortcut: ["/brand/icon-32.png"],
    apple: [{ url: "/brand/icon-180.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    siteName: "NagaFile",
    url: SITE_URL,
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    images: [
      {
        url: `${SITE_URL}/brand/og-image.png`,
        width: 1200,
        height: 630,
        alt: "NagaFile — The Ultimate 100% Free Digital Toolkit",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    images: [`${SITE_URL}/brand/og-image.png`],
  },
  robots: {
    index: true,
    follow: true,
  },
};

const themeAndDirInitScript = `
(function(){
  try {
    var saved = localStorage.getItem('nagafile-theme');
    var prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    if (saved === 'dark' || (!saved && prefersDark)) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    var lang = localStorage.getItem('nagafile-locale-v2') || localStorage.getItem('nagafile-lang');
    if (lang) {
      document.documentElement.lang = lang;
      if (lang === 'ar') document.documentElement.dir = 'rtl';
    }
  } catch (e) {}
})();
`;

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      name: "NagaFile",
      url: SITE_URL,
      description: DEFAULT_DESCRIPTION,
      inLanguage: ["en", "sw", "ha", "yo", "am", "zu", "fr", "ar", "es", "pt"],
      potentialAction: {
        "@type": "SearchAction",
        target: `${SITE_URL}/all-tools?q={search_term_string}`,
        "query-input": "required name=search_term_string",
      },
    },
    {
      "@type": "SoftwareApplication",
      "@id": `${SITE_URL}/#app`,
      name: "NagaFile",
      url: SITE_URL,
      applicationCategory: "UtilitiesApplication",
      operatingSystem: "Any",
      browserRequirements: "Requires JavaScript",
      description: DEFAULT_DESCRIPTION,
      image: `${SITE_URL}/brand/og-image.png`,
      isAccessibleForFree: true,
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
      },
      publisher: {
        "@type": "Person",
        name: "Nickson H. Saidi",
        email: "mailto:hubdeveloper961@gmail.com",
        url: "https://www.linkedin.com/in/nickson-hamisi-1719a0441",
      },
    },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${plusJakarta.variable} ${dmSans.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeAndDirInitScript }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className="min-h-full flex flex-col bg-[var(--canvas)] text-[var(--ink)]">
        <DraftGridBackdrop />
        <AppStateProvider>
          <Suspense fallback={<header className="h-14 sm:h-16 w-full border-b border-[var(--border-hairline)]" />}>
            <SiteHeader />
          </Suspense>
          <PubPdfQuickBar />
          <main className="flex-1 min-w-0">{children}</main>
          <SiteFooter />
          <OfflineIndicator />
          <TvDpadNavigator />
        </AppStateProvider>
      </body>
    </html>
  );
}
