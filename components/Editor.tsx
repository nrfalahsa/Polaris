"use client";

import { useEditor, EditorContent, Editor as EditorType } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import { Bold, Italic, List, ListOrdered, Quote, Heading2, Heading3, Code } from 'lucide-react'
import styles from './Editor.module.css'

interface EditorProps {
  content: string;
  onChange: (html: string) => void;
}

const MenuBar = ({ editor }: { editor: EditorType | null }) => {
  if (!editor) {
    return null
  }

  return (
    <div className={styles.menuBar}>
      <button
        type="button"
        onClick={() => editor.chain().focus().toggleBold().run()}
        disabled={!editor.can().chain().focus().toggleBold().run()}
        className={`${styles.menuButton} ${editor.isActive('bold') ? styles.isActive : ''}`}
        title="Bold"
      >
        <Bold size={18} />
      </button>
      <button
        type="button"
        onClick={() => editor.chain().focus().toggleItalic().run()}
        disabled={!editor.can().chain().focus().toggleItalic().run()}
        className={`${styles.menuButton} ${editor.isActive('italic') ? styles.isActive : ''}`}
        title="Italic"
      >
        <Italic size={18} />
      </button>
      
      <div className={styles.divider}></div>

      <button
        type="button"
        onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
        className={`${styles.menuButton} ${editor.isActive('heading', { level: 2 }) ? styles.isActive : ''}`}
        title="Heading 2"
      >
        <Heading2 size={18} />
      </button>
      <button
        type="button"
        onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
        className={`${styles.menuButton} ${editor.isActive('heading', { level: 3 }) ? styles.isActive : ''}`}
        title="Heading 3"
      >
        <Heading3 size={18} />
      </button>

      <div className={styles.divider}></div>

      <button
        type="button"
        onClick={() => editor.chain().focus().toggleBulletList().run()}
        className={`${styles.menuButton} ${editor.isActive('bulletList') ? styles.isActive : ''}`}
        title="Bullet List"
      >
        <List size={18} />
      </button>
      <button
        type="button"
        onClick={() => editor.chain().focus().toggleOrderedList().run()}
        className={`${styles.menuButton} ${editor.isActive('orderedList') ? styles.isActive : ''}`}
        title="Ordered List"
      >
        <ListOrdered size={18} />
      </button>

      <div className={styles.divider}></div>

      <button
        type="button"
        onClick={() => editor.chain().focus().toggleBlockquote().run()}
        className={`${styles.menuButton} ${editor.isActive('blockquote') ? styles.isActive : ''}`}
        title="Quote"
      >
        <Quote size={18} />
      </button>
      <button
        type="button"
        onClick={() => editor.chain().focus().toggleCodeBlock().run()}
        className={`${styles.menuButton} ${editor.isActive('codeBlock') ? styles.isActive : ''}`}
        title="Code Block"
      >
        <Code size={18} />
      </button>
    </div>
  )
}

export default function Editor({ content, onChange }: EditorProps) {
  const editor = useEditor({
    extensions: [
      StarterKit,
    ],
    content: content,
    editorProps: {
      attributes: {
        class: `materi-content ${styles.editorContent}`,
      },
    },
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML())
    },
  })

  return (
    <div className={styles.editorWrapper}>
      <MenuBar editor={editor} />
      <EditorContent editor={editor} />
    </div>
  )
}
