"use client";

import { useState, useCallback } from "react";
import { useRouter } from "@/i18n/routing";
import { Edit } from "lucide-react";
import { updateCourseName } from "@/lib/actions";
import Modal from "./Modal";
import styles from "./ActionButtons.module.css";
import { useTranslations } from "next-intl";

export default function EditCourseButton({ semester, course, courseLabel }: { semester: number, course: string, courseLabel: string }) {
  const router = useRouter();
  const t = useTranslations("actions");
  const tCommon = useTranslations("common");
  const [isEditing, setIsEditing] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newName, setNewName] = useState(courseLabel);
  const [error, setError] = useState("");

  const handleEdit = async () => {
    if (!newName.trim() || newName === courseLabel) return;
    setIsEditing(true);
    setError("");
    try {
      const res = await updateCourseName(semester, course, newName.trim());
      if (res.success) {
        setIsModalOpen(false);
        setIsEditing(false);
        router.push(`/semester-${semester}/${res.newCourseSlug}`);
      } else {
        setError(t("errorEditCourse"));
        setIsEditing(false);
      }
    } catch (err) {
      console.error(err);
      setError(t("errorEditCourse"));
      setIsEditing(false);
    }
  };

  const handleClose = useCallback(() => {
    setIsModalOpen(false);
    setError("");
  }, []);

  return (
    <>
      <button
        onClick={() => {
          setNewName(courseLabel);
          setError("");
          setIsModalOpen(true);
        }}
        disabled={isEditing}
        className={styles.btnEdit}
      >
        <Edit size={14} />
        {isEditing ? tCommon("saving") : t("edit")}
      </button>

      <Modal isOpen={isModalOpen} onClose={handleClose} title={t("editCourseTitle")}>
        <div className={styles.modalBody}>
          <p className={styles.modalText}>
            {t("editCourseDesc")}
          </p>
          <input
            type="text"
            value={newName}
            onChange={(e) => { setNewName(e.target.value); setError(""); }}
            placeholder={t("editCoursePlaceholder")}
            autoFocus
            className={styles.modalInput}
          />
          {error && <p className={styles.errorMsg}>{error}</p>}
          <div className={styles.modalActions}>
            <button onClick={handleClose} className={styles.modalBtnCancel}>
              {tCommon("cancel")}
            </button>
            <button
              onClick={handleEdit}
              disabled={!newName.trim() || newName === courseLabel || isEditing}
              className={styles.modalBtnConfirm}
            >
              {isEditing ? tCommon("saving") : t("editCourseSave")}
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
}
