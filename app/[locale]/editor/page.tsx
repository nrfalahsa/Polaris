"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { createMaterial, getUniqueCourses } from "@/lib/actions";
import { Upload } from "lucide-react";
import styles from "./editor.module.css";
import { marked } from "marked";
import MateriRenderer from "@/components/MateriRenderer";
import CustomSelect from "@/components/CustomSelect";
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

export default function EditorPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const semesterRef = useRef<HTMLDivElement>(null);

  const [title, setTitle] = useState("");
  const [semester, setSemester] = useState("1");
  const [course, setCourse] = useState("");
  const [contentHtml, setContentHtml] = useState("");
  const [tags, setTags] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [mode, setMode] = useState<"visual" | "raw" | "preview">("visual");
  const [parseMarkdown, setParseMarkdown] = useState(true);
  const [isFullApp, setIsFullApp] = useState(false);
  const [isFullAppEnforced, setIsFullAppEnforced] = useState(false);
  const [showUncheckModal, setShowUncheckModal] = useState(false);
  const [existingCourses, setExistingCourses] = useState<string[]>([]);
  const [existingSemesters, setExistingSemesters] = useState<number[]>([1, 2, 3, 4, 5, 6, 7, 8]);
  const t = useTranslations("editor");

  // Derived value (not state): real-time validation for custom semester.
  // Computing this during render avoids an extra setState-in-effect render
  // pass — the value depends only on `semester`, so there's nothing to
  // "synchronize" with an external system here.
  const parsedSemester = parseInt(semester);
  const semesterError =
    semester.trim() !== "" && (isNaN(parsedSemester) || parsedSemester < 1 || parsedSemester > 100)
      ? t("invalidSemester")
      : "";

  useEffect(() => {
    getUniqueCourses().then(data => {
      const all = data.flatMap(d => d.courses);
      setExistingCourses([...new Set(all)]);

      const semesters = data.map(d => d.semester);
      const allSemesters = new Set([1, 2, 3, 4, 5, 6, 7, 8, ...semesters]);
      setExistingSemesters(Array.from(allSemesters).sort((a, b) => a - b));
    }).catch(console.error);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !course || !contentHtml) return;

    // Validate semester is a valid integer between 1-100. `semesterError`
    // (derived above from `semester`) already reflects this; just block
    // submission and scroll the user to the field so they see it.
    if (semesterError) {
      semesterRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    setIsSubmitting(true);
    try {
      // Only parse as markdown if the toggle is checked
      let finalContentHtml = parseMarkdown
        ? await marked.parse(contentHtml)
        : `<!-- POLARIS_RAW_HTML -->\n${contentHtml}`;

      if (isFullApp) {
        if (!finalContentHtml.includes('class="polaris-viz"')) {
          finalContentHtml = `<textarea class="polaris-viz" style="display: none;">\n${finalContentHtml}\n</textarea>`;
        }
      }

      await createMaterial({
        title,
        semester: parseInt(semester),
        course,
        contentHtml: finalContentHtml,
        tags,
      });
      router.push("/");
    } catch (err) {
      console.error(err);
      toast.error(t("saveErrorAdd"));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      if (text) {
        const textLower = text.toLowerCase().trimStart();
        const isMd = file.name.endsWith('.md');

        // Dokumen HTML lengkap: punya <!DOCTYPE html> atau tag <html ...>
        const isFullHtmlDoc =
          !isMd &&
          (textLower.startsWith('<!doctype html') ||
            textLower.startsWith('<html') ||
            (textLower.includes('<html') && textLower.includes('<body')));

        // Cek apakah ini adalah export dari Polaris (punya wrapper materi-content)
        const startIndex = textLower.indexOf('<div class="materi-content">');
        const endIndex = textLower.lastIndexOf('</div>');
        const isPolarisExport = startIndex !== -1 && endIndex !== -1 && endIndex > startIndex;

        if (isPolarisExport) {
          // Export dari Polaris — ambil isi dalamnya saja
          const innerContent = text.substring(startIndex + 28, endIndex).trim();
          setContentHtml(innerContent);
          setIsFullApp(false);
          setIsFullAppEnforced(false);
          setParseMarkdown(true); // Polaris export biasanya sudah HTML, tapi biarkan user memilih
        } else if (isFullHtmlDoc) {
          // File HTML lengkap (misal visualizer, game, animasi)
          setContentHtml(text);
          setIsFullApp(true);
          setIsFullAppEnforced(true);
          setParseMarkdown(false);
        } else {
          // Markdown murni atau partial HTML — bukan full app
          setContentHtml(text);
          setIsFullApp(false);
          setIsFullAppEnforced(false);
          setParseMarkdown(isMd); // Aktifkan parsing Markdown jika file .md
        }

        setMode('raw');
      }
    };
    reader.readAsText(file);

    // Reset input so the same file can be uploaded again if needed
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  return (
    <div className={styles.editorContainer}>
      <div className={styles.headerRow}>
        <h1 className={styles.pageTitle}>{t("titleAdd")}</h1>
        <div>
          <input
            type="file"
            accept=".html,.md"
            ref={fileInputRef}
            onChange={handleFileUpload}
            style={{ display: "none" }}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className={styles.uploadButton}
          >
            <Upload size={16} /> {t("uploadBtn")}
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <div className={styles.formGrid}>
          <div className={styles.formGroup}>
            <label className={styles.label} htmlFor="new-material-title">{t("titleLabel")}</label>
            <input
              id="new-material-title"
              required
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className={styles.input}
              placeholder={t("titlePlaceholder")}
            />
          </div>
          <div className={styles.formGroup}>
            <label className={styles.label} htmlFor="new-material-course">{t("courseLabel")}</label>
            <CustomSelect
              id="new-material-course"
              required
              value={course}
              onChange={setCourse}
              options={existingCourses}
              allowCustom={true}
              placeholder={t("coursePlaceholder")}
            />
          </div>
          <div className={styles.formGroup} ref={semesterRef}>
            <label className={styles.label} htmlFor="new-material-semester">{t("semesterLabel")}</label>
            <CustomSelect
              id="new-material-semester"
              value={semester}
              onChange={setSemester}
              allowCustom={true}
              options={existingSemesters.map(n => ({
                label: t("semesterFormat", { n }),
                value: n.toString()
              }))}
              className={semesterError ? styles.selectError : ""}
            />
            {semesterError && (
              <span className={styles.errorMessage} style={{ color: "var(--danger)", fontSize: "0.8rem", marginTop: "4px", display: "block" }}>
                {semesterError}
              </span>
            )}
          </div>
          <div className={styles.formGroup}>
            <label className={styles.label} htmlFor="new-material-tags">{t("tagsLabel")}</label>
            <input
              id="new-material-tags"
              type="text"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              className={styles.input}
              placeholder={t("tagsPlaceholder")}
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
                semester={semester}
                matkul={course || t("courseLabel")}
                matkulLabel={course || t("courseLabel")}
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
            {isSubmitting ? t("saving") : t("saveBtn")}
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
                    setShowUncheckModal(false);
                    setIsFullApp(true);
                  }}
                >
                  {t("cancel")}
                </button>
                <button
                  className={styles.modalButtonProceed}
                  onClick={() => {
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
