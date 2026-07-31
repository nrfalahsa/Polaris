import { NextIntlClientProvider, hasLocale } from 'next-intl';
import { getMessages } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { routing } from '@/i18n/routing';
import Navbar from "@/components/Navbar";
import { auth } from "@/auth";
import { getUserMaterials } from "@/lib/db/queries";
import { generateSlug } from "@/lib/utils";

export default async function LocaleLayout({
  children,
  params
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();

  const messages = await getMessages();

  const session = await auth();
  const materials = session?.user?.id ? await getUserMaterials(session.user.id) : [];
  const searchMateris = materials.map((m) => ({
    slug: m.slug,
    title: m.title,
    semester: `semester-${m.semester}`,
    semesterLabel: `Semester ${m.semester}`,
    matkul: generateSlug(m.course),
    matkulLabel:
      m.course.includes("-") && m.course === m.course.toLowerCase()
        ? m.course.replace(/-/g, " ").replace(/\b\w/g, (l) => l.toUpperCase())
        : m.course,
    tags: m.tags ? m.tags.split(",").map((t) => t.trim()) : [],
    created:
      m.createdAt?.toLocaleDateString(locale === 'id' ? "id-ID" : "en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      }) || "",
    filePath: "",
    isCompleted: m.isCompleted || false,
  }));

  return (
    <NextIntlClientProvider messages={messages}>
      <Navbar isLoggedIn={!!session?.user} searchMateris={searchMateris} />
      <main>{children}</main>
    </NextIntlClientProvider>
  );
}
