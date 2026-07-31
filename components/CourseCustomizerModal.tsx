"use client";

import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  X, Check, 
  BookOpen, Book, PenTool, Code, Terminal, Cpu, Database, 
  Globe, Compass, Beaker, Atom, Calculator, FunctionSquare, 
  Activity, HeartPulse, Palette, Music, Briefcase, Target, FolderOpen
} from "lucide-react";
import styles from "./CourseCustomizerModal.module.css";
import { saveCourseSettings } from "@/lib/actions";
import { useTranslations } from "next-intl";

interface CourseCustomizerModalProps {
  courseName: string;
  initialColor?: string;
  initialIcon?: string;
  onClose: () => void;
}

const PRESET_COLORS = [
  "#B5D8F0", // Biru Pastel
  "#FCE09B", // Kuning Pastel
  "#C3E6CB", // Hijau Pastel
  "#F5B7B1", // Merah Muda Pastel
  "#D7BDE2", // Ungu Pastel
  "#A9DFBF", // Mint
  "#F9E79F", // Lemon
  "#FAD7A1", // Peach
  "#A3E4D7", // Cyan Pastel
  "#AED6F1", // Sky Blue
  "#D2B4DE", // Lavender
  "#F1948A", // Coral
  "#F4D35E", // Polaris Highlight
  "#2E4374", // Polaris Link
];

export const PRESET_ICONS_MAP: Record<string, React.ElementType> = {
  BookOpen, Book, PenTool, Code, Terminal, Cpu, Database, 
  Globe, Compass, Beaker, Atom, Calculator, FunctionSquare, 
  Activity, HeartPulse, Palette, Music, Briefcase, Target, FolderOpen
};

const PRESET_ICONS = Object.keys(PRESET_ICONS_MAP);

export default function CourseCustomizerModal({ courseName, initialColor, initialIcon, onClose }: CourseCustomizerModalProps) {
  const t = useTranslations("common");
  const tActions = useTranslations("actions");
  
  const [selectedColor, setSelectedColor] = useState(initialColor || PRESET_COLORS[0]);
  const [selectedIcon, setSelectedIcon] = useState(initialIcon || "FolderOpen");
  const [isSaving, setIsSaving] = useState(false);
  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      
      if (e.key === "Tab" && modalRef.current) {
        const focusableElements = modalRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        const firstElement = focusableElements[0];
        const lastElement = focusableElements[focusableElements.length - 1];

        if (e.shiftKey) {
          if (document.activeElement === firstElement) {
            e.preventDefault();
            lastElement?.focus();
          }
        } else {
          if (document.activeElement === lastElement) {
            e.preventDefault();
            firstElement?.focus();
          }
        }
      }
    };
    
    document.addEventListener("keydown", handleKeyDown);
    document.body.style.overflow = "hidden";
    
    setTimeout(() => {
      const firstElement = modalRef.current?.querySelector<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      firstElement?.focus();
    }, 100);
    
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "auto";
    };
  }, [onClose]);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await saveCourseSettings(courseName, selectedColor, selectedIcon);
      onClose();
    } catch (err) {
      console.error(err);
      setIsSaving(false);
    }
  };

  return (
    <AnimatePresence>
      <div className={styles.overlay}>
        <motion.div
          ref={modalRef}
          className={styles.modal}
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
        >
          <div className={styles.header}>
            <h3 className={styles.title}>
              {tActions("customizeTitle")} <span className={styles.courseHighlight}>{courseName}</span>
            </h3>
            <button className={styles.closeButton} onClick={onClose} aria-label={t("close")}>
              <X size={20} />
            </button>
          </div>

          <div className={styles.body}>
            <div className={styles.section}>
              <h4 className={styles.sectionTitle}>{tActions("chooseColor")}</h4>
              <div className={styles.colorGrid}>
                {PRESET_COLORS.map(color => (
                  <button
                    key={color}
                    className={`${styles.colorSwatch} ${selectedColor === color ? styles.selectedColor : ""}`}
                    style={{ backgroundColor: color }}
                    onClick={() => setSelectedColor(color)}
                    title={color}
                  >
                    {selectedColor === color && <Check size={16} className={styles.checkIcon} color="rgba(0,0,0,0.5)" />}
                  </button>
                ))}
              </div>
            </div>

            <div className={styles.section}>
              <h4 className={styles.sectionTitle}>{tActions("chooseIcon")}</h4>
              <div className={styles.iconGrid}>
                {PRESET_ICONS.map(iconName => {
                  const IconComp = PRESET_ICONS_MAP[iconName];
                  if (!IconComp) return null;
                  
                  return (
                    <button
                      key={iconName}
                      className={`${styles.iconButton} ${selectedIcon === iconName ? styles.selectedIcon : ""}`}
                      onClick={() => setSelectedIcon(iconName)}
                      title={iconName}
                      style={{
                        backgroundColor: selectedIcon === iconName ? selectedColor : "transparent"
                      }}
                    >
                      <IconComp size={24} color={selectedIcon === iconName ? "rgba(0,0,0,0.7)" : "var(--text-primary)"} />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className={styles.footer}>
            <button className={styles.cancelBtn} onClick={onClose} disabled={isSaving}>
              {t("cancel")}
            </button>
            <button className={styles.saveBtn} onClick={handleSave} disabled={isSaving}>
              {isSaving ? t("saving") : t("save")}
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
