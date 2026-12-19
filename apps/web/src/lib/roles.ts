import type { Role } from '../types';

export const ROLE_LABEL: Record<Role, string> = {
  engineer: 'นายช่าง',
  warehouse: 'คลังสินค้า',
  office: 'ออฟฟิศ',
  admin: 'ผู้บริหาร',
};

export const canSeePrice = (role: Role) => role === 'office' || role === 'admin';
