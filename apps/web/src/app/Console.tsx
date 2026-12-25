import { useCallback, useEffect, useMemo, useState } from 'react';
import { ChangePasswordDialog, ROLE_LABEL, useAuth } from '@/modules/auth';
import { useProjects } from '@/modules/budget';
import { useInventory } from '@/modules/inventory';
import { useRequisitions, type Requisition } from '@/modules/requisitions';
import { ToastStack } from '@/shared/components/ui/Toast';
import { AppShell } from '@/shared/layouts/AppShell';
import { NavigationProvider } from '@/shared/lib/navigation';
import type { NavItem } from '@/shared/types/navigation';
import { useTheme } from './providers/ThemeProvider';
import { appRoutes, defaultRoute, useAppRouter } from './router';

const EMPTY_REQUISITIONS: Requisition[] = [];

/** Authenticated application: route guard, navigation, global query state and page outlet. */
export function Console() {
  const { user, signOut } = useAuth();
  const { mode, setMode } = useTheme();
  const { location, route, navigate } = useAppRouter();
  const [passwordOpen, setPasswordOpen] = useState(false);
  const projectsQuery = useProjects();
  const inventoryQuery = useInventory();
  const requisitionsQuery = useRequisitions();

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

  const pendingCount = useMemo(
    () =>
      (requisitionsQuery.data ?? EMPTY_REQUISITIONS).filter(
        (r) => r.status === 'pending_admin' || r.status === 'pending_warehouse'
      ).length,
    [requisitionsQuery.data]
  );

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

  const queryError = requisitionsQuery.error ?? projectsQuery.error ?? inventoryQuery.error;
  const error = queryError
    ? queryError instanceof Error
      ? queryError.message
      : 'โหลดข้อมูลไม่สำเร็จ'
    : null;

  const retry = useCallback(() => {
    void Promise.all([
      projectsQuery.refetch(),
      inventoryQuery.refetch(),
      requisitionsQuery.refetch(),
    ]);
  }, [projectsQuery, inventoryQuery, requisitionsQuery]);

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
        >
          <Page />
        </AppShell>
      </NavigationProvider>
      <ChangePasswordDialog open={passwordOpen} onClose={() => setPasswordOpen(false)} />
      <ToastStack />
    </>
  );
}
