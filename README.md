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
├─ brand/       # icon/mascot artwork + previews + concept history (ดู brand/README.md)
├─ deploy/      # Docker Compose (api + cloudflared), scripts (backup/restore/verify/smoke), systemd timer
├─ docs/        # production-plan.md, runbook.md, hosting-costs.md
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

- บัญชีเดโมถูก seed เฉพาะเมื่อ `NODE_ENV !== 'production'` (หรือตั้ง `SEED_DEMO=true` อย่างชัดเจน) และปุ่มบัญชีเดโมในหน้า login แสดงเมื่อ `/health` บอกว่าฐานข้อมูลนี้เป็นข้อมูลเดโมเท่านั้น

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
| จัดการผู้ใช้ (เพิ่ม / รีเซ็ตรหัสผ่าน / ปิดใช้งาน) | – | – | – | ✅ |

- วัสดุที่ Warehouse เพิ่มใหม่จะยังไม่มีราคา (สถานะ "รอตั้งราคา") และจะเบิกไม่ได้จนกว่า Office จะตั้งราคาให้
- หน้า "ผู้ใช้งาน" (`/users`) สำหรับ admin: เพิ่มผู้ใช้พร้อมรหัสผ่านเริ่มต้น (แสดงครั้งเดียว), รีเซ็ตรหัสผ่าน (ผู้ใช้ถูกออกจากระบบทุกอุปกรณ์), ปิด/เปิดใช้งานบัญชี — บัญชีไม่ถูกลบเพื่อให้ประวัติยังอ้างอิงผู้ทำรายการได้

กติกาความปลอดภัย:

- ทุก endpoint ใต้ `/api` ยกเว้น `/api/auth/login` ต้องมี session: เว็บใช้คุกกี้ `erp_session` แบบ `HttpOnly; SameSite=Lax` (และ `Secure` เมื่อ `NODE_ENV=production`) — ไม่มี token เก็บใน `localStorage`; client ที่ไม่ใช่เบราว์เซอร์ส่ง `Authorization: Bearer <token>` ได้ (401 ถ้าไม่มี/หมดอายุ, 403 ถ้า role ไม่มีสิทธิ์, 429 ถ้า login ผิดบ่อยเกินกำหนด)
- ราคาต่อหน่วย/มูลค่าใบเบิก/ต้นทุนถูกตัดออกจาก response ที่ API ตาม role ทุก endpoint (รวมถึง response ของ create/approve/issue) ไม่ใช่แค่ซ่อนฝั่ง client — engineer/warehouse ได้เฉพาะ `remainingBudgetSatang` ไม่ได้รับ `budgetSatang`/`actualCostSatang`/`unitPriceSatang`/`snapshotPriceSatang`/`totalCostSatang`/`itemUnitPriceSatang`
- จำนวนเงินทั้งหมดเป็นจำนวนเต็มหน่วย**สตางค์** (1 บาท = 100 สตางค์) ตั้งแต่ DB ถึง API (`*Satang`); ฝั่งเว็บแปลงเป็นบาทเฉพาะตอนกรอกและแสดงผล — ไม่มีการคำนวณเงินด้วยทศนิยม
- การเบิกเกินงบคิดรวมใบเบิกที่ยังไม่จ่ายของหมวดงานนั้นด้วย เพื่อกันการแบ่งใบเบิกเพื่อเลี่ยงการอนุมัติของ Admin
- session เก็บใน SQLite แบบ hash (SHA-256) อายุ 7 วัน; `POST /api/auth/password` เปลี่ยนรหัสผ่านและเพิกถอน session อื่นทั้งหมด; การปิดใช้งานหรือรีเซ็ตรหัสผ่านของผู้ใช้จะเพิกถอน session ของผู้นั้นทันที
- login ผิดถูกจำกัดจำนวนครั้งต่อ IP และต่อผู้ใช้ (in-memory) และไม่บอกว่า username มีอยู่จริงหรือไม่
- CORS อนุญาตเฉพาะ origin ใน `WEB_ORIGIN` (ค่าเริ่มต้น `http://localhost:5173`) และคำขอที่เปลี่ยนข้อมูลจาก origin อื่นถูกปฏิเสธ; API ฟังเฉพาะ `127.0.0.1` (ค่าเริ่มต้น)
- API ตอบ `Cache-Control: no-store` ทุก response ใต้ `/api`, ซ่อนรายละเอียด internal error (ส่งกลับแค่ `requestId`), และไม่บันทึก request body ที่มีรหัสผ่าน
- เมื่อ `NODE_ENV=production` จะไม่ seed บัญชีเดโม — admin คนแรกสร้างด้วย `ADMIN_USERNAME`/`ADMIN_PASSWORD` หรือคำสั่ง `bun run create-user` (ดู [docs/runbook.md](docs/runbook.md))
- ทุกการกระทำสำคัญถูกบันทึกใน `audit_log` (ใคร ทำอะไร กับ entity ไหน เมื่อไร) อ่านได้ที่ `GET /api/audit` (admin/office)
- schema ถูกจัดการด้วย migrations แบบมีเลขลำดับ + checksum (`apps/api/migrations/`) และ apply อัตโนมัติตอนเริ่ม API
- แอปมือถือยังเป็นเดโมข้อมูลในเครื่อง (Zustand) ยังไม่ได้ต่อ API/auth

