import { useState } from 'react'
import { cn } from '../lib/cn'

interface TakeoverMessage {
  text: string
  style: string
  durationSeconds: number
}

interface Props {
  onSend: (msg: TakeoverMessage) => void
  onClose?: () => void
}

const STYLES = [
  { key: 'emergency', label: 'Emergency', bg: '#3d0a0a', border: '#E04040', text: '#ff8080' },
  { key: 'dismissal', label: 'Dismissal', bg: '#0a1a3d', border: '#4080E0', text: '#80b0ff' },
  { key: 'celebration', label: 'Celebration', bg: '#3d2e0a', border: '#D4A84B', text: '#f0c060' },
  { key: 'shabbos', label: 'Shabbos', bg: '#1a0a3d', border: '#9060e0', text: '#c0a0ff' },
  { key: 'simcha', label: 'Simcha', bg: '#3d0a2a', border: '#e060a0', text: '#ff90c0' },
  { key: 'fire_drill', label: 'Fire Drill', bg: '#3d1a0a', border: '#e06020', text: '#ff9050' },
  { key: 'snow_day', label: 'Snow Day', bg: '#0a2030', border: '#60b0d0', text: '#a0d8ef' },
  { key: 'visitor', label: 'Visitor', bg: '#0a2a0a', border: '#40c040', text: '#80e080' },
  { key: 'rabbis_message', label: "Rabbi's Message", bg: '#2a1a00', border: '#a07020', text: '#d4a84b' },
  { key: 'general', label: 'General', bg: '#1a1a1a', border: '#606060', text: '#aaaaaa' },
  { key: 'custom', label: 'Custom', bg: 'transparent', border: 'rgba(239,227,192,0.5)', text: '#EFE3C0' },
]

const DURATIONS = [
  { label: '30s', value: 30 },
  { label: '1m', value: 60 },
  { label: '2m', value: 120 },
  { label: '5m', value: 300 },
  { label: '10m', value: 600 },
  { label: '∞', value: 0 },
]

export function TakeoverComposer({ onSend, onClose }: Props) {
  const [text, setText] = useState('')
  const [selectedStyle, setSelectedStyle] = useState('general')
  const [duration, setDuration] = useState(60)
  const [sending, setSending] = useState(false)

  async function handleSend() {
    if (!text.trim()) return
    setSending(true)
    try {
      await onSend({ text: text.trim(), style: selectedStyle, durationSeconds: duration })
      setText('')
    } finally {
      setSending(false)
    }
  }

  return (
    <div
      className="rounded-xl p-5 space-y-4"
      style={{ background: 'var(--surface)', border: '1px solid var(--gold-border)' }}
    >
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-medium" style={{ color: 'var(--cream)' }}>Send Announcement</h3>
        {onClose && (
          <button onClick={onClose} aria-label="Close" className="text-sm" style={{ color: 'var(--cream-muted)' }}>
            ✕
          </button>
        )}
      </div>

      {/* Style Selector */}
      <div>
        <label className="text-xs mb-2 block" style={{ color: 'var(--cream-muted)' }}>Style</label>
        <div className="grid grid-cols-4 gap-2">
          {STYLES.map((s) => (
            <button
              key={s.key}
              onClick={() => setSelectedStyle(s.key)}
              className={cn(
                'px-2 py-2 rounded-lg text-xs font-medium transition-all',
                selectedStyle === s.key ? 'ring-2 ring-offset-1 ring-offset-[var(--bg)] ring-[var(--gold)]' : '',
              )}
              style={{ background: s.bg, border: `1px solid ${s.border}`, color: s.text }}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* Message */}
      <div>
        <label className="text-xs mb-2 block" style={{ color: 'var(--cream-muted)' }}>Message</label>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type your announcement…"
          rows={3}
          className="w-full rounded-lg px-3 py-2 text-sm resize-none outline-none"
          style={{
            background: 'rgba(255,240,195,0.06)',
            border: '1px solid var(--gold-border)',
            color: 'var(--cream)',
          }}
        />
      </div>

      {/* Duration */}
      <div>
        <label className="text-xs mb-2 block" style={{ color: 'var(--cream-muted)' }}>Duration</label>
        <div className="flex gap-2 flex-wrap">
          {DURATIONS.map((d) => (
            <button
              key={d.value}
              onClick={() => setDuration(d.value)}
              className={cn(
                'px-3 py-1.5 rounded-lg text-xs transition-all',
                duration === d.value
                  ? 'text-[var(--bg)]'
                  : 'text-[var(--cream-dim)]',
              )}
              style={{
                background: duration === d.value ? 'var(--gold)' : 'var(--surface)',
                border: `1px solid ${duration === d.value ? 'var(--gold)' : 'var(--gold-border)'}`,
              }}
            >
              {d.label}
            </button>
          ))}
        </div>
      </div>

      {/* Send Button */}
      <button
        onClick={handleSend}
        disabled={sending || !text.trim()}
        className="w-full py-2.5 rounded-lg text-sm font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        style={{ background: 'var(--gold)', color: 'var(--bg)' }}
      >
        {sending ? 'Sending…' : 'Send Now'}
      </button>
    </div>
  )
}
