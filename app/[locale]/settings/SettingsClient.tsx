"use client";

import { useState } from "react";
import { LogOut, Save, AlertTriangle, UserX, ChevronDown, Check } from "lucide-react";
import { signOut, useSession } from "next-auth/react";
import styles from "./page.module.css";
import { updateUserName, deleteAccount } from "@/lib/actions";
import { useTranslations, useLocale } from "next-intl";
import { toast } from "sonner";
import { useRouter, usePathname } from "@/i18n/routing";
import { useTransition } from "react";

interface SettingsClientProps {
  user: {
    id: string;
    name?: string | null;
    email?: string | null;
  };
}

export default function SettingsClient({ user }: SettingsClientProps) {
  const { update } = useSession();
  const t = useTranslations("settings");
  
  const router = useRouter();
  const pathname = usePathname();
  const locale = useLocale();
  const [isPendingLanguage, startTransitionLanguage] = useTransition();

  const [name, setName] = useState(user.name || "");
  const [isSavingName, setIsSavingName] = useState(false);
  const [nameSuccess, setNameSuccess] = useState("");
  const [nameError, setNameError] = useState("");

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState("");
  const [isLangDropdownOpen, setIsLangDropdownOpen] = useState(false);

  const handleUpdateName = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingName(true);
    setNameSuccess("");
    setNameError("");

    try {
      await updateUserName(name);
      await update({ name }); // Perbarui JWT token
      setNameSuccess(t("profile.success"));
      setTimeout(() => setNameSuccess(""), 3000);
    } catch {
      setNameError(t("profile.error"));
    } finally {
      setIsSavingName(false);
    }
  };

  const handleDeleteAccount = async () => {
    setIsDeleting(true);
    try {
      await deleteAccount();
      await signOut({ callbackUrl: "/" });
    } catch {
      setIsDeleting(false);
      setShowDeleteModal(false);
      setDeleteConfirm("");
      toast.error(t("modal.error"));
    }
  };

  const handleLanguageChange = (nextLocale: string) => {
    if (nextLocale === locale) return;
    startTransitionLanguage(() => {
      router.replace(pathname, { locale: nextLocale });
    });
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1 className={styles.title}>{t("title")}</h1>
        <p className={styles.subtitle}>{t("subtitle")}</p>
      </div>

      <div className={styles.section}>
        <h2 className={styles.sectionTitle}>{t("profile.title")}</h2>
        <form onSubmit={handleUpdateName}>
          <div className={styles.formGroup}>
            <label htmlFor="email" className={styles.label}>{t("profile.emailLabel")}</label>
            <input 
              type="email" 
              id="email" 
              className={styles.input} 
              value={user.email || ""} 
              disabled 
              title={t("profile.emailTitle")}
            />
          </div>
          <div className={styles.formGroup}>
            <label htmlFor="name" className={styles.label}>{t("profile.nameLabel")}</label>
            <input 
              type="text" 
              id="name" 
              className={styles.input} 
              value={name} 
              onChange={(e) => setName(e.target.value)} 
              placeholder={t("profile.namePlaceholder")}
              required
            />
          </div>
          
          <button 
            type="submit" 
            className={`${styles.button} ${styles.primaryButton}`}
            disabled={isSavingName || name === user.name}
          >
            <Save size={18} />
            {isSavingName ? t("profile.saving") : t("profile.saveBtn")}
          </button>

          {nameSuccess && <p className={styles.successMessage}>{nameSuccess}</p>}
          {nameError && <p className={styles.errorMessage}>{nameError}</p>}
        </form>
      </div>

      <div className={styles.section}>
        <h2 className={styles.sectionTitle}>{t("language.title")}</h2>
        <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '16px' }}>
          {t("language.desc")}
        </p>
        <div className={styles.formGroup}>
          <label className={styles.label}>{t("language.label")}</label>
          <div className={styles.customSelectContainer}>
            <div 
              className={`${styles.input} ${styles.customSelectTrigger}`}
              onClick={() => !isPendingLanguage && setIsLangDropdownOpen(!isLangDropdownOpen)}
              style={{ opacity: isPendingLanguage ? 0.5 : 1 }}
            >
              <span>{locale === 'en' ? t("language.en") : t("language.id")}</span>
              <ChevronDown size={16} />
            </div>
            
            {isLangDropdownOpen && (
              <>
                <div className={styles.selectOverlay} onClick={() => setIsLangDropdownOpen(false)} />
                <div className={styles.customSelectDropdown}>
                  <div 
                    className={`${styles.customSelectOption} ${locale === 'en' ? styles.activeOption : ''}`}
                    onClick={() => {
                      handleLanguageChange('en');
                      setIsLangDropdownOpen(false);
                    }}
                  >
                    {t("language.en")}
                    {locale === 'en' && <Check size={16} />}
                  </div>
                  <div 
                    className={`${styles.customSelectOption} ${locale === 'id' ? styles.activeOption : ''}`}
                    onClick={() => {
                      handleLanguageChange('id');
                      setIsLangDropdownOpen(false);
                    }}
                  >
                    {t("language.id")}
                    {locale === 'id' && <Check size={16} />}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      <div className={`${styles.section} ${styles.dangerSection}`}>
        <h2 className={styles.sectionTitle}>{t("dangerZone.title")}</h2>
        <p className={styles.dangerText}>
          {t("dangerZone.desc")}
        </p>
        
        <div className={styles.logoutSection}>
          <div>
            <h3 style={{ fontSize: '1rem', margin: '0 0 4px 0', color: 'var(--text-primary)' }}>{t("dangerZone.deleteTitle")}</h3>
            <p style={{ fontSize: '0.9rem', margin: 0, color: 'var(--text-secondary)' }}>
              {t("dangerZone.deleteDesc")}
            </p>
          </div>
          <button 
            onClick={() => {
              setShowDeleteModal(true);
              setDeleteConfirm("");
            }}
            className={`${styles.button} ${styles.dangerButton}`}
          >
            <UserX size={18} />
            {t("dangerZone.deleteBtn")}
          </button>
        </div>
      </div>

      <div className={styles.section}>
        <div className={styles.logoutSection}>
          <div>
            <h2 className={styles.sectionTitle} style={{ margin: 0 }}>{t("logout.title")}</h2>
            <p style={{ fontSize: '0.9rem', margin: '4px 0 0 0', color: 'var(--text-secondary)' }}>
              {t("logout.desc")}
            </p>
          </div>
          <button 
            onClick={() => signOut({ callbackUrl: "/" })}
            className={`${styles.button} ${styles.logoutButton}`}
          >
            <LogOut size={18} />
            {t("logout.btn")}
          </button>
        </div>
      </div>

      {showDeleteModal && (
        <div className={styles.modalOverlay} onClick={() => setShowDeleteModal(false)}>
          <div className={styles.modalContent} onClick={e => e.stopPropagation()}>
            <h3 className={styles.modalTitle} style={{ color: 'rgb(239, 68, 68)', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <AlertTriangle size={24} />
              {t("modal.title")}
            </h3>
            <p className={styles.modalDesc}>
              {t("modal.desc1")}
              <br/><br/>
              <strong>{t("modal.desc2")}</strong>
            </p>

            <div className={styles.formGroup} style={{ marginBottom: '24px' }}>
              <label htmlFor="delete-confirm" className={styles.label}>
                {t.rich("modal.label", {
                  email: user.email || "",
                  strong: (chunks) => <strong>{chunks}</strong>
                })}
              </label>
              <input
                id="delete-confirm"
                type="text"
                className={styles.input}
                value={deleteConfirm}
                onChange={(e) => setDeleteConfirm(e.target.value)}
                placeholder={user.email || ""}
                autoComplete="off"
              />
            </div>

            <div className={styles.modalActions}>
              <button 
                className={styles.btnCancel} 
                onClick={() => {
                  setShowDeleteModal(false);
                  setDeleteConfirm("");
                }}
                disabled={isDeleting}
              >
                {t("modal.cancel")}
              </button>
              <button
                className={styles.btnConfirmDanger}
                onClick={handleDeleteAccount}
                disabled={isDeleting || deleteConfirm !== user.email}
                style={{ opacity: (isDeleting || deleteConfirm !== user.email) ? 0.5 : 1, cursor: (isDeleting || deleteConfirm !== user.email) ? "not-allowed" : "pointer" }}
              >
                <UserX size={18} />
                {isDeleting ? t("modal.deleting") : t("modal.confirmBtn")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
