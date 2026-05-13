import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/api'

interface StyleSettings {
  hebrewFont: string
  englishFont: string
  fontSizeScale: 'small' | 'medium' | 'large'
  colorTheme: string
}

const HEBREW_FONTS = [
  { key: 'Frank Ruhl Libre', label: 'Frank Ruhl Libre' },
  { key: 'Noto Serif Hebrew', label: 'Noto Serif Hebrew' },
  { key: 'Heebo', label: 'Heebo (sans-serif)' },
  { key: 'Rubik', label: 'Rubik' },
]

const ENGLISH_FONTS = [
  { key: 'EB Garamond', label: 'EB Garamond' },
  { key: 'Cormorant Garamond', label: 'Cormorant Garamond' },
  { key: 'Libre Baskerville', label: 'Libre Baskerville' },
  { key: 'Lato', label: 'Lato (sans-serif)' },
]

const FONT_SIZES = [
  { key: 'small', label: 'Small' },
  { key: 'medium', label: 'Medium' },
  { key: 'large', label: 'Large' },
] as const

const COLOR_THEMES = [
  { key: 'classic', label: 'Classic', bg: '#12100C', accent: '#D4A84B', text: '#EFE3C0' },
  { key: 'night', label: 'Night', bg: '#0a0a0f', accent: '#7c6fcd', text: '#e2e0f0' },
  { key: 'forest', label: 'Forest', bg: '#0f1a0f', accent: '#5CBF60', text: '#d0f0d0' },
  { key: 'ocean', label: 'Ocean', bg: '#080f1a', accent: '#4080E0', text: '#d0e8ff' },
  { key: 'dawn', label: 'Dawn', bg: '#1a0f08', accent: '#e06020', text: '#ffe0c0' },
]

const DEFAULT_STYLE: StyleSettings = {
  hebrewFont: 'Frank Ruhl Libre',
  englishFont: 'EB Garamond',
  fontSizeScale: 'medium',
  colorTheme: 'classic',
}

