import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  Clock,
  Copy,
  Download,
  Plus,
  QrCode,
  RefreshCw,
  Search,
  Server,
} from 'lucide-react';
import type { OrderType } from '@/api/types';
import { useCancelOrder, useOrders, usePlans, useVpsList } from '@/hooks/useQueries';
import { useAuthStore } from '@/stores/auth.store';
import { useUiStore } from '@/stores/ui.store';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Countdown } from '@/components/shared/Countdown';
import { ConfirmModal } from '@/components/shared/ConfirmModal';
import { EmptyState } from '@/components/shared/EmptyState';
import { TableSkeleton } from '@/components/shared/Skeleton';
import { cn, formatDateTime, formatVnd } from '@/lib/format';

type StatusTab = 'ALL' | 'PENDING' | 'WORKING' | 'COMPLETED' | 'DEAD';

export function OrdersPage() {
  const user = useAuthStore((s) => s.user);
  const pushToast = useUiStore((s) => s.pushToast);

  const { data: orders, isLoading, isError, isFetching, refetch } = useOrders();
  const { data: plans } = usePlans();
  const { data: vpsList } = useVpsList();
  const cancelOrder = useCancelOrder();

  const [tab, setTab] = useState<StatusTab>('ALL');
  const [typeFilter, setTypeFilter] = useState<'ALL' | OrderType>('ALL');
  const [search, setSearch] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [cancelTargetId, setCancelTargetId] = useState<string | null>(null);

  const planMap = useMemo(() => new Map((plans ?? []).map((p) => [p.id, p])), [plans]);
  const vpsMap = useMemo(() => new Map((vpsList ?? []).map((v) => [v.id, v])), [vpsList]);

  const all = orders ?? [];
  const pendingList = all.filter((o) => o.status === 'PENDING_PAYMENT');
  const workingList = all.filter((o) => o.status === 'PAID' || o.status === 'PROVISIONING');
  const completedList = all.filter((o) => o.status === 'COMPLETED');
  const deadList = all.filter(
    (o) => o.status === 'EXPIRED' || o.status === 'CANCELLED' || o.status === 'FAILED',
  );

  const filtered = all.filter((o) => {
    if (typeFilter !== 'ALL' && o.orderType !== typeFilter) return false;
    if (tab === 'PENDING' && o.status !== 'PENDING_PAYMENT') return false;
    if (tab === 'WORKING' && o.status !== 'PAID' && o.status !== 'PROVISIONING') return false;
    if (tab === 'COMPLETED' && o.status !== 'COMPLETED') return false;
    if (tab === 'DEAD' && o.status !== 'EXPIRED' && o.status !== 'CANCELLED' && o.status !== 'FAILED') return false;

    const q = search.trim().toLowerCase();
    if (!q) return true;
    const planName = (planMap.get(o.planId)?.name ?? '').toLowerCase();
    const vpsName = (o.targetVpsId ? (vpsMap.get(o.targetVpsId)?.hostname ?? '') : '').toLowerCase();
    return o.orderCode.toLowerCase().includes(q) || planName.includes(q) || vpsName.includes(q);
  });

  const handleCopyCode = async (id: string, code: string) => {
    await navigator.clipboard.writeText(code);
    setCopiedId(id);
    pushToast('info', 'Đã sao chép mã đơn hàng');
    setTimeout(() => setCopiedId(null), 1500);
  };

  const exportCsv = () => {
    const rows = [
      ['orderCode', 'orderType', 'plan', 'months', 'totalAmount', 'status', 'createdAt'].join(','),
      ...filtered.map((o) =>
        [
          o.orderCode,
          o.orderType,
          planMap.get(o.planId)?.name ?? o.planId,
          o.months,
          o.totalAmount,
          o.status,
          o.createdAt,
        ].join(','),
      ),
    ].join('\n');
    const blob = new Blob([rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kiro-my-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const firstPending = pendingList[0];
  const firstPendingPlan = firstPending ? planMap.get(firstPending.planId) : undefined;

  return (
    <div className="space-y-6">
      {/* Header Card */}
      <div className="flex flex-wrap items-start justify-between gap-4 rounded-3xl border border-border bg-surface p-6 dark:border-white/[0.08]">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="playfair-display text-3xl tracking-tight text-slate-900 dark:text-white">Đơn hàng của tôi</h1>
            <span className="rounded-full bg-primary-50 px-2.5 py-0.5 text-xs font-semibold text-primary-600 dark:bg-primary-500/15 dark:text-primary-400">
              {all.length} đơn hàng
            </span>
            <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
              ● VietQR Tự động 24/7
            </span>
          </div>
          <p className="mt-1.5 text-sm text-slate-500">
            Theo dõi trạng thái thanh toán và tiến trình kích hoạt Cloud VPS tự động tức thì.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={exportCsv}
            className="glass-hover inline-flex h-10 items-center gap-1.5 rounded-full border border-border bg-app px-3.5 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition-[background-color,box-shadow,transform] duration-200"
          >
            <Download className="h-3.5 w-3.5" /> Xuất file CSV
          </button>
          <Link
            to="/app/vps/new"
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-primary-500 px-4 text-xs font-semibold text-white hover:bg-primary-600 active:scale-95 transition-[background-color,box-shadow,transform] duration-200 dark:bg-white dark:text-[#0B0E0F] dark:hover:bg-slate-200"
          >
            <Plus className="h-4 w-4" /> Thuê VPS mới
          </Link>
        </div>
      </div>

      {/* Pending Payment Highlight */}
      {firstPending && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-amber-500/35 bg-amber-500/10 p-4">
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-500/20 text-amber-600 dark:text-amber-400">
              <Clock className="h-4 w-4" />
            </span>
            <div className="text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-bold">
                  Bạn có {pendingList.length} đơn hàng đang chờ thanh toán VietQR
                </p>
                <span className="rounded bg-amber-500/20 px-2 py-0.5 font-medium text-amber-700 dark:text-amber-300">
                  Hết hạn trong <Countdown targetIso={firstPending.paymentExpiresAt} />
                </span>
              </div>
              <p className="mt-1 text-slate-600 dark:text-slate-300">
                Mã đơn: <code className="font-mono font-semibold text-primary-600 dark:text-primary-400">#{firstPending.orderCode}</code> · Gói:{' '}
                <strong>{firstPendingPlan?.name ?? 'VPS'}</strong> · Số tiền:{' '}
                <strong>{formatVnd(firstPending.totalAmount)}</strong>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCancelTargetId(firstPending.id)}
              className="h-9 rounded-full border border-border bg-surface px-3 text-xs font-semibold text-red-500 hover:bg-red-500/10 active:scale-95 transition-[background-color,box-shadow,transform] duration-200"
            >
              Hủy đơn
            </button>
            <Link
              to={`/app/orders/${firstPending.id}/pay`}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-amber-500 px-4 text-xs font-semibold text-white hover:bg-amber-600 active:scale-95 transition-[background-color,box-shadow,transform] duration-200"
            >
              <QrCode className="h-3.5 w-3.5" /> Quét VietQR ngay
            </Link>
          </div>
        </div>
      )}

      {/* Filter Bar */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {(
              [
                ['ALL', `Tất cả (${all.length})`],
                ['PENDING', `Chờ thanh toán (${pendingList.length})`],
                ['WORKING', `Đang xử lý (${workingList.length})`],
                ['COMPLETED', `Hoàn tất (${completedList.length})`],
                ['DEAD', `Đã hủy / Hết hạn (${deadList.length})`],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={cn(
                  'h-8 rounded-full px-3.5 text-xs font-semibold transition active:scale-95',
                  tab === key
                    ? 'bg-primary-500 text-white'
                    : 'glass-hover border border-border bg-surface text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800',
                )}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => void refetch()}
            className="glass-hover inline-flex h-8 items-center gap-1.5 rounded-full border border-border bg-surface px-3 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition-[background-color,box-shadow,transform] duration-200"
          >
            <RefreshCw className={cn('h-3.5 w-3.5', isFetching && 'animate-spin')} /> Làm mới
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[240px]">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm theo mã đơn (#KIRO...), tên gói hoặc hostname..."
              className="h-9 w-full rounded-lg border border-border bg-surface pl-9 pr-3 text-xs outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'ALL' | OrderType)}
            className="h-9 rounded-lg border border-border bg-surface px-3 text-xs outline-none"
          >
            <option value="ALL">Tất cả loại đơn</option>
            <option value="NEW_VPS">Mua mới</option>
            <option value="RENEW_VPS">Gia hạn</option>
          </select>
        </div>
      </div>

      {/* Table */}
      {isLoading ? (
        <TableSkeleton rows={5} />
      ) : isError ? (
        <div className="rounded-xl border border-border bg-surface p-8 text-center">
          <p className="text-sm text-red-500">Không tải được danh sách đơn hàng.</p>
          <button
            type="button"
            onClick={() => void refetch()}
            className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-primary-500 px-4 py-2 text-xs text-white active:scale-95 transition-[background-color,box-shadow,transform] duration-200 dark:bg-white dark:text-[#0B0E0F] dark:hover:bg-slate-200"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Thử lại
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<QrCode className="h-6 w-6" />}
          title={all.length === 0 ? 'Bạn chưa có đơn hàng nào' : 'Không tìm thấy đơn hàng phù hợp'}
          description="Chọn cấu hình gói VPS và thanh toán bằng VietQR để khởi tạo máy chủ trong 60 giây."
          actionLabel="+ Thuê VPS mới"
          actionTo="/app/vps/new"
          secondaryLabel={all.length > 0 ? 'Xóa bộ lọc' : undefined}
          onSecondary={() => {
            setTab('ALL');
            setTypeFilter('ALL');
            setSearch('');
          }}
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border bg-surface">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="border-b border-border bg-app/50 text-[11px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Mã đơn hàng</th>
                <th className="px-4 py-3">Loại đơn</th>
                <th className="px-4 py-3">Gói &amp; Máy chủ</th>
                <th className="px-4 py-3">Thời hạn</th>
                <th className="px-4 py-3">Tổng thanh toán</th>
                <th className="px-4 py-3">Trạng thái</th>
                <th className="px-4 py-3 text-right">Ngày tạo / Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((o) => {
                const plan = planMap.get(o.planId);
                const vps = o.targetVpsId ? vpsMap.get(o.targetVpsId) : undefined;
                const isDead = o.status === 'EXPIRED' || o.status === 'CANCELLED';
                const hasSvDiscount = Boolean(user?.studentVerified && plan && plan.studentDiscountPct > 0);

                return (
                  <tr
                    key={o.id}
                    className={cn(
                      'hover:bg-slate-50/70 dark:hover:bg-slate-800/40',
                      isDead && 'opacity-70',
                    )}
                  >
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-1.5">
                        <Link
                          to={`/app/orders/${o.id}/pay`}
                          className={cn(
                            'font-mono text-xs font-bold text-primary-600 hover:underline dark:text-primary-400',
                            isDead && 'line-through',
                          )}
                        >
                          #{o.orderCode}
                        </Link>
                        <button
                          type="button"
                          onClick={() => void handleCopyCode(o.id, o.orderCode)}
                          aria-label="Sao chép mã đơn"
                          className="glass-hover rounded-full p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-90 transition-[background-color,box-shadow,transform] duration-200"
                        >
                          {copiedId === o.id ? (
                            <Check className="h-3 w-3 text-emerald-500" />
                          ) : (
                            <Copy className="h-3 w-3" />
                          )}
                        </button>
                      </div>
                    </td>

                    <td className="px-4 py-4">
                      <span
                        className={cn(
                          'rounded border px-2 py-0.5 text-[11px] font-semibold',
                          o.orderType === 'NEW_VPS'
                            ? 'border-primary-500/30 bg-primary-50 text-primary-600 dark:bg-primary-500/15 dark:text-primary-400'
                            : 'border-cyan-500/30 bg-cyan-500/10 text-cyan-700 dark:text-cyan-400',
                        )}
                      >
                        {o.orderType === 'NEW_VPS' ? 'Mua mới' : 'Gia hạn'}
                      </span>
                    </td>

                    <td className="px-4 py-4 text-xs">
                      <p className={cn('font-bold', isDead && 'line-through')}>
                        {plan?.name ?? `Gói ${o.planId.slice(0, 8)}`}
                      </p>
                      {plan && (
                        <p className="text-slate-500">
                          {plan.vcpu} vCPU · {plan.ramMb} MB · {plan.diskGb} GB NVMe
                        </p>
                      )}
                      {vps && (
                        <p className="mt-0.5 inline-flex items-center gap-1 font-mono text-[11px] text-slate-500">
                          <Server className="h-3 w-3" /> {vps.hostname}
                        </p>
                      )}
                    </td>

                    <td className="px-4 py-4 text-xs font-medium">{o.months} Tháng</td>

                    <td className="px-4 py-4 text-xs">
                      <p className="font-mono text-sm font-bold">{formatVnd(o.totalAmount)}</p>
                      {hasSvDiscount && (
                        <p className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                          SV giảm {plan?.studentDiscountPct}%
                        </p>
                      )}
                    </td>

                    <td className="px-4 py-4">
                      <StatusBadge status={o.status} />
                      {o.status === 'PENDING_PAYMENT' && (
                        <p className="mt-1 text-[11px] text-amber-600 dark:text-amber-400">
                          Còn lại <Countdown targetIso={o.paymentExpiresAt} />
                        </p>
                      )}
                    </td>

                    <td className="px-4 py-4 text-right text-xs">
                      <p className="text-slate-500">{formatDateTime(o.createdAt)}</p>
                      <div className="mt-1.5 flex justify-end gap-1.5">
                        {o.status === 'PENDING_PAYMENT' ? (
                          <>
                            <button
                              type="button"
                              onClick={() => setCancelTargetId(o.id)}
                              className="rounded-full border border-border px-2.5 py-1 text-[11px] font-medium text-red-500 hover:bg-red-500/10 active:scale-95 transition-[background-color,box-shadow,transform] duration-200"
                            >
                              Hủy
                            </button>
                            <Link
                              to={`/app/orders/${o.id}/pay`}
                              className="rounded-full bg-primary-500 px-3 py-1 text-[11px] font-semibold text-white hover:bg-primary-600 active:scale-95 transition-[background-color,box-shadow,transform] duration-200 dark:bg-white dark:text-[#0B0E0F] dark:hover:bg-slate-200"
                            >
                              Thanh toán
                            </Link>
                          </>
                        ) : o.targetVpsId ? (
                          <Link
                            to={`/app/vps/${o.targetVpsId}`}
                            className="glass-hover rounded-full border border-border px-2.5 py-1 text-[11px] font-medium hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition-[background-color,box-shadow,transform] duration-200"
                          >
                            Xem VPS
                          </Link>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <div className="border-t border-border bg-app/40 px-4 py-2.5 text-[11px] text-slate-500">
            Hiển thị {filtered.length} / {all.length} đơn hàng
          </div>
        </div>
      )}

      <ConfirmModal
        open={cancelTargetId !== null}
        title="Hủy đơn hàng?"
        description="IP đang giữ chỗ cho đơn hàng này sẽ được giải phóng ngay lập tức."
        confirmText="Hủy đơn"
        loading={cancelOrder.isPending}
        onClose={() => setCancelTargetId(null)}
        onConfirm={() => {
          if (cancelTargetId) {
            cancelOrder.mutate(cancelTargetId, { onSuccess: () => setCancelTargetId(null) });
          }
        }}
      />
    </div>
  );
}