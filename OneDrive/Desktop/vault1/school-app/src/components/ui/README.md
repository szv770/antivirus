# UI Component Library — VortMarking Design System

Components live in `src/components/ui/`. All third-party components are MIT-licensed, sourced from 21st.dev and CVUI, then token-swapped to match our design system.

---

## Token Reference

### CSS Custom Properties → Tailwind Arbitrary Values

| Token | Value (light) | Tailwind class |
|---|---|---|
| `--ink` | `#1f1a14` | `text-[var(--ink)]` / `bg-[var(--ink)]` |
| `--ink-2` | `#544a3d` | `text-[var(--ink-2)]` |
| `--ink-3` | `#8a8172` | `text-[var(--ink-3)]` (muted) |
| `--bg` | `#f7f5ef` | `bg-[var(--bg)]` |
| `--bg-2` | `#ffffff` | `bg-[var(--bg-2)]` (card surface) |
| `--bg-3` | `#ece8db` | `bg-[var(--bg-3)]` (secondary surface) |
| `--line` | `#e2dcc9` | `border-[var(--line)]` |
| `--line-2` | `#d0c8b3` | `border-[var(--line-2)]` |
| `--accent` | `#e8b341` (honey) | `bg-[var(--accent)]` / `text-[var(--accent)]` |
| `--accent-soft` | `#fbedc5` | `bg-[var(--accent-soft)]` |
| `--accent-ink` | `#1f1a14` | `text-[var(--accent-ink)]` (text on accent bg) |
| `--present` | `#3fa966` | `bg-[var(--present)]` `text-[var(--present)]` |
| `--present-soft` | `#ddf3e5` | `bg-[var(--present-soft)]` |
| `--late` | `#e89440` | `bg-[var(--late)]` `text-[var(--late)]` |
| `--late-soft` | `#fbe5cc` | `bg-[var(--late-soft)]` |
| `--absent` | `#d94848` | `bg-[var(--absent)]` `text-[var(--absent)]` |
| `--absent-soft` | `#f8d8d8` | `bg-[var(--absent-soft)]` |
| `--excused` | `#4a85d4` | `bg-[var(--excused)]` `text-[var(--excused)]` |
| `--excused-soft` | `#dbe7f7` | `bg-[var(--excused-soft)]` |
| `--shadow-sm` | subtle | `shadow-[var(--shadow-sm)]` |
| `--shadow` | medium | `shadow-[var(--shadow)]` |
| `--shadow-lg` | strong | `shadow-[var(--shadow-lg)]` |
| `--radius` | `14px` | `rounded-[var(--radius)]` |
| `--radius-sm` | `8px` | `rounded-[var(--radius-sm)]` |

All tokens auto-switch in dark mode (`[data-dark="true"]`) and across the 5 accent themes (honey/indigo/emerald/crimson/slate).

### Token Swap Table (hardcoded → token)

Applied when copying components from 21st.dev / CVUI:

| Hardcoded | Replace with |
|---|---|
| `#111111` / `#11111198` / `#111111d1` | `var(--ink)` at appropriate alpha |
| `bg-green-600`, `text-green-600` | `bg-[var(--present)]`, `text-[var(--present)]` |
| `bg-green-100` | `bg-[var(--present-soft)]` |
| `bg-yellow-500`, `text-yellow-500` | `bg-[var(--late)]`, `text-[var(--late)]` |
| `bg-yellow-100` | `bg-[var(--late-soft)]` |
| `bg-red-500`, `text-red-500` | `bg-[var(--absent)]`, `text-[var(--absent)]` |
| `bg-red-100` | `bg-[var(--absent-soft)]` |
| `bg-blue-500` | `bg-[var(--excused)]` |
| `shadow-[0_0_20px_rgba(0,0,0,0.2)]` | `shadow-[var(--shadow-sm)]` (dense) / `shadow-[var(--shadow-lg)]` (hero) |
| `text-white` on semantic variant | `text-[var(--accent-ink)]` or keep `text-white` for high-contrast variants |

---

## Components

### `filters.tsx` — Filters

Operator + combobox filter chips. Replaces ad-hoc filter dropdowns across the app.

