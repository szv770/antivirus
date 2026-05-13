import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Trash2, Rss, ExternalLink } from 'lucide-react'
import { api } from '../lib/api'

interface RSSFeed {
  id: string
  label: string
  url: string
  latestHeadline?: string
}

const EMPTY_FORM = { label: '', url: '' }

export default function RSSFeeds() {
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)
  const [formError, setFormError] = useState('')
  const queryClient = useQueryClient()

  const { data: feeds, isLoading, isError } = useQuery<RSSFeed[]>({
    queryKey: ['rss-feeds'],
    queryFn: () => api.get<RSSFeed[]>('/api/rss'),
  })

  const addMutation = useMutation({
    mutationFn: (payload: typeof EMPTY_FORM) => api.post('/api/rss', payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['rss-feeds'] })
      setShowModal(false)
      setForm(EMPTY_FORM)
      setFormError('')
    },
    onError: (err) => setFormError(err instanceof Error ? err.message : 'Save failed'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/api/rss/${id}`),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['rss-feeds'] }),
  })

  function handleAdd() {
    if (!form.label.trim()) { setFormError('Label is required'); return }
    if (!form.url.trim()) { setFormError('URL is required'); return }
    try { new URL(form.url) } catch { setFormError('Please enter a valid URL'); return }
    addMutation.mutate(form)
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-medium" style={{ fontFamily: '"Cormorant Garamond", serif', color: 'var(--cream)' }}>
          RSS Feeds
        </h1>
        <button
          onClick={() => { setShowModal(true); setFormError('') }}
          className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium"
          style={{ background: 'var(--gold)', color: 'var(--bg)' }}
        >
          <Plus size={14} />
          Add Feed
        </button>
      </div>

      {isLoading && (
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-20 rounded-xl animate-pulse" style={{ background: 'var(--surface)' }} />
          ))}
        </div>
      )}

      {isError && (
        <div className="rounded-xl p-6 text-center" style={{ background: 'var(--surface)', border: '1px solid var(--gold-border)' }}>
          <p style={{ color: 'var(--danger)' }}>Failed to load RSS feeds</p>
        </div>
      )}

      {!isLoading && !isError && (!feeds || feeds.length === 0) && (
        <div className="rounded-xl p-10 text-center" style={{ background: 'var(--surface)', border: '1px solid var(--gold-border)' }}>
          <Rss size={36} className="mx-auto mb-3" style={{ color: 'var(--cream-muted)' }} />
          <p style={{ color: 'var(--cream-dim)' }}>No RSS feeds configured</p>
          <p className="text-sm mt-1 mb-4" style={{ color: 'var(--cream-muted)' }}>Add live news and content feeds to your display</p>
          <button onClick={() => setShowModal(true)} className="px-4 py-2 rounded-lg text-sm font-medium" style={{ background: 'var(--gold)', color: 'var(--bg)' }}>
            Add Feed
          </button>
        </div>
      )}

      {!isLoading && feeds && feeds.length > 0 && (
        <div className="space-y-3">
          {feeds.map((feed) => (
            <div
              key={feed.id}
              className="rounded-xl px-4 py-4 group"
              style={{ background: 'var(--surface)', border: '1px solid var(--gold-border)' }}
            >
              <div className="flex items-start gap-3">
                <Rss size={16} className="mt-0.5 shrink-0" style={{ color: 'var(--gold)' }} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-medium" style={{ color: 'var(--cream)' }}>{feed.label}</p>
                    <a
                      href={feed.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="opacity-0 group-hover:opacity-100 transition-opacity"
                      style={{ color: 'var(--cream-muted)' }}
                    >
                      <ExternalLink size={12} />
                    </a>
                  </div>
                  <p className="text-xs mt-0.5 truncate" style={{ color: 'var(--cream-muted)' }}>{feed.url}</p>
                  {feed.latestHeadline && (
                    <p className="text-xs mt-1.5 italic" style={{ color: 'var(--cream-dim)' }}>
                      Latest: {feed.latestHeadline}
                    </p>
                  )}
                </div>
                <button
                  onClick={() => deleteMutation.mutate(feed.id)}
                  className="p-1.5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                  style={{ color: 'var(--danger)', background: 'rgba(224,64,64,0.12)' }}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: 'rgba(18,16,12,0.85)' }}
          onClick={(e) => { if (e.target === e.currentTarget) setShowModal(false) }}
        >
          <div
            className="w-full max-w-md rounded-2xl p-6 space-y-4"
            style={{ background: '#1a1712', border: '1px solid var(--gold-border)' }}
          >
            <h2 className="text-xl" style={{ fontFamily: '"Cormorant Garamond", serif', color: 'var(--cream)' }}>
              Add RSS Feed
            </h2>

            <div>
              <label className="text-xs mb-1.5 block" style={{ color: 'var(--cream-muted)' }}>Label</label>
              <input
                type="text"
                value={form.label}
                onChange={(e) => setForm((f) => ({ ...f, label: e.target.value }))}
                placeholder="e.g. Jewish News"
                className="w-full rounded-lg px-3 py-2 text-sm outline-none"
                style={{ background: 'var(--surface)', border: '1px solid var(--gold-border)', color: 'var(--cream)' }}
              />
            </div>

            <div>
              <label className="text-xs mb-1.5 block" style={{ color: 'var(--cream-muted)' }}>Feed URL</label>
              <input
                type="url"
                value={form.url}
                onChange={(e) => setForm((f) => ({ ...f, url: e.target.value }))}
                placeholder="https://example.com/feed.rss"
                className="w-full rounded-lg px-3 py-2 text-sm outline-none"
                style={{ background: 'var(--surface)', border: '1px solid var(--gold-border)', color: 'var(--cream)' }}
              />
            </div>

            {formError && <p className="text-sm" style={{ color: 'var(--danger)' }}>{formError}</p>}

            <div className="flex gap-3 pt-1">
              <button
                onClick={() => { setShowModal(false); setFormError('') }}
                className="flex-1 py-2.5 rounded-lg text-sm"
                style={{ background: 'var(--surface)', border: '1px solid var(--gold-border)', color: 'var(--cream-dim)' }}
              >
                Cancel
              </button>
              <button
                onClick={handleAdd}
                disabled={addMutation.isPending}
                className="flex-1 py-2.5 rounded-lg text-sm font-medium disabled:opacity-50"
                style={{ background: 'var(--gold)', color: 'var(--bg)' }}
              >
                {addMutation.isPending ? 'Adding…' : 'Add Feed'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
