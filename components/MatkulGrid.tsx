"use client";

import { Link } from "@/i18n/routing";
import {
  BookOpen,
  FileText,
  Calculator,
  Code,
  Atom,
  BarChart3,
  Lightbulb,
  Palette,
} from "lucide-react";
import { motion, Variants } from "framer-motion";
import ProgressWrapper from "@/components/ProgressWrapper";
import styles from "@/app/[locale]/[semester]/page.module.css";
import { MatkulInfo } from "@/lib/content-types";
import CourseCustomizerModal, { PRESET_ICONS_MAP } from "@/components/CourseCustomizerModal";
import React, { useState } from "react";
import { useTranslations } from "next-intl";

interface MatkulGridProps {
  matkuls: (MatkulInfo & { materiList: { semester: string; matkul: string; slug: string }[] })[];
  semester: string;
  courseSettings?: Record<string, { color: string; icon: string }>;
}

// Map matkul slugs to icons and color classes
const ICON_MAP: Record<string, { icon: typeof BookOpen; colorClass: string }> = {
  kalkulus: { icon: Calculator, colorClass: styles.iconKalkulus },
  algoritma: { icon: Code, colorClass: styles.iconAlgoritma },
  fisika: { icon: Atom, colorClass: styles.iconFisika },
  statistik: { icon: BarChart3, colorClass: styles.iconStatistik },
  statistika: { icon: BarChart3, colorClass: styles.iconStatistik },
};

function getIconForMatkul(slug: string) {
  // Check partial match
  for (const [key, value] of Object.entries(ICON_MAP)) {
    if (slug.includes(key)) return value;
  }
  return { icon: Lightbulb, colorClass: styles.iconDefault };
}

export default function MatkulGrid({ matkuls, semester, courseSettings = {} }: MatkulGridProps) {
  const [customizingCourse, setCustomizingCourse] = useState<string | null>(null);
  const tMatkul = useTranslations("matkul");
  const tScheduleActions = useTranslations("schedule.actions");

  const containerVariants: Variants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.1 },
    },
  };

  const itemVariants: Variants = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 300, damping: 24 } },
  };

  return (
    <motion.div
      className={styles.grid}
      variants={containerVariants}
      initial="hidden"
      animate="show"
    >
      {matkuls.map((matkul) => {
        const customColor = courseSettings[matkul.label]?.color;
        const customIcon = courseSettings[matkul.label]?.icon;
        
        let IconComp: React.ElementType;
        let colorClass = "";
        let inlineColor = "";

        if (customIcon && PRESET_ICONS_MAP[customIcon]) {
          IconComp = PRESET_ICONS_MAP[customIcon];
        } else {
          const defaultIcon = getIconForMatkul(matkul.slug);
          IconComp = defaultIcon.icon;
          colorClass = defaultIcon.colorClass;
        }

        if (customColor) {
          colorClass = ""; // override default class
          inlineColor = customColor;
        }

        return (
          <motion.div key={matkul.slug} variants={itemVariants} style={{ position: 'relative' }}>
            <button 
              onClick={(e) => {
                e.preventDefault();
                setCustomizingCourse(matkul.label);
              }}
              style={{
                position: 'absolute',
                top: '16px',
                right: '16px',
                zIndex: 10,
                background: 'var(--surface-hover)',
                border: 'none',
                borderRadius: '50%',
                width: '32px',
                height: '32px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                color: 'var(--text-secondary)'
              }}
              aria-label={tScheduleActions("customizeTitle")}
              title={tScheduleActions("customize")}
            >
              <Palette size={16} />
            </button>
            <Link
              href={`/${semester}/${matkul.slug}`}
              className={styles.card}
              id={`matkul-card-${matkul.slug}`}
            >
              <div className={styles.cardHeader}>
                <div 
                  className={`${styles.cardIcon} ${colorClass}`}
                  style={inlineColor ? { backgroundColor: `${inlineColor}20`, color: inlineColor } : {}}
                >
                  <IconComp size={20} />
                </div>
                <div className={styles.cardInfo}>
                  <h3 className={styles.cardTitle}>{matkul.label}</h3>
                  <div className={styles.cardMeta}>
                    <span className={styles.cardMetaItem}>
                      <FileText size={14} />
                      {tMatkul("materiCount", { count: matkul.materiCount })}
                    </span>
                  </div>
                </div>
              </div>
              <div className={styles.badgeArea}>
                <ProgressWrapper
                  materis={matkul.materiList}
                  showLabel={false}
                  showBadge={true}
                  showProgress={false}
                />
              </div>
              <div className={styles.cardProgress}>
                <ProgressWrapper materis={matkul.materiList} showLabel={true} />
              </div>
            </Link>
          </motion.div>
        );
      })}

      {customizingCourse && (
        <CourseCustomizerModal
          courseName={customizingCourse}
          initialColor={courseSettings[customizingCourse]?.color}
          initialIcon={courseSettings[customizingCourse]?.icon}
          onClose={() => setCustomizingCourse(null)}
        />
      )}
    </motion.div>
  );
}
