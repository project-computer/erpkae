import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Icon } from '@/shared/components/ui/Icon';
import { ErrorState } from '@/shared/components/ui/ErrorState';
import { ThemeControl } from '@/shared/components/ui/ThemeControl';
import { AppLink } from '@/shared/lib/navigation';
import type { NavItem } from '@/shared/types/navigation';
import type { ThemeMode } from '@/shared/types/theme';

/** What `/health` says about the deployment; `demo` is null until the API has answered. */
export type ApiStatus = { online: boolean; checking: boolean; demo: boolean | null };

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
  api: ApiStatus;
  children: ReactNode;
};

const NAV_ITEM =
  'ui-press ui-focus relative flex h-10 shrink-0 cursor-pointer items-center gap-3 rounded-[10px] border-0 bg-transparent px-3 text-left font-sans text-[13.5px] font-medium text-sub no-underline transition-colors duration-[var(--motion-hover)] ease-color before:absolute before:top-1/2 before:left-0 before:h-5 before:w-[3px] before:-translate-y-1/2 before:rounded-r-full before:bg-action before:opacity-0 before:transition-opacity before:duration-[var(--motion-hover)] hover:bg-accent hover:text-on-accent aria-[current=page]:bg-accent aria-[current=page]:font-semibold aria-[current=page]:text-on-accent aria-[current=page]:before:opacity-100';

const QUIET_BUTTON =
  'ui-press ui-focus inline-flex h-8 shrink-0 cursor-pointer items-center justify-center rounded-[9px] border border-line bg-surface px-3 font-sans text-caption font-medium text-sub transition-colors duration-[var(--motion-hover)] ease-color hover:border-line-strong hover:bg-raised hover:text-ink';