export default function Style() {
  const queryClient = useQueryClient()
  const [localSettings, setLocalSettings] = useState<StyleSettings | null>(null)

  const { data: settings, isLoading } = useQuery<StyleSettings>({
    queryKey: ['style'],
    queryFn: () => api.get<StyleSettings>('/api/style'),
    initialData: DEFAULT_STYLE,
  })

  const current = localSettings ?? settings ?? DEFAULT_STYLE

  const saveMutation = useMutation({
    mutationFn: (payload: StyleSettings) => api.put('/api/style', payload),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['style'] }),
  })

  function update(patch: Partial<StyleSettings>) {
    setLocalSettings((prev) => ({ ...(prev ?? current), ...patch }))
  }

  function handleSave() {
    saveMutation.mutate(current)
  }

  if (isLoading) {
    return (
      <div className="space-y-4 max-w-xl">
        <div className="h-8 w-32 rounded animate-pulse" style={{ background: 'var(--surface)' }} />
        <div className="h-48 rounded-xl animate-pulse" style={{ background: 'var(--surface)' }} />
      </div>
    )
  }

  return (
    <div className="space-y-8 max-w-xl">
      <h1 className="text-3xl font-medium" style={{ fontFamily: '"Cormorant Garamond", serif', color: 'var(--cream)' }}>
        Style
      </h1>

      {/* Hebrew Font */}
      <section
        className="rounded-xl p-5 space-y-3"
        style={{ background: 'var(--surface)', border: '1px solid var(--gold-border)' }}
      >
        <h2 className="text-lg" style={{ fontFamily: '"Cormorant Garamond", serif', color: 'var(--cream)' }}>
          Hebrew Font
        </h2>
        <div className="grid grid-cols-2 gap-2">
          {HEBREW_FONTS.map((f) => (
            <button
              key={f.key}
              onClick={() => update({ hebrewFont: f.key })}
              className="px-3 py-2.5 rounded-lg text-sm text-left transition-all"
              style={{
                background: current.hebrewFont === f.key ? 'var(--gold-bg)' : 'rgba(255,240,195,0.04)',
                border: `1px solid ${current.hebrewFont === f.key ? 'var(--gold)' : 'var(--gold-border)'}`,
                color: current.hebrewFont === f.key ? 'var(--gold)' : 'var(--cream-dim)',
                fontFamily: f.key,
              }}
            >
              {f.label}
            </button>
          ))}
        </div>
      </section>

      {/* English Font */}
      <section
        className="rounded-xl p-5 space-y-3"
        style={{ background: 'var(--surface)', border: '1px solid var(--gold-border)' }}
      >
        <h2 className="text-lg" style={{ fontFamily: '"Cormorant Garamond", serif', color: 'var(--cream)' }}>
          English Font
        </h2>
        <div className="grid grid-cols-2 gap-2">
          {ENGLISH_FONTS.map((f) => (
            <button
              key={f.key}
              onClick={() => update({ englishFont: f.key })}
              className="px-3 py-2.5 rounded-lg text-sm text-left transition-all"
              style={{
                background: current.englishFont === f.key ? 'var(--gold-bg)' : 'rgba(255,240,195,0.04)',
                border: `1px solid ${current.englishFont === f.key ? 'var(--gold)' : 'var(--gold-border)'}`,
                color: current.englishFont === f.key ? 'var(--gold)' : 'var(--cream-dim)',
                fontFamily: f.key,
              }}
            >
              {f.label}
            </button>
          ))}
        </div>
      </section>

      {/* Font Size */}
      <section
        className="rounded-xl p-5 space-y-3"
        style={{ background: 'var(--surface)', border: '1px solid var(--gold-border)' }}
      >
        <h2 className="text-lg" style={{ fontFamily: '"Cormorant Garamond", serif', color: 'var(--cream)' }}>
          Font Size
        </h2>
        <div className="flex gap-3">
          {FONT_SIZES.map((s) => (
            <button
              key={s.key}
              onClick={() => update({ fontSizeScale: s.key })}
              className="flex-1 py-2.5 rounded-lg text-sm transition-all"
              style={{
                background: current.fontSizeScale === s.key ? 'var(--gold-bg)' : 'rgba(255,240,195,0.04)',
                border: `1px solid ${current.fontSizeScale === s.key ? 'var(--gold)' : 'var(--gold-border)'}`,
                color: current.fontSizeScale === s.key ? 'var(--gold)' : 'var(--cream-dim)',
              }}
            >
              {s.label}
            </button>
          ))}
        </div>
      </section>

      {/* Color Theme */}
      <section
        className="rounded-xl p-5 space-y-3"
        style={{ background: 'var(--surface)', border: '1px solid var(--gold-border)' }}
      >
        <h2 className="text-lg" style={{ fontFamily: '"Cormorant Garamond", serif', color: 'var(--cream)' }}>
          Color Theme
        </h2>
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
          {COLOR_THEMES.map((t) => (
            <button
              key={t.key}
              onClick={() => update({ colorTheme: t.key })}
              className="rounded-xl overflow-hidden transition-all"
              style={{
                outline: current.colorTheme === t.key ? `2px solid ${t.accent}` : '2px solid transparent',
                outlineOffset: '2px',
              }}
            >
              <div
                className="h-14 flex items-center justify-center"
                style={{ background: t.bg }}
              >
                <span className="text-xs font-medium" style={{ color: t.accent }}>Aa</span>
              </div>
              <div className="py-1.5" style={{ background: 'rgba(255,240,195,0.06)' }}>
                <p className="text-xs" style={{ color: 'var(--cream-muted)' }}>{t.label}</p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {saveMutation.isError && (
        <p className="text-sm" style={{ color: 'var(--danger)' }}>
          {saveMutation.error instanceof Error ? saveMutation.error.message : 'Save failed'}
        </p>
      )}

      <button
        onClick={handleSave}
        disabled={saveMutation.isPending}
        className="px-6 py-2.5 rounded-lg text-sm font-medium disabled:opacity-50 transition-all"
        style={{ background: 'var(--gold)', color: 'var(--bg)' }}
      >
        {saveMutation.isPending ? 'Saving…' : saveMutation.isSuccess ? 'Saved!' : 'Save Changes'}
      </button>
    </div>
  )
}
