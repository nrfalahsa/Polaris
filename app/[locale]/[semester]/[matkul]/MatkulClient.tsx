"use client";

import { useState } from "react";
import { Link } from "@/i18n/routing";
import { ChevronRight, Calendar, FolderOpen } from "lucide-react";

import type { MateriMeta } from "@/lib/content-types";
import styles from "./MatkulClient.module.css";
import { useTranslations } from "next-intl";

interface MatkulClientProps {
  materis: MateriMeta[];
  semester: string;
  matkul: string;
}

export default function MatkulClient({
  materis,
  semester,
  matkul,
}: MatkulClientProps) {
  const t = useTranslations("matkul");
  const [activeTag, setActiveTag] = useState<string | null>(null);

  // Collect all unique tags
  const allTags = Array.from(
    new Set(materis.flatMap((m) => m.tags))
  ).sort();

  // Filter materis by active tag
  const filtered = activeTag
    ? materis.filter((m) => m.tags.includes(activeTag))
    : materis;

  return (
    <>
      {allTags.length > 0 && (
        <div className={styles.filterBar}>
          <button
            className={`${styles.filterTag} ${!activeTag ? styles.filterTagActive : ""}`}
            onClick={() => setActiveTag(null)}
          >
            {!activeTag && (
              <div className={styles.filterTagActiveBg} />
            )}
            <span className={styles.filterTagText}>{t("filterAll")}</span>
          </button>
          {allTags.map((tag) => (
            <button
              key={tag}
              className={`${styles.filterTag} ${activeTag === tag ? styles.filterTagActive : ""}`}
              onClick={() => setActiveTag(activeTag === tag ? null : tag)}
            >
              {activeTag === tag && (
                <div className={styles.filterTagActiveBg} />
              )}
              <span className={styles.filterTagText}>{tag}</span>
            </button>
          ))}
        </div>
      )}

      {filtered.length === 0 ? (
        <div className={styles.emptyState}>
          <div className={styles.emptyIcon}>
            <FolderOpen size={48} />
          </div>
          <h2 className={styles.emptyTitle}>{t("emptyState.title")}</h2>
          <p className={styles.emptyText}>
            {activeTag
              ? t("emptyState.descWithTag", { tag: activeTag })
              : t("emptyState.desc")}
          </p>
        </div>
      ) : (
        <div className={styles.materiList}>
          {filtered.map((materi, index) => (
            <Link
              key={materi.slug}
              href={`/${semester}/${matkul}/${materi.slug}`}
              className={`${styles.materiItem} animate-fade-in-up`}
              style={{ animationDelay: `${index * 0.05}s` }}
              id={`materi-item-${materi.slug}`}
            >
              <div className={styles.materiNumber}>{index + 1}</div>
              <div className={styles.materiInfo}>
                <div className={styles.materiTitle}>{materi.title}</div>
                <div className={styles.materiMeta}>
                  {materi.created && (
                     <span className={styles.materiDate}>
                       <Calendar size={12} />
                       {materi.created}
                     </span>
                  )}
                  {materi.tags.length > 0 && (
                    <span className={styles.materiTags}>
                      {materi.tags.map((tag) => (
                        <span key={tag} className={styles.tag}>
                          {tag}
                        </span>
                      ))}
                    </span>
                  )}
                </div>
              </div>
              <div className={styles.materiArrow}>
                <ChevronRight size={18} />
              </div>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
