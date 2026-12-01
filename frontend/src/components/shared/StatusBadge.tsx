import { Loader2 } from 'lucide-react';
import type { JobStatus, OrderStatus, PaymentStatus, VpsStatus } from '@/api/types';
import { cn } from '@/lib/format';

type AnyStatus = VpsStatus | OrderStatus | JobStatus | PaymentStatus;

const CONFIG: Record<string, { label: string; cls: string; spin?: boolean }> = {
  RUNNING: { label: 'Đang chạy', cls: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' },
  COMPLETED: { label: 'Hoàn tất', cls: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' },
  SUCCEEDED: { label: 'Thành công', cls: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' },
  SUCCESS: { label: 'Thành công', cls: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' },
  PROVISIONING: { label: 'Đang khởi tạo', cls: 'bg-amber-500/15 text-amber-600 dark:text-amber-400', spin: true },
  PENDING_PAYMENT: { label: 'Chờ thanh toán', cls: 'bg-amber-500/15 text-amber-600 dark:text-amber-400' },
  PAID: { label: 'Đang xử lý', cls: 'bg-amber-500/15 text-amber-600 dark:text-amber-400', spin: true },
  QUEUED: { label: 'Đang chờ', cls: 'bg-amber-500/15 text-amber-600 dark:text-amber-400' },
  NEEDS_REVIEW: { label: 'Cần kiểm tra', cls: 'bg-amber-500/15 text-amber-600 dark:text-amber-400' },
  STOPPED: { label: 'Đã tắt', cls: 'bg-slate-500/15 text-slate-600 dark:text-slate-400' },
  EXPIRED: { label: 'Hết hạn', cls: 'bg-slate-500/15 text-slate-600 dark:text-slate-400' },
  CANCELLED: { label: 'Đã hủy', cls: 'bg-slate-500/15 text-slate-600 dark:text-slate-400' },
  TERMINATED: { label: 'Đã xóa', cls: 'bg-slate-500/15 text-slate-600 dark:text-slate-400' },
  SUSPENDED: { label: 'Tạm khóa', cls: 'bg-red-500/15 text-red-600 dark:text-red-400' },
  ERROR: { label: 'Lỗi', cls: 'bg-red-500/15 text-red-600 dark:text-red-400' },
  FAILED: { label: 'Thất bại', cls: 'bg-red-500/15 text-red-600 dark:text-red-400' },
  MISMATCH_AMOUNT: { label: 'Sai số tiền', cls: 'bg-red-500/15 text-red-600 dark:text-red-400' },
};

export function StatusBadge({ status }: { status: AnyStatus | string }) {
  const item = CONFIG[status] ?? { label: status, cls: 'bg-slate-500/15 text-slate-600' };
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium', item.cls)}>
      {item.spin && <Loader2 className="h-3 w-3 animate-spin" />}
      {item.label}
    </span>
  );
}
