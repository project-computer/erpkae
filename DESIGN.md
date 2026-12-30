# DESIGN.md — ERPKAE Design System

> The shared source of interface values for the web console and the mobile app.
> Read this whole file before UI work. Use values by role/token name.
> Add a missing role here and in `packages/design-tokens` in the same change.
> Do not introduce undocumented interface values.

Updated: 2026-12-30

## Direction

- **Concept:** a warm ink-and-paper operations console for a construction company. White hairline cards on a warm stone canvas, near-black ink for action and wayfinding, soft stone tints for selected navigation, with green (stock / success), amber (warning) and red (destructive) reserved for status. Gold and rust appear only in brand illustration (`brand/README.md`), never as UI chrome. Layout follows the groundwork-inspired console shape: sidebar + topbar breadcrumbs + mobile drawer, crisp radii, segmented controls, status pills and dashed empty states.
- **Qualities:** dense but calm, scannable, precise, tool-like, quietly warm.
- **Themes:** light and dark are equal citizens. `system` follows the OS. The web applies the saved theme before first paint; the mobile app follows `useColorScheme()`. In ink-and-paper the palettes invert: light uses ink solids on paper, dark uses warm off-white solids on near-black.
- **Avoid:** blue as a brand/action colour, neon-on-dark, gradients/glow/glass, walls of helper text, marketing hero sections inside the tool, decoration that is not data.
- **Motion:** quick and soft: presses compress and spring back (interaction kit), pane changes fade + 4px slide, 120–260 ms, ease-out. No idle animation.
- **Signature details:** tabular figures for every number; hairline structure instead of shadows; quiet status marks (● ✓ ✕ !) with typographic tone; segmented filters; one ink action per view and status hues kept distinct from the ink accent.
- **Brand:** the app icon is the beaver-constructor face (hard hat, ink background, gold/orange/cream) and the full-body beaver constructor is the saved mascot. Sources, previews and concepts live in `brand/`; runtime assets live in `apps/mobile/assets/` and `apps/web/public/`.
- **Superseded directions:** the Rabt/sage console (2026-12-19) and the deal 3bda5434 site-stores counter (2026-12-19) were replaced on 2026-12-29 by the groundwork-inspired blue system, which was in turn replaced on 2026-12-30 by ink-and-paper at the user's request (no blue primary).

## Architecture

Six layers, owned in this order:

1. **Foundation** — raw palette, type, space, radius, motion, layout (`packages/design-tokens/src/*`).
2. **Semantic tokens** — intent roles for two themes (`semantic.ts`); every role exists in light and dark.
3. **Components** — web classes in `apps/web/src/shared/components/{ui,form,data-table}/styles.ts` and `apps/web/src/styles/index.css`; native in `apps/mobile/components` and `apps/mobile/styles.ts`.
4. **Patterns** — page header, queue + detail, confirm dialog, form dialog, data table / record cards, segmented filter.
5. **Page templates** — overview, list, detail, create, approval.
6. **Modules** — requisitions, inventory, budget (projects/warehouse/procurement/finance next), users.

Rules:

1. Tokens are the single source of truth. No feature code contains a theme colour.
2. Generic UI never depends on ERP business entities; business components compose generic ones.
3. Web and mobile share tokens, domain types and UX contracts, **not** UI components: DOM components are not reused in React Native.
4. Theme switching never requires changes in business modules.
5. A missing value is a system decision: add the role here and in the token package together.
6. Light and dark define the same semantic keys; contrast is machine-checked.

## Code tokens

| Platform | File | Naming |
| --- | --- | --- |
| shared | `packages/design-tokens/src/{primitives,semantic,themes,typography,spacing,motion}.ts` | `themes.light`, `themes.dark`, `palette.stone[900]`, `palette.ink[700]` |
| web | `apps/web/src/styles/tokens.generated.css` (generated) → `apps/web/src/styles/index.css` (`@theme inline`) | `--color-ink`, `--radius-control`, utilities `bg-canvas`, `text-sub` |
| mobile | `apps/mobile/theme.ts` (`useAppTheme`), `apps/mobile/styles.ts` (`useShared`) | `C.ink`, `C.radius.control`, `C.type.body.size` |

Commands: `pnpm tokens` regenerates the web CSS; `pnpm design:check` validates theme key parity, contrast, and that the generated CSS is current.

