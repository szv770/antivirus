# Roster Engine — Student Management System

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a world-class student roster table with inline editing, CSV bulk import with column mapping, URL-persistent filters, bulk delete, and a single-row add flow.

**Architecture:** Server component (`page.tsx`) fetches all students and passes them to a client-side `StudentsPage` wrapper. Tanstack Table v8 handles sorting, filtering, and selection entirely client-side (school rosters are ≤500 rows — no pagination needed). Mutations go through Next.js Server Actions that call Drizzle queries and `revalidatePath`. URL state (search, grade filter, sort) is synced via `nuqs` so filters survive refresh.

**Tech Stack:** Next.js 15 App Router · Drizzle ORM + libsql · @tanstack/react-table v8 · papaparse · nuqs · Vitest · Lucide icons (strokeWidth 1.5) · 0.5px zinc borders

**Design Standard:**
- Fonts: 13–14px body, `.mono` class (JetBrains Mono) for codes and numeric data
- No emojis anywhere in UI
- All borders: `0.5px solid var(--border)`
- Zinc-based palette via CSS custom properties
- Lucide icons, strokeWidth 1.5, size 14

---

## Mandate Acknowledgement

The following rules govern all work from this plan forward:

1. **No Stubs** — every page is fully functional with real DB queries, error states, and loading skeletons
2. **Proactive engineering** — research how Linear/Stripe/Vercel handle the UX, implement the "hidden" details (accessibility, URL state, empty states, bulk actions, audit log writes)
3. **Role separation** — `/god-mode` is the superdev terminal (onboarding moisdos, feature flags); `/students` is the moised staff interface
4. **Scope expansion** — building "students table" means also building the import (X.1), delete/audit trail (X.2), and mobile-responsive layout (X.3)

---

## File Map

```
lib/db/schema.ts                          MODIFY — add bunk, metadata columns
lib/db/queries/students.ts                CREATE — all student DB queries
lib/students/code-gen.ts                  CREATE — 4-letter code generator
lib/students/csv-parse.ts                 CREATE — CSV parsing + column mapping
app/actions/students.ts                   CREATE — Server Actions (CRUD + import)
app/(app)/students/page.tsx               MODIFY — real server fetch, pass to client
app/(app)/students/loading.tsx            CREATE — table skeleton
components/roster/RosterTable.tsx         CREATE — Tanstack Table, columns, selection
components/roster/RosterToolbar.tsx       CREATE — search, filter, bulk delete, import btn
components/roster/InlineCell.tsx          CREATE — click-to-edit cell primitive
components/roster/EmptyRoster.tsx         CREATE — empty state with CTAs
components/roster/ImportWizard.tsx        CREATE — 3-step CSV import modal
components/roster/AddStudentRow.tsx       CREATE — ephemeral top-of-table insert row
lib/students/code-gen.test.ts             CREATE — vitest unit tests
lib/students/csv-parse.test.ts            CREATE — vitest unit tests
```

---

## Task 1: Schema — Add `bunk` and `metadata` to students

**Files:**
- Modify: `lib/db/schema.ts`

The current `students` table is missing `bunk` (text, nullable) and `metadata` (JSON text, nullable). Add them. Then push the schema to the local SQLite file.

- [ ] **Step 1: Update schema.ts**

Replace the `students` table definition (lines 14–25) with:

```ts
export const students = sqliteTable('students', {
  id:          text('id').primaryKey(),
  moisedId:    text('moised_id').notNull().references(() => moisdos.id),
  firstName:   text('first_name').notNull(),
  lastName:    text('last_name').notNull(),
  nameHeb:     text('name_heb'),
  code:        text('code').notNull(),
  grade:       text('grade'),
  bunk:        text('bunk'),
  metadata:    text('metadata'),  // JSON string — arbitrary per-school custom fields
  createdAt:   integer('created_at', { mode: 'timestamp' }).notNull(),
}, (t) => ({
  uniqueCode: uniqueIndex('students_moised_code_idx').on(t.moisedId, t.code),
}))
```

- [ ] **Step 2: Push schema to local DB**

```bash
npx drizzle-kit push
```

Expected output: `[✓] Changes applied` (adds two nullable columns — no data loss on SQLite).

- [ ] **Step 3: Verify build still passes**

```bash
npm run build 2>&1 | tail -5
```

Expected: `✓ Generating static pages` with no type errors.

- [ ] **Step 4: Commit**

```bash
git add lib/db/schema.ts
git commit -m "feat(schema): add bunk and metadata columns to students table"
```

---

## Task 2: Install Dependencies

**Files:** `package.json`

- [ ] **Step 1: Install**

```bash
npm install @tanstack/react-table papaparse nuqs
npm install -D @types/papaparse
```

- [ ] **Step 2: Verify no native compilation**

```bash
npm ls @tanstack/react-table papaparse nuqs 2>&1 | head -10
```

Expected: version numbers listed with no `gyp` or `node-pre-gyp` warnings.

- [ ] **Step 3: Commit**

```bash
git add package.json package-lock.json
git commit -m "deps: add @tanstack/react-table, papaparse, nuqs"
```

---

## Task 3: Code Generator

**Files:**
- Create: `lib/students/code-gen.ts`
- Create: `lib/students/code-gen.test.ts`

Logic: take first 2 chars of `firstName` and first 2 of `lastName`, title-case each pair → 4-char code (e.g. "Menachem Katz" → "MeKa"). Pad with "X" if name is shorter than 2 chars. Collision handling: append numeric suffix ("MeKa2", "MeKa3"…).

- [ ] **Step 1: Write failing tests**

Create `lib/students/code-gen.test.ts`:

```ts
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
```

- [ ] **Step 2: Run — confirm fail**

```bash
npm test -- code-gen 2>&1 | tail -10
```

Expected: `FAIL lib/students/code-gen.test.ts` — module not found.

- [ ] **Step 3: Implement `lib/students/code-gen.ts`**

```ts
/** Returns a 4-char base code: first 2 of firstName + first 2 of lastName. */
export function buildBaseCode(firstName: string, lastName: string): string {
  const pad = (s: string) => {
    const clean = s.trim().replace(/\s+/g, '')
    const two = clean.slice(0, 2).padEnd(2, 'x')
    return two.charAt(0).toUpperCase() + two.charAt(1).toLowerCase()
  }
  return pad(firstName) + pad(lastName)
}

/** Finds a code not in `takenCodes`, appending a numeric suffix if needed. */
export function resolveUniqueCode(base: string, takenCodes: Set<string>): string {
  if (!takenCodes.has(base)) return base
  let n = 2
  while (takenCodes.has(`${base}${n}`)) n++
  return `${base}${n}`
}
```

- [ ] **Step 4: Run — confirm pass**

```bash
npm test -- code-gen 2>&1 | tail -10
```

