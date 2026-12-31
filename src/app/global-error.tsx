"use client";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body style={{ margin: 0, background: "#faf6f0", color: "#1f1b18", fontFamily: "Arial, sans-serif" }}>
        <main style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: "24px" }}>
          <div style={{ maxWidth: "480px", textAlign: "center" }}>
            <p style={{ fontFamily: "Georgia, serif", fontSize: "28px", letterSpacing: "4px" }}>DG CLOSET</p>
            <h1 style={{ fontFamily: "Georgia, serif", fontSize: "36px", fontWeight: 400 }}>Something went wrong</h1>
            <p style={{ color: "#575059", lineHeight: 1.6 }}>
              Please try again. Your cart remains saved on this device.
            </p>
            <button
              type="button"
              onClick={reset}
              style={{ marginTop: "20px", border: 0, borderRadius: "999px", background: "#1f1b18", color: "#fff", padding: "12px 28px", cursor: "pointer" }}
            >
              Try again
            </button>
          </div>
        </main>
      </body>
    </html>
  );
}
