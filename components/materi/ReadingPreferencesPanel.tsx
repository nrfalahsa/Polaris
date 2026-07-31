"use client";

import { Type, Settings2, MessageSquare, Moon } from "lucide-react";
import styles from "../MateriRenderer.module.css";
import { useTranslations } from "next-intl";

export type FontSize = "normal" | "large" | "xlarge";

interface ReadingPreferencesPanelProps {
  isOpen: boolean;
  onToggle: () => void;
  fontSize: FontSize;
  onFontSizeChange: (size: FontSize) => void;
  showMarginNotes: boolean;
  onShowMarginNotesChange: (show: boolean) => void;
  forceDarkMode: boolean;
  onForceDarkModeChange: (force: boolean) => void;
}

/**
 * Toggleable panel that lets the reader adjust font size, whether margin
 * notes are shown, and whether polaris-viz iframes are forced into dark
 * mode regardless of the app's own theme. Extracted out of
 * `MateriRenderer.tsx` (previously ~2000 lines) since this block is purely
 * presentational and only needs the current values + setters as props.
 */
export default function ReadingPreferencesPanel({
  isOpen,
  onToggle,
  fontSize,
  onFontSizeChange,
  showMarginNotes,
  onShowMarginNotesChange,
  forceDarkMode,
  onForceDarkModeChange,
}: ReadingPreferencesPanelProps) {
  const t = useTranslations("renderer");

  return (
    <div className={styles.preferencesToggle}>
      <button className={styles.prefButton} onClick={onToggle}>
        <Settings2 size={16} /> {t("readingSettings")}
      </button>

      {isOpen && (
        <div className={styles.prefPanel}>
          <div className={styles.prefRow}>
            <Type size={16} /> {t("textSize")}
            <div className={styles.prefOptions}>
              <button
                className={`${styles.prefOption} ${fontSize === "normal" ? styles.activePref : ""}`}
                onClick={() => onFontSizeChange("normal")}
              >
                A
              </button>
              <button
                className={`${styles.prefOption} ${fontSize === "large" ? styles.activePref : ""}`}
                onClick={() => onFontSizeChange("large")}
                style={{ fontSize: "1.1rem" }}
              >
                A
              </button>
              <button
                className={`${styles.prefOption} ${fontSize === "xlarge" ? styles.activePref : ""}`}
                onClick={() => onFontSizeChange("xlarge")}
                style={{ fontSize: "1.25rem" }}
              >
                A
              </button>
            </div>
          </div>
          <div className={styles.prefRow}>
            <MessageSquare size={16} /> {t("marginNotes")}
            <div className={styles.prefOptions}>
              <button
                className={`${styles.prefOption} ${showMarginNotes ? styles.activePref : ""}`}
                onClick={() => onShowMarginNotesChange(true)}
                style={{ width: "auto", padding: "0 8px" }}
              >
                {t("show")}
              </button>
              <button
                className={`${styles.prefOption} ${!showMarginNotes ? styles.activePref : ""}`}
                onClick={() => onShowMarginNotesChange(false)}
                style={{ width: "auto", padding: "0 8px" }}
              >
                {t("hide")}
              </button>
            </div>
          </div>
          <div className={styles.prefRow}>
            <Moon size={16} /> {t("forceDarkMode")}
            <div className={styles.prefOptions}>
              <button
                className={`${styles.prefOption} ${forceDarkMode ? styles.activePref : ""}`}
                onClick={() => onForceDarkModeChange(true)}
                style={{ width: "auto", padding: "0 8px" }}
              >
                {t("show") || "On"}
              </button>
              <button
                className={`${styles.prefOption} ${!forceDarkMode ? styles.activePref : ""}`}
                onClick={() => onForceDarkModeChange(false)}
                style={{ width: "auto", padding: "0 8px" }}
              >
                {t("hide") || "Off"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
