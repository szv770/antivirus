import { describe, it, expect } from 'vitest'
import { buildBaseCode, resolveUniqueCode } from './code-gen'

describe('buildBaseCode', () => {
  it('takes first 2 chars of each name, title-cased', () => {
    expect(buildBaseCode('Menachem', 'Katz')).toBe('MeKa')
  })
  it('handles single-char first name', () => {
    expect(buildBaseCode('A', 'Cohen')).toBe('AxCo')
  })
  it('handles single-char last name', () => {
    expect(buildBaseCode('David', 'L')).toBe('DaLx')
  })
  it('strips spaces and lowercases second char', () => {
    expect(buildBaseCode('YOSEF', 'LEVI')).toBe('YoLe')
  })
})

describe('resolveUniqueCode', () => {
  it('returns base code when no collision', () => {
    expect(resolveUniqueCode('MeKa', new Set())).toBe('MeKa')
  })
  it('appends 2 on first collision', () => {
    expect(resolveUniqueCode('MeKa', new Set(['MeKa']))).toBe('MeKa2')
  })
  it('appends 3 on second collision', () => {
    expect(resolveUniqueCode('MeKa', new Set(['MeKa', 'MeKa2']))).toBe('MeKa3')
  })
  it('keeps incrementing until free slot found', () => {
    const taken = new Set(['MeKa', 'MeKa2', 'MeKa3', 'MeKa4'])
    expect(resolveUniqueCode('MeKa', taken)).toBe('MeKa5')
  })
})
