'use server'

import { revalidatePath } from 'next/cache'
import { auth } from '@clerk/nextjs/server'
import { getDb } from '@/lib/db/client'
import { withTenant } from '@/lib/db/tenant'
import {
  createStudent,
  updateStudent,
  deleteStudents,
  importStudents,
} from '@/lib/db/queries/students'
import type { ValidatedStudent } from '@/lib/students/csv-parse'
import { nanoid } from 'nanoid'
import { auditLog } from '@/lib/db/schema'

/**
 * Returns the tenant-scoped db and the authenticated Clerk userId.
 * Throws if there is no active org or no authenticated user.
 */
async function getContext() {
  const { orgId, userId } = await auth()
  if (!orgId) throw new Error('No active organization in session')
  if (!userId) throw new Error('No authenticated user in session')
  const db = withTenant(getDb(), orgId)
  return { db, userId }
}

async function writeAudit(
  db: ReturnType<typeof withTenant>,
  actorId: string,
  action: string,
  targetId?: string,
  payload?: unknown,
) {
  await db.insert(auditLog).values({
    id:          nanoid(),
    moisedId:    db.moisedId,
    actorId,
    actorRole:   'staff',
    action,
    targetId:    targetId ?? null,
    payloadJson: payload ? JSON.stringify(payload) : null,
    createdAt:   new Date(),
  })
}

export async function createStudentAction(data: {
  firstName: string
  lastName: string
  grade?: string | null
  bunk?: string | null
  nameHeb?: string | null
}) {
  const { db, userId } = await getContext()
  const student = await createStudent(db, data)
  await writeAudit(db, userId, 'student.create', student.id, { code: student.code })
  revalidatePath('/students')
  return student
}

export async function updateStudentAction(
  id: string,
  patch: Partial<{
    firstName: string
    lastName: string
    grade: string | null
    bunk: string | null
    nameHeb: string | null
  }>,
) {
  const { db, userId } = await getContext()
  await updateStudent(db, id, patch)
  await writeAudit(db, userId, 'student.update', id, patch)
  revalidatePath('/students')
}

export async function deleteStudentsAction(ids: string[]) {
  if (ids.length === 0) return
  const { db, userId } = await getContext()
  await deleteStudents(db, ids)
  await writeAudit(db, userId, 'student.delete', undefined, { ids })
  revalidatePath('/students')
}

export async function importStudentsAction(rows: ValidatedStudent[]) {
  const { db, userId } = await getContext()
  const result = await importStudents(db, rows)
  await writeAudit(db, userId, 'student.import', undefined, result)
  revalidatePath('/students')
  return result
}
