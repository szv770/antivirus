import { describe, it, expect, vi, beforeEach } from 'vitest'

// Mock @clerk/nextjs/server before importing session.ts
vi.mock('@clerk/nextjs/server', () => ({
  auth: vi.fn(),
}))

import { auth } from '@clerk/nextjs/server'
import { getMoisedId, requireAuth } from './session'

beforeEach(() => {
  vi.clearAllMocks()
})

describe('getMoisedId', () => {
  it('returns orgId when session has an organization', async () => {
    vi.mocked(auth).mockResolvedValue({ orgId: 'org_abc123' } as any)
    const id = await getMoisedId()
    expect(id).toBe('org_abc123')
  })

  it('returns null when there is no organization', async () => {
    vi.mocked(auth).mockResolvedValue({ orgId: null } as any)
    const id = await getMoisedId()
    expect(id).toBeNull()
  })
})

describe('requireAuth', () => {
  it('returns orgId when present', async () => {
    vi.mocked(auth).mockResolvedValue({ orgId: 'org_xyz' } as any)
    const id = await requireAuth()
    expect(id).toBe('org_xyz')
  })

  it('throws when no orgId', async () => {
    vi.mocked(auth).mockResolvedValue({ orgId: null } as any)
    await expect(requireAuth()).rejects.toThrow('No active organization')
  })
})
