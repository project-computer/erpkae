# DESIGN.md — ERPKAE Design System

> The shared source of interface values for the web console and the mobile app.
> Read this whole file before UI work. Use values by role/token name.
> Add a missing role here and in `packages/design-tokens` in the same change.
> Do not introduce undocumented interface values.

Updated: 2026-12-25

## Direction

- **Concept:** a calm, sage-tinted ERP console for a construction company: white surfaces on soft off-white, olive-charcoal ink, sage and warm ochre as the only signals. Chosen by the user from the Rabt ERP reference (Panze Studio, Dribbble).
- **Qualities:** airy, quiet, scannable, precise.
- **Themes:** light and dark are equal citizens. `system` follows the OS. The web applies the saved theme before first paint; the mobile app follows `useColorScheme()`.
- **Avoid:** neon-on-dark, gradients/glow/glass, walls of helper text, marketing hero sections inside the tool.
- **Motion:** quick and soft: presses compress and spring back (interaction kit), pane changes fade + 4px slide, 120–260 ms, ease-out. No idle animation.
- **Signature details:** tabular figures for every number; hairline structure instead of shadows; quiet status marks (● ✓ ✕ !) instead of filled badges; a single sage signal per view.
- **Superseded direction:** deal 3bda5434 ("site stores counter", kraft paper + stamps) was replaced by the user's explicit visual request on 2026-12-19.

## Architecture

Six layers, owned in this order:

1. **Foundation** — raw palette, type, space, radius, motion, layout (`packages/design-tokens/src/*`).
2. **Semantic tokens** — intent roles for two themes (`semantic.ts`); every role exists in light and dark.
3. **Components** — web classes in `apps/web/src/shared/components/{ui,form,data-table}/styles.ts` and `apps/web/src/styles/index.css`; native in `apps/mobile/components`.
4. **Patterns** — page header, queue + detail, confirm dialog, form dialog, data table / record cards.
5. **Page templates** — overview, list, detail, create, approval.
6. **Modules** — requisitions, inventory, budget (projects/warehouse/procurement/finance next).

Rules:

1. Tokens are the single source of truth. No feature code contains a theme color.
2. Generic UI never depends on ERP business entities; business components compose generic ones.
3. Web and mobile share tokens, domain types and UX contracts, **not** UI components: DOM components are not reused in React Native.
4. Theme switching never requires changes in business modules.
5. A missing value is a system decision: add the role here and in the token package together.
6. Light and dark define the same semantic keys; contrast is machine-checked.

## Code tokens

| Platform | File | Naming |
| --- | --- | --- |
| shared | `packages/design-tokens/src/{primitives,semantic,themes,typography,spacing,motion}.ts` | `themes.light`, `themes.dark`, `palette.sage[900]` |
| web | `apps/web/src/styles/tokens.generated.css` (generated) → `apps/web/src/styles/index.css` (`@theme inline`) | `--color-ink`, `--radius-control`, utilities `bg-canvas`, `text-sub` |
| mobile | `apps/mobile/theme.ts` (`useAppTheme`), `apps/mobile/styles.ts` (`useShared`) | `C.ink`, `C.radius.control`, `C.type.body.size` |

Commands: `pnpm tokens` regenerates the web CSS; `pnpm design:check` validates theme key parity, contrast, and that the generated CSS is current.

Units: CSS px for space and layout, rem for web type (so reader font-size applies), plain numbers (dp) in React Native.

## Fonts

| Role | Family | Fallback | Weights | Loading | Notes |
| --- | --- | --- | --- | --- | --- |
| UI / text | IBM Plex Sans Thai | Tahoma, Noto Sans Thai, system-ui, sans-serif | 400, 500, 600, 700 | Google Fonts `<link>` (`display=swap`) | Thai + Latin coverage |
| Mono / numerals | IBM Plex Mono | ui-monospace, Cascadia Mono, Consolas, monospace | 400, 500, 600, 700 | Google Fonts `<link>` | tabular figures for money, qty, IDs |

No other families. Never request a weight the family does not ship (no 800/900): synthetic bold is prohibited. React Native uses the platform font until a bundled font is added.

## Type scale

Seven sizes. Line heights are unitless and generous because Thai stacks vowels and tone marks above and below the base glyphs. Never tighten a heading below 1.3.

