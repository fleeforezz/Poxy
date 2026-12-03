import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Cpu,
  HardDrive,
  KeyRound,
  Layers,
  Network,
  Radio,
  RefreshCw,
  Search,
  Server,
  ShieldAlert,
  X,
} from 'lucide-react';
import { adminApi } from '@/api/admin';
import { extractErrorMessage } from '@/api/client';
import type { PlanEntity } from '@/api/types';
import { CopyField } from '@/components/shared/CopyField';
import { EmptyState } from '@/components/shared/EmptyState';
import { ChartSkeleton } from '@/components/shared/Skeleton';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { useAuthStore } from '@/stores/auth.store';
import { useUiStore } from '@/stores/ui.store';
import { cn, formatDateTime } from '@/lib/format';

interface NodeTelemetry {
  connected: boolean;
  pveVersion: string | null;
  cpuPercent: number;
  ioWaitPercent: number;
  cpus: number;
  memUsedBytes: number;
  memTotalBytes: number;
  rootfsUsedBytes: number;
  rootfsTotalBytes: number;
  uptimeSeconds: number;
  loadAvg1: number;
  loadAvg5: number;
  loadAvg15: number;
  error: string | null;
}

interface TelemetryPoint {
  time: string;
  cpu: number;
  ioWait: number;
  ramGb: number;
}

function formatUptime(sec: number) {
  if (!sec || sec <= 0) return '—';
  const d = Math.floor(sec / 86400);
  const h = Math.floor((sec % 86400) / 3600);
  const m = Math.floor((sec % 3600) / 60);
  return d > 0 ? `${d} ngày ${h} giờ ${m} phút` : `${h} giờ ${m} phút`;
}

function MiniAreaChart({
  labels,
  primary,
  secondary,
  primaryColor,
  secondaryColor,
  maxValue,
}: {
  labels: string[];
  primary: number[];
  secondary?: number[];
  primaryColor: string;
  secondaryColor?: string;
  maxValue: number;
}) {
  const width = 420;
  const height = 150;
  const padX = 8;
  const padY = 12;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;
  const safeMax = Math.max(1, maxValue);

  const toPoints = (vals: number[]) =>
    vals.map((v, i) => {
      const x = padX + (vals.length > 1 ? (i / (vals.length - 1)) * innerW : innerW / 2);
      const y = padY + innerH - (Math.min(safeMax, Math.max(0, v)) / safeMax) * innerH;
      return { x, y };
    });

  const pts = toPoints(primary);
  const linePath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const areaPath = `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${(padY + innerH).toFixed(1)} L ${pts[0].x.toFixed(1)} ${(padY + innerH).toFixed(1)} Z`;
  const secPts = secondary ? toPoints(secondary) : null;
  const secPath = secPts
    ? secPts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ')
    : null;
  const gradId = `grad-${primaryColor.replace('#', '')}-${Math.round(maxValue)}`;

  return (
    <div className="space-y-2">
      <svg viewBox={`0 0 ${width} ${height}`} className="h-40 w-full overflow-visible">
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={primaryColor} stopOpacity={0.32} />
            <stop offset="100%" stopColor={primaryColor} stopOpacity={0.02} />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75].map((r) => (
          <line
            key={r}
            x1={padX}
            y1={padY + innerH * r}
            x2={width - padX}
            y2={padY + innerH * r}
            stroke="currentColor"
            strokeOpacity={0.08}
            strokeDasharray="3 3"
          />
        ))}
        <path d={areaPath} fill={`url(#${gradId})`} />
        <path d={linePath} fill="none" stroke={primaryColor} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
        {secPath && secondaryColor && (
          <path d={secPath} fill="none" stroke={secondaryColor} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
        )}
        {pts.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r={2.8} fill={primaryColor} />
        ))}
      </svg>
      <div className="flex justify-between px-1 font-mono text-[10px] text-slate-400">
        {labels.map((l) => (
          <span key={l}>{l}</span>
        ))}
      </div>
    </div>
  );
}

