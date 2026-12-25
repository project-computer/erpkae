import {
  createContext,
  useContext,
  type AnchorHTMLAttributes,
  type MouseEvent,
  type ReactNode,
} from 'react';
import type { Navigate, RouterLocation } from '@/shared/types/navigation';

interface NavigationContextValue {
  location: RouterLocation;
  navigate: Navigate;
}

const NavigationContext = createContext<NavigationContextValue | null>(null);

type ProviderProps = NavigationContextValue & { children: ReactNode };

/** Gives shared UI and feature pages access to the app router without importing app code. */
export function NavigationProvider({ location, navigate, children }: ProviderProps) {
  return (
    <NavigationContext.Provider value={{ location, navigate }}>
      {children}
    </NavigationContext.Provider>
  );
}

export function useNavigation(): NavigationContextValue {
  const ctx = useContext(NavigationContext);
  if (!ctx) throw new Error('useNavigation must be used inside NavigationProvider');
  return ctx;
}

type AppLinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & { to: string };

/**
 * Real anchor for browser affordances (new tab, copy link, modifiers), with plain
 * left-clicks handled client-side by the app router.
 */
export function AppLink({ to, onClick, ...rest }: AppLinkProps) {
  const { navigate } = useNavigation();

  const handleClick = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
      return;
    }
    e.preventDefault();
    navigate(to);
  };

  return <a href={to} {...rest} onClick={handleClick} />;
}
