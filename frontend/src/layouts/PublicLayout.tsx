import { Link, Outlet } from 'react-router-dom';
import { Moon, Server, Sun } from 'lucide-react';
import { useAuthStore } from '@/stores/auth.store';
import { useUiStore } from '@/stores/ui.store';

const NAV_LINKS = [
  { href: '/pricing', label: 'Gói cước', isRoute: true },
  { href: '/#tinh-nang', label: 'Tính năng', isRoute: false },
  { href: '/#huong-dan', label: 'Hướng dẫn', isRoute: false },
  { href: '/#dung-lam-gi', label: 'Dùng làm gì?', isRoute: false },
];

function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-slate-100">
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-500 text-white">
        <Server className="h-4 w-4" />
      </span>
      <span>Poxy</span>
    </Link>
  );
}

export function PublicLayout() {
  const user = useAuthStore((s) => s.user);
  const { dark, toggleDark } = useUiStore();

  return (
    <div className="flex min-h-screen flex-col bg-app">
      <header className="sticky top-0 z-30 border-b border-border bg-surface/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
          <Logo />
          <nav className="hidden items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300 md:flex">
            {NAV_LINKS.map((l) =>
              l.isRoute ? (
                <Link key={l.label} to={l.href} className="hover:text-primary-500">
                  {l.label}
                </Link>
              ) : (
                <a key={l.label} href={l.href} className="hover:text-primary-500">
                  {l.label}
                </a>
              ),
            )}
          </nav>
          <div className="flex items-center gap-2 text-sm font-medium">
            <button
              type="button"
              onClick={toggleDark}
              aria-label="Đổi giao diện sáng/tối"
              className="glass-hover grid size-[38px] place-items-center rounded-full bg-white/55 text-slate-700 transition-[background-color,box-shadow,transform] duration-200 active:scale-90 dark:bg-white/[0.07] dark:text-slate-200"
            >
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            {user ? (
              <Link
                to="/app"
                className="inline-flex h-[38px] items-center rounded-full bg-primary-500 px-4 text-sm font-semibold text-white shadow-sm shadow-primary-500/25 transition-[background-color,box-shadow,transform] duration-200 hover:bg-primary-600 active:scale-95"
              >
                Vào Portal
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="glass-hover inline-flex h-[38px] items-center rounded-full bg-white/55 px-4 text-sm font-semibold text-slate-700 transition-[background-color,box-shadow,transform] duration-200 active:scale-95 dark:bg-white/[0.07] dark:text-slate-200"
                >
                  Đăng nhập
                </Link>
                <Link
                  to="/register"
                  className="inline-flex h-[38px] items-center rounded-full bg-primary-500 px-4 text-sm font-semibold text-white shadow-sm shadow-primary-500/25 transition-[background-color,box-shadow,transform] duration-200 hover:bg-primary-600 active:scale-95"
                >
                  Đăng ký ngay
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-border bg-surface">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 md:grid-cols-4">
          <div className="md:col-span-1">
            <Logo />
            <p className="mt-3 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              Nền tảng thuê VPS giá rẻ tối ưu cho sinh viên công nghệ Việt Nam. Cấp máy tự động, thanh toán VietQR trong
              1 phút.
            </p>
            <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Hệ thống hoạt động 99.9%
            </span>
          </div>
          <div>
            <h4 className="text-sm font-semibold">Dịch vụ</h4>
            <ul className="mt-3 space-y-2 text-xs text-slate-500 dark:text-slate-400">
              <li><Link to="/pricing" className="hover:text-primary-500">Bảng giá VPS</Link></li>
              <li><Link to="/pricing" className="hover:text-primary-500">VPS KVM Giá rẻ</Link></li>
              <li><Link to="/app/vps/new" className="hover:text-primary-500">Thuê VPS mới</Link></li>
              <li><Link to="/login" className="hover:text-primary-500">Quản lý dịch vụ</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="text-sm font-semibold">Cộng đồng &amp; Hỗ trợ</h4>
            <ul className="mt-3 space-y-2 text-xs text-slate-500 dark:text-slate-400">
              <li><a href="/#huong-dan" className="hover:text-primary-500">Hướng dẫn sử dụng</a></li>
              <li><a href="/#faq" className="hover:text-primary-500">Câu hỏi thường gặp</a></li>
              <li>Cộng đồng Discord</li>
              <li>Nhóm Zalo hỗ trợ</li>
            </ul>
          </div>
          <div>
            <h4 className="text-sm font-semibold">Pháp lý</h4>
            <ul className="mt-3 space-y-2 text-xs text-slate-500 dark:text-slate-400">
              <li>Điều khoản sử dụng</li>
              <li>Chính sách hoàn tiền (24h)</li>
              <li>Bảo mật thông tin</li>
              <li>Chính sách chấp thuận (ToS)</li>
            </ul>
          </div>
        </div>
        <div className="border-t border-border py-4">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 text-xs text-slate-500">
            <span>© {new Date().getFullYear()} Poxy Cloud. Thiết kế cho cộng đồng sinh viên Việt Nam.</span>
            <span>Proxmox VE · VietQR · xterm.js</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
