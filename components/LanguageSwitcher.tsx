"use client";

import { useLocale } from 'next-intl';
import { usePathname, useRouter } from 'next/navigation';
import { useTransition } from 'react';
import styles from './LanguageSwitcher.module.css';

export default function LanguageSwitcher() {
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();

  const switchTo = (newLocale: string) => {
    if (newLocale === locale) return;
    
    // Replace the locale in the pathname
    const segments = pathname.split('/');
    segments[1] = newLocale;
    const newPath = segments.join('/');
    
    startTransition(() => {
      router.push(newPath);
    });
  };

  return (
    <div className={`${styles.switcher} ${isPending ? styles.pending : ''}`}>
      <button
        onClick={() => switchTo('id')}
        className={`${styles.button} ${locale === 'id' ? styles.active : ''}`}
        aria-label="Bahasa Indonesia"
      >
        ID
      </button>
      <span className={styles.divider}>|</span>
      <button
        onClick={() => switchTo('en')}
        className={`${styles.button} ${locale === 'en' ? styles.active : ''}`}
        aria-label="English"
      >
        EN
      </button>
    </div>
  );
}
