import type { Metadata } from "next";
import { Lock } from "lucide-react";

export const metadata: Metadata = {
  title: "Privacy",
  description: "NagaFile runs 100% locally in your browser with zero file uploads, zero accounts, and zero trackers.",
};

export default function PrivacyPage() {
  return (
    <div className="nf-container py-8 sm:py-12 max-w-3xl space-y-6">
      <header className="space-y-2 pb-4 border-b border-[var(--border-hairline)]">
        <div className="inline-flex items-center gap-2 text-xs text-[var(--ink-muted)]">
          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
          <span>100% Client-Side Architecture</span>
        </div>
        <h1 className="font-display nf-section-title font-semibold text-[var(--ink)]">
          Local-first privacy pledge
        </h1>
        <p className="text-sm text-[var(--ink-secondary)]">
          Every single tool on NagaFile executes strictly inside your browser using Web APIs and open-source client-side libraries.
        </p>
      </header>

      <div className="space-y-5 text-sm leading-relaxed text-[var(--ink-secondary)]">
        <section className="space-y-1.5">
          <h2 className="font-display text-base font-semibold text-[var(--ink)]">Zero file uploads</h2>
          <p>
            When you open a PDF, image, passport photo, audio file, video, spreadsheet, or archive in NagaFile, it is read directly from your device memory. Nothing is transmitted to an external server or cloud storage bucket.
          </p>
        </section>

        <section className="space-y-1.5">
          <h2 className="font-display text-base font-semibold text-[var(--ink)]">No accounts, no ads, no paywalls</h2>
          <p>
            NagaFile does not require registration, passwords, email verification, or subscriptions. There are no watermarks, credit limits, or advertising trackers.
          </p>
        </section>

        <section className="space-y-1.5">
          <h2 className="font-display text-base font-semibold text-[var(--ink)]">Local browser storage only</h2>
          <p>
            Your theme, language, favorites, recent tool history, daily planner tasks, and flashcards are saved solely inside your browser&apos;s <code className="font-mono text-xs">localStorage</code>. You can erase all saved data at any time from the Settings page.
          </p>
        </section>

        <section className="space-y-1.5">
          <h2 className="font-display text-base font-semibold text-[var(--ink)]">Zero AI processing</h2>
          <p>
            NagaFile uses deterministic client-side processing libraries (such as pdf-lib, pdfjs-dist, Canvas API, CodeMirror, JSZip, JsBarcode, jsQR, and Tesseract.js). No prompts or documents are sent to remote AI models.
          </p>
        </section>
      </div>
    </div>
  );
}
