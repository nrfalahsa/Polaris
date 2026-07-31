"use client";

import { useState } from "react";
import { useRouter } from "@/i18n/routing";
import { Trash2, Edit } from "lucide-react";
import { deleteMaterial } from "@/lib/actions";
import Modal from "./Modal";
import styles from "./ActionButtons.module.css";
import { useTranslations } from "next-intl";
import { generateSlug } from "@/lib/utils";

export default function MateriActions({ materialId, semester, course, title }: { materialId: string, semester: number, course: string, title: string }) {
  const router = useRouter();
  const t = useTranslations("actions");
  const tCommon = useTranslations("common");
  const [isDeleting, setIsDeleting] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [error, setError] = useState("");

  const handleDelete = async () => {
    if (confirmText !== title) return;
    setIsDeleting(true);
    setError("");
    try {
      await deleteMaterial(materialId);
      router.push(`/semester-${semester}/${generateSlug(course)}`);
    } catch (err) {
      console.error(err);
      setError(t("errorDeleteMateri"));
      setIsDeleting(false);
    }
  };

  const handleEdit = () => {
    router.push(`/editor/edit/${materialId}`);
  };

  const handleClose = () => {
    setIsModalOpen(false);
    setConfirmText("");
    setError("");
  };

  return (
    <>
      <div style={{ display: "flex", gap: "8px" }}>
        <button onClick={handleEdit} className={styles.btnEdit}>
          <Edit size={14} />
          {t("edit")}
        </button>
        <button
          onClick={() => setIsModalOpen(true)}
          disabled={isDeleting}
          className={styles.btnDelete}
        >
          <Trash2 size={14} />
          {isDeleting ? tCommon("deleting") : t("delete")}
        </button>
      </div>

      <Modal isOpen={isModalOpen} onClose={handleClose} title={t("deleteMateriTitle")}>
        <div className={styles.modalBody}>
          <p className={styles.modalText}>
            {t.rich("deleteMateriDesc", {
              b: (chunks) => <strong>{chunks}</strong>,
              name: title,
            })}
          </p>
          <input
            type="text"
            value={confirmText}
            onChange={(e) => { setConfirmText(e.target.value); setError(""); }}
            placeholder={title}
            className={styles.modalInput}
          />
          {error && <p className={styles.errorMsg}>{error}</p>}
          <div className={styles.modalActions}>
            <button onClick={handleClose} className={styles.modalBtnCancel}>
              {tCommon("cancel")}
            </button>
            <button
              onClick={handleDelete}
              disabled={confirmText !== title || isDeleting}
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
