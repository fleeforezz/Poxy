import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '@/api/admin';
import { extractErrorMessage } from '@/api/client';
import { useUiStore } from '@/stores/ui.store';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { formatDateTime, formatVnd } from '@/lib/format';

export function AdminDashboardPage() {
  const { data: orders } = useQuery({ queryKey: ['admin', 'orders'], queryFn: adminApi.listOrders });
  const { data: vps } = useQuery({ queryKey: ['admin', 'vps'], queryFn: adminApi.listVps });
  const { data: ips } = useQuery({ queryKey: ['admin', 'ips'], queryFn: () => adminApi.listIps() });
  const { data: payments } = useQuery({ queryKey: ['admin', 'payments'], queryFn: adminApi.listPayments });
  const { data: jobs } = useQuery({ queryKey: ['admin', 'jobs'], queryFn: adminApi.listJobs });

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

  const failedJobs = jobs?.filter((j) => j.status === 'FAILED') ?? [];
  const reviewPayments = payments?.filter((p) => p.status !== 'SUCCESS') ?? [];
  const availableIps = ips?.filter((i) => i.status === 'AVAILABLE').length ?? 0;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Tổng quan quản trị</h1>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Tổng đơn hàng', value: orders?.length ?? 0 },
          { label: 'Tổng VPS', value: vps?.length ?? 0 },
          { label: 'IP còn trống', value: availableIps },
          { label: 'Job lỗi (FAILED)', value: failedJobs.length },
        ].map((c) => (
          <div key={c.label} className="rounded-xl border border-border bg-surface p-4">
            <p className="text-xs text-slate-500">{c.label}</p>
            <p className="mt-2 text-2xl font-bold">{c.value}</p>
          </div>
        ))}
      </div>

      {reviewPayments.length > 0 && (
        <div className="rounded-xl border border-red-500/40 bg-surface p-5">
          <h2 className="text-base font-semibold text-red-500">Giao dịch cần kiểm tra ({reviewPayments.length})</h2>
          <div className="mt-3 space-y-2 text-sm">
            {reviewPayments.map((p) => (
              <div key={p.id} className="flex items-center justify-between border-b border-border pb-2">
                <span className="font-mono text-xs">{p.gatewayTxId}</span>
                <span>{formatVnd(p.amount)}</span>
                <StatusBadge status={p.status} />
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="rounded-xl border border-border bg-surface p-5">
        <h2 className="text-base font-semibold">Job lỗi gần đây</h2>
        {failedJobs.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">Không có job nào bị lỗi.</p>
        ) : (
          <div className="mt-3 space-y-3">
            {failedJobs.map((j) => (
              <div key={j.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border p-3 text-sm">
                <div>
                  <p className="font-mono text-xs font-semibold">{j.action}</p>
                  <p className="text-xs text-red-500">{j.errorMessage}</p>
                  <p className="text-xs text-slate-500">{formatDateTime(j.updatedAt)}</p>
                </div>
                <button
                  type="button"
                  onClick={() => retry.mutate(j.id)}
                  className="rounded-lg bg-primary-500 px-3 py-1.5 text-xs font-medium text-white"
                >
                  Chạy lại
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
