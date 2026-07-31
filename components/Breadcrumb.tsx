"use client";

import { Link } from "@/i18n/routing";
import { ChevronRight } from "lucide-react";
import styles from "./Breadcrumb.module.css";

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

interface BreadcrumbProps {
  items: BreadcrumbItem[];
}

export default function Breadcrumb({ items }: BreadcrumbProps) {
  return (
    <nav aria-label="Breadcrumb" className={styles.breadcrumb}>
      <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap' }}>
        {items.map((item, index) => {
          const isLast = index === items.length - 1;
          return (
            <span 
              key={index} 
              className={styles.breadcrumbItem}
            >
              {index > 0 && (
                <span className={styles.breadcrumbSeparator} aria-hidden="true">
                  <ChevronRight size={14} />
                </span>
              )}
              {isLast || !item.href ? (
                <span className={styles.breadcrumbCurrent}>{item.label}</span>
              ) : (
                <Link href={item.href} className={styles.breadcrumbLink}>
                  {item.label}
                </Link>
              )}
            </span>
          );
        })}
      </div>
    </nav>
  );
}
