'use client'

import { useState, useTransition } from 'react'
import { Check, X } from 'lucide-react'
import { createStudentAction } from '@/app/actions/students'
import type { RosterOptimisticAction } from './types'

interface AddStudentRowProps {
  onDone: () => void
  applyOptimistic: (action: RosterOptimisticAction) => void
}

export function AddStudentRow({ onDone, applyOptimistic }: AddStudentRowProps) {
  const [firstName, setFirstName] = useState('')
  const [lastName,  setLastName]  = useState('')
  const [grade,     setGrade]     = useState('')
  const [bunk,      setBunk]      = useState('')
  const [error,     setError]     = useState('')
  const [pending,   startTransition] = useTransition()

  function handleSubmit() {
    if (!firstName.trim()) { setError('First name required'); return }
    if (!lastName.trim())  { setError('Last name required');  return }
    setError('')
    startTransition(async () => {
      const student = await createStudentAction({
        firstName: firstName.trim(),
        lastName:  lastName.trim(),
        grade:     grade.trim() || null,
        bunk:      bunk.trim()  || null,
      })
      applyOptimistic({ type: 'add', student })
      onDone()
    })
  }

  const fields = [
    { value: firstName, set: setFirstName, placeholder: 'First name *', width: 148 },
    { value: lastName,  set: setLastName,  placeholder: 'Last name *',  width: 148 },
    { value: grade,     set: setGrade,     placeholder: 'Grade',         width: 72  },
    { value: bunk,      set: setBunk,      placeholder: 'Bunk',          width: 72  },
  ]

  return (
    <div
      className="flex items-center flex-shrink-0"
      style={{ borderBottom: '0.5px solid var(--border)', background: 'rgba(96,165,250,0.04)' }}
    >
      <div style={{ width: 32, padding: '0 12px' }} />
      <div style={{ width: 72, padding: '0 12px' }}>
        <span className="mono text-[11px]" style={{ color: 'var(--text-3)' }}>auto</span>
      </div>
      {fields.map(({ value, set, placeholder, width }, i) => (
        <div key={i} style={{ width, padding: '0 12px' }}>
          <input
            autoFocus={i === 0}
            value={value}
            onChange={(e) => set(e.target.value)}
            placeholder={placeholder}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSubmit()
              if (e.key === 'Escape') onDone()
            }}
            disabled={pending}
            className="w-full bg-transparent outline-none text-[13px]"
            style={{
              color: 'var(--text)',
              height: 36,
            }}
          />
        </div>
      ))}
      <div className="flex items-center gap-1 px-2">
        {error && <span className="text-[11px] mr-2" style={{ color: '#f87171' }}>{error}</span>}
        <button
          onClick={handleSubmit}
          disabled={pending}
          className="w-6 h-6 rounded flex items-center justify-center cursor-pointer"
          style={{ background: 'var(--accent-blue)' }}
          title="Add student"
        >
          <Check size={12} strokeWidth={2} style={{ color: '#fff' }} />
        </button>
        <button
          onClick={onDone}
          className="w-6 h-6 rounded flex items-center justify-center cursor-pointer"
          style={{ background: 'var(--bg-3)', border: '0.5px solid var(--border)' }}
          title="Cancel"
        >
          <X size={12} strokeWidth={1.5} style={{ color: 'var(--text-3)' }} />
        </button>
      </div>
    </div>
  )
}
