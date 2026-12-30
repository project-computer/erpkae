import type { ComponentType, LazyExoticComponent } from 'react';
import type { IconName } from '@/shared/components/ui/Icon';

/** A page owned by a feature module and mounted by the app router. */
export interface AppRoute<TRole extends string = string> {
  id: string;
  path: string;
  title: string;
  navLabel: string;
  navShortLabel: string;
  icon: IconName;
  roles: readonly TRole[];
  component: ComponentType | LazyExoticComponent<ComponentType>;
}

/** The subset of a route the application shell needs to draw navigation. */
export interface NavItem {
  id: string;
  path: string;
  label: string;
  shortLabel: string;
  icon: IconName;
  badge?: number;
}

export interface RouterLocation {
  pathname: string;
  search: string;
}

export type NavigateOptions = { replace?: boolean };

export type Navigate = (to: string, options?: NavigateOptions) => void;
