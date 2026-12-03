import { useState } from 'react';
import { Link, matchPath, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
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
import { UserAvatar } from '@/components/shared/UserAvatar';
import { cn } from '@/lib/format';

export function DashboardLayout({ admin = false }: { admin?: boolean }) {
  const { user, logout } = useAuthStore();
  const { dark, toggleDark } = useUiStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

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
  const activeIndex = items.findIndex((item) =>
    Boolean(matchPath({ path: item.to, end: item.end }, location.pathname)),
  );

  const sidebarContent = (
    <div className="relative z-10 flex h-full flex-col">
      <div className="flex h-16 items-center justify-between border-b border-slate-200/50 px-4 dark:border-white/10">
        <Link to="/" className="flex items-center gap-2.5 text-lg font-bold">
          <img
            src="/images/logos/64x64.svg"
            alt="Kiro logo"
            className="h-9 w-9 shrink-0 rounded-xl object-cover shadow-sm"
          />
          <span>Kiro</span>
          {admin && (
            <span className="rounded-full bg-red-500/15 px-2 py-0.5 text-[10px] font-semibold text-red-500">
              ADMIN
            </span>
          )}
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="glass-hover grid h-9 w-9 place-items-center rounded-full lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto p-3">
        <div className="relative flex flex-col gap-1">
          {activeIndex >= 0 && (
            <span
              aria-hidden="true"
              className="liquid-pill absolute inset-x-0 top-0 h-11 rounded-full transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
              style={{ transform: `translateY(${activeIndex * 48}px)` }}
            >
              <span className="absolute left-2 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-full bg-primary-500 dark:bg-white" />
            </span>
          )}

          {items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                cn(
                  'relative z-10 flex h-11 items-center gap-3 rounded-full px-4 text-sm font-medium transition-colors duration-200',
                  isActive
                    ? 'text-primary-600 dark:text-white'
                    : 'glass-hover text-slate-500 dark:text-slate-400',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <item.icon
                    className={cn(
                      'h-[18px] w-[18px] shrink-0 transition-transform duration-200',
                      isActive && 'scale-105 text-primary-500 dark:text-white',
                    )}
                  />
                  <span className="truncate">{item.label}</span>
                </>
              )}
            </NavLink>
          ))}
        </div>

        {user?.role === 'ADMIN' && (
          <div className="pt-4">
            <Link
              to={admin ? '/app' : '/admin'}
              className="glass-hover flex h-10 items-center gap-2 rounded-full border border-slate-200/70 bg-white/40 px-4 text-xs font-medium text-slate-600 backdrop-blur-sm transition-all dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300"
            >
              <Shield className="h-3.5 w-3.5 text-primary-500" />
              {admin ? 'Về Portal Sinh viên' : 'Chuyển sang Admin'}
            </Link>
          </div>
        )}
      </nav>

      <div className="space-y-2 border-t border-slate-200/50 p-3 dark:border-white/10">
        {user?.studentVerified && !admin && (
          <div className="rounded-2xl border border-primary-500/20 bg-primary-50/60 px-3.5 py-2 text-xs backdrop-blur-sm dark:bg-primary-500/15">
            <p className="font-semibold text-primary-600 dark:text-primary-400">Sinh viên (.edu.vn)</p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Tự động giảm 20%</p>
          </div>
        )}

        <Link
          to="/app/profile"
          onClick={() => setMobileOpen(false)}
          className="glass-hover flex items-center gap-2.5 rounded-2xl border border-white/60 bg-white/50 px-3 py-2 text-xs backdrop-blur-sm transition-[background-color,box-shadow,transform] duration-200 active:scale-[0.98] dark:border-white/10 dark:bg-white/[0.04]"
        >
          <UserAvatar
            size="sm"
            name={user?.fullName}
            email={user?.email}
            avatarUrl={user?.avatarUrl}
          />
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold text-slate-800 dark:text-slate-200">{user?.fullName}</p>
            <p className="truncate text-slate-500">{user?.email}</p>
          </div>
        </Link>

        <button
          type="button"
          onClick={() => {
            logout();
            navigate('/login');
          }}
          className="flex h-10 w-full items-center gap-2 rounded-full px-3.5 text-sm font-medium text-red-500 transition-all active:scale-95 hover:bg-red-500/10"
        >
          <LogOut className="h-4 w-4" />
          Đăng xuất
        </button>
      </div>
    </div>
  );

  return (
    <div className="relative flex min-h-screen bg-app">
      {/* Ambient backdrop blobs for glassmorphism */}
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute -left-24 -top-24 h-96 w-96 rounded-full bg-primary-500/15 blur-3xl dark:bg-primary-500/15" />
        <div className="absolute bottom-10 left-10 h-72 w-72 rounded-full bg-accent-400/15 blur-3xl dark:bg-accent-400/12" />
      </div>

      {/* Desktop floating fuo-glass sidebar */}
      <aside className="sticky top-3 my-3 ml-3 hidden h-[calc(100vh-1.5rem)] w-64 shrink-0 overflow-hidden rounded-3xl lg:block">
        <span aria-hidden="true" className="fuo-glass" />
        {sidebarContent}
      </aside>

      {/* Mobile fuo-glass drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-40 flex lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 bg-black/40 backdrop-blur-sm"
              onClick={() => setMobileOpen(false)}
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 360, damping: 34 }}
              className="relative z-50 m-3 h-[calc(100%-1.5rem)] w-64 overflow-hidden rounded-3xl"
            >
              <span aria-hidden="true" className="fuo-glass" />
              {sidebarContent}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-border bg-surface/75 px-4 backdrop-blur-md lg:px-6">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Mở menu"
            className="glass-hover grid size-[38px] shrink-0 place-items-center rounded-full bg-white/55 text-slate-700 transition-[background-color,box-shadow,transform] duration-200 active:scale-90 dark:bg-white/[0.07] dark:text-slate-200 lg:hidden"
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
              className="glass-hover grid size-[38px] place-items-center rounded-full bg-white/55 text-slate-700 transition-[background-color,box-shadow,transform] duration-200 active:scale-90 dark:bg-white/[0.07] dark:text-slate-200"
            >
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <Link
              to="/app/profile"
              aria-label="Hồ sơ cá nhân"
              className="glass-hover flex h-[38px] items-center gap-2 rounded-full bg-white/55 pl-1 pr-3 text-xs font-semibold text-slate-700 transition-[background-color,box-shadow,transform] duration-200 active:scale-95 dark:bg-white/[0.07] dark:text-slate-200"
            >
              <UserAvatar size="sm" name={user?.fullName} email={user?.email} avatarUrl={user?.avatarUrl} />
              <span className="hidden max-w-[120px] truncate sm:inline">{user?.fullName}</span>
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          >
            <Outlet />
          </motion.div>
        </main>
      </div>
    </div>
  );
}
