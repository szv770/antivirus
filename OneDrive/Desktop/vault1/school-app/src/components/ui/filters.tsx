"use client";

/**
 * Filters — operator + combobox filter chips
 * Sourced from 21st.dev (MIT), token-swapped for VortMarking design system.
 *
 * Usage:
 *   const [filters, setFilters] = useState<ActiveFilter[]>([]);
 *   <Filters definitions={GRADEBOOK_FILTERS} value={filters} onChange={setFilters} />
 */

import * as React from "react";
import * as Popover from "@radix-ui/react-popover";
import * as Checkbox from "@radix-ui/react-checkbox";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, X, Check, ChevronDown, SlidersHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";

// ─── Types ────────────────────────────────────────────────────────────────────

export type FilterType = "select" | "multiselect" | "text" | "number" | "date" | "boolean";

export interface FilterDefinition {
  id: string;
  label: string;
  type: FilterType;
  options?: { label: string; value: string }[];
  icon?: React.ReactNode;
}

export type FilterOperator =
  | "is" | "is_not"
  | "contains" | "not_contains"
  | "gt" | "lt" | "gte" | "lte"
  | "before" | "after"
  | "true" | "false";

export interface ActiveFilter {
  id: string;           // matches FilterDefinition.id
  operator: FilterOperator;
  value: string | string[];
}

interface FiltersProps {
  definitions: FilterDefinition[];
  value: ActiveFilter[];
  onChange: (filters: ActiveFilter[]) => void;
  className?: string;
}

// ─── Operator options per type ────────────────────────────────────────────────

const OPERATORS: Record<FilterType, { value: FilterOperator; label: string }[]> = {
  select:      [{ value: "is", label: "is" }, { value: "is_not", label: "is not" }],
  multiselect: [{ value: "is", label: "includes" }, { value: "is_not", label: "excludes" }],
  text:        [{ value: "contains", label: "contains" }, { value: "not_contains", label: "does not contain" }, { value: "is", label: "is" }],
  number:      [{ value: "is", label: "=" }, { value: "gt", label: ">" }, { value: "lt", label: "<" }, { value: "gte", label: "≥" }, { value: "lte", label: "≤" }],
  date:        [{ value: "is", label: "on" }, { value: "before", label: "before" }, { value: "after", label: "after" }],
  boolean:     [{ value: "true", label: "is true" }, { value: "false", label: "is false" }],
};

// ─── Helper: human-readable filter summary ───────────────────────────────────

function filterSummary(def: FilterDefinition, filter: ActiveFilter): string {
  const opLabel = OPERATORS[def.type].find(o => o.value === filter.operator)?.label ?? filter.operator;
  const val = Array.isArray(filter.value) ? filter.value.join(", ") : filter.value;
  if (def.type === "boolean") return `${def.label} ${opLabel}`;
  // Resolve option labels
  if (def.options && filter.value) {
    const vals = Array.isArray(filter.value) ? filter.value : [filter.value];
    const labels = vals.map(v => def.options?.find(o => o.value === v)?.label ?? v);
    return `${def.label} ${opLabel} ${labels.join(", ")}`;
  }
  return `${def.label} ${opLabel} ${val}`;
}

// ─── Single filter chip ───────────────────────────────────────────────────────

interface FilterChipProps {
  definition: FilterDefinition;
  filter: ActiveFilter;
  onChange: (filter: ActiveFilter) => void;
  onRemove: () => void;
}

