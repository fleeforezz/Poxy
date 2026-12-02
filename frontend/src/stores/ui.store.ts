import { create } from 'zustand';

export type ToastType = 'success' | 'error' | 'info' | 'warning';
export type ThemeMode = 'light' | 'dark' | 'system';

export interface ToastItem {
  id: string;
  type: ToastType;
  message: string;
}

interface UiState {
  theme: ThemeMode;
  dark: boolean;
  toasts: ToastItem[];
  setTheme: (theme: ThemeMode) => void;
  toggleDark: () => void;
  pushToast: (type: ToastType, message: string) => void;
  dismissToast: (id: string) => void;
}

function resolveDark(theme: ThemeMode): boolean {
  if (theme === 'dark') return true;
  if (theme === 'light') return false;
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
}

function applyTheme(theme: ThemeMode): boolean {
  const isDark = resolveDark(theme);
  document.documentElement.classList.toggle('dark', isDark);
  return isDark;
}

const initialTheme: ThemeMode = (() => {
  const saved = localStorage.getItem('poxy_theme');
  if (saved === 'light' || saved === 'dark' || saved === 'system') return saved;
  return 'system';
})();

const initialDark = applyTheme(initialTheme);

export const useUiStore = create<UiState>((set) => ({
  theme: initialTheme,
  dark: initialDark,
  toasts: [],
  setTheme: (theme) => {
    localStorage.setItem('poxy_theme', theme);
    const dark = applyTheme(theme);
    set({ theme, dark });
  },
  toggleDark: () =>
    set((s) => {
      const next: ThemeMode = s.dark ? 'light' : 'dark';
      localStorage.setItem('poxy_theme', next);
      const dark = applyTheme(next);
      return { theme: next, dark };
    }),
  pushToast: (type, message) => {
    const id = Math.random().toString(36).slice(2);
    set((s) => ({ toasts: [...s.toasts, { id, type, message }] }));
    setTimeout(() => {
      set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
    }, 4000);
  },
  dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));