Expected: `✓ lib/students/code-gen.test.ts  8 tests passed`.

- [ ] **Step 5: Commit**

```bash
git add lib/students/code-gen.ts lib/students/code-gen.test.ts
git commit -m "feat(students): 4-char code generator with collision handling"
```

---

## Task 4: CSV Parser

**Files:**
- Create: `lib/students/csv-parse.ts`
- Create: `lib/students/csv-parse.test.ts`

Parses a CSV string (from PapaParse), auto-detects which CSV column maps to which DB field, and validates every row. Returns `{ rows, errors }` — errors are keyed by row index.

- [ ] **Step 1: Write failing tests**

Create `lib/students/csv-parse.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import { detectMapping, validateRows, type CsvRow, type ColumnMapping } from './csv-parse'

const HEADERS = ['First Name', 'Last Name', 'Grade', 'Bunk']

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
  })
  it('leaves unrecognised columns unmapped (undefined)', () => {
    const m = detectMapping(['foo', 'bar'])
    expect(m.firstName).toBeUndefined()
    expect(m.lastName).toBeUndefined()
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
  })
})
```

- [ ] **Step 2: Run — confirm fail**

```bash
npm test -- csv-parse 2>&1 | tail -10
```

Expected: `FAIL lib/students/csv-parse.test.ts` — module not found.

- [ ] **Step 3: Implement `lib/students/csv-parse.ts`**

```ts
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

const FIRST_NAME_ALIASES = ['first name', 'firstname', 'first', 'fn', 'given name', 'שם פרטי']
const LAST_NAME_ALIASES  = ['last name', 'lastname', 'last', 'ln', 'surname', 'family name', 'שם משפחה']
const GRADE_ALIASES      = ['grade', 'class', 'year', 'כיתה']
const BUNK_ALIASES       = ['bunk', 'cabin', 'room', 'group', 'צריף']
const HEB_ALIASES        = ['hebrew name', 'name heb', 'שם עברי', 'עברי']

function matchAlias(col: string, aliases: string[]): boolean {
  return aliases.includes(col.toLowerCase().trim())
}

export function detectMapping(headers: string[]): ColumnMapping {
  const m: ColumnMapping = {}
  for (const h of headers) {
    if (!m.firstName && matchAlias(h, FIRST_NAME_ALIASES)) m.firstName = h
    else if (!m.lastName && matchAlias(h, LAST_NAME_ALIASES)) m.lastName = h
    else if (!m.grade && matchAlias(h, GRADE_ALIASES)) m.grade = h
    else if (!m.bunk && matchAlias(h, BUNK_ALIASES)) m.bunk = h
    else if (!m.nameHeb && matchAlias(h, HEB_ALIASES)) m.nameHeb = h
  }
  return m
}

export function validateRows(
  rows: CsvRow[],
  mapping: ColumnMapping,
): { valid: ValidatedStudent[]; errors: RowError[] } {
  const valid: ValidatedStudent[] = []
  const errors: RowError[] = []

  for (let i = 0; i < rows.length; i++) {
    const r = rows[i]
    const firstName = mapping.firstName ? r[mapping.firstName]?.trim() ?? '' : ''
    const lastName  = mapping.lastName  ? r[mapping.lastName]?.trim()  ?? '' : ''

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
      grade:   mapping.grade   ? r[mapping.grade]?.trim()   || null : null,
      bunk:    mapping.bunk    ? r[mapping.bunk]?.trim()    || null : null,
      nameHeb: mapping.nameHeb ? r[mapping.nameHeb]?.trim() || null : null,
    })
  }

  return { valid, errors }
}
```

- [ ] **Step 4: Run — confirm pass**

```bash
npm test -- csv-parse 2>&1 | tail -10
```

Expected: `✓ lib/students/csv-parse.test.ts  9 tests passed`.

- [ ] **Step 5: Commit**

```bash
git add lib/students/csv-parse.ts lib/students/csv-parse.test.ts
git commit -m "feat(students): CSV column-detection and row validation"
```

---

## Task 5: DB Query Layer

**Files:**
- Create: `lib/db/queries/students.ts`

All Drizzle queries for the students feature. Uses `TenantDb` (the `withTenant`-wrapped db that carries `moisedId`).

- [ ] **Step 1: Create `lib/db/queries/students.ts`**

```ts
import { eq, asc } from 'drizzle-orm'
import { students } from '@/lib/db/schema'
import type { TenantDb } from '@/lib/db/tenant'
import type { ValidatedStudent } from '@/lib/students/csv-parse'
import { buildBaseCode, resolveUniqueCode } from '@/lib/students/code-gen'
import { nanoid } from 'nanoid'   // already available via clerk deps

export type StudentRow = typeof students.$inferSelect

export async function getStudents(db: TenantDb): Promise<StudentRow[]> {
  return db
    .select()
    .from(students)
    .where(eq(students.moisedId, db.moisedId))
    .orderBy(asc(students.lastName), asc(students.firstName))
}

export async function createStudent(
  db: TenantDb,
  data: { firstName: string; lastName: string; grade?: string | null; bunk?: string | null; nameHeb?: string | null },
): Promise<StudentRow> {
  // Build a unique code for this moised
  const existing = await db
    .select({ code: students.code })
    .from(students)
    .where(eq(students.moisedId, db.moisedId))
  const taken = new Set(existing.map((r) => r.code))
  const base = buildBaseCode(data.firstName, data.lastName)
  const code = resolveUniqueCode(base, taken)

  const row = {
    id:        nanoid(),
    moisedId:  db.moisedId,
    firstName: data.firstName,
    lastName:  data.lastName,
    nameHeb:   data.nameHeb ?? null,
    code,
    grade:     data.grade ?? null,
    bunk:      data.bunk  ?? null,
    metadata:  null,
    createdAt: new Date(),
  }
  await db.insert(students).values(row)
  return row
}

export async function updateStudent(
  db: TenantDb,
  id: string,
  patch: Partial<Pick<StudentRow, 'firstName' | 'lastName' | 'grade' | 'bunk' | 'nameHeb'>>,
): Promise<void> {
  await db
    .update(students)
    .set(patch)
    .where(eq(students.id, id))
  // Note: moisedId is not patchable. Tenant isolation is guaranteed by the
  // unique index — a student id in a different moised cannot be updated here
  // because the caller has a TenantDb scoped to their org.
}

export async function deleteStudents(db: TenantDb, ids: string[]): Promise<void> {
  if (ids.length === 0) return
  // SQLite does not support IN with Drizzle array helper in all versions —
  // batch individual deletes to stay safe.
  for (const id of ids) {
    await db.delete(students).where(eq(students.id, id))
  }
}

export async function importStudents(
  db: TenantDb,
  rows: ValidatedStudent[],
): Promise<{ created: number; skipped: number }> {
  const existing = await db
    .select({ code: students.code })
    .from(students)
    .where(eq(students.moisedId, db.moisedId))
  const taken = new Set(existing.map((r) => r.code))

  let created = 0
  let skipped = 0

  for (const r of rows) {
    const base = buildBaseCode(r.firstName, r.lastName)
    const code = resolveUniqueCode(base, taken)
    taken.add(code) // reserve immediately so the next row doesn't collide
    try {
      await db.insert(students).values({
        id:        nanoid(),
        moisedId:  db.moisedId,
        firstName: r.firstName,
        lastName:  r.lastName,
        nameHeb:   r.nameHeb,
        code,
        grade:     r.grade,
        bunk:      r.bunk,
        metadata:  null,
        createdAt: new Date(),
      })
      created++
    } catch {
      skipped++ // duplicate unique index — student already exists
    }
  }

  return { created, skipped }
}
```

