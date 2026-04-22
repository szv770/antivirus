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
 * Returns the tenant-scoped db, the authenticated Clerk userId, and the
 * caller's org role. Throws if there is no active org or no authenticated user.
 */
async function getContext() {
  const { orgId, userId, orgRole } = await auth()
  if (!orgId) throw new Error('No active organization in session')
  if (!userId) throw new Error('No authenticated user in session')
  const db = withTenant(getDb(), orgId)
  return { db, userId, orgRole: orgRole ?? 'member' }
}

async function writeAudit(
  db: ReturnType<typeof withTenant>,
  actorId: string,
  actorRole: string,
  action: string,
  targetId?: string,
  payload?: unknown,
) {
  await db.insert(auditLog).values({
    id:          nanoid(),
    moisedId:    db.moisedId,
    actorId,
    actorRole,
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
  try {
    const { db, userId, orgRole } = await getContext()
    const student = await createStudent(db, data)
    await writeAudit(db, userId, orgRole, 'student.create', student.id, { code: student.code })
    revalidatePath('/students')
    return student
  } catch (err) {
    console.error('[createStudentAction]', err)
    throw new Error('Failed to create student. Please try again.')
  }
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
  try {
    const { db, userId, orgRole } = await getContext()
    await updateStudent(db, id, patch)
    await writeAudit(db, userId, orgRole, 'student.update', id, patch)
    revalidatePath('/students')
  } catch (err) {
    console.error('[updateStudentAction]', err)
    throw new Error('Failed to update student. Please try again.')
  }
}

export async function deleteStudentsAction(ids: string[]) {
  if (ids.length === 0) return
  try {
    const { db, userId, orgRole } = await getContext()
    await deleteStudents(db, ids)
    await writeAudit(db, userId, orgRole, 'student.delete', undefined, { ids })
    revalidatePath('/students')
  } catch (err) {
    console.error('[deleteStudentsAction]', err)
    throw new Error('Failed to delete students. Please try again.')
  }
}

export async function importStudentsAction(rows: ValidatedStudent[]) {
  try {
    const { db, userId, orgRole } = await getContext()
    const result = await importStudents(db, rows)
    await writeAudit(db, userId, orgRole, 'student.import', undefined, result)
    revalidatePath('/students')
    return result
  } catch (err) {
    console.error('[importStudentsAction]', err)
    throw new Error('Failed to import students. Please try again.')
  }
}
