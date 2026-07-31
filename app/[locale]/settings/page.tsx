import { auth } from "@/auth";
import { redirect } from "@/i18n/routing";
import SettingsClient from "./SettingsClient";
import { Metadata } from "next";
import { SessionProvider } from "next-auth/react";
import { getTranslations } from "next-intl/server";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "settings" });
  return {
    title: `${t("title")} | Polaris`,
    description: t("subtitle"),
  };
}

export default async function SettingsPage({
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

  // Pass only the necessary user data to the client component
  const user = {
    id: session.user.id,
    name: session.user.name,
    email: session.user.email,
  };

  return (
    <SessionProvider session={session}>
      <SettingsClient user={user} />
    </SessionProvider>
  );
}
