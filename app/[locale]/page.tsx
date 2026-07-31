import { auth } from "@/auth";
import { redirect, Link } from "@/i18n/routing";
import {
  ArrowRight,
  BookOpen,
  Calendar,
  CheckSquare,
  Search,
  Code,
  TrendingUp,
  Cloud,
  Moon,
  Timer,
  MessageSquare,
} from "lucide-react";
import styles from "./landing.module.css";
import { Metadata } from "next";
import FaqSection from "@/components/FaqSection";
import InteractiveMockup from "@/components/InteractiveMockup";
import { getTranslations } from "next-intl/server";
import sanitizeHtml from "sanitize-html";
import FadeIn from "@/components/FadeIn";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const titles: Record<string, string> = {
    en: "Polaris - Learning Hub & Digital Study Notes",
    id: "Polaris - Learning Hub & Catatan Kuliah Digital",
  };
  const descriptions: Record<string, string> = {
    en: "Student platform for schedules, tasks & study notes with HTML, Markdown & LaTeX.",
    id: "Kelola jadwal, tugas & catatan kuliah dengan dukungan HTML, Markdown serta LaTeX.",
  };
  return {
    title: titles[locale] || titles.id,
    description: descriptions[locale] || descriptions.id,
    keywords:
      "learning hub, catatan kuliah, jadwal kuliah, task management, markdown editor, html editor, latex editor",
    alternates: {
      canonical: `${process.env.SITE_URL || 'https://polaris.oneclash.xyz'}/${locale}`,
      languages: { en: "/en", id: "/id" },
    },
    openGraph: {
      title: titles[locale] || titles.id,
      description: descriptions[locale] || descriptions.id,
      url: `${process.env.SITE_URL || 'https://polaris.oneclash.xyz'}/${locale}`,
      siteName: "Polaris",
      locale: locale === "id" ? "id_ID" : "en_US",
      type: "website",
      images: [{ url: "/og-image.png", width: 1200, height: 630 }],
    },
    twitter: {
      card: "summary_large_image",
      title: titles[locale] || titles.id,
      description: descriptions[locale] || descriptions.id,
      images: ["/og_image_twitter.png"],
    },
  };
}

