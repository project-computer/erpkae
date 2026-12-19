import type { ReactNode } from 'react';
import type { ThemeMode } from '../hooks/useTheme';
import type { Role } from '../types';
import { Icon, type IconName } from './Icon';

export type Page = 'overview' | 'requisitions' | 'inventory' | 'budget';

const NAV: { id: Page; label: string; short: string; icon: IconName }[] = [
  { id: 'overview', label: 'ภาพรวม', short: 'ภาพรวม', icon: 'overview' },
  { id: 'requisitions', label: 'ใบเบิกวัสดุ', short: 'ใบเบิก', icon: 'requisitions' },
  { id: 'inventory', label: 'คลังวัสดุ', short: 'คลัง', icon: 'inventory' },
  { id: 'budget', label: 'งบประมาณ', short: 'งบ', icon: 'budget' },
];

const ROLES: { id: Role; label: string }[] = [
  { id: 'engineer', label: 'นายช่าง' },
  { id: 'warehouse', label: 'คลังสินค้า' },
  { id: 'office', label: 'ออฟฟิศ' },
  { id: 'admin', label: 'ผู้บริหาร' },
];

const THEMES: { id: ThemeMode; label: string }[] = [
  { id: 'system', label: 'ระบบ' },
  { id: 'light', label: 'สว่าง' },
  { id: 'dark', label: 'มืด' },
];

const THEME_LABEL: Record<ThemeMode, string> = { system: 'ระบบ', light: 'สว่าง', dark: 'มืด' };
const NEXT_THEME: Record<ThemeMode, ThemeMode> = { system: 'light', light: 'dark', dark: 'system' };

type Props = {
  page: Page;
  onNavigate: (page: Page) => void;
  role: Role;
  onRoleChange: (role: Role) => void;
  themeMode: ThemeMode;
  onThemeMode: (mode: ThemeMode) => void;
  pendingCount: number;
  error: string | null;
  onRetry: () => void;
  children: ReactNode;
};

export function AppShell({
  page,
  onNavigate,
  role,
  onRoleChange,
  themeMode,
  onThemeMode,
  pendingCount,
  error,
  onRetry,
  children,
}: Props) {
  const roleSelect = (
    <span className="select-wrap">
      <select
        className="toolbar-select ui-focus"
        value={role}
        aria-label="บทบาท"
        onChange={(e) => onRoleChange(e.target.value as Role)}
      >
        {ROLES.map((r) => (
          <option key={r.id} value={r.id}>
            {r.label}
          </option>
        ))}
      </select>
      <Icon name="chevron" size={14} className="select-chevron" />
    </span>
  );

  return (
    <div className="shell">
      <a className="skip-link ui-press" href="#main">
        ข้ามไปยังเนื้อหา
      </a>

      <aside className="sidebar">
        <div className="side-brand">
          <span className="brand-name" translate="no">
            ERPKAE
          </span>
          <span className="brand-sub">Construction ERP</span>
        </div>

        <nav className="side-nav" aria-label="เมนูหลัก">
          {NAV.map((item) => (
            <button
              key={item.id}
              type="button"
              className="ui-press ui-focus nav-item"
              aria-current={page === item.id ? 'page' : undefined}
              onClick={() => onNavigate(item.id)}
            >
              <Icon name={item.icon} />
              {item.label}
              {item.id === 'requisitions' && pendingCount > 0 && (
                <span className="nav-count">{pendingCount}</span>
              )}
            </button>
          ))}
        </nav>

        <div className="side-foot">
          <div className="side-controls">
            {roleSelect}
            <div className="theme-seg" role="group" aria-label="ธีม">
              {THEMES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className="ui-press ui-focus theme-btn"
                  aria-pressed={themeMode === t.id}
                  onClick={() => onThemeMode(t.id)}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>
          <span className={`api-state ${error ? 'is-off' : 'is-on'}`}>
            <span className="api-dot" aria-hidden="true" />
            {error ? 'API ขัดข้อง' : 'API ออนไลน์'}
          </span>
          <p className="side-note">เดโม · ข้อมูลตัวอย่าง</p>
        </div>
      </aside>

      <div className="shell-main">
        <header className="mobile-header">
          <span className="brand-name" translate="no">
            ERPKAE
          </span>
          <div className="mobile-controls">
            <span className={`api-state ${error ? 'is-off' : 'is-on'}`}>
              <span className="api-dot" aria-hidden="true" />
              <span className="sr-only">{error ? 'API ขัดข้อง' : 'API ออนไลน์'}</span>
            </span>
            {roleSelect}
            <button
              type="button"
              className="ui-press ui-focus toolbar-btn"
              onClick={() => onThemeMode(NEXT_THEME[themeMode])}
              aria-label={`ธีม ${THEME_LABEL[themeMode]} แตะเพื่อเปลี่ยน`}
            >
              {THEME_LABEL[themeMode]}
            </button>
          </div>
        </header>

        <main className="page" id="main" tabIndex={-1}>
          {error && (
            <div className="alert" role="alert">
              <span className="alert-mark" aria-hidden="true">
                !
              </span>
              <span className="alert-text">{error}</span>
              <button
                type="button"
                className="ui-press ui-focus btn btn-sm btn-secondary"
                onClick={onRetry}
              >
                ลองอีกครั้ง
              </button>
            </div>
          )}
          {children}
        </main>
      </div>

      <nav className="mobile-nav" aria-label="เมนูมือถือ">
        {NAV.map((item) => (
          <button
            key={item.id}
            type="button"
            className="ui-press mobile-nav-btn"
            aria-current={page === item.id ? 'page' : undefined}
            onClick={() => onNavigate(item.id)}
          >
            <Icon name={item.icon} size={18} />
            {item.short}
          </button>
        ))}
      </nav>
    </div>
  );
}
