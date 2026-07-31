import { auth } from "@/auth";
import { getUserSchedules, getCourseSettings } from "@/lib/db/queries";
import { redirect } from "@/i18n/routing";
import ScheduleClient from "./ScheduleClient";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "schedule" });
  return {
    title: `${t("title")} | Polaris`,
    description: t("subtitle"),
  };
}

export default async function SchedulePage({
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

  const rawSchedules = await getUserSchedules(session.user.id);
  
  // Format the schedules into plain objects and calculate durations (optional, mostly handled by client)
  // Converting date object to string if any, though our schema uses text/integer for createdAt
  const schedules = rawSchedules.map((s) => ({
    id: s.id,
    day: s.day,
    subject: s.course,
    lecturer: s.lecturer || "",
    room: s.room || "",
    startTime: s.startTime,
    endTime: s.endTime,
  }));

  const settingsRaw = await getCourseSettings(session.user.id);
  const courseSettings: Record<string, { color: string; icon: string }> = {};
  for (const s of settingsRaw) {
    courseSettings[s.courseName] = { color: s.color, icon: s.icon };
  }

  return <ScheduleClient initialSchedules={schedules} courseSettings={courseSettings} />;
}
