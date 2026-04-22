import { cva, type VariantProps } from 'class-variance-authority'
import { clsx } from 'clsx'

const badgeVariants = cva(
  'inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold border',
  {
    variants: {
      level: {
        gold:    'text-[var(--level-alef)]   border-[var(--level-alef)]/25   bg-[var(--level-alef)]/8',
        blue:    'text-[var(--level-bet)]    border-[var(--level-bet)]/20    bg-[var(--level-bet)]/6',
        violet:  'text-[var(--level-gimel)]  border-[var(--level-gimel)]/20  bg-[var(--level-gimel)]/6',
        pink:    'text-[var(--level-dalet)]  border-[var(--level-dalet)]/18  bg-[var(--level-dalet)]/5',
        emerald: 'text-[var(--level-hey)]    border-[var(--level-hey)]/20    bg-[var(--level-hey)]/6',
        zinc:    'text-[var(--text-2)]       border-[var(--border)]          bg-[var(--bg-2)]',
      },
    },
    defaultVariants: { level: 'zinc' },
  }
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, level, ...props }: BadgeProps) {
  return (
    <span className={clsx(badgeVariants({ level }), className)} {...props} />
  )
}
