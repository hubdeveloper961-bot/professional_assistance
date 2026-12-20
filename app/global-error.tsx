"use client";

import Link from "next/link";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "1.5rem",
          fontFamily: "system-ui, -apple-system, sans-serif",
          background: "#f8f8fa",
          color: "#09090b",
        }}
      >
        <main
          style={{
            width: "100%",
            maxWidth: "560px",
            background: "#ffffff",
            border: "1px solid rgba(9,9,11,0.12)",
            borderRadius: "20px",
            padding: "2rem",
          }}
        >
          <p style={{ margin: 0, fontSize: "12px", fontWeight: 700, color: "#047857", textTransform: "uppercase", letterSpacing: "0.06em" }}>
            Smart Recovery
          </p>
          <h1 style={{ margin: "0.5rem 0 0.75rem", fontSize: "1.5rem", lineHeight: 1.2 }}>
            Let&apos;s get you back to your NagaFile workspace.
          </h1>
          <p style={{ margin: "0 0 1.25rem", fontSize: "0.9rem", lineHeight: 1.5, color: "#52525b" }}>
            Your files stay strictly inside your browser. Reload this view or jump straight back to All Tools or Home.
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
            <button
              type="button"
              onClick={() => reset()}
              style={{
                minHeight: "40px",
                padding: "0 16px",
                borderRadius: "10px",
                border: "none",
                background: "#09090b",
                color: "#ffffff",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Reload Workspace
            </button>
            <Link
              href="/all-tools"
              style={{
                display: "inline-flex",
                alignItems: "center",
                minHeight: "40px",
                padding: "0 16px",
                borderRadius: "10px",
                border: "1px solid rgba(9,9,11,0.2)",
                color: "#09090b",
                textDecoration: "none",
                fontWeight: 600,
              }}
            >
              All Tools
            </Link>
            <Link
              href="/"
              style={{
                display: "inline-flex",
                alignItems: "center",
                minHeight: "40px",
                padding: "0 16px",
                borderRadius: "10px",
                border: "1px solid rgba(9,9,11,0.12)",
                color: "#52525b",
                textDecoration: "none",
                fontWeight: 500,
              }}
            >
              Home
            </Link>
          </div>
        </main>
      </body>
    </html>
  );
}