| Role | Token | Size | Line height | Weight | Usage |
| --- | --- | --- | --- | --- | --- |
| hero figure | `--text-hero` | 38 | 1.15 | 700 | Remaining budget / big KPI |
| display | `--text-display` | 32 | 1.3 | 600 | Page title |
| h1 | `--text-h1` | 20 | 1.4 | 600 | Detail title, KPI value |
| h2 | `--text-h2` | 17 | 1.4 | 600 | Panel titles, card titles |
| body | `--text-body` | 16 | 1.55 | 400 | Main text |
| small | `--text-small` | 14 | 1.5 | 400 | Secondary text, table data |
| label | `--text-label` | 13 | 1.3 | 600 | Buttons, field labels, tabs |
| caption | `--text-caption` | 13 | 1.45 | 400 | Metadata, timestamps, status |

Nothing renders below 13px. Page titles use `text-wrap: balance`; paragraphs use `pretty`.

## Color

Primitives live in `primitives.ts` (sage neutrals, green accent, ochre warning, red destructive, blue information). Components consume **semantic roles only**.

### Semantic roles

| Role | Light | Dark | Usage |
| --- | --- | --- | --- |
| background | #F3F6F2 | #14160F | App canvas |
| foreground | #222415 | #F3F6F2 | Main text |
| surface | #FFFFFF | #1B1E15 | Panels, cards, dialogs |
| surfaceRaised | #FAFBF8 | #222415 | Inputs, selected row, sub-cards |
| surfaceMuted | #E8EDE7 | #2B2F22 | Tracks, neutral fill, active nav |
| surfaceElevated | #FFFFFF | #1B1E15 | Floating surfaces |
| border | #E2E7E0 | #343A2B | Hairlines |
| borderStrong | #8A9183 | #8A9183 | Control borders |
| mutedForeground | #6B6F63 | #A4A99A | Secondary text |
| primary | #222415 | #F3F6F2 | Primary button fill |
| primaryForeground | #FFFFFF | #222415 | Text on primary |
| accent | #758952 | #93AB68 | Progress bars, brand signal (non-text) |
| positive | #4F6B33 | #93AB68 | Sage action fill (issue stock) |
| positiveForeground | #FFFFFF | #1B1E15 | Text on positive |
| success | #4F6B33 | #B4CC8A | Success text, focus |
| successSoft | #EFF4EC | #232B1B | Issued tone, step halo |
| warning | #99642C | #DBA25C | Pending text |
| warningSoft | #FBF5EE | #2E2517 | Pending tint |
| destructive | #B9382C | #E57866 | Over-budget, rejected, errors |
| destructiveSoft | #FDF2F1 | #35201C | Danger tint / alert |
| info | #3A6B8A | #8FB8D6 | Informational messages |
| infoSoft | #EEF4F8 | #1B2730 | Info background |
| focusRing | #4F6B33 | #B4CC8A | Keyboard focus |
| overlay | rgb(20 22 15 / .45) | rgb(0 0 0 / .6) | Dialog backdrop |

One hue, one meaning. The accent stays on data and interactive elements, never on non-interactive headings.

### Business status vocabulary

| Status | Semantic meaning | Indicator in this app |
| --- | --- | --- |
| Draft | Neutral | – |
| Pending | Warning | รอจ่าย (`pending_warehouse`, ●) |
| Pending Approval | Warning | รออนุมัติ (`pending_admin`, !) |
| Approved | Success | – |
| Rejected | Destructive | ปฏิเสธ (`rejected`, ✕) |
| Processing | Information | – |
| Partially Issued | Warning | – |
| Completed | Success | จ่ายแล้ว (`approved`, ✓) |
| Cancelled | Neutral | – |

`pending_admin` uses the destructive tone instead of warning: in this app it only occurs when a requisition exceeds its task budget, so the mark must communicate a budget exception. Color is never the only indicator: every status carries a typographic mark (● ✓ ✕ !) and a text label, and the mark alone carries the tone.

### Measured contrast (WCAG 2.x formula)

Verified by `pnpm design:check`; do not round a near-threshold value.

| Pair | Light | Dark | Requirement |
| --- | ---: | ---: | --- |
| foreground / surface | 15.78 | 15.51 | 4.5 |
| foreground / background | 14.48 | 16.74 | 4.5 |
| mutedForeground / surface | 5.15 | 7.01 | 4.5 |
| mutedForeground / background | 4.73 | 7.57 | 4.5 |
| primaryForeground / primary | 15.78 | 14.48 | 4.5 |
| positiveForeground / positive | 6.03 | 6.65 | 4.5 |
| success / successSoft | 5.40 | 8.34 | 4.5 |
| warning / warningSoft | 4.60 | 6.70 | 4.5 |
| destructive / destructiveSoft | 5.22 | 5.24 | 4.5 |
| info / infoSoft | 5.19 | 7.25 | 4.5 |
| borderStrong / surface | 3.25 | 5.20 | 3 (non-text) |
| accent / surfaceMuted | 3.24 | 5.39 | 3 (non-text) |
| focusRing / background | 5.53 | 10.37 | 3 (non-text) |

