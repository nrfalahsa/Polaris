"use client";

import { useEffect } from "react";
import styles from "./not-found.module.css";
import { Link } from "@/i18n/routing";
import { AlertCircle, Home } from "lucide-react";
import { useTranslations } from "next-intl";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations("common");
  useEffect(() => {
    console.error("Application error:", error);
  }, [error]);

  return (
    <div className={styles.page}>
      <AlertCircle size={48} style={{ color: "var(--danger)", marginBottom: "1rem" }} />
      <h1 className={styles.title}>{t("errorTitle")}</h1>
      <p className={styles.subtitle}>
        {t("errorSubtitle")}
      </p>
      <div style={{ display: "flex", gap: "1rem", marginTop: "1.5rem" }}>
        <button
          onClick={() => reset()}
          style={{
            background: "var(--accent-link)",
            color: "#fff",
            padding: "0.5rem 1rem",
            borderRadius: "0.5rem",
            border: "none",
            cursor: "pointer",
          }}
        >
          {t("tryAgain")}
        </button>
        <Link href="/dashboard" className={styles.homeLink}>
          <Home size={18} />
          {t("backToHome")}
        </Link>
      </div>
    </div>
  );
}