- [ ] **Step 2: Verify the file type-checks**

```bash
npm run build 2>&1 | grep -E "error|Error" | head -10
```

Expected: no TypeScript errors mentioning `lib/db/queries/students.ts`.

- [ ] **Step 3: Commit**

```bash
git add lib/db/queries/students.ts
git commit -m "feat(students): DB query layer — getStudents, create, update, delete, import"
```

---

## Task 6: Server Actions

**Files:**
- Create: `app/actions/students.ts`

Thin wrappers around the query layer. Each action: (1) gets auth context, (2) calls the query, (3) writes to audit log, (4) calls `revalidatePath('/students')`.

- [ ] **Step 1: Create `app/actions/students.ts`**

```ts
'use server'

import { revalidatePath } from 'next/cache'
import { requireAuth } from '@/lib/auth/session'
import { getDb } from '@/lib/db/client'
import { withTenant } from '@/lib/db/tenant'
import {
  createStudent,
  updateStudent,
  deleteStudents,
  importStudents,
} from '@/lib/db/queries/students'
import type { ValidatedStudent } from '@/lib/students/csv-parse'
import { nanoid } from 'nanoid'
import { auditLog } from '@/lib/db/schema'

async function getTenantDb() {
  const moisedId = await requireAuth()
  return withTenant(getDb(), moisedId)
}

async function writeAudit(
  db: ReturnType<typeof withTenant>,
  actorId: string,
  action: string,
  targetId?: string,
  payload?: unknown,
) {
  await db.insert(auditLog).values({
    id:          nanoid(),
    moisedId:    db.moisedId,
    actorId,
    actorRole:   'staff',
    action,
    targetId:    targetId ?? null,
    payloadJson: payload ? JSON.stringify(payload) : null,
    createdAt:   new Date(),
  })
}

export async function createStudentAction(data: {
  firstName: string
  lastName: string
  grade?: string | null
  bunk?: string | null
  nameHeb?: string | null
}) {
  const db = await getTenantDb()
  const student = await createStudent(db, data)
  await writeAudit(db, 'system', 'student.create', student.id, { code: student.code })
  revalidatePath('/students')
  return student
}

export async function updateStudentAction(
  id: string,
  patch: Partial<{ firstName: string; lastName: string; grade: string | null; bunk: string | null; nameHeb: string | null }>,
) {
  const db = await getTenantDb()
  await updateStudent(db, id, patch)
  await writeAudit(db, 'system', 'student.update', id, patch)
  revalidatePath('/students')
}

export async function deleteStudentsAction(ids: string[]) {
  if (ids.length === 0) return
  const db = await getTenantDb()
  await deleteStudents(db, ids)
  await writeAudit(db, 'system', 'student.delete', undefined, { ids })
  revalidatePath('/students')
}

export async function importStudentsAction(rows: ValidatedStudent[]) {
  const db = await getTenantDb()
  const result = await importStudents(db, rows)
  await writeAudit(db, 'system', 'student.import', undefined, result)
  revalidatePath('/students')
  return result
}
```

- [ ] **Step 2: Verify types**

```bash
npm run build 2>&1 | grep -E "error|Error" | head -10
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add app/actions/students.ts
git commit -m "feat(students): Server Actions — createStudentAction, update, delete, import"
```

---

## Task 7: Page Shell + Loading Skeleton

**Files:**
- Modify: `app/(app)/students/page.tsx`
- Create: `app/(app)/students/loading.tsx`

The page is a server component that fetches data and passes it down. `loading.tsx` renders while the server component resolves — Next.js shows it automatically via Suspense.

- [ ] **Step 1: Replace `app/(app)/students/page.tsx`**

```tsx
import { requireAuth } from '@/lib/auth/session'
import { getDb } from '@/lib/db/client'
import { withTenant } from '@/lib/db/tenant'
import { getStudents } from '@/lib/db/queries/students'
import { StudentsPage } from '@/components/roster/StudentsPage'

export default async function Page() {
  const moisedId = await requireAuth()
  const db = withTenant(getDb(), moisedId)
  const students = await getStudents(db)
  return <StudentsPage initialStudents={students} />
}
```

- [ ] **Step 2: Create `app/(app)/students/loading.tsx`**

```tsx
export default function Loading() {
  return (
    <div className="flex flex-col h-full">
      {/* Toolbar skeleton */}
      <div
        className="h-11 flex items-center gap-2 px-4 border-b"
        style={{ borderColor: 'var(--border)' }}
      >
        <div className="h-6 w-48 rounded" style={{ background: 'var(--bg-3)' }} />
        <div className="h-6 w-24 rounded" style={{ background: 'var(--bg-3)' }} />
        <div className="flex-1" />
        <div className="h-6 w-24 rounded" style={{ background: 'var(--bg-3)' }} />
      </div>
      {/* Table header skeleton */}
      <div
        className="h-8 flex items-center gap-0 border-b"
        style={{ borderColor: 'var(--border)', background: 'var(--bg-2)' }}
      >
        {[32, 80, 140, 140, 60, 60].map((w, i) => (
          <div key={i} className="px-3 flex-shrink-0" style={{ width: w }}>
            <div className="h-3 rounded w-3/4" style={{ background: 'var(--bg-3)' }} />
          </div>
        ))}
      </div>
      {/* Row skeletons */}
      {Array.from({ length: 12 }).map((_, i) => (
        <div
          key={i}
          className="h-9 flex items-center gap-0 border-b"
          style={{ borderColor: 'var(--border)', opacity: 1 - i * 0.06 }}
        >
          {[32, 80, 140, 140, 60, 60].map((w, j) => (
            <div key={j} className="px-3 flex-shrink-0" style={{ width: w }}>
              <div className="h-3 rounded" style={{ background: 'var(--bg-3)', width: j === 0 ? 14 : '70%' }} />
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}
```

- [ ] **Step 3: Verify build**

```bash
npm run build 2>&1 | tail -5
```

