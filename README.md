# erpkae — Construction ERP (Monorepo)

ระบบ ERP งานก่อสร้าง: แอปมือถือ Expo (Android/iOS), เว็บคอนโซล React และ API (Bun + ElysiaJS)

## โครงสร้างโปรเจกต์

```text
erpkae/
├─ apps/
│  ├─ mobile/   # Expo Router: account select + 4 role-isolated workspaces, shared tokens, light/dark
│  ├─ web/      # React + Vite + Tailwind console: feature modules + shared UI, light/dark/system
│  └─ api/      # Bun + ElysiaJS REST API + SQLite (bun:sqlite)
├─ packages/
│  └─ design-tokens/  # แหล่งจริงของสี/ตัวอักษร/ระยะ (light + dark) ใช้ร่วม web และ mobile
├─ DESIGN.md    # design system: direction, tokens, components, patterns, accessibility
├─ pnpm-workspace.yaml
└─ README.md
```

### Web console structure (`apps/web/src`)

```text
src/
├─ app/                  # App, module route table, providers (query/theme/auth), global Zustand stores
├─ modules/              # Self-contained ERP domains
│  ├─ auth/              # session, login screen, role labels / price permission
│  ├─ dashboard/         # overview page + composed read queries
│  ├─ requisitions/      # queue, detail, create/confirm dialogs, API + TanStack Query hooks
│  ├─ inventory/         # stock table, receive dialog, API + hooks
│  └─ budget/            # budget summary/table, add-task dialog, projects API + hooks
├─ shared/               # Generic UI, layouts, navigation, formatters, API client, query client
│  ├─ components/{ui,form,data-table}/
│  ├─ layouts/
│  ├─ hooks/  lib/  utils/  constants/  types/
├─ styles/               # Tailwind entry + generated tokens
├─ assets/  locales/
└─ main.tsx
```

Module rules:

- `shared/` never imports from `modules/`; modules may import `shared/` freely.
- A module uses another module only through its public `index.ts`.
- Each module owns its `routes.tsx` and `permissions.ts`; `app/router.tsx` only combines them.
- Server data lives in TanStack Query hooks inside each module. Zustand in `app/store/` holds client state only (session, theme); toasts use a small shared store.
- Zod schemas can be added per module under `schemas/` as forms grow; current forms validate in their dialogs.

## Design system

ค่าทั้งหมดมาจาก `packages/design-tokens` เท่านั้น (ห้าม hardcode สีในหน้าจอ):

```bash
pnpm tokens        # สร้าง apps/web/src/styles/tokens.generated.css ใหม่
pnpm design:check  # ตรวจ light/dark ครบคู่กัน + ค่า contrast + ไฟล์ CSS ล้าสมัยหรือไม่
```

- Web: Tailwind v4 ผ่าน `@theme inline` ใน `apps/web/src/styles/index.css`
- Mobile: `useAppTheme()` / `useShared()` ใน `apps/mobile/theme.ts` และ `styles.ts`
- ธีม: light, dark, system (เว็บบันทึกใน localStorage, มือถืออยู่ใน Zustand store)

## Workflow หลัก

```text
[Office] สร้างโครงการ + ตั้งงบ + เพิ่มวัสดุใหม่/กำหนดราคาของ
   │
   ▼
[Warehouse] รับวัสดุเข้าคลัง/เพิ่มสต็อก (เพิ่มวัสดุใหม่ได้ แต่ต้องรอ Office ตั้งราคาก่อน)
   │
   ▼
[นายช่าง] กดส่ง "ใบเบิกของ" ผ่านมือถือ (สถานะ: รอคลังจ่ายของ)
   │
   ├──► (ถ้าเบิกเกินงบที่ตั้งไว้) ──► เด้งไปให้ [Admin] กดอนุมัติก่อน
   │
   ▼
[Warehouse] เห็นใบเบิก -> หยิบของจริง -> กด "ยืนยันจ่ายของ"
   │
   ▼
[ระบบอัตโนมัติ] ตัดสต็อกในคลัง + นำ (จำนวน × ราคา) บวกเข้าต้นทุนโครงการทันที
```