## Spacing

Scale: 4, 8, 12, 16, 20, 24, 32, 40, 48, 64.

- Within a group (label/field): 4
- Between group items: 8–12
- Between groups/sections: 16–24
- Container padding: 16–20
- Page padding: 32 desktop / 16 at ≤ 768
- Screen edge margin: 24 desktop / 16 mobile

## Alignment and keylines

- Rows share centers; sets of buttons share one size.
- Queue rows: content on one keyline, quantity end-aligned with tabular numerals.
- KPI cells align on one baseline row inside the summary band, separated by hairlines.
- Every label in a form column starts on one vertical keyline; controls on a second.
- Text in buttons is centered by cap height.
- Equal intervals: siblings sit in one flex/grid container with one gap token.

## Radii

| Role | Token | Value | Usage |
| --- | --- | --- | --- |
| control | `--radius-control` | 8 | Buttons, inputs, chips, nav items |
| container | `--radius-container` | 10 | Panels, cards, tables |
| hero | `--radius-hero` | 12 | Summary band, mobile cards |
| dialog | `--radius-dialog` | 12 | Dialogs |
| pill | `--radius-pill` | 999 | Status dots, meters, meta chips |

Nested surfaces: outer radius = inner radius + padding when the inset is visible and even; past 24px of padding treat the layers as separate surfaces.

## Borders and depth

- Hairline: 1px `border` for panels, tables, tabs and dividers; 1px `border` for form controls (their boundary is the affordance).
- Elevation is flat. Only floating surfaces (dialog, toast, dropdown) get `--elev-pop`, a layered shadow tinted with the palette's darkest step. No shadow on cards, no lift on hover.
- Focus ring: 2px `focusRing` at 2px offset (interaction kit `.ui-focus`).

## Icons

- One inline SVG set (`apps/web/src/shared/components/ui/Icon.tsx`): 16×16, 1.5px stroke, round caps/joins, `currentColor`, `aria-hidden`. Outline is the default; the active nav state is carried by color and fill. Theme modes use the same set: monitor (`system`), sun (`light`), moon (`dark`).
- No icon font, no emoji, no icon tiles. Status marks remain typographic (● ✓ ✕ !) because they are part of the status vocabulary.
- Arrow affordances use → in mono. Deliberate, documented choice.

## Components

### Application shell

- Desktop (≥1024): 240px sidebar (brand, role-filtered nav, footer) + content. No topbar.
- Sidebar footer: signed-in user (name + role) with a quiet `ออก` text action on the name row; below it the icon-only theme control with a quiet `เปลี่ยนรหัสผ่าน` action; then one left-aligned meta line `● API state · ข้อมูลตัวอย่าง`. No bordered buttons in the footer, and the name row never shares space with more than one short action.
- Theme control: three 28px icon buttons in a group — monitor = ตามระบบ, sun = สว่าง, moon = มืด. Inactive icons use secondary color; the selected mode gets a `surfaceMuted` fill and foreground icon, plus `aria-pressed`. Each button carries a Thai `aria-label` and `title` (ธีมตามระบบ / ธีมสว่าง / ธีมมืด). No visible text label.
- Mobile (<1024): 52px sticky header (brand, role label, current-theme icon button that cycles ตามระบบ → สว่าง → มืด, logout) + content + 56px bottom nav (icon + label, safe-area padding). The theme button's `aria-label` names the current mode.
- Navigation only lists destinations the signed-in role may open; there is no role switcher.
- Active nav: `surfaceMuted` fill, foreground text, sage icon.

### Authentication

- The app opens on a login card (380px, hairline border, brand, username/password, demo accounts, theme control) until a session exists.
- A stored token is restored through `GET /api/auth/me`; a 401 clears it and returns to the card.
- Errors from login render inline with `role="alert"`.
- Demo accounts are listed on the card because this build has fixed credentials; they name the role, not another user's data.

### Access

Visibility is enforced by the API, then mirrored in the UI:

| Action | engineer | warehouse | office | admin |
| --- | :-: | :-: | :-: | :-: |
| Read project / requisitions / stock | ✓ | ✓ | ✓ | ✓ |
| See price and cost fields | – | – | ✓ | ✓ |
| Create requisition | ✓ | – | – | – |
| Approve / reject | – | – | – | ✓ |
| Issue stock | – | ✓ | – | – |
| Receive inventory / add material (pending price) | – | ✓ | – | – |
| Add task / create material with price / edit price | – | – | ✓ | – |
| Update progress | ✓ | – | – | – |

