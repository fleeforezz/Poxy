import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, BookOpen, Home, Menu, Moon, Package, Search, Sparkles, Sun, Terminal, X } from 'lucide-react';
import { useAuthStore } from '@/stores/auth.store';
import { useUiStore } from '@/stores/ui.store';
import { usePlans } from '@/hooks/useQueries';
import { UserAvatar } from '@/components/shared/UserAvatar';
import { cn, formatVnd } from '@/lib/format';

const NAV_LINKS = [
  { href: '/', label: 'Trang chủ', icon: Home, isRoute: true },
  { href: '/pricing', label: 'Gói cước', icon: Package, isRoute: true },
  { href: '/features', label: 'Tính năng', icon: Sparkles, isRoute: true },
  { href: '/guide', label: 'Hướng dẫn', icon: BookOpen, isRoute: true },
  { href: '/use-cases', label: 'Dùng làm gì?', icon: Terminal, isRoute: true },
];

function Logo({ compact = false, onHero = false }: { compact?: boolean; onHero?: boolean }) {
  return (
    <Link
      to="/"
      aria-label="Kiro — Trang chủ"
      className={cn(
        'flex items-center gap-2 rounded-full text-lg font-bold transition-colors duration-300',
        onHero ? 'text-white' : 'text-slate-900 dark:text-slate-100',
      )}
    >
      <img
        src="/images/logos/64x64.svg"
        alt="Kiro logo"
        className="size-[38px] shrink-0 rounded-xl object-cover shadow-sm transition-transform duration-300"
      />
      <span className={cn('transition-all duration-300', compact ? 'hidden' : 'hidden sm:inline')}>Kiro</span>
    </Link>
  );
}

