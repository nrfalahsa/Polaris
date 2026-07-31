import fs from "fs";
import path from "path";
import DocsViewer from "./DocsViewer";
import styles from "./docs.module.css";
import { getTranslations } from "next-intl/server";

import sanitizeHtml from 'sanitize-html';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "docs" });
  return {
    title: `${t("title")} | Polaris`,
  };
}

export default async function DocsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "docs" });

  const fileName = locale === "en" ? "ai-style-guide-en.md" : "ai-style-guide-id.md";
  const filePath = path.join(process.cwd(), "docs", fileName);
  let fileContent = t("notFound");

  try {
    fileContent = fs.readFileSync(filePath, "utf-8");
  } catch (err) {
    console.error(`Gagal membaca file dokumentasi ${fileName}:`, err);
  }

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <div className={styles.headerText}>
          <h1 className={styles.title}>{t("title")}</h1>
          <p className={styles.subtitle} dangerouslySetInnerHTML={{ __html: sanitizeHtml(t.raw("subtitle").replace('(style guide)', '(<i>style guide</i>)')) }} />
        </div>
      </header>

      <main>
        <p style={{ marginBottom: "16px", color: "var(--text-muted)" }} dangerouslySetInnerHTML={{ __html: sanitizeHtml(t.raw("instruction").replace('prompt', '<i>prompt</i>')) }} />
        <DocsViewer
          content={fileContent}
          filename={`Polaris/docs/${fileName}`}
        />
      </main>
    </div>
  );
}