- Price and cost fields are omitted (rendered `–`) for engineer and warehouse; the server never sends them.
- Materials added by warehouse start as "รอตั้งราคา" (`priced: false`) and cannot be requisitioned until office sets a unit price; price edits never change existing requisition snapshots.
- A role without a page's permission does not see its nav item (inventory: warehouse/office/admin; budget: engineer/office/admin).
- The warehouse sees stock but not task budgets; engineers see task budgets but not unit prices.

### Button

| Size | Height | Horizontal padding | Type | Radius |
| --- | --- | --- | --- | --- |
| sm | 28 | 10 | label | control |
| md | 32 | 12 | label | control |
| lg | 36 | 14 | label | control |

Variants: primary (primary fill), secondary (surface + strong border), ghost (quiet), quiet-danger (tertiary destructive), danger (solid, confirmation only), positive (sage fill for issue confirmation).
States: default, hover (hover-capable pointers only), pressed (interaction kit), focus-visible, pending, disabled. On ≤768 heights rise to 44 for touch.

### Input / Select / Textarea

Height 34 (44 and 16px text on mobile, preventing iOS zoom), padding 0 10, label above in label type, 1px border, surface fill, focus ring via `.ui-field`.

Select (`apps/web/src/shared/components/ui/Select.tsx`) is a select-only combobox, never the OS-rendered `<select>` menu: a trigger with the chosen value and inline chevron (rotates 180° when open) plus a top-layer listbox popover (`popover="auto"`). The panel matches the trigger width, anchors below with a 4px gap and flips above when space is short; surfaceElevated fill, hairline border, container radius, 4px padding, `--elev-pop` shadow, 240px max height. Options are 34px min height (44 on mobile) with control radius; active uses surfaceMuted; selected carries a sage check mark and 600 weight. Keyboard: Enter/Space/ArrowDown opens; arrows, Home/End move; Enter/Space selects; Esc closes only the listbox; Tab closes; typeahead jumps.

### Status indicator

Inline-flex, 13px/600 label, 5px gap, 9px typographic mark. The mark carries the tone (warm/danger/success/neutral/info); the label stays foreground.

### Tabs

Horizontal tab row on a hairline, 36px tall, 13px/600 labels, count in mono. Active = foreground label + 2px foreground underline.

### Meter

4px track (`surfaceMuted`) with a `accent` fill; 3px in dense contexts. Over budget switches the fill to `destructive`. Always labeled with the adjacent percentage.

### Summary band

One surface per page lead: 12px radius, hairline border, 24px padding (20 on mobile). The lead figure (hero type, mono) and its meter sit on one side; the meter carries its percentage on an adjacent label row unless the lead figure already is that percentage. Up to three supporting figures sit on the other side, separated by vertical hairlines in one row at ≥1100; below that they flow into a responsive grid under a top hairline. A figure never repeats inside the band.

### Panel

Surface container: `surface` fill, 1px hairline border, 10px radius. Header 20px top / 8px bottom with 24px inline padding and no rule beneath; body 24px inline / 24px bottom. Table panels and record-card lists align their first content column on the same 24px keyline as the header. Lists use hairline separators between rows only. Sub-sections inside a panel use spacing and one hairline, never a nested card.

### Queue row

Full-width button, 14px 24px padding, hairline separator. Two lines: item name with its value at the trailing edge (roles that see price); task name and quantity with the status indicator at the trailing edge. Selected = `surfaceRaised` + 2px sage inset rail. Hover only on hover-capable pointers. Submission time lives in the detail pane, not the queue row.

### Workflow stepper

Three steps (ยื่นใบเบิก → อนุมัติ → จ่ายของ): 17px dots on a 1px connector. Done = filled sage with ✓, current = ring + ●, failed = filled destructive with ✕, future = numeral. Text labels always present.

### Dialog

Native `<dialog>` (focus trap, Esc, top layer) + `.modal-card`, 12px radius, 460px max, `overscroll-behavior: contain`, layered shadow. Confirm dialogs state the material, quantity, value, and the **consequences** (stock after issue, budget after issue); form dialogs are full-screen sheets at ≤768. Errors from the action render inside the dialog, not behind it.

### Toast

Transient confirmation after a mutation ("อนุมัติใบเบิกแล้ว", "จ่ายของแล้ว · ตัดสต็อกและต้นทุนโครงการอัปเดต"). Auto-dismiss 4.2s, `aria-live="polite"`, mark + text.

