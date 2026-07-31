"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Clock,
  MapPin,
  User,
  SearchX,
  Plus,
  Edit2,
  Trash2,
  Palette
} from "lucide-react";
import styles from "./page.module.css";
import Modal from "@/components/Modal";
import CustomSelect from "@/components/CustomSelect";
import ConfirmDialog from "@/components/ConfirmDialog";
import { createSchedule, updateSchedule, deleteSchedule } from "@/lib/actions";
import CourseCustomizerModal, { PRESET_ICONS_MAP } from "@/components/CourseCustomizerModal";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

export type DayOfWeek =
  | "Senin"
  | "Selasa"
  | "Rabu"
  | "Kamis"
  | "Jumat"
  | "Sabtu"
  | "Minggu";

export interface ClassSchedule {
  id: string;
  day: DayOfWeek | string;
  subject: string;
  lecturer: string;
  room: string;
  startTime: string;
  endTime: string;
}

const DAYS: DayOfWeek[] = [
  "Senin",
  "Selasa",
  "Rabu",
  "Kamis",
  "Jumat",
  "Sabtu",
  "Minggu",
];

export default function ScheduleClient({
  initialSchedules,
  courseSettings = {},
}: {
  initialSchedules: ClassSchedule[];
  courseSettings?: Record<string, { color: string; icon: string }>;
}) {
  const t = useTranslations("schedule");
  const [schedule, setSchedule] = useState<ClassSchedule[]>(initialSchedules);
  const [activeDay, setActiveDay] = useState<DayOfWeek>(() => {
    if (typeof window === "undefined") return "Senin";
    const todayIndex = new Date().getDay();
    const todayMap: Record<number, DayOfWeek> = {
      1: "Senin", 2: "Selasa", 3: "Rabu", 4: "Kamis", 5: "Jumat", 6: "Sabtu", 0: "Minggu",
    };
    return todayMap[todayIndex] || "Senin";
  });
  const [viewMode, setViewMode] = useState<"daily" | "all">("daily");
  const [mounted, setMounted] = useState(false);

  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"add" | "edit">("add");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [customizingCourse, setCustomizingCourse] = useState<string | null>(null);
  const [deletingSchedule, setDeletingSchedule] = useState<ClassSchedule | null>(null);

  // Form states
  const [formData, setFormData] = useState({
    day: "Senin",
    subject: "",
    lecturer: "",
    room: "",
    startTime: "",
    endTime: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const calculateDuration = (start: string, end: string) => {
    if (!start || !end) return "";
    const [startH, startM] = start.split(":").map(Number);
    const [endH, endM] = end.split(":").map(Number);
    const diff = endH * 60 + endM - (startH * 60 + startM);
    if (diff <= 0) return "";
    const h = Math.floor(diff / 60);
    const m = diff % 60;
    if (h > 0 && m > 0) return t("duration.hourAndMinute", { h, m });
    if (h > 0) return t("duration.hour", { h });
    return t("duration.minute", { m });
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSchedule(initialSchedules);
  }, [initialSchedules]);

  useEffect(() => {
    setTimeout(() => setMounted(true), 0);
  }, []);

  const openAddModal = () => {
    setModalMode("add");
    setEditingId(null);
    setFormData({
      day: activeDay,
      subject: "",
      lecturer: "",
      room: "",
      startTime: "",
      endTime: "",
    });
    setIsModalOpen(true);
  };

  const openEditModal = (cls: ClassSchedule) => {
    setModalMode("edit");
    setEditingId(cls.id);
    setFormData({
      day: cls.day,
      subject: cls.subject,
      lecturer: cls.lecturer,
      room: cls.room,
      startTime: cls.startTime,
      endTime: cls.endTime,
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      if (modalMode === "add") {
        await createSchedule({
          day: formData.day,
          course: formData.subject,
          startTime: formData.startTime,
          endTime: formData.endTime,
          lecturer: formData.lecturer,
          room: formData.room,
        });
      } else if (editingId) {
        await updateSchedule(editingId, {
          day: formData.day,
          course: formData.subject,
          startTime: formData.startTime,
          endTime: formData.endTime,
          lecturer: formData.lecturer,
          room: formData.room,
        });
      }
      setIsModalOpen(false);
    } catch (error) {
      console.error(error);
      toast.error(t("errorSave"));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingSchedule) return;

    setIsSubmitting(true);
    try {
      await deleteSchedule(deletingSchedule.id);
      setDeletingSchedule(null);
    } catch (error) {
      console.error(error);
      toast.error(t("errorDelete"));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!mounted) {
    return (
      <div className={styles.container}>
        <div className={styles.header} style={{ justifyContent: 'space-between', opacity: 0.5 }}>
          <div style={{ height: '36px', width: '200px', background: 'var(--bg-secondary)', borderRadius: '8px', animation: 'pulse 1.5s infinite' }} />
          <div style={{ height: '36px', width: '120px', background: 'var(--bg-secondary)', borderRadius: '8px', animation: 'pulse 1.5s infinite' }} />
        </div>
        <div className={styles.tabs} style={{ gap: '8px', opacity: 0.5 }}>
          {[1,2,3,4,5,6].map(i => <div key={i} style={{ height: '40px', width: '60px', background: 'var(--bg-secondary)', borderRadius: '20px', animation: 'pulse 1.5s infinite' }} />)}
        </div>
        <div className={styles.scheduleGrid} style={{ opacity: 0.5 }}>
          {[1,2,3].map(i => <div key={i} style={{ height: '120px', width: '100%', background: 'var(--bg-secondary)', borderRadius: '12px', animation: 'pulse 1.5s infinite' }} />)}
        </div>
      </div>
    );
  }

  const currentClasses = schedule
    .filter((c) => c.day === activeDay)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <motion.h1
          className={styles.title}
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          {t("title")}
        </motion.h1>
        <motion.p
          className={styles.subtitle}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.1 }}
        >
          {t("subtitle")}
        </motion.p>
      </div>

      <div className={styles.controls}>
        <motion.div
          className={styles.viewToggle}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
        >
          <button
            className={`${styles.viewBtn} ${viewMode === "daily" ? styles.viewActive : ""}`}
            onClick={() => setViewMode("daily")}
          >
            {t("viewDaily")}
          </button>
          <button
            className={`${styles.viewBtn} ${viewMode === "all" ? styles.viewActive : ""}`}
            onClick={() => setViewMode("all")}
          >
            {t("viewAll")}
          </button>
        </motion.div>

        <button className={styles.primaryBtn} onClick={openAddModal}>
          <Plus size={18} /> {t("addSchedule")}
        </button>
      </div>

      {viewMode === "daily" && (
        <motion.div
          className={styles.tabsContainer}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <div className={styles.tabs}>
            {DAYS.map((day) => (
              <button
                key={day}
                className={`${styles.tabBtn} ${activeDay === day ? styles.tabActive : ""}`}
                onClick={() => setActiveDay(day)}
              >
                {activeDay === day && (
                  <div className={styles.activeTabIndicator} />
                )}
                <span className={styles.tabText}>{t(`days.${day}`)}</span>
              </button>
            ))}
          </div>
        </motion.div>
      )}

      <div className={styles.scheduleList}>
        <AnimatePresence mode="wait">
          {viewMode === "daily" ? (
            currentClasses.length === 0 ? (
              <motion.div
                key="empty"
                className={styles.emptyState}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.2 }}
              >
                <SearchX size={48} className={styles.emptyIcon} />
                <h3>{t("emptyState.title")}</h3>
                <p>
                  {t("emptyState.desc", { day: t(`days.${activeDay}`) })}
                </p>
              </motion.div>
            ) : (
              <motion.div
                key="list-daily"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className={styles.scheduleList}
              >
                {currentClasses.map((cls, index) => (
                  <motion.div
                    key={cls.id}
                    className={styles.classCard}
                    style={{
                      '--custom-color': courseSettings[cls.subject]?.color || 'var(--accent-highlight)',
                      '--custom-bg': courseSettings[cls.subject]?.color 
                        ? `${courseSettings[cls.subject].color}1A` 
                        : 'var(--surface-card)'
                    } as React.CSSProperties}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                  >
                    <div className={styles.timeCol}>
                      <span className={styles.timeText}>{cls.startTime}</span>
                      <span className={styles.timeSub}>
                        {t("until", { endTime: cls.endTime })}
                      </span>
                      <span className={styles.timeDuration}>
                        <Clock size={12} />{" "}
                        {calculateDuration(cls.startTime, cls.endTime)}
                      </span>
                    </div>
                    <div className={styles.detailsCol}>
                      <h3 className={styles.subjectName}>
                        {(() => {
                          const iconName = courseSettings[cls.subject]?.icon;
                          const IconComp = iconName ? PRESET_ICONS_MAP[iconName] : null;
                          return IconComp ? <IconComp size={18} style={{ marginRight: 8, verticalAlign: 'text-bottom' }} /> : null;
                        })()}
                        {cls.subject}
                      </h3>
                      <div className={styles.metaInfo}>
                        <span className={styles.metaItem}>
                          <User size={16} className={styles.metaIcon} />
                          {cls.lecturer || "-"}
                        </span>
                        <span className={styles.metaItem}>
                          <MapPin size={16} className={styles.metaIcon} />
                          {cls.room || "-"}
                        </span>
                      </div>
                    </div>
                    <div className={styles.actionControls} style={{ display: "flex", alignItems: "center", gap: "8px", padding: "16px" }}>
                      <button className={styles.editBtn} onClick={() => setCustomizingCourse(cls.subject)} aria-label={t("actions.customize")} title={t("actions.customizeTitle")}><Palette size={18} /></button>
                      <button className={styles.editBtn} onClick={() => openEditModal(cls)} aria-label={t("actions.edit")}><Edit2 size={18} /></button>
                      <button className={styles.deleteBtn} onClick={() => setDeletingSchedule(cls)} aria-label={t("actions.delete")}><Trash2 size={18} /></button>
                    </div>
                  </motion.div>
                ))}
              </motion.div>
            )
          ) : (
            <motion.div
              key="list-all"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className={styles.allDaysContainer}
            >
              {DAYS.map((day) => {
                const dayClasses = schedule
                  .filter((c) => c.day === day)
                  .sort((a, b) => a.startTime.localeCompare(b.startTime));

                if (dayClasses.length === 0) return null;

                return (
                  <div key={day} className={styles.dayGroup}>
                    <h2 className={styles.dayHeader}>{t(`days.${day}`)}</h2>
                    <div className={styles.scheduleList}>
                      {dayClasses.map((cls) => (
                        <div key={cls.id} className={styles.classCard} style={{
                          '--custom-color': courseSettings[cls.subject]?.color || 'var(--accent-highlight)',
                          '--custom-bg': courseSettings[cls.subject]?.color 
                            ? `${courseSettings[cls.subject].color}1A` 
                            : 'var(--surface-card)'
                        } as React.CSSProperties}>
                          <div className={styles.timeCol}>
                            <span className={styles.timeText}>
                              {cls.startTime}
                            </span>
                            <span className={styles.timeSub}>
                              {t("until", { endTime: cls.endTime })}
                            </span>
                            <span className={styles.timeDuration}>
                              <Clock size={12} />{" "}
                              {calculateDuration(cls.startTime, cls.endTime)}
                            </span>
                          </div>
                          <div className={styles.detailsCol}>
                            <h3 className={styles.subjectName}>
                              {(() => {
                                const iconName = courseSettings[cls.subject]?.icon;
                                const IconComp = iconName ? PRESET_ICONS_MAP[iconName] : null;
                                return IconComp ? <IconComp size={18} style={{ marginRight: 8, verticalAlign: 'text-bottom' }} /> : null;
                              })()}
                              {cls.subject}
                            </h3>
                            <div className={styles.metaInfo}>
                              <span className={styles.metaItem}>
                                <User size={16} className={styles.metaIcon} />
                                {cls.lecturer || "-"}
                              </span>
                              <span className={styles.metaItem}>
                                <MapPin size={16} className={styles.metaIcon} />
                                {cls.room || "-"}
                              </span>
                            </div>
                          </div>
                          <div className={styles.actionControls} style={{ display: "flex", alignItems: "center", gap: "8px", padding: "16px" }}>
                            <button className={styles.editBtn} onClick={() => setCustomizingCourse(cls.subject)} aria-label={t("actions.customize")} title={t("actions.customizeTitle")}><Palette size={18} /></button>
                            <button className={styles.editBtn} onClick={() => openEditModal(cls)} aria-label={t("actions.edit")}><Edit2 size={18} /></button>
                            <button className={styles.deleteBtn} onClick={() => setDeletingSchedule(cls)} aria-label={t("actions.delete")}><Trash2 size={18} /></button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={modalMode === "add" ? t("modal.addTitle") : t("modal.editTitle")}
      >
        <form onSubmit={handleSubmit} className={styles.modalForm}>
          <div className={styles.formGroup}>
            <label className={styles.label} htmlFor="schedule-subject">{t("modal.subject")}</label>
            <input 
              id="schedule-subject"
              required
              type="text" 
              className={styles.input}
              value={formData.subject} 
              onChange={e => setFormData({...formData, subject: e.target.value})}
            />
          </div>
          <div className={styles.formGroup}>
            <label className={styles.label} htmlFor="schedule-lecturer">{t("modal.lecturer")}</label>
            <input 
              id="schedule-lecturer"
              type="text" 
              className={styles.input}
              value={formData.lecturer} 
              onChange={e => setFormData({...formData, lecturer: e.target.value})}
            />
          </div>
          <div className={styles.formGroup}>
            <label className={styles.label} htmlFor="schedule-room">{t("modal.room")}</label>
            <input 
              id="schedule-room"
              type="text" 
              className={styles.input}
              value={formData.room} 
              onChange={e => setFormData({...formData, room: e.target.value})}
            />
          </div>
          <div className={styles.scheduleTimeGrid}>
            <div className={styles.formGroup}>
              <label className={styles.label} htmlFor="schedule-day">{t("modal.day")}</label>
              <CustomSelect
                id="schedule-day"
                required
                value={formData.day} 
                onChange={v => setFormData({...formData, day: v as DayOfWeek})}
                options={DAYS.map(d => ({ label: t(`days.${d}`), value: d }))}
              />
            </div>
            <div className={styles.formGroup}>
              <label className={styles.label} htmlFor="schedule-start-time">{t("modal.startTime")}</label>
              <input 
                id="schedule-start-time"
                required
                type="time" 
                className={`${styles.input} ${styles.timeInput}`}
                value={formData.startTime} 
                onChange={e => setFormData({...formData, startTime: e.target.value})}
              />
            </div>
            <div className={styles.formGroup}>
              <label className={styles.label} htmlFor="schedule-end-time">{t("modal.endTime")}</label>
              <input 
                id="schedule-end-time"
                required
                type="time" 
                className={`${styles.input} ${styles.timeInput}`}
                value={formData.endTime} 
                onChange={e => setFormData({...formData, endTime: e.target.value})}
              />
            </div>
          </div>
          <div className={styles.modalActions}>
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className={styles.secondaryBtn}
            >
              {t("modal.cancel")}
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className={styles.saveBtn}
            >
              {isSubmitting ? t("modal.saving") : t("modal.save")}
            </button>
          </div>
        </form>
      </Modal>

      {customizingCourse && (
        <CourseCustomizerModal
          courseName={customizingCourse}
          initialColor={courseSettings[customizingCourse]?.color}
          initialIcon={courseSettings[customizingCourse]?.icon}
          onClose={() => setCustomizingCourse(null)}
        />
      )}

      <ConfirmDialog
        isOpen={!!deletingSchedule}
        title={t("deleteDialog.title")}
        description={t("deleteDialog.desc", { subject: deletingSchedule?.subject ?? "" })}
        confirmLabel={t("deleteDialog.confirmLabel")}
        isLoading={isSubmitting}
        onCancel={() => setDeletingSchedule(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
