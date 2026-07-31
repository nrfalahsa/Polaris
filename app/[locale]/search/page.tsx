import { auth } from "@/auth";
import { getUserMaterials } from "@/lib/db/queries";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { generateSlug } from "@/lib/utils";
import Breadcrumb from "@/components/Breadcrumb";
import SearchClient from "./SearchClient";
import type { Metadata } from "next";
import styles from "./page.module.css";

export const metadata: Metadata = {
  title: "Cari Materi",
  description: "Cari rangkuman materi dari semua semester dan mata kuliah",
};

export default async function SearchPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams?: Promise<{ q?: string }>;
}) {
  const { locale } = await params;
  const session = await auth();
  const t = await getTranslations({ locale, namespace: "search" });
  if (!session?.user?.id) {
    redirect("/login");
  }

  const materials = await getUserMaterials(session.user.id);
  const allMateris = materials.map(m => ({
    slug: m.slug,
    title: m.title,
    semester: `semester-${m.semester}`,
    semesterLabel: `Semester ${m.semester}`,
    matkul: generateSlug(m.course),
    matkulLabel: m.course.includes('-') && m.course === m.course.toLowerCase() 
      ? m.course.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase())
      : m.course,
    tags: m.tags ? m.tags.split(',').map(t => t.trim()) : [],
    created: m.createdAt?.toLocaleDateString(locale === "id" ? "id-ID" : "en-US", { year: "numeric", month: "long", day: "numeric" }) || "",
    filePath: "",
  }));

  const query = (await searchParams)?.q || "";

  return (
    <div className="container">
      <div className={styles.page}>
        <div className={styles.searchContainer}>
          <Breadcrumb
            items={[
              { label: "Dashboard", href: "/" },
              { label: t("title") },
            ]}
          />

          <div className={styles.header}>
            <h1 className={styles.title}>{t("title")}</h1>
          </div>

          <SearchClient materis={allMateris} initialQuery={query} />
        </div>
      </div>
    </div>
  );
}