### Data table

Header in label type (muted, 500), 10px vertical cell padding (12px in body rows), hairline rows, numeric columns right-aligned with tabular numerals. First and last columns inset 24px so table edges share the panel-header keyline. Below 768 the same records render as stacked record cards (24px side padding), never a squeezed table.

### Empty / loading / error

- Loading: skeletons that mirror the layout (queue lines, table lines), never a spinner-only page.
- Empty: a short left-aligned title in secondary text, optional one-line caption, no illustration; it sits in the panel body like a first row.
- Error: inline alert with mark, message and a retry action; a failed load is never shown as an empty list.

## Patterns

- **Overview:** page header → summary band (one lead figure, meter, up to three supporting facts) → pending actions + low stock → recent records.
- **List:** page header with the primary action → queue panel (header with search, status tabs on one hairline) → queue → detail pane. 380px queue + flexible detail on desktop; one column below 1100; on mobile the selected record becomes a full screen with a back action.
- **Detail:** identity + status → workflow steps → metadata grid → role actions → context facts (stock, task budget) below one hairline in two columns, never nested cards. A role with no action on a record gets no placeholder sentence.
- **Create:** dialog (full-screen on mobile) with grouped fields, live cost preview, over-budget and stock warnings, then submit.
- **Approval:** confirm dialog with financial impact and explicit next state.

## Layout

- Breakpoints: 768, 1024, 1100 (480 is the small-phone target). Content max width 1400.
- Shell: sidebar 240 (collapsed variant 64 documented), mobile header 52, page padding 32/16.
- Below 1024: sidebar becomes bottom navigation (4 destinations), page bottom padding 88.
- Split view: queue 380 + flexible detail; collapses to one column below 1100.
- Summary band: one row at ≥1100; stacked below with supporting facts in a responsive grid.

## Motion

| Role | Token | Value |
| --- | --- | --- |
| press | `--motion-press-down` | 80ms down / 520ms spring return |
| hover | `--motion-hover` | 200ms |
| focus | `--motion-focus` | 160ms |
| state | `--motion-state` | 260ms |
| enter | `--motion-enter` | 180ms |
| standard | `--motion-ease-standard` | cubic-bezier(0.2, 0, 0, 1) |

Kit: `interaction-kit.css` + `interaction-kit.js` vendored in `apps/web/src/shared/lib/`, tokens mapped in `apps/web/src/styles/index.css`.
Press: compress (≈4px perimeter), bloom from the touch point, spring release. Detail pane: 180ms fade + 4px slide. Toast: 220ms rise. Dialog: origin-aware pop. Reduced motion: crossfade/instant only; feedback (color, opacity) is kept.

## Voice and copy

- Tone: ตรงไปตรงมาแบบหน้างาน ใช้คำสั้น (ใบเบิก, ตัดสต็อก, อนุมัติ, หมวดงาน).
- Zero helper text: titles + key metric + action only. Buttons name actions.
- Status labels are one word where possible: เกินงบ / รอจ่าย / จ่ายแล้ว / ปฏิเสธ.
- Numbers: Thai locale grouping with ฿ prefix; negative money reads `-฿3,000`; quantities and day counts keep their unit on a non-breaking space.
- Loading copy ends with `…`; no `...`.
- Avoid: page narration, label paraphrases, marketing claims, emoji.

## Accessibility

- Keyboard: every control is a button/select/input or has a role; the focus-visible ring is never removed.
- Skip link to `#main`; the sticky mobile header never covers a focused element (scroll margin).
- Dialogs use the native `<dialog>` element; Esc closes and focus returns to the trigger.
- State never relies on color: status carries marks and text; selected rows also carry an inset rail.
- Touch targets: primary actions ≥44 on mobile, bottom nav 56; compact tabs and chips ≥36.
- Thai and English text survive 200% text scaling and long labels; tables switch to cards instead of squeezing.
- `prefers-reduced-motion` keeps feedback but drops travel.
- Hover styles only apply under `@media (hover: hover)`.

## Prohibited in this project

- AI gradients, glow, glass, neon-on-black, hero metrics stacked as marketing, icon tiles, emoji icons, eyebrows/tracked-caps labels above headings.
- Long explanatory paragraphs inside cards.
- Nested cards inside a panel for sub-sections; use a hairline and spacing instead.
- Unmarked demo data presented as real: seed project/items are sample content, noted in README and marked `data-sample` in code.
- Synthetic bold (weights above 700), shadows on non-floating surfaces, raw hex in feature code, a status conveyed only by color.
