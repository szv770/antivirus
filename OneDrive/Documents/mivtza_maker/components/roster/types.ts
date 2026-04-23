import type { StudentRow } from '@/lib/db/queries/students'

export type RosterOptimisticAction =
  | { type: 'delete'; ids: string[] }
  | { type: 'add'; student: StudentRow }
  | { type: 'import'; students: StudentRow[] }
