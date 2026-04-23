'use client'

import { useState, useCallback, useTransition, useRef } from 'react'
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
import type { RosterOptimisticAction } from './types'

type Step = 'upload' | 'map' | 'preview'

const DB_FIELDS = [
  { key: 'firstName' as const, label: 'First Name' },
  { key: 'lastName'  as const, label: 'Last Name'  },
  { key: 'grade'     as const, label: 'Grade'       },
  { key: 'bunk'      as const, label: 'Bunk'        },
  { key: 'nameHeb'   as const, label: 'Hebrew Name' },
]

interface ImportWizardProps {
  onClose: () => void
  applyOptimistic: (action: RosterOptimisticAction) => void
}

export function ImportWizard({ onClose, applyOptimistic }: ImportWizardProps) {
  const [step, setStep]           = useState<Step>('upload')
  const [rawRows, setRawRows]     = useState<CsvRow[]>([])
  const [headers, setHeaders]     = useState<string[]>([])
  const [mapping, setMapping]     = useState<ColumnMapping>({})
  const [valid, setValid]         = useState<ValidatedStudent[]>([])
  const [rowErrors, setRowErrors] = useState<{ row: number; field: string; message: string }[]>([])
  const [result, setResult]       = useState<{ created: number; skipped: number } | null>(null)
  const [importError, setImportError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  // Fix 2: ref'd hidden file input instead of document.createElement
  const fileInputRef = useRef<HTMLInputElement>(null)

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
    setImportError(null)
    startTransition(async () => {
      try {
        applyOptimistic({
          type: 'import',
          students: valid.map((r) => ({
            id: crypto.randomUUID(),
            moisedId: '',  // placeholder — will be corrected by RSC re-render
            firstName: r.firstName,
            lastName: r.lastName,
            nameHeb: r.nameHeb ?? null,
            grade: r.grade ?? null,
            bunk: r.bunk ?? null,
            code: '????',  // placeholder
            metadata: null,
            createdAt: new Date(),
          })),
        })
        const r = await importStudentsAction(valid)
        setResult(r)
      } catch {
        setImportError('Import failed. Please try again.')
      }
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
          borderTopColor: 'var(--border-hi)',
          maxHeight: '80vh',
        }}
      >
        {/* Fix 2: hidden file input rendered in JSX, controlled via ref */}
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv"
          className="sr-only"
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) {
              handleFile(file)
              e.target.value = '' // reset so same file can be re-selected
            }
          }}
        />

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
              onClick={() => fileInputRef.current?.click()}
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
              {/* Fix 5: import error state */}
              {importError && (
                <p className="text-[12px]" style={{ color: '#f87171' }}>{importError}</p>
              )}
              <div className="rounded-lg overflow-hidden" style={{ border: '0.5px solid var(--border)' }}>
                <table className="w-full text-[12px]">
                  <thead>
                    <tr style={{ background: 'var(--bg-3)', borderBottom: '0.5px solid var(--border)' }}>
                      {['First Name', 'Last Name', 'Grade', 'Bunk'].map((h) => (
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
                {pending ? 'Importing...' : `Import ${valid.length} students`}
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
