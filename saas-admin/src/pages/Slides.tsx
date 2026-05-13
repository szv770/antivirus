import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Images } from 'lucide-react'
import { Reorder } from 'framer-motion'
import { api } from '../lib/api'
import { SlideCard, type Slide } from '../components/SlideCard'

const SLIDE_TYPES = [
  { key: 'text', label: 'Text' },
  { key: 'image', label: 'Image / URL' },
  { key: 'zmanim', label: 'Zmanim' },
  { key: 'rss', label: 'RSS Feed' },
  { key: 'hayom_yom', label: "Hayom Yom" },
  { key: 'tanya', label: 'Tanya' },
  { key: 'google_photos', label: 'Google Photos' },
]

export default function Slides() {
  const [showAddModal, setShowAddModal] = useState(false)
  const [selectedType, setSelectedType] = useState('text')
  const [newTitle, setNewTitle] = useState('')
  const [newContent, setNewContent] = useState('')
  const [addError, setAddError] = useState('')
  const queryClient = useQueryClient()

  const { data: slides, isLoading, isError } = useQuery<Slide[]>({
    queryKey: ['slides'],
    queryFn: () => api.get<Slide[]>('/api/slides'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/api/slides/${id}`),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['slides'] }),
  })

  const toggleMutation = useMutation({
    mutationFn: ({ id, enabled }: { id: string; enabled: boolean }) =>
      api.put(`/api/slides/${id}`, { enabled }),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['slides'] }),
  })

  const addMutation = useMutation({
    mutationFn: (payload: { type: string; title: string; content: string }) =>
      api.post('/api/slides', payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['slides'] })
      setShowAddModal(false)
      setNewTitle('')
      setNewContent('')
      setAddError('')
    },
    onError: (err) => {
      setAddError(err instanceof Error ? err.message : 'Failed to add slide')
    },
  })

  const reorderMutation = useMutation({
    mutationFn: (ids: string[]) => api.put('/api/slides/order', { ids }),
  })

  const [localSlides, setLocalSlides] = useState<Slide[] | null>(null)
  const displaySlides = localSlides ?? slides ?? []

  function handleReorder(newOrder: Slide[]) {
    setLocalSlides(newOrder)
    reorderMutation.mutate(newOrder.map((s) => s.id))
  }

  function handleAdd() {
    if (!newTitle.trim()) {
      setAddError('Title is required')
      return
    }
    setAddError('')
    addMutation.mutate({ type: selectedType, title: newTitle, content: newContent })
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-medium" style={{ fontFamily: '"Cormorant Garamond", serif', color: 'var(--cream)' }}>
          Slides
        </h1>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium"
          style={{ background: 'var(--gold)', color: 'var(--bg)' }}
        >
          <Plus size={14} />
          Add Slide
        </button>
      </div>

      {isLoading && (
        <div className="space-y-2">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-16 rounded-xl animate-pulse" style={{ background: 'var(--surface)' }} />
          ))}
        </div>
      )}

      {isError && (
        <div className="rounded-xl p-6 text-center" style={{ background: 'var(--surface)', border: '1px solid var(--gold-border)' }}>
          <p style={{ color: 'var(--danger)' }}>Failed to load slides</p>
        </div>
      )}

      {!isLoading && !isError && displaySlides.length === 0 && (
        <div className="rounded-xl p-10 text-center" style={{ background: 'var(--surface)', border: '1px solid var(--gold-border)' }}>
          <Images size={36} className="mx-auto mb-3" style={{ color: 'var(--cream-muted)' }} />
          <p style={{ color: 'var(--cream-dim)' }}>No slides yet</p>
          <p className="text-sm mt-1 mb-4" style={{ color: 'var(--cream-muted)' }}>Add your first slide to get started</p>
          <button
            onClick={() => setShowAddModal(true)}
            className="px-4 py-2 rounded-lg text-sm font-medium"
            style={{ background: 'var(--gold)', color: 'var(--bg)' }}
          >
            Add Slide
          </button>
        </div>
      )}

      {!isLoading && displaySlides.length > 0 && (
        <Reorder.Group axis="y" values={displaySlides} onReorder={handleReorder} className="space-y-2">
          {displaySlides.map((slide) => (
            <Reorder.Item key={slide.id} value={slide} className="list-none">
              <SlideCard
                slide={slide}
                onDelete={(id) => deleteMutation.mutate(id)}
                onToggle={(id, enabled) => toggleMutation.mutate({ id, enabled })}
              />
            </Reorder.Item>
          ))}
        </Reorder.Group>
      )}

      {/* Add Slide Modal */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: 'rgba(18,16,12,0.85)' }}
          onClick={(e) => { if (e.target === e.currentTarget) setShowAddModal(false) }}
        >
          <div
            className="w-full max-w-md rounded-2xl p-6 space-y-5"
            style={{ background: '#1a1712', border: '1px solid var(--gold-border)' }}
          >
            <h2 className="text-xl" style={{ fontFamily: '"Cormorant Garamond", serif', color: 'var(--cream)' }}>
              Add Slide
            </h2>

            <div>
              <label className="text-xs mb-2 block" style={{ color: 'var(--cream-muted)' }}>Type</label>
              <div className="grid grid-cols-3 gap-2">
                {SLIDE_TYPES.map((t) => (
                  <button
                    key={t.key}
                    onClick={() => setSelectedType(t.key)}
                    className="px-3 py-2 rounded-lg text-xs transition-all"
                    style={{
                      background: selectedType === t.key ? 'var(--gold-bg)' : 'var(--surface)',
                      border: `1px solid ${selectedType === t.key ? 'var(--gold)' : 'var(--gold-border)'}`,
                      color: selectedType === t.key ? 'var(--gold)' : 'var(--cream-dim)',
                    }}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs mb-1.5 block" style={{ color: 'var(--cream-muted)' }}>Title</label>
              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Slide title"
                className="w-full rounded-lg px-3 py-2 text-sm outline-none"
                style={{ background: 'var(--surface)', border: '1px solid var(--gold-border)', color: 'var(--cream)' }}
              />
            </div>

            {(selectedType === 'text' || selectedType === 'image') && (
              <div>
                <label className="text-xs mb-1.5 block" style={{ color: 'var(--cream-muted)' }}>
                  {selectedType === 'image' ? 'Image URL' : 'Content'}
                </label>
                <textarea
                  value={newContent}
                  onChange={(e) => setNewContent(e.target.value)}
                  placeholder={selectedType === 'image' ? 'https://…' : 'Slide text…'}
                  rows={3}
                  className="w-full rounded-lg px-3 py-2 text-sm outline-none resize-none"
                  style={{ background: 'var(--surface)', border: '1px solid var(--gold-border)', color: 'var(--cream)' }}
                />
              </div>
            )}

            {addError && (
              <p className="text-sm" style={{ color: 'var(--danger)' }}>{addError}</p>
            )}

            <div className="flex gap-3 pt-1">
              <button
                onClick={() => { setShowAddModal(false); setAddError('') }}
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
                {addMutation.isPending ? 'Adding…' : 'Add Slide'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
