import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  Check,
  Copy,
  MoreVertical,
  Play,
  Plus,
  Power,
  RefreshCw,
  RotateCcw,
  Search,
  Server,
  Terminal,
} from 'lucide-react';
import { vpsApi } from '@/api/vps';
import { extractErrorMessage } from '@/api/client';
import type { PlanView, VpsResponse } from '@/api/types';
import { usePlans, useVpsList } from '@/hooks/useQueries';
import { useUiStore } from '@/stores/ui.store';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { EmptyState } from '@/components/shared/EmptyState';
import { TableSkeleton } from '@/components/shared/Skeleton';
import { cn, formatDateTime } from '@/lib/format';

type FilterTab = 'ALL' | 'RUNNING' | 'PROVISIONING' | 'STOPPED' | 'EXPIRING';

function daysRemaining(expiresAt: string | null): number | null {
  if (!expiresAt) return null;
  return Math.ceil((new Date(expiresAt).getTime() - Date.now()) / (86400 * 1000));
}

export function VpsListPage() {
  const { data, isLoading, isError, isFetching, refetch } = useVpsList();
  const { data: plans } = usePlans();
  const qc = useQueryClient();
  const pushToast = useUiStore((s) => s.pushToast);

  const [tab, setTab] = useState<FilterTab>('ALL');
  const [search, setSearch] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  const powerMut = useMutation({
    mutationFn: ({ id, action }: { id: string; action: 'start' | 'stop' | 'reboot' }) =>
      vpsApi.power(id, action),
    onSuccess: (updated) => {
      setOpenMenuId(null);
      pushToast('success', `${updated.hostname}: ${updated.status}`);
      void qc.invalidateQueries({ queryKey: ['vps'] });
    },
    onError: (err) => pushToast('error', extractErrorMessage(err)),
  });

  const planMap = useMemo(() => new Map<string, PlanView>((plans ?? []).map((p) => [p.id, p])), [plans]);

  const all = data ?? [];
  const runningCount = all.filter((v) => v.status === 'RUNNING').length;
  const provCount = all.filter((v) => v.status === 'PROVISIONING').length;
  const stoppedCount = all.filter((v) => v.status === 'STOPPED').length;
  const expiringCount = all.filter((v) => {
    const d = daysRemaining(v.expiresAt);
    return d !== null && d <= 3 && v.status !== 'SUSPENDED';
  }).length;

  const filtered = all.filter((v) => {
    const d = daysRemaining(v.expiresAt);
    if (tab === 'RUNNING' && v.status !== 'RUNNING') return false;
    if (tab === 'PROVISIONING' && v.status !== 'PROVISIONING') return false;
    if (tab === 'STOPPED' && v.status !== 'STOPPED') return false;
    if (tab === 'EXPIRING' && !(d !== null && d <= 3 && v.status !== 'SUSPENDED')) return false;

    const q = search.trim().toLowerCase();
    if (!q) return true;
    return v.hostname.toLowerCase().includes(q) || (v.ipAddress ?? '').toLowerCase().includes(q);
  });

  const handleCopy = async (v: VpsResponse) => {
    if (!v.ipAddress) return;
    await navigator.clipboard.writeText(v.ipAddress);
    setCopiedId(v.id);
    pushToast('info', 'Đã sao chép địa chỉ IP');
    setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold">VPS của tôi</h1>
            <span className="rounded-full bg-primary-50 px-2.5 py-0.5 text-xs font-semibold text-primary-600 dark:bg-primary-500/15 dark:text-primary-400">
              Cloud Compute
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Quản lý máy chủ ảo, trạng thái hoạt động và gia hạn dịch vụ lưu trữ cho sinh viên.
          </p>

          <div className="mt-3 flex flex-wrap gap-2 text-xs font-medium">
            <span className="rounded-full border border-border bg-surface px-3 py-1">
              Tổng cộng: <strong>{all.length} máy</strong>
            </span>
            <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-emerald-600 dark:text-emerald-400">
              ● Đang chạy: {runningCount}
            </span>
            <span className="rounded-full bg-amber-500/15 px-3 py-1 text-amber-600 dark:text-amber-400">
              ● Đang khởi tạo: {provCount}
            </span>
            <span className="rounded-full bg-slate-500/15 px-3 py-1 text-slate-600 dark:text-slate-300">
              ● Đã tắt: {stoppedCount}
            </span>
            {expiringCount > 0 && (
              <span className="rounded-full bg-red-500/15 px-3 py-1 text-red-600 dark:text-red-400">
                ● Sắp hết hạn: {expiringCount}
              </span>
            )}
          </div>
        </div>

        <Link
          to="/app/vps/new"
          className="inline-flex h-10 items-center gap-1.5 rounded-full bg-primary-500 px-4 text-sm font-semibold text-white hover:bg-primary-600 active:scale-95 transition-[background-color,box-shadow,transform] duration-200 dark:bg-white dark:text-[#0B0E0F] dark:hover:bg-slate-200"
        >
          <Plus className="h-4 w-4" /> Thuê VPS mới
        </Link>
      </div>

      {/* Search + Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-64">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm theo hostname, IP..."
              className="h-9 w-full rounded-lg border border-border bg-surface pl-9 pr-3 text-xs outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['ALL', `Tất cả (${all.length})`],
                ['RUNNING', `Đang chạy (${runningCount})`],
                ['PROVISIONING', `Đang khởi tạo (${provCount})`],
                ['STOPPED', `Đã tắt (${stoppedCount})`],
                ['EXPIRING', `Sắp hết hạn (${expiringCount})`],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={cn(
                  'h-9 rounded-full px-3 text-xs font-semibold transition active:scale-95',
                  tab === key
                    ? 'bg-primary-500 text-white dark:bg-white dark:text-[#0B0E0F] dark:hover:bg-slate-200'
                    : 'glass-hover border border-border bg-surface text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800',
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => void refetch()}
          className="glass-hover inline-flex h-9 items-center gap-1.5 rounded-full border border-border bg-surface px-3 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 active:scale-95 transition-[background-color,box-shadow,transform] duration-200"
        >
          <RefreshCw className={cn('h-3.5 w-3.5', isFetching && 'animate-spin')} /> Làm mới
        </button>
      </div>

      {/* Table */}
      {isLoading ? (
        <TableSkeleton rows={4} />
      ) : isError ? (
        <div className="rounded-xl border border-border bg-surface p-8 text-center">
          <p className="text-sm text-red-500">Không tải được danh sách VPS.</p>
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
          icon={<Server className="h-6 w-6" />}
          title={all.length === 0 ? 'Bạn chưa có máy chủ VPS nào' : 'Không tìm thấy VPS phù hợp'}
          description={
            all.length === 0
              ? 'Thuê máy chủ đầu tiên chỉ từ 30.000 ₫/tháng. Cấp máy tự động trong 60 giây qua VietQR.'
              : 'Không có máy chủ nào khớp với từ khóa hoặc bộ lọc hiện tại.'
          }
          actionLabel="+ Thuê VPS mới"
          actionTo="/app/vps/new"
          secondaryLabel={all.length > 0 ? 'Xóa bộ lọc' : undefined}
          onSecondary={() => {
            setTab('ALL');
            setSearch('');
          }}
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border bg-surface">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="border-b border-border bg-app/50 text-[11px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Hostname &amp; Hệ điều hành</th>
                <th className="px-4 py-3">Địa chỉ IP</th>
                <th className="px-4 py-3">Cấu hình gói</th>
                <th className="px-4 py-3">Trạng thái</th>
                <th className="px-4 py-3">Ngày hết hạn</th>
                <th className="px-4 py-3 text-right">Hành động</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((v) => {
                const plan = planMap.get(v.planId);
                const rem = daysRemaining(v.expiresAt);
                const expiringSoon = rem !== null && rem <= 3 && v.status !== 'SUSPENDED';
                const operable = v.status === 'RUNNING' || v.status === 'STOPPED';

                return (
                  <tr
                    key={v.id}
                    className={cn(
                      'hover:bg-slate-50/70 dark:hover:bg-slate-800/40',
                      v.status === 'PROVISIONING' && 'bg-amber-500/[0.04]',
                    )}
                  >
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-600 dark:bg-primary-500/15 dark:text-primary-400">
                          <Server className="h-4 w-4" />
                        </span>
                        <div>
                          <Link to={`/app/vps/${v.id}`} className="font-bold hover:text-primary-500">
                            {v.hostname}
                          </Link>
                          <p className="text-xs text-slate-500">{v.osName}</p>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-4">
                      {v.ipAddress ? (
                        <div>
                          <div className="flex items-center gap-1.5">
                            <code className="font-mono text-xs font-semibold">{v.ipAddress}</code>
                            <button
                              type="button"
                              onClick={() => void handleCopy(v)}
                              aria-label="Sao chép IP"
                              className="glass-hover rounded-full p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-90 transition-[background-color,box-shadow,transform] duration-200"
                            >
                              {copiedId === v.id ? (
                                <Check className="h-3.5 w-3.5 text-emerald-500" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" />
                              )}
                            </button>
                          </div>
                          <p className="mt-0.5 text-[11px] text-slate-500">
                            User: <code className="font-mono">{v.username}</code> · {v.planType}
                          </p>
                        </div>
                      ) : (
                        <span className="text-xs italic text-amber-600 dark:text-amber-400">
                          Đang gán IP &amp; Cloud-Init…
                        </span>
                      )}
                    </td>

                    <td className="px-4 py-4 text-xs">
                      <p className="font-bold text-primary-600 dark:text-primary-400">{v.planName}</p>
                      {plan && (
                        <p className="mt-0.5 text-slate-500">
                          {plan.vcpu} vCPU · {plan.ramMb >= 1024 ? `${plan.ramMb / 1024} GB` : `${plan.ramMb} MB`} ·{' '}
                          {plan.diskGb} GB NVMe
                        </p>
                      )}
                    </td>

                    <td className="px-4 py-4">
                      <StatusBadge status={v.status} />
                      {v.status === 'PROVISIONING' && (
                        <p className="mt-1 text-[11px] text-slate-500">Đang cài đặt Cloud-Init…</p>
                      )}
                    </td>

                    <td className="px-4 py-4 text-xs">
                      <div className={cn('font-medium', expiringSoon && 'text-red-500')}>
                        {expiringSoon && <AlertTriangle className="mr-1 inline h-3.5 w-3.5" />}
                        {formatDateTime(v.expiresAt)}
                      </div>
                      {rem !== null && (
                        <div className="mt-1 flex items-center gap-2">
                          <span
                            className={cn(
                              'rounded px-1.5 py-0.5 text-[10px] font-semibold',
                              expiringSoon
                                ? 'bg-red-500/15 text-red-600 dark:text-red-400'
                                : 'text-slate-500',
                            )}
                          >
                            {rem <= 0 ? 'Đã quá hạn' : `Còn ${rem} ngày`}
                          </span>
                          {expiringSoon && (
                            <Link to={`/app/vps/${v.id}/renew`} className="text-[11px] font-semibold text-primary-500 hover:underline">
                              Gia hạn ngay
                            </Link>
                          )}
                        </div>
                      )}
                    </td>

                    <td className="relative px-4 py-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Link
                          to={`/app/vps/${v.id}`}
                          aria-label="Mở chi tiết & Console"
                          className="glass-hover inline-flex h-8 w-8 items-center justify-center rounded-full border border-border text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 active:scale-95 transition-[background-color,box-shadow,transform] duration-200"
                        >
                          <Terminal className="h-3.5 w-3.5" />
                        </Link>

                        {v.status === 'PROVISIONING' ? (
                          <span className="inline-flex h-8 items-center rounded-lg border border-border px-2.5 text-xs text-slate-400">
                            Đang tạo…
                          </span>
                        ) : v.status === 'STOPPED' ? (
                          <button
                            type="button"
                            disabled={powerMut.isPending}
                            onClick={() => powerMut.mutate({ id: v.id, action: 'start' })}
                            className="inline-flex h-8 items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 text-xs font-semibold text-emerald-600 hover:bg-emerald-600 hover:text-white dark:text-emerald-400 active:scale-95 transition-[background-color,box-shadow,transform] duration-200"
                          >
                            <Play className="h-3 w-3" /> Bật máy
                          </button>
                        ) : (
                          <Link
                            to={expiringSoon ? `/app/vps/${v.id}/renew` : `/app/vps/${v.id}`}
                            className={cn(
                              'inline-flex h-8 items-center rounded-full px-2.5 text-xs font-semibold active:scale-95',
                              expiringSoon
                                ? 'bg-red-500/10 text-red-600 hover:bg-red-500 hover:text-white'
                                : 'glass-hover border border-border hover:bg-slate-100 dark:hover:bg-slate-800',
                            )}
                          >
                            {expiringSoon ? 'Gia hạn' : 'Quản lý'}
                          </Link>
                        )}

                        {operable && (
                          <div className="relative">
                            <button
                              type="button"
                              onClick={() => setOpenMenuId(openMenuId === v.id ? null : v.id)}
                              aria-label="Menu thao tác"
                              className="glass-hover inline-flex h-8 w-8 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition-[background-color,box-shadow,transform] duration-200"
                            >
                              <MoreVertical className="h-4 w-4" />
                            </button>
                            {openMenuId === v.id && (
                              <div className="absolute right-0 z-20 mt-1 w-40 rounded-xl border border-border bg-elevated p-1 text-left text-xs shadow-lg">
                                <Link
                                  to={`/app/vps/${v.id}`}
                                  className="glass-hover block rounded-full px-3 py-2 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition-[background-color,box-shadow,transform] duration-200"
                                >
                                  Mở chi tiết
                                </Link>
                                {v.status === 'STOPPED' ? (
                                  <button
                                    type="button"
                                    onClick={() => powerMut.mutate({ id: v.id, action: 'start' })}
                                    className="glass-hover flex w-full items-center gap-2 rounded-full px-3 py-2 text-emerald-600 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition-[background-color,box-shadow,transform] duration-200"
                                  >
                                    <Play className="h-3.5 w-3.5" /> Bật máy
                                  </button>
                                ) : (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => powerMut.mutate({ id: v.id, action: 'reboot' })}
                                      className="glass-hover flex w-full items-center gap-2 rounded-full px-3 py-2 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition-[background-color,box-shadow,transform] duration-200"
                                    >
                                      <RotateCcw className="h-3.5 w-3.5" /> Khởi động lại
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => powerMut.mutate({ id: v.id, action: 'stop' })}
                                      className="glass-hover flex w-full items-center gap-2 rounded-full px-3 py-2 text-red-500 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition-[background-color,box-shadow,transform] duration-200"
                                    >
                                      <Power className="h-3.5 w-3.5" /> Tắt máy
                                    </button>
                                  </>
                                )}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