/** Application chrome shared by every module: sidebar, topbar with breadcrumbs, mobile drawer and error banner. */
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
  api,
  children,
}: Props) {
  const [mobileNav, setMobileNav] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  // A failed request outrules the health check; while /health is pending the state is "checking".
  const apiDown = error !== null || (!api.checking && !api.online);
  const activeItem = nav.find((item) => item.id === page);

  const focusMenuButton = () => {
    requestAnimationFrame(() => menuButtonRef.current?.focus());
  };

  // The mobile drawer is a temporary surface: Escape closes it, focus moves into it on open,
  // Tab wraps inside it, and the page behind is inert while it is open.
  useEffect(() => {
    if (!mobileNav) return;
    closeButtonRef.current?.focus();
    const sidebar = document.getElementById('app-sidebar');
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileNav(false);
        focusMenuButton();
        return;
      }
      if (event.key !== 'Tab' || !sidebar) return;
      const items = [...sidebar.querySelectorAll<HTMLElement>('a[href], button:not([disabled])')];
      if (items.length === 0) return;
      const first = items[0]!;
      const last = items[items.length - 1]!;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileNav]);

  // Lock page scroll while the drawer is open; leaving the mobile layout closes it.
  useEffect(() => {
    if (!mobileNav) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [mobileNav]);

  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 1024px)');
    const onChange = () => {
      if (desktop.matches) setMobileNav(false);
    };
    desktop.addEventListener('change', onChange);
    return () => desktop.removeEventListener('change', onChange);
  }, []);

  const closeMobileNav = () => {
    setMobileNav(false);
    focusMenuButton();
  };

  const statusText = error
    ? 'API ขัดข้อง'
    : api.checking
      ? 'กำลังตรวจสอบ API'
      : api.online
        ? 'API ออนไลน์'
        : 'API ขัดข้อง';

  return (
    <div className="min-h-dvh bg-canvas lg:grid lg:grid-cols-[var(--sidebar-w)_minmax(0,1fr)]">
      <a
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-control focus:border focus:border-line-strong focus:bg-surface focus:px-3 focus:py-2 focus:text-label focus:font-semibold focus:text-ink"
        href="#main"
      >
        ข้ามไปเนื้อหา
      </a>

      {mobileNav && (
        <button
          type="button"
          className="fixed inset-0 z-40 cursor-default border-0 bg-[var(--overlay)] p-0 lg:hidden"
          onClick={closeMobileNav}
          aria-label="ปิดเมนูนำทาง"
        />
      )}

      <aside
        id="app-sidebar"
        className={`fixed inset-y-0 left-0 z-50 flex w-[var(--sidebar-w)] flex-col border-r border-line bg-surface px-4 pt-5 pb-4 transition-transform duration-200 ease-standard lg:sticky lg:top-0 lg:z-auto lg:h-dvh lg:translate-x-0 ${
          mobileNav ? 'translate-x-0 shadow-pop lg:shadow-none' : '-translate-x-full max-lg:invisible'
        }`}
      >
        <div className="flex items-center gap-3 px-1.5 pb-6">
          <img
            src="/favicon.svg"
            alt=""
            className="h-10 w-10 flex-none rounded-[11px] shadow-sm ring-1 ring-line"
            aria-hidden="true"
          />
          <div className="min-w-0">
            <strong
              className="block text-[17px] leading-tight font-bold tracking-[0.01em] text-ink"
              translate="no"
            >
              ERPKAE
            </strong>
            <span className="mt-0.5 block text-caption text-sub">Construction ERP</span>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            className="ui-press ui-focus ml-auto grid h-9 w-9 flex-none cursor-pointer place-items-center rounded-[10px] border border-line bg-surface text-sub transition-colors duration-[var(--motion-hover)] ease-color hover:border-line-strong hover:text-ink lg:hidden"
            onClick={closeMobileNav}
            aria-label="ปิดเมนู"
          >
            <Icon name="close" size={18} />
          </button>
        </div>

        <p className="px-3 pb-2 text-[11px] font-semibold tracking-[0.08em] text-faint uppercase">
          เมนูหลัก
        </p>
        <nav className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto" aria-label="เมนูหลัก">
          {nav.map((item) => (
            <AppLink
              key={item.id}
              to={item.path}
              className={NAV_ITEM}
              aria-current={page === item.id ? 'page' : undefined}
              onClick={() => {
                if (!mobileNav) return;
                setMobileNav(false);
                requestAnimationFrame(() => document.getElementById('main')?.focus());
              }}
            >
              <Icon name={item.icon} size={19} />
              <span className="min-w-0 flex-1 overflow-hidden text-ellipsis whitespace-nowrap">
                {item.label}
              </span>
              {item.badge !== undefined && item.badge > 0 && (
                <span className="ml-auto rounded-pill bg-surface px-2 py-0.5 font-mono text-[11px] font-semibold text-sub tabular-nums shadow-sm">
                  {item.badge}
                </span>
              )}
            </AppLink>
          ))}
        </nav>

        <div className="mt-auto pt-4">
          <div className="rounded-[14px] border border-line bg-canvas p-3">
            <div className="flex items-center gap-2.5">
              <span
                className="grid h-9 w-9 flex-none place-items-center rounded-[10px] bg-action text-[13px] font-bold text-on-action"
                aria-hidden="true"
              >
                {user.name.trim().charAt(0) || '?'}
              </span>
              <div className="min-w-0 flex-1">
                <strong className="block overflow-hidden text-ellipsis whitespace-nowrap text-[13px] font-semibold text-ink">
                  {user.name}
                </strong>
                <span className="mt-0.5 block text-caption text-sub">{user.roleLabel}</span>
              </div>
              <button
                type="button"
                className={`${QUIET_BUTTON} h-8 px-2.5`}
                onClick={onLogout}
                aria-label="ออกจากระบบ"
                title="ออกจากระบบ"
              >
                ออก
              </button>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-caption text-sub">
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <span
                  className={`h-1.5 w-1.5 shrink-0 rounded-pill ${
                    apiDown ? 'bg-danger' : api.checking ? 'bg-line-strong' : 'bg-positive'
                  }`}
                  aria-hidden="true"
                />
                {statusText}
              </span>
              {api.demo !== null && (
                <>
                  <span aria-hidden="true" className="opacity-50">
                    ·
                  </span>
                  <span className="whitespace-nowrap">{api.demo ? 'ข้อมูลตัวอย่าง' : 'ข้อมูลจริง'}</span>
                </>
              )}
            </div>
            <button
              type="button"
              className="ui-press ui-focus mt-2.5 inline-flex h-8 w-full cursor-pointer items-center justify-center rounded-[9px] border border-line bg-surface px-2 text-caption font-medium text-sub transition-colors duration-[var(--motion-hover)] ease-color hover:border-line-strong hover:text-ink"
              onClick={onChangePassword}
              aria-label="เปลี่ยนรหัสผ่าน"
              title="เปลี่ยนรหัสผ่าน"
            >
              เปลี่ยนรหัสผ่าน
            </button>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-col" inert={mobileNav}>
        <header className="sticky top-0 z-30 flex h-[var(--topbar-h)] items-center gap-3 border-b border-line bg-surface px-4 sm:px-6 lg:px-8">
          <button
            ref={menuButtonRef}
            type="button"
            className="ui-press ui-focus grid h-9 w-9 flex-none cursor-pointer place-items-center rounded-[10px] border border-line bg-surface text-ink transition-colors duration-[var(--motion-hover)] ease-color hover:bg-raised lg:hidden"
            onClick={() => setMobileNav(true)}
            aria-label="เปิดเมนูนำทาง"
            aria-expanded={mobileNav}
            aria-controls="app-sidebar"
          >
            <Icon name="menu" size={19} />
          </button>
          <img
            src="/favicon.svg"
            alt=""
            className="h-8 w-8 flex-none rounded-[9px] lg:hidden"
            aria-hidden="true"
          />
          <nav
            className="flex min-w-0 flex-1 items-center gap-2 text-caption text-sub"
            aria-label="เส้นทางปัจจุบัน"
          >
            <span
              className="hidden overflow-hidden text-ellipsis whitespace-nowrap lg:inline"
              translate="no"
            >
              ERPKAE
            </span>
            <span className="hidden opacity-40 lg:inline" aria-hidden="true">
              /
            </span>
            <strong className="min-w-0 overflow-hidden text-ellipsis whitespace-nowrap text-[15px] font-semibold text-ink">
              {activeItem?.label ?? page}
            </strong>
          </nav>
          <div className="flex flex-none items-center gap-2.5">
            <span className="hidden items-center gap-1.5 rounded-pill border border-line bg-canvas px-3 py-1.5 text-caption font-medium whitespace-nowrap text-sub xl:inline-flex">
              <span
                className={`h-1.5 w-1.5 shrink-0 rounded-pill ${
                  apiDown ? 'bg-danger' : api.checking ? 'bg-line-strong' : 'bg-positive'
                }`}
                aria-hidden="true"
              />
              {statusText}
              {api.demo !== null && (
                <>
                  <span aria-hidden="true" className="opacity-50">
                    ·
                  </span>
                  <span>{api.demo ? 'ข้อมูลตัวอย่าง' : 'ข้อมูลจริง'}</span>
                </>
              )}
            </span>
            <ThemeControl mode={themeMode} onChange={onThemeMode} />
          </div>
        </header>

        <main
          className="mx-auto w-full max-w-[var(--content-max)] px-[var(--page-pad)] py-8 pb-16 max-lg:px-6 max-lg:py-7 max-mobile:px-[var(--page-pad-mobile)] max-mobile:py-6"
          id="main"
          tabIndex={-1}
        >
          {error && <ErrorState className="mb-5" message={error} onRetry={onRetry} />}
          {children}
        </main>
      </div>
    </div>
  );
}
