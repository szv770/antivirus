import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Trash2, Star } from 'lucide-react'
import { api } from '../lib/api'

interface CustomDay {
  id: string
  label: string
  date: string
  style: string
  note?: string
}

const EMPTY_FORM = { label: '', date: '', style: 'celebration', note: '' }

const STYLES = [
  { key: 'celebration', label: 'Celebration' },
  { key: 'shabbos', label: 'Shabbos' },
  { key: 'yomtov', label: 'Yom Tov' },
  { key: 'fast', label: 'Fast Day' },
  { key: 'custom', label: 'Custom' },
]

export default function CustomDays() {
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)
  const [formError, setFormError] = useState('')
  const queryClient = useQueryClient()

  const { data: days, isLoading, isError } = useQuery<CustomDay[]>({
    queryKey: ['custom-days'],
    queryFn: () => api.get<CustomDay[]>('/api/custom-days'),
  })

  const addMutation = useMutation({
    mutationFn: (payload: typeof EMPTY_FORM) => api.post('/api/custom-days', payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['custom-days'] })
      setShowModal(false)
      setForm(EMPTY_FORM)
      setFormError('')
    },
    onError: (err) => setFormError(err instanceof Error ? err.message : 'Save failed'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/api/custom-days/${id}`),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['custom-days'] }),
  })

  function handleAdd() {
    if (!form.label.trim()) { setFormError('Label is required'); return }
    if (!form.date) { setFormError('Date is required'); return }
    addMutation.mutate(form)
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-medium" style={{ fontFamily: '"Cormorant Garamond", serif', color: 'var(--cream)' }}>
          Custom Days
        </h1>
        <button
          onClick={() => { setShowModal(true); setFormError('') }}
          className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium"
          style={{ background: 'var(--gold)', color: 'var(--bg)' }}
        >
          <Plus size={14} />
          Add Day
        </button>
      </div>

      {isLoading && (
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-14 rounded-xl animate-pulse" style={{ background: 'var(--surface)' }} />
          ))}
        </div>
      )}

      {isError && (
        <div className="rounded-xl p-6 text-center" style={{ background: 'var(--surface)', border: '1px solid var(--gold-border)' }}>
          <p style={{ color: 'var(--danger)' }}>Failed to load custom days</p>
        </div>
      )}

      {!isLoading && !isError && (!days || days.length === 0) && (
        <div className="rounded-xl p-10 text-center" style={{ background: 'var(--surface)', border: '1px solid var(--gold-border)' }}>
          <Star size={36} className="mx-auto mb-3" style={{ color: 'var(--cream-muted)' }} />
          <p style={{ color: 'var(--cream-dim)' }}>No custom days yet</p>
          <p className="text-sm mt-1 mb-4" style={{ color: 'var(--cream-muted)' }}>Mark special dates like Yom Tov, simchos, or school events</p>
          <button onClick={() => setShowModal(true)} className="px-4 py-2 rounded-lg text-sm font-medium" style={{ background: 'var(--gold)', color: 'var(--bg)' }}>
            Add Day
          </button>
        </div>
      )}

      {!isLoading && days && days.length > 0 && (
        <div className="space-y-2">
          {days.map((day) => (
            <div
              key={day.id}
              className="flex items-center gap-4 rounded-xl px-4 py-4 group"
              style={{ background: 'var(--surface)', border: '1px solid var(--gold-border)' }}
            >
              <div className="flex-1 min-w-0">
                <p className="font-medium" style={{ color: 'var(--cream)' }}>{day.label}</p>
                <p className="text-sm mt-0.5" style={{ color: 'var(--cream-muted)' }}>
                  {new Date(day.date).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
                  {' · '}
                  <span className="capitalize">{day.style}</span>
                </p>
                {day.note && <p className="text-xs mt-0.5" style={{ color: 'var(--cream-muted)' }}>{day.note}</p>}
              </div>
              <button
                onClick={() => deleteMutation.mutate(day.id)}
                className="p-1.5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity"
                style={{ color: 'var(--danger)', background: 'rgba(224,64,64,0.12)' }}
              >
                <Trash2 size={14} />
              </button>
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
              Add Custom Day
            </h2>

            <div>
              <label className="text-xs mb-1.5 block" style={{ color: 'var(--cream-muted)' }}>Label</label>
              <input
                type="text"
                value={form.label}
                onChange={(e) => setForm((f) => ({ ...f, label: e.target.value }))}
                placeholder="e.g. Purim Katan"
                className="w-full rounded-lg px-3 py-2 text-sm outline-none"
                style={{ background: 'var(--surface)', border: '1px solid var(--gold-border)', color: 'var(--cream)' }}
              />
            </div>

            <div>
              <label className="text-xs mb-1.5 block" style={{ color: 'var(--cream-muted)' }}>Date</label>
              <input
                type="date"
                value={form.date}
                onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
                className="w-full rounded-lg px-3 py-2 text-sm outline-none"
                style={{ background: 'var(--surface)', border: '1px solid var(--gold-border)', color: 'var(--cream)', colorScheme: 'dark' }}
              />
            </div>

            <div>
              <label className="text-xs mb-2 block" style={{ color: 'var(--cream-muted)' }}>Style</label>
              <div className="grid grid-cols-3 gap-2">
                {STYLES.map((s) => (
                  <button
                    key={s.key}
                    onClick={() => setForm((f) => ({ ...f, style: s.key }))}
                    className="px-3 py-2 rounded-lg text-xs transition-all"
                    style={{
                      background: form.style === s.key ? 'var(--gold-bg)' : 'var(--surface)',
                      border: `1px solid ${form.style === s.key ? 'var(--gold)' : 'var(--gold-border)'}`,
                      color: form.style === s.key ? 'var(--gold)' : 'var(--cream-dim)',
                    }}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs mb-1.5 block" style={{ color: 'var(--cream-muted)' }}>Note (optional)</label>
              <input
                type="text"
                value={form.note}
                onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))}
                placeholder="Additional details…"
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
                {addMutation.isPending ? 'Saving…' : 'Add'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
