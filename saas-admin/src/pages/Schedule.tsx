import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Pencil, Trash2, CalendarDays } from 'lucide-react'
import { api } from '../lib/api'

interface ScheduleEntry {
  id: string
  name: string
  startTime: string
  endTime: string
  daysOfWeek: number[]
}

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

const EMPTY_FORM = { name: '', startTime: '', endTime: '', daysOfWeek: [0, 1, 2, 3, 4] }

export default function Schedule() {
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState<ScheduleEntry | null>(null)
  const [form, setForm] = useState<typeof EMPTY_FORM>(EMPTY_FORM)
  const [formError, setFormError] = useState('')
  const queryClient = useQueryClient()

  const { data: entries, isLoading, isError } = useQuery<ScheduleEntry[]>({
    queryKey: ['schedule'],
    queryFn: () => api.get<ScheduleEntry[]>('/api/schedule'),
  })

  const saveMutation = useMutation({
    mutationFn: (payload: Omit<ScheduleEntry, 'id'> & { id?: string }) =>
      payload.id
        ? api.put(`/api/schedule/${payload.id}`, payload)
        : api.post('/api/schedule', payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['schedule'] })
      closeModal()
    },
    onError: (err) => setFormError(err instanceof Error ? err.message : 'Save failed'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/api/schedule/${id}`),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['schedule'] }),
  })

  function openNew() {
    setEditing(null)
    setForm(EMPTY_FORM)
    setFormError('')
    setShowModal(true)
  }

  function openEdit(entry: ScheduleEntry) {
    setEditing(entry)
    setForm({ name: entry.name, startTime: entry.startTime, endTime: entry.endTime, daysOfWeek: entry.daysOfWeek })
    setFormError('')
    setShowModal(true)
  }

  function closeModal() {
    setShowModal(false)
    setEditing(null)
    setFormError('')
  }

  function toggleDay(day: number) {
    setForm((f) => ({
      ...f,
      daysOfWeek: f.daysOfWeek.includes(day)
        ? f.daysOfWeek.filter((d) => d !== day)
        : [...f.daysOfWeek, day],
    }))
  }

  function handleSave() {
    if (!form.name.trim()) { setFormError('Name is required'); return }
    if (!form.startTime || !form.endTime) { setFormError('Start and end times are required'); return }
    saveMutation.mutate(editing ? { ...form, id: editing.id } : form)
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-medium" style={{ fontFamily: '"Cormorant Garamond", serif', color: 'var(--cream)' }}>
          Schedule
        </h1>
        <button
          onClick={openNew}
          className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium"
          style={{ background: 'var(--gold)', color: 'var(--bg)' }}
        >
          <Plus size={14} />
          Add Entry
        </button>
      </div>

      {isLoading && (
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-16 rounded-xl animate-pulse" style={{ background: 'var(--surface)' }} />
          ))}
        </div>
      )}

      {isError && (
        <div className="rounded-xl p-6 text-center" style={{ background: 'var(--surface)', border: '1px solid var(--gold-border)' }}>
          <p style={{ color: 'var(--danger)' }}>Failed to load schedule</p>
        </div>
      )}

      {!isLoading && !isError && (!entries || entries.length === 0) && (
        <div className="rounded-xl p-10 text-center" style={{ background: 'var(--surface)', border: '1px solid var(--gold-border)' }}>
          <CalendarDays size={36} className="mx-auto mb-3" style={{ color: 'var(--cream-muted)' }} />
          <p style={{ color: 'var(--cream-dim)' }}>No schedule entries yet</p>
          <p className="text-sm mt-1 mb-4" style={{ color: 'var(--cream-muted)' }}>Add time blocks for different parts of the school day</p>
          <button onClick={openNew} className="px-4 py-2 rounded-lg text-sm font-medium" style={{ background: 'var(--gold)', color: 'var(--bg)' }}>
            Add Entry
          </button>
        </div>
      )}

      {!isLoading && entries && entries.length > 0 && (
        <div className="space-y-2">
          {entries.map((entry) => (
            <div
              key={entry.id}
              className="flex items-center gap-4 rounded-xl px-4 py-4 group"
              style={{ background: 'var(--surface)', border: '1px solid var(--gold-border)' }}
            >
              <div className="flex-1 min-w-0">
                <p className="font-medium" style={{ color: 'var(--cream)' }}>{entry.name}</p>
                <p className="text-sm mt-0.5" style={{ color: 'var(--cream-muted)' }}>
                  {entry.startTime} – {entry.endTime}
                  {' · '}
                  {entry.daysOfWeek.map((d) => DAYS[d]).join(', ')}
                </p>
              </div>
              <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                <button
                  onClick={() => openEdit(entry)}
                  className="p-1.5 rounded-lg"
                  style={{ color: 'var(--gold)', background: 'var(--gold-bg)' }}
                  aria-label="Edit"
                >
                  <Pencil size={14} />
                </button>
                <button
                  onClick={() => deleteMutation.mutate(entry.id)}
                  className="p-1.5 rounded-lg"
                  style={{ color: 'var(--danger)', background: 'rgba(224,64,64,0.12)' }}
                  aria-label="Delete"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: 'rgba(18,16,12,0.85)' }}
          onClick={(e) => { if (e.target === e.currentTarget) closeModal() }}
        >
          <div
            className="w-full max-w-md rounded-2xl p-6 space-y-4"
            style={{ background: '#1a1712', border: '1px solid var(--gold-border)' }}
          >
            <h2 className="text-xl" style={{ fontFamily: '"Cormorant Garamond", serif', color: 'var(--cream)' }}>
              {editing ? 'Edit Entry' : 'Add Entry'}
            </h2>

            <div>
              <label className="text-xs mb-1.5 block" style={{ color: 'var(--cream-muted)' }}>Name</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="e.g. Shacharis"
                className="w-full rounded-lg px-3 py-2 text-sm outline-none"
                style={{ background: 'var(--surface)', border: '1px solid var(--gold-border)', color: 'var(--cream)' }}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs mb-1.5 block" style={{ color: 'var(--cream-muted)' }}>Start Time</label>
                <input
                  type="time"
                  value={form.startTime}
                  onChange={(e) => setForm((f) => ({ ...f, startTime: e.target.value }))}
                  className="w-full rounded-lg px-3 py-2 text-sm outline-none"
                  style={{ background: 'var(--surface)', border: '1px solid var(--gold-border)', color: 'var(--cream)' }}
                />
              </div>
              <div>
                <label className="text-xs mb-1.5 block" style={{ color: 'var(--cream-muted)' }}>End Time</label>
                <input
                  type="time"
                  value={form.endTime}
                  onChange={(e) => setForm((f) => ({ ...f, endTime: e.target.value }))}
                  className="w-full rounded-lg px-3 py-2 text-sm outline-none"
                  style={{ background: 'var(--surface)', border: '1px solid var(--gold-border)', color: 'var(--cream)' }}
                />
              </div>
            </div>

            <div>
              <label className="text-xs mb-2 block" style={{ color: 'var(--cream-muted)' }}>Days</label>
              <div className="flex gap-2 flex-wrap">
                {DAYS.map((day, i) => (
                  <button
                    key={i}
                    onClick={() => toggleDay(i)}
                    className="px-2.5 py-1 rounded-lg text-xs transition-all"
                    style={{
                      background: form.daysOfWeek.includes(i) ? 'var(--gold-bg)' : 'var(--surface)',
                      border: `1px solid ${form.daysOfWeek.includes(i) ? 'var(--gold)' : 'var(--gold-border)'}`,
                      color: form.daysOfWeek.includes(i) ? 'var(--gold)' : 'var(--cream-dim)',
                    }}
                  >
                    {day}
                  </button>
                ))}
              </div>
            </div>

            {formError && <p className="text-sm" style={{ color: 'var(--danger)' }}>{formError}</p>}

            <div className="flex gap-3 pt-1">
              <button
                onClick={closeModal}
                className="flex-1 py-2.5 rounded-lg text-sm"
                style={{ background: 'var(--surface)', border: '1px solid var(--gold-border)', color: 'var(--cream-dim)' }}
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={saveMutation.isPending}
                className="flex-1 py-2.5 rounded-lg text-sm font-medium disabled:opacity-50"
                style={{ background: 'var(--gold)', color: 'var(--bg)' }}
              >
                {saveMutation.isPending ? 'Saving…' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
