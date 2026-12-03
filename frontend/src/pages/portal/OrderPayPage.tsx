import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Loader2,
  RefreshCw,
  Server,
  ShieldCheck,
  XCircle,
  Zap,
} from 'lucide-react';
import { useCancelOrder, useOrder, usePlans, useSimulatePayment } from '@/hooks/useQueries';
import { useUiStore } from '@/stores/ui.store';
import { Countdown } from '@/components/shared/Countdown';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { ConfirmModal } from '@/components/shared/ConfirmModal';
import { cn, formatDateTime, formatVnd } from '@/lib/format';

export function OrderPayPage() {
  const { id } = useParams<{ id: string }>();
  const { data: order, isLoading, isFetching, refetch } = useOrder(id, true);
  const { data: plans } = usePlans();
  const cancelOrder = useCancelOrder();
  const simulatePayment = useSimulatePayment();
  const pushToast = useUiStore((s) => s.pushToast);

  const [confirmCancel, setConfirmCancel] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const plan = useMemo(() => plans?.find((p) => p.id === order?.planId), [plans, order?.planId]);

  const handleCopy = async (key: string, value: string, label: string) => {
    await navigator.clipboard.writeText(value);
    setCopiedKey(key);
    pushToast('info', `Đã sao chép ${label}`);
    setTimeout(() => setCopiedKey(null), 1500);
  };

  if (isLoading || !order) {
    return <div className="h-80 animate-pulse rounded-xl bg-surface" />;
  }

  const isPending = order.status === 'PENDING_PAYMENT';
  const isWorking = order.status === 'PAID' || order.status === 'PROVISIONING';
  const isCompleted = order.status === 'COMPLETED';
  const isDead = order.status === 'EXPIRED' || order.status === 'CANCELLED' || order.status === 'FAILED';

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Breadcrumb */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="text-slate-500">
          Kiro / Đơn hàng / <code className="font-mono">#{order.orderCode}</code> / Thanh toán
        </span>
        <Link to="/app/orders" className="inline-flex items-center gap-1 font-medium text-primary-500 hover:underline">
          <ArrowLeft className="h-3.5 w-3.5" /> Quay lại danh sách đơn hàng
        </Link>
      </div>

      {/* Header Card */}
      <div className="rounded-3xl border border-border bg-surface p-6 dark:border-white/[0.08]">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-primary-500">
              Cổng thanh toán tự động VietQR 24/7
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-2.5">
              <h1 className="playfair-display text-3xl tracking-tight text-slate-900 dark:text-white">Thanh toán đơn hàng</h1>
              <span className="rounded-full bg-primary-50 px-3 py-0.5 font-mono text-xs font-semibold text-primary-600 dark:bg-primary-500/15 dark:text-primary-400">
                #{order.orderCode}
              </span>
              <StatusBadge status={order.status} />
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-app px-3 py-1.5 text-xs text-slate-500">
            <Calendar className="h-3.5 w-3.5" /> Tạo lúc: {formatDateTime(order.createdAt)}
          </span>
        </div>

        <div className="mt-4 flex flex-wrap gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-app px-3 py-1.5 font-medium">
            <Server className="h-3.5 w-3.5 text-primary-500" />
            {plan ? `Gói ${plan.name} (${plan.vcpu} vCPU · ${plan.ramMb} MB)` : `Mã gói: ${order.planId.slice(0, 8)}`}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-app px-3 py-1.5 font-medium">
            <Clock className="h-3.5 w-3.5 text-primary-500" />
            Thời hạn: {order.months} tháng
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-app px-3 py-1.5 font-medium">
            {order.orderType === 'NEW_VPS' ? 'Mua mới VPS' : 'Gia hạn VPS'}
          </span>
        </div>

        {isPending && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-primary-500/20 bg-primary-50/70 px-4 py-2.5 text-xs dark:bg-primary-500/10">
            <span className="inline-flex items-center gap-2 font-medium text-primary-700 dark:text-primary-300">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Đang chờ giao dịch từ VietQR… (Kiểm tra tự động mỗi 3 giây, cấp VPS sau khi nhận đủ tiền)
            </span>
            <span className="font-mono text-[11px] text-emerald-600 dark:text-emerald-400">● Polling 3s</span>
          </div>
        )}
      </div>

      {/* Pending Payment 2-Column */}
      {isPending && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left: QR Box */}
          <div className="flex flex-col items-center justify-between rounded-xl border border-border bg-surface p-6 text-center lg:col-span-5">
            <div className="w-full">
              <div className="flex items-center justify-between text-left">
                <div>
                  <h2 className="text-base font-bold">Quét mã VietQR</h2>
                  <p className="text-xs text-slate-500">Thanh toán tức thì 24/7 không phí</p>
                </div>
                <div className="flex items-center gap-1 text-[10px] font-bold">
                  <span className="rounded border border-border px-1.5 py-0.5 text-slate-500">NAPAS 24/7</span>
                  <span className="rounded bg-primary-500 px-1.5 py-0.5 text-white">VietQR</span>
                </div>
              </div>

              <div className="mx-auto mt-5 flex w-fit items-center justify-center rounded-2xl border border-border bg-white p-3 shadow-sm">
                <img
                  src={order.payment.qrUrl}
                  alt={`Mã QR thanh toán cho đơn ${order.orderCode}`}
                  className="h-60 w-60 object-contain"
                />
              </div>

              <div className="mt-5 flex items-center justify-between rounded-xl border border-border bg-app px-4 py-3 text-left">
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <Clock className="h-4 w-4 text-primary-500" />
                  <span>Thời gian thanh toán còn lại</span>
                </div>
                <Countdown targetIso={order.paymentExpiresAt} />
              </div>

              <p className="mt-3 text-[11px] leading-relaxed text-slate-500">
                Tài nguyên máy chủ &amp; IP được giữ chỗ trong 15 phút. Hệ thống tự động giải phóng nếu quá hạn.
              </p>
            </div>

            <div className="mt-4 flex items-center justify-center gap-4 border-t border-border pt-3 text-[11px] text-slate-500 w-full">
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" /> Bảo mật 100%
              </span>
              <span className="inline-flex items-center gap-1">
                <Zap className="h-3.5 w-3.5 text-amber-500" /> Kích hoạt ngay
              </span>
            </div>
          </div>

          {/* Right: Manual Transfer Info */}
          <div className="space-y-4 rounded-xl border border-border bg-surface p-6 lg:col-span-7">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold">Thông tin chuyển khoản thủ công</h2>
                <p className="text-xs text-slate-500">Sử dụng thông tin dưới đây nếu bạn không dùng tính năng quét QR</p>
              </div>
              <span className="rounded-full bg-primary-50 px-2.5 py-1 text-[10px] font-semibold text-primary-600 dark:bg-primary-500/15 dark:text-primary-400">
                24/7 Instant
              </span>
            </div>

            <div className="space-y-2.5">
              {/* Bank */}
              <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-app px-4 py-3">
                <div>
                  <p className="text-[11px] text-slate-500">Ngân hàng thụ hưởng</p>
                  <p className="text-sm font-bold">{order.payment.bankId}</p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleCopy('bank', order.payment.bankId, 'tên ngân hàng')}
                  className="glass-hover inline-flex h-8 items-center gap-1 rounded-full border border-border bg-surface px-2.5 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition-[background-color,box-shadow,transform] duration-200"
                >
                  {copiedKey === 'bank' ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                  Sao chép
                </button>
              </div>

              {/* Account No */}
              <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-app px-4 py-3">
                <div>
                  <p className="text-[11px] text-slate-500">Số tài khoản nhận tiền</p>
                  <p className="font-mono text-sm font-bold">{order.payment.accountNo}</p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleCopy('accNo', order.payment.accountNo, 'số tài khoản')}
                  className="glass-hover inline-flex h-8 items-center gap-1 rounded-full border border-border bg-surface px-2.5 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition-[background-color,box-shadow,transform] duration-200"
                >
                  {copiedKey === 'accNo' ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                  Sao chép
                </button>
              </div>

              {/* Account Name */}
              <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-app px-4 py-3">
                <div>
                  <p className="text-[11px] text-slate-500">Chủ tài khoản thụ hưởng</p>
                  <p className="text-sm font-bold">{order.payment.accountName}</p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleCopy('accName', order.payment.accountName, 'chủ tài khoản')}
                  className="glass-hover inline-flex h-8 items-center gap-1 rounded-full border border-border bg-surface px-2.5 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition-[background-color,box-shadow,transform] duration-200"
                >
                  {copiedKey === 'accName' ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                  Sao chép
                </button>
              </div>

              {/* Amount */}
              <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-app px-4 py-3">
                <div>
                  <p className="text-[11px] text-slate-500">Số tiền cần chuyển chính xác</p>
                  <p className="text-2xl font-bold text-primary-500">{formatVnd(order.payment.amount)}</p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleCopy('amount', String(order.payment.amount), 'số tiền')}
                  className="glass-hover inline-flex h-8 items-center gap-1 rounded-full border border-border bg-surface px-2.5 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition-[background-color,box-shadow,transform] duration-200"
                >
                  {copiedKey === 'amount' ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                  Sao chép số tiền
                </button>
              </div>

              {/* Transfer Content (Highlighted) */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary-500/40 bg-primary-50/70 px-4 py-3.5 dark:bg-primary-500/10">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-primary-600 dark:text-primary-400">
                    Nội dung chuyển khoản (Bắt buộc)
                  </p>
                  <p className="mt-0.5 font-mono text-base font-bold text-primary-700 dark:text-primary-300">
                    {order.payment.transferContent}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleCopy('content', order.payment.transferContent, 'nội dung chuyển khoản')}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary-500 px-3.5 text-xs font-semibold text-white hover:bg-primary-600 active:scale-95 transition-[background-color,box-shadow,transform] duration-200 dark:bg-white dark:text-[#0B0E0F] dark:hover:bg-slate-200"
                >
                  {copiedKey === 'content' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  Sao chép nội dung
                </button>
              </div>
            </div>

            {/* Warning */}
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-800 dark:text-amber-300">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
              <div>
                <p className="font-bold">LƯU Ý QUAN TRỌNG:</p>
                <p className="mt-0.5 leading-relaxed">
                  Bạn <strong>PHẢI</strong> nhập chính xác nội dung chuyển khoản{' '}
                  <code className="font-mono font-bold">{order.payment.transferContent}</code> để hệ thống tự động đối
                  soát. Không chỉnh sửa nội dung để tránh giao dịch bị treo kiểm duyệt thủ công.
                </p>
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  void refetch();
                  pushToast('info', 'Đang kiểm tra trạng thái thanh toán mới nhất...');
                }}
                className="glass-hover inline-flex h-10 items-center gap-1.5 rounded-full border border-border bg-app px-4 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition-[background-color,box-shadow,transform] duration-200"
              >
                <RefreshCw className={cn('h-3.5 w-3.5', isFetching && 'animate-spin')} /> Tôi đã chuyển khoản
              </button>

              <button
                type="button"
                disabled={simulatePayment.isPending}
                onClick={() => simulatePayment.mutate(order.id)}
                className="glass-hover inline-flex h-10 flex-1 items-center justify-center rounded-full bg-emerald-600 px-4 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 active:scale-95 transition-[background-color,box-shadow,transform] duration-200"
              >
                {simulatePayment.isPending ? 'Đang xử lý...' : '[DEV] Giả lập đã thanh toán'}
              </button>

              <button
                type="button"
                onClick={() => setConfirmCancel(true)}
                className="inline-flex h-10 items-center rounded-full px-3.5 text-xs font-semibold text-red-500 hover:bg-red-500/10 active:scale-95 transition-[background-color,box-shadow,transform] duration-200"
              >
                Hủy đơn
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Working State */}
      {isWorking && (
        <div className="rounded-xl border border-border bg-surface p-12 text-center">
          <Loader2 className="mx-auto h-12 w-12 animate-spin text-primary-500" />
          <h2 className="mt-4 text-xl font-bold">Thanh toán thành công! Đang khởi tạo VPS…</h2>
          <p className="mt-2 text-sm text-slate-500">
            Hệ thống đang clone máy chủ và cấu hình Cloud-Init trên Proxmox. Quá trình này thường mất ~30–60 giây.
          </p>
        </div>
      )}

      {/* Completed State */}
      {isCompleted && (
        <div className="rounded-xl border border-emerald-500/40 bg-surface p-12 text-center">
          <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-500" />
          <h2 className="mt-4 text-xl font-bold">Hoàn tất! VPS của bạn đã sẵn sàng</h2>
          <p className="mt-1 text-sm text-slate-500">Số tiền đã thanh toán: {formatVnd(order.totalAmount)}</p>
          {order.targetVpsId && (
            <Link
              to={`/app/vps/${order.targetVpsId}`}
              className="mt-6 inline-flex h-10 items-center rounded-full bg-primary-500 px-6 text-sm font-semibold text-white hover:bg-primary-600 active:scale-95 transition-[background-color,box-shadow,transform] duration-200 dark:bg-white dark:text-[#0B0E0F] dark:hover:bg-slate-200"
            >
              Mở trang quản lý VPS
            </Link>
          )}
        </div>
      )}

      {/* Expired / Cancelled / Failed State */}
      {isDead && (
        <div className="rounded-xl border border-border bg-surface p-12 text-center">
          <XCircle className="mx-auto h-12 w-12 text-red-500" />
          <h2 className="mt-4 text-lg font-bold">Đơn hàng không thể tiếp tục ({order.status})</h2>
          <p className="mt-1 text-sm text-slate-500">IP giữ chỗ đã được giải phóng về hệ thống.</p>
          <Link
            to="/app/vps/new"
            className="mt-5 inline-flex h-10 items-center rounded-full bg-primary-500 px-5 text-sm font-semibold text-white hover:bg-primary-600 active:scale-95 transition-[background-color,box-shadow,transform] duration-200 dark:bg-white dark:text-[#0B0E0F] dark:hover:bg-slate-200"
          >
            Tạo đơn mới
          </Link>
        </div>
      )}

      <ConfirmModal
        open={confirmCancel}
        title="Hủy đơn hàng?"
        description="IP đang giữ chỗ cho đơn hàng này sẽ được giải phóng ngay lập tức."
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
