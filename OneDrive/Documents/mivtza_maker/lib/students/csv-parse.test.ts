import { describe, it, expect } from 'vitest'
import { detectMapping, validateRows, type CsvRow, type ColumnMapping } from './csv-parse'

describe('detectMapping', () => {
  it('maps standard headers case-insensitively', () => {
    const m = detectMapping(['first name', 'last name', 'grade', 'bunk'])
    expect(m.firstName).toBe('first name')
    expect(m.lastName).toBe('last name')
    expect(m.grade).toBe('grade')
    expect(m.bunk).toBe('bunk')
  })
  it('handles common abbreviations', () => {
    const m = detectMapping(['fn', 'ln', 'class'])
    expect(m.firstName).toBe('fn')
    expect(m.lastName).toBe('ln')
    expect(m.grade).toBe('class')
  })
  it('leaves unrecognised columns unmapped (undefined)', () => {
    const m = detectMapping(['foo', 'bar'])
    expect(m.firstName).toBeUndefined()
    expect(m.lastName).toBeUndefined()
  })
  it('matches Hebrew column names', () => {
    const m = detectMapping(['שם פרטי', 'שם משפחה'])
    expect(m.firstName).toBe('שם פרטי')
    expect(m.lastName).toBe('שם משפחה')
  })
  it('trims whitespace from headers', () => {
    const m = detectMapping([' first name ', ' last name '])
    expect(m.firstName).toBe(' first name ')
    expect(m.lastName).toBe(' last name ')
  })
})

describe('validateRows', () => {
  const mapping: ColumnMapping = { firstName: 'First Name', lastName: 'Last Name' }

  it('passes valid rows', () => {
    const rows: CsvRow[] = [{ 'First Name': 'Yosef', 'Last Name': 'Levi' }]
    const { valid, errors } = validateRows(rows, mapping)
    expect(valid).toHaveLength(1)
    expect(errors).toHaveLength(0)
  })
  it('flags missing first name', () => {
    const rows: CsvRow[] = [{ 'First Name': '', 'Last Name': 'Levi' }]
    const { errors } = validateRows(rows, mapping)
    expect(errors[0].row).toBe(0)
    expect(errors[0].field).toBe('firstName')
  })
  it('flags missing last name', () => {
    const rows: CsvRow[] = [{ 'First Name': 'Yosef', 'Last Name': '' }]
    const { errors } = validateRows(rows, mapping)
    expect(errors[0].field).toBe('lastName')
  })
  it('trims whitespace before validating', () => {
    const rows: CsvRow[] = [{ 'First Name': '  Yosef  ', 'Last Name': '  Levi  ' }]
    const { valid, errors } = validateRows(rows, mapping)
    expect(errors).toHaveLength(0)
    expect(valid[0].firstName).toBe('Yosef')
    expect(valid[0].lastName).toBe('Levi')
  })
  it('maps optional fields correctly', () => {
    const mappingFull: ColumnMapping = { firstName: 'First Name', lastName: 'Last Name', grade: 'Grade', bunk: 'Bunk' }
    const rows: CsvRow[] = [{ 'First Name': 'David', 'Last Name': 'Cohen', 'Grade': '5', 'Bunk': 'A3' }]
    const { valid } = validateRows(rows, mappingFull)
    expect(valid[0].grade).toBe('5')
    expect(valid[0].bunk).toBe('A3')
  })
  it('sets optional fields to null when not mapped', () => {
    const rows: CsvRow[] = [{ 'First Name': 'David', 'Last Name': 'Cohen' }]
    const { valid } = validateRows(rows, mapping)
    expect(valid[0].grade).toBeNull()
    expect(valid[0].bunk).toBeNull()
    expect(valid[0].nameHeb).toBeNull()
  })
  it('reports only firstName error when both names are missing', () => {
    const rows: CsvRow[] = [{ 'First Name': '', 'Last Name': '' }]
    const { errors } = validateRows(rows, { firstName: 'First Name', lastName: 'Last Name' })
    expect(errors).toHaveLength(1)
    expect(errors[0].field).toBe('firstName')
  })
  it('returns null for optional field when cell is blank', () => {
    const rows: CsvRow[] = [{ 'First Name': 'Yosef', 'Last Name': 'Levi', 'Grade': '' }]
    const { valid } = validateRows(rows, { firstName: 'First Name', lastName: 'Last Name', grade: 'Grade' })
    expect(valid[0].grade).toBeNull()
  })
  it('maps nameHeb field through validateRows', () => {
    const rows: CsvRow[] = [{ 'First Name': 'Yosef', 'Last Name': 'Levi', 'Hebrew Name': 'יוסף' }]
    const { valid } = validateRows(rows, { firstName: 'First Name', lastName: 'Last Name', nameHeb: 'Hebrew Name' })
    expect(valid[0].nameHeb).toBe('יוסף')
  })
})
