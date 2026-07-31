import Link from "next/link";
import styles from "./[locale]/not-found.module.css";
import { Home } from "lucide-react";

export default function GlobalNotFound() {
  return (
    <html lang="en">
      <body>
        <div className={styles.page}>
          <div className={styles.errorCode}>404</div>
          <h1 className={styles.title}>Halaman Tidak Ditemukan / Page Not Found</h1>
          <p className={styles.subtitle}>
            Halaman yang kamu cari tidak ada. <br />
            The page you are looking for does not exist.
          </p>
          <Link href="/" className={styles.homeLink}>
            <Home size={18} />
            Kembali ke beranda / Back to home
          </Link>
        </div>
      </body>
    </html>
  );
}
