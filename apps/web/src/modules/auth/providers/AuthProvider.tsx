import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, type ReactNode } from 'react';
import { useAuthStore } from '@/app/store/authStore';
import { UNAUTHORIZED_EVENT } from '@/shared/constants/storage';
import { getToken, setToken } from '@/shared/lib/apiClient';
import { authApi } from '../api/authApi';
import { AuthContext, type AuthContextValue } from '../context';

/** Restores a stored token, exposes sign-in/sign-out and clears role-scoped caches on auth changes. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const user = useAuthStore((state) => state.user);
  const checking = useAuthStore((state) => state.checking);
  const setUser = useAuthStore((state) => state.setUser);
  const setChecking = useAuthStore((state) => state.setChecking);
  const reset = useAuthStore((state) => state.reset);
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!getToken()) {
      setChecking(false);
      return;
    }
    let alive = true;
    authApi
      .me()
      .then((nextUser) => {
        if (alive) setUser(nextUser);
      })
      .catch(() => {
        /* 401 clears the token and raises the unauthorized event */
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
      const res = await authApi.login(username, password);
      queryClient.clear();
      setToken(res.token);
      setUser(res.user);
    },
    [queryClient, setUser]
  );

  const signOut = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      /* the local session is cleared regardless */
    }
    setToken(null);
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
