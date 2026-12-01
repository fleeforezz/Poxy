import { create } from 'zustand';

export type ToastType = 'success' | 'error' | 'info';

export interface ToastItem {
  id: string;
  type: ToastType;
  message: string;
}

interface UiState {
  dark: boolean;
  toasts: ToastItem[];
  toggleDark: () => void;
  pushToast: (type: ToastType, message: string) => void;
  dismissToast: (id: string) => void;
}

const initialDark = (() => {
  const saved = localStorage.getItem('poxy_theme');
  if (saved) return saved === 'dark';
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
})();

if (initialDark) {
  document.documentElement.classList.add('dark');
}

export const useUiStore = create<UiState>((set) => ({
  dark: initialDark,
  toasts: [],
  toggleDark: () =>
    set((s) => {
      const next = !s.dark;
      localStorage.setItem('poxy_theme', next ? 'dark' : 'light');
      document.documentElement.classList.toggle('dark', next);
      return { dark: next };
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