export function PublicLayout() {
  const user = useAuthStore((s) => s.user);
  const { dark, toggleDark } = useUiStore();
  const { data: plans } = usePlans();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [compact, setCompact] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const onScroll = () => setCompact(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
        return;
      }
      if (e.key === '/' && !searchOpen) {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag !== 'INPUT' && tag !== 'TEXTAREA' && !(e.target as HTMLElement | null)?.isContentEditable) {
          e.preventDefault();
          setSearchOpen(true);
        }
      } else if (e.key === 'Escape' && searchOpen) {
        setSearchOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [searchOpen]);

  useEffect(() => {
    if (searchOpen) {
      setTimeout(() => searchInputRef.current?.focus(), 10);
    } else {
      setSearchQuery('');
    }
  }, [searchOpen]);

  const searchItems = useMemo(() => {
    const quickItems = [
      { title: 'Bảng giá VPS', subtitle: 'Xem tất cả gói KVM & NAT cho sinh viên', to: '/pricing', badge: 'Trang' },
      { title: 'Thuê VPS mới', subtitle: 'Chọn gói, OS và thanh toán VietQR tự động', to: '/app/vps/new', badge: 'Hành động' },
      { title: 'Tính năng hệ thống', subtitle: 'Cấp máy 60s, Web Console, ưu đãi -20%', to: '/features', badge: 'Trang' },
      { title: 'Hướng dẫn sử dụng', subtitle: 'Quy trình 3 bước, kết nối SSH & cứu hộ Console', to: '/guide', badge: 'Trang' },
      { title: 'Dùng làm gì?', subtitle: 'Deploy đồ án web, bot Discord, học Linux & DevOps', to: '/use-cases', badge: 'Trang' },
      user
        ? { title: 'Vào Portal quản lý', subtitle: 'Xem danh sách VPS & đơn hàng của bạn', to: '/app', badge: 'Portal' }
        : { title: 'Đăng nhập / Đăng ký', subtitle: 'Dùng email .edu.vn để giảm 20% tự động', to: '/login', badge: 'Tài khoản' },
    ];

    const planItems = (plans ?? []).map((p) => ({
      title: p.name,
      subtitle: `${p.vcpu} vCPU · ${Math.round(p.ramMb / 1024)} GB RAM · ${p.diskGb} GB SSD · ${formatVnd(p.priceMonthly)}/tháng`,
      to: `/app/vps/new?planId=${p.id}`,
      badge: p.vmType,
    }));

    const all = [...planItems, ...quickItems];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return all.slice(0, 8);
    return all.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.badge.toLowerCase().includes(q),
    );
  }, [plans, searchQuery, user]);

  const activeIndex = (() => {
    if (location.pathname === '/pricing') return 1;
    if (location.pathname === '/features') return 2;
    if (location.pathname === '/guide') return 3;
    if (location.pathname === '/use-cases') return 4;
    if (location.pathname === '/') return 0;
    return -1;
  })();

  const isTransparentHero = location.pathname === '/' && !compact;

  return (
    <div className="flex min-h-screen flex-col bg-app">
      <header
        data-compact={compact ? 'true' : undefined}
        className="sticky top-0 z-30 px-3 pt-2.5 sm:px-4"
      >
        <div
          className={cn(
            'relative mx-auto grid grid-cols-[1fr_auto] items-center rounded-full pl-2.5 pr-2 transition-[max-width,height] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none lg:grid-cols-[1fr_auto_1fr]',
            compact ? 'h-[50px] max-w-[420px] sm:max-w-[540px] lg:max-w-[780px]' : 'h-14 max-w-[1600px]',
          )}
        >
          <span
            aria-hidden="true"
            className={cn(
              'fuo-glass transition-opacity duration-300',
              isTransparentHero ? 'opacity-0' : 'opacity-100',
            )}
          />

          {/* Left: Logo + Search pill */}
          <div className="relative z-10 flex min-w-0 items-center gap-2 justify-self-start transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none">
            <Logo compact={compact} onHero={isTransparentHero} />
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-haspopup="dialog"
              aria-expanded={searchOpen}
              aria-keyshortcuts="Control+K Meta+K /"
              aria-label="Tìm kiếm trên Kiro"
              className={cn(
                'flex h-[38px] items-center gap-2 rounded-full transition-[width,background-color,box-shadow,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none active:scale-95',
                isTransparentHero
                  ? 'bg-white/15 text-white/90 backdrop-blur-md hover:bg-white/25'
                  : 'glass-hover bg-white/55 text-slate-500 dark:bg-white/[0.07] dark:text-slate-300',
                compact ? 'w-[38px] justify-center px-0' : 'w-[38px] justify-center xl:w-[230px] xl:justify-start xl:px-3',
              )}
            >
              <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span
                className={cn(
                  'min-w-0 flex-1 truncate text-left text-sm',
                  compact ? 'hidden' : 'hidden xl:inline',
                )}
              >
                Tìm gói VPS...
              </span>
              <kbd
                className={cn(
                  'shrink-0 rounded-full px-1.5 py-0.5 font-mono text-[10px]',
                  isTransparentHero
                    ? 'bg-white/15 text-white/85'
                    : 'bg-slate-200/70 text-slate-600 dark:bg-white/10 dark:text-slate-300',
                  compact ? 'hidden' : 'hidden xl:inline',
                )}
              >
                Ctrl K
              </kbd>
            </button>
          </div>

          {/* Center: Liquid-pill icon navigation */}
          <nav aria-label="Khu chính" className="relative z-10 hidden items-center gap-1 lg:flex">
            {activeIndex >= 0 && (
              <span
                aria-hidden="true"
                className={cn(
                  'absolute inset-y-0 left-0 my-auto h-11 w-[72px] origin-left rounded-full transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none xl:w-24 [transform:translateX(calc(var(--i)*76px))] xl:[transform:translateX(calc(var(--i)*100px))]',
                  isTransparentHero ? 'bg-white/15 backdrop-blur-md' : 'liquid-pill',
                )}
                style={{ '--i': activeIndex } as React.CSSProperties}
              >
                <span
                  className={cn(
                    'absolute bottom-1 left-1/2 h-[3px] w-4 -translate-x-1/2 rounded-full',
                    isTransparentHero ? 'bg-white' : 'bg-primary-500 dark:bg-white',
                  )}
                />
              </span>
            )}
            {NAV_LINKS.map((l, idx) => {
              const isActive = idx === activeIndex;
              const Icon = l.icon;
              const itemCls = cn(
                'relative z-10 grid h-11 w-[72px] place-items-center rounded-full transition-colors duration-200 xl:w-24',
                isTransparentHero
                  ? isActive
                    ? 'text-white'
                    : 'text-white/75 hover:bg-white/15 hover:text-white'
                  : isActive
                    ? 'text-primary-600 dark:text-white'
                    : 'glass-hover text-slate-500 dark:text-slate-400',
              );
              const content = (
                <Icon
                  className="h-5 w-5"
                  fill={isActive ? 'currentColor' : 'none'}
                  fillOpacity={isActive ? 0.18 : 0}
                  aria-hidden="true"
                />
              );
              return l.isRoute ? (
                <Link key={l.label} to={l.href} title={l.label} aria-label={l.label} className={itemCls}>
                  {content}
                </Link>
              ) : (
                <a key={l.label} href={l.href} title={l.label} aria-label={l.label} className={itemCls}>
                  {content}
                </a>
              );
            })}
          </nav>

          {/* Right: Theme + Auth buttons + Mobile menu */}
          <div className="relative z-10 flex items-center justify-end gap-1.5 justify-self-end transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none">
            <button
              type="button"
              onClick={toggleDark}
              aria-label="Đổi giao diện sáng/tối"
              className={cn(
                'grid size-[38px] place-items-center rounded-full transition-[background-color,box-shadow,transform] duration-200 active:scale-90',
                isTransparentHero
                  ? 'bg-white/15 text-white backdrop-blur-md hover:bg-white/25'
                  : 'glass-hover bg-white/55 text-slate-700 dark:bg-white/[0.07] dark:text-slate-200',
              )}
            >
              {dark ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
            </button>
            {user ? (
              <Link
                to="/app"
                className="inline-flex h-[38px] shrink-0 items-center gap-2 rounded-full bg-primary-500 pl-1.5 pr-4 text-sm font-semibold text-white shadow-sm shadow-primary-500/25 transition-[background-color,box-shadow,transform] duration-200 hover:bg-primary-600 active:scale-95 dark:bg-white dark:text-[#0B0E0F] dark:hover:bg-slate-200"
              >
                <UserAvatar
                  size="xs"
                  name={user.fullName}
                  email={user.email}
                  avatarUrl={user.avatarUrl}
                  className="ring-2 ring-white/30"
                />
                <span>Vào Portal</span>
              </Link>
            ) : (
              <>
                <Link
                  to="/register"
                  className={cn(
                    'h-[38px] shrink-0 items-center rounded-full px-4 text-sm font-semibold transition-[background-color,box-shadow,transform] duration-200 active:scale-95',
                    isTransparentHero
                      ? 'bg-white/15 text-white backdrop-blur-md hover:bg-white/25'
                      : 'glass-hover bg-white/55 text-slate-700 dark:bg-white/[0.07] dark:text-slate-200',
                    compact ? 'hidden' : 'hidden sm:flex',
                  )}
                >
                  Đăng ký
                </Link>
                <Link
                  to="/login"
                  className="flex h-[38px] shrink-0 items-center rounded-full bg-primary-500 px-4 text-sm font-semibold text-white shadow-sm shadow-primary-500/25 transition-[background-color,box-shadow,transform] duration-200 hover:bg-primary-600 active:scale-95 dark:bg-white dark:text-[#0B0E0F] dark:hover:bg-slate-200"
                >
                  Đăng nhập
                </Link>
              </>
            )}
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Mở menu"
              className={cn(
                'grid size-[38px] shrink-0 place-items-center rounded-full transition-[background-color,box-shadow,transform] duration-200 active:scale-90 lg:hidden',
                isTransparentHero
                  ? 'bg-white/15 text-white backdrop-blur-md hover:bg-white/25'
                  : 'glass-hover bg-white/55 text-slate-700 dark:bg-white/[0.07] dark:text-slate-200',
              )}
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile glassmorphism menu drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 flex justify-end lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 bg-black/40 backdrop-blur-sm"
              onClick={() => setMobileOpen(false)}
            />
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 360, damping: 34 }}
              className="relative z-50 m-3 h-[calc(100%-1.5rem)] w-64 overflow-hidden rounded-3xl"
            >
              <span aria-hidden="true" className="fuo-glass" />
              <div className="relative z-10 flex h-full flex-col p-4">
                <div className="flex items-center justify-between pb-3">
                  <Logo />
                  <button
                    type="button"
                    onClick={() => setMobileOpen(false)}
                    aria-label="Đóng menu"
                    className="glass-hover grid size-9 place-items-center rounded-full active:scale-90"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
                <nav className="mt-2 flex flex-1 flex-col gap-1">
                  {NAV_LINKS.map((l, idx) => {
                    const Icon = l.icon;
                    const isActive = idx === activeIndex;
                    const cls = cn(
                      'flex h-11 items-center gap-3 rounded-full px-4 text-sm font-medium transition-colors',
                      isActive
                        ? 'liquid-pill text-primary-600 dark:text-white'
                        : 'glass-hover text-slate-500 dark:text-slate-400',
                    );
                    return l.isRoute ? (
                      <Link key={l.label} to={l.href} onClick={() => setMobileOpen(false)} className={cls}>
                        <Icon className="h-4 w-4" /> {l.label}
                      </Link>
                    ) : (
                      <a key={l.label} href={l.href} onClick={() => setMobileOpen(false)} className={cls}>
                        <Icon className="h-4 w-4" /> {l.label}
                      </a>
                    );
                  })}
                </nav>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Search Dialog (Ctrl+K / /) */}
      <AnimatePresence>
        {searchOpen && (
          <div className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-20 sm:pt-24">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="fixed inset-0 bg-black/45 backdrop-blur-sm"
              onClick={() => setSearchOpen(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: -8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: -6 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              role="dialog"
              aria-modal="true"
              aria-label="Tìm kiếm trên Kiro"
              className="relative z-10 w-full max-w-lg overflow-hidden rounded-3xl border border-white/60 bg-white/85 shadow-2xl backdrop-blur-xl dark:border-white/10 dark:bg-[#121618]/90"
            >
            <div className="flex items-center gap-2.5 border-b border-slate-200/60 px-4 py-3 dark:border-white/10">
              <Search className="h-4 w-4 shrink-0 text-primary-500" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm gói VPS (KVM, NAT), bảng giá, hướng dẫn..."
                className="w-full bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400 dark:text-slate-100"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="Đóng tìm kiếm"
                className="glass-hover grid size-8 shrink-0 place-items-center rounded-full text-slate-500 active:scale-90 dark:text-slate-300"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-80 overflow-y-auto p-2">
              {searchItems.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500">Không tìm thấy kết quả phù hợp.</p>
              ) : (
                <ul className="space-y-1">
                  {searchItems.map((item) => (
                    <li key={`${item.badge}-${item.title}`}>
                      <button
                        type="button"
                        onClick={() => {
                          setSearchOpen(false);
                          if (item.to.startsWith('/#')) {
                            const hash = item.to.slice(1);
                            if (location.pathname !== '/') {
                              navigate(item.to);
                            } else {
                              window.location.hash = hash;
                            }
                          } else {
                            navigate(item.to);
                          }
                        }}
                        className="glass-hover flex w-full items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 text-left transition-[background-color,transform] duration-150 active:scale-[0.99]"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                            {item.title}
                          </p>
                          <p className="truncate text-xs text-slate-500 dark:text-slate-400">{item.subtitle}</p>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <span className="rounded-full bg-primary-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-primary-600 dark:text-primary-400">
                            {item.badge}
                          </span>
                          <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </motion.div>
        </div>
      )}
      </AnimatePresence>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="relative overflow-hidden border-t border-border bg-surface">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-56 bg-[radial-gradient(60%_80%_at_50%_100%,rgba(161,98,7,0.14),transparent)] dark:bg-[radial-gradient(60%_80%_at_50%_100%,rgba(224,180,82,0.12),transparent)]"
        />
        <div className="relative z-10 mx-auto grid max-w-6xl gap-8 px-4 py-12 md:grid-cols-4">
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

        {/* Oversized Editorial Wordmark (Kero-inspired) */}
        <div aria-hidden="true" className="relative z-10 mx-auto max-w-6xl select-none overflow-hidden px-4 pt-2">
          <p className="text-center playfair-display text-[clamp(4.5rem,18vw,13rem)] leading-[0.82] tracking-tight text-slate-900/[0.06] dark:text-white/[0.06]">
            Kiro
          </p>
        </div>

        <div className="relative z-10 border-t border-border py-4">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 text-xs text-slate-500">
            <span>© {new Date().getFullYear()} Kiro Cloud. Thiết kế cho cộng đồng sinh viên Việt Nam.</span>
            <span>Proxmox VE · VietQR · xterm.js</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
