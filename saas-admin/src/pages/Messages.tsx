import { useState, useEffect, useRef } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Trash2, MessageSquare } from 'lucide-react'
import { api } from '../lib/api'
import { TakeoverComposer } from '../components/TakeoverComposer'

interface ActiveMessage {
  id: string
  text: string
  style: string
  durationSeconds: number
  createdAt: string
}

interface BannerSettings {
  enabled: boolean
  text: string
}

interface TakeoverPayload {
  text: string
  style: string
  durationSeconds: number
}

export default function Messages() {
  const queryClient = useQueryClient()

  const { data: messages, isLoading: msgsLoading } = useQuery<ActiveMessage[]>({
    queryKey: ['messages', 'active'],
    queryFn: () => api.get<ActiveMessage[]>('/api/messages/active'),
    refetchInterval: 10_000,
  })

  const { data: banner, isLoading: bannerLoading } = useQuery<BannerSettings>({
    queryKey: ['messages', 'banner'],
    queryFn: () => api.get<BannerSettings>('/api/messages/banner'),
  })

  const [bannerText, setBannerText] = useState('')
  const [bannerEnabled, setBannerEnabled] = useState(false)
  const bannerInitialized = useRef(false)

  // Sync banner from server only once on first load
  useEffect(() => {
    if (banner && !bannerInitialized.current) {
      bannerInitialized.current = true
      setBannerText(banner.text ?? '')
      setBannerEnabled(banner.enabled ?? false)
    }
  }, [banner])

  const takeoverMutation = useMutation({
    mutationFn: (payload: TakeoverPayload) => api.post('/api/messages/takeover', payload),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['messages'] }),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/api/messages/${id}`),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['messages', 'active'] }),
  })

  const bannerMutation = useMutation({
    mutationFn: (payload: BannerSettings) => api.put('/api/messages/banner', payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['messages', 'banner'] })
    },
  })

  // Reset "Saved!" label back to "Save Banner" after 2 seconds
  useEffect(() => {
    if (bannerMutation.isSuccess) {
      const t = setTimeout(() => bannerMutation.reset(), 2000)
      return () => clearTimeout(t)
    }
  }, [bannerMutation.isSuccess])

  async function handleSend(msg: TakeoverPayload) {
    await takeoverMutation.mutateAsync(msg)
  }

  return (
    <div className="space-y-8 max-w-2xl">
      <h1 className="text-3xl font-medium" style={{ fontFamily: '"Cormorant Garamond", serif', color: 'var(--cream)' }}>
        Messages
      </h1>

      {/* Takeover Composer */}
      <section>
        <h2 className="text-xl mb-3" style={{ fontFamily: '"Cormorant Garamond", serif', color: 'var(--cream-dim)' }}>
          Send Announcement
        </h2>
        {takeoverMutation.isError && (
          <p className="mb-3 text-sm px-3 py-2 rounded-lg" style={{ color: 'var(--danger)', background: 'rgba(224,64,64,0.12)' }}>
            {takeoverMutation.error instanceof Error ? takeoverMutation.error.message : 'Failed to send'}
          </p>
        )}
        <TakeoverComposer onSend={handleSend} />
      </section>

      {/* Active Messages */}
      <section>
        <h2 className="text-xl mb-3" style={{ fontFamily: '"Cormorant Garamond", serif', color: 'var(--cream-dim)' }}>
          Active Messages
        </h2>
        {msgsLoading && (
          <div className="space-y-2">
            {[1, 2].map((i) => <div key={i} className="h-14 rounded-xl animate-pulse" style={{ background: 'var(--surface)' }} />)}
          </div>
        )}
        {!msgsLoading && (!messages || messages.length === 0) && (
          <div className="rounded-xl p-6 text-center" style={{ background: 'var(--surface)', border: '1px solid var(--gold-border)' }}>
            <MessageSquare size={28} className="mx-auto mb-2" style={{ color: 'var(--cream-muted)' }} />
            <p className="text-sm" style={{ color: 'var(--cream-muted)' }}>No active messages</p>
          </div>
        )}
        {!msgsLoading && messages && messages.length > 0 && (
          <div className="space-y-2">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className="flex items-center gap-3 rounded-xl px-4 py-3 group"
                style={{ background: 'var(--surface)', border: '1px solid var(--gold-border)' }}
              >
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate" style={{ color: 'var(--cream)' }}>{msg.text}</p>
                  <p className="text-xs mt-0.5 capitalize" style={{ color: 'var(--cream-muted)' }}>
                    {msg.style.replace(/_/g, ' ')}
                    {msg.durationSeconds > 0 ? ` · ${msg.durationSeconds}s` : ' · Until dismissed'}
                  </p>
                </div>
                <button
                  onClick={() => deleteMutation.mutate(msg.id)}
                  className="p-1.5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity"
                  style={{ color: 'var(--danger)', background: 'rgba(224,64,64,0.12)' }}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Banner Settings */}
      <section>
        <h2 className="text-xl mb-3" style={{ fontFamily: '"Cormorant Garamond", serif', color: 'var(--cream-dim)' }}>
          Scrolling Banner
        </h2>
        <div
          className="rounded-xl p-5 space-y-4"
          style={{ background: 'var(--surface)', border: '1px solid var(--gold-border)' }}
        >
          {bannerLoading ? (
            <div className="h-20 animate-pulse rounded-lg" style={{ background: 'rgba(255,240,195,0.05)' }} />
          ) : (
            <>
              <div className="flex items-center justify-between">
                <span className="text-sm" style={{ color: 'var(--cream-dim)' }}>Enable banner</span>
                <button
                  onClick={() => setBannerEnabled((v) => !v)}
                  className="w-10 h-5 rounded-full relative transition-colors"
                  style={{ background: bannerEnabled ? 'var(--gold)' : 'rgba(239,227,192,0.2)' }}
                >
                  <span
                    className="absolute top-0.5 w-4 h-4 rounded-full transition-all"
                    style={{ left: bannerEnabled ? '22px' : '2px', background: bannerEnabled ? 'var(--bg)' : 'var(--cream-muted)' }}
                  />
                </button>
              </div>
              <div>
                <label className="text-xs mb-1.5 block" style={{ color: 'var(--cream-muted)' }}>Banner Text</label>
                <input
                  type="text"
                  value={bannerText}
                  onChange={(e) => setBannerText(e.target.value)}
                  placeholder="Announcement text that scrolls across the screen…"
                  className="w-full rounded-lg px-3 py-2 text-sm outline-none"
                  style={{ background: 'rgba(255,240,195,0.06)', border: '1px solid var(--gold-border)', color: 'var(--cream)' }}
                />
              </div>
              {bannerMutation.isError && (
                <p className="text-sm" style={{ color: 'var(--danger)' }}>
                  {bannerMutation.error instanceof Error ? bannerMutation.error.message : 'Save failed'}
                </p>
              )}
              <button
                onClick={() => bannerMutation.mutate({ enabled: bannerEnabled, text: bannerText })}
                disabled={bannerMutation.isPending}
                className="px-4 py-2 rounded-lg text-sm font-medium disabled:opacity-50"
                style={{ background: 'var(--gold)', color: 'var(--bg)' }}
              >
                {bannerMutation.isPending ? 'Saving…' : bannerMutation.isSuccess ? 'Saved!' : 'Save Banner'}
              </button>
            </>
          )}
        </div>
      </section>
    </div>
  )
}
