import { Command } from 'lucide-react'
import { ThemeSwitcher } from './ThemeSwitcher'

interface TopBarProps {
  orgName?: string | null
}

export function TopBar({ orgName }: TopBarProps) {
  return (
    <header
      className="h-10 flex items-center justify-between px-4 sticky top-0 z-20"
      style={{
        background: 'rgba(9, 9, 11, 0.85)',
        backdropFilter: 'blur(20px) saturate(160%)',
        WebkitBackdropFilter: 'blur(20px) saturate(160%)',
        borderBottom: '0.5px solid var(--border)',
      }}
    >
      <div className="flex items-center gap-2">
        {orgName && (
          <span
            className="heb text-[12px] font-bold"
            style={{ color: 'var(--text-3)' }}
          >
            {orgName}
          </span>
        )}
      </div>

      <div className="flex items-center gap-2">
        {/* ⌘K hint — invisible, keyboard-only in real use */}
        <div
          className="flex items-center gap-1.5 px-2 py-1 rounded-md text-[10.5px] font-medium cursor-default"
          style={{
            background: 'var(--bg-2)',
            border: '0.5px solid var(--border)',
            color: 'var(--text-2)',
          }}
        >
          <Command size={11} strokeWidth={1.5} />
          <span>K</span>
        </div>
        <ThemeSwitcher />
      </div>
    </header>
  )
}
