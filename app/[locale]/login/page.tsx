"use client";

import { signIn } from "next-auth/react";
import { useState } from "react";
import { motion } from "framer-motion";
import { BookOpen, Sparkles, Compass, Star, GraduationCap, Atom, Microscope, Palette, Calculator, Library, FunctionSquare, Sigma, Pi, Globe, Rocket, Lightbulb, Binary, Code, Trophy, Target } from "lucide-react";
import styles from "./login.module.css";
import { useTranslations } from "next-intl";

export default function LoginPage() {
  const t = useTranslations("login");
  const [isLoading, setIsLoading] = useState<string | null>(null);

  const handleLogin = async (provider: "google" | "github") => {
    setIsLoading(provider);
    await signIn(provider, { callbackUrl: "/" });
  };

  return (
    <div className={styles.loginContainer}>
      <div className={styles.floatingBackground}>
        {/* Left Side */}
        <motion.div className={styles.floatItem} animate={{ y: [0, -20, 0], rotate: [0, 10, 0] }} transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }} style={{ top: "10%", left: "8%" }}><BookOpen size={48} /></motion.div>
        <motion.div className={styles.floatItem} animate={{ y: [0, 30, 0], rotate: [0, -15, 0] }} transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }} style={{ top: "25%", left: "18%" }}><Sparkles size={40} /></motion.div>
        <motion.div className={styles.floatItem} animate={{ y: [0, -15, 0], x: [0, 15, 0] }} transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }} style={{ top: "40%", left: "6%" }}><Star size={36} /></motion.div>
        <motion.div className={styles.floatItem} animate={{ y: [0, 25, 0], rotate: [0, 45, 0] }} transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }} style={{ top: "55%", left: "22%" }}><Compass size={56} /></motion.div>
        <motion.div className={styles.floatItem} animate={{ y: [0, -25, 0], rotate: [0, -10, 0] }} transition={{ duration: 6.5, repeat: Infinity, ease: "easeInOut" }} style={{ top: "75%", left: "10%" }}><GraduationCap size={44} /></motion.div>
        <motion.div className={styles.floatItem} animate={{ y: [0, 20, 0], rotate: [0, 90, 0] }} transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }} style={{ top: "85%", left: "25%" }}><Atom size={64} /></motion.div>
        <motion.div className={styles.floatItem} animate={{ y: [0, -20, 0], rotate: [0, 20, 0] }} transition={{ duration: 7.6, repeat: Infinity, ease: "easeInOut" }} style={{ top: "20%", left: "32%" }}><Target size={48} /></motion.div>
        <motion.div className={styles.floatItem} animate={{ y: [0, 25, 0], x: [0, 15, 0] }} transition={{ duration: 7.8, repeat: Infinity, ease: "easeInOut" }} style={{ top: "70%", left: "35%" }}><Rocket size={50} /></motion.div>
        
        {/* Right Side */}
        <motion.div className={styles.floatItem} animate={{ y: [0, -30, 0], x: [0, -20, 0] }} transition={{ duration: 8.5, repeat: Infinity, ease: "easeInOut" }} style={{ top: "12%", right: "10%" }}><Microscope size={48} /></motion.div>
        <motion.div className={styles.floatItem} animate={{ y: [0, 15, 0], rotate: [0, -20, 0] }} transition={{ duration: 5.5, repeat: Infinity, ease: "easeInOut" }} style={{ top: "30%", right: "20%" }}><Palette size={38} /></motion.div>
        <motion.div className={styles.floatItem} animate={{ y: [0, -20, 0], rotate: [0, 15, 0] }} transition={{ duration: 7.5, repeat: Infinity, ease: "easeInOut" }} style={{ top: "45%", right: "5%" }}><Calculator size={42} /></motion.div>
        <motion.div className={styles.floatItem} animate={{ y: [0, 25, 0], rotate: [0, -5, 0] }} transition={{ duration: 6.8, repeat: Infinity, ease: "easeInOut" }} style={{ top: "60%", right: "22%" }}><Library size={50} /></motion.div>
        <motion.div className={styles.floatItem} animate={{ y: [0, -15, 0], rotate: [0, -45, 0] }} transition={{ duration: 7.2, repeat: Infinity, ease: "easeInOut" }} style={{ top: "80%", right: "8%" }}><FunctionSquare size={46} /></motion.div>
        <motion.div className={styles.floatItem} animate={{ y: [0, 20, 0], x: [0, 10, 0] }} transition={{ duration: 6.2, repeat: Infinity, ease: "easeInOut" }} style={{ top: "90%", right: "28%" }}><Sigma size={52} /></motion.div>
        <motion.div className={styles.floatItem} animate={{ y: [0, -15, 0], rotate: [0, 10, 0] }} transition={{ duration: 5.9, repeat: Infinity, ease: "easeInOut" }} style={{ top: "18%", right: "35%" }}><Lightbulb size={36} /></motion.div>
        <motion.div className={styles.floatItem} animate={{ y: [0, -25, 0], x: [0, -15, 0] }} transition={{ duration: 7.1, repeat: Infinity, ease: "easeInOut" }} style={{ top: "75%", right: "38%" }}><Code size={46} /></motion.div>

        {/* Top & Bottom Center */}
        <motion.div className={styles.floatItem} animate={{ y: [0, -25, 0], rotate: [0, 30, 0] }} transition={{ duration: 8.1, repeat: Infinity, ease: "easeInOut" }} style={{ top: "8%", left: "45%" }}><Pi size={40} /></motion.div>
        <motion.div className={styles.floatItem} animate={{ y: [0, -20, 0], rotate: [0, -15, 0] }} transition={{ duration: 6.7, repeat: Infinity, ease: "easeInOut" }} style={{ top: "10%", right: "45%" }}><Globe size={42} /></motion.div>
        <motion.div className={styles.floatItem} animate={{ y: [0, 30, 0], rotate: [0, 45, 0] }} transition={{ duration: 8.4, repeat: Infinity, ease: "easeInOut" }} style={{ bottom: "8%", left: "45%" }}><Binary size={54} /></motion.div>
        <motion.div className={styles.floatItem} animate={{ y: [0, 15, 0], rotate: [0, -10, 0] }} transition={{ duration: 6.3, repeat: Infinity, ease: "easeInOut" }} style={{ bottom: "10%", right: "45%" }}><Trophy size={40} /></motion.div>
      </div>

      <motion.div 
        className={styles.loginCard}
        initial={{ opacity: 0, y: 30, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
      >
        <div className={styles.loginTitle}>
          {t("title")}
        </div>
        <p className={styles.loginDescription}>
          {t.rich("desc", { em: (chunks) => <em>{chunks}</em> })}
        </p>

        <div className={styles.loginActions}>
          <button
            onClick={() => handleLogin("google")}
            disabled={!!isLoading}
            className={`${styles.loginButton} ${styles.googleButton}`}
          >
            {isLoading === "google" ? (
              <span className={styles.spinner}></span>
            ) : (
              <svg className={styles.icon} viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
            )}
            {t("googleBtn")}
          </button>

          <button
            onClick={() => handleLogin("github")}
            disabled={!!isLoading}
            className={`${styles.loginButton} ${styles.githubButton}`}
          >
            {isLoading === "github" ? (
              <span className={styles.spinner}></span>
            ) : (
              <svg className={styles.icon} fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path fillRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" clipRule="evenodd" />
              </svg>
            )}
            {t("githubBtn")}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