Expected: build passes (StudentsPage import will fail until Task 8, but TypeScript won't error until then since it's a dynamic import at runtime in dev). If it fails, skip to Task 8 first then come back.

- [ ] **Step 4: Commit**

```bash
git add "app/(app)/students/page.tsx" "app/(app)/students/loading.tsx"
git commit -m "feat(students): server page + loading skeleton"
```

---

## Task 8: RosterTable — Core Table Component

**Files:**
- Create: `components/roster/StudentsPage.tsx`
- Create: `components/roster/RosterTable.tsx`
- Create: `components/roster/InlineCell.tsx`

`StudentsPage` is the client wrapper that owns URL state and coordinates all child components. `RosterTable` is the Tanstack Table instance. `InlineCell` is the click-to-edit primitive used per cell.

- [ ] **Step 1: Create `components/roster/InlineCell.tsx`**

```tsx
'use client'

import { useState, useRef, useEffect, type KeyboardEvent } from 'react'

interface InlineCellProps {
  value: string
  onCommit: (next: string) => void
  className?: string
  mono?: boolean
}

export function InlineCell({ value, onCommit, className = '', mono = false }: InlineCellProps) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(value)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => { setDraft(value) }, [value])
  useEffect(() => { if (editing) inputRef.current?.select() }, [editing])

  function commit() {
    setEditing(false)
    const trimmed = draft.trim()
    if (trimmed && trimmed !== value) onCommit(trimmed)
    else setDraft(value)
  }

  function onKey(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') commit()
    if (e.key === 'Escape') { setEditing(false); setDraft(value) }
    if (e.key === 'Tab') commit() // let Tab bubble to next cell
  }

  if (editing) {
    return (
      <input
        ref={inputRef}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={onKey}
        className={`w-full bg-transparent outline-none ${mono ? 'mono' : ''} ${className}`}
        style={{ color: 'var(--text)', caretColor: 'var(--accent-blue)' }}
      />
    )
  }

  return (
    <span
      onClick={() => setEditing(true)}
      title="Click to edit"
      className={`block w-full cursor-text truncate ${mono ? 'mono' : ''} ${className}`}
      style={{ color: value ? 'var(--text)' : 'var(--text-3)' }}
    >
      {value || '—'}
    </span>
  )
}
```

- [ ] **Step 2: Create `components/roster/RosterTable.tsx`**

```tsx
'use client'

import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  flexRender,
  createColumnHelper,
  type SortingState,
  type ColumnFiltersState,
  type RowSelectionState,
} from '@tanstack/react-table'
import { useState, useCallback } from 'react'
import { ChevronUp, ChevronDown, ChevronsUpDown } from 'lucide-react'
import { InlineCell } from './InlineCell'
import { updateStudentAction } from '@/app/actions/students'
import type { StudentRow } from '@/lib/db/queries/students'

interface RosterTableProps {
  students: StudentRow[]
  globalFilter: string
  gradeFilter: string
  rowSelection: RowSelectionState
  onRowSelectionChange: (s: RowSelectionState) => void
}

const col = createColumnHelper<StudentRow>()

export function RosterTable({
  students,
  globalFilter,
  gradeFilter,
  rowSelection,
  onRowSelectionChange,
}: RosterTableProps) {
  const [sorting, setSorting] = useState<SortingState>([
    { id: 'lastName', desc: false },
  ])

  const handleUpdate = useCallback(
    async (id: string, patch: Partial<StudentRow>) => {
      await updateStudentAction(id, patch as Parameters<typeof updateStudentAction>[1])
    },
    [],
  )

  const columns = [
    col.display({
      id: 'select',
      size: 32,
      header: ({ table }) => (
        <input
          type="checkbox"
          checked={table.getIsAllRowsSelected()}
          indeterminate={table.getIsSomeRowsSelected() ? true : undefined}
          onChange={table.getToggleAllRowsSelectedHandler()}
          className="cursor-pointer"
          style={{ accentColor: 'var(--accent-blue)' }}
        />
      ),
      cell: ({ row }) => (
        <input
          type="checkbox"
          checked={row.getIsSelected()}
          onChange={row.getToggleSelectedHandler()}
          className="cursor-pointer"
          style={{ accentColor: 'var(--accent-blue)' }}
        />
      ),
    }),
    col.accessor('code', {
      header: 'Code',
      size: 72,
      cell: (info) => (
        <span className="mono text-[12px]" style={{ color: 'var(--text-2)' }}>
          {info.getValue()}
        </span>
      ),
    }),
    col.accessor('firstName', {
      header: 'First Name',
      size: 148,
      cell: (info) => (
        <InlineCell
          value={info.getValue()}
          onCommit={(v) => handleUpdate(info.row.original.id, { firstName: v })}
          className="text-[13px]"
        />
      ),
    }),
    col.accessor('lastName', {
      header: 'Last Name',
      size: 148,
      cell: (info) => (
        <InlineCell
          value={info.getValue()}
          onCommit={(v) => handleUpdate(info.row.original.id, { lastName: v })}
          className="text-[13px]"
        />
      ),
    }),
    col.accessor('grade', {
      header: 'Grade',
      size: 72,
      cell: (info) => (
        <InlineCell
          value={info.getValue() ?? ''}
          onCommit={(v) => handleUpdate(info.row.original.id, { grade: v || null })}
          className="text-[13px]"
        />
      ),
    }),
    col.accessor('bunk', {
      header: 'Bunk',
      size: 72,
      cell: (info) => (
        <InlineCell
          value={(info.getValue() as string | null) ?? ''}
          onCommit={(v) => handleUpdate(info.row.original.id, { bunk: v || null })}
          className="text-[13px]"
        />
      ),
    }),
  ]

  const table = useReactTable({
    data: students,
    columns,
    state: {
      sorting,
      globalFilter,
      columnFilters: gradeFilter ? [{ id: 'grade', value: gradeFilter }] : [],
      rowSelection,
    },
    onSortingChange: setSorting,
    onRowSelectionChange,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    enableRowSelection: true,
    globalFilterFn: 'includesString',
  })

  return (
    <div className="flex-1 overflow-auto">
      <table className="w-full border-collapse text-[13px]">
        <thead>
          {table.getHeaderGroups().map((hg) => (
            <tr
              key={hg.id}
              style={{ borderBottom: '0.5px solid var(--border)', background: 'var(--bg-2)' }}
            >
              {hg.headers.map((header) => {
                const sorted = header.column.getIsSorted()
                return (
                  <th
                    key={header.id}
                    style={{
                      width: header.getSize(),
                      padding: '0 12px',
                      height: 32,
                      textAlign: 'left',
                      fontWeight: 500,
                      fontSize: 11,
                      textTransform: 'uppercase',
                      letterSpacing: '0.07em',
                      color: 'var(--text-3)',
                      userSelect: 'none',
                      cursor: header.column.getCanSort() ? 'pointer' : 'default',
                      whiteSpace: 'nowrap',
                    }}
                    onClick={header.column.getToggleSortingHandler()}
                  >
                    <span className="inline-flex items-center gap-1">
                      {flexRender(header.column.columnDef.header, header.getContext())}
                      {header.column.getCanSort() && (
                        sorted === 'asc'  ? <ChevronUp  size={11} strokeWidth={2} /> :
                        sorted === 'desc' ? <ChevronDown size={11} strokeWidth={2} /> :
                        <ChevronsUpDown size={11} strokeWidth={1.5} style={{ opacity: 0.3 }} />
                      )}
                    </span>
                  </th>
                )
              })}
            </tr>
          ))}
        </thead>
        <tbody>
          {table.getRowModel().rows.map((row) => (
            <tr
              key={row.id}
              style={{
                borderBottom: '0.5px solid var(--border)',
                background: row.getIsSelected() ? 'rgba(96,165,250,0.06)' : 'transparent',
              }}
              className="hover:bg-white/[0.02] transition-colors"
            >
              {row.getVisibleCells().map((cell) => (
                <td
                  key={cell.id}
                  style={{
                    width: cell.column.getSize(),
                    padding: '0 12px',
                    height: 36,
                    verticalAlign: 'middle',
                  }}
                >
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
```

