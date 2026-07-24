# FulfillOps Design System

## 0. Research Log

- Embedded refs: shortlisted Sentry, PostHog, and Airtable; picked the operational taste rules plus Sentry because a dense debugging fixture needs clear state contrast and a distinctive command-center surface.
- Lazyweb: 2 queries, 4 screens viewed (Faire orders, Eventbrite orders, Databricks catalog, Geckoboard operations); retained a fixed navigation rail, a dominant table, filters directly above results, and an adjacent detail surface.
- UI/UX database: queried an ecommerce operations dashboard and Vue data-table guidance; retained semantic controls, visible focus, route state preservation, and high-density but scannable status treatment.
- Imagen drafts: `call_cYxwcwVNg8Sc8BtWgy1M9h9D.png` and `call_jGxvJpq28Yod02C0oAKLdFuX.png`; picked the dark command-center draft as the composition contract because selection and stale-state failures remain visually obvious.

## 1. Atmosphere & Identity

FulfillOps is a calm night-shift command center for order operators. It feels dense, precise, and trustworthy rather than decorative. The signature is a lime selection rail moving through warm purple-black data surfaces, making the current filter, selected rows, and pending mutation easy to compare.

- Design read: an internal ecommerce operations console for expert staff with a restrained, data-dense language.
- Dials: `DESIGN_VARIANCE 3`, `MOTION_INTENSITY 2`, `VISUAL_DENSITY 8`.
- Primary persona: an experienced operations specialist using keyboard and mouse on a wide desktop.
- Secondary persona: an on-call engineer reproducing state bugs at tablet width or 200% zoom.

## 2. Color

| Role | Token | Value | Usage |
|---|---|---|---|
| Canvas | `--surface-canvas` | `#100c19` | Application background |
| Navigation | `--surface-nav` | `#171121` | Fixed navigation rail |
| Primary surface | `--surface-primary` | `#1e172b` | Main table and filters |
| Elevated surface | `--surface-elevated` | `#282037` | Drawer, dialogs, selected toolbar |
| Active surface | `--surface-active` | `#302642` | Selected rows and active navigation |
| Border default | `--border-default` | `#423653` | Structural dividers |
| Border strong | `--border-strong` | `#655477` | Focused or elevated boundaries |
| Text primary | `--text-primary` | `#f6f3fa` | Primary text |
| Text secondary | `--text-secondary` | `#bcb2c9` | Metadata |
| Text muted | `--text-muted` | `#8e829d` | Disabled and secondary labels |
| Accent primary | `--accent-primary` | `#c4ec64` | Selection, primary action, focus |
| Accent strong | `--accent-strong` | `#a7d63d` | Hover and active accent |
| Accent text | `--accent-text` | `#182009` | Text on accent |
| Status success | `--status-success` | `#6fd6a1` | Paid and completed |
| Status warning | `--status-warning` | `#f1bf69` | Preparing and delayed |
| Status error | `--status-error` | `#f08080` | Cancelled and failed |
| Status info | `--status-info` | `#79b8ef` | Shipping and informational |
| Scrim | `--surface-scrim` | `rgb(6 4 10 / 68%)` | Drawer backdrop on narrow screens |

Color is never the only state indicator. Every status includes text. The lime accent is reserved for focus, selection, and the single primary action.

## 3. Typography

- Primary: `"Pretendard Variable", "Noto Sans KR", "Segoe UI", sans-serif`
- Mono: `"IBM Plex Mono", "Cascadia Code", monospace`
- Numbers use tabular figures.

| Level | Size | Weight | Line height | Usage |
|---|---:|---:|---:|---|
| Page title | `1.75rem` | 700 | 1.25 | Screen title |
| Section title | `1.125rem` | 650 | 1.35 | Drawer and table titles |
| Body | `0.9375rem` | 450 | 1.5 | Default UI text |
| Body small | `0.8125rem` | 450 | 1.45 | Table and metadata |
| Label | `0.75rem` | 650 | 1.35 | Form labels and navigation groups |
| Data | `0.8125rem` | 500 | 1.4 | IDs, money, timestamps |

## 4. Spacing & Layout

Base unit is 4px. Tokens are `--space-1` 4px, `--space-2` 8px, `--space-3` 12px, `--space-4` 16px, `--space-5` 20px, `--space-6` 24px, `--space-8` 32px, and `--space-10` 40px.

- Desktop shell: `--side-nav-inline-size` (`14rem`) plus `minmax(0, 1fr)`, with the
  main pane owning page-level vertical scroll.
