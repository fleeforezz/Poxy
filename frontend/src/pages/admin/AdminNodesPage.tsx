import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Activity,
  Check,
  Copy,
  Cpu,
  HardDrive,
  KeyRound,
  Network,
  PieChart,
  Plus,
  RefreshCw,
  Search,
  Server,
  Wifi,
  X,
} from 'lucide-react';
import { adminApi } from '@/api/admin';
import { extractErrorMessage } from '@/api/client';
import type { NodeResponse, PlanEntity } from '@/api/types';
import { useUiStore } from '@/stores/ui.store';
import { cn } from '@/lib/format';

export function AdminNodesPage() {
  const { data: nodes, isLoading, isFetching } = useQuery({
    queryKey: ['admin', 'nodes'],
    queryFn: adminApi.listNodes,
  });
  const { data: vpsList } = useQuery({ queryKey: ['admin', 'vps'], queryFn: adminApi.listVps });
  const { data: plans } = useQuery({ queryKey: ['admin', 'plans'], queryFn: adminApi.listPlans });

  const qc = useQueryClient();
  const pushToast = useUiStore((s) => s.pushToast);

  const [filter, setFilter] = useState<'ALL' | 'ACTIVE' | 'MAINT'>('ALL');
  const [search, setSearch] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [consoleModalNode, setConsoleModalNode] = useState<NodeResponse | null>(null);
  const [consolePwInput, setConsolePwInput] = useState('');
  const [connVersions, setConnVersions] = useState<Record<string, { ok: boolean; text: string }>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Create node form state
  const [name, setName] = useState('pve');
  const [apiBaseUrl, setApiBaseUrl] = useState('https://proxmox.fleeforezz.casa/api2/json');
  const [tokenId, setTokenId] = useState('poxy-api@pve!backend');
  const [tokenSecret, setTokenSecret] = useState('');
  const [consolePassword, setConsolePassword] = useState('');
  const [defaultStorage, setDefaultStorage] = useState('local-lvm');
  const [publicBridge, setPublicBridge] = useState('vmbr0');
  const [natBridge, setNatBridge] = useState('vmbr1');
  const [maxVcpu, setMaxVcpu] = useState(16);
  const [maxRamMb, setMaxRamMb] = useState(32768);

  const createNode = useMutation({
    mutationFn: () =>
      adminApi.createNode({
        name,
        apiBaseUrl,
        tokenId,
        tokenSecret,
        consolePassword: consolePassword.trim() || undefined,
        defaultStorage,
        publicBridge,
        natBridge: natBridge.trim() || undefined,
        maxVcpu,
        maxRamMb,
      }),
    onSuccess: () => {
      pushToast('success', 'Đã thêm Node Proxmox');
      setCreateOpen(false);
      setTokenSecret('');
      setConsolePassword('');
      void qc.invalidateQueries({ queryKey: ['admin', 'nodes'] });
    },
    onError: (err) => pushToast('error', extractErrorMessage(err)),
  });

  const testConn = useMutation({
    mutationFn: (id: string) => adminApi.testNode(id),
    onSuccess: (res, id) => {
      if (res.ok) {
        setConnVersions((prev) => ({ ...prev, [id]: { ok: true, text: `PVE ${res.version}` } }));
        pushToast('success', `Kết nối Proxmox API thành công (${res.version})`);
      } else {
        setConnVersions((prev) => ({ ...prev, [id]: { ok: false, text: 'Lỗi kết nối' } }));
        pushToast('error', `Lỗi kết nối: ${res.error}`);
      }
    },
    onError: (err, id) => {
      setConnVersions((prev) => ({ ...prev, [id]: { ok: false, text: 'Lỗi kết nối' } }));
      pushToast('error', extractErrorMessage(err));
    },
  });

  const setConsolePw = useMutation({
    mutationFn: ({ id, pw }: { id: string; pw: string }) => adminApi.setNodeConsolePassword(id, pw),
    onSuccess: () => {
      pushToast('success', 'Đã lưu mật khẩu Console cho node');
      setConsoleModalNode(null);
      setConsolePwInput('');
    },
    onError: (err) => pushToast('error', extractErrorMessage(err)),
  });

  const planMap = new Map<string, PlanEntity>((plans ?? []).map((p) => [p.id, p]));

  const nodeUsage = (nodeId: string) => {
    let vcpu = 0;
    let ramMb = 0;
    for (const v of vpsList ?? []) {
      if (String(v.nodeId) !== nodeId) continue;
      if (String(v.status) === 'TERMINATED') continue;
      const plan = planMap.get(String(v.planId));
      if (plan) {
        vcpu += plan.vcpu;
        ramMb += plan.ramMb;
      }
    }
    return { vcpu, ramMb };
  };

  const totalNodes = nodes?.length ?? 0;
  const activeNodes = nodes?.filter((n) => n.active).length ?? 0;
  const maintNodes = totalNodes - activeNodes;
  const totalMaxVcpu = nodes?.reduce((s, n) => s + n.maxVcpu, 0) ?? 0;
  const totalMaxRamMb = nodes?.reduce((s, n) => s + n.maxRamMb, 0) ?? 0;

  let totalUsedVcpu = 0;
  let totalUsedRamMb = 0;
  for (const n of nodes ?? []) {
    const u = nodeUsage(n.id);
    totalUsedVcpu += u.vcpu;
    totalUsedRamMb += u.ramMb;
  }
  const cpuAllocPct = totalMaxVcpu > 0 ? Math.round((totalUsedVcpu / totalMaxVcpu) * 100) : 0;
  const ramAllocPct = totalMaxRamMb > 0 ? Math.round((totalUsedRamMb / totalMaxRamMb) * 100) : 0;

  const filtered =
    nodes?.filter((n) => {
      const matchTab = filter === 'ALL' || (filter === 'ACTIVE' ? n.active : !n.active);
      const q = search.trim().toLowerCase();
      const matchSearch =
        !q || n.name.toLowerCase().includes(q) || n.apiBaseUrl.toLowerCase().includes(q);
      return matchTab && matchSearch;
    }) ?? [];

  const handleCopy = async (id: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    pushToast('info', 'Đã sao chép API URL');
    setTimeout(() => setCopiedId(null), 1500);
  };

  const handleCreateSubmit = (e: FormEvent) => {
    e.preventDefault();
    createNode.mutate();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span>Poxy Admin / Quản lý Máy chủ &amp; IP / Node Proxmox VE</span>
            <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-medium text-emerald-600 dark:text-emerald-400">
              ● {activeNodes}/{totalNodes} Nodes Active
            </span>
          </div>
          <h1 className="mt-1 text-2xl font-bold">Cụm Máy chủ Proxmox VE (Compute Nodes)</h1>
          <p className="mt-1 text-sm text-slate-500">
            Quản lý kết nối API Proxmox VE, cấu hình Storage pool, Network Bridges (Public/NAT) và giới hạn tài nguyên
            phân bổ cho sinh viên.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void qc.invalidateQueries({ queryKey: ['admin'] })}
            className="glass-hover inline-flex h-10 items-center gap-1.5 rounded-full border border-border bg-surface px-3.5 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition-[background-color,box-shadow,transform] duration-200"
          >
            <RefreshCw className={cn('h-3.5 w-3.5', isFetching && 'animate-spin')} /> Làm mới trạng thái
          </button>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-primary-500 px-4 text-xs font-semibold text-white hover:bg-primary-600 active:scale-95 transition-[background-color,box-shadow,transform] duration-200"
          >
            <Plus className="h-4 w-4" /> Thêm node mới
          </button>
        </div>
      </div>

      {/* 4 KPI Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-border bg-surface p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            <span>Tổng số Node</span>
            <Server className="h-4 w-4 text-primary-500" />
          </div>
          <p className="mt-2 text-2xl font-bold">
            {totalNodes} <span className="text-xs font-normal text-slate-500">Nodes</span>
          </p>
          <div className="mt-3 flex gap-2 text-[11px] font-medium">
            <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-emerald-600 dark:text-emerald-400">
              {activeNodes} Hoạt động
            </span>
            {maintNodes > 0 && (
              <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-amber-600 dark:text-amber-400">
                {maintNodes} Bảo trì
              </span>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-border bg-surface p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            <span>Tổng tài nguyên cụm</span>
            <Cpu className="h-4 w-4 text-primary-500" />
          </div>
          <p className="mt-2 text-2xl font-bold">
            {totalMaxVcpu} <span className="text-xs font-normal text-slate-500">vCPU</span>
          </p>
          <p className="mt-2 text-xs text-slate-500">
            {Math.round(totalMaxRamMb / 1024)} GB RAM tối đa toàn cụm
          </p>
        </div>

        <div className="rounded-xl border border-border bg-surface p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            <span>Mức cấp phát (Allocated)</span>
            <PieChart className="h-4 w-4 text-primary-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold">{cpuAllocPct}%</span>
            <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
              {cpuAllocPct > 85 ? 'Gần đầy' : cpuAllocPct > 60 ? 'Trung bình' : 'Thoải mái'}
            </span>
          </div>
          <div className="mt-2 space-y-1">
            <div className="flex justify-between text-[11px] text-slate-500">
              <span>CPU: {cpuAllocPct}%</span>
              <span>RAM: {ramAllocPct}%</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
              <div className="h-full rounded-full bg-primary-500" style={{ width: `${Math.min(100, cpuAllocPct)}%` }} />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-surface p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            <span>Kết nối Proxmox API</span>
            <Wifi className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="mt-2 text-lg font-bold text-emerald-600 dark:text-emerald-400">
            {Object.values(connVersions).filter((v) => v.ok).length > 0 ? 'Đã xác minh API' : 'Sẵn sàng kiểm tra'}
          </p>
          <p className="mt-2 text-xs text-slate-500">Bấm Test kết nối hoặc cài mật khẩu Console trên từng node.</p>
        </div>
      </div>

      {/* Search & Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Lọc theo tên node hoặc API URL..."
            className="h-9 w-full rounded-lg border border-border bg-surface pl-9 pr-3 text-xs outline-none focus:ring-2 focus:ring-primary-500"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              ['ALL', `Tất cả (${totalNodes})`],
              ['ACTIVE', `Hoạt động (${activeNodes})`],
              ['MAINT', `Bảo trì (${maintNodes})`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={cn(
                'h-9 rounded-full px-3.5 text-xs font-semibold active:scale-95',
                filter === key
                  ? 'bg-primary-500 text-white'
                  : 'glass-hover border border-border bg-surface text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800',
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Nodes Table */}
      <div className="overflow-x-auto rounded-xl border border-border bg-surface">
        <table className="w-full min-w-[860px] text-left text-sm">
          <thead className="border-b border-border bg-app/50 text-[11px] uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-4 py-3">Tên Node &amp; Trạng thái</th>
              <th className="px-4 py-3">API URL &amp; Token ID</th>
              <th className="px-4 py-3">Storage Pool</th>
              <th className="px-4 py-3">Network Bridge</th>
              <th className="px-4 py-3">Tài nguyên (vCPU / RAM)</th>
              <th className="px-4 py-3 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {isLoading ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-xs text-slate-500">
                  Đang tải danh sách Node...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-xs text-slate-500">
                  Chưa có Node nào phù hợp.
                </td>
              </tr>
            ) : (
              filtered.map((n) => {
                const u = nodeUsage(n.id);
                const cpuPct = n.maxVcpu > 0 ? Math.round((u.vcpu / n.maxVcpu) * 100) : 0;
                const ramPct = n.maxRamMb > 0 ? Math.round((u.ramMb / n.maxRamMb) * 100) : 0;
                const ver = connVersions[n.id];

                return (
                  <tr key={n.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        <span className="font-bold">{n.name}</span>
                        <span
                          className={cn(
                            'rounded-full px-2 py-0.5 text-[10px] font-semibold',
                            n.active
                              ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                              : 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
                          )}
                        >
                          {n.active ? '● ONLINE' : 'BẢO TRÌ'}
                        </span>
                      </div>
                      {ver && (
                        <p
                          className={cn(
                            'mt-1 text-[11px] font-medium',
                            ver.ok ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500',
                          )}
                        >
                          {ver.text}
                        </p>
                      )}
                    </td>

                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-1.5">
                        <code className="max-w-[240px] truncate rounded bg-app px-2 py-0.5 font-mono text-xs">
                          {n.apiBaseUrl}
                        </code>
                        <button
                          type="button"
                          onClick={() => void handleCopy(n.id, n.apiBaseUrl)}
                          aria-label="Sao chép API URL"
                          className="glass-hover rounded-full rounded p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-90 transition-[background-color,box-shadow,transform] duration-200"
                        >
                          {copiedId === n.id ? (
                            <Check className="h-3.5 w-3.5 text-emerald-500" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                      <p className="mt-1 font-mono text-[11px] text-slate-500">{n.tokenId}</p>
                    </td>

                    <td className="px-4 py-3.5">
                      <span className="inline-flex items-center gap-1.5 font-mono text-xs font-medium">
                        <HardDrive className="h-3.5 w-3.5 text-slate-400" />
                        {n.defaultStorage}
                      </span>
                    </td>

                    <td className="px-4 py-3.5 text-xs">
                      <div className="flex items-center gap-1.5">
                        <span className="rounded bg-primary-50 px-1.5 py-0.5 text-[10px] font-semibold text-primary-600 dark:bg-primary-500/15 dark:text-primary-400">
                          Pub
                        </span>
                        <span className="font-mono">{n.publicBridge}</span>
                      </div>
                      <div className="mt-1 flex items-center gap-1.5">
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          NAT
                        </span>
                        <span className="font-mono text-slate-500">{n.natBridge || '—'}</span>
                      </div>
                    </td>

                    <td className="px-4 py-3.5 text-xs">
                      <div className="space-y-1">
                        <div className="flex justify-between gap-3">
                          <span className="text-slate-500">vCPU:</span>
                          <span className={cn('font-mono font-semibold', cpuPct > 85 && 'text-red-500')}>
                            {u.vcpu} / {n.maxVcpu} ({cpuPct}%)
                          </span>
                        </div>
                        <div className="flex justify-between gap-3">
                          <span className="text-slate-500">RAM:</span>
                          <span className={cn('font-mono font-semibold', ramPct > 85 && 'text-red-500')}>
                            {(u.ramMb / 1024).toFixed(1)} / {(n.maxRamMb / 1024).toFixed(0)} GB ({ramPct}%)
                          </span>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setConsoleModalNode(n);
                            setConsolePwInput('');
                          }}
                          className="glass-hover inline-flex h-8 items-center gap-1 rounded-full border border-border px-2.5 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition-[background-color,box-shadow,transform] duration-200"
                        >
                          <KeyRound className="h-3.5 w-3.5" /> Mật khẩu Console
                        </button>
                        <button
                          type="button"
                          disabled={testConn.isPending}
                          onClick={() => testConn.mutate(n.id)}
                          className="inline-flex h-8 items-center gap-1 rounded-full bg-primary-50 px-2.5 text-xs font-semibold text-primary-600 hover:bg-primary-500 hover:text-white dark:bg-primary-500/15 dark:text-primary-400 active:scale-95 transition-[background-color,box-shadow,transform] duration-200"
                        >
                          <Activity className="h-3.5 w-3.5" /> Test kết nối
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-app/40 px-4 py-2.5 text-[11px] text-slate-500">
          <span>
            Mẹo: Proxmox API Token cần quyền <code className="font-mono">VM.Allocate, VM.Clone, VM.Config.*, VM.PowerMgmt, VM.Console</code>.
          </span>
          <span>
            Hiển thị: {filtered.length}/{totalNodes} Nodes
          </span>
        </div>
      </div>

      {/* Create Node Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <div className="w-full max-w-2xl rounded-2xl border border-border bg-elevated shadow-2xl">
            <div className="flex items-center justify-between border-b border-border px-6 py-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-500 text-white">
                  <Network className="h-4 w-4" />
                </span>
                <h2 className="text-base font-bold">Thêm Node Proxmox mới</h2>
              </div>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                aria-label="Đóng"
                className="glass-hover rounded-full p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-90 transition-[background-color,box-shadow,transform] duration-200"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="grid gap-4 p-6 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold">Tên Node trên Proxmox</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="pve"
                  className="mt-1 h-9 w-full rounded-lg border border-border bg-app px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold">API Base URL</label>
                <input
                  required
                  value={apiBaseUrl}
                  onChange={(e) => setApiBaseUrl(e.target.value)}
                  placeholder="https://proxmox.fleeforezz.casa/api2/json"
                  className="mt-1 h-9 w-full rounded-lg border border-border bg-app px-3 font-mono text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold">Token ID</label>
                <input
                  required
                  value={tokenId}
                  onChange={(e) => setTokenId(e.target.value)}
                  placeholder="poxy-api@pve!backend"
                  className="mt-1 h-9 w-full rounded-lg border border-border bg-app px-3 font-mono text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold">Token Secret</label>
                <input
                  required
                  type="password"
                  value={tokenSecret}
                  onChange={(e) => setTokenSecret(e.target.value)}
                  placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
                  className="mt-1 h-9 w-full rounded-lg border border-border bg-app px-3 font-mono text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold">Mật khẩu Console (tùy chọn)</label>
                <input
                  type="password"
                  value={consolePassword}
                  onChange={(e) => setConsolePassword(e.target.value)}
                  placeholder="Mật khẩu user poxy-api@pve"
                  className="mt-1 h-9 w-full rounded-lg border border-border bg-app px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold">Storage mặc định</label>
                <input
                  required
                  value={defaultStorage}
                  onChange={(e) => setDefaultStorage(e.target.value)}
                  className="mt-1 h-9 w-full rounded-lg border border-border bg-app px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold">Public Bridge</label>
                <input
                  required
                  value={publicBridge}
                  onChange={(e) => setPublicBridge(e.target.value)}
                  className="mt-1 h-9 w-full rounded-lg border border-border bg-app px-3 font-mono text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold">NAT Bridge (tùy chọn)</label>
                <input
                  value={natBridge}
                  onChange={(e) => setNatBridge(e.target.value)}
                  className="mt-1 h-9 w-full rounded-lg border border-border bg-app px-3 font-mono text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold">Max vCPU</label>
                <input
                  type="number"
                  min={1}
                  value={maxVcpu}
                  onChange={(e) => setMaxVcpu(Number(e.target.value))}
                  className="mt-1 h-9 w-full rounded-lg border border-border bg-app px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold">Max RAM (MB)</label>
                <input
                  type="number"
                  min={512}
                  value={maxRamMb}
                  onChange={(e) => setMaxRamMb(Number(e.target.value))}
                  className="mt-1 h-9 w-full rounded-lg border border-border bg-app px-3 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 border-t border-border pt-4 sm:col-span-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="glass-hover h-9 rounded-full border border-border px-4 text-xs font-medium active:scale-95 transition-[background-color,box-shadow,transform] duration-200"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={createNode.isPending}
                  className="h-9 rounded-full bg-primary-500 px-5 text-xs font-semibold text-white hover:bg-primary-600 disabled:opacity-50 active:scale-95 transition-[background-color,box-shadow,transform] duration-200"
                >
                  {createNode.isPending ? 'Đang lưu...' : 'Lưu Node'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Console Password Modal */}
      {consoleModalNode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl border border-border bg-elevated p-6 shadow-xl">
            <h3 className="text-base font-bold">Mật khẩu Console cho {consoleModalNode.name}</h3>
            <p className="mt-1 text-xs text-slate-500">
              Nhập mật khẩu của user Proxmox{' '}
              <code className="font-mono text-primary-500">{consoleModalNode.tokenId.split('!')[0]}</code> để mở Serial
              Terminal (termproxy).
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (consolePwInput.trim()) {
                  setConsolePw.mutate({ id: consoleModalNode.id, pw: consolePwInput.trim() });
                }
              }}
              className="mt-4 space-y-4"
            >
              <input
                required
                type="password"
                autoFocus
                value={consolePwInput}
                onChange={(e) => setConsolePwInput(e.target.value)}
                placeholder="Nhập mật khẩu user Proxmox..."
                className="h-10 w-full rounded-lg border border-border bg-app px-3 text-sm outline-none focus:ring-2 focus:ring-primary-500"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setConsoleModalNode(null)}
                  className="glass-hover h-9 rounded-full border border-border px-4 text-xs font-medium active:scale-95 transition-[background-color,box-shadow,transform] duration-200"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={setConsolePw.isPending}
                  className="h-9 rounded-full bg-primary-500 px-4 text-xs font-semibold text-white hover:bg-primary-600 disabled:opacity-50 active:scale-95 transition-[background-color,box-shadow,transform] duration-200"
                >
                  {setConsolePw.isPending ? 'Đang lưu...' : 'Lưu mật khẩu'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
