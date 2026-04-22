import { describe, it, expect, vi, beforeEach } from 'vitest'
import { withTenant } from './tenant'
import { students, mivtzas, missionEntries } from './schema'
import { eq } from 'drizzle-orm'

// Mock db object with a chainable select
const mockRows = [{ id: '1', moisedId: 'org_test', firstName: 'Mendel' }]
const mockDb = {
  select: vi.fn().mockReturnValue({
    from: vi.fn().mockReturnValue({
      where: vi.fn().mockResolvedValue(mockRows),
    }),
  }),
}

describe('withTenant', () => {
  it('returns a scoped db object', () => {
    const db = withTenant(mockDb as any, 'org_abc')
    expect(db).toBeDefined()
    expect(typeof db.select).toBe('function')
  })

  it('exposes the moisedId for use in queries', () => {
    const db = withTenant(mockDb as any, 'org_abc')
    expect(db.moisedId).toBe('org_abc')
  })
})
