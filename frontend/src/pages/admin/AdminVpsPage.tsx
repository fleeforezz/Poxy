import { useMemo, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  Check,
  Copy,
  Cpu,
  Download,
  Lock,
  PowerOff,
  RefreshCw,
  Search,
  Server,
  ShieldAlert,
  X,
} from 'lucide-react';
import { adminApi } from '@/api/admin';
import { extractErrorMessage } from '@/api/client';
import type { PlanEntity, VpsStatus } from '@/api/types';
import { useUiStore } from '@/stores/ui.store';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { cn, formatDateTime } from '@/lib/format';

type StatusFilter = 'ALL' | VpsStatus;

const TOS_REASONS = [
  { id: 'scan', title: 'Tấn công mạng / Quét cổng', desc: 'Port scanning, SYN Flood, Brute-force SSH' },
  { id: 'mining', title: 'Đào tiền ảo (Crypto mining)', desc: 'Chiếm dụng CPU 100% liên tục' },
  { id: 'spam', title: 'Spam / Phishing / Mã độc', desc: 'Gửi mail rác, host web lừa đảo' },
  { id: 'other', title: 'Quá hạn thanh toán / Lý do khác', desc: 'Hết thời gian ân hạn hoặc khóa thủ công' },
];

export function AdminVpsPage() {
  const { data: vpsList, isLoading, isFetching } = useQuery({
    queryKey: ['admin', 'vps'],
    queryFn: adminApi.listVps,
  });
  const { data: nodes } = useQuery({ queryKey: ['admin', 'nodes'], queryFn: adminApi.listNodes });
  const { data: plans } = useQuery({ queryKey: ['admin', 'plans'], queryFn: adminApi.listPlans });
  const { data: ips } = useQuery({ queryKey: ['admin', 'ips'], queryFn: () => adminApi.listIps() });

  const qc = useQueryClient();
  const pushToast = useUiStore((s) => s.pushToast);

  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [nodeFilter, setNodeFilter] = useState<string>('ALL');
  const [search, setSearch] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Suspend modal state
  const [suspendTarget, setSuspendTarget] = useState<Record<string, unknown> | null>(null);
  const [tosReason, setTosReason] = useState('scan');
  const [suspendNote, setSuspendNote] = useState('');

  const suspend = useMutation({
    mutationFn: (id: string) => adminApi.suspendVps(id),
    onSuccess: () => {
      pushToast('info', 'Đã tạm khóa VPS và đẩy job tắt máy lên Proxmox');
      setSuspendTarget(null);
      setSuspendNote('');
      void qc.invalidateQueries({ queryKey: ['admin', 'vps'] });
      void qc.invalidateQueries({ queryKey: ['admin', 'jobs'] });
    },
    onError: (err) => pushToast('error', extractErrorMessage(err)),
  });

  const nodeMap = useMemo(() => new Map((nodes ?? []).map((n) => [n.id, n.name])), [nodes]);
  const planMap = useMemo(() => new Map<string, PlanEntity>((plans ?? []).map((p) => [p.id, p])), [plans]);
  const ipMap = useMemo(() => new Map((ips ?? []).map((i) => [i.id, i.ipAddress])), [ips]);

  const all = vpsList ?? [];
  const runningList = all.filter((v) => String(v.status) === 'RUNNING');
  const stoppedList = all.filter((v) => String(v.status) === 'STOPPED');
  const provList = all.filter((v) => String(v.status) === 'PROVISIONING');
  const suspendedList = all.filter((v) => String(v.status) === 'SUSPENDED');
  const errorList = all.filter((v) => String(v.status) === 'ERROR');
  const terminatedList = all.filter((v) => String(v.status) === 'TERMINATED');

  const runningPct = all.length > 0 ? Math.round((runningList.length / all.length) * 100) : 0;
  const expiringSoonCount = all.filter((v) => {
    if (!v.expiresAt || String(v.status) === 'TERMINATED') return false;
    const diff = new Date(String(v.expiresAt)).getTime() - Date.now();
    return diff > 0 && diff <= 3 * 86400 * 1000;
  }).length;

  let totalVcpu = 0;
  let totalRamMb = 0;
  let totalDiskGb = 0;
  for (const v of all) {
    if (String(v.status) === 'TERMINATED') continue;
    const p = planMap.get(String(v.planId));
    if (p) {
      totalVcpu += p.vcpu;
      totalRamMb += p.ramMb;
      totalDiskGb += p.diskGb;
    }
  }

  const filtered = all.filter((v) => {
    if (statusFilter !== 'ALL' && String(v.status) !== statusFilter) return false;
    if (nodeFilter !== 'ALL' && String(v.nodeId) !== nodeFilter) return false;

    const q = search.trim().toLowerCase();
    if (!q) return true;
    const ipAddr = v.ipPoolId ? (ipMap.get(String(v.ipPoolId)) ?? '') : '';
    return (
      String(v.hostname ?? '').toLowerCase().includes(q) ||
      String(v.vmid ?? '').includes(q) ||
      ipAddr.includes(q) ||
      String(v.userId ?? '').toLowerCase().includes(q)
    );
  });

  const handleCopy = async (id: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    pushToast('info', 'Đã sao chép địa chỉ IP');
    setTimeout(() => setCopiedId(null), 1500);
  };

  const exportCsv = () => {
    const rows = [
      ['hostname', 'vmid', 'status', 'node', 'plan', 'ip', 'expiresAt'].join(','),
      ...filtered.map((v) =>
        [
          v.hostname,
          v.vmid ?? '',
          v.status,
          nodeMap.get(String(v.nodeId)) ?? v.nodeId,
          planMap.get(String(v.planId))?.name ?? v.planId,
          v.ipPoolId ? (ipMap.get(String(v.ipPoolId)) ?? '') : '',
          v.expiresAt ?? '',
        ].join(','),
      ),
    ].join('\n');
    const blob = new Blob([rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kiro-vps-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleConfirmSuspend = (e: FormEvent) => {
    e.preventDefault();
    if (!suspendTarget) return;
    suspend.mutate(String(suspendTarget.id));
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs text-slate-500">Kiro Admin / Quản lý Máy chủ &amp; IP / Quản lý VPS toàn hệ thống</p>
          <div className="mt-1 flex flex-wrap items-center gap-2.5">
            <h1 className="playfair-display text-3xl tracking-tight text-slate-900 dark:text-white">
              Quản lý VPS toàn hệ thống
            </h1>
            <span className="rounded-full bg-primary-50 px-2.5 py-0.5 text-xs font-semibold text-primary-600 dark:bg-primary-500/15 dark:text-primary-400">
              Tổng: {all.length} VPS
            </span>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {nodes?.length ?? 0} Nodes Proxmox
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void qc.invalidateQueries({ queryKey: ['admin'] })}
            className="glass-hover inline-flex h-10 items-center gap-1.5 rounded-full border border-border bg-surface px-3.5 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition-[background-color,box-shadow,transform] duration-200"
          >
            <RefreshCw className={cn('h-3.5 w-3.5', isFetching && 'animate-spin')} /> Đồng bộ trạng thái
          </button>
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-primary-500 px-4 text-xs font-semibold text-white hover:bg-primary-600 active:scale-95 transition-[background-color,box-shadow,transform] duration-200 dark:bg-white dark:text-[#0B0E0F] dark:hover:bg-slate-200"
          >
            <Download className="h-3.5 w-3.5" /> Xuất CSV
          </button>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-border bg-surface p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            <span>Đang chạy (Running)</span>
            <Server className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold">{runningList.length}</span>
            <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">{runningPct}%</span>
          </div>
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
            <div className="h-full rounded-full bg-emerald-500" style={{ width: `${runningPct}%` }} />
          </div>
        </div>

        <div className="rounded-xl border border-red-500/25 bg-red-500/[0.03] p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-red-500">
            <span>Tạm khóa / Lỗi</span>
            <ShieldAlert className="h-4 w-4 text-red-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-red-500">{suspendedList.length + errorList.length}</p>
          <p className="mt-2 text-xs text-slate-500">
            SUSPENDED: {suspendedList.length} · ERROR: {errorList.length}
          </p>
        </div>

        <div className="rounded-xl border border-border bg-surface p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            <span>Tắt máy / Sắp hết hạn</span>
            <PowerOff className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 text-2xl font-bold">{stoppedList.length}</p>
          <p className="mt-2 text-xs text-slate-500">
            {expiringSoonCount} sắp hết hạn (≤ 3 ngày) · {terminatedList.length} đã xóa
          </p>
        </div>

        <div className="rounded-xl border border-border bg-surface p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            <span>Tổng tài nguyên phân bổ</span>
            <Cpu className="h-4 w-4 text-primary-500" />
          </div>
          <p className="mt-2 text-2xl font-bold">{totalVcpu} vCPU</p>
          <p className="mt-2 text-xs text-slate-500">
            {Math.round(totalRamMb / 1024)} GB RAM · {totalDiskGb} GB NVMe
          </p>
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
              placeholder="Tìm theo hostname, VMID, IP hoặc User ID..."
              className="h-9 w-full rounded-lg border border-border bg-surface pl-9 pr-3 text-xs outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>

          <select
            value={nodeFilter}
            onChange={(e) => setNodeFilter(e.target.value)}
            className="h-9 rounded-lg border border-border bg-surface px-3 text-xs outline-none"
          >
            <option value="ALL">Tất cả Node</option>
            {nodes?.map((n) => (
              <option key={n.id} value={n.id}>
                {n.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              ['ALL', `Tất cả (${all.length})`],
              ['RUNNING', `RUNNING (${runningList.length})`],
              ['STOPPED', `STOPPED (${stoppedList.length})`],
              ['PROVISIONING', `PROVISIONING (${provList.length})`],
              ['SUSPENDED', `SUSPENDED (${suspendedList.length})`],
              ['TERMINATED', `TERMINATED (${terminatedList.length})`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setStatusFilter(key)}
              className={cn(
                'h-8 rounded-full px-3.5 text-xs font-semibold transition active:scale-95',
                statusFilter === key
                  ? 'bg-primary-500 text-white'
                  : 'glass-hover border border-border bg-surface text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800',
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* VPS Table */}
      <div className="overflow-x-auto rounded-xl border border-border bg-surface">
        <table className="w-full min-w-[860px] text-left text-sm">
          <thead className="border-b border-border bg-app/50 text-[11px] uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-4 py-3">Hostname / VMID</th>
              <th className="px-4 py-3">Chủ sở hữu</th>
              <th className="px-4 py-3">Node &amp; Gói</th>
              <th className="px-4 py-3">Địa chỉ IP</th>
              <th className="px-4 py-3">Trạng thái</th>
              <th className="px-4 py-3">Hết hạn</th>
              <th className="px-4 py-3 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {isLoading ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-xs text-slate-500">
                  Đang tải danh sách VPS...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-xs text-slate-500">
                  Không có VPS nào phù hợp.
                </td>
              </tr>
            ) : (
              filtered.map((v) => {
                const id = String(v.id);
                const status = String(v.status);
                const plan = planMap.get(String(v.planId));
                const nodeName = nodeMap.get(String(v.nodeId)) ?? String(v.nodeId).slice(0, 8);
                const ipAddr = v.ipPoolId ? ipMap.get(String(v.ipPoolId)) : undefined;
                const canSuspend = status === 'RUNNING' || status === 'STOPPED';

                return (
                  <tr
                    key={id}
                    className={cn(
                      'hover:bg-slate-50/70 dark:hover:bg-slate-800/40',
                      (status === 'SUSPENDED' || status === 'ERROR') && 'bg-red-500/[0.03]',
                    )}
                  >
                    <td className="px-4 py-3.5">
                      <p className="font-semibold">{String(v.hostname)}</p>
                      <p className="font-mono text-[11px] text-slate-500">
                        VMID: {v.vmid ? `#${String(v.vmid)}` : '—'}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-slate-500">
                      UID: {String(v.userId).slice(0, 8)}…
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      <p className="font-semibold">{nodeName}</p>
                      <p className="text-slate-500">
                        {plan ? `${plan.name} (${plan.vcpu}vCPU/${plan.ramMb}MB)` : String(v.planId).slice(0, 8)}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      {ipAddr ? (
                        <div className="flex items-center gap-1.5">
                          <code className="font-mono text-xs font-medium">{ipAddr}</code>
                          <button
                            type="button"
                            onClick={() => void handleCopy(id, ipAddr)}
                            aria-label="Sao chép IP"
                            className="glass-hover rounded-full p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-90 transition-[background-color,box-shadow,transform] duration-200"
                          >
                            {copiedId === id ? (
                              <Check className="h-3 w-3 text-emerald-500" />
                            ) : (
                              <Copy className="h-3 w-3" />
                            )}
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={status} />
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-500">
                      {formatDateTime(v.expiresAt ? String(v.expiresAt) : null)}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      {canSuspend ? (
                        <button
                          type="button"
                          onClick={() => setSuspendTarget(v)}
                          className="inline-flex h-8 items-center gap-1 rounded-full bg-red-500/10 px-3 text-xs font-semibold text-red-600 hover:bg-red-500 hover:text-white dark:text-red-400 active:scale-95 transition-[background-color,box-shadow,transform] duration-200"
                        >
                          <Lock className="h-3.5 w-3.5" /> Khóa VPS
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
        <div className="border-t border-border bg-app/40 px-4 py-2.5 text-[11px] text-slate-500">
          Hiển thị {filtered.length} / {all.length} máy chủ ảo
        </div>
      </div>

      {/* Suspend VPS Modal */}
      {suspendTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <div className="w-full max-w-xl rounded-2xl border border-border bg-elevated shadow-2xl">
            <div className="flex items-start justify-between border-b border-border bg-red-500/[0.06] px-6 py-4">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-red-500 text-white">
                  <ShieldAlert className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-base font-bold">Khóa máy chủ ảo (Suspend VPS)</h2>
                  <p className="text-xs text-red-600 dark:text-red-400">
                    Cưỡng chế ngắt tài nguyên do Vi phạm điều khoản dịch vụ (ToS) hoặc xử lý thủ công.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSuspendTarget(null)}
                aria-label="Đóng"
                className="glass-hover rounded-full p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-90 transition-[background-color,box-shadow,transform] duration-200"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmSuspend} className="space-y-4 p-6">
              {/* Target Info */}
              <div className="rounded-xl border border-border bg-app p-3.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold uppercase tracking-wider text-slate-400">Máy chủ mục tiêu</span>
                  <span className="rounded bg-red-500/15 px-2 py-0.5 text-[10px] font-bold text-red-600 dark:text-red-400">
                    LẬP TỨC NGẮT KẾT NỐI
                  </span>
                </div>
                <div className="mt-2.5 grid gap-3 sm:grid-cols-3">
                  <div>
                    <p className="text-slate-500">Hostname &amp; VMID</p>
                    <p className="font-mono font-semibold">
                      {String(suspendTarget.hostname)} ({suspendTarget.vmid ? `#${String(suspendTarget.vmid)}` : '—'})
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Địa chỉ IP</p>
                    <p className="font-mono font-semibold text-red-500">
                      {suspendTarget.ipPoolId ? (ipMap.get(String(suspendTarget.ipPoolId)) ?? '—') : '—'}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">User ID</p>
                    <p className="font-mono">{String(suspendTarget.userId).slice(0, 8)}…</p>
                  </div>
                </div>
              </div>

              {/* Reason Selection */}
              <div>
                <label className="block text-xs font-bold">1. Chọn loại hành vi vi phạm ToS</label>
                <div className="mt-2 grid gap-2.5 sm:grid-cols-2">
                  {TOS_REASONS.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setTosReason(r.id)}
                      className={cn(
                        'rounded-xl border p-3 text-left transition',
                        tosReason === r.id
                          ? 'border-primary-500 bg-primary-50/60 dark:bg-primary-500/15'
                          : 'border-border bg-app hover:border-primary-500/40',
                      )}
                    >
                      <p className="text-xs font-semibold">{r.title}</p>
                      <p className="mt-0.5 text-[11px] text-slate-500">{r.desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Note */}
              <div>
                <label className="block text-xs font-bold">2. Ghi chú nội bộ (tùy chọn)</label>
                <textarea
                  rows={2}
                  value={suspendNote}
                  onChange={(e) => setSuspendNote(e.target.value)}
                  placeholder="Ghi chú log vi phạm hoặc lý do tạm khóa..."
                  className="mt-1.5 w-full rounded-xl border border-border bg-app p-3 text-xs outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>

              {/* Warning */}
              <div className="flex items-start gap-2.5 rounded-xl border border-red-500/30 bg-red-500/10 p-3.5 text-xs text-red-600 dark:text-red-400">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  <p className="font-bold">Lưu ý quan trọng của Quản trị viên:</p>
                  <p className="mt-0.5">
                    VPS sẽ chuyển sang trạng thái <strong>SUSPENDED</strong> ngay lập tức và đẩy job tắt máy (
                    <code className="font-mono">SUSPEND_VPS</code>) lên Proxmox. Người dùng không thể Khởi động lại hay
                    mở Console.
                  </p>
                </div>
              </div>

              <div className="flex justify-end gap-2 border-t border-border pt-4">
                <button
                  type="button"
                  onClick={() => setSuspendTarget(null)}
                  className="glass-hover h-9 rounded-full border border-border px-4 text-xs font-medium active:scale-95 transition-[background-color,box-shadow,transform] duration-200"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  disabled={suspend.isPending}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-red-500 px-5 text-xs font-semibold text-white hover:bg-red-600 disabled:opacity-50 active:scale-95 transition-[background-color,box-shadow,transform] duration-200"
                >
                  <Lock className="h-3.5 w-3.5" />
                  {suspend.isPending ? 'Đang khóa...' : 'Xác nhận Khóa VPS ngay'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}