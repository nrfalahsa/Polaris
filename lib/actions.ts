"use server";

import { db } from "./db"
import { materials, notes, schedules, tasks, courseSettings, users } from "./db/schema"
import { eq, and } from "drizzle-orm"
import { auth, signOut } from "@/auth"
import { revalidatePath } from "next/cache"
import { z } from "zod"

import { generateSlug } from "@/lib/utils"

// ─── Zod Schemas ──────────────────────────────────────────────────────────────

const materialSchema = z.object({
  title: z.string().min(1, "Judul wajib diisi").max(200),
  course: z.string().min(1).max(100),
  semester: z.number().int().min(1).max(100),
  contentHtml: z.string().min(1).max(500000),
  tags: z.string().max(500).optional(),
});

const taskSchema = z.object({
  title: z.string().min(1, "Judul tugas wajib diisi").max(200),
  deadline: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD"),
  priority: z.enum(["low", "medium", "high", "Low", "Medium", "High"]),
  subject: z.string().max(100).optional(),
});

const scheduleSchema = z.object({
  day: z.enum(["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"]),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  endTime: z.string().regex(/^\d{2}:\d{2}$/),
  course: z.string().min(1).max(100),
  lecturer: z.string().max(100).optional(),
  room: z.string().max(100).optional(),
});

const noteSchema = z.object({
  slug: z.string().min(1).max(300),
  targetId: z.string().max(3000), // Diperbesar karena selector iframe (terutama MathJax) bisa sangat panjang
  content: z.string().max(10000),
});

// ─── Material Actions ──────────────────────────────────────────────────────────

export async function createMaterial(data: unknown) {
  const session = await auth()
  if (!session?.user?.id) throw new Error("Unauthorized")

  const parsed = materialSchema.safeParse(data)
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0].message }
  }
  const { title, course, semester, contentHtml, tags } = parsed.data

  const slug = `materi-${Date.now()}-${generateSlug(title)}`;
  const isFullApp = contentHtml.includes('class="polaris-viz"');

  await db.insert(materials).values({
    userId: session.user.id,
    title,
    slug,
    course,
    semester,
    contentHtml,
    tags: tags || "",
    isFullApp,
  })

  revalidatePath('/', 'layout')
  return { success: true, slug }
}

export async function updateMaterial(id: string, data: unknown) {
  const session = await auth()
  if (!session?.user?.id) throw new Error("Unauthorized")

  const schema = z.object({
    title: z.string().min(1).max(200),
    contentHtml: z.string().min(1).max(500000),
    tags: z.string().max(500).optional(),
    isFullApp: z.boolean().optional(),
  })
  const parsed = schema.safeParse(data)
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0].message }
  }
  const { title, contentHtml, tags, isFullApp } = parsed.data

  await db.update(materials)
    .set({
      title,
      contentHtml,
      tags: tags || "",
      isFullApp: isFullApp !== undefined ? isFullApp : contentHtml.includes('class="polaris-viz"'),
      updatedAt: new Date()
    })
    .where(and(eq(materials.id, id), eq(materials.userId, session.user.id)))

  revalidatePath('/', 'layout')
  return { success: true }
}

export async function deleteMaterial(id: string) {
  const session = await auth()
  if (!session?.user?.id) throw new Error("Unauthorized")

  await db.delete(materials).where(and(eq(materials.id, id), eq(materials.userId, session.user.id)))
  revalidatePath('/', 'layout')
  return { success: true }
}

// ─── Course Actions ────────────────────────────────────────────────────────────

export async function renameCourse(semester: number, oldCourse: string, newCourse: string) {
  const session = await auth()
  if (!session?.user?.id) throw new Error("Unauthorized")

  const schema = z.object({
    semester: z.number().int().min(1).max(100),
    oldCourse: z.string().min(1).max(100),
    newCourse: z.string().min(1).max(100),
  })
  const parsed = schema.safeParse({ semester, oldCourse, newCourse })
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0].message }
  }

  const exactOldCourse = parsed.data.oldCourse;
  const exactNewCourse = parsed.data.newCourse;

  const newCourseSlug = generateSlug(exactNewCourse);

  await db
    .update(materials)
    .set({ course: exactNewCourse })
    .where(
      and(
        eq(materials.userId, session.user.id),
        eq(materials.semester, parsed.data.semester),
        eq(materials.course, exactOldCourse)
      )
    )

  revalidatePath('/', 'layout')
  return { success: true, newCourseSlug }
}

// Alias for EditCourseButton — same logic as renameCourse
export async function updateCourseName(semester: number, oldCourse: string, newCourseName: string) {
  return renameCourse(semester, oldCourse, newCourseName);
}

