import { useCallback, useEffect, useState } from 'react';
import { api, getToken, setToken } from '../api';
import type { User } from '../types';

/** Session state: restores a stored token, exposes sign-in and sign-out. */
export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [checking, setChecking] = useState(() => Boolean(getToken()));

  useEffect(() => {
    if (!getToken()) return;
    let alive = true;
    api
      .me()
      .then((u) => {
        if (alive) setUser(u);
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
  }, []);

  useEffect(() => {
    const onUnauthorized = () => setUser(null);
    window.addEventListener('erpkae:unauthorized', onUnauthorized);
    return () => window.removeEventListener('erpkae:unauthorized', onUnauthorized);
  }, []);

  const signIn = useCallback(async (username: string, password: string) => {
    const res = await api.login(username, password);
    setToken(res.token);
    setUser(res.user);
  }, []);

  const signOut = useCallback(async () => {
    try {
      await api.logout();
    } catch {
      /* the local session is cleared regardless */
    }
    setToken(null);
    setUser(null);
  }, []);

  return { user, checking, signIn, signOut };
}
