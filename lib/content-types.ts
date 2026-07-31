// Shared view-model types used across material/course/semester UI components.
//
// These originated in `lib/content.ts`, which used to scan a filesystem
// `content/<semester>/<matkul>/<materi>.html` tree at build time. That
// scanner (and everything else in that file) was fully replaced by the
// Drizzle/Turso-backed queries in `lib/db/queries.ts`; only these type
// shapes were still in use, so they now live here on their own.

export interface MateriMeta {
  title: string;
  tags: string[];
  created: string;
  slug: string;
  semester: string;
  semesterLabel: string;
  matkul: string;
  matkulLabel: string;
  filePath: string;
  isCompleted?: boolean;
}

export interface MateriWithContent extends MateriMeta {
  htmlContent: string;
}

export interface MatkulInfo {
  slug: string;
  label: string;
  semester: string;
  semesterLabel: string;
  materiCount: number;
}

export interface SemesterInfo {
  slug: string;
  label: string;
  matkulCount: number;
  materiCount: number;
}
