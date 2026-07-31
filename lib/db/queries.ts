import { cache } from "react"
import { db } from "./index"
import { materials, notes, schedules, tasks, courseSettings } from "./schema"
import { eq, and } from "drizzle-orm"

// These reads are wrapped in React's `cache()` so multiple calls with the
// same arguments *within a single request* are deduped into one DB
// round-trip. This matters here specifically because `app/[locale]/layout.tsx`
// calls `getUserMaterials(userId)` (unfiltered) on every single page
// navigation to populate the navbar search box, while several page
// components (`dashboard`, `[semester]`, `[semester]/[matkul]`, `search`)
// independently call the same function again for the same request —
// previously two identical `SELECT * FROM material WHERE userId = ...`
// queries per page load. `cache()` only dedupes for the lifetime of one
// server render, so this can't leak stale data across requests/users.
export const getUserMaterials = cache(async (userId: string, semester?: number) => {
  if (semester) {
    return await db.select().from(materials).where(
      and(
        eq(materials.userId, userId),
        eq(materials.semester, semester)
      )
    )
  }
  return await db.select().from(materials).where(eq(materials.userId, userId))
})

export const getMaterialBySlug = cache(async (userId: string, slug: string) => {
  const result = await db.select().from(materials).where(
    and(
      eq(materials.userId, userId),
      eq(materials.slug, slug)
    )
  )
  return result[0] || null
})

export const getMaterialById = cache(async (userId: string, id: string) => {
  const result = await db.select().from(materials).where(
    and(
      eq(materials.userId, userId),
      eq(materials.id, id)
    )
  )
  return result[0] || null
})

export const getMaterialNotes = cache(async (userId: string, slug: string) => {
  return await db.select().from(notes).where(
    and(
      eq(notes.userId, userId),
      eq(notes.slug, slug)
    )
  )
})

export const getUserSchedules = cache(async (userId: string) => {
  return await db.select().from(schedules).where(eq(schedules.userId, userId))
})

export const getUserTasks = cache(async (userId: string) => {
  return await db.select().from(tasks).where(eq(tasks.userId, userId))
})

export const getCourseSettings = cache(async (userId: string) => {
  return await db.select().from(courseSettings).where(eq(courseSettings.userId, userId))
})
