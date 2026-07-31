"use client";

import { useState, useMemo } from "react";
import { Link } from "@/i18n/routing";
import { motion, AnimatePresence } from "framer-motion";
import { Search, FileText, ChevronRight, SearchX } from "lucide-react";
import { useTranslations } from "next-intl";
import type { MateriMeta } from "@/lib/content-types";
import styles from "./SearchClient.module.css";

interface SearchClientProps {
  materis: MateriMeta[];
  initialQuery?: string;
}

export default function SearchClient({ materis, initialQuery = "" }: SearchClientProps) {
  const t = useTranslations("search");
  const [query, setQuery] = useState(initialQuery);

  const results = useMemo(() => {
    const q = query.toLowerCase().trim();
    if (!q) return [];

    return materis.filter((m) => {
      const titleMatch = m.title.toLowerCase().includes(q);
      const tagMatch = m.tags.some((t) => t.toLowerCase().includes(q));
      const matkulMatch = m.matkulLabel.toLowerCase().includes(q);
      return titleMatch || tagMatch || matkulMatch;
    });
  }, [query, materis]);

  const showResults = query.trim().length > 0;

  return (
    <motion.div 
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
    >
      <div className={styles.searchInputWrapper}>
        <span className={styles.searchIcon}>
          <Search size={18} />
        </span>
        <input
          type="text"
          className={styles.searchInput}
          placeholder={t("placeholderFull")}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          autoFocus
          id="search-input"
        />
      </div>

      <AnimatePresence mode="wait">
        {showResults ? (
          <motion.div
            key="results"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <p className={styles.resultCount}>
              {t("resultsFound", { count: results.length })}
              {query && t("forQuery", { query })}
            </p>

            {results.length === 0 ? (
              <motion.div 
                className={styles.emptySearch}
                initial={{ scale: 0.95 }}
                animate={{ scale: 1 }}
              >
                <div className={styles.emptyIcon}>
                  <SearchX size={48} />
                </div>
                <h2 className={styles.emptyTitle}>{t("noResultsTitle")}</h2>
                <p className={styles.emptyText}>
                  {t("noResultsHint")}
                </p>
              </motion.div>
            ) : (
              <motion.div 
                className={styles.resultList}
                variants={{
                  hidden: { opacity: 0 },
                  show: { opacity: 1, transition: { staggerChildren: 0.05 } }
                }}
                initial="hidden"
                animate="show"
              >
                {results.map((m) => (
                  <motion.div
                    key={`${m.semester}/${m.matkul}/${m.slug}`}
                    variants={{
                      hidden: { opacity: 0, y: 10 },
                      show: { opacity: 1, y: 0 }
                    }}
                  >
                    <Link
                      href={`/${m.semester}/${m.matkul}/${m.slug}`}
                      className={styles.resultItem}
                    >
                      <div className={styles.resultIcon}>
                        <FileText size={18} />
                      </div>
                      <div className={styles.resultInfo}>
                        <div className={styles.resultTitle}>{m.title}</div>
                        <div className={styles.resultContext}>
                          <span>
                            {m.semesterLabel} · {m.matkulLabel}
                          </span>
                          {m.tags.length > 0 && (
                            <span className={styles.resultTags}>
                              {m.tags.map((tag) => (
                                <span key={tag} className={styles.resultTag}>
                                  {tag}
                                </span>
                              ))}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className={styles.resultArrow}>
                        <ChevronRight size={18} />
                      </div>
                    </Link>
                  </motion.div>
                ))}
              </motion.div>
            )}
          </motion.div>
        ) : (
          <motion.div 
            key="empty"
            className={styles.emptySearch}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
          >
            <div className={styles.emptyIcon}>
              <Search size={48} />
            </div>
            <h2 className={styles.emptyTitle}>{t("title")}</h2>
            <p className={styles.emptyText}>
              {t("searchPrompt", { count: materis.length })}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
