import { clsx } from 'clsx'

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  shimmerX?: string
  shimmerY?: string
}

export function Card({ className, shimmerX = '50%', shimmerY = '0%', style, children, ...props }: CardProps) {
  return (
    <div
      className={clsx('bento-card', className)}
      style={{
        '--shimmer-x': shimmerX,
        '--shimmer-y': shimmerY,
        ...style,
      } as React.CSSProperties}
      {...props}
    >
      {children}
    </div>
  )
}

export function CardLabel({ className, children, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={clsx('flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-2)] mb-3', className)}
      {...props}
    >
      {children}
    </div>
  )
}

export function CardValue({ className, children, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={clsx('text-[38px] font-bold leading-none tabular tracking-[-0.06em] text-[var(--text)] mb-1.5', className)}
      {...props}
    >
      {children}
    </div>
  )
}
