# ERPKAÉ brand assets

Current identity: **ink, paper and hard-hat gold** — a warm stone/ink console with an orange
beaver-constructor mascot. No blue in the brand palette.

## Palette (matches `packages/design-tokens`)

| Role | Light | Dark |
| --- | --- | --- |
| Ink / primary | `#1D1B18` | `#F5F2EB` |
| Canvas | `#F7F6F2` | `#11100E` |
| Surface | `#FFFFFF` | `#191815` |
| Accent | `#F1EFE9` | `#302D27` |
| Status | green `#2E754E`, amber `#8F5E1E`, red `#B5403A` | green `#7FC596`, amber `#D9A05B`, red `#E0796F` |

Mascot-only colours: beaver fur `#D9843B` / `#A85A2B`, tail `#8A532E`, muzzle `#F2D4AA`,
hard hat `#F5B82E` / `#DE9A1C` / `#FFD05A`, teeth `#FFFDF7`, ink background `#1D1B18`.

## Icon — beaver-constructor face

The app icon / favicon is the beaver face in a yellow hard hat: simple, flat, readable at
32 px, constructor-minded without being a cartoon kid.

- `icon/erpkae-icon.svg` — master vector (1024 × 1024, full-bleed ink background).
- `icon/erpkae-icon-1024.png` — master raster.
- `icon/erpkae-icon-preview.png` — rounded-mask + small-size + light/dark lockups preview.
- `icon/erpkae-layers-preview.png` — Android adaptive (circle / squircle) and monochrome layers.
- `icon/erpkae-favicon.svg`, `icon/erpkae-favicon-64.png` — simplified mark for favicons.

Runtime copies live in `apps/mobile/assets/` (`icon.png`, `icon.svg`, `favicon.png`,
`android-icon-{background,foreground,monochrome}.png`, `splash-icon.png`) and
`apps/web/public/` (`favicon.svg`, `favicon.png`, `apple-touch-icon.png`).

## Mascot — full-body beaver constructor

The friendly full-body mascot for future onboarding, empty states, docs and marketing. It is
saved here before it is used in the app, so the icon and character stay consistent.

- `mascot/erpkae-mascot.svg` — master vector on ink background with soft halo.
- `mascot/erpkae-mascot-1024.png` — raster on ink.
- `mascot/erpkae-mascot-transparent.svg` / `-1024.png` — character only, no background, for
  placing on any surface.
- `mascot/erpkae-mascot-preview.png` — lockups and size preview.

## Concepts

`concepts/` keeps every icon exploration in order (1 cat, 2 builder, 3a/3b hard-hat marks,
5a/5b geometric beaver faces, 6a golden beaver, 7 full-body mascot, 8 final face icon), each
as a 1024 PNG and preview sheet, so earlier directions are not lost.