Units: CSS px for space and layout, rem for web type (so reader font-size applies), plain numbers (dp) in React Native.

## Fonts

| Role | Family | Fallback | Weights | Loading | Notes |
| --- | --- | --- | --- | --- | --- |
| UI / text | LINE Seed Sans TH | Noto Sans Thai, ui-sans-serif, system-ui, sans-serif | 400, 500 (Rg file); 600, 700 (Bd file) | Web: self-hosted `@font-face` from `apps/web/public/fonts/` (`font-display: swap`). Mobile: bundled TTFs in `apps/mobile/assets/fonts/`, loaded with `expo-font` `useFonts` | Thai + Latin coverage, loopless; OFL 1.1 (see OFL.txt alongside each copy); no third-party font CDN |
| Mono / numerals | system mono stack | ui-monospace, Cascadia Mono, SF Mono, Menlo, Consolas, monospace | platform weights | none | tabular figures for money, qty, IDs |

No other families. Never request a weight the family does not ship (only Rg and Bd files exist): synthetic bold is prohibited. React Native cannot select weights inside one file, so `styles` map font weights ≥600 to `FONT_BOLD` (`LINESeedSansTH_Bd`) and <600 to `FONT_REGULAR` (`LINESeedSansTH_Rg`); the root layout holds a plain themed `View` until both fonts load.

## Type scale

One compact scale for a data-dense console. The base size is 13px; line heights leave room for Thai vowels and tone marks above and below the base glyphs. Nothing renders below 12px.

| Role | Token | Size | Line height | Weight | Tracking | Usage |
| --- | --- | --- | --- | --- | --- | --- |
| hero figure | `--text-hero` | 28 | 1.15 | 700 | -0.02em | Summary-band lead figure, mobile KPI number |
| display | `--text-display` | 20 | 1.3 | 600 | -0.02em | Page title, login title |
| h1 | `--text-h1` | 16 | 1.4 | 600 | -0.01em | Detail title, dialog title, summary fact value |
| h2 | `--text-h2` | 14 | 1.45 | 600 | -0.005em | Panel titles, card titles |
| body | `--text-body` | 13 | 1.5 | 400 | 0 | Main text |
| small | `--text-small` | 13 | 1.5 | 400 | 0 | Table data, rows, list items |
| label | `--text-label` | 12 | 1.35 | 600 | 0 | Buttons, field labels, table headers, tab labels |
| caption | `--text-caption` | 12 | 1.5 | 400 | 0 | Metadata, timestamps, status, helper copy |

Page titles use `text-wrap: balance`; paragraphs use `pretty`. Form controls use 13px text on desktop and 16px on mobile (prevents iOS zoom).

## Color

Primitives live in `primitives.ts`: a warm **stone** neutral ladder, **ink** brand/action, **green** success/positive, **amber** warning, **red** destructive and **sky** information. Components consume **semantic roles only**.

- `primary` is the ink solid action fill (near-black on light, warm off-white on dark); `primaryHover` / `primaryActive` step for pointer states.
- `accent` is the soft stone tint used for selected navigation, selected queue rows and hover surfaces; `accentForeground` is the matching ink/off-white text colour on that tint.
- `signal` is the non-text data mark (meters, progress fills, chart rings): ink in light, warm off-white in dark so it stays legible against the muted track.
- `positive` is the solid green confirmation fill (issue stock); `success`, `warning`, `destructive`, `info` and their `*Soft` tints carry status text and marks. They stay green/amber/red/sky so a status never reads as navigation chrome.

### Semantic roles