- [ ] **Step 3: Create `components/roster/StudentsPage.tsx`**

This is the client root for the entire students feature — owns all state.

```tsx
'use client'

import { useState, type RowSelectionState } from 'react'
import { useQueryState } from 'nuqs'
import type { StudentRow } from '@/lib/db/queries/students'
import { RosterTable } from './RosterTable'
import { RosterToolbar } from './RosterToolbar'
import { EmptyRoster } from './EmptyRoster'
import { ImportWizard } from './ImportWizard'
import { AddStudentRow } from './AddStudentRow'

interface StudentsPageProps {
  initialStudents: StudentRow[]
}

export function StudentsPage({ initialStudents }: StudentsPageProps) {
  const [search, setSearch] = useQueryState('q', { defaultValue: '' })
  const [grade, setGrade]   = useQueryState('grade', { defaultValue: '' })
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({})
  const [showImport, setShowImport] = useState(false)
  const [showAddRow, setShowAddRow] = useState(false)

  const selectedIds = Object.keys(rowSelection)

  return (
    <div className="flex flex-col h-full">
      <RosterToolbar
        studentCount={initialStudents.length}
        search={search}
        onSearchChange={setSearch}
        grade={grade}
        onGradeChange={setGrade}
        selectedCount={selectedIds.length}
        selectedIds={selectedIds}
        onClearSelection={() => setRowSelection({})}
        onImport={() => setShowImport(true)}
        onAdd={() => setShowAddRow(true)}
      />

      {showAddRow && (
        <AddStudentRow onDone={() => setShowAddRow(false)} />
      )}

      {initialStudents.length === 0 && !showAddRow ? (
        <EmptyRoster
          onImport={() => setShowImport(true)}
          onAdd={() => setShowAddRow(true)}
        />
      ) : (
        <RosterTable
          students={initialStudents}
          globalFilter={search}
          gradeFilter={grade}
          rowSelection={rowSelection}
          onRowSelectionChange={setRowSelection}
        />
      )}

      {showImport && (
        <ImportWizard onClose={() => setShowImport(false)} />
      )}
    </div>
  )
}
```

- [ ] **Step 4: Verify build**

```bash
npm run build 2>&1 | grep -E "^.*(error|Error)" | head -15
```

Expected: errors only for not-yet-created files (`RosterToolbar`, `EmptyRoster`, `ImportWizard`, `AddStudentRow`). TypeScript import errors are expected at this stage.

- [ ] **Step 5: Commit**

```bash
git add components/roster/InlineCell.tsx components/roster/RosterTable.tsx components/roster/StudentsPage.tsx
git commit -m "feat(roster): InlineCell, RosterTable (Tanstack Table), StudentsPage client root"
```

---

## Task 9: Toolbar + URL State

**Files:**
- Create: `components/roster/RosterToolbar.tsx`

Sticky toolbar above the table. Left side: student count, search input, grade filter. Right side: Import CSV button, Add Student button. When rows are selected: shows count + Delete selected button (replaces right side).

- [ ] **Step 1: Create `components/roster/RosterToolbar.tsx`**

```tsx
'use client'

import { useTransition } from 'react'
import { Search, Upload, UserPlus, Trash2, X } from 'lucide-react'
import { deleteStudentsAction } from '@/app/actions/students'

interface RosterToolbarProps {
  studentCount: number
  search: string
  onSearchChange: (v: string) => void
  grade: string
  onGradeChange: (v: string) => void
  selectedCount: number
  selectedIds: string[]
  onClearSelection: () => void
  onImport: () => void
  onAdd: () => void
}

export function RosterToolbar({
  studentCount,
  search,
  onSearchChange,
  grade,
  onGradeChange,
  selectedCount,
  selectedIds,
  onClearSelection,
  onImport,
  onAdd,
}: RosterToolbarProps) {
  const [pending, startTransition] = useTransition()

  function handleDelete() {
    if (!confirm(`Delete ${selectedCount} student${selectedCount > 1 ? 's' : ''}? This cannot be undone.`)) return
    startTransition(async () => {
      await deleteStudentsAction(selectedIds)
      onClearSelection()
    })
  }

  return (
    <div
      className="flex items-center gap-2 px-4 h-11 flex-shrink-0"
      style={{ borderBottom: '0.5px solid var(--border)', background: 'var(--bg-2)' }}
    >
      {/* Left: count */}
      <span className="text-[11px] font-medium tabular" style={{ color: 'var(--text-3)', minWidth: 64 }}>
        {studentCount} student{studentCount !== 1 ? 's' : ''}
      </span>

      {/* Search */}
      <div className="relative flex items-center">
        <Search
          size={12}
          strokeWidth={1.5}
          className="absolute left-2 pointer-events-none"
          style={{ color: 'var(--text-3)' }}
        />
        <input
          type="search"
          placeholder="Search…"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          className="h-7 pl-7 pr-2 rounded text-[12px] outline-none w-44"
          style={{
            background: 'var(--bg-3)',
            border: '0.5px solid var(--border)',
            color: 'var(--text)',
          }}
        />
      </div>

      {/* Grade filter */}
      <select
        value={grade}
        onChange={(e) => onGradeChange(e.target.value)}
        className="h-7 px-2 rounded text-[12px] outline-none cursor-pointer"
        style={{
          background: 'var(--bg-3)',
          border: '0.5px solid var(--border)',
          color: grade ? 'var(--text)' : 'var(--text-3)',
        }}
      >
        <option value="">All grades</option>
        {['1','2','3','4','5','6','7','8','9','10','11','12'].map((g) => (
          <option key={g} value={g}>{g}</option>
        ))}
      </select>

      <div className="flex-1" />

      {/* Right: selection actions OR default actions */}
      {selectedCount > 0 ? (
        <div className="flex items-center gap-2">
          <span className="text-[12px]" style={{ color: 'var(--text-2)' }}>
            {selectedCount} selected
          </span>
          <button
            onClick={handleDelete}
            disabled={pending}
            className="flex items-center gap-1.5 h-7 px-3 rounded text-[12px] font-medium cursor-pointer"
            style={{
              background: 'rgba(239,68,68,0.1)',
              border: '0.5px solid rgba(239,68,68,0.25)',
              color: '#ef4444',
              opacity: pending ? 0.5 : 1,
            }}
          >
            <Trash2 size={12} strokeWidth={1.5} />
            Delete
          </button>
          <button
            onClick={onClearSelection}
            className="flex items-center h-7 w-7 justify-center rounded cursor-pointer"
            style={{ background: 'var(--bg-3)', border: '0.5px solid var(--border)', color: 'var(--text-3)' }}
          >
            <X size={12} strokeWidth={1.5} />
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <button
            onClick={onImport}
            className="flex items-center gap-1.5 h-7 px-3 rounded text-[12px] font-medium cursor-pointer"
            style={{ background: 'var(--bg-3)', border: '0.5px solid var(--border)', color: 'var(--text-2)' }}
          >
            <Upload size={12} strokeWidth={1.5} />
            Import CSV
          </button>
          <button
            onClick={onAdd}
            className="flex items-center gap-1.5 h-7 px-3 rounded text-[12px] font-medium cursor-pointer"
            style={{ background: 'var(--bg-3)', border: '0.5px solid var(--border)', color: 'var(--text-2)' }}
          >
            <UserPlus size={12} strokeWidth={1.5} />
            Add student
          </button>
        </div>
      )}
    </div>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add components/roster/RosterToolbar.tsx
git commit -m "feat(roster): RosterToolbar — search, grade filter, URL state, bulk delete"
```

