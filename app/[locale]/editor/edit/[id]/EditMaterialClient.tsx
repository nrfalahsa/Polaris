"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { updateMaterial } from "@/lib/actions";
import styles from "../../editor.module.css";
import { marked } from "marked";
import MateriRenderer from "@/components/MateriRenderer";
import { EditorLoadingFallback } from "@/components/EditorLoadingFallback";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

const Editor = dynamic(() => import("@/components/Editor"), {
  ssr: false,
  loading: () => (
    <EditorLoadingFallback className={styles.loadingEditor} variant="editor" />
  ),
});

const MonacoEditor = dynamic(() => import("@monaco-editor/react"), {
  ssr: false,
  loading: () => (
    <EditorLoadingFallback className={styles.loadingEditor} variant="code" />
  ),
});

export default function EditMaterialClient({
  initialData,
  materialId,
}: {
  initialData: { title: string; contentHtml: string; tags: string | null; course: string; semester: number; isFullApp: boolean | null };
  materialId: string;
}) {
  const router = useRouter();

  let initialRaw = initialData.contentHtml.trim();
  const isWrapped = initialRaw.startsWith('<textarea class="polaris-viz"') && initialRaw.endsWith('</textarea>');
  if (isWrapped) {
    initialRaw = initialRaw.replace(/^<textarea class="polaris-viz" style="display: none;">\n?/, '').replace(/\n?<\/textarea>$/, '');
  }
  
  const isRawMode = initialRaw.startsWith('<!-- POLARIS_RAW_HTML -->');
  if (isRawMode) {
    initialRaw = initialRaw.replace(/^<!-- POLARIS_RAW_HTML -->\n?/, '');
  }

  // Use the DB isFullApp column as source of truth; fall back to wrapper detection for old data
  const initialIsFullApp = initialData.isFullApp ?? isWrapped;

  const [title, setTitle] = useState(initialData.title);
  const [contentHtml, setContentHtml] = useState(initialRaw);
  const [tags, setTags] = useState(initialData.tags || "");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [mode, setMode] = useState<"visual" | "raw" | "preview">("raw"); // Default to raw if editing to preserve HTML
  const [parseMarkdown, setParseMarkdown] = useState(!isRawMode);
  const [isFullApp, setIsFullApp] = useState(initialIsFullApp);
  const [isFullAppEnforced, setIsFullAppEnforced] = useState(initialIsFullApp); // soft-lock flag
  const [showUncheckModal, setShowUncheckModal] = useState(false);
  const t = useTranslations("editor");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !contentHtml) return;

    setIsSubmitting(true);
    try {
      let finalContentHtml = parseMarkdown
        ? await marked.parse(contentHtml)
        : `<!-- POLARIS_RAW_HTML -->\n${contentHtml}`;

      if (isFullApp) {
        // Tambahkan wrapper jika belum ada
        if (!finalContentHtml.includes('class="polaris-viz"')) {
          finalContentHtml = `<textarea class="polaris-viz" style="display: none;">\n${finalContentHtml}\n</textarea>`;
        }
      } else {
        // Hapus wrapper jika user sengaja uncheck
        finalContentHtml = finalContentHtml
          .replace(/^<textarea class="polaris-viz"[^>]*>\n?/, '')
          .replace(/\n?<\/textarea>$/, '');
      }

      await updateMaterial(materialId, {
        title,
        contentHtml: finalContentHtml,
        tags,
        isFullApp,
      });
      router.push(
        `/${initialData.semester === 1 ? "semester-1" : `semester-${initialData.semester}`}/${initialData.course}`,
      );
    } catch (err) {
      console.error(err);
      toast.error(t("saveErrorEdit"));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className={styles.editorContainer}>
      <div className={styles.headerRow}>
        <h1 className={styles.pageTitle}>{t("titleEdit")}</h1>
      </div>

      <form onSubmit={handleSubmit}>
        <div className={styles.formGrid}>
          <div className={styles.formGroup}>
            <label className={styles.label} htmlFor="edit-material-title">{t("titleLabel")}</label>
            <input
              id="edit-material-title"
              required
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className={styles.input}
            />
          </div>
          <div className={styles.formGroup}>
            <label className={styles.label} htmlFor="edit-material-course">
              {t("courseDisabled")}
            </label>
            <input
              id="edit-material-course"
              disabled
              type="text"
              value={initialData.course}
              className={styles.input}
            />
          </div>
          <div className={styles.formGroup}>
            <label className={styles.label} htmlFor="edit-material-semester">{t("semesterDisabled")}</label>
            <input
              id="edit-material-semester"
              disabled
              type="text"
              value={`Semester ${initialData.semester}`}
              className={styles.input}
            />
          </div>
          <div className={styles.formGroup}>
            <label className={styles.label} htmlFor="edit-material-tags">{t("tagsLabel")}</label>
            <input
              id="edit-material-tags"
              type="text"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              className={styles.input}
            />
          </div>
        </div>

        <div className={styles.editorSection}>
          <div className={styles.editorHeader}>
            <label className={styles.label}>{t("contentLabel")}</label>
            <div className={styles.modeToggle}>
              <button
                type="button"
                onClick={() => setMode("visual")}
                className={`${styles.modeButton} ${mode === "visual" ? styles.modeActive : ""}`}
              >
                {t("tabVisual")}
              </button>
              <button
                type="button"
                onClick={() => setMode("raw")}
                className={`${styles.modeButton} ${mode === "raw" ? styles.modeActive : ""}`}
              >
                {t("tabRaw")}
              </button>
              <button
                type="button"
                onClick={() => setMode("preview")}
                className={`${styles.modeButton} ${mode === "preview" ? styles.modeActive : ""}`}
              >
                {t("tabPreview")}
              </button>
            </div>
          </div>

          {mode === "visual" ? (
            <div className={styles.visualWarning}>
              <small>
                {t.rich("visualWarning", {
                  strong: (chunks) => <strong>{chunks}</strong>
                })}
              </small>
              <Editor content={contentHtml} onChange={setContentHtml} />
            </div>
          ) : mode === "raw" ? (
            <div
              style={{ display: "flex", flexDirection: "column", gap: "8px" }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  padding: "8px",
                  backgroundColor: "var(--surface-hover)",
                  borderRadius: "6px",
                }}
              >
                <input
                  type="checkbox"
                  id="parseMd"
                  checked={parseMarkdown}
                  onChange={(e) => setParseMarkdown(e.target.checked)}
                />
                <label
                  htmlFor="parseMd"
                  style={{ fontSize: "0.9rem", cursor: "pointer" }}
                >
                  {t("rawMarkdownToggle")}
                </label>
              </div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  padding: "8px",
                  backgroundColor: "var(--surface-hover)",
                  borderRadius: "6px",
                }}
              >
                <input
                  type="checkbox"
                  id="fullApp"
                  checked={isFullApp}
                  onChange={(e) => {
                    if (isFullAppEnforced && !e.target.checked) {
                      // Tampilkan modal konfirmasi sebelum uncheck
                      setShowUncheckModal(true);
                    } else {
                      setIsFullApp(e.target.checked);
                    }
                  }}
                />
                <label
                  htmlFor="fullApp"
                  style={{ fontSize: "0.9rem", cursor: "pointer" }}
                >
                  {t("fullAppToggle")}
                </label>
              </div>
              <div className={styles.rawTextareaContainer} style={{ height: '500px', border: '1px solid var(--border-color)', borderRadius: '6px', overflow: 'hidden' }}>
                <MonacoEditor
                  height="100%"
                  defaultLanguage="html"
                  value={contentHtml}
                  onChange={(value) => setContentHtml(value || "")}
                  theme="vs-dark"
                  options={{
                    minimap: { enabled: false },
                    wordWrap: 'on',
                    fontSize: 14,
                    lineNumbers: 'on',
                    tabSize: 2,
                    insertSpaces: true,
                    formatOnType: true,
                    formatOnPaste: true,
                    scrollBeyondLastLine: false,
                  }}
                />
              </div>
            </div>
          ) : (
            <div className={styles.previewContainer}>
              <MateriRenderer
                htmlContent={(() => {
                  let html = parseMarkdown
                    ? (marked.parse(contentHtml) as string)
                    : contentHtml;
                  if (isFullApp && !html.includes('class="polaris-viz"')) {
                    html = `<textarea class="polaris-viz" style="display: none;">\n${html}\n</textarea>`;
                  }
                  return html;
                })()}
                slug="preview"
                title={title || t("titleLabel")}
                semester={String(initialData.semester)}
                matkul={initialData.course}
                matkulLabel={initialData.course}
                userId="preview"
              />
            </div>
          )}
        </div>

        <div className={styles.submitArea}>
          <button
            type="submit"
            disabled={isSubmitting || !contentHtml}
            className={styles.submitButton}
          >
            {isSubmitting ? t("saving") : t("saveChangesBtn")}
          </button>
        </div>

        {/* Soft-Lock Confirmation Modal */}
        {showUncheckModal && (
          <div className={styles.modalOverlay}>
            <div className={styles.modalContent}>
              <h3>{t("confirmUncheckTitle")}</h3>
              <p>{t("confirmUncheckMessage")}</p>
              <div className={styles.modalButtons}>
                <button
                  className={styles.modalButtonCancel}
                  onClick={() => {
                    // Cancel: keep checkbox checked
                    setShowUncheckModal(false);
                    setIsFullApp(true);
                  }}
                >
                  {t("cancel")}
                </button>
                <button
                  className={styles.modalButtonProceed}
                  onClick={() => {
                    // Proceed: user sudah sadar risikonya, biarkan tanpa iframe
                    setShowUncheckModal(false);
                    setIsFullApp(false);
                    setIsFullAppEnforced(false);
                  }}
                >
                  {t("proceed")}
                </button>
              </div>
            </div>
          </div>
        )}
      </form>
    </div>
  );
}