| Role | Light | Dark | Usage |
| --- | --- | --- | --- |
| background | #F7F6F2 | #11100E | App canvas (warm paper / near-black) |
| foreground | #1D1B18 | #F5F2EB | Main text |
| surface | #FFFFFF | #191815 | Panels, cards, sidebar, topbar, dialogs |
| surfaceRaised | #F1EFE9 | #22201C | Inputs-adjacent fills, hover rows, elevated surfaces |
| surfaceMuted | #E7E3DA | #272420 | Tracks, segmented-control track, neutral fill, active theme toggle |
| surfaceElevated | #FFFFFF | #22201C | Floating surfaces (select popover, toasts) |
| border | #E0DCD2 | #302D27 | Hairlines: panels, tables, dividers, sidebar/topbar edges |
| borderStrong | #8A8478 | #8A8478 | Control borders (inputs, selects), strong separators |
| rowBorder | #EFECE5 | #22201C | Table row and list item separators |
| theadBg | #EFECE5 | #151412 | Table header background |
| mutedForeground | #5E594F | #B5AFA3 | Secondary text, labels |
| faint | #6F6A60 | #9C9589 | Placeholders, faint metadata |
| primary | #1D1B18 | #F5F2EB | Primary button fill, brand mark, active tab |
| primaryHover | #34312B | #FFFFFF | Primary button hover |
| primaryActive | #0F0E0C | #E4E0D6 | Primary button pressed |
| primaryForeground | #FFFFFF | #171614 | Text/icon on primary |
| accent | #F1EFE9 | #302D27 | Soft stone tint: active nav, selected row, ghost hover |
| accentForeground | #1D1B18 | #F5F2EB | Text/icon on accent |
| signal | #1D1B18 | #F5F2EB | Meter fills, progress bars, chart rings |
| positive | #2E754E | #2E754E | Solid green action fill (issue stock) |
| positiveForeground | #FFFFFF | #FFFFFF | Text on positive |
| success | #2E754E | #7FC596 | Issued/complete text and marks |
| successSoft | #ECF6EF | #13271C | Success tint |
| warning | #8F5E1E | #D9A05B | Pending text and marks |
| warningSoft | #FBF3E7 | #2B2114 | Pending tint |
| destructive | #B5403A | #E0796F | Over-budget, rejected, errors |
| destructiveSoft | #FBEDEC | #301917 | Danger tint / alert background |
| info | #256677 | #7CC0D0 | Informational text and marks |
| infoSoft | #E9F4F6 | #12262B | Info tint |
| focusRing | #1D1B18 | #F5F2EB | Keyboard focus ring and field focus border |
| overlay | rgb(18 17 15 / 0.45) | rgb(0 0 0 / 0.6) | Dialog backdrop and drawer backdrop |

One hue, one meaning. The blue accent stays on actions, navigation, selection and data marks, never on status text. A soft tint of the action colour never signals success or danger.

### Business status vocabulary

| Status | Semantic meaning | Indicator in this app |
| --- | --- | --- |
| Draft | Neutral | – |
| Pending | Warning | รอจ่าย (`pending_warehouse`, ●) |
| Pending Approval | Warning in the shared vocabulary; destructive in this app | รออนุมัติ (`pending_admin`, !) |
| Approved | Success | – |
| Rejected | Destructive | ปฏิเสธ (`rejected`, ✕) |
| Processing | Information | – |
| Partially Issued | Warning | – |
| Completed | Success | จ่ายแล้ว (`approved`, ✓) |
| Cancelled | Neutral | – |

`pending_admin` uses the destructive tone instead of warning: in this app it only occurs when a requisition exceeds its task budget, so the mark must communicate a budget exception. Colour is never the only indicator: every status carries a typographic mark (● ✓ ✕ !) and a text label, and the mark carries the tone.

### Measured contrast (WCAG 2.x formula)

Verified by `pnpm design:check`; do not round a near-threshold value.

| Pair | Light | Dark | Requirement |
| --- | ---: | ---: | --- |
| foreground / surface | 17.36 | 16.31 | 4.5 |
| foreground / background | 16.31 | 17.40 | 4.5 |
| foreground / surfaceRaised | 15.73 | 14.91 | 4.5 |
| foreground / surfaceMuted | 14.87 | 13.28 | 4.5 |
| mutedForeground / surface | 6.44 | 8.23 | 4.5 |
| mutedForeground / background | 6.05 | 8.78 | 4.5 |
| mutedForeground / surfaceRaised | 5.83 | 7.52 | 4.5 |
| mutedForeground / surfaceMuted | 5.52 | 6.70 | 4.5 |
| faint / surface | 5.05 | 6.05 | 4.5 |
| faint / background | 4.74 | 6.46 | 4.5 |
| faint / surfaceRaised | 4.57 | 5.53 | 4.5 |
| primaryForeground / primary | 6.98 | 5.05 | 4.5 |
| primaryForeground / primaryHover | 8.32 | 6.13 | 4.5 |
| primaryForeground / primaryActive | 9.89 | 7.68 | 4.5 |
| accentForeground / accent | 8.38 | 8.84 | 4.5 |
| positiveForeground / positive | 5.57 | 5.57 | 4.5 |
| success / successSoft | 5.04 | 7.74 | 4.5 |
| success / background | 5.23 | 9.11 | 4.5 |
| success / surface | 5.57 | 8.54 | 4.5 |
| warning / warningSoft | 5.04 | 6.86 | 4.5 |
| warning / surface | 5.54 | 7.55 | 4.5 |
| destructive / destructiveSoft | 4.90 | 5.59 | 4.5 |
| destructive / surface | 5.59 | 5.90 | 4.5 |
| info / infoSoft | 5.77 | 7.70 | 4.5 |
| info / surface | 6.47 | 8.52 | 4.5 |
| borderStrong / surface | 3.62 | 4.80 | 3 (non-text) |
| signal / surfaceMuted | 5.98 | 5.99 | 3 (non-text) |
| signal / background | 6.56 | 7.84 | 3 (non-text) |
| focusRing / background | 6.56 | 7.84 | 3 (non-text) |