export function AdminNodeDetailPage() {
  const { id } = useParams<{ id: string }>();
  const qc = useQueryClient();
  const pushToast = useUiStore((s) => s.pushToast);
  const accessToken = useAuthStore((s) => s.accessToken);

  const [vmSearch, setVmSearch] = useState('');
  const [vmStatusFilter, setVmStatusFilter] = useState<string>('ALL');
  const [consoleModalOpen, setConsoleModalOpen] = useState(false);
  const [consolePw, setConsolePw] = useState('');
  const [connResult, setConnResult] = useState<{ ok: boolean; text: string } | null>(null);
  const [wsState, setWsState] = useState<'connecting' | 'connected' | 'disconnected'>('connecting');
  const [liveTelemetry, setLiveTelemetry] = useState<NodeTelemetry | null>(null);
  const [telemetryHistory, setTelemetryHistory] = useState<TelemetryPoint[]>([]);

  const nodesQuery = useQuery({ queryKey: ['admin', 'nodes'], queryFn: adminApi.listNodes, refetchInterval: 15_000 });
  const vpsQuery = useQuery({ queryKey: ['admin', 'vps'], queryFn: adminApi.listVps, refetchInterval: 10_000 });
  const plansQuery = useQuery({ queryKey: ['admin', 'plans'], queryFn: adminApi.listPlans });
  const ipsQuery = useQuery({ queryKey: ['admin', 'ip-pools'], queryFn: () => adminApi.listIps(), refetchInterval: 15_000 });
  const jobsQuery = useQuery({ queryKey: ['admin', 'jobs'], queryFn: adminApi.listJobs, refetchInterval: 10_000 });

  useEffect(() => {
    if (!id || !accessToken) return;
    let disposed = false;
    let ws: WebSocket | null = null;
    let reconnectTimer: number | null = null;

    const apiBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';
    const wsBase = apiBase
      .replace(/^https:\/\//, 'wss://')
      .replace(/^http:\/\//, 'ws://')
      .replace(/\/+$/, '');
    const url = `${wsBase}/ws/admin/nodes?nodeId=${encodeURIComponent(id)}&token=${encodeURIComponent(accessToken)}`;

    const connect = () => {
      if (disposed) return;
      setWsState('connecting');
      ws = new WebSocket(url);

      ws.onopen = () => {
        if (!disposed) setWsState('connected');
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(String(event.data)) as {
            type?: string;
            timestamp?: string;
            telemetry?: NodeTelemetry;
          };
          if (msg.type === 'NODE_TELEMETRY' && msg.telemetry) {
            const t = msg.telemetry;
            setLiveTelemetry(t);
            const label = new Date(msg.timestamp ?? Date.now()).toLocaleTimeString('vi-VN', {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
            });
            setTelemetryHistory((prev) => [
              ...prev.slice(-19),
              {
                time: label,
                cpu: Math.round(t.cpuPercent * 10) / 10,
                ioWait: Math.round(t.ioWaitPercent * 10) / 10,
                ramGb: Number((t.memUsedBytes / 1024 / 1024 / 1024).toFixed(1)),
              },
            ]);
          }
        } catch {
          // ignore malformed frames
        }
      };

      ws.onclose = () => {
        if (disposed) return;
        setWsState('disconnected');
        reconnectTimer = window.setTimeout(connect, 3000);
      };

      ws.onerror = () => {
        ws?.close();
      };
    };

    connect();
    return () => {
      disposed = true;
      if (reconnectTimer !== null) window.clearTimeout(reconnectTimer);
      ws?.close();
    };
  }, [id, accessToken]);

  const node = useMemo(
    () => (nodesQuery.data ?? []).find((n) => n.id === id) ?? null,
    [nodesQuery.data, id],
  );

  const healthQuery = useQuery({
    queryKey: ['admin', 'node-health', id],
    queryFn: () => adminApi.testNode(id!),
    enabled: Boolean(id && node?.active),
    refetchInterval: 10_000,
    refetchIntervalInBackground: false,
    retry: false,
  });

  const testConn = useMutation({
    mutationFn: () => adminApi.testNode(id!),
    onSuccess: (res) => {
      qc.setQueryData(['admin', 'node-health', id], res);
      if (res.ok) {
        setConnResult({ ok: true, text: `Proxmox VE ${res.version ?? ''}`.trim() });
        pushToast('success', `Kết nối Node thành công (${res.version ?? 'OK'})`);
      } else {
        setConnResult({ ok: false, text: res.error || 'Lỗi kết nối' });
        pushToast('error', `Lỗi kết nối: ${res.error}`);
      }
    },
    onError: (err) => {
      const msg = extractErrorMessage(err);
      setConnResult({ ok: false, text: msg });
      pushToast('error', msg);
    },
  });

  const updateConsolePw = useMutation({
    mutationFn: () => adminApi.setNodeConsolePassword(id!, consolePw),
    onSuccess: () => {
      pushToast('success', 'Đã cập nhật mật khẩu Console cho Node');
      setConsoleModalOpen(false);
      setConsolePw('');
    },
    onError: (err) => pushToast('error', extractErrorMessage(err)),
  });

  const suspendVps = useMutation({
    mutationFn: (vpsId: string) => adminApi.suspendVps(vpsId),
    onSuccess: () => {
      pushToast('success', 'Đã tạm khóa VPS');
      void qc.invalidateQueries({ queryKey: ['admin', 'vps'] });
    },
    onError: (err) => pushToast('error', extractErrorMessage(err)),
  });

  const handleRefreshAll = () => {
    void Promise.all([
      nodesQuery.refetch(),
      vpsQuery.refetch(),
      plansQuery.refetch(),
      ipsQuery.refetch(),
      jobsQuery.refetch(),
    ]);
  };

  const planMap = useMemo(
    () => new Map<string, PlanEntity>((plansQuery.data ?? []).map((p) => [p.id, p])),
    [plansQuery.data],
  );

  const nodeVpsList = useMemo(
    () => (vpsQuery.data ?? []).filter((v) => String(v.nodeId) === id),
    [vpsQuery.data, id],
  );

  const nodeIps = useMemo(
    () => (ipsQuery.data ?? []).filter((ip) => ip.nodeId === id),
    [ipsQuery.data, id],
  );

  const nodeVpsIds = useMemo(() => new Set(nodeVpsList.map((v) => String(v.id))), [nodeVpsList]);

  const nodeJobs = useMemo(() => {
    const all = jobsQuery.data ?? [];
    const matched = all.filter((j) => nodeVpsIds.has(j.vpsId));
    return (matched.length > 0 ? matched : all).slice(0, 6);
  }, [jobsQuery.data, nodeVpsIds]);

  const stats = useMemo(() => {
    let usedVcpu = 0;
    let usedRamMb = 0;
    let running = 0;
    let stopped = 0;
    let provisioning = 0;

    for (const v of nodeVpsList) {
      const st = String(v.status);
      if (st === 'TERMINATED') continue;
      if (st === 'RUNNING') running++;
      else if (st === 'STOPPED') stopped++;
      else if (st === 'PROVISIONING') provisioning++;

      const plan = planMap.get(String(v.planId));
      if (plan) {
        usedVcpu += plan.vcpu;
        usedRamMb += plan.ramMb;
      }
    }

    const totalIps = nodeIps.length;
    const freeIps = nodeIps.filter((i) => i.status === 'AVAILABLE').length;
    const usedIps = totalIps - freeIps;

    return { usedVcpu, usedRamMb, running, stopped, provisioning, totalIps, freeIps, usedIps };
  }, [nodeVpsList, nodeIps, planMap]);

  const filteredVps = useMemo(() => {
    const q = vmSearch.trim().toLowerCase();
    return nodeVpsList.filter((v) => {
      const st = String(v.status);
      if (vmStatusFilter !== 'ALL' && st !== vmStatusFilter) return false;
      if (!q) return true;
      return (
        String(v.hostname ?? '').toLowerCase().includes(q) ||
        String(v.vmid ?? '').includes(q) ||
        String(v.ipAddress ?? '').toLowerCase().includes(q)
      );
    });
  }, [nodeVpsList, vmSearch, vmStatusFilter]);

  if (nodesQuery.isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-24 animate-pulse rounded-2xl bg-surface" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <ChartSkeleton key={i} />
          ))}
        </div>
      </div>
    );
  }

  if (nodesQuery.isError) {
    return (
      <EmptyState
        icon={<ShieldAlert className="h-6 w-6 text-red-500" />}
        title="Không tải được thông tin Node Proxmox"
        description={extractErrorMessage(nodesQuery.error)}
        actionLabel="Thử lại"
        onAction={() => void nodesQuery.refetch()}
      />
    );
  }

  if (!node) {
    return (
      <EmptyState
        icon={<Server className="h-6 w-6" />}
        title="Không tìm thấy Node Proxmox"
        description="Node này không tồn tại hoặc đã bị xóa khỏi hệ thống."
        actionLabel="Quay lại danh sách Node"
        actionTo="/admin/nodes"
      />
    );
  }

  const allocCpuPct = node.maxVcpu > 0 ? Math.min(100, Math.round((stats.usedVcpu / node.maxVcpu) * 100)) : 0;
  const allocRamPct = node.maxRamMb > 0 ? Math.min(100, Math.round((stats.usedRamMb / node.maxRamMb) * 100)) : 0;
  const allocRamGb = Number((stats.usedRamMb / 1024).toFixed(1));
  const maxRamGb = Math.round(node.maxRamMb / 1024);

  const liveMemTotalGb = liveTelemetry && liveTelemetry.memTotalBytes > 0
    ? Number((liveTelemetry.memTotalBytes / 1024 / 1024 / 1024).toFixed(1))
    : maxRamGb;
  const liveMemUsedGb = liveTelemetry && liveTelemetry.memTotalBytes > 0
    ? Number((liveTelemetry.memUsedBytes / 1024 / 1024 / 1024).toFixed(1))
    : allocRamGb;

  const cpuPct = liveTelemetry?.connected ? Math.min(100, Math.round(liveTelemetry.cpuPercent * 10) / 10) : allocCpuPct;
  const ramPct =
    liveTelemetry?.connected && liveTelemetry.memTotalBytes > 0
      ? Math.min(100, Math.round((liveTelemetry.memUsedBytes / liveTelemetry.memTotalBytes) * 1000) / 10)
      : allocRamPct;
  const usedRamGb = liveMemUsedGb;
  const effectiveMaxRamGb = liveMemTotalGb;
  const ipPct = stats.totalIps > 0 ? Math.round((stats.usedIps / stats.totalIps) * 100) : 0;
  const useLiveChart = telemetryHistory.length >= 2;
  const rootfsUsedGb = liveTelemetry && liveTelemetry.rootfsTotalBytes > 0
    ? Number((liveTelemetry.rootfsUsedBytes / 1024 / 1024 / 1024).toFixed(1))
    : 0;
  const rootfsTotalGb = liveTelemetry && liveTelemetry.rootfsTotalBytes > 0
    ? Number((liveTelemetry.rootfsTotalBytes / 1024 / 1024 / 1024).toFixed(1))
    : 0;
  const rootfsPct = rootfsTotalGb > 0 ? Math.min(100, Math.round((rootfsUsedGb / rootfsTotalGb) * 100)) : 0;
  const isFetching = nodesQuery.isFetching || vpsQuery.isFetching;

  const isConnectedNow = liveTelemetry ? liveTelemetry.connected : Boolean(healthQuery.data?.ok);
  const activeVersion = liveTelemetry?.pveVersion ?? healthQuery.data?.version;
  const activeConnError = liveTelemetry?.error ?? healthQuery.data?.error;

  return (
    <div className="space-y-6">
      {/* Top Breadcrumb + Header */}
      <div className="rounded-2xl border border-border bg-surface p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <div className="flex flex-wrap items-center gap-1.5">
            <Link to="/admin" className="hover:text-primary-500">
              Kiro Admin
            </Link>
            <span>/</span>
            <Link to="/admin/nodes" className="hover:text-primary-500">
              Node Proxmox
            </Link>
            <span>/</span>
            <span className="font-mono font-semibold text-slate-700 dark:text-slate-200">{node.name}</span>
          </div>
          <Link
            to="/admin/nodes"
            className="glass-hover inline-flex h-8 items-center gap-1 rounded-full border border-border px-3 text-xs font-semibold text-slate-600 transition-[background-color,transform] duration-200 active:scale-95 dark:text-slate-300"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Quay lại danh sách
          </Link>
        </div>

        <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-primary-500/15 text-primary-500">
                <Server className="h-5 w-5" />
              </span>
              <h1 className="playfair-display text-3xl tracking-tight text-slate-900 dark:text-white">{node.name}</h1>
              {!node.active ? (
                <span
                  title="Node đang bảo trì"
                  aria-label="Node đang bảo trì"
                  className="inline-flex h-3 w-3 rounded-full bg-amber-500 ring-4 ring-amber-500/20"
                />
              ) : !liveTelemetry && healthQuery.isLoading ? (
                <span
                  title="Đang kiểm tra kết nối..."
                  aria-label="Đang kiểm tra kết nối"
                  className="inline-flex h-3 w-3 animate-pulse rounded-full bg-amber-400 ring-4 ring-amber-400/20"
                />
              ) : !isConnectedNow ? (
                <span
                  title={`Mất kết nối Proxmox API${activeConnError ? `: ${activeConnError}` : ''}`}
                  aria-label="Mất kết nối"
                  className="inline-flex h-3 w-3 rounded-full bg-red-500 ring-4 ring-red-500/20"
                />
              ) : (
                <span
                  title={`Đang kết nối thời gian thực (${activeVersion ?? 'Proxmox VE'})`}
                  aria-label="Đang kết nối"
                  className="relative inline-flex h-3 w-3"
                >
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex h-3 w-3 rounded-full bg-emerald-500 ring-2 ring-emerald-500/25" />
                </span>
              )}
              <span
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
                  wsState === 'connected'
                    ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                    : wsState === 'connecting'
                      ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                      : 'bg-red-500/10 text-red-500',
                )}
              >
                <Radio className={cn('h-3 w-3', wsState === 'connected' && 'animate-pulse')} />
                {wsState === 'connected'
                  ? 'Live WS'
                  : wsState === 'connecting'
                    ? 'Đang kết nối WS...'
                    : 'Mất kết nối WS'}
              </span>
              {(connResult || activeVersion) && (
                <span
                  className={cn(
                    'rounded-full px-2.5 py-0.5 text-xs font-semibold',
                    (connResult ? connResult.ok : isConnectedNow)
                      ? 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-400'
                      : 'bg-red-500/15 text-red-500',
                  )}
                >
                  {connResult ? connResult.text : `Proxmox VE ${activeVersion}`}
                </span>
              )}
            </div>
            <p className="mt-2 font-mono text-xs text-slate-500">
              {node.apiBaseUrl} · Storage: <strong className="text-slate-700 dark:text-slate-200">{node.defaultStorage}</strong> ·
              Public: <strong className="text-slate-700 dark:text-slate-200">{node.publicBridge}</strong>
              {node.natBridge ? ` · NAT: ${node.natBridge}` : ''}
              {liveTelemetry?.connected ? ` · Uptime: ${formatUptime(liveTelemetry.uptimeSeconds)}` : ''}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleRefreshAll}
              className="glass-hover inline-flex h-9 items-center gap-1.5 rounded-full border border-slate-200/70 bg-white/60 px-3.5 text-xs font-semibold backdrop-blur-sm transition-[background-color,box-shadow,transform] duration-200 active:scale-95 dark:border-white/10 dark:bg-white/[0.06]"
            >
              <RefreshCw className={cn('h-3.5 w-3.5', isFetching && 'animate-spin')} /> Làm mới
            </button>
            <button
              type="button"
              onClick={() => {
                setConsolePw('');
                setConsoleModalOpen(true);
              }}
              className="glass-hover inline-flex h-9 items-center gap-1.5 rounded-full border border-slate-200/70 bg-white/60 px-3.5 text-xs font-semibold backdrop-blur-sm transition-[background-color,box-shadow,transform] duration-200 active:scale-95 dark:border-white/10 dark:bg-white/[0.06]"
            >
              <KeyRound className="h-3.5 w-3.5" /> Mật khẩu Console
            </button>
            <button
              type="button"
              disabled={testConn.isPending}
              onClick={() => testConn.mutate()}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary-500 px-4 text-xs font-semibold text-white shadow-sm shadow-primary-500/25 transition-[background-color,box-shadow,transform] duration-200 hover:bg-primary-600 active:scale-95 disabled:opacity-50 dark:bg-white dark:text-[#0B0E0F] dark:hover:bg-slate-200"
            >
              <Activity className="h-3.5 w-3.5" />
              {testConn.isPending ? 'Đang kiểm tra...' : 'Test kết nối API'}
            </button>
          </div>
        </div>
      </div>

      {/* Row 1: 4 KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-border bg-surface p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="flex items-center gap-1.5 font-medium">
              <Cpu className="h-4 w-4 text-primary-500" /> CPU CẤP PHÁT
            </span>
            <span className="rounded-full bg-primary-500/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-primary-600 dark:text-primary-400">
              {node.maxVcpu} vCPU
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold">{cpuPct}%</p>
          <p className="mt-0.5 text-xs text-slate-500">
            {liveTelemetry?.connected
              ? `Load: ${liveTelemetry.loadAvg1} / ${liveTelemetry.loadAvg5} / ${liveTelemetry.loadAvg15} · Cấp ${stats.usedVcpu}/${node.maxVcpu} vCPU`
              : `Đã dùng ${stats.usedVcpu} / ${node.maxVcpu} vCPU`}
          </p>
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-app">
            <div
              className={cn('h-full rounded-full transition-all', cpuPct > 85 ? 'bg-red-500' : 'bg-primary-500')}
              style={{ width: `${cpuPct}%` }}
            />
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="flex items-center gap-1.5 font-medium">
              <Layers className="h-4 w-4 text-cyan-500" /> BỘ NHỚ RAM
            </span>
            <span className="rounded-full bg-cyan-500/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-cyan-600 dark:text-cyan-400">
              {maxRamGb} GB
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold">{ramPct}%</p>
          <p className="mt-0.5 text-xs text-slate-500">
            {liveTelemetry?.connected
              ? `Đang dùng ${usedRamGb} / ${effectiveMaxRamGb} GB`
              : `Đã cấp ${usedRamGb} GB / ${maxRamGb} GB`}
          </p>
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-app">
            <div
              className={cn('h-full rounded-full transition-all', ramPct > 85 ? 'bg-red-500' : 'bg-cyan-500')}
              style={{ width: `${ramPct}%` }}
            />
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="flex items-center gap-1.5 font-medium">
              <Network className="h-4 w-4 text-amber-500" /> POOL IP TRÊN NODE
            </span>
            <span className="rounded-full bg-amber-500/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-amber-600 dark:text-amber-400">
              {stats.totalIps} IP
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold">{ipPct}%</p>
          <p className="mt-0.5 text-xs text-slate-500">
            Đã gán {stats.usedIps} · Còn trống {stats.freeIps} IP
          </p>
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-app">
            <div className="h-full rounded-full bg-amber-500 transition-all" style={{ width: `${ipPct}%` }} />
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="flex items-center gap-1.5 font-medium">
              <Server className="h-4 w-4 text-emerald-500" /> MÁY ẢO TRÊN NODE
            </span>
            <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
              {nodeVpsList.length} VPS
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold">{stats.running}</p>
          <p className="mt-0.5 text-xs text-slate-500">
            Đang chạy · {stats.provisioning} đang tạo · {stats.stopped} đã tắt
          </p>
          <div className="mt-3 flex items-center gap-1.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="h-3.5 w-3.5" /> Storage: {node.defaultStorage}
          </div>
        </div>
      </div>

      {/* Row 2: Live WebSocket Monitoring Section */}
      <div className="rounded-2xl border border-border bg-surface p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-base font-semibold">
              <Activity className="h-4 w-4 text-primary-500" /> Giám sát Tài nguyên Node (Live WebSocket)
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Dữ liệu CPU, IO Delay, RAM và Rootfs được đẩy trực tiếp từ Proxmox API mỗi 2 giây.
            </p>
          </div>
          {rootfsTotalGb > 0 && (
            <div className="rounded-full border border-border bg-app px-3.5 py-1.5 text-xs">
              <span className="text-slate-500">Rootfs ({node.defaultStorage}): </span>
              <span className="font-mono font-semibold">
                {rootfsUsedGb} / {rootfsTotalGb} GB ({rootfsPct}%)
              </span>
            </div>
          )}
        </div>

        {!useLiveChart ? (
          <div className="mt-5 flex h-44 flex-col items-center justify-center rounded-xl border border-dashed border-border bg-app/40 text-center text-xs text-slate-500">
            <Radio className="mb-2 h-5 w-5 animate-pulse text-primary-500" />
            <p className="font-medium">Đang thu thập dữ liệu thời gian thực từ WebSocket Proxmox...</p>
            <p className="mt-1 text-[11px] text-slate-400">
              Biểu đồ sẽ hiển thị ngay sau khi nhận đủ 2 mẫu telemetry liên tiếp.
            </p>
          </div>
        ) : (
          <div className="mt-5 grid gap-5 lg:grid-cols-2">
            <div className="rounded-xl border border-border bg-app/50 p-4">
              <div className="mb-3 flex items-center justify-between text-xs">
                <span className="font-semibold">
                  Tải CPU &amp; IO Delay (%) <span className="ml-1 text-[10px] text-emerald-500">● Live</span>
                </span>
                <span className="font-mono text-primary-500">Hiện tại: {cpuPct}%</span>
              </div>
              <MiniAreaChart
                labels={telemetryHistory.map((s) => s.time)}
                primary={telemetryHistory.map((s) => s.cpu)}
                secondary={telemetryHistory.map((s) => s.ioWait)}
                primaryColor="#A16207"
                secondaryColor="#D4A017"
                maxValue={100}
              />
            </div>

            <div className="rounded-xl border border-border bg-app/50 p-4">
              <div className="mb-3 flex items-center justify-between text-xs">
                <span className="font-semibold">
                  Bộ nhớ RAM sử dụng (GB) <span className="ml-1 text-[10px] text-emerald-500">● Live</span>
                </span>
                <span className="font-mono text-cyan-500">
                  {usedRamGb} / {effectiveMaxRamGb} GB
                </span>
              </div>
              <MiniAreaChart
                labels={telemetryHistory.map((s) => s.time)}
                primary={telemetryHistory.map((s) => s.ramGb)}
                primaryColor="#D4A017"
                maxValue={Math.max(1, effectiveMaxRamGb)}
              />
            </div>
          </div>
        )}
      </div>

      {/* Row 3: Hardware / Storage / Network Info Cards */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-3 rounded-2xl border border-border bg-surface p-5">
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            <Cpu className="h-4 w-4 text-primary-500" /> Kết nối Proxmox API
          </h3>
          <CopyField label="API Endpoint" value={node.apiBaseUrl} />
          <CopyField label="Token ID" value={node.tokenId} />
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Node UUID</span>
            <code className="font-mono">{node.id.slice(0, 8)}…</code>
          </div>
        </div>

        <div className="space-y-3 rounded-2xl border border-border bg-surface p-5">
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            <HardDrive className="h-4 w-4 text-amber-500" /> Cấu hình Storage &amp; Giới hạn
          </h3>
          <dl className="space-y-2.5 text-xs">
            <div className="flex justify-between">
              <dt className="text-slate-500">Default Storage Pool</dt>
              <dd className="font-mono font-semibold">{node.defaultStorage}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Giới hạn vCPU tối đa</dt>
              <dd className="font-mono font-semibold">{node.maxVcpu} cores</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">vCPU khả dụng</dt>
              <dd className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                {Math.max(0, node.maxVcpu - stats.usedVcpu)} cores
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">RAM tối đa</dt>
              <dd className="font-mono font-semibold">{maxRamGb} GB</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">RAM còn trống</dt>
              <dd className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                {Math.max(0, Number((maxRamGb - usedRamGb).toFixed(1)))} GB
              </dd>
            </div>
          </dl>
        </div>

        <div className="space-y-3 rounded-2xl border border-border bg-surface p-5">
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            <Network className="h-4 w-4 text-cyan-500" /> Mạng &amp; Virtual Bridges
          </h3>
          <dl className="space-y-2.5 text-xs">
            <div className="flex justify-between">
              <dt className="text-slate-500">Public Bridge (KVM)</dt>
              <dd className="font-mono font-semibold">{node.publicBridge}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">NAT Bridge (NAT VPS)</dt>
              <dd className="font-mono font-semibold">{node.natBridge || 'Không cấu hình'}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Tổng IP trong Pool</dt>
              <dd className="font-mono font-semibold">{stats.totalIps} IP</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">IP sẵn sàng cấp</dt>
              <dd className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">{stats.freeIps} IP</dd>
            </div>
          </dl>
          <div className="pt-1">
            <Link
              to="/admin/ip-pools"
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary-500 hover:underline"
            >
              Quản lý Pool IP <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* Row 4: VPS List on this Node */}
      <div className="rounded-2xl border border-border bg-surface">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-4">
          <div>
            <h2 className="text-base font-semibold">Danh sách Máy ảo trên Node ({filteredVps.length})</h2>
            <p className="text-xs text-slate-500">Hiển thị các VPS đang được cấp phát trên {node.name}.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                value={vmSearch}
                onChange={(e) => setVmSearch(e.target.value)}
                placeholder="Tìm VMID, hostname, IP..."
                className="h-9 rounded-full border border-border bg-app pl-8 pr-3 text-xs outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>
            <select
              value={vmStatusFilter}
              onChange={(e) => setVmStatusFilter(e.target.value)}
              aria-label="Lọc trạng thái VPS"
              className="h-9 rounded-full border border-border bg-app px-3 text-xs outline-none focus:ring-2 focus:ring-primary-500"
            >
              <option value="ALL">Tất cả trạng thái</option>
              <option value="RUNNING">RUNNING</option>
              <option value="PROVISIONING">PROVISIONING</option>
              <option value="STOPPED">STOPPED</option>
              <option value="SUSPENDED">SUSPENDED</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="border-b border-border bg-app/50 text-[11px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">VMID</th>
                <th className="px-4 py-3">Hostname</th>
                <th className="px-4 py-3">Gói cấu hình</th>
                <th className="px-4 py-3">Địa chỉ IP</th>
                <th className="px-4 py-3">Trạng thái</th>
                <th className="px-4 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredVps.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-xs text-slate-500">
                    Chưa có máy ảo nào trên Node này.
                  </td>
                </tr>
              ) : (
                filteredVps.map((v) => {
                  const vid = String(v.id);
                  const plan = planMap.get(String(v.planId));
                  const st = String(v.status);
                  return (
                    <tr key={vid} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-primary-500">
                        {v.vmid ? String(v.vmid) : '—'}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold">{String(v.hostname ?? '—')}</p>
                        <p className="font-mono text-[11px] text-slate-500">{vid.slice(0, 8)}…</p>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        {plan ? (
                          <>
                            <p className="font-semibold">{plan.name}</p>
                            <p className="text-slate-500">
                              {plan.vcpu} vCPU · {(plan.ramMb / 1024).toFixed(0)} GB · {plan.diskGb} GB
                            </p>
                          </>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs">{v.ipAddress ? String(v.ipAddress) : 'Đang gán...'}</td>
                      <td className="px-4 py-3">
                        <StatusBadge status={st} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          <Link
                            to="/admin/vps"
                            className="glass-hover inline-flex h-8 items-center rounded-full border border-border px-3 text-xs font-semibold active:scale-95"
                          >
                            Quản lý
                          </Link>
                          {st === 'RUNNING' && (
                            <button
                              type="button"
                              disabled={suspendVps.isPending}
                              onClick={() => suspendVps.mutate(vid)}
                              className="inline-flex h-8 items-center rounded-full bg-red-500/10 px-3 text-xs font-semibold text-red-500 transition-[background-color,transform] duration-200 hover:bg-red-500/20 active:scale-95 disabled:opacity-50"
                            >
                              Tạm khóa
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Row 5: Node Provisioning Jobs / Events */}
      <div className="rounded-2xl border border-border bg-surface p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold">Nhật ký Tác vụ &amp; Sự kiện gần đây</h2>
          <Link to="/admin/jobs" className="inline-flex items-center gap-1 text-xs font-semibold text-primary-500 hover:underline">
            Xem toàn bộ Jobs <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mt-4 space-y-2">
          {nodeJobs.length === 0 ? (
            <p className="py-4 text-center text-xs text-slate-500">Chưa có tác vụ nào được ghi nhận.</p>
          ) : (
            nodeJobs.map((j) => (
              <div
                key={j.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-app/50 px-4 py-2.5 text-xs"
              >
                <div className="flex items-center gap-2.5">
                  <StatusBadge status={j.status} />
                  <span className="font-mono font-semibold">{j.action}</span>
                  <span className="text-slate-500">VPS {j.vpsId.slice(0, 8)}…</span>
                </div>
                <div className="flex items-center gap-3 text-slate-500">
                  {j.errorMessage && <span className="max-w-xs truncate text-red-500">{j.errorMessage}</span>}
                  <span>{formatDateTime(j.createdAt)}</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Modal: Console Password */}
      {consoleModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl border border-border bg-elevated p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold">Mật khẩu Console — {node.name}</h3>
              <button
                type="button"
                onClick={() => setConsoleModalOpen(false)}
                aria-label="Đóng modal"
                className="glass-hover grid size-8 place-items-center rounded-full text-slate-400 active:scale-90"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Dùng để xác thực phiên Serial Terminal WebSocket khi kết nối từ trình duyệt.
            </p>
            <form
              onSubmit={(e: FormEvent) => {
                e.preventDefault();
                if (!consolePw.trim()) return;
                updateConsolePw.mutate();
              }}
              className="mt-4 space-y-4"
            >
              <div>
                <label className="text-xs font-medium">Mật khẩu root/PAM mới</label>
                <input
                  type="password"
                  required
                  value={consolePw}
                  onChange={(e) => setConsolePw(e.target.value)}
                  className="mt-1 h-10 w-full rounded-lg border border-border bg-app px-3 text-sm outline-none focus:ring-2 focus:ring-primary-500"
                  placeholder="••••••••"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setConsoleModalOpen(false)}
                  className="glass-hover h-9 rounded-full border border-border px-4 text-xs font-semibold active:scale-95"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={updateConsolePw.isPending}
                  className="h-9 rounded-full bg-primary-500 px-5 text-xs font-semibold text-white hover:bg-primary-600 active:scale-95 disabled:opacity-50 dark:bg-white dark:text-[#0B0E0F] dark:hover:bg-slate-200"
                >
                  {updateConsolePw.isPending ? 'Đang lưu...' : 'Lưu mật khẩu'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
