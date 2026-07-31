"use client";

import React, { useState } from "react";
import { Copy, Check, FileText } from "lucide-react";
import styles from "./docs.module.css";
import { useTranslations } from "next-intl";

interface DocsViewerProps {
  content: string;
  filename: string;
}

export default function DocsViewer({ content, filename }: DocsViewerProps) {
  const t = useTranslations("docs");
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy text: ", err);
    }
  };

  return (
    <div className={styles.contentWrapper}>
      <div className={styles.contentHeader}>
        <div className={styles.filename}>
          <FileText size={14} style={{ display: "inline", verticalAlign: "middle", marginRight: "6px" }} />
          {filename}
        </div>
        <button 
          className={`${styles.copyBtn} ${copied ? styles.copied : ""}`}
          onClick={handleCopy}
          title={t("copyPrompt")}
        >
          {copied ? (
            <>
              <Check size={14} /> {t("copied")}
            </>
          ) : (
            <>
              <Copy size={14} /> {t("copyPrompt")}
            </>
          )}
        </button>
      </div>
      <pre className={styles.preBlock}>{content}</pre>
    </div>
  );
}