## Spacing

Scale: 4, 8, 12, 16, 20, 24, 32, 40, 48, 64.

- Within a group (label/field): 6
- Between group items: 8–12
- Between groups/sections: 16–20 (`mt-5` between cards on page templates)
- Container/card padding: 14–20
- Page padding: 32 desktop / 24 at ≤1024 / 16 at ≤768
- Screen edge margin: 16 mobile, 20 account-select screen

## Alignment and keylines

- Rows share centres; sets of buttons share one size (28 / 32 / 36 heights).
- Panel header content and table edge columns share one 20px inline padding keyline.
- Queue rows: content on one keyline, price end-aligned with tabular numerals.
- KPI cells align on one baseline row inside the summary band, separated by hairlines.
- Every label in a form column starts on one vertical keyline; controls on a second (6px gap).
- Text in buttons is centred by cap height.
- Topbar and page content share the same left keyline (`pagePad` from the sidebar edge).

## Radii

| Role | Token | Value | Usage |
| --- | --- | --- | --- |
| sm | `--radius-sm` | 4 | Small icon buttons inside segmented tracks, theme-toggle pressed face, step buttons |
| control | `--radius-control` | 6 | Buttons, inputs, selects, chips, pills, small list boxes |
| nav | `--radius-nav` | 9 | Sidebar nav items, brand mark, avatar tile, segmented buttons inside a container track |
| container | `--radius-container` | 12 | Panels, cards, tables, segmented track, login card, toasts |
| hero | `--radius-hero` | 12 | Summary band, mobile KPI card |
| dialog | `--radius-dialog` | 14 | Dialogs |
| pill | `--radius-pill` | 999 | Status dots, meters, meta chips, badges |

Nested surfaces: outer radius = inner radius + padding when the inset is visible and even (for example a 12px segmented track with 3px padding holds 9px buttons).

## Borders and depth

- Hairline: 1px `border` for panels, cards, tables, dividers and the sidebar/topbar edges; table rows use the slightly lighter `rowBorder`.
- Form controls (inputs, selects, textareas) use `borderStrong` so the field boundary reads clearly as the affordance.
- Elevation is flat. Only floating surfaces (dialog, toast, select popover, mobile drawer) get `--elev-pop`, a layered shadow tinted with the cool slate palette's darkest tone (`0 8px 24px rgb(13 20 27 / .14), 0 1px 3px rgb(13 20 27 / .08)`; stronger in dark). No shadow on cards; no lift on hover.
- Focus ring: 2px `focusRing` at 2px offset (interaction kit `.ui-focus`); fields show a 3px 35% `focusRing` halo with a `focusRing` border via `.ui-field`.

## Icons

- One inline SVG set (`apps/web/src/shared/components/ui/Icon.tsx`): 16×16 viewBox, 1.5px stroke, round caps/joins, `currentColor`, `aria-hidden`. Icons: overview, requisitions, inventory, budget, users, search, chevron, back, check, alert, close, menu, and the theme modes (`system` monitor, `light` sun, `dark` moon).
- Brand mark: the `inventory` cube glyph at 18px on a 34px `primary` rounded-nav tile, plus the `ERPKAE` wordmark (15px/700) and `Construction ERP` (12px caption, sub colour). The mark appears in the sidebar, the mobile drawer and the login card.
- No icon font, no emoji, no icon tiles besides the brand mark. Status marks remain typographic (● ✓ ✕ !) because they are part of the status vocabulary.
- Arrow affordances use → in mono or the arrow glyph. Deliberate, documented choice.

