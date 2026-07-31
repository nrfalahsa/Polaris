"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "@/i18n/routing";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, FileText, Search, X } from "lucide-react";
import type { MateriMeta } from "@/lib/content-types";
import styles from "./SearchOverlay.module.css";
import { useTranslations } from "next-intl";

interface SearchOverlayProps {
  isOpen: boolean;
  materis: MateriMeta[];
  onClose: () => void;
}

export default function SearchOverlay({ isOpen, materis, onClose }: SearchOverlayProps) {
  const t = useTranslations("search");
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.setTimeout(() => inputRef.current?.focus(), 50);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  const results = useMemo(() => {
    const q = query.toLowerCase().trim();
    if (!q) return materis.slice(0, 6);

    return materis
      .filter((m) => {
        const titleMatch = m.title.toLowerCase().includes(q);
        const tagMatch = m.tags.some((t) => t.toLowerCase().includes(q));
        const matkulMatch = m.matkulLabel.toLowerCase().includes(q);
        const semesterMatch = m.semesterLabel.toLowerCase().includes(q);
        return titleMatch || tagMatch || matkulMatch || semesterMatch;
      })
      .slice(0, 8);
  }, [query, materis]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className={styles.overlay}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onMouseDown={onClose}
        >
          <motion.div
            className={styles.panel}
            initial={{ opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.18 }}
            onMouseDown={(event) => event.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label={t("ariaLabel")}
          >
            <div className={styles.searchBox}>
              <Search size={20} className={styles.searchIcon} />
              <input
                ref={inputRef}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t("placeholder")}
                className={styles.input}
              />
              <button className={styles.closeButton} onClick={onClose} aria-label={t("close")}>
                <X size={18} />
              </button>
            </div>

            <div className={styles.results}>
              {results.length > 0 ? (
                results.map((item) => (
                  <Link
                    key={`${item.semester}/${item.matkul}/${item.slug}`}
                    href={`/${item.semester}/${item.matkul}/${item.slug}`}
                    className={styles.resultItem}
                    onClick={onClose}
                  >
                    <span className={styles.resultIcon}>
                      <FileText size={18} />
                    </span>
                    <span className={styles.resultBody}>
                      <span className={styles.resultTitle}>{item.title}</span>
                      <span className={styles.resultMeta}>
                        {item.semesterLabel} - {item.matkulLabel}
                      </span>
                    </span>
                    <ArrowRight size={16} className={styles.resultArrow} />
                  </Link>
                ))
              ) : (
                <div className={styles.emptyState}>
                  <strong>{t("empty")}</strong>
                  <span>{t("emptyHint")}</span>
                </div>
              )}
            </div>

            <div className={styles.footer}>
              <span>{query ? t("resultCount", { count: results.length }) : t("recent")}</span>
              <Link href={`/search${query.trim() ? `?q=${encodeURIComponent(query.trim())}` : ""}`} onClick={onClose}>
                {t("viewAll")}
              </Link>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
