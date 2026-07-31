"use client";

import { useEffect, useState } from "react";
import { Link } from "@/i18n/routing";
import { motion } from "framer-motion";
import { GraduationCap, BookOpen, FileText, Play, FolderOpen } from "lucide-react";
import ProgressWrapper from "@/components/ProgressWrapper";
import styles from "../page.module.css";
import { SemesterInfo, MateriMeta } from "@/lib/content-types";
import { useTranslations } from "next-intl";
import WelcomeModal from "@/components/WelcomeModal";

interface DashboardClientProps {
  semesters: SemesterInfo[];
  allMateris: MateriMeta[];
  totalMatkul: number;
  totalMateri: number;
  userName: string;
  userId: string;
  courseSettings?: Record<string, { color: string; icon: string }>;
}

interface RecentMateri {
  semester: string;
  matkul: string;
  materi: string;
  title: string;
  matkulLabel: string;
  timestamp: number;
}

export default function DashboardClient({
  semesters,
  allMateris,
  totalMatkul,
  totalMateri,
  userName,
  userId,
}: DashboardClientProps) {
  const t = useTranslations("dashboard");
  const [recent, setRecent] = useState<RecentMateri | null>(null);
  const [mounted, setMounted] = useState(false);
  const [showWelcome, setShowWelcome] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);
    const hasSeenWelcome = localStorage.getItem(`polaris_welcome_${userId}`);
    if (!hasSeenWelcome && semesters.length === 0) {
      setShowWelcome(true);
    }

    const stored = localStorage.getItem(`polaris_recent_${userId}`);
    if (stored) {
      try {
        const parsedRecent = JSON.parse(stored);
        
        // Verifikasi apakah materi ini masih ada di database/list materi
        const exists = allMateris.some(
          (m) => 
            m.slug === parsedRecent.materi && 
            m.matkul === parsedRecent.matkul && 
            String(m.semester) === String(parsedRecent.semester)
        );

        if (exists) {
          setRecent(parsedRecent);
        } else {
          // Jika sudah dihapus, bersihkan dari localStorage
          localStorage.removeItem(`polaris_recent_${userId}`);
        }
      } catch (e) {
        console.error("Failed to parse recent materi", e);
      }
    }
  }, [userId, allMateris, semesters.length]);

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.1 },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 300, damping: 24 } },
  };

  const closeWelcome = () => {
    localStorage.setItem(`polaris_welcome_${userId}`, "true");
    setShowWelcome(false);
  };

  return (
    <>
      <WelcomeModal isOpen={showWelcome} onClose={closeWelcome} />
      <motion.div
        className={styles.hero}
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
      >
        <div className={styles.heroContent}>
          <div className={styles.welcomeBadge}>
            <span className={styles.welcomeIcon}>👋</span>
            <span>{t("greeting", { name: userName.split(" ")[0] })}</span>
          </div>
          <h1 className={styles.title}>
            {t("title1")} <br />
            <span className={styles.titleHighlight}>{t("title2")}</span>
          </h1>
          <p className={styles.heroDescription}>
            {t("subtitle")}
          </p>
        </div>

        <div className={styles.heroStats}>
          <div className={styles.statsRow}>
            <div className={styles.statItem}>
              <div className={styles.statNumber}>{semesters.length}</div>
              <div className={styles.statLabel}>{t("stats.semester")}</div>
            </div>
            <div className={styles.statDivider}></div>
            <div className={styles.statItem}>
              <div className={styles.statNumber}>{totalMatkul}</div>
              <div className={styles.statLabel}>{t("stats.courses")}</div>
            </div>
            <div className={styles.statDivider}></div>
            <div className={styles.statItem}>
              <div className={styles.statNumber}>{totalMateri}</div>
              <div className={styles.statLabel}>{t("stats.materials")}</div>
            </div>
          </div>
        </div>
      </motion.div>

      {mounted && recent && (
        <motion.div
          className={styles.recentSection}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <div className={styles.recentHeader}>
            <h2 className={styles.sectionTitle}>{t("recentTitle")}</h2>
          </div>
          <Link
            href={`/${recent.semester}/${recent.matkul}/${recent.materi}`}
            className={styles.recentCard}
          >
            <div className={styles.recentIconWrapper}>
              <Play size={20} className={styles.recentIcon} />
            </div>
            <div className={styles.recentInfo}>
              <h3 className={styles.recentTitle}>{recent.title}</h3>
              <p className={styles.recentMeta}>{recent.matkulLabel}</p>
            </div>
            <div className={styles.recentAction}>{t("continue")}</div>
          </Link>
        </motion.div>
      )}

      <h2 className={styles.sectionTitle}>{t("semesterSection")}</h2>

      {semesters.length === 0 ? (
        <div className={styles.emptyState} style={{ marginTop: '1rem' }}>
          <div className={styles.emptyIcon}>
            <FolderOpen size={48} />
          </div>
          <h2 className={styles.emptyTitle}>{t("emptyState.title")}</h2>
          <p className={styles.emptyText}>
            {t("emptyState.desc")}
          </p>
          <Link 
            href="/editor" 
            style={{ 
              marginTop: '1.5rem', 
              display: 'inline-block', 
              padding: '0.75rem 1.5rem', 
              backgroundColor: 'var(--primary)', 
              color: 'white', 
              borderRadius: '8px', 
              textDecoration: 'none',
              fontWeight: 500
            }}
          >
            {t("emptyState.button")}
          </Link>
        </div>
      ) : (
        <motion.div
          className={styles.grid}
          variants={containerVariants}
          initial="hidden"
          animate="show"
        >
          {semesters.map((semester) => {
            const semesterMateris = allMateris
              .filter((m) => m.semester === semester.slug)
              .map((m) => ({
                semester: m.semester,
                matkul: m.matkul,
                slug: m.slug,
                isCompleted: m.isCompleted,
              }));

            return (
              <motion.div key={semester.slug} variants={itemVariants}>
                <Link href={`/${semester.slug}`} className={styles.card}>
                  <div className={styles.cardHeader}>
                    <div className={styles.cardIcon}>
                      <GraduationCap size={22} />
                    </div>
                    <div className={styles.cardInfo}>
                      <h3 className={styles.cardTitle}>{semester.label}</h3>
                      <div className={styles.cardMeta}>
                        <span className={styles.cardMetaItem}>
                          <BookOpen size={14} />
                          {t("matkulCount", { count: semester.matkulCount })}
                        </span>
                        <span className={styles.cardMetaItem}>
                          <FileText size={14} />
                          {t("materiCount", { count: semester.materiCount })}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className={styles.cardProgress}>
                    <ProgressWrapper materis={semesterMateris} showLabel={true} />
                  </div>
                </Link>
              </motion.div>
            );
          })}
        </motion.div>
      )}
    </>
  );
}
