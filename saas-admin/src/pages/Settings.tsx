import { useState, useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { MapPin, Loader2 } from 'lucide-react'
import { api } from '../lib/api'

interface SettingsData {
  schoolName: string
  city: string
  latitude?: number | null
  longitude?: number | null
  language: 'hebrew' | 'english' | 'bilingual'
  timeFormat: '12h' | '24h'
}

const DEFAULT_SETTINGS: SettingsData = {
  schoolName: '',
  city: '',
  latitude: null,
  longitude: null,
  language: 'bilingual',
  timeFormat: '12h',
}

export default function Settings() {
  const queryClient = useQueryClient()
  const location = useLocation()
  const forcePasswordReset = (location.state as { forcePasswordReset?: boolean } | null)?.forcePasswordReset === true
  const [form, setForm] = useState<SettingsData>(DEFAULT_SETTINGS)
  const [geoLoading, setGeoLoading] = useState(false)
  const [geoError, setGeoError] = useState('')

  const { data, isLoading } = useQuery<SettingsData>({
    queryKey: ['settings'],
    queryFn: () => api.get<SettingsData>('/api/settings'),
  })

  useEffect(() => {
    if (data) setForm(data)
  }, [data])

  const saveMutation = useMutation({
    mutationFn: (payload: SettingsData) => api.put('/api/settings', payload),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['settings'] }),
  })

  function detectLocation() {
    if (!navigator.geolocation) {
      setGeoError('Geolocation is not supported by your browser')
      return
    }
    setGeoLoading(true)
    setGeoError('')
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setForm((f) => ({
          ...f,
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        }))
        setGeoLoading(false)
      },
      (err) => {
        setGeoError(`Location error: ${err.message}`)
        setGeoLoading(false)
      },
    )
  }

  function handleSave() {
    saveMutation.mutate(form)
  }

  if (isLoading) {
    return (
      <div className="space-y-4 max-w-xl">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-16 rounded-xl animate-pulse" style={{ background: 'var(--surface)' }} />
        ))}
      </div>
    )
  }

  return (
    <div className="space-y-8 max-w-xl">
      <h1 className="text-3xl font-medium" style={{ fontFamily: '"Cormorant Garamond", serif', color: 'var(--cream)' }}>
        Settings
      </h1>

      {forcePasswordReset && (
        <div
          className="rounded-xl px-4 py-3 text-sm font-medium"
          style={{ background: 'rgba(224,64,64,0.15)', border: '1px solid rgba(224,64,64,0.5)', color: '#ff8080' }}
          role="alert"
        >
          You must set a new password before continuing.
        </div>
      )}

      <section
        className="rounded-xl p-5 space-y-4"
        style={{ background: 'var(--surface)', border: '1px solid var(--gold-border)' }}
      >
        <h2 className="text-lg" style={{ fontFamily: '"Cormorant Garamond", serif', color: 'var(--cream)' }}>
          Organization
        </h2>

        <div>
          <label className="text-xs mb-1.5 block" style={{ color: 'var(--cream-muted)' }}>School / Organization Name</label>
          <input
            type="text"
            value={form.schoolName}
            onChange={(e) => setForm((f) => ({ ...f, schoolName: e.target.value }))}
            placeholder="e.g. Yeshiva Tiferes Israel"
            className="w-full rounded-lg px-3 py-2.5 text-sm outline-none"
            style={{ background: 'rgba(255,240,195,0.06)', border: '1px solid var(--gold-border)', color: 'var(--cream)' }}
          />
        </div>
      </section>

      <section
        className="rounded-xl p-5 space-y-4"
        style={{ background: 'var(--surface)', border: '1px solid var(--gold-border)' }}
      >
        <h2 className="text-lg" style={{ fontFamily: '"Cormorant Garamond", serif', color: 'var(--cream)' }}>
          Location
        </h2>
        <p className="text-xs" style={{ color: 'var(--cream-muted)' }}>
          Used for accurate zmanim calculations
        </p>

        <div>
          <label className="text-xs mb-1.5 block" style={{ color: 'var(--cream-muted)' }}>City / Location</label>
          <input
            type="text"
            value={form.city}
            onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))}
            placeholder="e.g. Brooklyn, NY"
            className="w-full rounded-lg px-3 py-2.5 text-sm outline-none"
            style={{ background: 'rgba(255,240,195,0.06)', border: '1px solid var(--gold-border)', color: 'var(--cream)' }}
          />
        </div>

        <button
          onClick={detectLocation}
          disabled={geoLoading}
          className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm transition-all disabled:opacity-50"
          style={{ background: 'var(--gold-bg)', border: '1px solid var(--gold-border)', color: 'var(--gold)' }}
        >
          {geoLoading ? <Loader2 size={14} className="animate-spin" /> : <MapPin size={14} />}
          {geoLoading ? 'Detecting…' : 'Detect Location'}
        </button>

        {form.latitude != null && form.longitude != null && (
          <p className="text-xs" style={{ color: 'var(--cream-muted)' }}>
            Coordinates: {form.latitude.toFixed(4)}, {form.longitude.toFixed(4)}
          </p>
        )}

        {geoError && <p className="text-xs" style={{ color: 'var(--danger)' }}>{geoError}</p>}
      </section>

      <section
        className="rounded-xl p-5 space-y-4"
        style={{ background: 'var(--surface)', border: '1px solid var(--gold-border)' }}
      >
        <h2 className="text-lg" style={{ fontFamily: '"Cormorant Garamond", serif', color: 'var(--cream)' }}>
          Display Preferences
        </h2>

        <div>
          <label className="text-xs mb-2 block" style={{ color: 'var(--cream-muted)' }}>Language</label>
          <div className="flex gap-2">
            {(['hebrew', 'english', 'bilingual'] as const).map((lang) => (
              <button
                key={lang}
                onClick={() => setForm((f) => ({ ...f, language: lang }))}
                className="flex-1 py-2 rounded-lg text-sm capitalize transition-all"
                style={{
                  background: form.language === lang ? 'var(--gold-bg)' : 'rgba(255,240,195,0.04)',
                  border: `1px solid ${form.language === lang ? 'var(--gold)' : 'var(--gold-border)'}`,
                  color: form.language === lang ? 'var(--gold)' : 'var(--cream-dim)',
                }}
              >
                {lang === 'bilingual' ? 'Bilingual' : lang === 'hebrew' ? 'Hebrew Only' : 'English Only'}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="text-xs mb-2 block" style={{ color: 'var(--cream-muted)' }}>Time Format</label>
          <div className="flex gap-2">
            {(['12h', '24h'] as const).map((fmt) => (
              <button
                key={fmt}
                onClick={() => setForm((f) => ({ ...f, timeFormat: fmt }))}
                className="flex-1 py-2 rounded-lg text-sm transition-all"
                style={{
                  background: form.timeFormat === fmt ? 'var(--gold-bg)' : 'rgba(255,240,195,0.04)',
                  border: `1px solid ${form.timeFormat === fmt ? 'var(--gold)' : 'var(--gold-border)'}`,
                  color: form.timeFormat === fmt ? 'var(--gold)' : 'var(--cream-dim)',
                }}
              >
                {fmt}
              </button>
            ))}
          </div>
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
        {saveMutation.isPending ? 'Saving…' : saveMutation.isSuccess ? 'Saved!' : 'Save Settings'}
      </button>
    </div>
  )
}
