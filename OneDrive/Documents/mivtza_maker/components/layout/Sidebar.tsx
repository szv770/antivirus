'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutGrid,
  Target,
  Users,
  Calendar,
  MonitorPlay,
  Settings2,
  Terminal,
} from 'lucide-react'
import { clsx } from 'clsx'

const NAV_SECTIONS = [
  {
    label: null,
    items: [
      { href: '/dashboard', label: 'Dashboard',  icon: LayoutGrid },
      { href: '/missions',  label: 'Missions',   icon: Target },
      { href: '/students',  label: 'Students',   icon: Users },
      { href: '/calendar',  label: 'Calendar',   icon: Calendar },
    ],
  },
  {
    label: 'Broadcast',
    items: [
      { href: '/broadcast', label: 'Arena',      icon: MonitorPlay },
    ],
  },
  {
    label: 'Admin',
    items: [
      { href: '/settings',  label: 'Settings',   icon: Settings2 },
      { href: '/god-mode',  label: 'God Mode',   icon: Terminal, godMode: true },
    ],
  },
] as const

interface SidebarProps {
  orgNameHeb?: string | null
}

export function Sidebar({ orgNameHeb }: SidebarProps) {
  const pathname = usePathname()

  return (
    <aside
      className="w-[192px] flex-shrink-0 flex flex-col"
      style={{ borderRight: '0.5px solid var(--border)', minHeight: '100vh' }}
    >
      {/* Logo */}
      <div className="flex items-center gap-2 px-4 py-[18px]">
        <div
          className="w-6 h-6 flex items-center justify-center rounded-[7px] text-[11px]"
          style={{
            background: 'var(--bg-2)',
            border: '0.5px solid var(--border)',
            borderTopColor: 'var(--border-hi)',
          }}
        >
          <span style={{ color: 'var(--accent-gold)', filter: 'drop-shadow(0 0 4px var(--accent-gold))' }}>✡</span>
        </div>
        <span className="text-[13px] font-bold tracking-[-0.03em]" style={{ color: 'var(--text)' }}>
          Mivtza Maker
        </span>
      </div>

      {/* Org name (Hebrew) */}
      {orgNameHeb && (
        <p
          className="heb text-[10px] px-4 mb-3 opacity-60"
          style={{ color: 'var(--text-3)' }}
        >
          {orgNameHeb}
        </p>
      )}

      {/* Nav sections */}
      <nav className="flex-1 px-2">
        {NAV_SECTIONS.map((section, si) => (
          <div key={si} className={si > 0 ? 'mt-4' : ''}>
            {section.label && (
              <p
                className="text-[9.5px] font-semibold uppercase tracking-[0.09em] px-2 mb-1"
                style={{ color: 'var(--text-3)' }}
              >
                {section.label}
              </p>
            )}
            {section.items.map((item) => {
              const isActive = pathname === item.href || pathname.startsWith(item.href + '/')
              const Icon = item.icon

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={clsx(
                    'flex items-center gap-2 px-2 py-[6px] rounded-md text-[13px] font-medium transition-colors relative',
                    'ml-[2px]'
                  )}
                  style={
                    isActive
                      ? { color: 'var(--text)' }
                      : ('godMode' in item && item.godMode)
                      ? { color: 'var(--accent-gold)', opacity: 0.7 }
                      : { color: 'var(--text-2)' }
                  }
                >
                  {/* Active accent line */}
                  {isActive && (
                    <span
                      className="absolute left-[-14px] top-1/2 -translate-y-1/2 w-[2px] h-[18px] rounded-r-sm"
                      style={{ background: 'var(--sidebar-accent)' }}
                    />
                  )}
                  <Icon
                    size={14}
                    strokeWidth={1.5}
                    style={{ color: isActive ? 'var(--text)' : ('godMode' in item && item.godMode) ? 'var(--accent-gold)' : 'var(--text-2)', opacity: ('godMode' in item && item.godMode) ? 0.7 : 1 }}
                  />
                  {item.label}
                </Link>
              )
            })}
          </div>
        ))}
      </nav>
    </aside>
  )
}