## สถานะใบเบิก (Requisition)

| Status | ความหมาย |
| --- | --- |
| `pending_warehouse` | รอคลังจ่ายของ (อยู่ในงบ) |
| `pending_admin` | รอ Admin อนุมัติ (เบิกเกินงบหมวดงาน) |
| `approved` | จ่ายของแล้ว — ตัดสต็อกและบวกต้นทุนจริงเข้าโครงการแล้ว |
| `rejected` | Admin ปฏิเสธใบเบิก |

กติกาสำคัญ:

- ใบเบิกเก็บ `snapshotPriceSatang` (ราคาทุน ณ วันที่เบิก) เพื่อไม่ให้ต้นทุนเปลี่ยนย้อนหลังเมื่อราคาวัสดุถูกแก้
- `totalCostSatang = qty × snapshotPriceSatang` จะถูกบวกเข้า `actualCostSatang` ของหมวดงานเมื่อ Warehouse กดยืนยันจ่ายของเท่านั้น
- ผู้ใช้ที่ไม่มีสิทธิ์ (นายช่าง, Warehouse) จะไม่เห็นราคาต่อหน่วย/มูลค่าใบเบิก แต่ยังเห็นงบคงเหลือของหมวดงาน

## เริ่มต้นใช้งาน

ต้องมี Node.js 26 (`.nvmrc`), pnpm 12.31.0 (`packageManager` ใน `package.json`) และ Bun 1.5.0 (`.bun-version`); ส่วน production ใช้ Docker (ดู [deploy/README.md](deploy/README.md))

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

build Android release ต้องมี Android SDK (platform, NDK และ CMake `3.31.6` — ติดตั้งด้วย `sdkmanager "cmake;3.31.6"` หรือให้ Gradle ติดตั้งอัตโนมัติเมื่อรับ license แล้ว) และ JDK 17+ จาก Android Studio ปลั๊กอิน `apps/mobile/plugins/withCmakeVersion.js` จะ pin CMake `3.31.6` ให้ทุกโมดูลอัตโนมัติตอน `expo prebuild` จึงไม่ต้องแก้ไฟล์ภายใน Android SDK เลย:

```bash
cd apps/mobile
pnpm exec expo prebuild --platform android
cd android
./gradlew assembleRelease
```

ตัวแปรสภาพแวดล้อมของ API:

