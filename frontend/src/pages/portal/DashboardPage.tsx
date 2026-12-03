import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Clock,
  Copy,
  GraduationCap,
  Plus,
  QrCode,
  Server,
  Terminal,
  Wallet,
} from 'lucide-react';
import { useOrders, usePlans, useVpsList } from '@/hooks/useQueries';
import { useAuthStore } from '@/stores/auth.store';
import { useUiStore } from '@/stores/ui.store';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Countdown } from '@/components/shared/Countdown';
import { formatDateTime, formatVnd } from '@/lib/format';

export function DashboardPage() {
  const user = useAuthStore((s) => s.user);
  const pushToast = useUiStore((s) => s.pushToast);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const { data: vpsList, isLoading: vpsLoading } = useVpsList();
  const { data: orders, isLoading: ordersLoading } = useOrders();
  const { data: plans } = usePlans();

  const planMap = useMemo(() => new Map((plans ?? []).map((p) => [p.id, p])), [plans]);

  const runningCount = vpsList?.filter((v) => v.status === 'RUNNING').length ?? 0;
  const expiringVps =
    vpsList?.filter(
      (v) =>
        v.expiresAt &&
        new Date(v.expiresAt).getTime() - Date.now() <= 3 * 86400 * 1000 &&
        v.status !== 'SUSPENDED' &&
        v.status !== 'TERMINATED',
    ) ?? [];
  const pendingOrders = orders?.filter((o) => o.status === 'PENDING_PAYMENT') ?? [];

  const nowMonth = new Date().toISOString().slice(0, 7);
  const monthlySpent =
    orders
      ?.filter((o) => o.paidAt && o.paidAt.startsWith(nowMonth))
      .reduce((sum, o) => sum + o.totalAmount, 0) ?? 0;

  const handleCopyIp = async (id: string, ip: string) => {
    await navigator.clipboard.writeText(ip);
    setCopiedId(id);
    pushToast('info', 'Đã sao chép địa chỉ IP');
    setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="playfair-display text-3xl tracking-tight text-slate-900 dark:text-white">
              Xin chào, {user?.fullName} 👋
            </h1>
            {user?.studentVerified && (
              <span className="inline-flex items-center gap-1 rounded-full bg-primary-50 px-2.5 py-0.5 text-xs font-semibold text-primary-600 dark:bg-primary-500/15 dark:text-primary-400">
                <GraduationCap className="h-3.5 w-3.5" /> Sinh viên
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-slate-500">
            {user?.studentVerified
              ? 'Đã xác thực .edu.vn — Tự động áp dụng ưu đãi sinh viên khi thuê và gia hạn.'
              : 'Tổng quan máy chủ ảo và đơn hàng của bạn.'}
          </p>
        </div>

        <Link
          to="/app/vps/new"
          className="inline-flex h-10 items-center gap-1.5 rounded-full bg-primary-500 px-4 text-sm font-semibold text-white hover:bg-primary-600 active:scale-95 transition-[background-color,box-shadow,transform] duration-200 dark:bg-white dark:text-[#0B0E0F] dark:hover:bg-slate-200"
        >
          <Plus className="h-4 w-4" /> Thuê VPS mới
        </Link>
      </div>

      {/* 4 Stat Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-3xl border border-border bg-surface p-5 dark:border-white/[0.08]">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>VPS đang chạy</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
              <Server className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 playfair-display text-3xl text-slate-900 dark:text-white">{runningCount}</p>
          <p className="mt-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
            ● {vpsList?.length ? 'Hoạt động ổn định' : 'Chưa có máy chủ'}
          </p>
        </div>

        <div className="rounded-3xl border border-border bg-surface p-5 dark:border-white/[0.08]">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Sắp hết hạn (≤ 3 ngày)</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400">
              <Clock className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 playfair-display text-3xl text-slate-900 dark:text-white">{expiringVps.length}</p>
          <p className="mt-1.5 text-xs font-medium text-amber-600 dark:text-amber-400">
            {expiringVps.length > 0 ? 'Cần gia hạn sớm' : 'Tất cả còn hạn dài'}
          </p>
        </div>

        <div className="rounded-3xl border border-border bg-surface p-5 dark:border-white/[0.08]">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Đơn chờ thanh toán</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400">
              <QrCode className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-3xl font-bold">{pendingOrders.length}</p>
          <p className="mt-1.5 text-xs text-slate-500">Quét VietQR để kích hoạt</p>
        </div>

        <div className="rounded-xl border border-border bg-surface p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Tổng chi tháng này</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-50 text-primary-600 dark:bg-primary-500/15 dark:text-primary-400">
              <Wallet className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-3xl font-bold">{formatVnd(monthlySpent)}</p>
          <p className="mt-1.5 text-xs text-primary-600 dark:text-primary-400">
            {user?.studentVerified ? 'Đã áp dụng ưu đãi sinh viên' : 'Thanh toán theo từng đơn'}
          </p>
        </div>
      </div>

      {/* Contextual Alert Banners */}
      {(expiringVps[0] || pendingOrders[0]) && (
        <div className="grid gap-4 lg:grid-cols-2">
          {expiringVps[0] && (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-amber-500/35 bg-amber-500/10 p-4">
              <div className="flex items-center gap-2.5 text-xs">
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-500" />
                <span>
                  VPS <code className="font-mono font-bold">{expiringVps[0].hostname}</code> sắp hết hạn (
                  {formatDateTime(expiringVps[0].expiresAt)}) — Gia hạn ngay để tránh tạm khóa.
                </span>
              </div>
              <Link
                to={`/app/vps/${expiringVps[0].id}/renew`}
                className="shrink-0 rounded-full bg-amber-500 px-3.5 py-2 text-xs font-semibold text-white hover:bg-amber-600 active:scale-95 transition-[background-color,box-shadow,transform] duration-200"
              >
                Gia hạn ngay
              </Link>
            </div>
          )}

          {pendingOrders[0] && (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-primary-500/25 bg-primary-50/70 p-4 dark:bg-primary-500/10">
              <div className="flex items-center gap-2.5 text-xs">
                <Clock className="h-4 w-4 shrink-0 text-primary-500" />
                <span>
                  Bạn có <strong>{pendingOrders.length}</strong> đơn chờ thanh toán (còn{' '}
                  <Countdown targetIso={pendingOrders[0].paymentExpiresAt} />)
                </span>
              </div>
              <Link
                to={`/app/orders/${pendingOrders[0].id}/pay`}
                className="shrink-0 rounded-full bg-primary-500 px-3.5 py-2 text-xs font-semibold text-white hover:bg-primary-600 active:scale-95 transition-[background-color,box-shadow,transform] duration-200 dark:bg-white dark:text-[#0B0E0F] dark:hover:bg-slate-200"
              >
                Thanh toán tiếp
              </Link>
            </div>
          )}
        </div>
      )}

      {/* Main 2-Column Content */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: VPS List */}
        <section className="space-y-3 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold">VPS của tôi</h2>
            <Link to="/app/vps" className="inline-flex items-center gap-1 text-xs font-semibold text-primary-500 hover:underline">
              Xem tất cả <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="rounded-xl border border-border bg-surface">
            {vpsLoading ? (
              <div className="h-44 animate-pulse rounded-xl bg-surface" />
            ) : !vpsList || vpsList.length === 0 ? (
              <div className="p-10 text-center">
                <p className="text-sm text-slate-500">Chưa có VPS nào. Thuê máy đầu tiên chỉ từ 30.000 ₫/tháng.</p>
                <Link
                  to="/app/vps/new"
                  className="mt-4 inline-flex h-9 items-center rounded-full bg-primary-500 px-4 text-xs font-semibold text-white hover:bg-primary-600 active:scale-95 transition-[background-color,box-shadow,transform] duration-200 dark:bg-white dark:text-[#0B0E0F] dark:hover:bg-slate-200"
                >
                  + Thuê VPS ngay
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-border">
                {vpsList.slice(0, 5).map((v) => (
                  <div key={v.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link to={`/app/vps/${v.id}`} className="font-semibold hover:text-primary-500">
                          {v.hostname}
                        </Link>
                        <StatusBadge status={v.status} />
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                        {v.ipAddress ? (
                          <span className="inline-flex items-center gap-1 rounded bg-app px-2 py-0.5 font-mono text-[11px] text-slate-700 dark:text-slate-200">
                            {v.ipAddress}
                            <button
                              type="button"
                              onClick={() => void handleCopyIp(v.id, v.ipAddress!)}
                              aria-label="Sao chép IP"
                              className="text-slate-400 hover:text-primary-500 active:scale-95 transition-[background-color,box-shadow,transform] duration-200"
                            >
                              {copiedId === v.id ? (
                                <Check className="h-3 w-3 text-emerald-500" />
                              ) : (
                                <Copy className="h-3 w-3" />
                              )}
                            </button>
                          </span>
                        ) : (
                          <span>Đang cấp IP…</span>
                        )}
                        <span>Hết hạn: {formatDateTime(v.expiresAt)}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Link
                        to={`/app/vps/${v.id}`}
                        className="glass-hover inline-flex h-8 items-center gap-1.5 rounded-full border border-border px-2.5 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition-[background-color,box-shadow,transform] duration-200"
                      >
                        <Terminal className="h-3.5 w-3.5" /> Console
                      </Link>
                      <Link
                        to={`/app/vps/${v.id}/renew`}
                        className="inline-flex h-8 items-center rounded-full bg-primary-50 px-2.5 text-xs font-semibold text-primary-600 hover:bg-primary-500 hover:text-white dark:bg-primary-500/15 dark:text-primary-400 active:scale-95 transition-[background-color,box-shadow,transform] duration-200 dark:bg-white dark:text-[#0B0E0F] dark:hover:bg-slate-200"
                      >
                        Gia hạn
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Right: Recent Orders */}
        <section className="space-y-3 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold">Đơn hàng gần đây</h2>
            <Link to="/app/orders" className="inline-flex items-center gap-1 text-xs font-semibold text-primary-500 hover:underline">
              Xem tất cả <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="rounded-xl border border-border bg-surface">
            {ordersLoading ? (
              <div className="h-44 animate-pulse rounded-xl bg-surface" />
            ) : !orders || orders.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">Bạn chưa có đơn hàng nào.</div>
            ) : (
              <div className="divide-y divide-border">
                {orders.slice(0, 4).map((o) => {
                  const planName = planMap.get(o.planId)?.name ?? (o.orderType === 'NEW_VPS' ? 'Mua mới VPS' : 'Gia hạn VPS');
                  return (
                    <div key={o.id} className="space-y-2 p-4 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-semibold text-primary-600 dark:text-primary-400">
                          #{o.orderCode}
                        </span>
                        <StatusBadge status={o.status} />
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-sm">
                          {planName} ({o.months} tháng)
                        </span>
                        <span className="font-mono font-bold text-sm">{formatVnd(o.totalAmount)}</span>
                      </div>
                      <div className="flex items-center justify-between gap-2 text-slate-500">
                        <span>{formatDateTime(o.createdAt)}</span>
                        {o.status === 'PENDING_PAYMENT' && (
                          <Link
                            to={`/app/orders/${o.id}/pay`}
                            className="rounded-full bg-primary-500 px-3 py-1 font-semibold text-white hover:bg-primary-600 active:scale-95 transition-[background-color,box-shadow,transform] duration-200 dark:bg-white dark:text-[#0B0E0F] dark:hover:bg-slate-200"
                          >
                            Thanh toán
                          </Link>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
