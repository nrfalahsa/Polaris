"use client";

import React from "react";
import Image from "next/image";
import styles from "@/app/[locale]/landing.module.css";

const MOCKUPS = [
  "/mockups/dashboard_welcome.png",
  "/mockups/dashboard_welcome_light-mode.png",
  "/mockups/dashboard_continue-reading_semester.png",
  "/mockups/semester-3_neural-networks-fundamentals_margin-note.png",
  "/mockups/semester-3_neural-networks-fundamentals_margin-note_light-mode.png",
  "/mockups/schedule.png",
  "/mockups/tasks.png",
  "/mockups/search.png",
];

// Duplicate for infinite scroll
const SCROLL_MOCKUPS = [...MOCKUPS, ...MOCKUPS];

function MockupCard({ src, index }: { src: string; index: number }) {
  return (
    <div className={styles.mockupContainer}>
      <div className={styles.browserWindow}>
        <div className={styles.browserHeader}>
          <div className={styles.dot}></div>
          <div className={styles.dot}></div>
          <div className={styles.dot}></div>
        </div>
        <div className={styles.browserBody} style={{ padding: 0, overflow: "hidden", display: "block" }}>
          <Image
            src={src}
            alt={`Polaris Screenshot ${index + 1}`}
            width={1000}
            height={600}
            priority={index < 2}
            style={{
              width: "100%",
              height: "auto",
              display: "block",
              objectFit: "cover",
              objectPosition: "top",
            }}
          />
        </div>
      </div>
    </div>
  );
}

export default function InteractiveMockup() {
  return (
    <section className={styles.mockupSection}>
      <div className={styles.mockupTrack}>
        {SCROLL_MOCKUPS.map((src, i) => (
          <MockupCard key={i} src={src} index={i} />
        ))}
      </div>
    </section>
  );
}