## Components

### Application shell

- Desktop (≥1024): 244px sticky sidebar (`surface`, right hairline) + content column with a 60px sticky topbar. No bottom navigation.
- Sidebar: brand block (34px primary tile + ERPKAE / Construction ERP); main nav with 36px items, 9px radius, 18px icon, label 13px/500 secondary; hover uses `accent` tint + `accentForeground`; active (`aria-current="page"`) uses `accent` fill, `accentForeground` semibold label and icon, and an optional count badge in a `surfaceMuted` pill (mono 12px). Nav only lists destinations the signed-in role may open; no role switcher.
- Sidebar footer (hairline top): 31px avatar tile (`accent` fill, `accentForeground` initial) with name (12px/600, ellipsis) and role (12px sub) plus a quiet `ออก` action; below it one meta line with a 6px status dot (`positive` online / `destructive` down), API state and `ข้อมูลตัวอย่าง` or `ข้อมูลจริง`; below that a quiet `เปลี่ยนรหัสผ่าน` text button. No bordered buttons in the footer.
- Topbar: `surface`, hairline bottom, same horizontal keyline as page content. Left: breadcrumb in 12px (`ERPKAE / current page`, the brand part hidden on small screens; current page 600 ink). Right: theme control.
- Theme control: three 28px icon buttons inside a `surfaceMuted` track (radius control, 2px padding): monitor = ธีมตามระบบ, sun = ธีมสว่าง, moon = ธีมมืด. Inactive uses `sub`; selected gets a `surface` face, `ink` icon and a small soft shadow, with `aria-pressed`. Each button carries a Thai `aria-label` and `title`. No visible text label.
- Mobile (<1024): sidebar becomes a 244px off-canvas drawer (fixed, top-to-bottom, `surface`, right hairline, `--elev-pop` shadow, 200ms slide) over an `overlay` backdrop, with a 32px close button in the brand row. The topbar shows a 32px hamburger button (`aria-expanded`, `aria-controls`), the current page crumb and the same three-button theme control. The page column is `inert` while open; focus moves to the close button, Tab wraps inside the drawer, Escape and backdrop click close it and return focus to the hamburger; choosing a destination closes the drawer and focuses `#main`. There is no bottom tab bar.
- Page canvas: `background`, content max 1260, padding 32/24/16 desktop/tablet/mobile, top 28 (20 mobile), bottom 56. Page padding follows the topbar keyline.

### Authentication

- The app opens on a 380px flat card (`surface`, hairline, 12px radius, 28px padding) centered on the canvas: 34px brand tile + ERPKAE/Construction ERP, `เข้าสู่ระบบ` display title, username/password fields, full-width primary button, optional demo-account pill row (only when `/health` reports demo data), and a hairline-bottom row with `ธีม` label and the theme control.
- A stored session is restored through `GET /api/auth/me`; a 401 clears it and returns to the card.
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

Variants: primary (solid `primary`, hover `primaryHover`, pressed `primaryActive`), secondary (`surface` + hairline `border`, hover `surfaceMuted` and `borderStrong`), ghost (transparent, hover `accent` + `accentForeground`), quiet-danger (transparent destructive text, hover `destructiveSoft`), danger (soft destructive confirmation: `destructiveSoft` fill + `destructive` text, hover destructive-tinted border), positive (solid green fill for issue confirmation only), alert (surface + destructive-tinted border + destructive text, used for retry inside error banners).
States: default, hover (hover-capable pointers only), pressed (interaction kit), focus-visible, pending, disabled (50% opacity). On ≤768 heights rise to at least 44 for touch.

### Input / Select / Textarea

Height 32 (44 and 16px text on mobile, preventing iOS zoom), horizontal padding 10, label above in label type medium `sub` with 6px gap, 1px `borderStrong`, `surface` fill, 6px radius, `faint` placeholder, focus ring via `.ui-field`.

