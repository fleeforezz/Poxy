import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Activity,
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Code2,
  Copy,
  RefreshCw,
  RotateCcw,
  Search,
  Terminal,
  X,
} from 'lucide-react';
import { adminApi } from '@/api/admin';
import { extractErrorMessage } from '@/api/client';
import type { JobAction, JobStatus, ProvisioningJob } from '@/api/types';
import { useUiStore } from '@/stores/ui.store';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { cn, formatDateTime } from '@/lib/format';

type StatusTab = 'ALL' | JobStatus;

const ACTION_BADGE: Record<JobAction, string> = {
  CREATE_VPS: 'bg-primary-50 text-primary-600 dark:bg-primary-500/15 dark:text-primary-400',
  REINSTALL_OS: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
  SUSPEND_VPS: 'bg-red-500/15 text-red-600 dark:text-red-400',
  UNSUSPEND_VPS: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
  TERMINATE_VPS: 'bg-slate-500/15 text-slate-600 dark:text-slate-300',
};

export function AdminJobsPage() {
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [tab, setTab] = useState<StatusTab>('ALL');
  const [actionFilter, setActionFilter] = useState<'ALL' | JobAction>('ALL');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [drawerClosed, setDrawerClosed] = useState(false);
  const [showPayload, setShowPayload] = useState(false);
  const [copiedLog, setCopiedLog] = useState(false);

  const { data: jobs, isLoading, isFetching } = useQuery({
    queryKey: ['admin', 'jobs'],
    queryFn: adminApi.listJobs,
    refetchInterval: autoRefresh ? 5000 : false,
  });
  const { data: vpsList } = useQuery({ queryKey: ['admin', 'vps'], queryFn: adminApi.listVps });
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

  const retryAllFailed = useMutation({
    mutationFn: async (ids: string[]) => {
      for (const id of ids) {
        await adminApi.retryJob(id);
      }
    },
    onSuccess: () => {
      pushToast('success', 'Đã đưa tất cả job lỗi vào hàng đợi');
      void qc.invalidateQueries({ queryKey: ['admin', 'jobs'] });
    },
    onError: (err) => pushToast('error', extractErrorMessage(err)),
  });

  const vpsMap = useMemo(
    () => new Map<string, Record<string, unknown>>((vpsList ?? []).map((v) => [String(v.id), v])),
    [vpsList],
  );
  const nodeMap = useMemo(() => new Map((nodes ?? []).map((n) => [n.id, n.name])), [nodes]);

  const all = jobs ?? [];
  const todayStr = new Date().toISOString().slice(0, 10);
  const todayCount = all.filter((j) => j.createdAt.startsWith(todayStr)).length;
  const runningList = all.filter((j) => j.status === 'RUNNING');
  const queuedList = all.filter((j) => j.status === 'QUEUED');
  const failedList = all.filter((j) => j.status === 'FAILED');
  const succeededList = all.filter((j) => j.status === 'SUCCEEDED');
  const successPct = all.length > 0 ? Math.round((succeededList.length / all.length) * 100) : 100;

  const filtered = all.filter((j) => {
    if (tab !== 'ALL' && j.status !== tab) return false;
    if (actionFilter !== 'ALL' && j.action !== actionFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    const vps = vpsMap.get(j.vpsId);
    const hostname = String(vps?.hostname ?? '').toLowerCase();
    return (
      j.id.toLowerCase().includes(q) ||
      j.vpsId.toLowerCase().includes(q) ||
      hostname.includes(q) ||
      (j.errorMessage ?? '').toLowerCase().includes(q)
    );
  });

  const activeJob: ProvisioningJob | undefined = drawerClosed
    ? undefined
    : filtered.find((j) => j.id === selectedId) ?? filtered.find((j) => j.status === 'FAILED') ?? filtered[0];

  const activeVps = activeJob ? vpsMap.get(activeJob.vpsId) : undefined;
  const activeNodeName = activeVps ? (nodeMap.get(String(activeVps.nodeId)) ?? String(activeVps.nodeId)) : '—';

  const handleCopyLog = async (text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedLog(true);
    pushToast('info', 'Đã sao chép log lỗi');
    setTimeout(() => setCopiedLog(false), 1500);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs text-slate-500">Kiro Admin / Hệ thống &amp; Hạ tầng / Quản lý Tác vụ Jobs</p>
          <div className="mt-1 flex flex-wrap items-center gap-2.5">
            <h1 className="playfair-display text-3xl tracking-tight text-slate-900 dark:text-white">
              Quản lý Tác vụ Jobs &amp; Hàng đợi hệ thống
            </h1>
            <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
              ● Provisioning Worker: Active
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Theo dõi hàng đợi tác vụ Proxmox VE, trạng thái xử lý bất đồng bộ và log lỗi chi tiết.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setAutoRefresh((v) => !v)}
            className={cn(
              'inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-medium active:scale-95',
              autoRefresh
                ? 'border-primary-500/40 bg-primary-50 text-primary-600 dark:bg-primary-500/15 dark:text-primary-400'
                : 'glass-hover border-border bg-surface text-slate-500',
            )}
          >
            <span className={cn('h-2 w-2 rounded-full', autoRefresh ? 'bg-primary-500 animate-pulse' : 'bg-slate-400')} />
            Tự động làm mới: {autoRefresh ? '5s' : 'Tắt'}
          </button>
          <button
            type="button"
            onClick={() => void qc.invalidateQueries({ queryKey: ['admin', 'jobs'] })}
            className="glass-hover inline-flex h-9 items-center gap-1.5 rounded-full border border-border bg-surface px-3 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition-[background-color,box-shadow,transform] duration-200"
          >
            <RefreshCw className={cn('h-3.5 w-3.5', isFetching && 'animate-spin')} /> Làm mới ngay
          </button>
          {failedList.length > 0 && (
            <button
              type="button"
              disabled={retryAllFailed.isPending}
              onClick={() => retryAllFailed.mutate(failedList.map((f) => f.id))}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-red-500 px-3.5 text-xs font-semibold text-white hover:bg-red-600 disabled:opacity-50 active:scale-95 transition-[background-color,box-shadow,transform] duration-200"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Chạy lại tất cả job lỗi ({failedList.length})
            </button>
          )}
        </div>
      </div>

      {/* 5 KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-xl border border-border bg-surface p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            <span>Tổng Jobs</span>
            <Activity className="h-4 w-4 text-primary-500" />
          </div>
          <p className="mt-2 text-2xl font-bold">{all.length}</p>
          <p className="mt-1 text-xs text-slate-500">{todayCount} jobs hôm nay</p>
        </div>

        <div className="rounded-xl border border-border bg-surface p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            <span>Đang xử lý</span>
            <RefreshCw className={cn('h-4 w-4 text-amber-500', runningList.length > 0 && 'animate-spin')} />
          </div>
          <p className="mt-2 text-2xl font-bold text-amber-500">{runningList.length}</p>
          <p className="mt-1 text-xs text-slate-500">RUNNING trên Proxmox</p>
        </div>

        <div className="rounded-xl border border-border bg-surface p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            <span>Đang chờ</span>
            <Clock className="h-4 w-4 text-primary-500" />
          </div>
          <p className="mt-2 text-2xl font-bold">{queuedList.length}</p>
          <p className="mt-1 text-xs text-slate-500">QUEUED trong hàng đợi</p>
        </div>

        <div className="rounded-xl border border-red-500/25 bg-red-500/[0.03] p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-red-500">
            <span>Thất bại (Failed)</span>
            <AlertTriangle className="h-4 w-4 text-red-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-red-500">{failedList.length}</p>
          <p className="mt-1 text-xs text-slate-500">Quá 3 lần thử lại</p>
        </div>

        <div className="rounded-xl border border-border bg-surface p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            <span>Tỉ lệ thành công</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">{successPct}%</span>
            <span className="text-xs text-slate-500">{succeededList.length} OK</span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
            <div className="h-full rounded-full bg-emerald-500" style={{ width: `${successPct}%` }} />
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[240px]">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm theo Job ID, hostname VPS hoặc thông báo lỗi..."
              className="h-9 w-full rounded-lg border border-border bg-surface pl-9 pr-3 text-xs outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>

          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value as 'ALL' | JobAction)}
            className="h-9 rounded-lg border border-border bg-surface px-3 text-xs outline-none"
          >
            <option value="ALL">Tất cả hành động</option>
            <option value="CREATE_VPS">CREATE_VPS</option>
            <option value="REINSTALL_OS">REINSTALL_OS</option>
            <option value="SUSPEND_VPS">SUSPEND_VPS</option>
            <option value="UNSUSPEND_VPS">UNSUSPEND_VPS</option>
            <option value="TERMINATE_VPS">TERMINATE_VPS</option>
          </select>
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              ['ALL', `Tất cả (${all.length})`],
              ['RUNNING', `Running (${runningList.length})`],
              ['QUEUED', `Queued (${queuedList.length})`],
              ['FAILED', `Failed (${failedList.length})`],
              ['SUCCEEDED', `Succeeded (${succeededList.length})`],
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

      {/* 2-Column Split: Jobs Table + Detail Drawer */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div
          className={cn(
            'overflow-x-auto rounded-xl border border-border bg-surface',
            activeJob ? 'lg:col-span-7' : 'lg:col-span-12',
          )}
        >
          <table className="w-full min-w-[620px] text-left text-xs">
            <thead className="border-b border-border bg-app/50 text-[11px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">ID &amp; Thời gian</th>
                <th className="px-4 py-3">Hành động</th>
                <th className="px-4 py-3">VPS / Mục tiêu</th>
                <th className="px-4 py-3">Trạng thái</th>
                <th className="px-4 py-3 text-right">Lần thử</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                    Đang tải danh sách Jobs...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                    Không có tác vụ nào phù hợp.
                  </td>
                </tr>
              ) : (
                filtered.map((j) => {
                  const vps = vpsMap.get(j.vpsId);
                  const nodeName = vps ? nodeMap.get(String(vps.nodeId)) : undefined;
                  const isSelected = activeJob?.id === j.id;

                  return (
                    <tr
                      key={j.id}
                      onClick={() => {
                        setSelectedId(j.id);
                        setDrawerClosed(false);
                      }}
                      className={cn(
                        'cursor-pointer transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/40',
                        isSelected && 'bg-primary-50/60 dark:bg-primary-500/10',
                        j.status === 'FAILED' && !isSelected && 'bg-red-500/[0.03]',
                      )}
                    >
                      <td className="px-4 py-3">
                        <p className="font-mono font-bold text-primary-600 dark:text-primary-400">
                          #{j.id.slice(0, 8)}
                        </p>
                        <p className="text-[11px] text-slate-500">{formatDateTime(j.updatedAt)}</p>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={cn(
                            'rounded px-2 py-0.5 font-mono text-[10px] font-bold',
                            ACTION_BADGE[j.action],
                          )}
                        >
                          {j.action}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold">{vps ? String(vps.hostname) : j.vpsId.slice(0, 8)}</p>
                        <p className="font-mono text-[11px] text-slate-500">
                          {vps?.vmid ? `VMID ${String(vps.vmid)}` : 'Chưa gán VMID'}
                          {nodeName ? ` · ${nodeName}` : ''}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={j.status} />
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-semibold">{j.attempts}/3</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
          <div className="border-t border-border bg-app/40 px-4 py-2.5 text-[11px] text-slate-500">
            Hiển thị {filtered.length} / {all.length} tác vụ gần nhất
          </div>
        </div>

        {/* Detail Drawer */}
        {activeJob && (
          <aside className="flex flex-col justify-between rounded-xl border border-border bg-surface p-5 lg:col-span-5">
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-2 border-b border-border pb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-bold">#{activeJob.id.slice(0, 8)}</span>
                    <StatusBadge status={activeJob.status} />
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">Chi tiết tác vụ Proxmox VE &amp; Worker</p>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerClosed(true)}
                  aria-label="Đóng chi tiết"
                  className="glass-hover rounded-full p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-90 transition-[background-color,box-shadow,transform] duration-200"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <dl className="grid grid-cols-2 gap-3 rounded-xl border border-border bg-app p-3.5 text-xs">
                <div>
                  <dt className="text-slate-500">Hành động</dt>
                  <dd className="mt-0.5 font-mono font-semibold">{activeJob.action}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Node máy chủ</dt>
                  <dd className="mt-0.5 font-semibold">{activeNodeName}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">VPS mục tiêu</dt>
                  <dd className="mt-0.5 font-mono">
                    {activeVps ? `${String(activeVps.hostname)} (#${activeVps.vmid ?? '—'})` : activeJob.vpsId.slice(0, 8)}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Lần thử</dt>
                  <dd className="mt-0.5 font-mono font-semibold">{activeJob.attempts} / 3</dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-slate-500">Tạo lúc → Cập nhật</dt>
                  <dd className="mt-0.5 font-mono text-[11px]">
                    {formatDateTime(activeJob.createdAt)} → {formatDateTime(activeJob.updatedAt)}
                  </dd>
                </div>
              </dl>

              {/* Error Stack Trace */}
              <div>
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 font-bold">
                    <Terminal className="h-3.5 w-3.5 text-red-500" /> Stack Trace &amp; Log lỗi
                  </span>
                  {activeJob.errorMessage && (
                    <button
                      type="button"
                      onClick={() => void handleCopyLog(activeJob.errorMessage!)}
                      className="glass-hover rounded-full inline-flex items-center gap-1 rounded border border-border px-2 py-1 text-[11px] hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition-[background-color,box-shadow,transform] duration-200"
                    >
                      {copiedLog ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
                      Sao chép Log
                    </button>
                  )}
                </div>
                {activeJob.errorMessage ? (
                  <pre className="mt-2 max-h-56 overflow-auto whitespace-pre-wrap rounded-xl bg-[#0B0E0F] p-4 font-mono text-xs leading-relaxed text-red-300">
                    {activeJob.errorMessage}
                  </pre>
                ) : (
                  <div className="mt-2 rounded-xl border border-dashed border-border bg-app p-4 text-xs text-slate-500">
                    Không có thông báo lỗi cho tác vụ này.
                  </div>
                )}
              </div>

              {/* Raw Payload Accordion */}
              <div className="rounded-xl border border-border bg-app">
                <button
                  type="button"
                  onClick={() => setShowPayload((v) => !v)}
                  className="rounded-full flex w-full items-center justify-between px-3.5 py-2.5 text-xs font-semibold active:scale-95 transition-[background-color,box-shadow,transform] duration-200"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Code2 className="h-3.5 w-3.5 text-primary-500" /> Raw Job Payload (JSON)
                  </span>
                  {showPayload ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                </button>
                {showPayload && (
                  <pre className="border-t border-border p-3 font-mono text-[11px] text-slate-600 dark:text-slate-300">
                    {JSON.stringify(activeJob.payload ?? {}, null, 2)}
                  </pre>
                )}
              </div>
            </div>

            {activeJob.status === 'FAILED' && (
              <div className="mt-4 border-t border-border pt-3">
                <button
                  type="button"
                  disabled={retry.isPending}
                  onClick={() => retry.mutate(activeJob.id)}
                  className="flex h-10 w-full items-center justify-center gap-2 rounded-full bg-primary-500 text-xs font-semibold text-white hover:bg-primary-600 disabled:opacity-50 active:scale-95 transition-[background-color,box-shadow,transform] duration-200 dark:bg-white dark:text-[#0B0E0F] dark:hover:bg-slate-200"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  {retry.isPending ? 'Đang đưa vào hàng đợi...' : 'Chạy lại Job ngay (Retry)'}
                </button>
              </div>
            )}
          </aside>
        )}
      </div>
    </div>
  );
}