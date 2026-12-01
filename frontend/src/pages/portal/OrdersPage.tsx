import { Link } from 'react-router-dom';
import { useOrders } from '@/hooks/useQueries';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { formatDateTime, formatVnd } from '@/lib/format';

export function OrdersPage() {
  const { data: orders, isLoading } = useOrders();

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Lịch sử đơn hàng</h1>

      {isLoading ? (
        <div className="h-48 animate-pulse rounded-xl bg-surface" />
      ) : !orders || orders.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-surface p-10 text-center text-sm text-slate-500">
          Bạn chưa có đơn hàng nào.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border bg-surface">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border text-xs text-slate-500">
              <tr>
                <th className="px-4 py-3">Mã đơn</th>
                <th className="px-4 py-3">Loại</th>
                <th className="px-4 py-3">Thời hạn</th>
                <th className="px-4 py-3">Tổng tiền</th>
                <th className="px-4 py-3">Trạng thái</th>
                <th className="px-4 py-3">Ngày tạo</th>
                <th className="px-4 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {orders.map((o) => (
                <tr key={o.id}>
                  <td className="px-4 py-3 font-mono text-xs font-semibold">{o.orderCode}</td>
                  <td className="px-4 py-3">{o.orderType === 'NEW_VPS' ? 'Mua mới' : 'Gia hạn'}</td>
                  <td className="px-4 py-3">{o.months} tháng</td>
                  <td className="px-4 py-3 font-medium">{formatVnd(o.totalAmount)}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={o.status} />
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500">{formatDateTime(o.createdAt)}</td>
                  <td className="px-4 py-3 text-right">
                    {o.status === 'PENDING_PAYMENT' ? (
                      <Link
                        to={`/app/orders/${o.id}/pay`}
                        className="rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-medium text-white"
                      >
                        Thanh toán
                      </Link>
                    ) : o.targetVpsId ? (
                      <Link
                        to={`/app/vps/${o.targetVpsId}`}
                        className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium"
                      >
                        Xem VPS
                      </Link>
                    ) : (
                      '—'
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
