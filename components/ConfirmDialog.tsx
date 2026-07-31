"use client";

import { AlertTriangle, Trash2 } from "lucide-react";
import Modal from "./Modal";
import styles from "./ConfirmDialog.module.css";
import { useTranslations } from "next-intl";

interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  isLoading?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export default function ConfirmDialog({
  isOpen,
  title,
  description,
  confirmLabel,
  isLoading = false,
  onCancel,
  onConfirm,
}: ConfirmDialogProps) {
  const t = useTranslations("common");
  const finalConfirmLabel = confirmLabel || t("delete");
  return (
    <Modal isOpen={isOpen} onClose={onCancel} title={title}>
      <div className={styles.content}>
        <div className={styles.iconWrap}>
          <AlertTriangle size={22} />
        </div>
        <p className={styles.description}>{description}</p>
        <div className={styles.actions}>
          <button
            type="button"
            className={styles.cancelButton}
            onClick={onCancel}
            disabled={isLoading}
          >
            {t("cancel")}
          </button>
          <button
            type="button"
            className={styles.confirmButton}
            onClick={onConfirm}
            disabled={isLoading}
          >
            <Trash2 size={16} />
            {isLoading ? t("deleting") : finalConfirmLabel}
          </button>
        </div>
      </div>
    </Modal>
  );
}
