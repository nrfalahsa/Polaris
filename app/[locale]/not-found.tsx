import { Link } from "@/i18n/routing";
import { Home } from "lucide-react";
import styles from "./not-found.module.css";
import { useTranslations } from "next-intl";

export default function NotFound() {
  const t = useTranslations("notFound");
  return (
    <div className={styles.page}>
      <div className={styles.errorCode}>404</div>
      <h1 className={styles.title}>{t("title")}</h1>
      <p className={styles.subtitle}>
        {t("subtitle")}
      </p>
      <Link href="/dashboard" className={styles.homeLink}>
        <Home size={18} />
        {t("backHome")}
      </Link>
    </div>
  );
}
