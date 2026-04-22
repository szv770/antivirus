import { eq, asc } from 'drizzle-orm'
import { students } from '@/lib/db/schema'
import type { TenantDb } from '@/lib/db/tenant'
import type { ValidatedStudent } from '@/lib/students/csv-parse'
import { buildBaseCode, resolveUniqueCode } from '@/lib/students/code-gen'
import { nanoid } from 'nanoid'

export type StudentRow = typeof students.$inferSelect

export async function getStudents(db: TenantDb): Promise<StudentRow[]> {
  return db
    .select()
    .from(students)
    .where(eq(students.moisedId, db.moisedId))
    .orderBy(asc(students.lastName), asc(students.firstName))
}

export async function createStudent(
  db: TenantDb,
  data: { firstName: string; lastName: string; grade?: string | null; bunk?: string | null; nameHeb?: string | null },
): Promise<StudentRow> {
  const existing = await db
    .select({ code: students.code })
    .from(students)
    .where(eq(students.moisedId, db.moisedId))
  const taken = new Set(existing.map((r) => r.code))
  const base = buildBaseCode(data.firstName, data.lastName)
  const code = resolveUniqueCode(base, taken)

  const row = {
    id:        nanoid(),
    moisedId:  db.moisedId,
    firstName: data.firstName,
    lastName:  data.lastName,
    nameHeb:   data.nameHeb ?? null,
    code,
    grade:     data.grade ?? null,
    bunk:      data.bunk  ?? null,
    metadata:  null,
    createdAt: new Date(),
  }
  await db.insert(students).values(row)
  return row
}

export async function updateStudent(
  db: TenantDb,
  id: string,
  patch: Partial<Pick<StudentRow, 'firstName' | 'lastName' | 'grade' | 'bunk' | 'nameHeb'>>,
): Promise<void> {
  await db
    .update(students)
    .set(patch)
    .where(eq(students.id, id))
}

export async function deleteStudents(db: TenantDb, ids: string[]): Promise<void> {
  if (ids.length === 0) return
  for (const id of ids) {
    await db.delete(students).where(eq(students.id, id))
  }
}

export async function importStudents(
  db: TenantDb,
  rows: ValidatedStudent[],
): Promise<{ created: number; skipped: number }> {
  const existing = await db
    .select({ code: students.code })
    .from(students)
    .where(eq(students.moisedId, db.moisedId))
  const taken = new Set(existing.map((r) => r.code))

  let created = 0
  let skipped = 0

  for (const r of rows) {
    const base = buildBaseCode(r.firstName, r.lastName)
    const code = resolveUniqueCode(base, taken)
    taken.add(code)
    try {
      await db.insert(students).values({
        id:        nanoid(),
        moisedId:  db.moisedId,
        firstName: r.firstName,
        lastName:  r.lastName,
        nameHeb:   r.nameHeb,
        code,
        grade:     r.grade,
        bunk:      r.bunk,
        metadata:  null,
        createdAt: new Date(),
      })
      created++
    } catch {
      skipped++
    }
  }

  return { created, skipped }
}
