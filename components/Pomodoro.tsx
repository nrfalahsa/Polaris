"use client";

import React, { useState, useEffect } from "react";
import { Play, Pause, RotateCcw, Timer, X, Coffee } from "lucide-react";
import { useTranslations } from "next-intl";
import styles from "./Pomodoro.module.css";

type Mode = "work" | "shortBreak" | "longBreak";

const MODES = {
  work: { minutes: 25 },
  shortBreak: { minutes: 5 },
  longBreak: { minutes: 15 },
};

export default function Pomodoro() {
  const t = useTranslations("pomodoro");
  const [isOpen, setIsOpen] = useState(false);
  const [mode, setMode] = useState<Mode>("work");
  const [timeLeft, setTimeLeft] = useState(MODES.work.minutes * 60);
  const [isActive, setIsActive] = useState(false);

  // Initialize from local storage if available
  useEffect(() => {
    const savedState = localStorage.getItem("polaris_pomodoro");
    if (savedState) {
      try {
        const parsed = JSON.parse(savedState);
        let newTimeLeft = parsed.timeLeft;
        
        if (parsed.isActive && parsed.lastSaved) {
          const elapsedSeconds = Math.floor((Date.now() - parsed.lastSaved) / 1000);
          newTimeLeft = Math.max(0, parsed.timeLeft - elapsedSeconds);
        }

        setTimeout(() => {
          setMode(parsed.mode || "work");
          setTimeLeft(newTimeLeft);
          setIsActive(parsed.isActive || false);
        }, 0);
      } catch (err) {
        console.error("Failed to parse pomodoro state", err);
      }
    }
  }, []);

  // Save to local storage on change
  useEffect(() => {
    localStorage.setItem(
      "polaris_pomodoro",
      JSON.stringify({ mode, timeLeft, isActive, lastSaved: Date.now() })
    );
  }, [mode, timeLeft, isActive]);

  // Timer logic
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;

    if (isActive && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft((time) => time - 1);
      }, 1000);
    } else if (timeLeft === 0 && isActive) {
      setTimeout(() => setIsActive(false), 0);
      // Play a sound or show notification here if desired
      if (Notification.permission === "granted") {
        new Notification(t("timeIsUp"), {
          body: t("sessionFinished", { mode: t(mode) }),
        });
      }
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isActive, timeLeft, mode, t]);

  // Request notification permission
  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      "Notification" in window &&
      Notification.permission === "default"
    ) {
      Notification.requestPermission();
    }
  }, []);

  const toggleTimer = () => setIsActive(!isActive);

  const resetTimer = () => {
    setIsActive(false);
    setTimeLeft(MODES[mode].minutes * 60);
  };

  const changeMode = (newMode: Mode) => {
    setIsActive(false);
    setMode(newMode);
    setTimeLeft(MODES[newMode].minutes * 60);
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  return (
    <div className={styles.pomodoroContainer}>
      {isOpen && (
        <div className={styles.pomodoroWidget}>
          <div className={styles.header}>
            <div className={styles.title}>
              <Timer size={18} /> Pomodoro
            </div>
            <button className={styles.closeButton} onClick={() => setIsOpen(false)} aria-label={t("close")}>
              <X size={18} />
            </button>
          </div>

          <div className={styles.modeSelector}>
            <button
              className={`${styles.modeButton} ${mode === "work" ? styles.active : ""}`}
              onClick={() => changeMode("work")}
            >
              {t("focus")}
            </button>
            <button
              className={`${styles.modeButton} ${mode === "shortBreak" ? styles.active : ""}`}
              onClick={() => changeMode("shortBreak")}
            >
              {t("short")}
            </button>
            <button
              className={`${styles.modeButton} ${mode === "longBreak" ? styles.active : ""}`}
              onClick={() => changeMode("longBreak")}
            >
              {t("long")}
            </button>
          </div>

          <div className={styles.timerDisplay}>{formatTime(timeLeft)}</div>

          <div className={styles.controls}>
            <button className={`${styles.controlButton} ${styles.playButton}`} onClick={toggleTimer} aria-label={isActive ? t("pause") : t("play")}>
              {isActive ? <Pause size={24} fill="currentColor" /> : <Play size={24} fill="currentColor" />}
            </button>
            <button className={`${styles.controlButton} ${styles.resetButton}`} onClick={resetTimer} aria-label={t("reset")}>
              <RotateCcw size={20} />
            </button>
          </div>
        </div>
      )}

      <button className={`${styles.pomodoroToggle} ${isOpen ? styles.activeToggle : ''}`} onClick={() => setIsOpen(!isOpen)} aria-label="Pomodoro Timer">
        {isActive ? <Timer size={18} className={styles.activeTimer} /> : <Coffee size={18} />}
        <span className={isActive ? styles.activeTimer : ""}>{formatTime(timeLeft)}</span>
      </button>
    </div>
  );
}
