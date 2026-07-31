import { getUserMaterials, getCourseSettings } from "@/lib/db/queries";
import DashboardClient from "./DashboardClient";
import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { generateSlug } from "@/lib/utils";

export default async function DashboardPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login");
  }

  const materials = await getUserMaterials(session.user.id);

  // Parse materials to semesters structure
  const semestersMap = new Map<number, { slug: string, label: string, matkuls: Set<string>, materiCount: number }>();

  materials.forEach(m => {
    if (!semestersMap.has(m.semester)) {
      semestersMap.set(m.semester, {
        slug: `semester-${m.semester}`,
        label: `Semester ${m.semester}`,
        matkuls: new Set(),
        materiCount: 0
      });
    }
    const s = semestersMap.get(m.semester)!;
    s.matkuls.add(m.course);
    s.materiCount++;
  });

  const semesters = Array.from(semestersMap.values()).map(s => ({
    slug: s.slug,
    label: s.label,
    matkulCount: s.matkuls.size,
    materiCount: s.materiCount
  })).sort((a, b) => parseInt(a.slug.split('-')[1]) - parseInt(b.slug.split('-')[1]));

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
    created: m.createdAt?.toLocaleDateString(locale === 'id' ? "id-ID" : "en-US", { year: "numeric", month: "long", day: "numeric" }) || "",
    filePath: "", // Dummy filePath since it's from DB now
    isCompleted: m.isCompleted || false,
  }));

  const totalMatkul = semesters.reduce((sum, s) => sum + s.matkulCount, 0);
  const totalMateri = allMateris.length;

  const settingsRaw = await getCourseSettings(session.user.id);
  const courseSettings: Record<string, { color: string; icon: string }> = {};
  for (const s of settingsRaw) {
    courseSettings[s.courseName] = { color: s.color, icon: s.icon };
  }

  return (
    <div className="container">
      <div className="page" style={{ paddingTop: "var(--space-xl)", paddingBottom: "var(--space-3xl)" }}>
        <DashboardClient
          semesters={semesters}
          allMateris={allMateris}
          totalMatkul={totalMatkul}
          totalMateri={totalMateri}
          userName={session.user.name || session.user.email || "Pengguna"}
          userId={session.user.id}
          courseSettings={courseSettings}
        />
      </div>
    </div>
  );
}
