import type { Href } from 'expo-router';
import type { IconName } from './components/Icon';
import type { Role } from './store/useErpStore';
import type { AppTheme } from './theme';

export type RoleMeta = {
  role: Role;
  name: string;
  title: string;
  hint: string;
  route: Href;
  icon: IconName;
  /** Soft tile + foreground pair from the active semantic theme. */
  tone: (C: AppTheme) => { bg: string; fg: string };
};

export const ACCOUNTS: RoleMeta[] = [
  {
    role: 'engineer',
    name: 'สมชาย ก.',
    title: 'นายช่างไซต์',
    hint: 'เบิกวัสดุ · ความคืบหน้างาน',
    route: '/(site)/request',
    icon: 'site',
    tone: (C) => ({ bg: C.primarySoft, fg: C.onPrimarySoft }),
  },
  {
    role: 'warehouse',
    name: 'นิรันดร์ พ.',
    title: 'คลังสินค้า',
    hint: 'คิวจ่ายวัสดุ · ระดับสต็อก',
    route: '/(stock)/queue',
    icon: 'box',
    tone: (C) => ({ bg: C.muted, fg: C.ink }),
  },
  {
    role: 'office',
    name: 'พลอย ศ.',
    title: 'ออฟฟิศ & BOQ',
    hint: 'ขอบเขตงาน & งบประมาณ · แคตตาล็อกวัสดุ',
    route: '/(office)/scope',
    icon: 'document',
    tone: (C) => ({ bg: C.warningSoft, fg: C.warning }),
  },
  {
    role: 'admin',
    name: 'กฤษณ์ ธ.',
    title: 'ผู้ดูแลระบบ',
    hint: 'ภาพรวมงบประมาณ · ควบคุมต้นทุน',
    route: '/(admin)/overview',
    icon: 'overview',
    tone: (C) => ({ bg: C.successSoft, fg: C.success }),
  },
];

export const ROLE_META: Record<Role, RoleMeta> = Object.fromEntries(
  ACCOUNTS.map((account) => [account.role, account])
) as Record<Role, RoleMeta>;