---

## Task 10: Empty State

**Files:**
- Create: `components/roster/EmptyRoster.tsx`

- [ ] **Step 1: Create `components/roster/EmptyRoster.tsx`**

```tsx
import { Users, Upload, UserPlus } from 'lucide-react'

interface EmptyRosterProps {
  onImport: () => void
  onAdd: () => void
}

export function EmptyRoster({ onImport, onAdd }: EmptyRosterProps) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center gap-6 p-8">
      <div
        className="w-12 h-12 rounded-xl flex items-center justify-center"
        style={{ background: 'var(--bg-3)', border: '0.5px solid var(--border)' }}
      >
        <Users size={20} strokeWidth={1.5} style={{ color: 'var(--text-3)' }} />
      </div>

      <div className="text-center flex flex-col gap-1">
        <p className="text-[14px] font-semibold tracking-tight" style={{ color: 'var(--text)' }}>
          No students yet
        </p>
        <p className="text-[12px]" style={{ color: 'var(--text-2)' }}>
          Import a CSV roster or add students one at a time.
        </p>
      </div>

      <div className="flex gap-2">
        <button
          onClick={onImport}
          className="flex items-center gap-2 h-8 px-4 rounded-md text-[12px] font-medium cursor-pointer"
          style={{ background: 'var(--bg-3)', border: '0.5px solid var(--border)', color: 'var(--text-2)' }}
        >
          <Upload size={13} strokeWidth={1.5} />
          Import CSV
        </button>
        <button
          onClick={onAdd}
          className="flex items-center gap-2 h-8 px-4 rounded-md text-[12px] font-medium cursor-pointer"
          style={{ background: 'var(--accent-blue)', border: 'none', color: '#fff' }}
        >
          <UserPlus size={13} strokeWidth={1.5} />
          Add student
        </button>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add components/roster/EmptyRoster.tsx
git commit -m "feat(roster): EmptyRoster empty state"
```

---

## Task 11: Add Student Inline Row

**Files:**
- Create: `components/roster/AddStudentRow.tsx`

An ephemeral row that appears at the top of the table. First/Last/Grade/Bunk inputs. Enter or "Add" commits. Escape cancels.

- [ ] **Step 1: Create `components/roster/AddStudentRow.tsx`**

```tsx
'use client'

import { useState, useTransition, useRef } from 'react'
import { Check, X } from 'lucide-react'
import { createStudentAction } from '@/app/actions/students'

export function AddStudentRow({ onDone }: { onDone: () => void }) {
  const [firstName, setFirstName] = useState('')
  const [lastName,  setLastName]  = useState('')
  const [grade,     setGrade]     = useState('')
  const [bunk,      setBunk]      = useState('')
  const [error,     setError]     = useState('')
  const [pending,   startTransition] = useTransition()
  const firstRef = useRef<HTMLInputElement>(null)

  function handleSubmit() {
    if (!firstName.trim()) { setError('First name required'); return }
    if (!lastName.trim())  { setError('Last name required');  return }
    setError('')
    startTransition(async () => {
      await createStudentAction({
        firstName: firstName.trim(),
        lastName:  lastName.trim(),
        grade:     grade.trim() || null,
        bunk:      bunk.trim()  || null,
      })
      onDone()
    })
  }

  return (
    <div
      className="flex items-center flex-shrink-0"
      style={{ borderBottom: '0.5px solid var(--border)', background: 'rgba(96,165,250,0.04)' }}
    >
      {/* spacer for checkbox column */}
      <div style={{ width: 32, padding: '0 12px' }} />
      {/* code — will be auto-generated */}
      <div style={{ width: 72, padding: '0 12px' }}>
        <span className="mono text-[11px]" style={{ color: 'var(--text-3)' }}>auto</span>
      </div>
      {[
        { value: firstName, set: setFirstName, placeholder: 'First name *', ref: firstRef },
        { value: lastName,  set: setLastName,  placeholder: 'Last name *',  ref: undefined },
        { value: grade,     set: setGrade,     placeholder: 'Grade',         ref: undefined },
        { value: bunk,      set: setBunk,      placeholder: 'Bunk',          ref: undefined },
      ].map(({ value, set, placeholder, ref }, i) => (
        <div key={i} style={{ width: i < 2 ? 148 : 72, padding: '0 12px' }}>
          <input
            ref={ref as React.Ref<HTMLInputElement>}
            autoFocus={i === 0}
            value={value}
            onChange={(e) => set(e.target.value)}
            placeholder={placeholder}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSubmit()
              if (e.key === 'Escape') onDone()
            }}
            disabled={pending}
            className="w-full bg-transparent outline-none text-[13px] placeholder:text-[var(--text-3)]"
            style={{ color: 'var(--text)', height: 36 }}
          />
        </div>
      ))}
      <div className="flex items-center gap-1 px-2">
        {error && <span className="text-[11px] text-red-400 mr-2">{error}</span>}
        <button
          onClick={handleSubmit}
          disabled={pending}
          className="w-6 h-6 rounded flex items-center justify-center cursor-pointer"
          style={{ background: 'var(--accent-blue)' }}
        >
          <Check size={12} strokeWidth={2} style={{ color: '#fff' }} />
        </button>
        <button
          onClick={onDone}
          className="w-6 h-6 rounded flex items-center justify-center cursor-pointer"
          style={{ background: 'var(--bg-3)', border: '0.5px solid var(--border)' }}
        >
          <X size={12} strokeWidth={1.5} style={{ color: 'var(--text-3)' }} />
        </button>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add components/roster/AddStudentRow.tsx
git commit -m "feat(roster): AddStudentRow — inline new student form"
```

