import { Navigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'

interface Props {
  children: React.ReactNode
}

export function AuthGuard({ children }: Props) {
  const { data, isLoading, isError } = useAuth()

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen" style={{ background: 'var(--bg)' }}>
        <div className="text-center">
          <div className="w-8 h-8 border-2 rounded-full animate-spin mx-auto mb-4" style={{ borderColor: 'var(--gold-border)', borderTopColor: 'var(--gold)' }} />
          <p style={{ color: 'var(--cream-muted)' }}>Loading…</p>
        </div>
      </div>
    )
  }

  if (isError || !data?.authenticated) {
    return <Navigate to="/login" replace />
  }

  return <>{children}</>
}
