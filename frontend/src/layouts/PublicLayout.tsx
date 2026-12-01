import { Link, Outlet } from 'react-router-dom';
import { Moon, Server, Sun } from 'lucide-react';
import { useAuthStore } from '@/stores/auth.store';
import { useUiStore } from '@/stores/ui.store';

export function PublicLayout() {
  const user = useAuthStore((s) => s.user);
  const { dark, toggleDark } = useUiStore();

  return (
    <div className="flex min-h-screen flex-col bg-app">
      <header className="sticky top-0 z-30 border-b border-border bg-surface/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
          <Link to="/" className="flex items-center gap-2 font-bold text-lg">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-500 text-white">
              <Server className="h-4 w-4" />
            </span>
            <span>Poxy</span>
          </Link>
          <nav className="flex items-center gap-3 text-sm font-medium">
            <Link to="/pricing" className="px-2 py-1 text-slate-600 hover:text-primary-500 dark:text-slate-300">
              Bảng giá
            </Link>
            <button
              type="button"
              onClick={toggleDark}
              aria-label="Đổi giao diện sáng/tối"
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            {user ? (
              <Link
                to="/app"
                className="rounded-lg bg-primary-500 px-4 py-2 text-white hover:bg-primary-600"
              >
                Vào Portal
              </Link>
            ) : (
              <>
                <Link to="/login" className="px-3 py-2 text-slate-700 hover:text-primary-500 dark:text-slate-200">
                  Đăng nhập
                </Link>
                <Link
                  to="/register"
                  className="rounded-lg bg-primary-500 px-4 py-2 text-white hover:bg-primary-600"
                >
                  Đăng ký
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-border bg-surface py-6 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} Poxy — Nền tảng VPS cho sinh viên. Hỗ trợ Proxmox VE &amp; VietQR.
      </footer>
    </div>
  );
}