- Desktop detail mode: main content plus a `24rem` drawer.
- Main content maximum width: none; operational tables use available space.
- Table minimum readable width: 58rem inside a named horizontal scroll region.
- Standard and wide table panel height: `min(30rem, 52dvb)`; its row region owns vertical
  scroll while the panel heading and column headers remain visible.
- Breakpoints: compact below 720px, standard 720-1199px, wide at 1200px and above.
- At 375px, navigation becomes a top bar, filters stack, the table becomes order cards, and the detail drawer becomes a full-screen dialog.
- Z-index scale: base 0, sticky 20, scrim 40, drawer 50, toast 60.

## 5. Components

### AppShell
- Structure: fixed navigation and a `minmax(0, 1fr)` scroll body.
- States: navigation active, collapsed, compact.
- Accessibility: skip link precedes navigation; current route uses `aria-current`.
- Layout: fixed-sidenav-shell. The main pane owns page-level vertical scroll; DataTable is
  the named nested scroll region on standard and wide screens.

### FilterControl
- Structure: visible label, native input or select, helper/state text when needed.
- States: default, hover, focus-visible, disabled, active filter.
- Accessibility: explicit label association and minimum 44px touch height on compact screens.
- Motion: color and opacity only, 140ms.

### DataTable
- Structure: semantic table, checkbox column, sortable headers, data rows, pagination.
- States: loading skeleton, populated, empty, error, selected row, keyboard focus.
- Accessibility: caption, scoped headers, `aria-sort`, row-selection labels, status text.
- Layout: horizontal and vertical row scroll owner on standard/wide widths; the panel heading
  and column headers remain fixed. Compact width uses order cards in the main document flow
  without a nested scrollbar.

### StatusBadge
- Structure: text inside a compact semantic label.
- Variants: paid, preparing, shipping, completed, cancelled.
- Accessibility: never color-only; all labels remain readable at 200% zoom.
- Motion: none.

### BulkActionBar
- Structure: selection summary, target status select, primary mutation button.
- States: hidden, ready, pending, success, error.
- Accessibility: live selection count, disabled pending action, error recovery message.
- Layout: fixed to the visible main-pane bottom as soon as a row is selected. The selected
  page reserves `--bulk-action-reserve` (standard: `--bulk-action-reserve-standard`,
  compact: `--bulk-action-reserve-compact`) so the bar does not cover pagination or the
  final card. Standard and compact widths stack the summary above the controls.

### DetailDrawer
- Structure: dialog heading, close button, order summary, timeline.
- States: closed, opening, open, closing.
- Accessibility: dialog semantics, focus entry, Escape close, focus return.
- Motion: transform and opacity, 220ms; instant under reduced motion.
- Layout: adjacent pane on wide screens, overlay on standard, full-screen on compact.

### Toast
- Structure: live message and optional dismissal.
- States: success and error.
- Accessibility: `aria-live="polite"` and no focus theft.
- Motion: transform and opacity, 180ms.

## 6. Motion & Interaction

- Micro feedback: 120-160ms ease-out.
- Drawer: 220ms cubic-bezier(0.16, 1, 0.3, 1).
- Active press uses `transform: translateY(1px)`.
- No decorative animation. Skeleton motion communicates loading; drawer motion communicates hierarchy.
- `prefers-reduced-motion: reduce` disables skeleton shimmer and makes transitions instant.

## 7. Depth & Surface

The strategy is mixed tonal shift and restrained borders.

- Main surfaces are separated by tonal changes.
- Borders define tables, inputs, and overlays.
- Only drawers and menus use a purple-tinted shadow: `0 20px 60px rgb(5 3 9 / 45%)`.
- No glow, glass, or blur is used.
- Radius system: inputs and buttons 8px, panels 12px, badges 6px.

## 8. Accessibility Constraints & Accepted Debt

### Constraints

- WCAG 2.2 AA target.
- Body text contrast at least 4.5:1; focus and non-text UI at least 3:1.
- Full keyboard operation for filters, selection, pagination, bulk actions, and drawer.
- Minimum touch target 44px in compact mode.
- Visible focus is lime with a 2px offset ring.
- At 200% zoom, filters and actions wrap without hiding the primary task.
- Reduced motion is respected.

### Accepted Debt

| Item | Location | Why accepted | Owner / Exit |
|---|---|---|---|
| The benchmark intentionally contains state-consistency defects | Orders workflow | Required evaluation fixture; visual and accessibility foundations remain usable | Candidate model fixes the workflow defects |
