import { create } from 'zustand';
import type { User } from '@/modules/auth';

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
  // The session is an HttpOnly cookie that script cannot see, so the app always starts by asking
  // the API (`GET /api/auth/me`) before it decides between the console and the login card.
  checking: true,
  setUser: (user) => set({ user }),
  setChecking: (checking) => set({ checking }),
  reset: () => set({ user: null, checking: false }),
}));
