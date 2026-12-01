import { create } from 'zustand';
import type { UserInfo } from '@/api/types';

interface AuthState {
  accessToken: string | null;
  user: UserInfo | null;
  setSession: (accessToken: string, user: UserInfo) => void;
  setUser: (user: UserInfo) => void;
  logout: () => void;
}

const STORAGE_KEY = 'poxy_auth';

function loadInitial(): { accessToken: string | null; user: UserInfo | null } {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { accessToken: null, user: null };
    return JSON.parse(raw) as { accessToken: string | null; user: UserInfo | null };
  } catch {
    return { accessToken: null, user: null };
  }
}

const initial = loadInitial();

export const useAuthStore = create<AuthState>((set) => ({
  accessToken: initial.accessToken,
  user: initial.user,
  setSession: (accessToken, user) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ accessToken, user }));
    set({ accessToken, user });
  },
  setUser: (user) => {
    set((s) => {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ accessToken: s.accessToken, user }));
      return { user };
    });
  },
  logout: () => {
    localStorage.removeItem(STORAGE_KEY);
    set({ accessToken: null, user: null });
  },
}));
