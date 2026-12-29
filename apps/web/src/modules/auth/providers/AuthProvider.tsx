import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, type ReactNode } from 'react';
import { useAuthStore } from '@/app/store/authStore';
import { UNAUTHORIZED_EVENT } from '@/shared/constants/storage';
import { authApi } from '../api/authApi';
import { AuthContext, type AuthContextValue } from '../context';

/**
 * Checks for an existing session on open, exposes sign-in/sign-out and clears role-scoped caches on
 * auth changes. The session itself is an HttpOnly cookie owned by the API; this provider only
 * mirrors "who is signed in" for the UI.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const user = useAuthStore((state) => state.user);
  const checking = useAuthStore((state) => state.checking);
  const setUser = useAuthStore((state) => state.setUser);
  const setChecking = useAuthStore((state) => state.setChecking);
  const reset = useAuthStore((state) => state.reset);
  const queryClient = useQueryClient();

  useEffect(() => {
    let alive = true;
    authApi
      .me()
      .then((nextUser) => {
        if (alive) setUser(nextUser);
      })
      .catch(() => {
        /* No session (401), or the API cannot be reached: both leave the login card in place. */
      })
      .finally(() => {
        if (alive) setChecking(false);
      });
    return () => {
      alive = false;
    };
  }, [setChecking, setUser]);

  useEffect(() => {
    const onUnauthorized = () => {
      reset();
      queryClient.clear();
    };
    window.addEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
  }, [queryClient, reset]);

  const signIn = useCallback(
    async (username: string, password: string) => {
      // The API sets the session cookie; only the user profile comes back in the body.
      const { user: signedIn } = await authApi.login(username, password);
      queryClient.clear();
      setUser(signedIn);
    },
    [queryClient, setUser]
  );

  const signOut = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      /* the local session is cleared regardless */
    }
    reset();
    queryClient.clear();
  }, [queryClient, reset]);

  const changePassword = useCallback(
    (currentPassword: string, newPassword: string) =>
      authApi.changePassword(currentPassword, newPassword).then(() => undefined),
    []
  );

  const value = useMemo<AuthContextValue>(
    () => ({ user, checking, signIn, signOut, changePassword }),
    [user, checking, signIn, signOut, changePassword]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
