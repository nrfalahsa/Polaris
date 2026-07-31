"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  CheckSquare, 
  Clock, 
  Trash2, 
  Plus,
  Book,
  ArrowUpDown,
  Edit2
} from "lucide-react";
import styles from "./page.module.css";
import { createTask, updateTask, deleteTask } from "@/lib/actions";
import CustomSelect from "@/components/CustomSelect";
import Modal from "@/components/Modal";
import ConfirmDialog from "@/components/ConfirmDialog";
import { useTranslations, useLocale } from "next-intl";
import { toast } from "sonner";

export type Priority = "Low" | "Medium" | "High";

export interface Task {
  id: string;
  title: string;
  dateAdded: string; // from DB (createdAt)
  deadline: string;
  priority: string;
  subject?: string;
  completed: boolean;
}

type SortOption = "dateAdded" | "deadline" | "priority";

const getCountdownText = (deadline: string, completed: boolean, t: (key: string, values?: Record<string, string | number>) => string) => {
  if (completed) return { text: t("countdown.done"), color: 'var(--text-secondary)' };
  
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(deadline);
  target.setHours(0, 0, 0, 0);

  const diffTime = target.getTime() - today.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    return { text: t("countdown.overdue", { days: Math.abs(diffDays) }), color: 'var(--danger)' };
  } else if (diffDays === 0) {
    return { text: t("countdown.today"), color: 'var(--warning)' };
  } else if (diffDays === 1) {
    return { text: t("countdown.tomorrow"), color: 'var(--accent-highlight)' };
  } else {
    return { text: t("countdown.daysLeft", { days: diffDays }), color: 'var(--text-secondary)' }; // Default
  }
};

