'use client'

import { useState, useRef, useEffect, type KeyboardEvent } from 'react'

interface InlineCellProps {
  value: string
  onCommit: (next: string) => void
  className?: string
  mono?: boolean
}

export function InlineCell({ value, onCommit, className = '', mono = false }: InlineCellProps) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(value)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => { setDraft(value) }, [value])
  useEffect(() => { if (editing) inputRef.current?.select() }, [editing])

  function commit() {
    setEditing(false)
    const trimmed = draft.trim()
    if (trimmed && trimmed !== value) onCommit(trimmed)
    else setDraft(value)
  }

  function onKey(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') commit()
    if (e.key === 'Escape') { setEditing(false); setDraft(value) }
    if (e.key === 'Tab') commit()
  }

  if (editing) {
    return (
      <input
        ref={inputRef}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={onKey}
        className={`w-full bg-transparent outline-none ${mono ? 'mono' : ''} ${className}`}
        style={{ color: 'var(--text)', caretColor: 'var(--accent-blue)' }}
      />
    )
  }

  return (
    <span
      role="button"
      tabIndex={0}
      onClick={() => setEditing(true)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          setEditing(true)
        }
      }}
      title="Click to edit"
      className={`block w-full cursor-text truncate ${mono ? 'mono' : ''} ${className}`}
      style={{ color: value ? 'var(--text)' : 'var(--text-3)' }}
    >
      {value || '—'}
    </span>
  )
}
