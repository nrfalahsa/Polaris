import { notFound } from "next/navigation";
import { redirect } from "@/i18n/routing";
import { FolderOpen } from "lucide-react";
import Breadcrumb from "@/components/Breadcrumb";
import MatkulGrid from "@/components/MatkulGrid";
import type { Metadata } from "next";
import styles from "./page.module.css";
import { auth } from "@/auth";
import { getUserMaterials, getCourseSettings } from "@/lib/db/queries";
import { generateSlug } from "@/lib/utils";
import { getTranslations } from "next-intl/server";

export const dynamicParams = true;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ semester: string, locale: string }>;
}): Promise<Metadata> {
  const { semester, locale } = await params;
  const t = await getTranslations({ locale, namespace: "dashboard.stats" });
  const label = semester
    .replace(/-/g, " ")
    .replace("semester", t("semester"))
    .replace(/\b\w/g, (c) => c.toUpperCase());
  return {
    title: label,
  };
}

export default async function SemesterPage({
  params,
}: {
  params: Promise<{ semester: string, locale: string }>;
}) {
  const { semester, locale } = await params;
  const session = await auth();
  if (!session?.user?.id) notFound();

  const t = await getTranslations({ locale, namespace: "semester" });
  const tDashboard = await getTranslations({ locale, namespace: "dashboard" });

  const semesterNumber = parseInt(semester.split('-')[1]);
  if (isNaN(semesterNumber)) notFound();

  const materials = await getUserMaterials(session.user.id, semesterNumber);

  if (materials.length === 0) {
    redirect({ href: "/dashboard", locale });
  }

  const semesterLabel = semester
    .replace(/-/g, " ")
    .replace("semester", tDashboard("stats.semester"))
    .replace(/\b\w/g, (c) => c.toUpperCase());

  const matkulMap = new Map<string, { slug: string, label: string, materiCount: number, materiList: { semester: string, matkul: string, slug: string }[], semester: string, semesterLabel: string }>();

  materials.forEach(m => {
    if (!matkulMap.has(m.course)) {
      matkulMap.set(m.course, {
        slug: generateSlug(m.course),
        label: m.course.includes('-') && m.course === m.course.toLowerCase() 
          ? m.course.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
          : m.course,
        materiCount: 0,
        materiList: [],
        semester: semester,
        semesterLabel: semesterLabel,
      });
    }
    const matkul = matkulMap.get(m.course)!;
    matkul.materiCount++;
    matkul.materiList.push({
      semester: `semester-${m.semester}`,
      matkul: generateSlug(m.course),
      slug: m.slug,
    });
  });

  const matkuls = Array.from(matkulMap.values());

  const settingsRaw = await getCourseSettings(session.user.id);
  const courseSettings: Record<string, { color: string; icon: string }> = {};
  for (const s of settingsRaw) {
    courseSettings[s.courseName] = { color: s.color, icon: s.icon };
  }

  return (
    <div className="container">
      <div className={styles.page}>
        <Breadcrumb
          items={[
            { label: "Dashboard", href: "/dashboard" },
            { label: semesterLabel },
          ]}
        />

        <div className={styles.header}>
          <h1 className={styles.title}>{semesterLabel}</h1>
          <p className={styles.subtitle}>
            {tDashboard("matkulCount", { count: matkuls.length })}
          </p>
        </div>

        {matkuls.length === 0 ? (
          <div className={styles.emptyState}>
            <div className={styles.emptyIcon}>
              <FolderOpen size={48} />
            </div>
            <h2 className={styles.emptyTitle}>{t("emptyState.title")}</h2>
            <p className={styles.emptyText}>
              {t("emptyState.desc")}
            </p>
          </div>
        ) : (
          <MatkulGrid
            semester={semester}
            matkuls={matkuls}
            courseSettings={courseSettings}
          />
        )}
      </div>
    </div>
  );
}
