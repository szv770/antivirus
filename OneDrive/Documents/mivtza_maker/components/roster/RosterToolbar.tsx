'use client'

import { useTransition } from 'react'
import { Search, Upload, UserPlus, Trash2, X } from 'lucide-react'
import { deleteStudentsAction } from '@/app/actions/students'
import type { RosterOptimisticAction } from './types'

interface RosterToolbarProps {
  studentCount: number
  search: string
  onSearchChange: (v: string) => void
  grade: string
  onGradeChange: (v: string) => void
  selectedCount: number
  selectedIds: string[]
  onClearSelection: () => void
  onImport: () => void
  onAdd: () => void
  applyOptimistic: (action: RosterOptimisticAction) => void
}

export function RosterToolbar({
  studentCount,
  search,
  onSearchChange,
  grade,
  onGradeChange,
  selectedCount,
  selectedIds,
  onClearSelection,
  onImport,
  onAdd,
  applyOptimistic,
}: RosterToolbarProps) {
  const [pending, startTransition] = useTransition()

  function handleDelete() {
    if (!confirm(`Delete ${selectedCount} student${selectedCount > 1 ? 's' : ''}? This cannot be undone.`)) return
    startTransition(async () => {
      applyOptimistic({ type: 'delete', ids: selectedIds })
      await deleteStudentsAction(selectedIds)
      onClearSelection()
    })
  }

  return (
    <div
      className="flex items-center gap-2 px-4 h-11 flex-shrink-0"
      style={{ borderBottom: '0.5px solid var(--border)', background: 'var(--bg-2)' }}
    >
      <span className="text-[11px] font-medium tabular" style={{ color: 'var(--text-3)', minWidth: 64 }}>
        {studentCount} student{studentCount !== 1 ? 's' : ''}
      </span>

      <div className="relative flex items-center">
        <Search
          size={12}
          strokeWidth={1.5}
          className="absolute left-2 pointer-events-none"
          style={{ color: 'var(--text-3)' }}
        />
        <input
          type="search"
          placeholder="Search…"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          className="h-7 pl-7 pr-2 rounded text-[12px] outline-none w-44"
          style={{
            background: 'var(--bg-3)',
            border: '0.5px solid var(--border)',
            color: 'var(--text)',
          }}
        />
      </div>

      <select
        value={grade}
        onChange={(e) => onGradeChange(e.target.value)}
        className="h-7 px-2 rounded text-[12px] outline-none cursor-pointer"
        style={{
          background: 'var(--bg-3)',
          border: '0.5px solid var(--border)',
          color: grade ? 'var(--text)' : 'var(--text-3)',
        }}
      >
        <option value="">All grades</option>
        {['1','2','3','4','5','6','7','8','9','10','11','12'].map((g) => (
          <option key={g} value={g}>{g}</option>
        ))}
      </select>

      <div className="flex-1" />

      {selectedCount > 0 ? (
        <div className="flex items-center gap-2">
          <span className="text-[12px]" style={{ color: 'var(--text-2)' }}>
            {selectedCount} selected
          </span>
          <button
            onClick={handleDelete}
            disabled={pending}
            className="flex items-center gap-1.5 h-7 px-3 rounded text-[12px] font-medium cursor-pointer"
            style={{
              background: 'rgba(239,68,68,0.1)',
              border: '0.5px solid rgba(239,68,68,0.25)',
              color: '#ef4444',
              opacity: pending ? 0.5 : 1,
            }}
          >
            <Trash2 size={12} strokeWidth={1.5} />
            Delete
          </button>
          <button
            onClick={onClearSelection}
            className="flex items-center h-7 w-7 justify-center rounded cursor-pointer"
            style={{ background: 'var(--bg-3)', border: '0.5px solid var(--border)', color: 'var(--text-3)' }}
          >
            <X size={12} strokeWidth={1.5} />
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <button
            onClick={onImport}
            className="flex items-center gap-1.5 h-7 px-3 rounded text-[12px] font-medium cursor-pointer"
            style={{ background: 'var(--bg-3)', border: '0.5px solid var(--border)', color: 'var(--text-2)' }}
          >
            <Upload size={12} strokeWidth={1.5} />
            Import CSV
          </button>
          <button
            onClick={onAdd}
            className="flex items-center gap-1.5 h-7 px-3 rounded text-[12px] font-medium cursor-pointer"
            style={{ background: 'var(--bg-3)', border: '0.5px solid var(--border)', color: 'var(--text-2)' }}
          >
            <UserPlus size={12} strokeWidth={1.5} />
            Add student
          </button>
        </div>
      )}
    </div>
  )
}
