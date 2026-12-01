import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, Loader2, XCircle } from 'lucide-react';
import { useCancelOrder, useOrder, useSimulatePayment } from '@/hooks/useQueries';
import { CopyField } from '@/components/shared/CopyField';
import { Countdown } from '@/components/shared/Countdown';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { ConfirmModal } from '@/components/shared/ConfirmModal';
import { formatVnd } from '@/lib/format';

export function OrderPayPage() {
  const { id } = useParams<{ id: string }>();
  const { data: order, isLoading } = useOrder(id, true);
  const cancelOrder = useCancelOrder();
  const simulatePayment = useSimulatePayment();
  const [confirmCancel, setConfirmCancel] = useState(false);

  if (isLoading || !order) {
    return <div className="h-72 animate-pulse rounded-xl bg-surface" />;
  }

  const isPending = order.status === 'PENDING_PAYMENT';
  const isWorking = order.status === 'PAID' || order.status === 'PROVISIONING';
  const isCompleted = order.status === 'COMPLETED';
  const isDead = order.status === 'EXPIRED' || order.status === 'CANCELLED' || order.status === 'FAILED';

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Thanh toán đơn hàng</h1>
          <p className="font-mono text-xs text-slate-500">Mã đơn: {order.orderCode}</p>
        </div>
        <StatusBadge status={order.status} />
      </div>

      {isPending && (
        <div className="grid gap-6 md:grid-cols-2">
          <div className="flex flex-col items-center justify-center rounded-xl border border-border bg-surface p-6 text-center">
            <img
              src={order.payment.qrUrl}
              alt={`Mã QR thanh toán cho đơn ${order.orderCode}`}
              className="h-64 w-64 rounded-lg border border-border bg-white p-2 object-contain"
            />
            <p className="mt-4 text-sm text-slate-600 dark:text-slate-300">
              Còn <Countdown targetIso={order.paymentExpiresAt} /> để thanh toán
            </p>
            <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-500" />
              Đang chờ hệ thống ghi nhận chuyển khoản...
            </p>
          </div>

          <div className="space-y-4 rounded-xl border border-border bg-surface p-6">
            <h2 className="text-base font-semibold">Thông tin chuyển khoản</h2>
            <CopyField label="Ngân hàng" value={order.payment.bankId} />
            <CopyField label="Số tài khoản" value={order.payment.accountNo} />
            <CopyField label="Chủ tài khoản" value={order.payment.accountName} />
            <CopyField label="Số tiền" value={String(order.payment.amount)} />
            <CopyField label="Nội dung chuyển khoản (bắt buộc đúng)" value={order.payment.transferContent} />

            <div className="flex flex-wrap gap-2 pt-2">
              <button
                type="button"
                disabled={simulatePayment.isPending}
                onClick={() => simulatePayment.mutate(order.id)}
                className="h-10 flex-1 rounded-lg bg-emerald-600 px-4 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                {simulatePayment.isPending ? 'Đang xử lý...' : '[DEV] Giả lập đã thanh toán'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmCancel(true)}
                className="h-10 rounded-lg border border-border px-4 text-xs font-medium text-red-500 hover:bg-red-500/10"
              >
                Hủy đơn
              </button>
            </div>
          </div>
        </div>
      )}

      {isWorking && (
        <div className="rounded-xl border border-border bg-surface p-10 text-center">
          <Loader2 className="mx-auto h-10 w-10 animate-spin text-primary-500" />
          <h2 className="mt-4 text-lg font-semibold">Thanh toán thành công! Đang khởi tạo VPS...</h2>
          <p className="mt-1 text-sm text-slate-500">Quá trình này thường mất vài giây đến ~1 phút.</p>
        </div>
      )}

      {isCompleted && (
        <div className="rounded-xl border border-emerald-500/40 bg-surface p-10 text-center">
          <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-500" />
          <h2 className="mt-4 text-xl font-bold">Hoàn tất! VPS của bạn đã sẵn sàng</h2>
          <p className="mt-1 text-sm text-slate-500">Số tiền đã thanh toán: {formatVnd(order.totalAmount)}</p>
          {order.targetVpsId && (
            <Link
              to={`/app/vps/${order.targetVpsId}`}
              className="mt-6 inline-flex h-10 items-center rounded-lg bg-primary-500 px-6 text-sm font-semibold text-white hover:bg-primary-600"
            >
              Mở trang quản lý VPS
            </Link>
          )}
        </div>
      )}

      {isDead && (
        <div className="rounded-xl border border-border bg-surface p-10 text-center">
          <XCircle className="mx-auto h-12 w-12 text-red-500" />
          <h2 className="mt-4 text-lg font-bold">Đơn hàng không thể tiếp tục ({order.status})</h2>
          <Link
            to="/app/vps/new"
            className="mt-5 inline-flex h-10 items-center rounded-lg bg-primary-500 px-5 text-sm font-medium text-white"
          >
            Tạo đơn mới
          </Link>
        </div>
      )}

      <ConfirmModal
        open={confirmCancel}
        title="Hủy đơn hàng?"
        description="IP đang giữ chỗ cho đơn hàng này sẽ được giải phóng."
        confirmText="Hủy đơn"
        loading={cancelOrder.isPending}
        onClose={() => setConfirmCancel(false)}
        onConfirm={() => {
          cancelOrder.mutate(order.id, { onSuccess: () => setConfirmCancel(false) });
        }}
      />
    </div>
  );
}
