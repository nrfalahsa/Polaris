import { getTranslations } from "next-intl/server";
import { ExternalLink, Code, Bug, BookOpen, Clock } from "lucide-react";
import styles from "./page.module.css";

import sanitizeHtml from 'sanitize-html';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "about" });
  return {
    title: t("title"),
    description: t("subtitle"),
  };
}

export default async function AboutPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "about" });

  const changelogV1_0_0 = [0, 1, 2, 3].map(i => t(`changelog.v1_0_0.items.${i}` as Parameters<typeof t>[0]));

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <h1 className={styles.title}>{t("title")}</h1>
        <p className={styles.subtitle}>
          {t("subtitle")}
        </p>
      </header>

      <main>
        {/* Project documentation & GitHub link */}
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>
            <BookOpen size={20} /> {t("sections.docsTitle")}
          </h2>
          <p className={styles.text} dangerouslySetInnerHTML={{ __html: sanitizeHtml(t.raw("sections.docsText").replace(/(Next\.js|React|Turso libSQL)/g, '<strong>$1</strong>').replace(/(database)/g, '<em>$1</em>')) }} />
          <div className={styles.linkGroup}>
            <a
              href="https://github.com/nrfalahsa/Polaris"
              target="_blank"
              rel="noopener noreferrer"
              className={`${styles.actionButton} ${styles.primaryButton}`}
            >
              <Code size={18} />
              {t("buttons.github")}
            </a>
          </div>
        </section>

        {/* Bug reporting */}
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>
            <Bug size={20} /> {t("sections.bugTitle")}
          </h2>
          <p className={styles.text} dangerouslySetInnerHTML={{ __html: sanitizeHtml(t.raw("sections.bugText").replace(/(bug|Issues)/g, '<strong>$1</strong>')) }} />
          <div className={styles.linkGroup}>
            <a
              href="https://github.com/nrfalahsa/Polaris/issues"
              target="_blank"
              rel="noopener noreferrer"
              className={`${styles.actionButton} ${styles.secondaryButton}`}
            >
              <ExternalLink size={18} />
              {t("buttons.issue")}
            </a>
          </div>
        </section>

        {/* Changelog */}
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>
            <Clock size={20} /> {t("sections.changelogTitle")}
          </h2>
          <div className={styles.changelogList}>
            <div className={styles.changelogItem}>
              <div className={styles.version}>{t("changelog.v1_0_0.version")}</div>
              <div className={styles.date}>{t("changelog.v1_0_0.date")}</div>
              <ul className={styles.changes}>
                {changelogV1_0_0.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
