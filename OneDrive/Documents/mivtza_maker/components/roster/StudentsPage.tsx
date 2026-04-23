'use client'

import { useState } from 'react'
import { useQueryState, parseAsString } from 'nuqs'
import type { RowSelectionState } from '@tanstack/react-table'
import type { StudentRow } from '@/lib/db/queries/students'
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

  const selectedIds = Object.keys(rowSelection)

  return (
    <div className="flex flex-col h-full">
      <RosterToolbar
        studentCount={initialStudents.length}
        search={search}
        onSearchChange={(v: string) => setSearch(v || null)}
        grade={grade}
        onGradeChange={(v: string) => setGrade(v || null)}
        selectedCount={selectedIds.length}
        selectedIds={selectedIds}
        onClearSelection={() => setRowSelection({})}
        onImport={() => setShowImport(true)}
        onAdd={() => setShowAddRow(true)}
      />

      {showAddRow && (
        <AddStudentRow onDone={() => setShowAddRow(false)} />
      )}

      {initialStudents.length === 0 && !showAddRow ? (
        <EmptyRoster
          onImport={() => setShowImport(true)}
          onAdd={() => setShowAddRow(true)}
        />
      ) : (
        <RosterTable
          students={initialStudents}
          globalFilter={search}
          gradeFilter={grade}
          rowSelection={rowSelection}
          onRowSelectionChange={setRowSelection}
        />
      )}

      {showImport && (
        <ImportWizard onClose={() => setShowImport(false)} />
      )}
    </div>
  )
}
