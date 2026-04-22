import { isSuperDev } from '@/lib/auth/session'
import { redirect } from 'next/navigation'
import { Terminal, Shield, Building2, Users, Database, Zap } from 'lucide-react'

export default async function GodModePage() {
  const superDev = await isSuperDev()
  if (!superDev) redirect('/dashboard')

  const cards = [
    {
      icon: Building2,
      title: 'Schools',
      description: 'Create and manage school organizations in Clerk.',
      status: 'coming soon',
    },
    {
      icon: Users,
      title: 'Users',
      description: 'Manage user roles and organization membership.',
      status: 'coming soon',
    },
    {
      icon: Database,
      title: 'Database',
      description: 'Inspect tenant data, run migrations, view audit log.',
      status: 'coming soon',
    },
    {
      icon: Zap,
      title: 'Broadcast',
      description: 'Push announcements and mission events to all schools.',
      status: 'coming soon',
    },
  ]

  return (
    <div className="p-8 max-w-3xl">
      {/* Header */}
      <div className="flex items-center gap-3 mb-1">
        <div
          className="w-8 h-8 rounded-lg flex items-center justify-center"
          style={{
            background: 'rgba(212,170,50,0.08)',
            border: '0.5px solid rgba(212,170,50,0.25)',
          }}
        >
          <Terminal size={14} strokeWidth={1.5} style={{ color: 'var(--accent-gold)' }} />
        </div>
        <p
          className="text-[11px] font-semibold uppercase tracking-[0.09em]"
          style={{ color: 'var(--accent-gold)' }}
        >
          God Mode
        </p>
      </div>

      <h1
        className="text-[22px] font-bold tracking-[-0.04em] mt-2"
        style={{ color: 'var(--text)' }}
      >
        Developer Console
      </h1>
      <p className="mt-1 text-[13px]" style={{ color: 'var(--text-2)' }}>
        Platform-wide controls. Only accessible with superdev role.
      </p>

      {/* Superdev badge */}
      <div
        className="mt-4 mb-8 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium"
        style={{
          background: 'rgba(212,170,50,0.08)',
          border: '0.5px solid rgba(212,170,50,0.2)',
          color: 'var(--accent-gold)',
        }}
      >
        <Shield size={10} strokeWidth={2} />
        Authenticated as superdev
      </div>

      {/* Getting started */}
      <div
        className="rounded-xl p-5 mb-8"
        style={{ background: 'var(--bg-2)', border: '0.5px solid var(--border)' }}
      >
        <p className="text-[12px] font-semibold mb-3" style={{ color: 'var(--text)' }}>
          Getting started
        </p>
        <ol className="flex flex-col gap-2">
          {[
            'Go to dashboard.clerk.com → Organizations → Create an organization for your school',
            'Add yourself as a member of that organization',
            'Sign out and back in — you\'ll land on the dashboard with full tenant context',
          ].map((step, i) => (
            <li key={i} className="flex gap-3 text-[12px]" style={{ color: 'var(--text-2)' }}>
              <span
                className="w-5 h-5 rounded-full flex-shrink-0 flex items-center justify-center text-[10px] font-bold mt-0.5"
                style={{
                  background: 'var(--bg-3)',
                  border: '0.5px solid var(--border)',
                  color: 'var(--text-3)',
                }}
              >
                {i + 1}
              </span>
              {step}
            </li>
          ))}
        </ol>
      </div>

      {/* Feature cards */}
      <div className="grid grid-cols-2 gap-3">
        {cards.map(({ icon: Icon, title, description, status }) => (
          <div
            key={title}
            className="rounded-xl p-4 flex flex-col gap-2"
            style={{ background: 'var(--bg-2)', border: '0.5px solid var(--border)' }}
          >
            <div className="flex items-center justify-between">
              <Icon size={14} strokeWidth={1.5} style={{ color: 'var(--text-3)' }} />
              <span
                className="text-[10px] font-medium px-1.5 py-0.5 rounded"
                style={{
                  background: 'var(--bg-3)',
                  color: 'var(--text-3)',
                  border: '0.5px solid var(--border)',
                }}
              >
                {status}
              </span>
            </div>
            <p className="text-[13px] font-medium" style={{ color: 'var(--text)' }}>{title}</p>
            <p className="text-[11px] leading-relaxed" style={{ color: 'var(--text-3)' }}>
              {description}
            </p>
          </div>
        ))}
      </div>
    </div>
  )
}
