"use client";

import { useState, useCallback } from "react";
import { useRouter } from "@/i18n/routing";
import { Trash2 } from "lucide-react";
import { deleteCourse } from "@/lib/actions";
import Modal from "./Modal";
import styles from "./ActionButtons.module.css";
import { useTranslations } from "next-intl";

export default function DeleteCourseButton({ semester, course, courseLabel, materiCount }: { semester: number, course: string, courseLabel: string, materiCount: number }) {
  const router = useRouter();
  const t = useTranslations("actions");
  const tCommon = useTranslations("common");
  const [isDeleting, setIsDeleting] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [error, setError] = useState("");

  const handleDelete = async () => {
    if (confirmText !== courseLabel) return;
    setIsDeleting(true);
    setError("");
    try {
      await deleteCourse(semester, course);
      router.push(`/semester-${semester}`);
    } catch (err) {
      console.error(err);
      setError(t("errorDeleteCourse"));
      setIsDeleting(false);
    }
  };

  const handleClose = useCallback(() => {
    setIsModalOpen(false);
    setConfirmText("");
    setError("");
  }, []);

  return (
    <>
      <button
        onClick={() => setIsModalOpen(true)}
        disabled={isDeleting}
        className={styles.btnDelete}
      >
        <Trash2 size={14} />
        {isDeleting ? tCommon("deleting") : t("delete")}
      </button>

      <Modal isOpen={isModalOpen} onClose={handleClose} title={t("deleteCourseTitle")}>
        <div className={styles.modalBody}>
          <p className={styles.modalText}>
            {t.rich("deleteCourseDesc", {
              b: (chunks) => <strong>{chunks}</strong>,
              name: courseLabel,
              count: materiCount,
            })}
          </p>
          <input
            type="text"
            value={confirmText}
            onChange={(e) => { setConfirmText(e.target.value); setError(""); }}
            placeholder={courseLabel}
            className={styles.modalInput}
          />
          {error && <p className={styles.errorMsg}>{error}</p>}
          <div className={styles.modalActions}>
            <button onClick={handleClose} className={styles.modalBtnCancel}>
              {tCommon("cancel")}
            </button>
            <button
              onClick={handleDelete}
              disabled={confirmText !== courseLabel || isDeleting}
              className={styles.modalBtnDanger}
            >
              {isDeleting ? tCommon("deleting") : t("delete")}
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
}
