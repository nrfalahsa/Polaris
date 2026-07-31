"use client";

import { motion } from "framer-motion";
import styles from "./ProgressBar.module.css";
import { useTranslations } from "next-intl";

interface ProgressBarProps {
  done: number;
  total: number;
  showLabel?: boolean;
}

export default function ProgressBar({
  done,
  total,
  showLabel = true,
}: ProgressBarProps) {
  const t = useTranslations("progress");
  const percentage = total > 0 ? Math.round((done / total) * 100) : 0;
  const isComplete = percentage === 100 && total > 0;

  return (
    <div className={styles.progressContainer}>
      {showLabel && (
        <div className={styles.progressLabel}>
          <span>{t("label")}</span>
          <span>
            {t("text", { done, total, percentage })}
          </span>
        </div>
      )}
      <div className={styles.progressTrack} role="progressbar" aria-valuenow={percentage} aria-valuemin={0} aria-valuemax={100}>
        <motion.div
          className={`${styles.progressFill} ${isComplete ? styles.progressFillComplete : ""}`}
          initial={{ width: 0 }}
          animate={{ width: `${percentage}%` }}
          transition={{ duration: 0.8, ease: "easeOut" }}
        />
      </div>
    </div>
  );
}
