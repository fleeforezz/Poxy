import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Activity,
  Cpu,
  CreditCard,
  HardDrive,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Network,
  Package,
  PlusCircle,
  Server,
  Shield,
  ShoppingBag,
  Sun,
  User,
  X,
} from 'lucide-react';
import { useAuthStore } from '@/stores/auth.store';
import { useUiStore } from '@/stores/ui.store';
import { cn } from '@/lib/format';

export function DashboardLayout({ admin = false }: { admin?: boolean }) {
  const { user, logout } = useAuthStore();
  const { dark, toggleDark } = useUiStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const userNav = [
    { to: '/app', label: 'Tổng quan', icon: LayoutDashboard, end: true },
    { to: '/app/vps', label: 'VPS của tôi', icon: Server },
    { to: '/app/vps/new', label: 'Thuê VPS mới', icon: PlusCircle },
    { to: '/app/orders', label: 'Đơn hàng', icon: ShoppingBag },
    { to: '/app/profile', label: 'Hồ sơ', icon: User },
  ];

  const adminNav = [
    { to: '/admin', label: 'Tổng quan Admin', icon: Shield, end: true },
    { to: '/admin/nodes', label: 'Node Proxmox', icon: Cpu },
    { to: '/admin/plans', label: 'Gói VPS', icon: Package },
    { to: '/admin/os-templates', label: 'Hệ điều hành', icon: HardDrive },
    { to: '/admin/ip-pools', label: 'Pool IP', icon: Network },
    { to: '/admin/orders', label: 'Đơn hàng', icon: ShoppingBag },
    { to: '/admin/payments', label: 'Giao dịch', icon: CreditCard },
    { to: '/admin/vps', label: 'Quản lý VPS', icon: Server },
    { to: '/admin/jobs', label: 'Tác vụ (Jobs)', icon: Activity },
  ];

  const items = admin ? adminNav : userNav;

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between border-b border-border px-4">
        <Link to="/" className="flex items-center gap-2 font-bold text-lg">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-500 text-white">
            <Server className="h-4 w-4" />
          </span>
          <span>Poxy</span>
          {admin && (
            <span className="rounded-full bg-red-500/15 px-2 py-0.5 text-[10px] font-semibold text-red-500">
              ADMIN
            </span>
          )}
        </Link>
        <button type="button" onClick={() => setMobileOpen(false)} className="lg:hidden">
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 p-3">
        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-primary-50 text-primary-600 dark:bg-primary-500/15 dark:text-primary-500'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800/60',
              )
            }
          >
            <item.icon className="h-4 w-4" />
            {item.label}
          </NavLink>
        ))}

        {user?.role === 'ADMIN' && (
          <div className="pt-4">
            <Link
              to={admin ? '/app' : '/admin'}
              className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <Shield className="h-3.5 w-3.5 text-primary-500" />
              {admin ? 'Về Portal Sinh viên' : 'Chuyển sang Admin'}
            </Link>
          </div>
        )}
      </nav>

      <div className="border-t border-border p-3">
        <div className="mb-2 px-2 text-xs text-slate-500">
          <p className="truncate font-medium text-slate-800 dark:text-slate-200">{user?.fullName}</p>
          <p className="truncate">{user?.email}</p>
        </div>
        <button
          type="button"
          onClick={() => {
            logout();
            navigate('/login');
          }}
          className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-red-500 hover:bg-red-500/10"
        >
          <LogOut className="h-4 w-4" />
          Đăng xuất
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-app">
      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-border bg-surface lg:block">{sidebarContent}</aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div className="fixed inset-0 bg-black/40" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-50 w-64 bg-surface">{sidebarContent}</aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-border bg-surface px-4 lg:px-6">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Mở menu"
            className="rounded-lg p-2 hover:bg-slate-100 dark:hover:bg-slate-800 lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="hidden text-sm text-slate-500 lg:block">
            {admin ? 'Bảng quản trị hệ thống' : 'Không gian quản lý VPS'}
          </div>
          <div className="flex items-center gap-2">
            {user?.studentVerified && (
              <span className="rounded-full bg-cyan-500/15 px-2.5 py-0.5 text-xs font-medium text-cyan-600 dark:text-cyan-400">
                Sinh viên −20%
              </span>
            )}
            <button
              type="button"
              onClick={toggleDark}
              aria-label="Đổi giao diện sáng/tối"
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
