# erpkae — Construction ERP (Monorepo)

ระบบ ERP งานก่อสร้าง: แอปมือถือ Expo (Android/iOS), เว็บคอนโซล React และ API (Bun + ElysiaJS)

## โครงสร้างโปรเจกต์

```text
erpkae/
├─ apps/
│  ├─ mobile/   # Expo Router: account select + 4 role-isolated workspaces, shared tokens, light/dark
│  ├─ web/      # React + Vite + Tailwind console: shell + ภาพรวม/ใบเบิก/คลัง/งบ, light/dark/system
│  └─ api/      # Bun + ElysiaJS REST API + SQLite (bun:sqlite)
├─ packages/
│  └─ design-tokens/  # แหล่งจริงของสี/ตัวอักษร/ระยะ (light + dark) ใช้ร่วม web และ mobile
├─ DESIGN.md    # design system: direction, tokens, components, patterns, accessibility
├─ pnpm-workspace.yaml
└─ README.md
```

## Design system

ค่าทั้งหมดมาจาก `packages/design-tokens` เท่านั้น (ห้าม hardcode สีในหน้าจอ):

```bash
pnpm tokens        # สร้าง apps/web/src/styles/tokens.generated.css ใหม่
pnpm design:check  # ตรวจ light/dark ครบคู่กัน + ค่า contrast + ไฟล์ CSS ล้าสมัยหรือไม่
```

- Web: Tailwind v4 ผ่าน `@theme inline` ใน `apps/web/src/index.css`
- Mobile: `useAppTheme()` / `useShared()` ใน `apps/mobile/theme.ts` และ `styles.ts`
- ธีม: light, dark, system (เว็บบันทึกใน localStorage, มือถืออยู่ใน Zustand store)

## Workflow หลัก

```text
[Office] สร้างโครงการ + ตั้งงบ + ใส่ราคาของ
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

## บทบาทและสิทธิ์ (RBAC)

| การกระทำ | engineer | warehouse | office | admin |
| --- | :-: | :-: | :-: | :-: |
| ดูโครงการ / ใบเบิก / สต็อก | ✅ | ✅ | ✅ | ✅ |
| เห็นราคา/ต้นทุน | – | – | ✅ | ✅ |
| ส่งใบเบิก | ✅ | – | – | – |
| อนุมัติ / ปฏิเสธใบเบิก | – | – | – | ✅ |
| จ่ายของ / ตัดสต็อก | – | ✅ | – | – |
| เพิ่มหมวดงาน / รับวัสดุเข้าคลัง | – | – | ✅ | – |
| อัปเดต % ความคืบหน้า | ✅ | – | – | – |

กติกาความปลอดภัย:

- ทุก endpoint ใต้ `/api` ยกเว้น `/api/auth/login` ต้องมี `Authorization: Bearer <token>` (401 ถ้าไม่มี/หมดอายุ, 403 ถ้า role ไม่มีสิทธิ์)
- ราคาต่อหน่วย/มูลค่าใบเบิกถูกตัดออกจาก response ที่ API ตาม role ไม่ใช่แค่ซ่อนฝั่ง client
- session เก็บใน SQLite อายุ 7 วัน; เว็บเก็บ token ใน `localStorage` (เดโม – production ควรใช้ httpOnly cookie)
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

## หมายเหตุเดโม

- API เก็บข้อมูลลง SQLite ที่ `apps/api/data/erpkae.db` (ข้อมูลอยู่ต่อหลังรีสตาร์ท) — ลบไฟล์นี้เพื่อรีเซ็ตกลับเป็น seed เดิม
- ใช้ `bun:sqlite` ของ Bun โดยตรง ไม่มี dependency ฐานข้อมูลเพิ่ม (zero-dependency data layer)
- การซ่อนราคาทุนในเดโมนี้ทำฝั่ง client (ยังไม่มี auth) ก่อนใช้งานจริงควรบังคับสิทธิ์ที่ API ด้วย
- ข้อมูลโครงการ/วัสดุ/ใบเบิกเริ่มต้นเป็นข้อมูลตัวอย่าง
