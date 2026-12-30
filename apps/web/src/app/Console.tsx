import { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { ChangePasswordDialog, ROLE_LABEL, useAuth } from '@/modules/auth';
import { useSelectedProject } from '@/modules/budget';
import { DASHBOARD_OPEN_ROWS } from '@/modules/dashboard/hooks/useDashboardData';
import { useRequisitions } from '@/modules/requisitions';
import { SKELETON } from '@/shared/components/ui/styles';
import { ToastStack } from '@/shared/components/ui/Toast';
import { useHealth } from '@/shared/hooks/useHealth';
import { AppShell } from '@/shared/layouts/AppShell';
import { errorMessage } from '@/shared/lib/errors';
import { NavigationProvider } from '@/shared/lib/navigation';
import type { NavItem } from '@/shared/types/navigation';
import { useTheme } from './providers/ThemeProvider';
import { appRoutes, defaultRoute, useAppRouter } from './router';

/** Authenticated application: route guard, navigation, global query state and page outlet. */
export function Console() {
  const { user, signOut } = useAuth();
  const { mode, setMode } = useTheme();
  const { location, route, navigate } = useAppRouter();
  const [passwordOpen, setPasswordOpen] = useState(false);
  const { project, error: projectsError, refetch: refetchProjects } = useSelectedProject();
  const projectId = project?.id;
  // The badge reads counts.open from the same open-list query the Dashboard uses, so both share one
  // cache entry instead of issuing two nearly identical requests.
  const openQuery = useRequisitions(
    { projectId, status: 'open', limit: DASHBOARD_OPEN_ROWS },
    { enabled: projectId !== undefined }
  );
  const { health, online, checking, refresh: refreshHealth } = useHealth();

  const role = user?.role ?? 'engineer';
  const allowedRoutes = useMemo(
    () => appRoutes.filter((item) => item.roles.includes(role)),
    [role]
  );
  const canViewRoute = route.roles.includes(role);
  const fallbackRoute = allowedRoutes[0] ?? defaultRoute;
  const activeRoute = canViewRoute ? route : fallbackRoute;

  useEffect(() => {
    if (!canViewRoute) navigate(fallbackRoute.path, { replace: true });
  }, [canViewRoute, fallbackRoute.path, navigate]);

  const pendingCount = openQuery.data?.counts.open ?? 0;

  const nav: NavItem[] = useMemo(
    () =>
      allowedRoutes.map((item) => ({
        id: item.id,
        path: item.path,
        label: item.navLabel,
        shortLabel: item.navShortLabel,
        icon: item.icon,
        badge: item.id === 'requisitions' ? pendingCount : undefined,
      })),
    [allowedRoutes, pendingCount]
  );

  const queryError = projectsError ?? openQuery.error;
  const healthDown = !checking && !online;
  const error = queryError
    ? errorMessage(queryError, 'โหลดข้อมูลไม่สำเร็จ')
    : healthDown
      ? 'ไม่สามารถเชื่อมต่อ API ได้'
      : null;

  const refetchOpen = openQuery.refetch;
  const retry = useCallback(() => {
    void Promise.all([refetchProjects(), refetchOpen(), refreshHealth()]);
  }, [refetchProjects, refetchOpen, refreshHealth]);

  if (!user) return null;

  const Page = activeRoute.component;

  return (
    <>
      <NavigationProvider location={location} navigate={navigate}>
        <AppShell
          page={activeRoute.id}
          nav={nav}
          user={{ name: user.name, roleLabel: ROLE_LABEL[user.role] }}
          onLogout={() => void signOut()}
          onChangePassword={() => setPasswordOpen(true)}
          themeMode={mode}
          onThemeMode={setMode}
          error={error}
          onRetry={retry}
          api={{ online, checking, demo: health ? health.demo : null }}
        >
          <Suspense
            fallback={
              <div className="flex flex-col gap-4" aria-busy="true" aria-live="polite">
                <span className="sr-only">กำลังโหลดหน้า</span>
                <div className={`${SKELETON} h-[104px] rounded-[12px]`} />
                <div className={`${SKELETON} h-[280px] rounded-[12px]`} />
              </div>
            }
          >
            <Page />
          </Suspense>
        </AppShell>
      </NavigationProvider>
      <ChangePasswordDialog open={passwordOpen} onClose={() => setPasswordOpen(false)} />
      <ToastStack />
    </>
  );
}
