'use client'

import { useState, useOptimistic } from 'react'
import { useQueryState, parseAsString } from 'nuqs'
import type { RowSelectionState } from '@tanstack/react-table'
import type { StudentRow } from '@/lib/db/queries/students'
import type { RosterOptimisticAction } from './types'
import { RosterTable } from './RosterTable'
import { RosterToolbar } from './RosterToolbar'
import { EmptyRoster } from './EmptyRoster'
import { ImportWizard } from './ImportWizard'
import { AddStudentRow } from './AddStudentRow'

interface StudentsPageProps {
  initialStudents: StudentRow[]
}

export function StudentsPage({ initialStudents }: StudentsPageProps) {
  const [search, setSearch] = useQueryState('q', parseAsString.withDefault(''))
  const [grade, setGrade]   = useQueryState('grade', parseAsString.withDefault(''))
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({})
  const [showImport, setShowImport] = useState(false)
  const [showAddRow, setShowAddRow] = useState(false)

  // Optimistic list — updated immediately on mutations, reverts on error
  const [optimisticStudents, applyOptimistic] = useOptimistic(
    initialStudents,
    (current: StudentRow[], action: RosterOptimisticAction) => {
      if (action.type === 'delete') return current.filter((s) => !action.ids.includes(s.id))
      if (action.type === 'add') return [...current, action.student]
      if (action.type === 'import') return [...current, ...action.students]
      return current
    },
  )

  const selectedIds = Object.keys(rowSelection)

  return (
    <div className="flex flex-col h-full">
      <RosterToolbar
        studentCount={optimisticStudents.length}
        search={search}
        onSearchChange={(v: string) => setSearch(v || null)}
        grade={grade}
        onGradeChange={(v: string) => setGrade(v || null)}
        selectedCount={selectedIds.length}
        selectedIds={selectedIds}
        onClearSelection={() => setRowSelection({})}
        onImport={() => setShowImport(true)}
        onAdd={() => setShowAddRow(true)}
        applyOptimistic={applyOptimistic}
      />

      {showAddRow && (
        <AddStudentRow
          onDone={() => setShowAddRow(false)}
          applyOptimistic={applyOptimistic}
        />
      )}

      {optimisticStudents.length === 0 && !showAddRow ? (
        <EmptyRoster
          onImport={() => setShowImport(true)}
          onAdd={() => setShowAddRow(true)}
        />
      ) : (
        <RosterTable
          students={optimisticStudents}
          globalFilter={search}
          gradeFilter={grade}
          rowSelection={rowSelection}
          onRowSelectionChange={setRowSelection}
        />
      )}

      {showImport && (
        <ImportWizard
          onClose={() => setShowImport(false)}
          applyOptimistic={applyOptimistic}
        />
      )}
    </div>
  )
}
