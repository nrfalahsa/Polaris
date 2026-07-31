"use client";

import { motion } from "framer-motion";
import styles from "./StatusBadge.module.css";
import { useTranslations } from "next-intl";

type BadgeVariant = "idle" | "active" | "done";

interface StatusBadgeProps {
  done: number;
  total: number;
}

export function getVariant(done: number, total: number): BadgeVariant {
  if (total === 0) return "idle";
  if (done === total) return "done";
  if (done > 0) return "active";
  return "idle";
}

export function getLabel(done: number, total: number, t: (key: string) => string): string {
  if (total === 0) return t("empty");
  if (done === total) return t("done");
  if (done > 0) return t("active");
  return t("idle");
}

export default function StatusBadge({ done, total }: StatusBadgeProps) {
  const t = useTranslations("progress");
  const variant = getVariant(done, total);
  const label = getLabel(done, total, t);

  return (
    <motion.span
      className={`${styles.badge} ${styles[variant]}`}
      key={variant}
      initial={{ scale: 0.9, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: "spring", stiffness: 400, damping: 17 }}
    >
      {label}
    </motion.span>
  );
}