Select (`apps/web/src/shared/components/ui/Select.tsx`) is a select-only combobox, never the OS-rendered `<select>` menu: a trigger with the chosen value and inline chevron (rotates 180° when open) plus a top-layer listbox popover (`popover="auto"`). The panel matches the trigger width, anchors below with a 4px gap and flips above when space is short; `surfaceElevated` fill, hairline border, container radius, 4px padding, `--elev-pop` shadow, 240px max height. Options are 32px min height (44 on mobile) with control radius; the active option uses `accent` + `accentForeground`; the selected option carries a `primary` check mark and 600 weight. The quiet variant in a page header reads as caption text until hovered/opened and uses the accent tint. Keyboard: Enter/Space/ArrowDown opens; arrows, Home/End move; Enter/Space selects; Esc closes only the listbox; Tab closes; typeahead jumps.

### Status indicator

Inline-flex, 12px/600 label, 5px gap, 9px typographic mark. The mark carries the tone (warm/danger/success/neutral/info); the label stays foreground. The selected row also carries a 2px inset rail, never colour alone.

### Segmented filter

Track in `surfaceMuted`, container radius (12), 3px padding, 2px gap, wrapping if needed. Buttons are 28px tall (36 on mobile), 12px/500 `sub` text with a mono count; the active button gets a `surface` face, 9px radius (`--radius-nav`), 600 `ink` text and a small soft shadow. Used for the requisition status tabs (`aria-pressed`).

### Meter

4px track (`surfaceMuted`) with a `signal` fill; 3px in dense contexts. Over budget switches the fill to `destructive`. Always labelled with the adjacent percentage.

### Summary band

One surface per page lead: 12px radius, hairline border, 20px padding. The lead figure (28px hero type, mono) and its meter sit on one side; the meter carries its percentage on an adjacent caption row. Up to three supporting figures (h1 16px mono semibold) sit on the other side, separated by vertical hairlines in one row at ≥1101; below that they flow into a responsive grid under a top hairline. A figure never repeats inside the band.

### Panel

Surface container: `surface` fill, 1px hairline border, 12px radius. Header 12px vertical / 20px inline padding with a hairline rule beneath; title in h2 (14px/600) and optional mono caption count. Body 20px padding. Table panels place a full-width `theadBg` header row under the panel header; list rows use `rowBorder` separators. Sub-sections inside a panel use spacing and one hairline, never a nested card (the dashed empty state is the only inset box).

### Queue row

Full-width button, 12px 20px padding, `rowBorder` hairline separator. Two lines: item name with its value at the trailing edge (roles that see price); task name and quantity with the status indicator at the trailing edge. Selected = `accent` tint + 2px `primary` inset rail. Hover only on hover-capable pointers. Submission time lives in the detail pane, not the queue row.

### Workflow stepper

Three steps (ยื่นใบเบิก → อนุมัติ → จ่ายของ): 18px dots on a 1px connector. Done = filled green `positive` with ✓; current = `action` ring + ● with a 3px `accent` halo; failed = filled `destructive` with ✕; future = numeral on a strong-border circle. Text labels are always present.

### Dialog

Native `<dialog>` (focus trap, Esc, top layer) + `.modal-card`, 14px radius, 480px max width, 20px padding, hairline border, `--elev-pop` shadow, `overscroll-behavior: contain`. Form dialogs and confirm dialogs remount clean; confirm dialogs state the material, quantity, value and the **consequences** (stock after issue, budget after issue) in a bordered `canvas` list with row dividers; errors from the action render inside the dialog, not behind it. At ≤768 form dialogs are full-screen sheets.

### Toast

Transient confirmation after a mutation ("อนุมัติใบเบิกแล้ว", "จ่ายของแล้ว · ตัดสต็อกและต้นทุนโครงการอัปเดต"). 12px radius (`container`), hairline, `--elev-pop`, 4.2s auto-dismiss, `aria-live="polite"`, mark + text. Bottom-right desktop; bottom inset 16 on mobile (no bottom nav offset).

### Data table

Panel table with a `theadBg` header row: header in label type (12px, medium, `sub`), 8px vertical cell padding, row separators in `rowBorder`, 10px vertical body cell padding, numeric columns right-aligned with tabular numerals. First and last columns inset 20px to share the panel-header keyline. Rows get a `surfaceRaised` hover fill where hover is available. Below 768 the same records render as stacked record cards (20px side padding), never a squeezed table.

### Empty / loading / error

- Loading: skeletons that mirror the layout (queue lines, table lines), never a spinner-only page.
- Empty: a dashed hairline rounded card, centred, one short medium-weight statement in ink with an optional one-line caption in secondary text; no illustration. In queue/table lists an inline centred muted line replaces the card.
- Error: inline alert in `destructiveSoft` with a destructive-tinted border, mark, message and a retry action; a failed load is never shown as an empty list.

