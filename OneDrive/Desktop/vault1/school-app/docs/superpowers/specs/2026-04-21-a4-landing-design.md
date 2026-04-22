# A4 Landing Page — Design Spec
**Date:** 2026-04-21  
**Agent:** A4 (Landing Page)  
**Branch:** `polish/a4-landing` → merge into `polish/main`  
**Status:** Approved

---

## Scope

A4 owns only:
- `src/app/page.tsx` — replaces current redirect with the full landing page
- `src/app/landing/` — **deleted** (content moved to `/`)
- `public/marketing/` — placeholder `.txt` asset files

A4 does **not** touch: `/signin`, any portal, the component library, or any file outside the above paths.

---

## Routing

| URL | Behavior |
|-----|----------|
| `/` | Landing page (this spec) |
| `/signin` | Existing login page — untouched |
| `/landing` | Route deleted |

`src/app/page.tsx` currently contains `redirect("/landing")`. It will be replaced with the full landing page component. `src/app/landing/page.tsx` and its directory will be deleted.

**Rationale:** cleaner URLs, one less redirect hop, better SEO. Approved by user 2026-04-21.

---

## File Structure

```
src/app/
  page.tsx                        ← landing page entry (server component shell)
  landing/                        ← DELETED

src/app/_landing/                 ← co-located section components (underscore = private to route)
  AnnouncementBar.tsx
  Nav.tsx
  Hero.tsx
  Features.tsx
  Pricing.tsx
  Testimonials.tsx
  LandingFooter.tsx
  LandingFAB.tsx

public/marketing/
  shot-attendance.txt             ← asset request placeholder
  shot-report-card.txt
  shot-parent.txt
```

Each section component is a `"use client"` component. `page.tsx` is a server component that assembles them. This keeps each file under ~150 lines and gives A6 clean diffs to review.

---

## Design Tokens Used

All values use CSS custom properties — no hardcoded hex in new code.

| Purpose | Token |
|---------|-------|
| Page background | `var(--bg)` — #f7f5ef warm off-white |
| Primary text | `var(--ink)` — #1f1a14 |
| Secondary text | `var(--ink-2)`, `var(--ink-3)` |
| Accent / CTA | `var(--accent)` — #e8b341 honey |
| Accent text on accent bg | `var(--accent-ink)` |
| Subtle accent fill | `var(--accent-soft)` |
| Borders | `var(--line)` |
| Card background | `var(--bg-2)` |
| Serif font | `var(--serif)` — Fraunces |
| Sans font | `var(--sans)` — Inter |
| Hebrew font | `var(--heb)` — Frank Ruhl Libre |
| Shadows | `var(--shadow-sm)`, `var(--shadow)`, `var(--shadow-lg)` |
| Border radius | `var(--radius)` — 14px |

Dark mode: all tokens flip automatically via `[data-dark="true"]` in globals.css. No additional dark-mode CSS required in landing code.

---

## Components Used

All three imported from `src/components/ui/` — already installed and token-swapped by A1.

| Component | Import | Used in |
|-----------|--------|---------|
| `CvuiBadge` | `@/components/ui/cvui-badge` | AnnouncementBar, Pricing "Most popular" label |
| `AnimatedCardStack` | `@/components/ui/animated-card-stack` | Hero right column |
| `FloatingActionMenu` | `@/components/ui/floating-action-menu` | LandingFAB |

---

## Animation Policy

- **Framer-motion permitted**: only inside `AnimatedCardStack` (card cycling), `FloatingActionMenu` (expand/collapse), and `CvuiBadge` (mount entrance). All three are baked into the component internals.
- **No additional framer-motion** on any other element. Transitions use CSS `transition` only.
- **No CSS animations** on layout elements (no scroll-triggered entrance effects, no staggered fade-ins on sections).

---

## Sections (in scroll order)

### 1. Announcement Bar — `AnnouncementBar.tsx`

- Full-width strip, `bg-[var(--accent-soft)]`, `border-b border-[var(--line)]`
- Centered content: `CvuiBadge variant="accent" appearance="subtle"` containing "New: Hebrew calendar support ✡︎"
- Dismiss button: `X` icon (lucide, 14px), right-aligned absolute. On click, sets `dismissed` state → `hidden`
- No framer-motion on dismiss — just conditional render
- Height: `py-2.5 px-4`, text `text-xs`

