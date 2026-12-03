import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  Network,
  RefreshCw,
  RotateCcw,
  Server,
  TrendingUp,
} from 'lucide-react';
import { adminApi } from '@/api/admin';
import { extractErrorMessage } from '@/api/client';
import { useUiStore } from '@/stores/ui.store';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { cn, formatDateTime, formatVnd } from '@/lib/format';

interface DayPoint {
  key: string;
  label: string;
  revenue: number;
  count: number;
}

function RevenueChart({ points }: { points: DayPoint[] }) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const w = 680;
  const h = 190;
  const padX = 24;
  const padY = 18;
  const maxRev = Math.max(1, ...points.map((p) => p.revenue));
  const maxCnt = Math.max(1, ...points.map((p) => p.count));

  const coords = points.map((p, i) => {
    const x = padX + (points.length <= 1 ? 0 : (i / (points.length - 1)) * (w - padX * 2));
    const y = h - padY - (p.revenue / maxRev) * (h - padY * 2);
    const yCnt = h - padY - (p.count / maxCnt) * (h - padY * 2);
    return { x, y, yCnt, ...p };
  });

  const linePath = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x} ${c.y}`).join(' ');
  const cntPath = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x} ${c.yCnt}`).join(' ');
  const areaPath =
    coords.length > 0
      ? `${linePath} L ${coords[coords.length - 1].x} ${h - padY} L ${coords[0].x} ${h - padY} Z`
      : '';

  const hovered = hoverIdx !== null ? coords[hoverIdx] : null;

  return (
    <div className="relative mt-4">
      {hovered && (
        <div className="mb-2 inline-flex items-center gap-3 rounded-lg bg-[#0B0E0F] px-3 py-1.5 text-xs text-white">
          <span className="font-mono text-slate-300">{hovered.label}</span>
          <span className="font-semibold text-accent-400">{formatVnd(hovered.revenue)}</span>
          <span className="text-slate-300">· {hovered.count} đơn</span>
        </div>
      )}
      <svg viewBox={`0 0 ${w} ${h}`} className="h-52 w-full overflow-visible">
        <defs>
          <linearGradient id="kiroRevFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#A16207" stopOpacity="0.25" />
            <stop offset="100%" stopColor="#A16207" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75, 1].map((ratio) => {
          const y = h - padY - ratio * (h - padY * 2);
          return <line key={ratio} x1={padX} x2={w - padX} y1={y} y2={y} stroke="currentColor" className="text-border" strokeDasharray="3 3" />;
        })}
        {areaPath && <path d={areaPath} fill="url(#kiroRevFill)" />}
        {cntPath && (
          <path d={cntPath} fill="none" stroke="#D4A017" strokeWidth="1.75" strokeDasharray="4 4" />
        )}
        {linePath && <path d={linePath} fill="none" stroke="#A16207" strokeWidth="2.5" />}
        {coords.map((c, i) => (
          <g key={c.key} onMouseEnter={() => setHoverIdx(i)} onMouseLeave={() => setHoverIdx(null)}>
            <circle cx={c.x} cy={c.y} r={hoverIdx === i ? 5 : 3} className="fill-primary-500 stroke-white dark:stroke-slate-900" strokeWidth="1.5" />
            <rect x={c.x - 12} y={0} width={24} height={h} fill="transparent" className="cursor-pointer" />
          </g>
        ))}
      </svg>
      <div className="mt-1 flex justify-between px-4 font-mono text-[10px] text-slate-400">
        <span>{points[0]?.label}</span>
        <span>{points[Math.floor(points.length / 2)]?.label}</span>
        <span>Hôm nay ({points[points.length - 1]?.label})</span>
      </div>
    </div>
  );
}

