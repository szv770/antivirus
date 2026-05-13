interface Props {
  lastHeartbeatAt: string | null
  status: string
}

function getElapsed(ts: string | null): { label: string; level: 'ok' | 'warn' | 'danger' } {
  if (!ts) return { label: 'Never seen', level: 'danger' }
  const diff = Date.now() - new Date(ts).getTime()
  const secs = Math.floor(diff / 1000)
  if (secs < 120) return { label: `Active · last seen ${secs}s ago`, level: 'ok' }
  const mins = Math.floor(secs / 60)
  if (mins < 60) return { label: `Warning · last seen ${mins}m ago`, level: 'warn' }
  const hrs = Math.floor(mins / 60)
  return { label: `Offline · last seen ${hrs}h ago`, level: 'danger' }
}

const DOT_COLORS = {
  ok: '#5CBF60',
  warn: '#D4A84B',
  danger: '#E04040',
}

export function ScreenHealthBadge({ lastHeartbeatAt, status }: Props) {
  const computed = status === 'offline'
    ? { label: 'Offline', level: 'danger' as const }
    : getElapsed(lastHeartbeatAt)

  return (
    <span className="inline-flex items-center gap-1.5 text-xs">
      <span
        className="w-2 h-2 rounded-full shrink-0"
        style={{
          background: DOT_COLORS[computed.level],
          boxShadow: `0 0 6px ${DOT_COLORS[computed.level]}`,
        }}
      />
      <span style={{ color: computed.level === 'ok' ? 'var(--success)' : computed.level === 'warn' ? 'var(--gold)' : 'var(--danger)' }}>
        {computed.label}
      </span>
    </span>
  )
}