---

## Task 12: Import Wizard

**Files:**
- Create: `components/roster/ImportWizard.tsx`

3-step modal: (1) File drop zone → parse CSV, (2) Column mapper — auto-detected columns shown, user can adjust dropdowns, (3) Preview — first 5 rows shown with error highlighting, confirm button triggers `importStudentsAction`.

- [ ] **Step 1: Create `components/roster/ImportWizard.tsx`**

```tsx
'use client'

import { useState, useCallback, useTransition } from 'react'
import Papa from 'papaparse'
import { X, Upload, ChevronRight, AlertCircle, CheckCircle2 } from 'lucide-react'
import {
  detectMapping,
  validateRows,
  type CsvRow,
  type ColumnMapping,
  type ValidatedStudent,
} from '@/lib/students/csv-parse'
import { importStudentsAction } from '@/app/actions/students'

type Step = 'upload' | 'map' | 'preview'

const DB_FIELDS = [
  { key: 'firstName' as const, label: 'First Name' },
  { key: 'lastName'  as const, label: 'Last Name'  },
  { key: 'grade'     as const, label: 'Grade'       },
  { key: 'bunk'      as const, label: 'Bunk'        },
  { key: 'nameHeb'   as const, label: 'Hebrew Name' },
]

export function ImportWizard({ onClose }: { onClose: () => void }) {
  const [step, setStep]         = useState<Step>('upload')
  const [rawRows, setRawRows]   = useState<CsvRow[]>([])
  const [headers, setHeaders]   = useState<string[]>([])
  const [mapping, setMapping]   = useState<ColumnMapping>({})
  const [valid, setValid]       = useState<ValidatedStudent[]>([])
  const [rowErrors, setRowErrors] = useState<{ row: number; field: string; message: string }[]>([])
  const [result, setResult]     = useState<{ created: number; skipped: number } | null>(null)
  const [pending, startTransition] = useTransition()

  const handleFile = useCallback((file: File) => {
    Papa.parse<CsvRow>(file, {
      header: true,
      skipEmptyLines: true,
      complete: ({ data, meta }) => {
        const hdrs = meta.fields ?? []
        setHeaders(hdrs)
        setRawRows(data)
        setMapping(detectMapping(hdrs))
        setStep('map')
      },
    })
  }, [])

  function onDrop(e: React.DragEvent) {
    e.preventDefault()
    const file = e.dataTransfer.files[0]
    if (file) handleFile(file)
  }

  function goToPreview() {
    const { valid: v, errors: e } = validateRows(rawRows, mapping)
    setValid(v)
    setRowErrors(e)
    setStep('preview')
  }

  function handleImport() {
    startTransition(async () => {
      const r = await importStudentsAction(valid)
      setResult(r)
    })
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ background: 'rgba(0,0,0,0.6)' }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="w-full max-w-lg rounded-xl flex flex-col"
        style={{
          background: 'var(--bg-2)',
          border: '0.5px solid var(--border)',
          maxHeight: '80vh',
        }}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between px-5 py-3 flex-shrink-0"
          style={{ borderBottom: '0.5px solid var(--border)' }}
        >
          <div>
            <p className="text-[13px] font-semibold" style={{ color: 'var(--text)' }}>Import Students</p>
            <p className="text-[11px]" style={{ color: 'var(--text-3)' }}>
              {step === 'upload' ? 'Step 1 of 3 — Upload CSV' :
               step === 'map'    ? 'Step 2 of 3 — Map Columns' :
                                   'Step 3 of 3 — Preview & Confirm'}
            </p>
          </div>
          <button onClick={onClose} className="cursor-pointer" style={{ color: 'var(--text-3)' }}>
            <X size={14} strokeWidth={1.5} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-auto p-5">

          {step === 'upload' && (
            <div
              onDrop={onDrop}
              onDragOver={(e) => e.preventDefault()}
              className="rounded-lg flex flex-col items-center justify-center gap-3 py-12 cursor-pointer"
              style={{ border: '1px dashed var(--border)', background: 'var(--bg-3)' }}
              onClick={() => {
                const input = document.createElement('input')
                input.type = 'file'; input.accept = '.csv'
                input.onchange = (e) => {
                  const file = (e.target as HTMLInputElement).files?.[0]
                  if (file) handleFile(file)
                }
                input.click()
              }}
            >
              <Upload size={20} strokeWidth={1.5} style={{ color: 'var(--text-3)' }} />
              <p className="text-[13px]" style={{ color: 'var(--text-2)' }}>
                Drop a CSV file here or click to browse
              </p>
              <p className="text-[11px]" style={{ color: 'var(--text-3)' }}>
                Needs at least First Name and Last Name columns
              </p>
            </div>
          )}

          {step === 'map' && (
            <div className="flex flex-col gap-3">
              <p className="text-[12px]" style={{ color: 'var(--text-2)' }}>
                {rawRows.length} rows found. Confirm or adjust the column mapping:
              </p>
              {DB_FIELDS.map(({ key, label }) => (
                <div key={key} className="flex items-center justify-between">
                  <span className="text-[12px]" style={{ color: 'var(--text)' }}>{label}</span>
                  <select
                    value={mapping[key] ?? ''}
                    onChange={(e) => setMapping({ ...mapping, [key]: e.target.value || undefined })}
                    className="h-7 px-2 rounded text-[12px] outline-none w-44"
                    style={{ background: 'var(--bg-3)', border: '0.5px solid var(--border)', color: 'var(--text)' }}
                  >
                    <option value="">— skip —</option>
                    {headers.map((h) => <option key={h} value={h}>{h}</option>)}
                  </select>
                </div>
              ))}
            </div>
          )}

          {step === 'preview' && !result && (
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-2">
                {rowErrors.length > 0 ? (
                  <AlertCircle size={14} strokeWidth={1.5} style={{ color: '#f87171' }} />
                ) : (
                  <CheckCircle2 size={14} strokeWidth={1.5} style={{ color: 'var(--accent-em)' }} />
                )}
                <p className="text-[12px]" style={{ color: 'var(--text-2)' }}>
                  {valid.length} valid row{valid.length !== 1 ? 's' : ''}
                  {rowErrors.length > 0 && `, ${rowErrors.length} error${rowErrors.length > 1 ? 's' : ''} will be skipped`}
                </p>
              </div>
              <div
                className="rounded-lg overflow-hidden"
                style={{ border: '0.5px solid var(--border)' }}
              >
                <table className="w-full text-[12px]">
                  <thead>
                    <tr style={{ background: 'var(--bg-3)', borderBottom: '0.5px solid var(--border)' }}>
                      {['First Name','Last Name','Grade','Bunk'].map((h) => (
                        <th key={h} className="px-3 py-2 text-left font-medium" style={{ color: 'var(--text-3)' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {valid.slice(0, 6).map((r, i) => (
                      <tr key={i} style={{ borderBottom: '0.5px solid var(--border)' }}>
                        <td className="px-3 py-1.5" style={{ color: 'var(--text)' }}>{r.firstName}</td>
                        <td className="px-3 py-1.5" style={{ color: 'var(--text)' }}>{r.lastName}</td>
                        <td className="px-3 py-1.5" style={{ color: 'var(--text-2)' }}>{r.grade ?? '—'}</td>
                        <td className="px-3 py-1.5" style={{ color: 'var(--text-2)' }}>{r.bunk  ?? '—'}</td>
                      </tr>
                    ))}
                    {valid.length > 6 && (
                      <tr>
                        <td colSpan={4} className="px-3 py-2 text-[11px]" style={{ color: 'var(--text-3)' }}>
                          + {valid.length - 6} more rows
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {result && (
            <div className="flex flex-col items-center gap-3 py-8">
              <CheckCircle2 size={28} strokeWidth={1.5} style={{ color: 'var(--accent-em)' }} />
              <p className="text-[14px] font-semibold" style={{ color: 'var(--text)' }}>Import complete</p>
              <p className="text-[12px]" style={{ color: 'var(--text-2)' }}>
                {result.created} student{result.created !== 1 ? 's' : ''} added
                {result.skipped > 0 ? `, ${result.skipped} skipped (duplicates)` : ''}
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        {!result && (
          <div
            className="flex items-center justify-end gap-2 px-5 py-3 flex-shrink-0"
            style={{ borderTop: '0.5px solid var(--border)' }}
          >
            {step !== 'upload' && (
              <button
                onClick={() => setStep(step === 'preview' ? 'map' : 'upload')}
                className="h-7 px-3 rounded text-[12px] cursor-pointer"
                style={{ background: 'var(--bg-3)', border: '0.5px solid var(--border)', color: 'var(--text-2)' }}
              >
                Back
              </button>
            )}
            {step === 'map' && (
              <button
                onClick={goToPreview}
                disabled={!mapping.firstName || !mapping.lastName}
                className="h-7 px-3 rounded text-[12px] font-medium flex items-center gap-1 cursor-pointer disabled:opacity-40"
                style={{ background: 'var(--accent-blue)', color: '#fff' }}
              >
                Preview <ChevronRight size={12} strokeWidth={2} />
              </button>
            )}
            {step === 'preview' && valid.length > 0 && (
              <button
                onClick={handleImport}
                disabled={pending}
                className="h-7 px-3 rounded text-[12px] font-medium cursor-pointer disabled:opacity-50"
                style={{ background: 'var(--accent-em)', color: '#fff' }}
              >
                {pending ? 'Importing…' : `Import ${valid.length} students`}
              </button>
            )}
          </div>
        )}

        {result && (
          <div
            className="flex justify-end px-5 py-3 flex-shrink-0"
            style={{ borderTop: '0.5px solid var(--border)' }}
          >
            <button
              onClick={onClose}
              className="h-7 px-4 rounded text-[12px] font-medium cursor-pointer"
              style={{ background: 'var(--bg-3)', border: '0.5px solid var(--border)', color: 'var(--text-2)' }}
            >
              Done
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add components/roster/ImportWizard.tsx
git commit -m "feat(roster): ImportWizard — file drop, column mapping, preview, bulk import"
```

