import { notFound } from "next/navigation";
import { redirect } from "@/i18n/routing";
import Breadcrumb from "@/components/Breadcrumb";
import ProgressWrapper from "@/components/ProgressWrapper";
import MatkulClient from "./MatkulClient";
import DeleteCourseButton from "@/components/DeleteCourseButton";
import EditCourseButton from "@/components/EditCourseButton";
import type { Metadata } from "next";
import styles from "./page.module.css";
import { auth } from "@/auth";
import { getUserMaterials } from "@/lib/db/queries";
import { generateSlug } from "@/lib/utils";
import { getTranslations } from "next-intl/server";

export const dynamicParams = true;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ semester: string; matkul: string; locale: string }>;
}): Promise<Metadata> {
  const { semester, matkul, locale } = await params;
  const tStats = await getTranslations({ locale, namespace: "dashboard.stats" });
  const label = matkul
    .replace(/-/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
  const semLabel = semester
    .replace(/-/g, " ")
    .replace("semester", tStats("semester"))
    .replace(/\b\w/g, (c) => c.toUpperCase());
  return {
    title: `${label} — ${semLabel}`,
  };
}

export default async function MatkulPage({
  params,
}: {
  params: Promise<{ semester: string; matkul: string; locale: string }>;
}) {
  const { semester, matkul, locale } = await params;
  const session = await auth();
  if (!session?.user?.id) notFound();

  const t = await getTranslations({ locale, namespace: "matkul" });
  const tDashboard = await getTranslations({ locale, namespace: "dashboard" });

  const semesterNumber = parseInt(semester.split('-')[1]);
  if (isNaN(semesterNumber)) notFound();

  const dbMaterials = await getUserMaterials(session.user.id, semesterNumber);
  const courseMateris = dbMaterials.filter(m => m.course === matkul || generateSlug(m.course) === matkul).sort((a, b) => (a.createdAt?.getTime() || 0) - (b.createdAt?.getTime() || 0));

  if (courseMateris.length === 0) {
    redirect({ href: `/${semester}`, locale });
  }

  const semesterLabel = semester
    .replace(/-/g, " ")
    .replace("semester", tDashboard("stats.semester"))
    .replace(/\b\w/g, (c) => c.toUpperCase());
  const actualCourse = courseMateris[0]?.course || matkul;
  const matkulLabel = actualCourse.includes('-') && actualCourse === actualCourse.toLowerCase() 
    ? actualCourse.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
    : actualCourse;

  const materis = courseMateris.map(m => ({
    title: m.title,
    slug: m.slug,
    tags: m.tags ? m.tags.split(',').map(t => t.trim()) : [],
    created: m.createdAt?.toLocaleDateString(locale === "id" ? "id-ID" : "en-US", { year: "numeric", month: "long", day: "numeric" }) || "",
    filePath: "",
    semester: `semester-${m.semester}`,
    semesterLabel,
    matkul: generateSlug(m.course),
    matkulLabel: m.course.includes('-') && m.course === m.course.toLowerCase() ? m.course.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()) : m.course,
    isCompleted: m.isCompleted || false,
  }));

  const progressItems = materis.map((m) => ({
    semester: m.semester,
    matkul: m.matkul,
    slug: m.slug,
    isCompleted: m.isCompleted,
  }));

  return (
    <div className="container">
      <div className={styles.page}>
        <Breadcrumb
          items={[
            { label: "Dashboard", href: "/dashboard" },
            { label: semesterLabel, href: `/${semester}` },
            { label: matkulLabel },
          ]}
        />

        <div className={styles.header}>
          <div className={styles.titleRow}>
            <h1 className={styles.title}>{matkulLabel}</h1>
            <div style={{ display: 'flex', gap: '8px' }}>
              <EditCourseButton semester={semesterNumber} course={actualCourse} courseLabel={matkulLabel} />
              <DeleteCourseButton semester={semesterNumber} course={actualCourse} courseLabel={matkulLabel} materiCount={courseMateris.length} />
            </div>
          </div>
          <p className={styles.subtitle} style={{ marginTop: '8px' }}>
            {t("materiCount", { count: materis.length })} · {semesterLabel}
          </p>
          <div className={styles.progressArea}>
            <ProgressWrapper materis={progressItems} showLabel={true} />
          </div>
        </div>

        <MatkulClient
          materis={materis}
          semester={semester}
          matkul={matkul}
        />
      </div>
    </div>
  );
}
