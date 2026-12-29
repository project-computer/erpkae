import { useCallback, useEffect, useState } from 'react';
import type { Role } from '@/modules/auth';
import { budgetRoutes } from '@/modules/budget';
import { dashboardRoutes } from '@/modules/dashboard';
import { inventoryRoutes } from '@/modules/inventory';
import { requisitionsRoutes } from '@/modules/requisitions';
import { usersRoutes } from '@/modules/users';
import type {
  AppRoute,
  Navigate,
  NavigateOptions,
  RouterLocation,
} from '@/shared/types/navigation';

/** Combined route table. Each feature module owns its own entries (path, title, roles, page). */
export const appRoutes: AppRoute<Role>[] = [
  ...dashboardRoutes,
  ...requisitionsRoutes,
  ...inventoryRoutes,
  ...budgetRoutes,
  ...usersRoutes,
];

export const defaultRoute = dashboardRoutes[0]!;

export function normalizePath(pathname: string): string {
  return pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
}

export function matchRoute(pathname: string): AppRoute<Role> | null {
  const normalized = normalizePath(pathname);
  if (normalized === '/') return defaultRoute;
  return appRoutes.find((route) => route.path === normalized) ?? null;
}

function readLocation(): RouterLocation {
  return { pathname: window.location.pathname, search: window.location.search };
}

/**
 * Small History API router: matches the current path against module routes, keeps
 * `/` and unknown paths canonical, and mirrors the location for {@link NavigationProvider}.
 */
export function useAppRouter() {
  const [location, setLocation] = useState<RouterLocation>(readLocation);
  const matched = matchRoute(location.pathname);
  const route = matched ?? defaultRoute;

  // Keep the address bar canonical: `/`, trailing slashes and unknown paths resolve to a route.
  useEffect(() => {
    if (location.pathname !== route.path) {
      const href = `${route.path}${location.search}`;
      window.history.replaceState(null, '', href);
      setLocation({ pathname: route.path, search: location.search });
    }
  }, [location.pathname, location.search, route.path]);

  useEffect(() => {
    document.title = `${route.title} · ERPKAE Construction ERP`;
  }, [route.title]);

  useEffect(() => {
    const onPopState = () => setLocation(readLocation());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback<Navigate>(
    (to: string, options?: NavigateOptions) => {
      const url = new URL(to, window.location.origin);
      const next: RouterLocation = {
        pathname: normalizePath(url.pathname),
        search: url.search,
      };
      if (next.pathname === location.pathname && next.search === location.search) return;
      const href = `${next.pathname}${next.search}`;
      if (options?.replace) window.history.replaceState(null, '', href);
      else window.history.pushState(null, '', href);
      setLocation(next);
    },
    [location.pathname, location.search]
  );

  return { location, route, navigate };
}
