import { eq, asc, and, inArray } from 'drizzle-orm'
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
  data: Pick<StudentRow, 'firstName' | 'lastName'> & {
    grade?: string | null
    bunk?: string | null
    nameHeb?: string | null
  },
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
  const [inserted] = await db
    .select()
    .from(students)
    .where(and(eq(students.id, row.id), eq(students.moisedId, db.moisedId)))
  if (!inserted) throw new Error(`createStudent: insert succeeded but row not found (id=${row.id})`)
  return inserted
}

export async function updateStudent(
  db: TenantDb,
  id: string,
  patch: Partial<Pick<StudentRow, 'firstName' | 'lastName' | 'grade' | 'bunk' | 'nameHeb'>>,
): Promise<void> {
  await db
    .update(students)
    .set(patch)
    .where(and(eq(students.id, id), eq(students.moisedId, db.moisedId)))
}

export async function deleteStudents(db: TenantDb, ids: string[]): Promise<void> {
  if (ids.length === 0) return
  await db
    .delete(students)
    .where(and(inArray(students.id, ids), eq(students.moisedId, db.moisedId)))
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
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err)
      if (message.includes('UNIQUE constraint failed')) {
        skipped++
      } else {
        throw err
      }
    }
  }

  return { created, skipped }
}