export async function saveCourseSettings(courseName: string, color: string, icon: string) {
  const session = await auth()
  if (!session?.user?.id) throw new Error("Unauthorized")

  const schema = z.object({
    courseName: z.string().min(1).max(100),
    color: z.string().min(1).max(50),
    icon: z.string().min(1).max(100),
  })
  const parsed = schema.safeParse({ courseName, color, icon })
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0].message }
  }

  // Check if settings already exist
  const existing = await db.select().from(courseSettings).where(
    and(
      eq(courseSettings.userId, session.user.id),
      eq(courseSettings.courseName, parsed.data.courseName)
    )
  )

  if (existing.length > 0) {
    await db.update(courseSettings)
      .set({
        color: parsed.data.color,
        icon: parsed.data.icon,
        updatedAt: new Date()
      })
      .where(eq(courseSettings.id, existing[0].id))
  } else {
    await db.insert(courseSettings).values({
      userId: session.user.id,
      courseName: parsed.data.courseName,
      color: parsed.data.color,
      icon: parsed.data.icon,
    })
  }

  revalidatePath('/', 'layout')
  return { success: true }
}

export async function getUniqueCourses() {
  const session = await auth()
  if (!session?.user?.id) throw new Error("Unauthorized")

  const allMaterials = await db
    .select({ semester: materials.semester, course: materials.course })
    .from(materials)
    .where(eq(materials.userId, session.user.id))

  const courseMap = new Map<number, Set<string>>();
  for (const m of allMaterials) {
    if (!courseMap.has(m.semester)) courseMap.set(m.semester, new Set());
    courseMap.get(m.semester)!.add(m.course);
  }

  return Array.from(courseMap.entries())
    .sort(([a], [b]) => a - b)
    .map(([semester, courses]) => ({
      semester,
      courses: Array.from(courses).sort(),
    }));
}

export async function deleteCourse(semester: number, course: string) {
  const session = await auth()
  if (!session?.user?.id) throw new Error("Unauthorized")

  const schema = z.object({
    semester: z.number().int().min(1).max(100),
    course: z.string().min(1).max(100),
  })
  const parsed = schema.safeParse({ semester, course })
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0].message }
  }

  const exactCourse = parsed.data.course;

  await db
    .delete(materials)
    .where(
      and(
        eq(materials.userId, session.user.id),
        eq(materials.semester, parsed.data.semester),
        eq(materials.course, exactCourse)
      )
    )

  revalidatePath('/', 'layout')
  return { success: true }
}

// ─── Notes Actions ─────────────────────────────────────────────────────────────

export async function getNote(slug: string) {
  const session = await auth()
  if (!session?.user?.id) throw new Error("Unauthorized")

  const result = await db
    .select()
    .from(notes)
    .where(and(eq(notes.slug, slug), eq(notes.userId, session.user.id)))
    .limit(1)

  return result[0] || null
}

export async function createNote(data: unknown) {
  const session = await auth()
  if (!session?.user?.id) throw new Error("Unauthorized")

  const parsed = noteSchema.safeParse(data)
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0].message }
  }
  const { slug, targetId, content } = parsed.data

  await db.insert(notes).values({
    userId: session.user.id,
    slug,
    targetId,
    content,
  })

  revalidatePath('/', 'layout')
  return { success: true }
}

export async function updateNote(id: string, data: { content?: string }) {
  const session = await auth()
  if (!session?.user?.id) throw new Error("Unauthorized")

  const schema = z.object({ content: z.string().max(10000).optional() })
  const parsed = schema.safeParse(data)
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0].message }
  }

  // Only ever write the whitelisted, validated fields — never the raw client payload,
  // which could otherwise be used to overwrite columns like userId/slug/targetId.
  await db.update(notes)
    .set({ content: parsed.data.content })
    .where(and(eq(notes.id, id), eq(notes.userId, session.user.id)))

  revalidatePath('/', 'layout')
  return { success: true }
}

export async function deleteNote(id: string) {
  const session = await auth()
  if (!session?.user?.id) throw new Error("Unauthorized")

  await db.delete(notes).where(and(eq(notes.id, id), eq(notes.userId, session.user.id)))
  revalidatePath('/', 'layout')
  return { success: true }
}

// ─── Task Actions ──────────────────────────────────────────────────────────────

export async function createTask(data: unknown) {
  const session = await auth()
  if (!session?.user?.id) throw new Error("Unauthorized")

  const parsed = taskSchema.safeParse(data)
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0].message }
  }

  const title = parsed.data.title;
  const deadline = parsed.data.deadline;
  const priority = parsed.data.priority;
  const subject = parsed.data.subject;

  const validPriority = priority.charAt(0).toUpperCase() + priority.slice(1).toLowerCase();
  const finalPriority = validPriority === "Low" || validPriority === "Medium" || validPriority === "High"
    ? validPriority
    : "Medium";

  await db.insert(tasks).values({
    userId: session.user.id,
    title,
    deadline,
    priority: finalPriority,
    subject: subject || null,
  })

  revalidatePath('/', 'layout')
  return { success: true }
}

