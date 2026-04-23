'use client'

import { Users, Upload, UserPlus } from 'lucide-react'

interface EmptyRosterProps {
  onImport: () => void
  onAdd: () => void
}

export function EmptyRoster({ onImport, onAdd }: EmptyRosterProps) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center gap-6 p-8">
      <div
        className="w-12 h-12 rounded-xl flex items-center justify-center"
        style={{ background: 'var(--bg-3)', border: '0.5px solid var(--border)' }}
      >
        <Users size={20} strokeWidth={1.5} style={{ color: 'var(--text-3)' }} />
      </div>
      <div className="text-center flex flex-col gap-1">
        <p className="text-[14px] font-semibold tracking-tight" style={{ color: 'var(--text)' }}>
          No students yet
        </p>
        <p className="text-[12px]" style={{ color: 'var(--text-2)' }}>
          Import a CSV roster or add students one at a time.
        </p>
      </div>
      <div className="flex gap-2">
        <button
          onClick={onImport}
          className="flex items-center gap-2 h-8 px-4 rounded-md text-[12px] font-medium cursor-pointer"
          style={{ background: 'var(--bg-3)', border: '0.5px solid var(--border)', color: 'var(--text-2)' }}
        >
          <Upload size={13} strokeWidth={1.5} />
          Import CSV
        </button>
        <button
          onClick={onAdd}
          className="flex items-center gap-2 h-8 px-4 rounded-md text-[12px] font-medium cursor-pointer"
          style={{ background: 'var(--accent-blue)', border: 'none', color: '#fff' }}
        >
          <UserPlus size={13} strokeWidth={1.5} />
          Add student
        </button>
      </div>
    </div>
  )
}
