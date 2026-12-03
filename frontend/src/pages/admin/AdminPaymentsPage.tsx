import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  CreditCard,
  Download,
  HelpCircle,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import { adminApi } from '@/api/admin';
import type { PaymentStatus, PaymentTransaction } from '@/api/types';
import { useUiStore } from '@/stores/ui.store';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { cn, formatDateTime, formatVnd } from '@/lib/format';

type FilterTab = 'ALL' | 'ISSUE' | PaymentStatus;

function formatJson(raw: string | null | undefined): string {
  if (!raw) return '{}';
  try {
    return JSON.stringify(JSON.parse(raw), null, 2);
  } catch {
    return raw;
  }
}

export function AdminPaymentsPage() {
  const { data: payments, isLoading, isFetching } = useQuery({
    queryKey: ['admin', 'payments'],
    queryFn: adminApi.listPayments,
    refetchInterval: 10000,
  });
  const { data: orders } = useQuery({ queryKey: ['admin', 'orders'], queryFn: adminApi.listOrders });

  const qc = useQueryClient();
  const pushToast = useUiStore((s) => s.pushToast);

  const [tab, setTab] = useState<FilterTab>('ALL');
  const [providerFilter, setProviderFilter] = useState<string>('ALL');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [drawerClosed, setDrawerClosed] = useState(false);
  const [copiedJson, setCopiedJson] = useState(false);

  const orderMap = useMemo(
    () => new Map<string, Record<string, unknown>>((orders ?? []).map((o) => [String(o.id), o])),
    [orders],
  );

  const all = payments ?? [];
  const todayStr = new Date().toISOString().slice(0, 10);
  const todayCount = all.filter((p) => p.createdAt.startsWith(todayStr)).length;
  const successList = all.filter((p) => p.status === 'SUCCESS');
  const mismatchList = all.filter((p) => p.status === 'MISMATCH_AMOUNT');
  const reviewList = all.filter((p) => p.status === 'NEEDS_REVIEW');
  const issueList = all.filter((p) => p.status !== 'SUCCESS');

  const totalSuccessAmount = successList.reduce((s, p) => s + p.amount, 0);
  const matchPct = all.length > 0 ? Math.round((successList.length / all.length) * 100) : 0;

  const mismatchDelta = mismatchList.reduce((s, p) => {
    const order = orderMap.get(p.orderId);
    const expected = Number(order?.totalAmount ?? 0);
    return s + (p.amount - expected);
  }, 0);

  const providers = useMemo(() => Array.from(new Set(all.map((p) => p.provider))), [all]);

  const filtered = all.filter((p) => {
    if (providerFilter !== 'ALL' && p.provider !== providerFilter) return false;
    if (tab === 'ISSUE' && p.status === 'SUCCESS') return false;
    if (tab !== 'ALL' && tab !== 'ISSUE' && p.status !== tab) return false;

    const q = search.trim().toLowerCase();
    if (!q) return true;
    const order = orderMap.get(p.orderId);
    const orderCode = String(order?.orderCode ?? '').toLowerCase();
    return (
      p.gatewayTxId.toLowerCase().includes(q) ||
      p.provider.toLowerCase().includes(q) ||
      orderCode.includes(q)
    );
  });

  const activeTx: PaymentTransaction | undefined = drawerClosed
    ? undefined
    : filtered.find((p) => p.id === selectedId) ?? filtered[0];

  const activeOrder = activeTx ? orderMap.get(activeTx.orderId) : undefined;

  const handleCopyJson = async (raw: string) => {
    await navigator.clipboard.writeText(formatJson(raw));
    setCopiedJson(true);
    pushToast('info', 'Đã sao chép JSON payload');
    setTimeout(() => setCopiedJson(false), 1500);
  };

  const exportCsv = () => {
    const rows = [
      ['createdAt', 'provider', 'gatewayTxId', 'orderCode', 'amount', 'status'].join(','),
      ...filtered.map((p) => {
        const order = orderMap.get(p.orderId);
        return [
          p.createdAt,
          p.provider,
          p.gatewayTxId,
          String(order?.orderCode ?? p.orderId),
          p.amount,
          p.status,
        ].join(',');
      }),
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
            <span>Kiro Admin / Quản trị giao dịch / Giao dịch thanh toán &amp; Webhook</span>
            <code className="rounded bg-app px-1.5 py-0.5 font-mono text-[11px]">/admin/payments</code>
          </div>
          <h1 className="mt-1 playfair-display text-3xl tracking-tight text-slate-900 dark:text-white">
            Giao dịch thanh toán &amp; Lịch sử Webhook
          </h1>
          <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Webhook Gateway: ONLINE (Auto-Sync 10s)
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void qc.invalidateQueries({ queryKey: ['admin', 'payments'] })}
            className="glass-hover inline-flex h-10 items-center gap-1.5 rounded-full border border-border bg-surface px-3.5 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition-[background-color,box-shadow,transform] duration-200"
          >
            <RefreshCw className={cn('h-3.5 w-3.5', isFetching && 'animate-spin')} /> Làm mới
          </button>
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-primary-500 px-4 text-xs font-semibold text-white hover:bg-primary-600 active:scale-95 transition-[background-color,box-shadow,transform] duration-200 dark:bg-white dark:text-[#0B0E0F] dark:hover:bg-slate-200"
          >
            <Download className="h-3.5 w-3.5" /> Xuất đối soát CSV
          </button>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-border bg-surface p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            <span>Tổng giá trị thành công</span>
            <CreditCard className="h-4 w-4 text-primary-500" />
          </div>
          <p className="mt-2 text-2xl font-bold">{formatVnd(totalSuccessAmount)}</p>
          <p className="mt-2 text-xs text-slate-500">
            {all.length} giao dịch ghi nhận ({todayCount} hôm nay)
          </p>
        </div>

        <div className="rounded-xl border border-border bg-surface p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            <span>Thành công (Auto-Matched)</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-emerald-600 dark:text-emerald-400">{successList.length} GD</p>
          <div className="mt-2 space-y-1">
            <div className="flex justify-between text-[11px] text-slate-500">
              <span>Tỉ lệ khớp lệnh:</span>
              <span className="font-semibold text-emerald-600 dark:text-emerald-400">{matchPct}%</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
              <div className="h-full rounded-full bg-emerald-500" style={{ width: `${matchPct}%` }} />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-red-500/25 bg-red-500/[0.03] p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-red-500">
            <span>● Sai số tiền</span>
            <AlertTriangle className="h-4 w-4 text-red-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-red-500">{mismatchList.length}</span>
            <span className="text-xs text-red-500">Chênh lệch: {formatVnd(mismatchDelta)}</span>
          </div>
          <p className="mt-2 text-xs text-slate-500">Cần Admin đối soát &amp; xử lý</p>
        </div>

        <div className="rounded-xl border border-amber-500/25 bg-amber-500/[0.03] p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
            <span>● Cần kiểm tra</span>
            <HelpCircle className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-amber-600 dark:text-amber-400">{reviewList.length}</p>
          <p className="mt-2 text-xs text-slate-500">Đơn hết hạn hoặc trạng thái không hợp lệ</p>
        </div>
      </div>

      {/* Search & Filter */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[240px]">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm theo mã GD cổng, mã đơn KIRO..., nhà cung cấp..."
              className="h-9 w-full rounded-lg border border-border bg-surface pl-9 pr-3 text-xs outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>

          <select
            value={providerFilter}
            onChange={(e) => setProviderFilter(e.target.value)}
            className="h-9 rounded-lg border border-border bg-surface px-3 text-xs outline-none"
          >
            <option value="ALL">Tất cả Cổng thanh toán</option>
            {providers.map((pv) => (
              <option key={pv} value={pv}>
                {pv}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              ['ALL', `Tất cả giao dịch (${all.length})`],
              ['ISSUE', `Cần xử lý (${issueList.length})`],
              ['SUCCESS', `Thành công (${successList.length})`],
              ['MISMATCH_AMOUNT', `Sai số tiền (${mismatchList.length})`],
              ['NEEDS_REVIEW', `Cần kiểm tra (${reviewList.length})`],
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

      {/* 2-Column Split: Table + Detail Drawer */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div
          className={cn(
            'overflow-x-auto rounded-xl border border-border bg-surface',
            activeTx ? 'lg:col-span-7' : 'lg:col-span-12',
          )}
        >
          <div className="flex items-center justify-between border-b border-border px-4 py-3 text-xs">
            <span className="font-bold">Nhật ký Webhook</span>
            <span className="text-slate-500">
              Hiển thị {filtered.length} / {all.length} GD
            </span>
          </div>
          <table className="w-full min-w-[640px] text-left text-xs">
            <thead className="border-b border-border bg-app/50 text-[11px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Thời gian</th>
                <th className="px-4 py-3">Cổng</th>
                <th className="px-4 py-3">Mã GD cổng</th>
                <th className="px-4 py-3">Mã đơn</th>
                <th className="px-4 py-3">Số tiền</th>
                <th className="px-4 py-3">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                    Đang tải lịch sử giao dịch...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                    Chưa có giao dịch nào phù hợp.
                  </td>
                </tr>
              ) : (
                filtered.map((p) => {
                  const order = orderMap.get(p.orderId);
                  const isSelected = activeTx?.id === p.id;
                  return (
                    <tr
                      key={p.id}
                      onClick={() => {
                        setSelectedId(p.id);
                        setDrawerClosed(false);
                      }}
                      className={cn(
                        'cursor-pointer transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/40',
                        isSelected && 'bg-primary-50/60 dark:bg-primary-500/10',
                        p.status !== 'SUCCESS' && !isSelected && 'bg-red-500/[0.03]',
                      )}
                    >
                      <td className="px-4 py-3 text-slate-500">{formatDateTime(p.createdAt)}</td>
                      <td className="px-4 py-3 font-semibold">{p.provider}</td>
                      <td className="px-4 py-3 font-mono font-medium text-primary-600 dark:text-primary-400">
                        {p.gatewayTxId}
                      </td>
                      <td className="px-4 py-3 font-mono">
                        {order ? String(order.orderCode) : p.orderId.slice(0, 8)}
                      </td>
                      <td className="px-4 py-3 font-mono font-semibold">{formatVnd(p.amount)}</td>
                      <td className="px-4 py-3">
                        <StatusBadge status={p.status} />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Detail & Payload Drawer */}
        {activeTx && (
          <aside className="flex flex-col justify-between rounded-xl border border-border bg-surface p-5 lg:col-span-5">
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-2 border-b border-border pb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-primary-50 px-2 py-0.5 font-mono text-[10px] font-bold text-primary-600 dark:bg-primary-500/15 dark:text-primary-400">
                      {activeTx.provider}
                    </span>
                    <h2 className="text-sm font-bold">Chi tiết Webhook &amp; Payload</h2>
                  </div>
                  <p className="mt-1 font-mono text-xs text-slate-500">Mã GD: {activeTx.gatewayTxId}</p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={activeTx.status} />
                  <button
                    type="button"
                    onClick={() => setDrawerClosed(true)}
                    aria-label="Đóng chi tiết"
                    className="glass-hover rounded-full p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-90 transition-[background-color,box-shadow,transform] duration-200"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 rounded-xl border border-border bg-app p-3.5 text-xs">
                <div>
                  <p className="text-slate-500">Mã đơn hàng</p>
                  <p className="mt-0.5 font-mono font-semibold">
                    {activeOrder ? String(activeOrder.orderCode) : activeTx.orderId.slice(0, 8)}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Thời gian nhận</p>
                  <p className="mt-0.5 font-medium">{formatDateTime(activeTx.createdAt)}</p>
                </div>
                <div>
                  <p className="text-slate-500">Số tiền nhận</p>
                  <p className="mt-0.5 font-mono font-bold text-primary-500">{formatVnd(activeTx.amount)}</p>
                </div>
                <div>
                  <p className="text-slate-500">Giá trị đơn hàng</p>
                  <p className="mt-0.5 font-mono font-semibold">
                    {activeOrder ? formatVnd(Number(activeOrder.totalAmount ?? 0)) : '—'}
                  </p>
                </div>
              </div>

              {activeTx.status !== 'SUCCESS' && activeOrder && (
                <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3.5 text-xs text-red-600 dark:text-red-400">
                  <p className="flex items-center gap-1.5 font-bold">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    Cảnh báo đối soát: {activeTx.status}
                  </p>
                  <p className="mt-1">
                    Chênh lệch:{' '}
                    <strong className="font-mono">
                      {formatVnd(activeTx.amount - Number(activeOrder.totalAmount ?? 0))}
                    </strong>
                    . Đơn hàng đang ở trạng thái <strong>{String(activeOrder.status)}</strong>.
                  </p>
                </div>
              )}

              <div>
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold">
                    <Code2 className="h-3.5 w-3.5 text-primary-500" /> Raw JSON Payload
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleCopyJson(activeTx.rawPayload)}
                    className="glass-hover rounded-full inline-flex items-center gap-1 rounded border border-border px-2 py-1 text-[11px] hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition-[background-color,box-shadow,transform] duration-200"
                  >
                    {copiedJson ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
                    Sao chép JSON
                  </button>
                </div>
                <pre className="mt-2 max-h-64 overflow-auto rounded-xl bg-[#0B0E0F] p-4 font-mono text-xs leading-relaxed text-emerald-300">
                  {formatJson(activeTx.rawPayload)}
                </pre>
              </div>
            </div>

            <div className="mt-4 flex justify-end border-t border-border pt-3">
              <Link
                to="/admin/orders"
                className="inline-flex h-9 items-center rounded-full bg-primary-500 px-4 text-xs font-semibold text-white hover:bg-primary-600 active:scale-95 transition-[background-color,box-shadow,transform] duration-200 dark:bg-white dark:text-[#0B0E0F] dark:hover:bg-slate-200"
              >
                Mở Đơn hàng đối soát →
              </Link>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}