export async function updateTask(id: string, data: { title?: string; deadline?: string; completed?: boolean; priority?: string; subject?: string }) {
  const session = await auth()
  if (!session?.user?.id) throw new Error("Unauthorized")

  const updateSchema = z.object({
    title: z.string().min(1).max(200).optional(),
    deadline: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    completed: z.boolean().optional(),
    priority: z.enum(["low", "medium", "high", "Low", "Medium", "High"]).optional(),
    subject: z.string().max(100).optional(),
  })
  const parsed = updateSchema.safeParse(data)
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0].message }
  }

  await db.update(tasks)
    .set(parsed.data)
    .where(and(eq(tasks.id, id), eq(tasks.userId, session.user.id)))

  revalidatePath('/', 'layout')
  return { success: true }
}

export async function deleteTask(id: string) {
  const session = await auth()
  if (!session?.user?.id) throw new Error("Unauthorized")

  await db.delete(tasks).where(and(eq(tasks.id, id), eq(tasks.userId, session.user.id)))
  revalidatePath('/', 'layout')
  return { success: true }
}

// ─── Schedule Actions ──────────────────────────────────────────────────────────

export async function createSchedule(data: unknown) {
  const session = await auth()
  if (!session?.user?.id) throw new Error("Unauthorized")

  const parsed = scheduleSchema.safeParse(data)
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0].message }
  }

  await db.insert(schedules).values({
    userId: session.user.id,
    day: parsed.data.day,
    startTime: parsed.data.startTime,
    endTime: parsed.data.endTime,
    course: parsed.data.course,
    lecturer: parsed.data.lecturer || null,
    room: parsed.data.room || null,
  })

  revalidatePath('/', 'layout')
  return { success: true }
}

export async function updateSchedule(id: string, data: unknown) {
  const session = await auth()
  if (!session?.user?.id) throw new Error("Unauthorized")

  // Reuse the same schema as createSchedule instead of redefining it here.
  const parsed = scheduleSchema.safeParse(data)
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0].message }
  }

  await db.update(schedules)
    .set({
      day: parsed.data.day,
      startTime: parsed.data.startTime,
      endTime: parsed.data.endTime,
      course: parsed.data.course,
      lecturer: parsed.data.lecturer || null,
      room: parsed.data.room || null,
    })
    .where(and(eq(schedules.id, id), eq(schedules.userId, session.user.id)))

  revalidatePath('/', 'layout')
  return { success: true }
}

export async function deleteSchedule(id: string) {
  const session = await auth()
  if (!session?.user?.id) throw new Error("Unauthorized")

  await db.delete(schedules).where(and(eq(schedules.id, id), eq(schedules.userId, session.user.id)))
  revalidatePath('/', 'layout')
  return { success: true }
}

// ─── Course Settings Actions ───────────────────────────────────────────────────

export async function updateCourseColors(data: unknown) {
  const session = await auth()
  if (!session?.user?.id) throw new Error("Unauthorized")

  const schema = z.object({
    course: z.string().min(1).max(100),
    semester: z.number().int().min(1).max(100),
    color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    icon: z.string().min(1).max(50),
  })
  const parsed = schema.safeParse(data)
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0].message }
  }

  // Map course + semester to a courseName for storage in courseSettings
  const courseName = `${parsed.data.course}-sem${parsed.data.semester}`;

  const existing = await db
    .select()
    .from(courseSettings)
    .where(
      and(
        eq(courseSettings.userId, session.user.id),
        eq(courseSettings.courseName, courseName)
      )
    )
    .limit(1)

  if (existing.length > 0) {
    await db.update(courseSettings)
      .set({
        color: parsed.data.color,
        icon: parsed.data.icon,
      })
      .where(eq(courseSettings.id, existing[0].id))
  } else {
    await db.insert(courseSettings).values({
      userId: session.user.id,
      courseName: courseName,
      color: parsed.data.color,
      icon: parsed.data.icon,
    })
  }

  revalidatePath('/', 'layout')
  return { success: true }
}

// ─── User Settings Actions ─────────────────────────────────────────────────────

export async function updateUserName(newName: unknown) {
  const session = await auth()
  if (!session?.user?.id) throw new Error("Unauthorized")

  const schema = z.object({ name: z.string().min(1).max(100).trim() })
  const parsed = schema.safeParse({ name: newName })
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0].message }
  }

  await db.update(users)
    .set({ name: parsed.data.name })
    .where(eq(users.id, session.user.id))

  revalidatePath('/', 'layout')
  return { success: true }
}

export async function deleteAccount() {
  const session = await auth()
  if (!session?.user?.id) throw new Error("Unauthorized")

  // Hapus semua data user (cascade otomatis dari FK)
  await db.delete(users).where(eq(users.id, session.user.id))

  // Invalidasi sesi di server sebelum return
  await signOut({ redirect: false })

  return { success: true }
}

export async function toggleMaterialProgress(materialId: string, isCompleted: boolean) {
  const session = await auth()
  if (!session?.user?.id) throw new Error("Unauthorized")

  await db.update(materials)
    .set({ isCompleted })
    .where(and(eq(materials.id, materialId), eq(materials.userId, session.user.id)))

  revalidatePath('/', 'layout')
  return { success: true }
}