```tsx
import { Filters, type ActiveFilter, type FilterDefinition } from "@/components/ui/filters";

const DEFS: FilterDefinition[] = [
  { id: "subject", label: "Subject", type: "multiselect",
    options: [{ label: "Math", value: "math" }, { label: "English", value: "english" }] },
  { id: "status",  label: "Status",  type: "select",
    options: [{ label: "Published", value: "published" }, { label: "Draft", value: "draft" }] },
  { id: "due",     label: "Due date", type: "date" },
];

const [filters, setFilters] = useState<ActiveFilter[]>([]);
<Filters definitions={DEFS} value={filters} onChange={setFilters} />
```

**Owned by A2/A3 for integration.** Domain enums (Subject/Status/etc.) are swapped per page by the integration agents.

---

### `floating-action-menu.tsx` — FloatingActionMenu

Expandable FAB with spring-animated sub-actions. Two positioning modes.

```tsx
import { FloatingActionMenu } from "@/components/ui/floating-action-menu";

<FloatingActionMenu
  position="fixed"   // "fixed" = bottom-right, "relative" = inline
  actions={[
    { id: "new", label: "New assignment", icon: <Plus />, onClick: () => {} },
    { id: "msg", label: "Message parent", icon: <Mail />,  onClick: () => {}, color: "var(--excused)" },
  ]}
/>
```

**Pilot usage:** marketing landing page (A4). In-app quick actions: Teacher Dashboard, Gradebook.

---

### `animated-card-stack.tsx` — AnimatedCardStack

Hero-section cycling card stack. Use once — in the marketing landing page.

```tsx
import { AnimatedCardStack } from "@/components/ui/animated-card-stack";

<AnimatedCardStack
  cards={[
    { id: "att",     label: "Attendance in 30s",           content: <img src="/marketing/attendance.png" /> },
    { id: "reports", label: "Reports auto-generated",      content: <img src="/marketing/reports.png" /> },
    { id: "parents", label: "Parents stay in the loop",    content: <img src="/marketing/parent.png" /> },
  ]}
  autoAdvanceMs={4000}
/>
```

Replace placeholder content with real screenshots in `/public/marketing/`.

---

### `cvui-badge.tsx` — CvuiBadge

Animated pill badge with variants, appearances, sizes, icons, removable, loading state.

```tsx
import { CvuiBadge } from "@/components/ui/cvui-badge";

// 6 variants: primary | secondary | success | warning | error | accent
// 3 appearances: solid | outline | subtle
// 3 sizes: sm | md | lg

<CvuiBadge variant="success" appearance="solid">Published</CvuiBadge>
<CvuiBadge variant="warning" appearance="subtle" icon={<Bell size={10} />}>Grades due Fri</CvuiBadge>
<CvuiBadge variant="error"   appearance="outline" removable onRemove={fn}>Trial expiring</CvuiBadge>
<CvuiBadge variant="accent"  isLoading>Saving…</CvuiBadge>
```

Variant → token mapping: `success`→`--present`, `warning`→`--late`, `error`→`--absent`, `accent`→`--accent`, `primary`→`--ink`, `secondary`→`--bg-3`.

---

### `command-palette.tsx` — CommandPalette + CommandPaletteRoot

⌘K command palette using `cmdk`. Skeleton wired by A5.

```tsx
// In AppShell (A5 will flesh out commands):
import { CommandPaletteRoot } from "@/components/ui/command-palette";

<CommandPaletteRoot userRole={user.role} commands={[]} />

// Standalone usage:
import { CommandPalette } from "@/components/ui/command-palette";

<CommandPalette
  open={open}
  onOpenChange={setOpen}
  commands={[
    { id: "att", label: "Mark Attendance", icon: <ClipboardList />, group: "Navigate", onSelect: () => router.push("/attendance") },
  ]}
  userRole="TEACHER"
/>
```

**Disabled for** STUDENT and PARENT roles automatically. Cmd+K opens, Esc closes. Focus-trapped inside panel.

---

## Debug Page

Visit `/debug/ui` to see all components in all variants. Toggle dark mode via the sidebar ThemeControls.

**Checklist:**
- [ ] All components render in light mode
- [ ] All components render in dark mode
- [ ] No hardcoded `#111111`, `bg-green-*`, `bg-yellow-*` in any component file
- [ ] Cmd+K opens palette on the debug page
- [ ] FAB opens/closes with spring animation
- [ ] Card stack auto-advances every 3.5s and pauses on hover
