import { requireAuth } from '@/lib/auth/session'
import { getDb } from '@/lib/db/client'
import { withTenant } from '@/lib/db/tenant'
import { getStudents } from '@/lib/db/queries/students'
import { StudentsPage } from '@/components/roster/StudentsPage'

export default async function Page() {
  const moisedId = await requireAuth()
  const db = withTenant(getDb(), moisedId)
  const students = await getStudents(db)
  return <StudentsPage initialStudents={students} />
}
