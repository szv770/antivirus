import { useState } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { Monitor, Copy, Check, RefreshCw } from 'lucide-react'
import { api } from '../lib/api'
import { ScreenHealthBadge } from '../components/ScreenHealthBadge'

interface Device {
  id: string
  name: string
  status: string
  lastHeartbeatAt: string | null
  serialNumber: string
  firmwareVersion?: string
}

interface ProvisionLinkResponse {
  link: string
  expiresAt: string
}

export default function Devices() {
  const [provisionData, setProvisionData] = useState<Record<string, ProvisionLinkResponse>>({})
  const [showProvisionModal, setShowProvisionModal] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  const { data: devices, isLoading, isError, refetch } = useQuery<Device[]>({
    queryKey: ['devices'],
    queryFn: () => api.get<Device[]>('/api/devices'),
    refetchInterval: 30_000,
  })

  const provisionMutation = useMutation({
    mutationFn: (deviceId: string) => api.get<ProvisionLinkResponse>(`/api/devices/${deviceId}/provision-link`),
    onSuccess: (data, deviceId) => {
      setProvisionData((prev) => ({ ...prev, [deviceId]: data }))
      setShowProvisionModal(deviceId)
    },
  })

  async function copyLink(link: string) {
    await navigator.clipboard.writeText(link)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const modalDevice = showProvisionModal ? devices?.find((d) => d.id === showProvisionModal) : null
  const modalData = showProvisionModal ? provisionData[showProvisionModal] : null

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-medium" style={{ fontFamily: '"Cormorant Garamond", serif', color: 'var(--cream)' }}>
          Devices
        </h1>
        <div className="flex gap-2 items-center">
          <button
            onClick={() => void refetch()}
            className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-all"
            style={{ background: 'var(--surface)', border: '1px solid var(--gold-border)', color: 'var(--cream-dim)' }}
          >
            <RefreshCw size={14} />
            Refresh
          </button>
          <button
            disabled
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium opacity-40 cursor-not-allowed"
            style={{ background: 'var(--surface)', border: '1px solid var(--gold-border)', color: 'var(--cream-muted)' }}
            title="Add Screen requires super-admin access"
          >
            + Add Screen
          </button>
        </div>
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
          <p style={{ color: 'var(--danger)' }}>Failed to load devices</p>
          <button onClick={() => void refetch()} className="mt-2 text-sm underline" style={{ color: 'var(--gold)' }}>
            Try again
          </button>
        </div>
      )}

      {!isLoading && !isError && (!devices || devices.length === 0) && (
        <div className="rounded-xl p-10 text-center" style={{ background: 'var(--surface)', border: '1px solid var(--gold-border)' }}>
          <Monitor size={36} className="mx-auto mb-3" style={{ color: 'var(--cream-muted)' }} />
          <p style={{ color: 'var(--cream-dim)' }}>No devices registered</p>
          <p className="text-sm mt-1" style={{ color: 'var(--cream-muted)' }}>Contact support to provision your first screen</p>
        </div>
      )}

      {!isLoading && devices && devices.length > 0 && (
        <div className="space-y-3">
          {devices.map((device) => (
            <div
              key={device.id}
              className="rounded-xl px-4 py-4"
              style={{ background: 'var(--surface)', border: '1px solid var(--gold-border)' }}
            >
              <div className="flex items-start gap-3">
                <Monitor size={20} className="mt-0.5 shrink-0" style={{ color: 'var(--gold)' }} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 flex-wrap">
                    <p className="font-medium" style={{ color: 'var(--cream)' }}>{device.name}</p>
                    <ScreenHealthBadge lastHeartbeatAt={device.lastHeartbeatAt} status={device.status} />
                  </div>
                  <div className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5">
                    <p className="text-xs" style={{ color: 'var(--cream-muted)' }}>
                      SN: {device.serialNumber}
                    </p>
                    {device.firmwareVersion && (
                      <p className="text-xs" style={{ color: 'var(--cream-muted)' }}>
                        FW: {device.firmwareVersion}
                      </p>
                    )}
                  </div>
                </div>
                <button
                  onClick={() => provisionMutation.mutate(device.id)}
                  disabled={provisionMutation.isPending && provisionMutation.variables === device.id}
                  className="shrink-0 px-3 py-1.5 rounded-lg text-xs transition-all disabled:opacity-50"
                  style={{ background: 'var(--gold-bg)', border: '1px solid var(--gold-border)', color: 'var(--gold)' }}
                >
                  {provisionMutation.isPending && provisionMutation.variables === device.id ? 'Loading…' : 'Replace Device'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Provision Link Modal */}
      {showProvisionModal && modalDevice && modalData && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: 'rgba(18,16,12,0.85)' }}
          onClick={(e) => { if (e.target === e.currentTarget) setShowProvisionModal(null) }}
        >
          <div
            className="w-full max-w-md rounded-2xl p-6 space-y-4"
            style={{ background: '#1a1712', border: '1px solid var(--gold-border)' }}
          >
            <h2 className="text-xl" style={{ fontFamily: '"Cormorant Garamond", serif', color: 'var(--cream)' }}>
              Replace Device: {modalDevice.name}
            </h2>

            <div className="rounded-xl p-4 space-y-2" style={{ background: 'rgba(212,168,75,0.08)', border: '1px solid var(--gold-border)' }}>
              <p className="text-sm font-medium" style={{ color: 'var(--gold)' }}>Instructions</p>
              <ol className="text-sm space-y-1 list-decimal list-inside" style={{ color: 'var(--cream-dim)' }}>
                <li>Flash the TachTach OS image to the new Pi SD card</li>
                <li>Boot the Pi — it will show a QR code</li>
                <li>Enter this one-time link or scan the QR</li>
                <li>The new device will take over this screen slot</li>
              </ol>
            </div>

            <div>
              <label className="text-xs mb-1.5 block" style={{ color: 'var(--cream-muted)' }}>One-Time Provisioning Link</label>
              <div className="flex gap-2">
                <input
                  readOnly
                  value={modalData.link}
                  className="flex-1 rounded-lg px-3 py-2 text-xs outline-none"
                  style={{ background: 'var(--surface)', border: '1px solid var(--gold-border)', color: 'var(--cream-dim)' }}
                />
                <button
                  onClick={() => void copyLink(modalData.link)}
                  className="px-3 py-2 rounded-lg transition-all shrink-0"
                  style={{ background: 'var(--gold-bg)', border: '1px solid var(--gold-border)', color: 'var(--gold)' }}
                >
                  {copied ? <Check size={14} /> : <Copy size={14} />}
                </button>
              </div>
              <p className="text-xs mt-1.5" style={{ color: 'var(--cream-muted)' }}>
                Expires: {new Date(modalData.expiresAt).toLocaleString()}
              </p>
            </div>

            <button
              onClick={() => setShowProvisionModal(null)}
              className="w-full py-2.5 rounded-lg text-sm"
              style={{ background: 'var(--surface)', border: '1px solid var(--gold-border)', color: 'var(--cream-dim)' }}
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
