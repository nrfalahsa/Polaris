"use client";

import { useTranslations } from "next-intl";

/**
 * Loading fallback shown while the Tiptap (`Editor`) or Monaco
 * (`MonacoEditor`) chunks are being dynamically imported. Extracted into its
 * own component (instead of an inline arrow function passed to
 * `next/dynamic`'s `loading` option) so it can go through `useTranslations`
 * — previously this text was hardcoded in Indonesian in both
 * `app/[locale]/editor/page.tsx` and
 * `app/[locale]/editor/edit/[id]/EditMaterialClient.tsx`, so English-locale
 * users briefly saw Indonesian text while the chunk loaded.
 */
export function EditorLoadingFallback({
  className,
  variant,
}: {
  className?: string;
  variant: "editor" | "code";
}) {
  const t = useTranslations("editor");
  return (
    <div className={className}>
      {variant === "editor" ? t("loadingEditor") : t("loadingCodeEditor")}
    </div>
  );
}