### 2. Nav — `Nav.tsx`

- `position: sticky; top: 0; z-index: 50`
- `backdrop-filter: blur(12px)` + `bg-[var(--bg)]/90`
- `border-b border-[var(--line)]`
- Max-width `1200px`, centered, `px-6 py-3`
- **Left**: wordmark — square serif logo tile (same pattern as login: 36px, `bg-[var(--ink)] text-[var(--bg)]`, "V" letter, Fraunces italic) + "VortMarking" text
- **Right**: anchor links "Features" → `#features`, "Pricing" → `#pricing` (Inter 13px, `text-[var(--ink-2)]`, hover `text-[var(--ink)]`); then **Sign in** button (`btn btn-secondary` outline style, `border border-[var(--line)]`)
- Mobile: anchor links hidden below `md`; Sign in button stays visible

### 3. Hero — `Hero.tsx`

- `pt-24 pb-20 px-6`, max-width `1200px`, centered
- Two-column grid at `lg:grid-cols-[1fr_480px]`; single column below `lg` (copy first, stack second)
- **Left column**:
  - Fraunces 52px headline (lineHeight 1.05, weight 500):  
    `Attendance, <em style={{color: "var(--accent)"}}>quickly.</em>`  
    `Grades, <em>cleanly.</em>`  
    `Schools, <em>together.</em>`
  - Sub-line: "One login, six roles. A class of 40, marked in 30 seconds." — Inter 15px, `ink-2`, `mt-6 max-w-[400px]`
  - CTA row `mt-8 flex gap-3 flex-wrap`: primary `btn btn-primary btn-lg` "Sign in" (links to `/signin`); ghost `btn btn-ghost btn-lg` "Book demo" (links to `#pricing` for now, comment `// TODO: wire to Calendly or demo-request form`)
  - Social-proof row `mt-8 flex gap-6 num`: three stats matching login page: 1,284 / 312k / 99.98% uptime — same markup pattern as login's stat row
- **Right column** (stacks below copy on `< lg`; 2-column layout at `lg` and above — card stack is always visible, never hidden):
  - `AnimatedCardStack` height `440px`, `autoAdvanceMs={4000}`, 3 cards:
    - Card 1: gray placeholder div + label "Attendance view" + comment `// TODO: /public/marketing/shot-attendance.png at 1280×960`
    - Card 2: label "Report card"
    - Card 3: label "Parent portal"
  - Comment block: `// TODO: replace placeholders with real captures — marketing owes us 3 screenshots at 1280×960`

### 4. Features Strip — `Features.tsx`

- `id="features"`, `py-20 border-t border-[var(--line)]`
- Max-width `1200px`, centered, `px-6`
- Three-column grid `lg:grid-cols-3`, gap `gap-12`; below `lg` stacks to single column
- Each feature: **no card chrome, no background color, no border**
  - Lucide icon (20px, `text-[var(--ink-3)]`) — icon choices: `Timer`, `FileText`, `Users`
  - Fraunces 20px heading (weight 500)
  - Inter 13px body copy (2–3 lines, `ink-2`)
  - One stat line: Inter 11px uppercase, `ink-3`, letter-spacing

Feature copy:
1. **"Mark a class of 40 in 30 seconds"** — icon `Timer` — "Swipe through the roster, tap once per student. Saved the second you tap. Works offline." — stat "30 seconds average"
2. **"Report cards auto-generated"** — icon `FileText` — "Pull grades from the gradebook. Customize comments. Publish to parents in one click." — stat "Zero manual formatting"
3. **"Parents stay looped in"** — icon `Users` — "Absences, grades, and messages in one parent feed. No app install required." — stat "Real-time delivery"

### 5. Pricing — `Pricing.tsx`

- `id="pricing"`, `py-20 border-t border-[var(--line)]`
- Max-width `1200px`, centered, `px-6`
- Section heading: "Simple pricing" — Fraunces 32px, centered
- Sub-line: "Start free. Scale when you're ready." — Inter 14px, `ink-2`, centered, `mt-2 mb-12`
- Three-column grid `lg:grid-cols-3`, gap `gap-6`; stacks on mobile
- Each tier: `.card` with `p-6`

