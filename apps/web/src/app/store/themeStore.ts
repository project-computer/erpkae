import { create } from 'zustand';
import { STORAGE_KEYS } from '@/shared/constants/storage';
import { isThemeMode, type ThemeMode } from '@/shared/types/theme';

const initialMode = (): ThemeMode => {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.theme);
    return isThemeMode(saved) ? saved : 'system';
  } catch {
    return 'system';
  }
};

interface ThemeState {
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
}

/** Persisted UI preference; the DOM application happens in ThemeProvider. */
export const useThemeStore = create<ThemeState>((set) => ({
  mode: initialMode(),
  setMode: (mode) => {
    try {
      localStorage.setItem(STORAGE_KEYS.theme, mode);
    } catch {
      /* storage can be unavailable in private mode; the in-memory mode still applies */
    }
    set({ mode });
  },
}));
