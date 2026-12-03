import { Fragment, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  Cpu,
  Download,
  QrCode,
  RefreshCw,
  RotateCcw,
  Search,
} from 'lucide-react';
import { adminApi } from '@/api/admin';
import { extractErrorMessage } from '@/api/client';
import type { OrderStatus, OrderType, PaymentTransaction, PlanEntity, ProvisioningJob } from '@/api/types';
import { useUiStore } from '@/stores/ui.store';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Countdown } from '@/components/shared/Countdown';
import { cn, formatDateTime, formatVnd } from '@/lib/format';

type StatusTab = 'ALL' | 'PENDING' | 'PROVISIONING' | 'COMPLETED' | 'ISSUE' | 'DEAD';

export function AdminOrdersPage() {
  const { data: orders, isLoading, isFetching } = useQuery({
    queryKey: ['admin', 'orders'],
    queryFn: adminApi.listOrders,
  });
  const { data: payments } = useQuery({ queryKey: ['admin', 'payments'], queryFn: adminApi.listPayments });
  const { data: plans } = useQuery({ queryKey: ['admin', 'plans'], queryFn: adminApi.listPlans });
  const { data: vpsList } = useQuery({ queryKey: ['admin', 'vps'], queryFn: adminApi.listVps });
  const { data: jobs } = useQuery({ queryKey: ['admin', 'jobs'], queryFn: adminApi.listJobs });

  const qc = useQueryClient();
  const pushToast = useUiStore((s) => s.pushToast);

  const [tab, setTab] = useState<StatusTab>('ALL');
  const [typeFilter, setTypeFilter] = useState<'ALL' | OrderType>('ALL');
  const [search, setSearch] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const retryJob = useMutation({
    mutationFn: (id: string) => adminApi.retryJob(id),
    onSuccess: () => {
      pushToast('success', 'Đã đưa job vào hàng đợi chạy lại');
      void qc.invalidateQueries({ queryKey: ['admin', 'jobs'] });
      void qc.invalidateQueries({ queryKey: ['admin', 'orders'] });
    },
    onError: (err) => pushToast('error', extractErrorMessage(err)),
  });

  const planMap = useMemo(() => new Map<string, PlanEntity>((plans ?? []).map((p) => [p.id, p])), [plans]);
  const vpsMap = useMemo(
    () => new Map<string, Record<string, unknown>>((vpsList ?? []).map((v) => [String(v.id), v])),
    [vpsList],
  );
  const paymentsByOrder = useMemo(() => {
    const m = new Map<string, PaymentTransaction[]>();
    for (const p of payments ?? []) {
      const list = m.get(p.orderId) ?? [];
      list.push(p);
      m.set(p.orderId, list);
    }
    return m;
  }, [payments]);
  const jobByOrder = useMemo(() => {
    const m = new Map<string, ProvisioningJob>();
    for (const j of jobs ?? []) {
      if (j.orderId && !m.has(j.orderId)) {
        m.set(j.orderId, j);
      }
    }
    return m;
  }, [jobs]);

  const allOrders = orders ?? [];
  const todayStr = new Date().toISOString().slice(0, 10);
  const todayCount = allOrders.filter((o) => String(o.createdAt ?? '').startsWith(todayStr)).length;
  const completedOrders = allOrders.filter((o) => String(o.status) === 'COMPLETED');
  const completedRevenue = completedOrders.reduce((s, o) => s + Number(o.totalAmount ?? 0), 0);
  const completionPct = allOrders.length > 0 ? Math.round((completedOrders.length / allOrders.length) * 100) : 0;

  const pendingOrders = allOrders.filter((o) => String(o.status) === 'PENDING_PAYMENT');
  const pendingAmount = pendingOrders.reduce((s, o) => s + Number(o.totalAmount ?? 0), 0);
  const expiringSoon = pendingOrders.filter((o) => {
    const exp = o.paymentExpiresAt ? new Date(String(o.paymentExpiresAt)).getTime() : 0;
    return exp > Date.now() && exp - Date.now() <= 5 * 60 * 1000;
  }).length;

  const provisioningOrders = allOrders.filter(
    (o) => String(o.status) === 'PAID' || String(o.status) === 'PROVISIONING',
  );
  const activeWorkerJobs = (jobs ?? []).filter((j) => j.status === 'QUEUED' || j.status === 'RUNNING').length;

  const issuePayments = (payments ?? []).filter((p) => p.status !== 'SUCCESS');
  const issueOrderIds = new Set(issuePayments.map((p) => p.orderId));

  const deadOrders = allOrders.filter(
    (o) => String(o.status) === 'EXPIRED' || String(o.status) === 'CANCELLED',
  );
  const failedOrIssueOrders = allOrders.filter(
    (o) => String(o.status) === 'FAILED' || issueOrderIds.has(String(o.id)),
  );

  const filtered = allOrders.filter((o) => {
    const id = String(o.id);
    const status = String(o.status) as OrderStatus;
    const orderType = String(o.orderType) as OrderType;

    if (typeFilter !== 'ALL' && orderType !== typeFilter) return false;
    if (tab === 'PENDING' && status !== 'PENDING_PAYMENT') return false;
    if (tab === 'PROVISIONING' && status !== 'PAID' && status !== 'PROVISIONING') return false;
    if (tab === 'COMPLETED' && status !== 'COMPLETED') return false;
    if (tab === 'ISSUE' && status !== 'FAILED' && !issueOrderIds.has(id)) return false;
    if (tab === 'DEAD' && status !== 'EXPIRED' && status !== 'CANCELLED') return false;

    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      String(o.orderCode ?? '').toLowerCase().includes(q) ||
      String(o.hostname ?? '').toLowerCase().includes(q) ||
      String(o.userId ?? '').toLowerCase().includes(q)
    );
  });

  const exportCsv = () => {
    const rows = [
      ['orderCode', 'orderType', 'status', 'months', 'totalAmount', 'hostname', 'createdAt'].join(','),
      ...filtered.map((o) =>
        [
          o.orderCode,
          o.orderType,
          o.status,
          o.months,
          o.totalAmount,
          o.hostname ?? '',
          o.createdAt,
        ].join(','),
      ),
    ].join('\n');
    const blob = new Blob([rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kiro-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs text-slate-500">Kiro Admin / Quản trị giao dịch / Đơn hàng toàn hệ thống</p>
          <h1 className="mt-1 playfair-display text-3xl tracking-tight text-slate-900 dark:text-white">
            Quản lý Đơn hàng &amp; Đối soát VietQR
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Theo dõi dòng tiền nạp tự động, tình trạng provision đơn hàng mua mới/gia hạn và đối soát webhook ngân hàng.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={exportCsv}
            className="glass-hover inline-flex h-10 items-center gap-1.5 rounded-full border border-border bg-surface px-3.5 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition-[background-color,box-shadow,transform] duration-200"
          >
            <Download className="h-3.5 w-3.5" /> Xuất CSV
          </button>
          <button
            type="button"
            onClick={() => void qc.invalidateQueries({ queryKey: ['admin'] })}
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-primary-500 px-4 text-xs font-semibold text-white hover:bg-primary-600 active:scale-95 transition-[background-color,box-shadow,transform] duration-200 dark:bg-white dark:text-[#0B0E0F] dark:hover:bg-slate-200"
          >
            <RefreshCw className={cn('h-3.5 w-3.5', isFetching && 'animate-spin')} /> Làm mới
          </button>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-border bg-surface p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            <span>Tổng đơn hàng</span>
            <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] text-emerald-600 dark:text-emerald-400">
              {completionPct}% Hoàn tất
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold">
            {allOrders.length} <span className="text-xs font-normal text-slate-500">đơn ({todayCount} hôm nay)</span>
          </p>
          <p className="mt-2 text-xs text-slate-500">Doanh thu chốt: {formatVnd(completedRevenue)}</p>
        </div>

        <div className="rounded-xl border border-border bg-surface p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            <span>Chờ VietQR quét</span>
            {expiringSoon > 0 && (
              <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] text-amber-600 dark:text-amber-400">
                {expiringSoon} sắp hết hạn
              </span>
            )}
          </div>
          <p className="mt-2 text-2xl font-bold">
            {pendingOrders.length} <span className="text-xs font-normal text-slate-500">đơn chờ</span>
          </p>
          <p className="mt-2 text-xs text-slate-500">Tổng giữ chỗ IP: {formatVnd(pendingAmount)}</p>
        </div>

        <div className="rounded-xl border border-border bg-surface p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            <span>Đang khởi tạo VM</span>
            <span className="rounded-full bg-primary-50 px-2 py-0.5 text-[10px] text-primary-600 dark:bg-primary-500/15 dark:text-primary-400">
              Proxmox PVE
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold">
            {provisioningOrders.length} <span className="text-xs font-normal text-slate-500">đơn</span>
          </p>
          <p className="mt-2 text-xs text-slate-500">{activeWorkerJobs} worker jobs đang xử lý</p>
        </div>

        <div className="rounded-xl border border-border bg-surface p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            <span>Cần tra soát tiền</span>
            <span
              className={cn(
                'rounded-full px-2 py-0.5 text-[10px]',
                issuePayments.length > 0
                  ? 'bg-red-500/15 text-red-600 dark:text-red-400'
                  : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
              )}
            >
              {issuePayments.length > 0 ? 'Cần kiểm tra' : 'Ổn định'}
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold text-red-500">
            {issuePayments.length} <span className="text-xs font-normal text-slate-500">giao dịch</span>
          </p>
          <p className="mt-2 text-xs text-slate-500">Sai số tiền hoặc cần đối soát thủ công</p>
        </div>
      </div>

      {/* Search + Type Filter + Status Pills */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[240px]">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm theo mã đơn (KIRO...), hostname hoặc User ID..."
              className="h-9 w-full rounded-lg border border-border bg-surface pl-9 pr-3 text-xs outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'ALL' | OrderType)}
            className="h-9 rounded-lg border border-border bg-surface px-3 text-xs outline-none"
          >
            <option value="ALL">Loại đơn: Tất cả</option>
            <option value="NEW_VPS">Mua mới (NEW_VPS)</option>
            <option value="RENEW_VPS">Gia hạn (RENEW_VPS)</option>
          </select>
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              ['ALL', `Tất cả (${allOrders.length})`],
              ['PENDING', `Chờ thanh toán (${pendingOrders.length})`],
              ['PROVISIONING', `Đang khởi tạo (${provisioningOrders.length})`],
              ['COMPLETED', `Hoàn tất (${completedOrders.length})`],
              ['ISSUE', `Lỗi / Sai đối soát (${failedOrIssueOrders.length})`],
              ['DEAD', `Đã hủy / Hết hạn (${deadOrders.length})`],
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
      </div>

      {/* Expandable Orders Table */}
      <div className="overflow-x-auto rounded-xl border border-border bg-surface">
        <table className="w-full min-w-[860px] text-left text-sm">
          <thead className="border-b border-border bg-app/50 text-[11px] uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-4 py-3">Mã đơn</th>
              <th className="px-4 py-3">Hostname / User ID</th>
              <th className="px-4 py-3">Loại</th>
              <th className="px-4 py-3">Gói VPS &amp; Thời hạn</th>
              <th className="px-4 py-3">Tổng tiền</th>
              <th className="px-4 py-3">Trạng thái</th>
              <th className="px-4 py-3">Thời gian</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {isLoading ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-xs text-slate-500">
                  Đang tải danh sách đơn hàng...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-xs text-slate-500">
                  Không có đơn hàng nào phù hợp.
                </td>
              </tr>
            ) : (
              filtered.map((o) => {
                const id = String(o.id);
                const status = String(o.status) as OrderStatus;
                const orderType = String(o.orderType) as OrderType;
                const plan = planMap.get(String(o.planId));
                const totalAmount = Number(o.totalAmount ?? 0);
                const orderTxs = paymentsByOrder.get(id) ?? [];
                const latestTx = orderTxs[0];
                const hasMismatch = orderTxs.some((t) => t.status !== 'SUCCESS');
                const linkedVps = o.targetVpsId ? vpsMap.get(String(o.targetVpsId)) : undefined;
                const linkedJob = jobByOrder.get(id);
                const expanded = expandedId === id;

                return (
                  <Fragment key={id}>
                    <tr
                      onClick={() => setExpandedId(expanded ? null : id)}
                      className={cn(
                        'cursor-pointer transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/40',
                        hasMismatch && 'bg-red-500/[0.03]',
                      )}
                    >
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2">
                          {expanded ? (
                            <ChevronDown className="h-4 w-4 text-slate-400" />
                          ) : (
                            <ChevronRight className="h-4 w-4 text-slate-400" />
                          )}
                          <span className="font-mono text-xs font-bold text-primary-600 dark:text-primary-400">
                            {String(o.orderCode)}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="text-xs font-semibold">{o.hostname ? String(o.hostname) : '—'}</p>
                        <p className="font-mono text-[11px] text-slate-400">UID: {String(o.userId).slice(0, 8)}…</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={cn(
                            'rounded px-2 py-0.5 text-[10px] font-bold',
                            orderType === 'NEW_VPS'
                              ? 'bg-primary-50 text-primary-600 dark:bg-primary-500/15 dark:text-primary-400'
                              : 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-400',
                          )}
                        >
                          {orderType === 'NEW_VPS' ? 'MUA MỚI' : 'GIA HẠN'}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-xs">
                        <p className="font-semibold">{plan?.name ?? String(o.planId).slice(0, 8)}</p>
                        <p className="text-slate-500">
                          {String(o.months)} tháng
                          {plan && ` · ${plan.vcpu}vCPU / ${plan.ramMb}MB`}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs font-bold">
                        {formatVnd(totalAmount)}
                        {hasMismatch && <p className="text-[10px] font-medium text-red-500">Lệch đối soát</p>}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={status} />
                        {status === 'PENDING_PAYMENT' && Boolean(o.paymentExpiresAt) && (
                          <div className="mt-1 text-[10px] text-slate-500">
                            Còn <Countdown targetIso={String(o.paymentExpiresAt)} />
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-500">
                        {formatDateTime(String(o.createdAt))}
                      </td>
                    </tr>

                    {expanded && (
                      <tr className="bg-app/60">
                        <td colSpan={7} className="px-6 py-4">
                          {hasMismatch && latestTx && (
                            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-600 dark:text-red-400">
                              <span className="inline-flex items-center gap-2 font-semibold">
                                <AlertTriangle className="h-4 w-4 shrink-0" />
                                Cảnh báo đối soát: Nhận {formatVnd(latestTx.amount)} / Đơn yêu cầu{' '}
                                {formatVnd(totalAmount)} ({latestTx.status})
                              </span>
                              <Link to="/admin/payments" className="font-semibold underline">
                                Mở Giao dịch →
                              </Link>
                            </div>
                          )}

                          <div className="grid gap-4 md:grid-cols-3">
                            {/* Col 1: Payment */}
                            <div className="rounded-xl border border-border bg-surface p-4 text-xs">
                              <p className="flex items-center gap-1.5 font-bold">
                                <QrCode className="h-3.5 w-3.5 text-primary-500" /> Đối soát giao dịch VietQR
                              </p>
                              {latestTx ? (
                                <dl className="mt-2.5 space-y-1.5">
                                  <div className="flex justify-between">
                                    <dt className="text-slate-500">Mã GD cổng:</dt>
                                    <dd className="font-mono font-semibold">{latestTx.gatewayTxId}</dd>
                                  </div>
                                  <div className="flex justify-between">
                                    <dt className="text-slate-500">Nguồn:</dt>
                                    <dd>{latestTx.provider}</dd>
                                  </div>
                                  <div className="flex justify-between">
                                    <dt className="text-slate-500">Số tiền nhận:</dt>
                                    <dd className="font-mono font-semibold">{formatVnd(latestTx.amount)}</dd>
                                  </div>
                                  <div className="flex justify-between">
                                    <dt className="text-slate-500">Thanh toán lúc:</dt>
                                    <dd>{formatDateTime(o.paidAt ? String(o.paidAt) : latestTx.createdAt)}</dd>
                                  </div>
                                </dl>
                              ) : (
                                <p className="mt-2.5 text-slate-500">Chưa ghi nhận giao dịch thanh toán.</p>
                              )}
                            </div>

                            {/* Col 2: Provisioning */}
                            <div className="rounded-xl border border-border bg-surface p-4 text-xs">
                              <p className="flex items-center gap-1.5 font-bold">
                                <Cpu className="h-3.5 w-3.5 text-primary-500" /> Tiến trình Provisioning Proxmox
                              </p>
                              <dl className="mt-2.5 space-y-1.5">
                                <div className="flex justify-between">
                                  <dt className="text-slate-500">Target VPS:</dt>
                                  <dd className="font-mono">
                                    {linkedVps ? `${String(linkedVps.hostname)} (VMID ${linkedVps.vmid ?? '—'})` : '—'}
                                  </dd>
                                </div>
                                <div className="flex justify-between">
                                  <dt className="text-slate-500">Job gần nhất:</dt>
                                  <dd className="font-mono">{linkedJob?.action ?? '—'}</dd>
                                </div>
                                <div className="flex justify-between">
                                  <dt className="text-slate-500">Trạng thái Job:</dt>
                                  <dd>{linkedJob ? <StatusBadge status={linkedJob.status} /> : '—'}</dd>
                                </div>
                              </dl>
                              {linkedJob?.errorMessage && (
                                <p className="mt-2 truncate font-mono text-[11px] text-red-500">
                                  {linkedJob.errorMessage}
                                </p>
                              )}
                            </div>

                            {/* Col 3: Actions */}
                            <div className="flex flex-col justify-between rounded-xl border border-border bg-surface p-4 text-xs">
                              <div>
                                <p className="font-bold">Thao tác &amp; Liên kết nhanh</p>
                                <p className="mt-1 font-mono text-[11px] text-slate-400">Order ID: {id}</p>
                              </div>
                              <div className="mt-3 flex flex-wrap gap-2">
                                {linkedJob?.status === 'FAILED' && (
                                  <button
                                    type="button"
                                    disabled={retryJob.isPending}
                                    onClick={() => retryJob.mutate(linkedJob.id)}
                                    className="inline-flex h-8 items-center gap-1 rounded-full bg-primary-500 px-3 font-semibold text-white hover:bg-primary-600 active:scale-95 transition-[background-color,box-shadow,transform] duration-200 dark:bg-white dark:text-[#0B0E0F] dark:hover:bg-slate-200"
                                  >
                                    <RotateCcw className="h-3.5 w-3.5" /> Chạy lại Job
                                  </button>
                                )}
                                <Link
                                  to="/admin/jobs"
                                  className="glass-hover inline-flex h-8 items-center rounded-full border border-border px-3 font-medium hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition-[background-color,box-shadow,transform] duration-200"
                                >
                                  Xem Jobs
                                </Link>
                                <Link
                                  to="/admin/vps"
                                  className="glass-hover inline-flex h-8 items-center rounded-full border border-border px-3 font-medium hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition-[background-color,box-shadow,transform] duration-200"
                                >
                                  Xem VPS
                                </Link>
                              </div>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })
            )}
          </tbody>
        </table>
        <div className="border-t border-border bg-app/40 px-4 py-2.5 text-[11px] text-slate-500">
          Hiển thị {filtered.length} / {allOrders.length} đơn hàng · Bấm vào từng dòng để xem chi tiết đối soát &amp;
          Provisioning
        </div>
      </div>
    </div>
  );
}