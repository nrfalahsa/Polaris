"use client";

import { motion, AnimatePresence } from "framer-motion";
import { X, BookOpen, Calendar, CheckSquare } from "lucide-react";
import styles from "@/app/[locale]/page.module.css";
import { useTranslations } from "next-intl";

interface WelcomeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function WelcomeModal({ isOpen, onClose }: WelcomeModalProps) {
  const t = useTranslations("dashboard.welcomeModal");

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            className={styles.overlay}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            style={{
              position: "fixed",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: "rgba(0, 0, 0, 0.6)",
              backdropFilter: "blur(4px)",
              zIndex: 999,
            }}
          />
          <motion.div
            className={styles.modal}
            initial={{ opacity: 0, scale: 0.9, x: "-50%", y: "-45%" }}
            animate={{ opacity: 1, scale: 1, x: "-50%", y: "-50%" }}
            exit={{ opacity: 0, scale: 0.9, x: "-50%", y: "-45%" }}
            style={{
              position: "fixed",
              top: "50%",
              left: "50%",
              backgroundColor: "var(--surface)",
              padding: "32px",
              borderRadius: "24px",
              boxShadow: "0 24px 48px rgba(0,0,0,0.2)",
              zIndex: 1000,
              width: "90%",
              maxWidth: "480px",
              border: "1px solid var(--border)",
            }}
          >
            <button
              onClick={onClose}
              style={{
                position: "absolute",
                top: "20px",
                right: "20px",
                background: "transparent",
                border: "none",
                cursor: "pointer",
                color: "var(--text-secondary)",
              }}
            >
              <X size={20} />
            </button>
            <div style={{ textAlign: "center", marginBottom: "24px" }}>
              <div
                style={{
                  width: "64px",
                  height: "64px",
                  background: "var(--accent-highlight)",
                  borderRadius: "50%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  margin: "0 auto 16px",
                  color: "var(--accent-link)",
                }}
              >
                <BookOpen size={32} />
              </div>
              <h2 style={{ fontSize: "1.5rem", marginBottom: "8px", color: "var(--text-primary)" }}>
                {t("title")}
              </h2>
              <p style={{ color: "var(--text-secondary)", lineHeight: 1.5 }}>
                {t("desc")}
              </p>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "12px", marginBottom: "24px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "12px", padding: "12px", background: "var(--background)", borderRadius: "12px", border: "1px solid var(--border)" }}>
                <Calendar size={20} style={{ color: "var(--primary)" }} />
                <span style={{ fontSize: "0.95rem", color: "var(--text-primary)" }}>{t("featureSchedule")}</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "12px", padding: "12px", background: "var(--background)", borderRadius: "12px", border: "1px solid var(--border)" }}>
                <CheckSquare size={20} style={{ color: "var(--primary)" }} />
                <span style={{ fontSize: "0.95rem", color: "var(--text-primary)" }}>{t("featureTasks")}</span>
              </div>
            </div>

            <button
              onClick={onClose}
              style={{
                width: "100%",
                padding: "14px",
                background: "var(--accent-link)",
                color: "white",
                border: "none",
                borderRadius: "12px",
                fontWeight: 600,
                fontSize: "1rem",
                cursor: "pointer",
              }}
            >
              {t("button")}
            </button>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
