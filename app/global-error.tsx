"use client";

import { useEffect } from "react";
import styles from "./[locale]/not-found.module.css";
import { AlertTriangle } from "lucide-react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Global Error:", error);
  }, [error]);

  return (
    <html>
      <body>
        <div className={styles.page}>
          <AlertTriangle size={48} style={{ color: "var(--danger)", marginBottom: "1rem" }} />
          <h1 className={styles.title}>Aplikasi Mengalami Kendala Kritis / Application Critical Error</h1>
          <p className={styles.subtitle}>Silakan muat ulang halaman ini. / Please reload this page.</p>
          <button
            onClick={() => reset()}
            style={{
              background: "var(--accent-link)",
              color: "#fff",
              padding: "0.5rem 1rem",
              borderRadius: "0.5rem",
              border: "none",
              cursor: "pointer",
              marginTop: "1.5rem"
            }}
          >
            Muat Ulang / Reload
          </button>
        </div>
      </body>
    </html>
  );
}