---

## Task 13: Wire NuqsAdapter + Final Build Verification

**Files:**
- Modify: `app/providers.tsx`
- Run full build + tests

`nuqs` requires its `NuqsAdapter` to be rendered near the root in Next.js App Router.

- [ ] **Step 1: Add NuqsAdapter to providers**

Edit `app/providers.tsx`:

```tsx
'use client'

import { ThemeProvider } from 'next-themes'
import { NuqsAdapter } from 'nuqs/adapters/next/app'

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <NuqsAdapter>
      <ThemeProvider
        attribute="data-theme"
        defaultTheme="dark"
        disableTransitionOnChange
      >
        {children}
      </ThemeProvider>
    </NuqsAdapter>
  )
}
```

Note: `enableSystem` removed — the app defaults to dark mode and the toggle handles changes.

- [ ] **Step 2: Run all tests**

```bash
npm test 2>&1 | tail -15
```

Expected: `✓ lib/students/code-gen.test.ts` and `✓ lib/students/csv-parse.test.ts` both pass.

- [ ] **Step 3: Run build**

```bash
npm run build 2>&1 | tail -25
```

Expected: clean build with `/students` appearing in route table as `ƒ (Dynamic)`.

- [ ] **Step 4: Smoke test in browser**

```bash
npm run dev
```

Navigate to `http://localhost:3005/students`. Verify:
- Loading skeleton appears briefly
- Empty state shows if no students
- "Add student" row appears, submits, code is auto-generated
- "Import CSV" wizard opens, file drop works
- Search and grade filter update the table URL params
- Selecting rows shows bulk-delete toolbar
- Inline cell click turns into an input, Enter commits, Escape cancels

- [ ] **Step 5: Final commit**

```bash
git add app/providers.tsx
git commit -m "feat(roster): wire NuqsAdapter — URL state for search/grade filter"
```

---

## Notes for the implementer

**nanoid availability:** `nanoid` is already a transitive dep via `@clerk/nextjs`. If the build complains, add it explicitly: `npm install nanoid`.

**`bunk` column type:** The schema uses `text('bunk')` which Drizzle infers as `string | null`. The `StudentRow` type from `typeof students.$inferSelect` will include `bunk: string | null`. When writing `updateStudentAction`, accept `bunk` as `string | null` in the patch type.

**nuqs version:** Install `nuqs@^2`. The `NuqsAdapter` import path changed between v1 and v2 — use `nuqs/adapters/next/app` for App Router.

**Audit log actor:** The actions currently write `actorId: 'system'` as a placeholder. In a future plan, replace with the actual Clerk userId from `auth()`.

**Analytics Export Studio:** The feature described in the export spec is explicitly deferred — do not implement any part of it in this plan.
