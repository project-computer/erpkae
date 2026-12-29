import { create } from 'zustand';
import { STORAGE_KEYS } from '@/shared/constants/storage';

const initialId = (): string | null => {
  try {
    return localStorage.getItem(STORAGE_KEYS.project);
  } catch {
    return null;
  }
};

interface ProjectState {
  /** The project the user is working in; null until the project list has loaded once. */
  selectedId: string | null;
  setSelectedId: (id: string | null) => void;
}

/**
 * Client-only: which project is selected. It is a remembered preference, not a permission —
 * the API decides what the signed-in user may see. The project data itself lives in TanStack Query.
 */
export const useProjectStore = create<ProjectState>((set) => ({
  selectedId: initialId(),
  setSelectedId: (selectedId) => {
    try {
      if (selectedId) localStorage.setItem(STORAGE_KEYS.project, selectedId);
      else localStorage.removeItem(STORAGE_KEYS.project);
    } catch {
      /* storage can be unavailable in private mode; the in-memory choice still applies */
    }
    set({ selectedId });
  },
}));
