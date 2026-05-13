import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Monitor, Megaphone, RefreshCw } from 'lucide-react'
import { api } from '../lib/api'
import { ScreenHealthBadge } from '../components/ScreenHealthBadge'
import { TakeoverComposer } from '../components/TakeoverComposer'

interface Device {
  id: string
  name: string
  status: string
  lastHeartbeatAt: string | null
  serialNumber: string
}

interface TakeoverPayload {
  text: string
  style: string
  durationSeconds: number
}

export default function Dashboard() {
  const [showComposer, setShowComposer] = useState(false)
  const queryClient = useQueryClient()

  const { data: devices, isLoading, isError, refetch } = useQuery<Device[]>({
    queryKey: ['devices'],
    queryFn: () => api.get<Device[]>('/api/devices'),
    refetchInterval: 30_000,
  })

  const takeoverMutation = useMutation({
    mutationFn: (payload: TakeoverPayload) => api.post('/api/messages/takeover', payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['messages'] })
      setShowComposer(false)
    },
  })

  async function handleSend(msg: TakeoverPayload) {
    await takeoverMutation.mutateAsync(msg)
  }

  const activeCount = devices?.filter((d) => d.status === 'active').length ?? 0
  const offlineCount = devices?.filter((d) => d.status === 'offline').length ?? 0

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-medium" style={{ fontFamily: '"Cormorant Garamond", serif', color: 'var(--cream)' }}>
          Dashboard
        </h1>
        <div className="flex gap-2">
          <button
            onClick={() => void refetch()}
            className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-all"
            style={{ background: 'var(--surface)', border: '1px solid var(--gold-border)', color: 'var(--cream-dim)' }}
          >
            <RefreshCw size={14} />
            Refresh
          </button>
          <button
            onClick={() => setShowComposer(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all"
            style={{ background: 'var(--gold)', color: 'var(--bg)' }}
          >
            <Megaphone size={14} />
            Send Announcement
          </button>
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Total Screens', value: devices?.length ?? '—' },
          { label: 'Active', value: activeCount, color: 'var(--success)' },
          { label: 'Offline', value: offlineCount, color: offlineCount > 0 ? 'var(--danger)' : 'var(--cream-muted)' },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-xl p-4"
            style={{ background: 'var(--surface)', border: '1px solid var(--gold-border)' }}
          >
            <p className="text-xs" style={{ color: 'var(--cream-muted)' }}>{stat.label}</p>
            <p className="text-2xl font-semibold mt-1" style={{ color: stat.color ?? 'var(--cream)', fontFamily: '"Cormorant Garamond", serif' }}>
              {stat.value}
            </p>
          </div>
        ))}
      </div>

      {/* Announcement Composer Modal */}
      {showComposer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(18,16,12,0.85)' }}>
          <div className="w-full max-w-lg">
            {takeoverMutation.isError && (
              <p className="mb-3 text-sm px-3 py-2 rounded-lg" style={{ color: 'var(--danger)', background: 'rgba(224,64,64,0.12)' }}>
                {takeoverMutation.error instanceof Error ? takeoverMutation.error.message : 'Failed to send'}
              </p>
            )}
            <TakeoverComposer onSend={handleSend} onClose={() => setShowComposer(false)} />
          </div>
        </div>
      )}

      {/* Device List */}
      <div>
        <h2 className="text-xl mb-3" style={{ fontFamily: '"Cormorant Garamond", serif', color: 'var(--cream-dim)' }}>
          Screen Health
        </h2>

        {isLoading && (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-16 rounded-xl animate-pulse" style={{ background: 'var(--surface)' }} />
            ))}
          </div>
        )}

        {isError && (
          <div className="rounded-xl p-6 text-center" style={{ background: 'var(--surface)', border: '1px solid var(--gold-border)' }}>
            <p style={{ color: 'var(--danger)' }}>Failed to load devices</p>
            <button onClick={() => void refetch()} className="mt-3 text-sm underline" style={{ color: 'var(--gold)' }}>
              Try again
            </button>
          </div>
        )}

        {!isLoading && !isError && (!devices || devices.length === 0) && (
          <div className="rounded-xl p-8 text-center" style={{ background: 'var(--surface)', border: '1px solid var(--gold-border)' }}>
            <Monitor size={32} className="mx-auto mb-3" style={{ color: 'var(--cream-muted)' }} />
            <p style={{ color: 'var(--cream-dim)' }}>No screens registered yet</p>
            <p className="text-sm mt-1" style={{ color: 'var(--cream-muted)' }}>Visit Devices to add your first screen</p>
          </div>
        )}

        {!isLoading && devices && devices.length > 0 && (
          <div className="space-y-2">
            {devices.map((device) => (
              <div
                key={device.id}
                className="flex items-center gap-4 rounded-xl px-4 py-4"
                style={{ background: 'var(--surface)', border: '1px solid var(--gold-border)' }}
              >
                <Monitor size={18} style={{ color: 'var(--gold)', flexShrink: 0 }} />
                <div className="flex-1 min-w-0">
                  <p className="font-medium" style={{ color: 'var(--cream)' }}>{device.name}</p>
                  <p className="text-xs" style={{ color: 'var(--cream-muted)' }}>SN: {device.serialNumber}</p>
                </div>
                <ScreenHealthBadge lastHeartbeatAt={device.lastHeartbeatAt} status={device.status} />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