| ตัวแปร | ค่าเริ่มต้น | หน้าที่ |
| --- | --- | --- |
| `PORT` | `3000` | พอร์ตที่ API ฟัง |
| `HOST` | `127.0.0.1` | อินเทอร์เฟซที่ฟัง (ตั้ง `0.0.0.0` เมื่อต้องการให้เครื่องอื่นในเครือข่ายเข้า) |
| `WEB_ORIGIN` | `http://localhost:5173` | origin ที่อนุญาตผ่าน CORS (คั่นหลายค่าด้วย `,`) |
| `DATABASE_PATH` | `apps/api/data/erpkae.db` | ตำแหน่งไฟล์ SQLite |
| `NODE_ENV` | – | `production` = ปิดการ seed บัญชีเดโม + บังคับคุกกี้ `Secure` |
| `SEED_DEMO` | – | `true` = ยอมให้ seed บัญชีเดโม/ข้อมูลตัวอย่างแม้เป็น production (ใช้เฉพาะเดโม/preview) |
| `ADMIN_USERNAME` / `ADMIN_PASSWORD` / `ADMIN_NAME` | – | สร้าง admin คนแรกเมื่อไม่มีผู้ใช้และไม่ได้ seed เดโม (รหัสผ่านอย่างน้อย 8 ตัว) |
| `APP_COMMIT` | – | commit ของ image ที่ build (แสดงใน `/health`) |

## คำสั่งที่ใช้บ่อย (API, ใน `apps/api`)

| คำสั่ง | หน้าที่ |
| --- | --- |
| `bun run test` | integration tests ทั้งหมด (ใช้ SQLite ชั่วคราว ไม่แตะ DB จริง — ดู `bunfig.toml`/`tests/setup.ts`) |
| `bun run typecheck` | ตรวจ TypeScript |
| `bun run db:migrate` | apply migration ที่ยังไม่ถูกใช้ แล้ว گزارشสถานะ schema |
| `bun run db:backup` | สำรองข้อมูลแบบตรวจสอบแล้ว (`VACUUM INTO` + integrity/foreign key check + row count + `.sha256` + retention) |
| `bun run db:verify -- <file.db>` | ตรวจไฟล์ SQLite (integrity, foreign key, migrations, จำนวนแถว) — exit 0 เมื่อผ่านทุกข้อ |
| `bun run create-user -- <username> <name> <role> [password]` | สร้าง/ซ่อมบัญชี (admin คนแรก, รีเซ็ตรหัส, เปิดใช้งานอีกครั้ง) — ไม่ใส่รหัสผ่านจะสุ่มและแสดงครั้งเดียว |
| `bun run seed:demo` | ใส่บัญชีเดโม + ข้อมูลตัวอย่างลง DB ว่างเท่านั้น (ห้ามใช้กับข้อมูลจริง) |

## หมายเหตุเดโม

- API เก็บข้อมูลลง SQLite ที่ `apps/api/data/erpkae.db` (ข้อมูลอยู่ต่อหลังรีสตาร์ท) — ลบไฟล์นี้เพื่อรีเซ็ตกลับเป็น seed เดิม
- ใช้ `bun:sqlite` ของ Bun โดยตรง ไม่มี dependency ฐานข้อมูลเพิ่ม (zero-dependency data layer)
- การซ่อนราคาทุน/ต้นทุนบังคับที่ API ตาม role (ดูหัวข้อความปลอดภัยด้านบน)
- ข้อมูลโครงการ/วัสดุ/ใบเบิกเริ่มต้นเป็นข้อมูลตัวอย่าง
- วิธี deploy / backup / restore / จัดการบัญชีบน production: [deploy/README.md](deploy/README.md) (Docker image + compose + Litestream → R2 + scripts), [docs/runbook.md](docs/runbook.md), [docs/production-plan.md](docs/production-plan.md) และ [docs/hardening-plan.md](docs/hardening-plan.md) (แผนรับมือ bottleneck ฐานข้อมูล, ความเสี่ยง production และ rollout แบบทีละขั้น)