## บัญชีเดโม (รหัสผ่าน `demo1234`)

| Username | ชื่อ | Role | เมนูที่เห็น |
| --- | --- | --- | --- |
| `somchai` | สมชาย กิตติพงษ์ | engineer (นายช่าง) | ภาพรวม · ใบเบิก · งบประมาณ |
| `niran` | นิรันดร์ พงษ์ไทย | warehouse (คลังสินค้า) | ภาพรวม · ใบเบิก · คลังวัสดุ |
| `ploy` | พลอย ศรีสมุทร | office (ออฟฟิศ) | ทั้งหมด |
| `krit` | กฤษณ์ ธนวัฒน์ | admin (ผู้บริหาร) | ทั้งหมด |

- บัญชีเดโมถูก seed เฉพาะโหมด dev (`NODE_ENV !== 'production'`) และปุ่มบัญชีเดโมในหน้า login แสดงเฉพาะ dev build

## บทบาทและสิทธิ์ (RBAC)

| การกระทำ | engineer | warehouse | office | admin |
| --- | :-: | :-: | :-: | :-: |
| ดูโครงการ / ใบเบิก / สต็อก | ✅ | ✅ | ✅ | ✅ |
| เห็นราคา/ต้นทุน | – | – | ✅ | ✅ |
| ส่งใบเบิก | ✅ | – | – | – |
| อนุมัติ / ปฏิเสธใบเบิก | – | – | – | ✅ |
| จ่ายของ / ตัดสต็อก | – | ✅ | – | – |
| รับวัสดุเข้าคลัง / เพิ่มวัสดุใหม่ (รอตั้งราคา) | – | ✅ | – | – |
| เพิ่มหมวดงาน / เพิ่มวัสดุใหม่พร้อมราคา / แก้ราคา | – | – | ✅ | – |
| อัปเดต % ความคืบหน้า | ✅ | – | – | – |

- วัสดุที่ Warehouse เพิ่มใหม่จะยังไม่มีราคา (สถานะ "รอตั้งราคา") และจะเบิกไม่ได้จนกว่า Office จะตั้งราคาให้

กติกาความปลอดภัย:

- ทุก endpoint ใต้ `/api` ยกเว้น `/api/auth/login` ต้องมี `Authorization: Bearer <token>` (401 ถ้าไม่มี/หมดอายุ, 403 ถ้า role ไม่มีสิทธิ์, 429 ถ้า login ผิดบ่อยเกินกำหนด)
- ราคาต่อหน่วย/มูลค่าใบเบิก/ต้นทุนถูกตัดออกจาก response ที่ API ตาม role ทุก endpoint (รวมถึง response ของ create/approve/issue) ไม่ใช่แค่ซ่อนฝั่ง client — engineer/warehouse ได้เฉพาะ `remainingBudget` ไม่ได้รับ `budget`/`actualCost`/`unitPrice`/`snapshotPrice`/`totalCost`
- การเบิกเกินงบคิดรวมใบเบิกที่ยังไม่จ่ายของหมวดงานนั้นด้วย เพื่อกันการแบ่งใบเบิกเพื่อเลี่ยงการอนุมัติของ Admin
- session เก็บใน SQLite แบบ hash (SHA-256) อายุ 7 วัน; `POST /api/auth/password` เปลี่ยนรหัสผ่านและเพิกถอน session อื่นทั้งหมด
- login ผิดถูกจำกัดจำนวนครั้งต่อ IP และต่อผู้ใช้ (in-memory) และไม่บอกว่า username มีอยู่จริงหรือไม่
- CORS อนุญาตเฉพาะ origin ใน `WEB_ORIGIN` (ค่าเริ่มต้น `http://localhost:5173`) และ API ฟังเฉพาะ `127.0.0.1` (ค่าเริ่มต้น)
- เมื่อ `NODE_ENV=production` จะไม่ seed บัญชีเดโม แต่จะสร้าง admin คนแรกจาก `ADMIN_USERNAME`/`ADMIN_PASSWORD` (ถ้ามี) แทน
- เว็บเก็บ token ใน `localStorage` (เดโม – production ควรใช้ httpOnly cookie)
- แอปมือถือยังเป็นเดโมข้อมูลในเครื่อง (Zustand) ยังไม่ได้ต่อ API/auth

