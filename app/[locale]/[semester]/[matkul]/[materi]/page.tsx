import { notFound } from "next/navigation";
import { Link } from "@/i18n/routing";
import { Calendar, ChevronLeft, ChevronRight, Tag } from "lucide-react";
import Breadcrumb from "@/components/Breadcrumb";
import MateriRenderer from "@/components/MateriRenderer";
import StudiedCheckbox from "@/components/StudiedCheckbox";
import MateriActions from "@/components/MateriActions";
import type { Metadata } from "next";
import styles from "./page.module.css";
import { auth } from "@/auth";
import { getMaterialBySlug, getUserMaterials, getMaterialNotes } from "@/lib/db/queries";
import { generateSlug } from "@/lib/utils";
import { getTranslations } from "next-intl/server";

export const dynamicParams = true;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ semester: string; matkul: string; materi: string; locale: string }>;
}): Promise<Metadata> {
  const { materi, locale } = await params;
  const session = await auth();
  const t = await getTranslations({ locale, namespace: "materi" });
  if (!session?.user?.id) return { title: t("titleFallback") };

  const data = await getMaterialBySlug(session.user.id, materi);
  if (!data) return { title: t("titleFallback") };

  return {
    title: data.title,
  };
}

export default async function MateriPage({
  params,
}: {
  params: Promise<{ semester: string; matkul: string; materi: string; locale: string }>;
}) {
  const { semester, matkul, materi, locale } = await params;
  const session = await auth();
  if (!session?.user?.id) notFound();

  const t = await getTranslations({ locale, namespace: "materi" });
  const tStats = await getTranslations({ locale, namespace: "dashboard.stats" });

  const data = await getMaterialBySlug(session.user.id, materi);

  if (!data) {
    notFound();
  }

  const allMateris = await getUserMaterials(session.user.id, data.semester);
  const courseMateris = allMateris.filter(m => m.course === data.course || generateSlug(m.course) === data.course).sort((a, b) => (a.createdAt?.getTime() || 0) - (b.createdAt?.getTime() || 0));
  
  const currentIndex = courseMateris.findIndex((m) => m.slug === materi);
  const prev = currentIndex > 0 ? courseMateris[currentIndex - 1] : null;
  const next =
    currentIndex < courseMateris.length - 1 ? courseMateris[currentIndex + 1] : null;

  const matkulLabel = data.course.includes('-') && data.course === data.course.toLowerCase() 
    ? data.course.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase())
    : data.course;
  const semesterLabel = `${tStats("semester")} ${data.semester}`;
  const tags = data.tags ? data.tags.split(',').map(t => t.trim()) : [];
  const createdDate = data.createdAt?.toLocaleDateString(locale === "id" ? "id-ID" : "en-US", { year: "numeric", month: "long", day: "numeric" }) || "";

  const notesRaw = await getMaterialNotes(session.user.id, materi);
  const initialNotes = notesRaw.map(n => ({
    id: n.id,
    slug: n.slug || materi,
    targetId: n.targetId || "",
    content: n.content || "",
    createdAt: n.createdAt ? new Date(n.createdAt).getTime() : 0,
  }));

  return (
    <div className="container">
      <div className={styles.page}>
        <Breadcrumb
          items={[
            { label: "Dashboard", href: "/dashboard" },
            { label: semesterLabel, href: `/${semester}` },
            { label: matkulLabel, href: `/${semester}/${matkul}` },
            { label: data.title },
          ]}
        />

        <div className={styles.header}>
          <div className={styles.titleRow} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <h1 className={styles.title}>{data.title}</h1>
            <MateriActions materialId={data.id} semester={data.semester} course={data.course} title={data.title} />
          </div>

          <div className={styles.metaRow}>
            <span className={styles.metaItem}>
              <Calendar size={14} />
              {createdDate}
            </span>
            {tags.length > 0 && (
              <span className={styles.metaItem}>
                <Tag size={14} />
                <span className={styles.tags}>
                  {tags.map((tag) => (
                    <span key={tag} className={styles.tag}>
                      {tag}
                    </span>
                  ))}
                </span>
              </span>
            )}
          </div>

          <div className={styles.checkboxArea}>
            <StudiedCheckbox
              materialId={data.id}
              initialCompleted={data.isCompleted || false}
            />
          </div>
        </div>

        <MateriRenderer
          htmlContent={data.contentHtml}
          slug={materi}
          title={data.title}
          semester={semester}
          matkul={matkul}
          matkulLabel={matkulLabel}
          userId={session.user.id}
          initialNotes={initialNotes}
        />

        {/* Prev / Next Navigation */}
        <nav className={styles.prevNextNav} aria-label={t("navAria")}>
          {prev ? (
            <Link
              href={`/${semester}/${matkul}/${prev.slug}`}
              className={`${styles.prevNextLink} ${styles.prevLink}`}
              id="prev-materi"
            >
              <span className={styles.prevNextLabel}>
                <ChevronLeft size={14} />
                {t("prevMateri")}
              </span>
              <span className={styles.prevNextTitle}>{prev.title}</span>
            </Link>
          ) : (
            <div className={styles.placeholder} />
          )}
          {next ? (
            <Link
              href={`/${semester}/${matkul}/${next.slug}`}
              className={`${styles.prevNextLink} ${styles.nextLink}`}
              id="next-materi"
            >
              <span className={styles.prevNextLabel}>
                {t("nextMateri")}
                <ChevronRight size={14} />
              </span>
              <span className={styles.prevNextTitle}>{next.title}</span>
            </Link>
          ) : (
            <div className={styles.placeholder} />
          )}
        </nav>
      </div>
    </div>
  );
}