export default async function LandingPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const session = await auth();

  if (session?.user) {
    redirect({ href: "/dashboard", locale });
  }

  const t = await getTranslations({ locale, namespace: "landing" });

  return (
    <div className={styles.container}>
      {/* Hero Section */}
      <section className={styles.hero}>
        <FadeIn delay={0.1}>
          <div className={styles.heroBadge}>
            <span>{t("hero.badge")}</span>
          </div>
        </FadeIn>
        <FadeIn delay={0.2}>
          <h1 className={styles.heroTitle}>
            <span dangerouslySetInnerHTML={{ __html: sanitizeHtml(t("hero.title")) }} />
            <span className={styles.heroHighlight}>Polaris</span>
          </h1>
        </FadeIn>
        <FadeIn delay={0.3}>
          <p className={styles.heroDescription}>
            {t("hero.desc")}
          </p>
        </FadeIn>
        <FadeIn delay={0.4}>
          <div className={styles.heroActions}>
            <Link href="/login" className={styles.primaryButton}>
              {t("hero.startBtn")} <ArrowRight size={18} />
            </Link>
            <a href="#fitur" className={styles.secondaryButton}>
              {t("hero.featuresBtn")}
            </a>
          </div>
        </FadeIn>
      </section>

      {/* Mockup Section */}
      <InteractiveMockup />

      {/* Features Section */}
      <section id="fitur" className={styles.features}>
        <FadeIn>
          <div className={styles.featuresHeader}>
            <span className={styles.sectionEyebrow}>{t("features.eyebrow")}</span>
            <h2 className={styles.sectionTitle}>{t("features.title")}</h2>
            <p className={styles.sectionDesc}>{t("features.desc")}</p>
          </div>
        </FadeIn>

        <div className={styles.routeList}>
          {/* Route 01 — Menulis & Merangkum */}
          <FadeIn delay={0.1}>
            <div className={styles.routeGroup}>
              <div className={styles.routeBearing}>01</div>
              <h3 className={styles.routeHeading}>{t("features.groups.g1.label")}</h3>
              <p className={styles.routeIntro}>{t("features.groups.g1.desc")}</p>
              <div className={styles.routeItems}>
                <div className={styles.routeItem}>
                  <BookOpen size={20} className={styles.routeItemIcon} />
                  <div>
                    <div className={styles.routeItemTitle}>{t("features.items.f1.title")}</div>
                    <div className={styles.routeItemDesc}>{t("features.items.f1.desc")}</div>
                  </div>
                </div>
                <div className={styles.routeItem}>
                  <Code size={20} className={styles.routeItemIcon} />
                  <div>
                    <div className={styles.routeItemTitle}>{t("features.items.f2.title")}</div>
                    <div className={styles.routeItemDesc}>{t("features.items.f2.desc")}</div>
                  </div>
                </div>
                <div className={styles.routeItem}>
                  <MessageSquare size={20} className={styles.routeItemIcon} />
                  <div>
                    <div className={styles.routeItemTitle}>{t("features.items.f7.title")}</div>
                    <div className={styles.routeItemDesc}>{t("features.items.f7.desc")}</div>
                  </div>
                </div>
                <div className={styles.routeItem}>
                  <Moon size={20} className={styles.routeItemIcon} />
                  <div>
                    <div className={styles.routeItemTitle}>{t("features.items.f10.title")}</div>
                    <div className={styles.routeItemDesc}>{t("features.items.f10.desc")}</div>
                  </div>
                </div>
              </div>
            </div>
          </FadeIn>

          {/* Route 02 — Mengatur Ritme */}
          <FadeIn delay={0.2}>
            <div className={styles.routeGroup}>
              <div className={styles.routeBearing}>02</div>
              <h3 className={styles.routeHeading}>{t("features.groups.g2.label")}</h3>
              <p className={styles.routeIntro}>{t("features.groups.g2.desc")}</p>
              <div className={styles.routeItems}>
                <div className={styles.routeItem}>
                  <CheckSquare size={20} className={styles.routeItemIcon} />
                  <div>
                    <div className={styles.routeItemTitle}>{t("features.items.f3.title")}</div>
                    <div className={styles.routeItemDesc}>{t("features.items.f3.desc")}</div>
                  </div>
                </div>
                <div className={styles.routeItem}>
                  <Calendar size={20} className={styles.routeItemIcon} />
                  <div>
                    <div className={styles.routeItemTitle}>{t("features.items.f4.title")}</div>
                    <div className={styles.routeItemDesc}>{t("features.items.f4.desc")}</div>
                  </div>
                </div>
                <div className={styles.routeItem}>
                  <Timer size={20} className={styles.routeItemIcon} />
                  <div>
                    <div className={styles.routeItemTitle}>{t("features.items.f6.title")}</div>
                    <div className={styles.routeItemDesc}>{t("features.items.f6.desc")}</div>
                  </div>
                </div>
                <div className={styles.routeItem}>
                  <TrendingUp size={20} className={styles.routeItemIcon} />
                  <div>
                    <div className={styles.routeItemTitle}>{t("features.items.f8.title")}</div>
                    <div className={styles.routeItemDesc}>{t("features.items.f8.desc")}</div>
                  </div>
                </div>
              </div>
            </div>
          </FadeIn>

          {/* Route 03 — Menemukan Kembali */}
          <FadeIn delay={0.3}>
            <div className={styles.routeGroup}>
              <div className={styles.routeBearing}>03</div>
              <h3 className={styles.routeHeading}>{t("features.groups.g3.label")}</h3>
              <p className={styles.routeIntro}>{t("features.groups.g3.desc")}</p>
              <div className={styles.routeItems}>
                <div className={styles.routeItem}>
                  <Search size={20} className={styles.routeItemIcon} />
                  <div>
                    <div className={styles.routeItemTitle}>{t("features.items.f5.title")}</div>
                    <div className={styles.routeItemDesc}>{t("features.items.f5.desc")}</div>
                  </div>
                </div>
                <div className={styles.routeItem}>
                  <Cloud size={20} className={styles.routeItemIcon} />
                  <div>
                    <div className={styles.routeItemTitle}>{t("features.items.f9.title")}</div>
                    <div className={styles.routeItemDesc}>{t("features.items.f9.desc")}</div>
                  </div>
                </div>
              </div>
            </div>
          </FadeIn>
        </div>
      </section>

      {/* FAQ Section */}
      <FaqSection />

      {/* Footer */}
      <footer className={styles.footer}>
        <div className={styles.footerContent}>
          <div className={styles.footerBrand}>
            <h3>Polaris</h3>
            <p>{t("footer.desc")}</p>
          </div>
          <div className={styles.footerLinks}>
            <Link href="/about">{t("footer.about")}</Link>
            <a
              href="https://github.com/nrfalahsa/Polaris"
              target="_blank"
              rel="noopener noreferrer"
            >
              GitHub
            </a>
          </div>
        </div>
        <div className={styles.footerBottom}>
          <p>{t("footer.copyright", { year: new Date().getFullYear() })}</p>
        </div>
      </footer>
    </div>
  );
}