function FilterChip({ definition, filter, onChange, onRemove }: FilterChipProps) {
  const [open, setOpen] = React.useState(false);
  const [localOp, setLocalOp]   = React.useState<FilterOperator>(filter.operator);
  const [localVal, setLocalVal] = React.useState<string | string[]>(filter.value);

  function commit() {
    onChange({ ...filter, operator: localOp, value: localVal });
    setOpen(false);
  }

  function toggleMulti(v: string) {
    const arr = Array.isArray(localVal) ? localVal : localVal ? [localVal as string] : [];
    setLocalVal(arr.includes(v) ? arr.filter(x => x !== v) : [...arr, v]);
  }

  const isEmpty =
    definition.type !== "boolean" &&
    (localVal === "" || (Array.isArray(localVal) && localVal.length === 0));

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>
        <motion.button
          layout
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.9 }}
          transition={{ duration: 0.15 }}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium",
            "bg-[var(--bg-2)] border-[var(--line)] text-[var(--ink)]",
            "hover:border-[var(--accent)] hover:bg-[var(--accent-soft)]",
            "transition-colors cursor-pointer select-none",
          )}
        >
          {definition.icon && <span className="shrink-0">{definition.icon}</span>}
          <span>{filterSummary(definition, filter)}</span>
          <ChevronDown size={11} className="text-[var(--ink-3)]" />
        </motion.button>
      </Popover.Trigger>

      <Popover.Portal>
        <Popover.Content
          side="bottom" align="start" sideOffset={6}
          className={cn(
            "z-50 w-72 rounded-[var(--radius-sm)] border border-[var(--line)]",
            "bg-[var(--bg-2)] p-3 shadow-[var(--shadow)]",
            "data-[state=open]:animate-in data-[state=closed]:animate-out",
            "data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0",
            "data-[state=open]:zoom-in-95 data-[state=closed]:zoom-out-95",
          )}
        >
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-[var(--ink-3)]">
            {definition.label}
          </p>

          {/* Operator selector */}
          <div className="mb-2 flex flex-wrap gap-1">
            {OPERATORS[definition.type].map(op => (
              <button
                key={op.value}
                onClick={() => setLocalOp(op.value)}
                className={cn(
                  "rounded-full border px-2 py-0.5 text-xs transition-colors",
                  localOp === op.value
                    ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--ink)] font-semibold"
                    : "border-[var(--line)] text-[var(--ink-3)] hover:border-[var(--accent)]",
                )}
              >
                {op.label}
              </button>
            ))}
          </div>

          {/* Value input */}
          {definition.type !== "boolean" && (
            <div className="mb-3">
              {(definition.type === "select" || definition.type === "multiselect") && definition.options ? (
                <div className="max-h-44 overflow-y-auto space-y-1 rounded border border-[var(--line)] p-1">
                  {definition.options.map(opt => {
                    const arr = Array.isArray(localVal) ? localVal : localVal ? [localVal as string] : [];
                    const checked = definition.type === "multiselect"
                      ? arr.includes(opt.value)
                      : localVal === opt.value;
                    return (
                      <label
                        key={opt.value}
                        className={cn(
                          "flex cursor-pointer items-center gap-2 rounded px-2 py-1 text-sm",
                          "hover:bg-[var(--bg-3)] transition-colors",
                          checked && "bg-[var(--accent-soft)]",
                        )}
                      >
                        {definition.type === "multiselect" ? (
                          <Checkbox.Root
                            checked={checked}
                            onCheckedChange={() => toggleMulti(opt.value)}
                            className="h-4 w-4 rounded border border-[var(--line)] flex items-center justify-center data-[state=checked]:bg-[var(--accent)] data-[state=checked]:border-[var(--accent)]"
                          >
                            <Checkbox.Indicator>
                              <Check size={10} className="text-[var(--accent-ink)]" />
                            </Checkbox.Indicator>
                          </Checkbox.Root>
                        ) : (
                          <div
                            onClick={() => setLocalVal(opt.value)}
                            className={cn(
                              "h-4 w-4 rounded-full border border-[var(--line)] flex items-center justify-center",
                              checked && "border-[var(--accent)]",
                            )}
                          >
                            {checked && <div className="h-2 w-2 rounded-full bg-[var(--accent)]" />}
                          </div>
                        )}
                        <span className="text-[var(--ink)]">{opt.label}</span>
                      </label>
                    );
                  })}
                </div>
              ) : definition.type === "date" ? (
                <input
                  type="date"
                  value={localVal as string}
                  onChange={e => setLocalVal(e.target.value)}
                  className="w-full rounded-[var(--radius-sm)] border border-[var(--line)] bg-[var(--bg)] px-2 py-1.5 text-sm text-[var(--ink)] outline-none focus:border-[var(--accent)]"
                />
              ) : (
                <input
                  type={definition.type === "number" ? "number" : "text"}
                  value={localVal as string}
                  onChange={e => setLocalVal(e.target.value)}
                  placeholder={`Enter ${definition.label.toLowerCase()}…`}
                  className="w-full rounded-[var(--radius-sm)] border border-[var(--line)] bg-[var(--bg)] px-2 py-1.5 text-sm text-[var(--ink)] placeholder:text-[var(--ink-3)] outline-none focus:border-[var(--accent)]"
                />
              )}
            </div>
          )}

          <div className="flex justify-end gap-2">
            <button
              onClick={() => setOpen(false)}
              className="rounded px-3 py-1 text-xs text-[var(--ink-3)] hover:text-[var(--ink)] transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={commit}
              disabled={isEmpty}
              className={cn(
                "rounded-[var(--radius-sm)] px-3 py-1 text-xs font-medium transition-colors",
                isEmpty
                  ? "bg-[var(--bg-3)] text-[var(--ink-3)] cursor-not-allowed"
                  : "bg-[var(--accent)] text-[var(--accent-ink)] hover:opacity-90",
              )}
            >
              Apply
            </button>
          </div>
        </Popover.Content>
      </Popover.Portal>

      {/* Remove button */}
      <button
        onClick={onRemove}
        className="ml-0.5 -mr-1 rounded-full p-0.5 text-[var(--ink-3)] hover:text-[var(--absent)] transition-colors"
      >
        <X size={12} />
      </button>
    </Popover.Root>
  );
}

