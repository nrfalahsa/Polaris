"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Minus } from "lucide-react";
import styles from "./FaqSection.module.css";
import { useTranslations } from "next-intl";
import FadeIn from "./FadeIn";

export default function FaqSection() {
  const t = useTranslations("faq");
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const faqs = [0, 1, 2, 3, 4].map((i) => ({
    question: t(`items.${i}.question` as Parameters<typeof t>[0]),
    answer: t(`items.${i}.answer` as Parameters<typeof t>[0]),
  }));

  const toggleAccordion = (index: number) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  return (
    <section id="faq" className={styles.faqSection}>
      <FadeIn delay={0.1}>
        <div className={styles.header}>
          <span className={styles.badge}>{t("badge")}</span>
          <h2 className={styles.title}>{t("title")}</h2>
        </div>
      </FadeIn>

      <div className={styles.accordionContainer}>
        {faqs.map((faq, index) => {
          const isOpen = openIndex === index;
          return (
            <FadeIn key={index} delay={0.1 + index * 0.1}>
              <div
                className={`${styles.accordionItem} ${isOpen ? styles.open : ""}`}
                onClick={() => toggleAccordion(index)}
              >
              <div className={styles.accordionHeader}>
                <h3 className={styles.question}>{faq.question}</h3>
                <div className={styles.iconContainer}>
                  {isOpen ? <Minus size={18} /> : <Plus size={18} />}
                </div>
              </div>
              
              <AnimatePresence>
                {isOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.3, ease: "easeInOut" }}
                    className={styles.accordionContentWrapper}
                  >
                    <div className={styles.accordionContent}>
                      <p>{faq.answer}</p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
              </div>
            </FadeIn>
          );
        })}
      </div>
    </section>
  );
}
