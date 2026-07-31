"use client";

import { useState, useTransition } from "react";
import { Check, Loader2 } from "lucide-react";
import styles from "./StudiedCheckbox.module.css";
import { toggleMaterialProgress } from "@/lib/actions";
import { useTranslations } from "next-intl";

interface StudiedCheckboxProps {
  materialId: string;
  initialCompleted: boolean;
  onToggle?: (done: boolean) => void;
}

export default function StudiedCheckbox({
  materialId,
  initialCompleted,
  onToggle,
}: StudiedCheckboxProps) {
  const t = useTranslations("materi");
  const [checked, setChecked] = useState(initialCompleted);
  const [isPending, startTransition] = useTransition();

  const handleToggle = () => {
    const newValue = !checked;
    setChecked(newValue); // Optimistic update
    onToggle?.(newValue);

    startTransition(async () => {
      try {
        await toggleMaterialProgress(materialId, newValue);
      } catch (error) {
        // Revert on error
        setChecked(!newValue);
        onToggle?.(!newValue);
        console.error("Failed to update progress:", error);
      }
    });
  };

  return (
    <button
      type="button"
      className={`${styles.checkbox} ${checked ? styles.checked : ""} ${isPending ? styles.pending : ""}`}
      onClick={handleToggle}
      aria-pressed={checked}
      disabled={isPending}
      id="studied-checkbox"
    >
      <span className={styles.checkIcon}>
        {isPending ? <Loader2 size={14} className={styles.spinner} /> : (checked && <Check size={14} />)}
      </span>
      <span className={styles.label}>
        {checked ? t("studied") : t("markStudied")}
      </span>
    </button>
  );
}
