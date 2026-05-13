import { useState, useEffect } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  Images,
  CalendarDays,
  MessageSquare,
  Star,
  FileImage,
  Rss,
  Palette,
  Settings,
  Monitor,
  LogOut,
  Menu,
  X,
} from 'lucide-react'
import { api } from '../../lib/api'
import { useQueryClient } from '@tanstack/react-query'
import { cn } from '../../lib/cn'

interface NavItem {
  key: string
  label: string
  path: string
  icon: React.ReactNode
}

const NAV_ITEMS: NavItem[] = [
  { key: 'dashboard', label: 'Dashboard', path: '/dashboard', icon: <LayoutDashboard size={16} /> },
  { key: 'slides', label: 'Slides', path: '/slides', icon: <Images size={16} /> },
  { key: 'schedule', label: 'Schedule', path: '/schedule', icon: <CalendarDays size={16} /> },
  { key: 'messages', label: 'Messages', path: '/messages', icon: <MessageSquare size={16} /> },
  { key: 'custom-days', label: 'Custom Days', path: '/custom-days', icon: <Star size={16} /> },
  { key: 'media', label: 'Media', path: '/media', icon: <FileImage size={16} /> },
  { key: 'rss', label: 'RSS Feeds', path: '/rss', icon: <Rss size={16} /> },
  { key: 'style', label: 'Style', path: '/style', icon: <Palette size={16} /> },
  { key: 'settings', label: 'Settings', path: '/settings', icon: <Settings size={16} /> },
  { key: 'devices', label: 'Devices', path: '/devices', icon: <Monitor size={16} /> },
]

interface Props {
  children: React.ReactNode
}

export function AppLayout({ children }: Props) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  useEffect(() => {
    if (!mobileMenuOpen) return
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false)
    }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [mobileMenuOpen])

  async function handleLogout() {
    try {
      await api.post('/api/auth/logout')
    } catch {
      // ignore
    }
    sessionStorage.removeItem('csrfToken')
    await queryClient.invalidateQueries({ queryKey: ['auth'] })
    navigate('/login')
  }

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    cn(
      'flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-all duration-150',
      isActive
        ? 'text-[var(--gold)] bg-[var(--gold-bg)] border border-[var(--gold-border)]'
        : 'text-[var(--cream-dim)] hover:text-[var(--cream)] hover:bg-[var(--surface-hover)]',
    )

  return (
    <div className="flex h-full" style={{ background: 'var(--bg)' }}>
      {/* Desktop Sidebar */}
      <aside
        className="hidden md:flex flex-col w-[200px] shrink-0 border-r h-screen sticky top-0"
        style={{ borderColor: 'var(--gold-border)', background: 'rgba(18,16,12,0.95)' }}
      >
        {/* Logo */}
        <div className="px-4 py-5 border-b" style={{ borderColor: 'var(--gold-border)' }}>
          <span
            className="text-2xl font-semibold tracking-wide"
            style={{ fontFamily: '"Cormorant Garamond", serif', color: 'var(--gold)' }}
          >
            TachTach
          </span>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-2 py-4 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => (
            <NavLink key={item.key} to={item.path} className={navLinkClass}>
              {item.icon}
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Logout */}
        <div className="px-2 pb-4 border-t pt-4" style={{ borderColor: 'var(--gold-border)' }}>
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm w-full transition-all duration-150"
            style={{ color: 'var(--cream-muted)' }}
            onMouseEnter={(e) => {
              e.currentTarget.style.color = 'var(--danger)'
              e.currentTarget.style.background = 'rgba(224,64,64,0.12)'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.color = 'var(--cream-muted)'
              e.currentTarget.style.background = 'transparent'
            }}
          >
            <LogOut size={16} />
            Logout
          </button>
        </div>
      </aside>

      {/* Mobile Top Bar */}
      <div className="md:hidden fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-4 py-3 border-b" style={{ background: 'rgba(18,16,12,0.97)', borderColor: 'var(--gold-border)' }}>
        <span className="text-xl font-semibold" style={{ fontFamily: '"Cormorant Garamond", serif', color: 'var(--gold)' }}>
          TachTach
        </span>
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          style={{ color: 'var(--cream-dim)' }}
          aria-label="Toggle menu"
        >
          {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileMenuOpen && (
        <div
          className="md:hidden fixed inset-0 z-40 pt-14"
          style={{ background: 'rgba(18,16,12,0.98)' }}
        >
          <div role="dialog" aria-modal="true" aria-label="Navigation menu">
          <nav className="px-4 py-4 space-y-1 overflow-x-auto">
            <div className="flex gap-2 overflow-x-auto pb-2">
              {NAV_ITEMS.map((item) => (
                <NavLink
                  key={item.key}
                  to={item.path}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-2 px-3 py-2 rounded-lg text-sm whitespace-nowrap transition-all',
                      isActive
                        ? 'text-[var(--gold)] bg-[var(--gold-bg)] border border-[var(--gold-border)]'
                        : 'text-[var(--cream-dim)] bg-[var(--surface)]',
                    )
                  }
                >
                  {item.icon}
                  {item.label}
                </NavLink>
              ))}
            </div>
            <button
              onClick={handleLogout}
              className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm mt-4"
              style={{ color: 'var(--danger)', background: 'rgba(224,64,64,0.12)' }}
            >
              <LogOut size={16} />
              Logout
            </button>
          </nav>
          </div>
        </div>
      )}

      {/* Main + Right Panel */}
      <div className="flex flex-1 min-w-0 md:pt-0 pt-14">
        {/* Main Content */}
        <main className="flex-1 min-w-0 overflow-y-auto p-6">
          {children}
        </main>

        {/* Right Preview Panel — desktop only */}
        <aside
          className="hidden lg:flex flex-col w-[360px] shrink-0 border-l h-screen sticky top-0 overflow-y-auto"
          style={{ borderColor: 'var(--gold-border)', background: 'rgba(255,240,195,0.03)' }}
        >
          <div className="px-4 py-4 border-b" style={{ borderColor: 'var(--gold-border)' }}>
            <h3 className="text-sm font-medium" style={{ color: 'var(--cream-dim)' }}>Live Preview</h3>
          </div>
          <div className="flex-1 p-4">
            <div
              className="rounded-lg overflow-hidden"
              style={{ aspectRatio: '16/9', background: 'var(--surface)', border: '1px solid var(--gold-border)' }}
            >
              <iframe
                src={`${import.meta.env.VITE_API_URL ?? 'http://localhost:3001'}/preview`}
                className="w-full h-full"
                title="Screen Preview"
              />
            </div>
            <p className="mt-3 text-xs text-center" style={{ color: 'var(--cream-muted)' }}>
              Live screen output
            </p>
          </div>
        </aside>
      </div>
    </div>
  )
}