## สถานะใบเบิก (Requisition)

| Status | ความหมาย |
| --- | --- |
| `pending_warehouse` | รอคลังจ่ายของ (อยู่ในงบ) |
| `pending_admin` | รอ Admin อนุมัติ (เบิกเกินงบหมวดงาน) |
| `approved` | จ่ายของแล้ว — ตัดสต็อกและบวกต้นทุนจริงเข้าโครงการแล้ว |
| `rejected` | Admin ปฏิเสธใบเบิก |

กติกาสำคัญ:

- ใบเบิกเก็บ `snapshotPrice` (ราคาทุน ณ วันที่เบิก) เพื่อไม่ให้ต้นทุนเปลี่ยนย้อนหลังเมื่อราคาวัสดุถูกแก้
- `totalCost = qty × snapshotPrice` จะถูกบวกเข้า `actualCost` ของหมวดงานเมื่อ Warehouse กดยืนยันจ่ายของเท่านั้น
- ผู้ใช้ที่ไม่มีสิทธิ์ (นายช่าง, Warehouse) จะไม่เห็นราคาต่อหน่วย/มูลค่าใบเบิก แต่ยังเห็นงบคงเหลือของหมวดงาน

## เริ่มต้นใช้งาน

ต้องมี Node.js เวอร์ชัน LTS (22/24) และ pnpm; API ใช้ Bun

```bash
pnpm install

# API (พอร์ต 3000)
pnpm api

# Web console (พอร์ต 5173, proxy /api → 3000)
pnpm web

# Mobile (Expo)
pnpm mobile        # หรือ pnpm mobile:android / pnpm mobile:ios
```

เปิดเว็บที่ http://localhost:5173 และสแกน QR ของ Expo ด้วยแอป Expo Go บนมือถือ

ตัวแปรสภาพแวดล้อมของ API:

| ตัวแปร | ค่าเริ่มต้น | หน้าที่ |
| --- | --- | --- |
| `PORT` | `3000` | พอร์ตที่ API ฟัง |
| `HOST` | `127.0.0.1` | อินเทอร์เฟซที่ฟัง (ตั้ง `0.0.0.0` เมื่อต้องการให้เครื่องอื่นในเครือข่ายเข้า) |
| `WEB_ORIGIN` | `http://localhost:5173` | origin ที่อนุญาตผ่าน CORS (คั่นหลายค่าด้วย `,`) |
| `DATABASE_PATH` | `apps/api/data/erpkae.db` | ตำแหน่งไฟล์ SQLite |
| `NODE_ENV` | – | `production` = ปิดการ seed บัญชีเดโม |
| `SEED_DEMO_USERS` | – | `true` = บังคับ seed บัญชีเดโมแม้เป็น production |
| `ADMIN_USERNAME` / `ADMIN_PASSWORD` / `ADMIN_NAME` | – | สร้าง admin คนแรกเมื่อไม่มีผู้ใช้และไม่ได้ seed เดโม (รหัสผ่านอย่างน้อย 8 ตัว) |

## หมายเหตุเดโม

- API เก็บข้อมูลลง SQLite ที่ `apps/api/data/erpkae.db` (ข้อมูลอยู่ต่อหลังรีสตาร์ท) — ลบไฟล์นี้เพื่อรีเซ็ตกลับเป็น seed เดิม
- ใช้ `bun:sqlite` ของ Bun โดยตรง ไม่มี dependency ฐานข้อมูลเพิ่ม (zero-dependency data layer)
- การซ่อนราคาทุน/ต้นทุนบังคับที่ API ตาม role (ดูหัวข้อความปลอดภัยด้านบน)
- ข้อมูลโครงการ/วัสดุ/ใบเบิกเริ่มต้นเป็นข้อมูลตัวอย่าง
