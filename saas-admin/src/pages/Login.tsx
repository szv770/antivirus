import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../lib/api'

interface LoginResponse {
  ok: boolean
  csrfToken: string
  forcePasswordReset: boolean
}

export default function Login() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const data = await api.post<LoginResponse>('/api/auth/login', { username, password })
      sessionStorage.setItem('csrfToken', data.csrfToken)
      if (data.forcePasswordReset) {
        navigate('/settings', { replace: true, state: { forcePasswordReset: true } })
      } else {
        navigate('/dashboard', { replace: true })
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4" style={{ background: 'var(--bg)' }}>
      <div
        className="w-full max-w-sm rounded-2xl p-8"
        style={{ background: 'var(--surface)', border: '1px solid var(--gold-border)' }}
      >
        {/* Logo */}
        <div className="text-center mb-8">
          <h1
            className="text-4xl font-semibold"
            style={{ fontFamily: '"Cormorant Garamond", serif', color: 'var(--gold)' }}
          >
            TachTach
          </h1>
          <p className="mt-1 text-sm" style={{ color: 'var(--cream-muted)' }}>
            Admin Portal
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm mb-1.5" style={{ color: 'var(--cream-dim)' }}>
              Username
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              autoFocus
              autoComplete="username"
              className="w-full rounded-lg px-3 py-2.5 text-sm outline-none transition-all"
              style={{
                background: 'rgba(255,240,195,0.06)',
                border: '1px solid var(--gold-border)',
                color: 'var(--cream)',
              }}
              onFocus={(e) => (e.currentTarget.style.borderColor = 'var(--gold)')}
              onBlur={(e) => (e.currentTarget.style.borderColor = 'var(--gold-border)')}
            />
          </div>

          <div>
            <label className="block text-sm mb-1.5" style={{ color: 'var(--cream-dim)' }}>
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
              className="w-full rounded-lg px-3 py-2.5 text-sm outline-none transition-all"
              style={{
                background: 'rgba(255,240,195,0.06)',
                border: '1px solid var(--gold-border)',
                color: 'var(--cream)',
              }}
              onFocus={(e) => (e.currentTarget.style.borderColor = 'var(--gold)')}
              onBlur={(e) => (e.currentTarget.style.borderColor = 'var(--gold-border)')}
            />
          </div>

          {error && (
            <p
              className="text-sm px-3 py-2 rounded-lg"
              style={{ color: 'var(--danger)', background: 'rgba(224,64,64,0.12)', border: '1px solid rgba(224,64,64,0.3)' }}
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-lg text-sm font-medium transition-all mt-2 disabled:opacity-60 disabled:cursor-not-allowed"
            style={{ background: 'var(--gold)', color: 'var(--bg)' }}
          >
            {loading ? 'Signing in…' : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  )
}
