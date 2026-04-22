export type CsvRow = Record<string, string>

export interface ColumnMapping {
  firstName?: string
  lastName?: string
  grade?: string
  bunk?: string
  nameHeb?: string
}

export interface ValidatedStudent {
  firstName: string
  lastName: string
  grade: string | null
  bunk: string | null
  nameHeb: string | null
}

export interface RowError {
  /** 0-based index into the data rows array (excludes the header row). Add 2 for the 1-based CSV line number. */
  row: number
  field: string
  message: string
}

const ALIASES: Record<keyof ColumnMapping, string[]> = {
  firstName: ['first name', 'firstname', 'first', 'fn', 'given name', 'שם פרטי'],
  lastName:  ['last name', 'lastname', 'last', 'ln', 'surname', 'family name', 'שם משפחה'],
  grade:     ['grade', 'class', 'year', 'כיתה'],
  bunk:      ['bunk', 'cabin', 'room', 'group', 'צריף'],
  nameHeb:   ['hebrew name', 'name heb', 'שם עברי', 'עברי'],
}

export function detectMapping(headers: string[]): ColumnMapping {
  const mapping: ColumnMapping = {}
  for (const header of headers) {
    const lower = header.toLowerCase().replace(/^\uFEFF/, '').trim()
    for (const [field, aliases] of Object.entries(ALIASES) as [keyof ColumnMapping, string[]][]) {
      if (!mapping[field] && aliases.includes(lower)) {
        mapping[field] = header
      }
    }
  }
  return mapping
}

export function validateRows(
  rows: CsvRow[],
  mapping: ColumnMapping,
): { valid: ValidatedStudent[]; errors: RowError[] } {
  const valid: ValidatedStudent[] = []
  const errors: RowError[] = []

  const optional = (row: CsvRow, key: keyof ColumnMapping): string | null => {
    const col = mapping[key]
    return col ? row[col]?.trim() || null : null
  }

  for (let i = 0; i < rows.length; i++) {
    const r = rows[i]
    const firstName = (mapping.firstName ? r[mapping.firstName] ?? '' : '').trim()
    const lastName  = (mapping.lastName  ? r[mapping.lastName]  ?? '' : '').trim()

    if (!firstName) {
      errors.push({ row: i, field: 'firstName', message: 'First name is required' })
      continue
    }
    if (!lastName) {
      errors.push({ row: i, field: 'lastName', message: 'Last name is required' })
      continue
    }

    valid.push({
      firstName,
      lastName,
      grade:   optional(r, 'grade'),
      bunk:    optional(r, 'bunk'),
      nameHeb: optional(r, 'nameHeb'),
    })
  }

  return { valid, errors }
}
