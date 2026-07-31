"use client";

import { List } from "lucide-react";
import styles from "../MateriRenderer.module.css";

export interface TocItem {
  id: string;
  text: string;
  level: number;
}

interface TocSidebarProps {
  toc: TocItem[];
  activeId: string;
  isOpen: boolean;
  onOpen: () => void;
  onClose: () => void;
  onSelect: (id: string) => void;
  openLabel: string;
  title: string;
}

/**
 * Right-hand table-of-contents sidebar for a materi page.
 *
 * Extracted out of MateriRenderer.tsx (which had grown to 2000+ lines) since
 * this piece is fully self-contained: it only needs the computed toc array
 * and a handful of callbacks, with no dependency on the notes/sandbox-iframe
 * state that makes up the rest of that file.
 */
export default function TocSidebar({
  toc,
  activeId,
  isOpen,
  onOpen,
  onClose,
  onSelect,
  openLabel,
  title,
}: TocSidebarProps) {
  if (toc.length === 0) return null;

  return (
    <>
      <button
        className={`${styles.tocToggleButton} ${isOpen ? styles.tocToggleHidden : ""}`}
        onClick={onOpen}
        aria-label={openLabel}
      >
        <List size={20} />
      </button>

      {isOpen && <div className={styles.sidebarOverlay} onClick={onClose} />}

      <aside className={`${styles.sidebarColumn} ${isOpen ? styles.sidebarOpen : ""}`}>
        <div className={styles.tocWrapper}>
          <div className={styles.tocHeader}>
            <h4 className={styles.tocTitle}>
              <List size={16} /> {title}
            </h4>
            <button className={styles.tocCloseButton} onClick={onClose}>
              &times;
            </button>
          </div>
          <ul className={styles.tocList}>
            {toc.map((item) => (
              <li
                key={item.id}
                className={`${styles.tocItem} ${item.level === 3 ? styles.tocItemNested : ""} ${
                  activeId === item.id ? styles.tocItemActive : ""
                }`}
              >
                <a
                  href={`#${item.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    onSelect(item.id);
                  }}
                >
                  {item.text}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </>
  );
}