| Tier | Price | Description | CTA |
|------|-------|-------------|-----|
| Starter | $0 / forever | Single class, up to 40 students | "Get started" ghost |
| School | $X / mo | Unlimited classes, 1 building, all roles | "Start free trial" primary accent |
| District | Custom | Multi-school, SSO, custom domain, dedicated support | "Contact sales" ghost |

- School tier: `border-[var(--accent)]` ring, `CvuiBadge variant="accent" appearance="subtle" size="sm"` "Most popular" above the tier name
- Comment: `// TODO: real pricing from sales — placeholder $ values`

### 6. Testimonials — `Testimonials.tsx`

- `py-20 border-t border-[var(--line)]`
- Max-width `1200px`, centered, `px-6`
- Two-column grid `lg:grid-cols-2 gap-10`; stacks on mobile
- Each quote:
  - Opening quotation mark in Fraunces 48px `text-[var(--accent)]`, `leading-none`
  - Quote body: Fraunces italic 18px, `ink`, `max-w-[380px]`
  - Attribution: Inter 13px, `ink-3`, `mt-4` — "— Rabbi X, Mesivta Y"
- Comment: `// TODO: real quotes from pilot schools`

### 7. Footer — `LandingFooter.tsx`

- `id="footer"` (required — FAB "Contact" action scrolls to this anchor)
- `py-10 border-t border-[var(--line)]`
- Max-width `1200px`, centered, `px-6`
- Single row on desktop, stacks on mobile
- Left: `© 2026 VortMarking` · Privacy · Terms · Status · Contact · Sign in (all Inter 12px, `ink-3`, gap `gap-5`)
- Right: `<span className="heb" dir="rtl">© תשפ"ו</span>` Inter 12px `ink-3`

### 8. FAB — `LandingFAB.tsx`

- Wraps `FloatingActionMenu position="fixed"`
- Wrapper: `hidden sm:block` — invisible below `sm` breakpoint
- Trigger icon: lucide `Menu` (22px)
- 4 actions (rendered bottom-to-top as FAB expands upward):
  1. **Sign in** — lucide `LogIn` — `() => router.push("/signin")`
  2. **Book demo** — lucide `Calendar` — `() => document.getElementById("pricing")?.scrollIntoView({behavior: "smooth"})`
  3. **Contact** — lucide `Mail` — `() => document.getElementById("footer")?.scrollIntoView({behavior: "smooth"})`
  4. **Pricing** — lucide `Tag` — `() => document.getElementById("pricing")?.scrollIntoView({behavior: "smooth"})`
- Uses `useRouter` from `next/navigation`

---

## Public Marketing Asset Placeholders

Three `.txt` files in `public/marketing/`:

```
shot-attendance.txt  — "1280×960 screenshot of attendance swipe view"
shot-report-card.txt — "1280×960 screenshot of a published report card"
shot-parent.txt      — "1280×960 screenshot of parent home with grades list"
```

Hero card stack renders a placeholder `<div>` with `bg-[var(--bg-3)] border border-[var(--line)]` and the filename visible as text. When real screenshots arrive, swap the `<div>` for `<Image src="..." />` — one-line change per card.

---

## Constraints Checklist

- [ ] No framer-motion outside the three baked-in components
- [ ] No hardcoded hex — all `var(--*)` tokens
- [ ] No gradient backgrounds
- [ ] No SVG stick-figure illustrations
- [ ] No emoji as primary iconography (lucide icons only; ✡︎ in badge copy is text, not icon)
- [ ] No colored-left-border containers
- [ ] Sign in prominent in nav AND hero above the fold
- [ ] FAB hidden below `sm` breakpoint
- [ ] Responsive 375px → 1920px
- [ ] Dark mode via token inheritance (no extra dark-mode classes needed)
- [ ] `pnpm build` clean
- [ ] No console warnings

---

## Known Flags for PO / A6

1. **Brand name mismatch**: login page uses "Shimush" / "School OS"; landing uses "VortMarking". A6 should reconcile — either update the login page wordmark or confirm two-brand strategy.
2. **Book demo**: currently links to `#pricing`. Wire to real Calendly / demo-request form when available.
3. **Pricing numbers**: placeholder `$X/mo` — sales team to supply.
4. **Testimonials**: placeholder attribution — pilot schools to supply.
5. **Screenshots**: 3 marketing captures at 1280×960 needed from marketing team.