// ─── Add-filter popover ───────────────────────────────────────────────────────

interface AddFilterProps {
  definitions: FilterDefinition[];
  existing: string[];
  onAdd: (filterId: string) => void;
}

function AddFilterPopover({ definitions, existing, onAdd }: AddFilterProps) {
  const [open, setOpen] = React.useState(false);
  const [search, setSearch] = React.useState("");

  const available = definitions.filter(
    d => !existing.includes(d.id) && d.label.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>
        <button
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full border border-dashed px-3 py-1",
            "border-[var(--line-2)] text-[var(--ink-3)] text-xs",
            "hover:border-[var(--accent)] hover:text-[var(--ink)] hover:bg-[var(--accent-soft)]",
            "transition-colors",
          )}
        >
          <Plus size={12} />
          Add filter
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          side="bottom" align="start" sideOffset={6}
          className={cn(
            "z-50 w-56 rounded-[var(--radius-sm)] border border-[var(--line)]",
            "bg-[var(--bg-2)] shadow-[var(--shadow)]",
            "data-[state=open]:animate-in data-[state=closed]:animate-out",
            "data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0",
            "data-[state=open]:zoom-in-95 data-[state=closed]:zoom-out-95",
          )}
        >
          <div className="border-b border-[var(--line)] px-2 py-1.5">
            <input
              autoFocus
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search filters…"
              className="w-full bg-transparent text-sm text-[var(--ink)] placeholder:text-[var(--ink-3)] outline-none"
            />
          </div>
          <div className="max-h-52 overflow-y-auto p-1">
            {available.length === 0 ? (
              <p className="px-2 py-3 text-center text-xs text-[var(--ink-3)]">No more filters</p>
            ) : (
              available.map(def => (
                <button
                  key={def.id}
                  onClick={() => { onAdd(def.id); setOpen(false); setSearch(""); }}
                  className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-sm text-[var(--ink)] hover:bg-[var(--bg-3)] transition-colors text-left"
                >
                  {def.icon && <span className="shrink-0 text-[var(--ink-3)]">{def.icon}</span>}
                  {def.label}
                </button>
              ))
            )}
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export function Filters({ definitions, value, onChange, className }: FiltersProps) {
  const defMap = React.useMemo(
    () => Object.fromEntries(definitions.map(d => [d.id, d])),
    [definitions],
  );

  function addFilter(filterId: string) {
    const def = defMap[filterId];
    if (!def) return;
    const defaultOp = OPERATORS[def.type][0].value;
    const defaultVal: string | string[] = def.type === "multiselect" ? [] : "";
    onChange([...value, { id: filterId, operator: defaultOp, value: defaultVal }]);
  }

  function updateFilter(idx: number, filter: ActiveFilter) {
    const next = [...value];
    next[idx] = filter;
    onChange(next);
  }

  function removeFilter(idx: number) {
    onChange(value.filter((_, i) => i !== idx));
  }

  const activeIds = value.map(f => f.id);
  const hasFilters = value.length > 0;

  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      <div className="flex items-center gap-1 text-[var(--ink-3)]">
        <SlidersHorizontal size={14} />
        {!hasFilters && (
          <span className="text-xs">Filters</span>
        )}
      </div>

      <AnimatePresence initial={false}>
        {value.map((filter, idx) => {
          const def = defMap[filter.id];
          if (!def) return null;
          return (
            <FilterChip
              key={`${filter.id}-${idx}`}
              definition={def}
              filter={filter}
              onChange={f => updateFilter(idx, f)}
              onRemove={() => removeFilter(idx)}
            />
          );
        })}
      </AnimatePresence>

      <AddFilterPopover
        definitions={definitions}
        existing={activeIds}
        onAdd={addFilter}
      />

      {hasFilters && (
        <button
          onClick={() => onChange([])}
          className="text-xs text-[var(--ink-3)] hover:text-[var(--absent)] transition-colors"
        >
          Clear all
        </button>
      )}
    </div>
  );
}

export type { FilterDefinition as FilterDef };
