'use client'

import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  flexRender,
  createColumnHelper,
  functionalUpdate,
  type SortingState,
  type RowSelectionState,
} from '@tanstack/react-table'
import { useState, useCallback, useMemo } from 'react'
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
    async (id: string, patch: Parameters<typeof updateStudentAction>[1]) => {
      await updateStudentAction(id, patch)
    },
    [],
  )

  const columns = useMemo(() => [
    col.display({
      id: 'select',
      size: 32,
      header: ({ table }) => (
        <input
          type="checkbox"
          checked={table.getIsAllRowsSelected()}
          ref={(el) => { if (el) el.indeterminate = table.getIsSomeRowsSelected() }}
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
      enableSorting: false,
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
          value={info.getValue() ?? ''}
          onCommit={(v) => handleUpdate(info.row.original.id, { bunk: v || null })}
          className="text-[13px]"
        />
      ),
    }),
  ], [handleUpdate])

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
    onRowSelectionChange: (updater) =>
      onRowSelectionChange(functionalUpdate(updater, rowSelection)),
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
                    onClick={header.column.getCanSort() ? header.column.getToggleSortingHandler() : undefined}
                  >
                    <span className="inline-flex items-center gap-1">
                      {flexRender(header.column.columnDef.header, header.getContext())}
                      {header.column.getCanSort() && (
                        sorted === 'asc'  ? <ChevronUp  size={11} strokeWidth={1.5} /> :
                        sorted === 'desc' ? <ChevronDown size={11} strokeWidth={1.5} /> :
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
