import { create } from 'zustand';
import type { User } from '@/modules/auth';
import { getToken } from '@/shared/lib/apiClient';

interface AuthState {
  user: User | null;
  checking: boolean;
  setUser: (user: User) => void;
  setChecking: (checking: boolean) => void;
  reset: () => void;
}

/** Client-only session state; server data lives in TanStack Query. */
export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  checking: Boolean(getToken()),
  setUser: (user) => set({ user }),
  setChecking: (checking) => set({ checking }),
  reset: () => set({ user: null, checking: false }),
}));
