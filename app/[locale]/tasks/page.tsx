import { auth } from "@/auth";
import { getUserTasks } from "@/lib/db/queries";
import { getUniqueCourses } from "@/lib/actions";
import { redirect } from "@/i18n/routing";
import TasksClient from "./TasksClient";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "tasks" });
  return {
    title: `${t("title")} | Polaris`,
    description: t("subtitle"),
  };
}

export default async function TasksPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const session = await auth();
  if (!session?.user?.id) {
    redirect({ href: "/login", locale });
    return null;
  }

  const rawTasks = await getUserTasks(session.user.id);
  
  const tasks = rawTasks.map((t) => ({
    id: t.id,
    title: t.title,
    dateAdded: t.createdAt ? new Date(t.createdAt).toISOString() : new Date().toISOString(),
    deadline: t.deadline,
    priority: t.priority,
    subject: t.subject || undefined,
    completed: t.completed,
  }));
  const availableCourses = await getUniqueCourses();
  const allCourseNames = [...new Set(availableCourses.flatMap(g => g.courses))];

  return <TasksClient initialTasks={tasks} availableCourses={allCourseNames} />;
}
