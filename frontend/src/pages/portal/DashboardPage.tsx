import { Link } from 'react-router-dom';
import { Clock, PlusCircle, Server, ShoppingBag } from 'lucide-react';
import { useOrders, useVpsList } from '@/hooks/useQueries';
import { useAuthStore } from '@/stores/auth.store';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { formatDateTime, formatVnd } from '@/lib/format';

export function DashboardPage() {
  const user = useAuthStore((s) => s.user);
  const { data: vpsList, isLoading: vpsLoading } = useVpsList();
  const { data: orders } = useOrders();

  const runningCount = vpsList?.filter((v) => v.status === 'RUNNING').length ?? 0;
  const expiringCount =
    vpsList?.filter(
      (v) => v.expiresAt && new Date(v.expiresAt).getTime() - Date.now() <= 3 * 86400 * 1000 && v.status !== 'SUSPENDED',
    ).length ?? 0;
  const pendingOrders = orders?.filter((o) => o.status === 'PENDING_PAYMENT') ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Xin chào, {user?.fullName}</h1>
          <p className="text-sm text-slate-500">Tổng quan tài nguyên VPS và đơn hàng của bạn.</p>
        </div>
        <Link
          to="/app/vps/new"
          className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary-500 px-4 text-sm font-medium text-white hover:bg-primary-600"
        >
          <PlusCircle className="h-4 w-4" /> Thuê VPS mới
        </Link>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Tổng VPS', value: vpsList?.length ?? 0, icon: Server },
          { label: 'Đang chạy', value: runningCount, icon: Server },
          { label: 'Sắp hết hạn (≤ 3 ngày)', value: expiringCount, icon: Clock },
          { label: 'Đơn chờ thanh toán', value: pendingOrders.length, icon: ShoppingBag },
        ].map((s) => (
          <div key={s.label} className="rounded-xl border border-border bg-surface p-4">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>{s.label}</span>
              <s.icon className="h-4 w-4 text-primary-500" />
            </div>
            <p className="mt-2 text-2xl font-bold">{s.value}</p>
          </div>
        ))}
      </div>

      {/* Pending order alert */}
      {pendingOrders[0] && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4">
          <div className="text-sm">
            Bạn có đơn hàng <code className="font-mono font-semibold">{pendingOrders[0].orderCode}</code> (
            {formatVnd(pendingOrders[0].totalAmount)}) đang chờ thanh toán.
          </div>
          <Link
            to={`/app/orders/${pendingOrders[0].id}/pay`}
            className="rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-600"
          >
            Thanh toán tiếp
          </Link>
        </div>
      )}

      {/* Recent VPS */}
      <div className="rounded-xl border border-border bg-surface p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold">VPS của tôi</h2>
          <Link to="/app/vps" className="text-xs font-medium text-primary-500 hover:underline">
            Xem tất cả →
          </Link>
        </div>

        {vpsLoading ? (
          <div className="mt-4 h-24 animate-pulse rounded-lg bg-app" />
        ) : !vpsList || vpsList.length === 0 ? (
          <div className="mt-4 rounded-lg border border-dashed border-border p-8 text-center">
            <p className="text-sm text-slate-500">Chưa có VPS nào. Thuê máy đầu tiên chỉ từ 30.000 ₫/tháng.</p>
            <Link
              to="/app/vps/new"
              className="mt-3 inline-flex h-9 items-center rounded-lg bg-primary-500 px-4 text-xs font-medium text-white"
            >
              Thuê VPS ngay
            </Link>
          </div>
        ) : (
          <div className="mt-4 divide-y divide-border">
            {vpsList.slice(0, 5).map((v) => (
              <div key={v.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div>
                  <Link to={`/app/vps/${v.id}`} className="font-medium hover:text-primary-500">
                    {v.hostname}
                  </Link>
                  <p className="font-mono text-xs text-slate-500">
                    {v.ipAddress ?? 'Đang cấp IP'} • {v.planName}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-slate-500">Hết hạn: {formatDateTime(v.expiresAt)}</span>
                  <StatusBadge status={v.status} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
