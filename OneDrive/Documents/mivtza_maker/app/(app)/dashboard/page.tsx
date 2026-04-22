import { getMoisedId, isSuperDev } from '@/lib/auth/session'
import { redirect } from 'next/navigation'

export default async function DashboardPage() {
  const moisedId = await getMoisedId()
  const superDev = await isSuperDev()

  // Regular user with no org — layout should have already redirected,
  // but guard here too for safety
  if (!moisedId && !superDev) redirect('/pending')

  // Superdev without an org — send them to god mode
  if (!moisedId && superDev) redirect('/god-mode')

  return (
    <div className="p-8">
      <p className="text-[11px] font-medium uppercase tracking-[0.08em]" style={{ color: 'var(--text-2)' }}>
        Foundation · Plan 1 Complete
      </p>
      <h1
        className="text-[22px] font-bold tracking-[-0.04em] mt-2"
        style={{ color: 'var(--text)' }}
      >
        Dashboard
      </h1>
      <p className="mt-2 text-[12px]" style={{ color: 'var(--text-2)' }}>
        Org: <span className="mono" style={{ color: 'var(--text)' }}>{moisedId}</span>
      </p>
      <p className="mt-1 text-[11px]" style={{ color: 'var(--text-3)' }}>
        Bento grid coming in Plan 2.
      </p>
    </div>
  )
}