export default function TasksClient({ initialTasks, availableCourses = [] }: { initialTasks: Task[], availableCourses?: string[] }) {
  const t = useTranslations("tasks");
  const locale = useLocale();
  const [tasks, setTasks] = useState<Task[]>(initialTasks);
  const [mounted, setMounted] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>("dateAdded");
  
  // Form State
  const [title, setTitle] = useState("");
  const [deadline, setDeadline] = useState("");
  const [priority, setPriority] = useState<Priority>("Medium");
  const [subject, setSubject] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"add" | "edit">("add");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingTask, setDeletingTask] = useState<Task | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTasks(initialTasks);
  }, [initialTasks]);

  useEffect(() => {
    setTimeout(() => setMounted(true), 0);
  }, []);

  const openAddModal = () => {
    setModalMode("add");
    setEditingId(null);
    setTitle("");
    setDeadline("");
    setPriority("Medium");
    setSubject("");
    setIsModalOpen(true);
  };

  const openEditModal = (task: Task) => {
    setModalMode("edit");
    setEditingId(task.id);
    setTitle(task.title);
    setDeadline(task.deadline);
    setPriority(task.priority as Priority);
    setSubject(task.subject || "");
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !deadline) return;

    setIsSubmitting(true);
    try {
      if (modalMode === "add") {
        await createTask({
          title: title.trim(),
          deadline, 
          priority,
          subject: subject.trim() || undefined,
        });
      } else if (editingId) {
        await updateTask(editingId, {
          title: title.trim(),
          deadline, 
          priority,
          subject: subject.trim() || undefined,
        });
      }
      
      setTitle("");
      setDeadline("");
      setPriority("Medium");
      setSubject("");
      setIsModalOpen(false);
    } catch (e) {
      console.error(e);
      toast.error(t("errors.save"));
    } finally {
      setIsSubmitting(false);
    }
  };

  const toggleTask = async (id: string, currentStatus: boolean) => {
    // Optimistic update
    setTasks(tasks.map(t => t.id === id ? { ...t, completed: !currentStatus } : t));
    try {
      await updateTask(id, { completed: !currentStatus });
    } catch (e) {
      console.error(e);
      // Revert if error (Optional, simplistic version)
      setTasks(tasks.map(t => t.id === id ? { ...t, completed: currentStatus } : t));
    }
  };

  const handleDeleteTask = async () => {
    if (!deletingTask) return;

    setIsSubmitting(true);
    try {
      await deleteTask(deletingTask.id);
      setDeletingTask(null);
    } catch (e) {
      console.error(e);
      toast.error(t("errors.delete"));
    } finally {
      setIsSubmitting(false);
    }
  };

  const priorityWeight: Record<string, number> = { High: 3, Medium: 2, Low: 1 };

  const sortedTasks = [...tasks].sort((a, b) => {
    if (sortBy === "priority") {
      return (priorityWeight[b.priority] || 0) - (priorityWeight[a.priority] || 0);
    } else if (sortBy === "deadline") {
      return new Date(a.deadline).getTime() - new Date(b.deadline).getTime();
    } else {
      return new Date(b.dateAdded).getTime() - new Date(a.dateAdded).getTime();
    }
  });

  // Put completed tasks at the bottom
  const displayTasks = [
    ...sortedTasks.filter(t => !t.completed),
    ...sortedTasks.filter(t => t.completed)
  ];

  if (!mounted) {
    return (
      <div className={styles.container}>
        <div className={styles.header} style={{ justifyContent: 'space-between', opacity: 0.5 }}>
          <div style={{ height: '36px', width: '250px', background: 'var(--bg-secondary)', borderRadius: '8px', animation: 'pulse 1.5s infinite' }} />
          <div style={{ height: '36px', width: '120px', background: 'var(--bg-secondary)', borderRadius: '8px', animation: 'pulse 1.5s infinite' }} />
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '24px', opacity: 0.5 }}>
          <div style={{ height: '36px', width: '30%', background: 'var(--bg-secondary)', borderRadius: '8px', animation: 'pulse 1.5s infinite' }} />
          <div style={{ height: '36px', width: '20%', background: 'var(--bg-secondary)', borderRadius: '8px', animation: 'pulse 1.5s infinite' }} />
        </div>
        <div className={styles.taskList} style={{ opacity: 0.5 }}>
          {[1,2,3,4].map(i => <div key={i} style={{ height: '80px', width: '100%', background: 'var(--bg-secondary)', borderRadius: '12px', animation: 'pulse 1.5s infinite', marginBottom: '12px' }} />)}
        </div>
      </div>
    );
  }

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

      <div className={styles.taskControls}>
        <div className={styles.sortControl}>
          <ArrowUpDown size={16} className={styles.sortIcon} />
          <span className={styles.sortLabel}>{t("sortBy")}</span>
          <div className={styles.selectWrapper} style={{ minWidth: '200px' }}>
            <CustomSelect
              value={sortBy}
              size="small"
              onChange={(v) => setSortBy(v as SortOption)}
              options={[
                { label: t("sortNewest"), value: "dateAdded" },
                { label: t("sortDeadline"), value: "deadline" },
                { label: t("sortPriority"), value: "priority" }
              ]}
            />
          </div>
        </div>
        <button 
          className={styles.submitBtn} 
          onClick={openAddModal}
          style={{ width: "auto", margin: 0, padding: "0.5rem 1.25rem" }}
        >
          <Plus size={18} /> {t("addTaskBtn")}
        </button>
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={modalMode === "add" ? t("modal.addTitle") : t("modal.editTitle")}
      >
        <form onSubmit={handleSubmit} className={styles.modalForm}>
          <div className={styles.formGroup}>
            <label className={styles.label} htmlFor="title">{t("modal.taskTitle")}</label>
            <input 
              type="text" 
              id="title"
              className={styles.input} 
              placeholder={t("modal.titlePlaceholder")}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          <div className={styles.formRow}>
            <div className={styles.formGroup}>
              <label className={styles.label} htmlFor="deadline">{t("modal.deadline")}</label>
              <input 
                type="date" 
                id="deadline"
                className={`${styles.input} ${styles.dateInput}`} 
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                required
              />
            </div>
            
            <div className={styles.formGroup}>
              <label className={styles.label} htmlFor="priority">{t("modal.priority")}</label>
              <CustomSelect
                value={priority}
                onChange={(v) => setPriority(v as Priority)}
                options={[
                  { label: t("priority.highLabel"), value: "High" },
                  { label: t("priority.mediumLabel"), value: "Medium" },
                  { label: t("priority.lowLabel"), value: "Low" }
                ]}
              />
            </div>
          </div>

          <div className={styles.formGroup}>
            <label className={styles.label} htmlFor="subject">{t("modal.subject")}</label>
            <CustomSelect
              value={subject}
              onChange={(v) => setSubject(v)}
              options={availableCourses}
              allowCustom={true}
              placeholder={t("modal.subjectPlaceholder")}
            />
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
              {isSubmitting ? t("modal.saving") : (modalMode === "add" ? t("modal.addBtn") : t("modal.saveBtn"))}
            </button>
          </div>
        </form>
      </Modal>

      <div className={styles.taskList}>
        <AnimatePresence>
          {displayTasks.length === 0 ? (
            <motion.div 
              className={styles.emptyState}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <CheckSquare size={48} className={styles.emptyIcon} />
              <h3>{t("emptyState.title")}</h3>
              <p>{t("emptyState.desc")}</p>
            </motion.div>
          ) : (
            displayTasks.map((task) => (
              <motion.div
                key={task.id}
                layout
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.2 } }}
                className={`${styles.taskCard} ${task.completed ? styles.taskCardCompleted : ''}`}
              >
                <div className={styles.checkboxContainer}>
                  <input 
                    type="checkbox" 
                    className={styles.checkbox}
                    checked={task.completed}
                    onChange={() => toggleTask(task.id, task.completed)}
                    aria-label={t("actions.markDone", { title: task.title })}
                  />
                </div>
                
                <div className={styles.taskContent}>
                  <h3 className={`${styles.taskTitle} ${task.completed ? styles.taskTitleCompleted : ''}`}>
                    {task.title}
                  </h3>
                  <div className={styles.taskMeta}>
                    <span className={styles.metaItem}>
                      <Clock size={14} /> 
                      {new Date(task.deadline).toLocaleDateString(locale === 'id' ? 'id-ID' : 'en-US', {
                        day: 'numeric', month: 'short'
                      })}
                      <span style={{
                        marginLeft: '8px', 
                        fontSize: '0.75rem', 
                        fontWeight: 600, 
                        color: getCountdownText(task.deadline, task.completed, t).color,
                        background: 'var(--surface-hover)',
                        padding: '2px 8px',
                        borderRadius: '12px'
                      }}>
                        {getCountdownText(task.deadline, task.completed, t).text}
                      </span>
                    </span>
                    
                    {task.subject && (
                      <span className={styles.metaItem}>
                        <Book size={14} />
                        {task.subject}
                      </span>
                    )}

                    <span className={`${styles.badge} ${styles['badge' + task.priority]}`}>
                      {t(`priority.${task.priority}`)}
                    </span>
                  </div>
                </div>

                <div style={{ display: "flex", gap: "4px" }}>
                  <button 
                    className={styles.editBtn}
                    onClick={() => openEditModal(task)}
                    aria-label={t("actions.edit")}
                  >
                    <Edit2 size={18} />
                  </button>
                  <button 
                    className={styles.deleteBtn}
                    onClick={() => setDeletingTask(task)}
                    aria-label={t("actions.delete")}
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </motion.div>
            ))
          )}
        </AnimatePresence>
      </div>

      <ConfirmDialog
        isOpen={!!deletingTask}
        title={t("deleteDialog.title")}
        description={t("deleteDialog.desc", { title: deletingTask?.title ?? "" })}
        confirmLabel={t("deleteDialog.confirm")}
        isLoading={isSubmitting}
        onCancel={() => setDeletingTask(null)}
        onConfirm={handleDeleteTask}
      />
    </div>
  );
}