## Patterns

- **Overview:** page header → summary band (one lead figure, meter, up to three supporting facts) → pending actions + low stock → recent records.
- **List:** page header with the primary action → queue panel (header with search, segmented status filter) → queue → detail pane. 380px queue + flexible detail on desktop with 20px gap; one column below 1101; on mobile the selected record replaces the list as a detail view with a `กลับคิว` action.
- **Detail:** identity + status → workflow steps → metadata grid in a `canvas` box → role actions → context facts (stock, task budget) below one hairline in two columns, never nested cards. A role with no action on a record gets no placeholder sentence.
- **Create:** dialog (full-screen on mobile) with grouped fields, live preview box (`canvas` box with hairline), over-budget and stock warnings, then submit.
- **Approval:** confirm dialog with financial impact and explicit next state.

## Layout

- Breakpoints: 768 (`mobile`), 1024 (shell/drawer switch), 1101 (`split`, summary band and list/detail columns). Content max width 1260.
- Shell: sidebar 244 (collapsed variant 64 documented), topbar 60, page padding 32/24/16.
- Below 1024: sidebar becomes the off-canvas drawer; topbar menu button opens it; no bottom navigation.
- Split view: queue 380 + flexible detail; collapses to one column below 1101.
- Summary band: one row at ≥1101; stacked below with supporting facts in a responsive grid.
- Mobile app: 52px tab bar and compact top workspace bar (brand tile, workspace title, theme pill, account switch pill), 16px screen padding, 10px between cards.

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
Press: compress (≈4px perimeter), bloom from the touch point, spring release. Detail pane: 180ms fade + 4px slide. Toast: 220ms rise. Dialog: origin-aware pop. Drawer: 200ms slide. Reduced motion: crossfade/instant only; feedback (colour, opacity) is kept.

## Voice and copy

- Tone: ตรงไปตรงมาแบบหน้างาน ใช้คำสั้น (ใบเบิก, ตัดสต็อก, อนุมัติ, หมวดงาน).
- Zero helper text: titles + key metric + action only.
- Status labels are one word where possible: เกินงบ / รอจ่าย / จ่ายแล้ว / ปฏิเสธ.
- Numbers: Thai locale grouping with ฿ prefix; negative money reads `-฿3,000`; quantities and day counts keep their unit on a non-breaking space.
- Loading copy ends with `…`; no `...`.
- Avoid: page narration, label paraphrases, marketing claims, emoji.
- Both the web console and the mobile demo workspace are Thai-first, using LINE Seed Sans TH and the same ฿/Thai-locale number formatting; brand strings (`ERPKAE`, `Construction ERP`) and material units such as `12mm` stay Latin. Accessibility labels are Thai on both platforms.

## Accessibility

- Keyboard: every control is a button/select/input or has a role; the focus-visible ring is never removed.
- Skip link to `#main`; sticky topbar never covers a focused element (`scroll-margin`).
- Dialogs use the native `<dialog>` element; Esc closes and focus returns to the trigger.
- Mobile drawer: focus moves to the close button on open, Tab wraps inside, the page column is `inert`, Escape/backdrop closes and returns focus to the hamburger.
- State never relies on colour: status carries marks and text; selected rows also carry an inset rail; the active segment is 600 weight on a raised face.
- Touch targets: primary actions and inputs ≥44 on mobile; compact row actions, segmented buttons and theme buttons ≥32–36.
- Thai and English text survive 200% text scaling and long labels; tables switch to cards instead of squeezing.
- `prefers-reduced-motion` keeps feedback but drops travel.
- Hover styles only apply under hover-capable pointers by default (Tailwind v4 hover variant).

## Prohibited in this project

- AI gradients, glow, glass, neon-on-black, hero metrics stacked as marketing, icon tiles (except the brand mark), emoji icons.
- Long explanatory paragraphs inside cards.
- Nested cards inside a panel for sub-sections; use a hairline and spacing instead (the dashed empty state is the exception).
- Unmarked demo data presented as real: seed project/items are sample content, noted in README and marked `data-sample` in code.
- Synthetic bold (weights above 700), shadows on non-floating surfaces, raw hex in feature code, a status conveyed only by colour, third-party font CDNs.
