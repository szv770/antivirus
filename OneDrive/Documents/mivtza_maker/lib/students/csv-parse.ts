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
    const lower = header.toLowerCase().trim()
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

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i]
    const firstName = (mapping.firstName ? row[mapping.firstName] ?? '' : '').trim()
    const lastName  = (mapping.lastName  ? row[mapping.lastName]  ?? '' : '').trim()

    if (!firstName) {
      errors.push({ row: i, field: 'firstName', message: 'First name is required' })
      continue
    }
    if (!lastName) {
      errors.push({ row: i, field: 'lastName', message: 'Last name is required' })
      continue
    }

    const optional = (key: keyof ColumnMapping): string | null => {
      if (!mapping[key]) return null
      const val = (row[mapping[key]!] ?? '').trim()
      return val || null
    }

    valid.push({
      firstName,
      lastName,
      grade:   optional('grade'),
      bunk:    optional('bunk'),
      nameHeb: optional('nameHeb'),
    })
  }

  return { valid, errors }
}