export function AdminDashboardPage() {
  const [daysRange, setDaysRange] = useState<7 | 14 | 30>(30);
  const [expandedPayment, setExpandedPayment] = useState<string | null>(null);

  const { data: orders, isFetching: fetchingOrders } = useQuery({
    queryKey: ['admin', 'orders'],
    queryFn: adminApi.listOrders,
  });
  const { data: vps } = useQuery({ queryKey: ['admin', 'vps'], queryFn: adminApi.listVps });
  const { data: ips } = useQuery({ queryKey: ['admin', 'ips'], queryFn: () => adminApi.listIps() });
  const { data: payments } = useQuery({ queryKey: ['admin', 'payments'], queryFn: adminApi.listPayments });
  const { data: jobs } = useQuery({ queryKey: ['admin', 'jobs'], queryFn: adminApi.listJobs });
  const { data: nodes } = useQuery({ queryKey: ['admin', 'nodes'], queryFn: adminApi.listNodes });

  const qc = useQueryClient();
  const pushToast = useUiStore((s) => s.pushToast);

  const retry = useMutation({
    mutationFn: (id: string) => adminApi.retryJob(id),
    onSuccess: () => {
      pushToast('success', 'Đã đưa job vào hàng đợi chạy lại');
      void qc.invalidateQueries({ queryKey: ['admin', 'jobs'] });
    },
    onError: (err) => pushToast('error', extractErrorMessage(err)),
  });

  const refreshAll = () => {
    void qc.invalidateQueries({ queryKey: ['admin'] });
    pushToast('info', 'Đang làm mới dữ liệu quản trị...');
  };

  const successPayments = payments?.filter((p) => p.status === 'SUCCESS') ?? [];
  const totalRevenue = successPayments.reduce((sum, p) => sum + p.amount, 0);
  const reviewPayments = payments?.filter((p) => p.status !== 'SUCCESS') ?? [];

  const pendingOrders = orders?.filter((o) => String(o.status) === 'PENDING_PAYMENT') ?? [];
  const pendingAmount = pendingOrders.reduce((sum, o) => sum + Number(o.totalAmount ?? 0), 0);
  const completedOrders = orders?.filter((o) => String(o.status) === 'COMPLETED').length ?? 0;
  const completionRate = orders && orders.length > 0 ? Math.round((completedOrders / orders.length) * 100) : 0;

  const totalVps = vps?.length ?? 0;
  const runningVps = vps?.filter((v) => String(v.status) === 'RUNNING').length ?? 0;
  const stoppedVps = vps?.filter((v) => String(v.status) === 'STOPPED').length ?? 0;
  const suspendedVps = vps?.filter((v) => String(v.status) === 'SUSPENDED').length ?? 0;
  const runningPct = totalVps > 0 ? Math.round((runningVps / totalVps) * 100) : 0;

  const totalIps = ips?.length ?? 0;
  const availableIps = ips?.filter((i) => i.status === 'AVAILABLE').length ?? 0;
  const availPub = ips?.filter((i) => i.status === 'AVAILABLE' && i.ipType === 'PUBLIC_V4').length ?? 0;
  const availNat = ips?.filter((i) => i.status === 'AVAILABLE' && i.ipType === 'INTERNAL_NAT').length ?? 0;
  const usedIpPct = totalIps > 0 ? Math.round(((totalIps - availableIps) / totalIps) * 100) : 0;

  const failedJobs = jobs?.filter((j) => j.status === 'FAILED') ?? [];
  const queuedJobs = jobs?.filter((j) => j.status === 'QUEUED').length ?? 0;
  const runningJobs = jobs?.filter((j) => j.status === 'RUNNING').length ?? 0;

  const chartPoints = useMemo<DayPoint[]>(() => {
    const map = new Map<string, { revenue: number; count: number }>();
    const now = new Date();
    for (let i = daysRange - 1; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      map.set(key, { revenue: 0, count: 0 });
    }
    for (const p of successPayments) {
      const key = String(p.createdAt).slice(0, 10);
      const cur = map.get(key);
      if (cur) cur.revenue += p.amount;
    }
    for (const o of orders ?? []) {
      const key = String(o.createdAt ?? '').slice(0, 10);
      const cur = map.get(key);
      if (cur) cur.count += 1;
    }
    return Array.from(map.entries()).map(([key, val]) => ({
      key,
      label: `${key.slice(8, 10)}/${key.slice(5, 7)}`,
      revenue: val.revenue,
      count: val.count,
    }));
  }, [daysRange, orders, successPayments]);

  const peakDay = chartPoints.reduce<DayPoint | null>(
    (best, cur) => (!best || cur.revenue > best.revenue ? cur : best),
    null,
  );
  const avgDailyRevenue = Math.round(
    chartPoints.reduce((s, c) => s + c.revenue, 0) / Math.max(1, chartPoints.length),
  );

  const exportCsv = () => {
    const rows = [
      ['gatewayTxId', 'provider', 'amount', 'status', 'createdAt'].join(','),
      ...(payments ?? []).map((p) =>
        [p.gatewayTxId, p.provider, p.amount, p.status, p.createdAt].join(','),
      ),
    ].join('\n');
    const blob = new Blob([rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kiro-payments-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span>Kiro Admin / Tổng quan hệ thống</span>
            <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-medium text-emerald-600 dark:text-emerald-400">
              ● {nodes?.filter((n) => n.active).length ?? 0} Node hoạt động
            </span>
          </div>
          <h1 className="mt-1 playfair-display text-3xl tracking-tight text-slate-900 dark:text-white">
            Tổng quan điều hành
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Giám sát doanh thu thời gian thực, tài nguyên cụm hạ tầng KVM/NAT và xử lý các giao dịch/jobs bất thường.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={refreshAll}
            className="glass-hover inline-flex h-9 items-center gap-1.5 rounded-full border border-border bg-surface px-3 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition-[background-color,box-shadow,transform] duration-200"
          >
            <RefreshCw className={cn('h-3.5 w-3.5', fetchingOrders && 'animate-spin')} />
            Tải lại dữ liệu
          </button>
          <button
            type="button"
            onClick={exportCsv}
            className="glass-hover inline-flex h-9 items-center gap-1.5 rounded-full border border-border bg-surface px-3 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition-[background-color,box-shadow,transform] duration-200"
          >
            <Download className="h-3.5 w-3.5" />
            Xuất CSV giao dịch
          </button>
          <Link
            to="/admin/nodes"
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary-500 px-3.5 text-xs font-semibold text-white hover:bg-primary-600 active:scale-95 transition-[background-color,box-shadow,transform] duration-200 dark:bg-white dark:text-[#0B0E0F] dark:hover:bg-slate-200"
          >
            Quản lý Nodes
          </Link>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* KPI 1 */}
        <div className="flex flex-col justify-between rounded-xl border border-border bg-surface p-5">
          <div>
            <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <span>Doanh thu VietQR</span>
              <CreditCard className="h-4 w-4 text-primary-500" />
            </div>
            <p className="mt-2 text-2xl font-bold">{formatVnd(totalRevenue)}</p>
            <p className="mt-1 text-xs text-slate-500">{successPayments.length} giao dịch thành công</p>
          </div>
          <div className="mt-4 rounded-lg bg-primary-50/70 px-3 py-2 text-xs font-medium text-primary-700 dark:bg-primary-500/15 dark:text-primary-400">
            Đơn hoàn tất: {completedOrders} / {orders?.length ?? 0}
          </div>
        </div>

        {/* KPI 2 */}
        <div className="flex flex-col justify-between rounded-xl border border-border bg-surface p-5">
          <div>
            <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <span>Đơn hàng đang chờ</span>
              <Clock className="h-4 w-4 text-amber-500" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold">{pendingOrders.length} đơn</span>
              <span className="font-mono text-xs text-slate-500">~ {formatVnd(pendingAmount)}</span>
            </div>
            <p className="mt-1 text-xs text-slate-500">Chờ tín hiệu Webhook / Giả lập</p>
          </div>
          <Link
            to="/admin/orders"
            className="mt-4 flex items-center justify-between rounded-full bg-amber-500/10 px-3 py-2 text-xs font-medium text-amber-700 hover:bg-amber-500/20 dark:text-amber-400 active:scale-95 transition-[background-color,box-shadow,transform] duration-200"
          >
            <span>Xem danh sách đơn</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* KPI 3 */}
        <div className="flex flex-col justify-between rounded-xl border border-border bg-surface p-5">
          <div>
            <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <span>Tổng VPS Active</span>
              <Server className="h-4 w-4 text-emerald-500" />
            </div>
            <div className="mt-2 flex items-baseline justify-between gap-2">
              <span className="text-2xl font-bold">{runningVps} máy</span>
              <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                {runningPct}% Running
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500">Tổng {totalVps} VPS trên toàn cụm</p>
          </div>
          <div className="mt-4 flex items-center justify-between text-[11px] text-slate-500">
            <span>Tắt: {stoppedVps}</span>
            <span>Tạm khóa: {suspendedVps}</span>
          </div>
        </div>

        {/* KPI 4 */}
        <div className="flex flex-col justify-between rounded-xl border border-border bg-surface p-5">
          <div>
            <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <span>Kho IP khả dụng</span>
              <Network className="h-4 w-4 text-accent-400" />
            </div>
            <div className="mt-2 flex items-baseline justify-between gap-2">
              <span className="text-2xl font-bold">
                {availableIps} <span className="text-sm font-normal text-slate-400">/ {totalIps}</span>
              </span>
              <span className="text-xs font-semibold text-amber-600 dark:text-amber-400">{usedIpPct}% đã dùng</span>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Public: {availPub} · NAT: {availNat}
            </p>
          </div>
          <div className="mt-4 flex items-center justify-between gap-2">
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
              <div className="h-full rounded-full bg-primary-500" style={{ width: `${usedIpPct}%` }} />
            </div>
            <Link
              to="/admin/ip-pools"
              className="rounded-full bg-primary-500 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-primary-600 active:scale-95 transition-[background-color,box-shadow,transform] duration-200 dark:bg-white dark:text-[#0B0E0F] dark:hover:bg-slate-200"
            >
              + IP
            </Link>
          </div>
        </div>
      </div>

      {/* Revenue & Orders Trend Chart */}
      <div className="rounded-xl border border-border bg-surface p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold">
              <TrendingUp className="h-4 w-4 text-primary-500" /> Xu hướng doanh thu &amp; Tăng trưởng đơn hàng
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Tổng hợp dữ liệu giao dịch thực tế trong {daysRange} ngày gần nhất
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-3 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-primary-500" /> Doanh thu
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-accent-400" /> Số đơn
              </span>
            </div>
            <div className="flex rounded-lg border border-border bg-app p-0.5 text-xs">
              {([7, 14, 30] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDaysRange(d)}
                  className={cn(
                    'rounded-full px-2.5 py-1 font-medium active:scale-95',
                    daysRange === d ? 'bg-primary-500 text-white' : 'text-slate-500 hover:text-slate-800',
                  )}
                >
                  {d} ngày
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-border bg-app p-3.5">
            <p className="text-[11px] text-slate-500">Đỉnh doanh thu ngày</p>
            <p className="mt-1 text-base font-bold">
              {formatVnd(peakDay?.revenue ?? 0)}{' '}
              <span className="text-xs font-normal text-slate-500">({peakDay?.label ?? '—'})</span>
            </p>
          </div>
          <div className="rounded-xl border border-border bg-app p-3.5">
            <p className="text-[11px] text-slate-500">Trung bình ngày</p>
            <p className="mt-1 text-base font-bold">{formatVnd(avgDailyRevenue)} / ngày</p>
          </div>
          <div className="rounded-xl border border-border bg-app p-3.5">
            <p className="text-[11px] text-slate-500">Tỉ lệ hoàn tất đơn</p>
            <p className="mt-1 text-base font-bold text-emerald-600 dark:text-emerald-400">
              {completionRate}% <span className="text-xs font-normal text-slate-500">({completedOrders} đơn)</span>
            </p>
          </div>
        </div>

        <RevenueChart points={chartPoints} />
      </div>

      {/* Bottom 2-Column Action Panels */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Left: Mismatch / Review Payments */}
        <div className="flex flex-col justify-between rounded-xl border border-border bg-surface p-5">
          <div>
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-red-500/10 text-red-500">
                  <AlertTriangle className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="text-sm font-bold">Sai lệch số tiền &amp; Đối soát VietQR</h2>
                  <p className="text-xs text-slate-500">Giao dịch ngân hàng cần Admin kiểm tra</p>
                </div>
              </div>
              <span className="rounded-full bg-red-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-red-600 dark:text-red-400">
                {reviewPayments.length} sự cố
              </span>
            </div>

            {reviewPayments.length === 0 ? (
              <div className="mt-5 flex items-center gap-2 rounded-xl border border-dashed border-border bg-app p-6 text-sm text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="h-4 w-4" /> Không có giao dịch sai lệch nào cần xử lý.
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {reviewPayments.slice(0, 5).map((p) => (
                  <div key={p.id} className="rounded-xl border border-border bg-app p-3.5 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <StatusBadge status={p.status} />
                        <span className="font-mono font-semibold">{p.gatewayTxId}</span>
                      </div>
                      <span className="text-slate-500">{formatDateTime(p.createdAt)}</span>
                    </div>
                    <div className="mt-2 flex items-center justify-between">
                      <span className="text-slate-500">Nguồn: {p.provider}</span>
                      <span className="font-semibold text-red-500">{formatVnd(p.amount)}</span>
                    </div>
                    {expandedPayment === p.id && (
                      <pre className="mt-2 overflow-x-auto rounded-lg bg-[#0B0E0F] p-2.5 font-mono text-[11px] text-slate-200">
                        {p.rawPayload}
                      </pre>
                    )}
                    <button
                      type="button"
                      onClick={() => setExpandedPayment(expandedPayment === p.id ? null : p.id)}
                      className="mt-2 text-[11px] font-medium text-primary-500 hover:underline active:scale-95 transition-[background-color,box-shadow,transform] duration-200"
                    >
                      {expandedPayment === p.id ? 'Ẩn payload' : 'Xem payload thô'}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-xs text-slate-500">
            <span>Tổng {payments?.length ?? 0} giao dịch đã ghi nhận</span>
            <Link to="/admin/payments" className="font-semibold text-primary-500 hover:underline">
              Xem tất cả →
            </Link>
          </div>
        </div>

        {/* Right: Failed Provisioning Jobs */}
        <div className="flex flex-col justify-between rounded-xl border border-border bg-surface p-5">
          <div>
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-red-500/10 text-red-500">
                  <Activity className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="text-sm font-bold">Lỗi khởi tạo cụm &amp; Hàng đợi Job</h2>
                  <p className="text-xs text-slate-500">Tiến trình Proxmox Cloud-Init / QEMU</p>
                </div>
              </div>
              <span className="rounded-full bg-red-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-red-600 dark:text-red-400">
                {failedJobs.length} Jobs FAILED
              </span>
            </div>

            {failedJobs.length === 0 ? (
              <div className="mt-5 flex items-center gap-2 rounded-xl border border-dashed border-border bg-app p-6 text-sm text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="h-4 w-4" /> Hàng đợi hoạt động ổn định, không có job lỗi.
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {failedJobs.slice(0, 5).map((j) => (
                  <div key={j.id} className="rounded-xl border border-border bg-app p-3.5 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono font-semibold text-red-500">
                        #{j.id.slice(0, 8)} · {j.action}
                      </span>
                      <span className="text-slate-500">{formatDateTime(j.updatedAt)}</span>
                    </div>
                    <p className="mt-1 font-mono text-[11px] text-slate-500">
                      VPS: {j.vpsId} · Đã thử: {j.attempts} lần
                    </p>
                    {j.errorMessage && (
                      <pre className="mt-2 max-h-24 overflow-auto whitespace-pre-wrap rounded-lg bg-[#0B0E0F] p-2.5 font-mono text-[11px] text-red-300">
                        {j.errorMessage}
                      </pre>
                    )}
                    <div className="mt-2.5 flex justify-end">
                      <button
                        type="button"
                        disabled={retry.isPending}
                        onClick={() => retry.mutate(j.id)}
                        className="inline-flex h-8 items-center gap-1.5 rounded-full bg-primary-500 px-3 text-xs font-semibold text-white hover:bg-primary-600 disabled:opacity-50 active:scale-95 transition-[background-color,box-shadow,transform] duration-200 dark:bg-white dark:text-[#0B0E0F] dark:hover:bg-slate-200"
                      >
                        <RotateCcw className="h-3.5 w-3.5" /> Chạy lại Job
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-xs text-slate-500">
            <span>
              Hàng đợi: {queuedJobs} chờ · {runningJobs} đang chạy
            </span>
            <Link to="/admin/jobs" className="font-semibold text-primary-500 hover:underline">
              Xem tất cả Jobs →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}