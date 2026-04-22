import { describe, it, expect } from 'vitest'
import {
  moisdos,
  students,
  mivtzas,
  levels,
  missionEntries,
  thresholdRules,
  badges,
  auditLog,
} from './schema'

describe('Drizzle schema', () => {
  it('moisdos table has required columns', () => {
    const cols = Object.keys(moisdos)
    expect(cols).toContain('id')
    expect(cols).toContain('clerkOrgId')
    expect(cols).toContain('name')
    expect(cols).toContain('tier')
  })

  it('students table has moised_id FK and code', () => {
    const cols = Object.keys(students)
    expect(cols).toContain('moisedId')
    expect(cols).toContain('code')
  })

  it('mivtzas table has type enum column', () => {
    const cols = Object.keys(mivtzas)
    expect(cols).toContain('type')
    expect(cols).toContain('titleHeb')
  })

  it('mission_entries table has denormalized moised_id', () => {
    const cols = Object.keys(missionEntries)
    expect(cols).toContain('moisedId')
    expect(cols).toContain('points')
  })

  it('badges table exists with rule_id FK', () => {
    const cols = Object.keys(badges)
    expect(cols).toContain('ruleId')
    expect(cols).toContain('studentId')
  })

  it('students moisedId and code columns are non-null (required for unique-per-tenant)', () => {
    expect((students.moisedId as unknown as { notNull: boolean }).notNull).toBe(true)
    expect((students.code as unknown as { notNull: boolean }).notNull).toBe(true)
  })

  it('mivtzas type column has correct enum values', () => {
    const typeCol = mivtzas.type as unknown as { enumValues?: string[] }
    expect(typeCol.enumValues).toEqual(['BINARY', 'QUANTITATIVE', 'TIME_BASED'])
  })

  it('levels letter column has correct enum values', () => {
    const letterCol = levels.letter as unknown as { enumValues?: string[] }
    expect(letterCol.enumValues).toEqual(['ALEF', 'BET', 'GIMEL', 'DALET', 'HEY'])
  })

  it('mission_entries has loggedBy and note columns', () => {
    const cols = Object.keys(missionEntries)
    expect(cols).toContain('loggedBy')
    expect(cols).toContain('note')
    expect(cols).toContain('levelId')
  })
})
