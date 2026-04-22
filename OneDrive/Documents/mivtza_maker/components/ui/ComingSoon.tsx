import { LucideIcon } from 'lucide-react'

interface ComingSoonProps {
  icon: LucideIcon
  title: string
  plan: string
}

export function ComingSoon({ icon: Icon, title, plan }: ComingSoonProps) {
  return (
    <div className="p-8">
      <div className="flex items-center gap-2 mb-2">
        <Icon size={14} strokeWidth={1.5} style={{ color: 'var(--text-3)' }} />
        <p
          className="text-[11px] font-semibold uppercase tracking-[0.08em]"
          style={{ color: 'var(--text-3)' }}
        >
          {title}
        </p>
      </div>
      <h1
        className="text-[22px] font-bold tracking-[-0.04em] mt-1"
        style={{ color: 'var(--text)' }}
      >
        {title}
      </h1>
      <p className="mt-2 text-[12px]" style={{ color: 'var(--text-2)' }}>
        Coming in {plan}.
      </p>
    </div>
  )
}
