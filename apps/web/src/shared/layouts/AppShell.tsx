import type { ReactNode } from 'react';
import { Icon, type IconName } from '@/shared/components/ui/Icon';
import { ThemeControl } from '@/shared/components/ui/ThemeControl';
import { btn } from '@/shared/components/ui/styles';
import { AppLink } from '@/shared/lib/navigation';
import type { NavItem } from '@/shared/types/navigation';
import type { ThemeMode } from '@/shared/types/theme';

const THEME_LABEL: Record<ThemeMode, string> = { system: 'ระบบ', light: 'สว่าง', dark: 'มืด' };
const THEME_ICON: Record<ThemeMode, IconName> = { system: 'system', light: 'light', dark: 'dark' };
const NEXT_THEME: Record<ThemeMode, ThemeMode> = { system: 'light', light: 'dark', dark: 'system' };

type Props = {
  page: string;
  nav: NavItem[];
  user: { name: string; roleLabel: string };
  onLogout: () => void;
  onChangePassword: () => void;
  themeMode: ThemeMode;
  onThemeMode: (mode: ThemeMode) => void;
  error: string | null;
  onRetry: () => void;
  children: ReactNode;
};

/** Application chrome shared by every module: sidebar, mobile header/nav and error banner. */
export function AppShell({
  page,
  nav,
  user,
  onLogout,
  onChangePassword,
  themeMode,
  onThemeMode,
  error,
  onRetry,
  children,
}: Props) {
  return (
    <div className="grid min-h-dvh grid-cols-[var(--sidebar-w)_minmax(0,1fr)] max-lg:grid-cols-1">
      <a
        className="fixed -top-12 left-3 z-[100] rounded-control border border-line-strong bg-surface px-3 py-2 text-label font-semibold text-ink transition-[top,border-color,background-color,transform] duration-[var(--motion-hover)] ease-standard hover:border-ink hover:bg-muted focus:top-3 active:[transform:scale(0.98)] active:border-ink active:bg-muted"
        href="#main"
      >
        ข้ามไปยังเนื้อหา
      </a>

      <aside className="sticky top-0 flex h-dvh flex-col border-r border-line bg-surface px-3 pt-5 pb-4 max-lg:hidden">
        <div className="flex flex-col gap-0.5 px-2.5 pb-5">
          <span className="text-h2 font-bold tracking-[0.04em]" translate="no">
            ERPKAE
          </span>
          <span className="text-caption text-sub">Construction ERP</span>
        </div>

        <nav className="flex flex-col gap-0.5" aria-label="เมนูหลัก">
          {nav.map((item) => (
            <AppLink
              key={item.id}
              to={item.path}
              className="ui-press ui-focus flex h-9 cursor-pointer items-center gap-3 rounded-control border-0 bg-transparent px-2.5 text-left font-sans text-small font-medium text-sub no-underline transition-colors duration-[var(--motion-hover)] ease-color hover:bg-muted hover:text-ink aria-[current=page]:bg-muted aria-[current=page]:font-semibold aria-[current=page]:text-ink"
              aria-current={page === item.id ? 'page' : undefined}
            >
              <Icon
                name={item.icon}
                className={page === item.id ? 'text-sage-strong' : undefined}
              />
              {item.label}
              {item.badge !== undefined && item.badge > 0 && (
                <span className="ml-auto font-mono text-caption font-medium text-sub tabular-nums">
                  {item.badge}
                </span>
              )}
            </AppLink>
          ))}
        </nav>

        <div className="mt-auto flex flex-col gap-2.5 border-t border-line pt-4">
          <div className="flex items-start justify-between gap-2 px-0.5">
            <div className="min-w-0">
              <div className="overflow-hidden text-label font-semibold text-ellipsis whitespace-nowrap">
                {user.name}
              </div>
              <div className="mt-0.5 text-caption text-sub">{user.roleLabel}</div>
            </div>
            <button
              type="button"
              className="ui-press ui-focus -mr-1.5 inline-flex h-7 shrink-0 cursor-pointer items-center rounded-control border-0 bg-transparent px-1.5 font-sans text-caption font-semibold text-sub transition-colors duration-[var(--motion-hover)] ease-color hover:bg-muted hover:text-ink"
              onClick={onLogout}
              aria-label="ออกจากระบบ"
              title="ออกจากระบบ"
            >
              ออก
            </button>
          </div>
          <div className="flex items-center justify-between gap-2">
            <ThemeControl mode={themeMode} onChange={onThemeMode} />
            <button
              type="button"
              className="ui-press ui-focus -mr-1.5 inline-flex h-7 shrink-0 cursor-pointer items-center rounded-control border-0 bg-transparent px-1.5 font-sans text-caption font-medium whitespace-nowrap text-sub transition-colors duration-[var(--motion-hover)] ease-color hover:bg-muted hover:text-ink"
              onClick={onChangePassword}
              aria-label="เปลี่ยนรหัสผ่าน"
              title="เปลี่ยนรหัสผ่าน"
            >
              เปลี่ยนรหัสผ่าน
            </button>
          </div>
          <div className="flex items-center gap-2 px-0.5 text-caption text-sub">
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span
                className={`h-1.5 w-1.5 shrink-0 rounded-pill ${error ? 'bg-danger' : 'bg-sage'}`}
                aria-hidden="true"
              />
              {error ? 'API ขัดข้อง' : 'API ออนไลน์'}
            </span>
            <span aria-hidden="true" className="opacity-50">
              ·
            </span>
            <span className="whitespace-nowrap">ข้อมูลตัวอย่าง</span>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className="hidden max-lg:sticky max-lg:top-0 max-lg:z-30 max-lg:flex max-lg:h-[var(--topbar-h)] max-lg:items-center max-lg:gap-2 max-lg:border-b max-lg:border-line max-lg:bg-surface max-lg:px-4">
          <span className="text-h2 font-bold tracking-[0.04em]" translate="no">
            ERPKAE
          </span>
          <div className="max-lg:ml-auto max-lg:flex max-lg:items-center max-lg:gap-2">
            <span className="whitespace-nowrap text-caption font-semibold text-sub">
              {user.roleLabel}
            </span>
            <button
              type="button"
              className="ui-press ui-focus inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-control border border-line bg-surface text-ink transition-colors duration-[var(--motion-hover)] ease-color hover:border-line-strong"
              onClick={() => onThemeMode(NEXT_THEME[themeMode])}
              aria-label={`ธีม ${THEME_LABEL[themeMode]} แตะเพื่อเปลี่ยน`}
              title={`ธีม ${THEME_LABEL[themeMode]}`}
            >
              <Icon name={THEME_ICON[themeMode]} />
            </button>
            <button
              type="button"
              className="ui-press ui-focus h-8 cursor-pointer rounded-control border border-line bg-surface px-2 font-sans text-label font-semibold whitespace-nowrap text-ink transition-colors duration-[var(--motion-hover)] ease-color hover:border-line-strong"
              onClick={onChangePassword}
              aria-label="เปลี่ยนรหัสผ่าน"
            >
              รหัส
            </button>
            <button
              type="button"
              className="ui-press ui-focus h-8 cursor-pointer rounded-control border border-line bg-surface px-2.5 font-sans text-label font-semibold whitespace-nowrap text-ink transition-colors duration-[var(--motion-hover)] ease-color hover:border-line-strong"
              onClick={onLogout}
            >
              ออก
            </button>
          </div>
        </header>

        <main
          className="mx-auto w-full max-w-[var(--content-max)] px-[var(--page-pad)] pt-8 pb-12 max-lg:pb-[88px] max-mobile:px-[var(--page-pad-mobile)] max-mobile:pt-5 max-mobile:pb-[88px]"
          id="main"
          tabIndex={-1}
        >
          {error && (
            <div
              className="mb-6 flex items-center gap-2.5 rounded-control border border-[color-mix(in_srgb,var(--destructive)_25%,transparent)] bg-danger-soft px-3 py-2 text-small text-danger"
              role="alert"
            >
              <span
                className="grid h-[18px] w-[18px] shrink-0 place-items-center rounded-pill border border-current font-mono text-[11px] font-semibold"
                aria-hidden="true"
              >
                !
              </span>
              <span className="min-w-0 flex-1">{error}</span>
              <button type="button" className={btn('alert', 'sm')} onClick={onRetry}>
                ลองอีกครั้ง
              </button>
            </div>
          )}
          {children}
        </main>
      </div>

      <nav
        className="fixed inset-x-0 bottom-0 z-40 hidden border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] max-lg:flex"
        aria-label="เมนูมือถือ"
      >
        {nav.map((item) => (
          <AppLink
            key={item.id}
            to={item.path}
            className="ui-press flex min-h-14 flex-1 cursor-pointer flex-col items-center justify-center gap-[3px] border-0 bg-transparent font-sans text-label font-medium text-sub no-underline aria-[current=page]:font-semibold aria-[current=page]:text-ink"
            aria-current={page === item.id ? 'page' : undefined}
          >
            <Icon
              name={item.icon}
              size={18}
              className={page === item.id ? 'text-sage-strong' : undefined}
            />
            {item.shortLabel}
          </AppLink>
        ))}
      </nav>
    </div>
  );
}
