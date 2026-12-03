import { useMemo, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Network,
  Plus,
  RefreshCw,
  Search,
  Server,
  Upload,
  X,
} from 'lucide-react';
import { adminApi } from '@/api/admin';
import { extractErrorMessage } from '@/api/client';
import type { IpStatus, IpType } from '@/api/types';
import { useUiStore } from '@/stores/ui.store';
import { cn, formatDateTime } from '@/lib/format';

const IPV4_RE = /^(\d{1,3}\.){3}\d{1,3}$/;
const RANGE_RE = /^(\d{1,3}\.\d{1,3}\.\d{1,3}\.)(\d{1,3})-(\d{1,3})$/;

function isValidIpv4(ip: string): boolean {
  if (!IPV4_RE.test(ip)) return false;
  return ip.split('.').every((part) => {
    const n = Number(part);
    return n >= 0 && n <= 255;
  });
}

function parseIpLines(raw: string): { valid: string[]; invalid: string[] } {
  const valid: string[] = [];
  const invalid: string[] = [];
  const seen = new Set<string>();

  for (const line of raw.split(/\r?\n/)) {
    const s = line.trim();
    if (!s) continue;

    const rangeMatch = RANGE_RE.exec(s);
    if (rangeMatch) {
      const prefix = rangeMatch[1];
      const start = Number(rangeMatch[2]);
      const end = Number(rangeMatch[3]);
      if (start <= end && end <= 255 && end - start <= 255 && isValidIpv4(`${prefix}${start}`)) {
        for (let i = start; i <= end; i++) {
          const ip = `${prefix}${i}`;
          if (!seen.has(ip)) {
            seen.add(ip);
            valid.push(ip);
          }
        }
        continue;
      }
    }

    if (isValidIpv4(s)) {
      if (!seen.has(s)) {
        seen.add(s);
        valid.push(s);
      }
    } else {
      invalid.push(s);
    }
  }

  return { valid, invalid };
}

export function AdminIpsPage() {
  const { data: ips, isLoading, isFetching } = useQuery({
    queryKey: ['admin', 'ips'],
    queryFn: () => adminApi.listIps(),
  });
  const { data: nodes } = useQuery({ queryKey: ['admin', 'nodes'], queryFn: adminApi.listNodes });
  const { data: vpsList } = useQuery({ queryKey: ['admin', 'vps'], queryFn: adminApi.listVps });

  const qc = useQueryClient();
  const pushToast = useUiStore((s) => s.pushToast);

  const [typeFilter, setTypeFilter] = useState<'ALL' | IpType>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | IpStatus>('ALL');
  const [nodeFilter, setNodeFilter] = useState<string>('ALL');
  const [search, setSearch] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Bulk Add Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [nodeId, setNodeId] = useState('');
  const [ipType, setIpType] = useState<IpType>('PUBLIC_V4');
  const [cidrPrefix, setCidrPrefix] = useState(24);
  const [gateway, setGateway] = useState('');
  const [ipsText, setIpsText] = useState('');

  const effectiveNodeId = nodeId || nodes?.[0]?.id || '';

  const addIps = useMutation({
    mutationFn: (validIps: string[]) =>
      adminApi.addIps({
        nodeId: effectiveNodeId,
        ipType,
        ips: validIps,
        cidrPrefix,
        gateway: gateway.trim(),
      }),
    onSuccess: (res) => {
      pushToast('success', `Đã nạp ${res.added} IP vào Pool (bỏ qua ${res.skipped} IP trùng)`);
      setModalOpen(false);
      setIpsText('');
      void qc.invalidateQueries({ queryKey: ['admin', 'ips'] });
      void qc.invalidateQueries({ queryKey: ['plans'] });
    },
    onError: (err) => pushToast('error', extractErrorMessage(err)),
  });

  const nodeNameMap = useMemo(
    () => new Map((nodes ?? []).map((n) => [n.id, n.name])),
    [nodes],
  );
  const vpsNameMap = useMemo(
    () => new Map((vpsList ?? []).map((v) => [String(v.id), String(v.hostname)])),
    [vpsList],
  );

  // Stats
  const pubIps = ips?.filter((i) => i.ipType === 'PUBLIC_V4') ?? [];
  const natIps = ips?.filter((i) => i.ipType === 'INTERNAL_NAT') ?? [];
  const pubAvail = pubIps.filter((i) => i.status === 'AVAILABLE').length;
  const pubRes = pubIps.filter((i) => i.status === 'RESERVED').length;
  const pubAss = pubIps.filter((i) => i.status === 'ASSIGNED').length;
  const pubUsedPct = pubIps.length > 0 ? Math.round(((pubRes + pubAss) / pubIps.length) * 100) : 0;

  const natAvail = natIps.filter((i) => i.status === 'AVAILABLE').length;
  const natRes = natIps.filter((i) => i.status === 'RESERVED').length;
  const natAss = natIps.filter((i) => i.status === 'ASSIGNED').length;
  const natUsedPct = natIps.length > 0 ? Math.round(((natRes + natAss) / natIps.length) * 100) : 0;

  const lowStock = pubAvail <= 3 || natAvail <= 3;

  const filtered =
    ips?.filter((ip) => {
      if (typeFilter !== 'ALL' && ip.ipType !== typeFilter) return false;
      if (statusFilter !== 'ALL' && ip.status !== statusFilter) return false;
      if (nodeFilter !== 'ALL' && ip.nodeId !== nodeFilter) return false;
      const q = search.trim().toLowerCase();
      if (!q) return true;
      const nodeName = (nodeNameMap.get(ip.nodeId) ?? '').toLowerCase();
      return (
        ip.ipAddress.toLowerCase().includes(q) ||
        ip.gateway.toLowerCase().includes(q) ||
        nodeName.includes(q)
      );
    }) ?? [];

  // Modal live parse
  const parsed = useMemo(() => parseIpLines(ipsText), [ipsText]);
  const existingOnNode = useMemo(
    () => new Set((ips ?? []).filter((i) => i.nodeId === effectiveNodeId).map((i) => i.ipAddress)),
    [ips, effectiveNodeId],
  );
  const newCount = parsed.valid.filter((ip) => !existingOnNode.has(ip)).length;
  const dupCount = parsed.valid.length - newCount;

  const handleCopy = async (id: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    pushToast('info', 'Đã sao chép IP');
    setTimeout(() => setCopiedId(null), 1500);
  };

  const exportCsv = () => {
    const rows = [
      ['ipAddress', 'cidrPrefix', 'gateway', 'ipType', 'status', 'node'].join(','),
      ...filtered.map((i) =>
        [i.ipAddress, i.cidrPrefix, i.gateway, i.ipType, i.status, nodeNameMap.get(i.nodeId) ?? i.nodeId].join(','),
      ),
    ].join('\n');
    const blob = new Blob([rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kiro-ip-pools-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleBulkSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (parsed.valid.length === 0) {
      pushToast('error', 'Chưa có địa chỉ IPv4 hợp lệ nào');
      return;
    }
    addIps.mutate(parsed.valid);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs text-slate-500">Kiro Admin / Quản lý Máy chủ &amp; IP / Pool IP</p>
          <div className="mt-1 flex flex-wrap items-center gap-3">
            <h1 className="playfair-display text-3xl tracking-tight text-slate-900 dark:text-white">
              Quản lý Pool IP &amp; Subnet
            </h1>
            <span className="rounded-full bg-primary-50 px-2.5 py-0.5 text-xs font-semibold text-primary-600 dark:bg-primary-500/15 dark:text-primary-400">
              Tổng: {ips?.length ?? 0} IP
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Phân bổ, cấp phát địa chỉ IPv4 công cộng (KVM) và dải IP nội bộ (NAT) cho các cụm máy chủ Proxmox.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void qc.invalidateQueries({ queryKey: ['admin', 'ips'] })}
            className="glass-hover inline-flex h-10 items-center gap-1.5 rounded-full border border-border bg-surface px-3 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition-[background-color,box-shadow,transform] duration-200"
          >
            <RefreshCw className={cn('h-3.5 w-3.5', isFetching && 'animate-spin')} /> Làm mới
          </button>
          <button
            type="button"
            onClick={exportCsv}
            className="glass-hover inline-flex h-10 items-center gap-1.5 rounded-full border border-border bg-surface px-3 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition-[background-color,box-shadow,transform] duration-200"
          >
            <Download className="h-3.5 w-3.5" /> Xuất CSV
          </button>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-primary-500 px-4 text-xs font-semibold text-white hover:bg-primary-600 active:scale-95 transition-[background-color,box-shadow,transform] duration-200 dark:bg-white dark:text-[#0B0E0F] dark:hover:bg-slate-200"
          >
            <Plus className="h-4 w-4" /> Thêm IP hàng loạt
          </button>
        </div>
      </div>

      {/* 3 Summary Cards */}
      <div className="grid gap-4 lg:grid-cols-3">
        {/* Public V4 */}
        <div className="rounded-xl border border-border bg-surface p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">PUBLIC_V4 (IPv4 Riêng)</span>
            <span className="rounded-full bg-primary-50 px-2 py-0.5 text-[11px] font-semibold text-primary-600 dark:bg-primary-500/15 dark:text-primary-400">
              {pubUsedPct}% đã dùng
            </span>
          </div>
          <p className="mt-2 text-3xl font-bold">
            {pubIps.length} <span className="text-xs font-normal text-slate-500">IPv4</span>
          </p>
          <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
            <div className="rounded-lg bg-emerald-500/10 p-2">
              <p className="font-bold text-emerald-600 dark:text-emerald-400">{pubAvail}</p>
              <p className="text-[10px] text-slate-500">Sẵn sàng</p>
            </div>
            <div className="rounded-lg bg-amber-500/10 p-2">
              <p className="font-bold text-amber-600 dark:text-amber-400">{pubRes}</p>
              <p className="text-[10px] text-slate-500">Giữ chỗ</p>
            </div>
            <div className="rounded-lg bg-app p-2">
              <p className="font-bold">{pubAss}</p>
              <p className="text-[10px] text-slate-500">Đã gán</p>
            </div>
          </div>
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
            <div className="h-full rounded-full bg-primary-500" style={{ width: `${pubUsedPct}%` }} />
          </div>
        </div>

        {/* Internal NAT */}
        <div className="rounded-xl border border-border bg-surface p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">INTERNAL_NAT (IP Nội bộ)</span>
            <span className="rounded-full bg-accent-400/15 px-2 py-0.5 text-[11px] font-semibold text-primary-600 dark:text-accent-400">
              {natUsedPct}% đã dùng
            </span>
          </div>
          <p className="mt-2 text-3xl font-bold">
            {natIps.length} <span className="text-xs font-normal text-slate-500">IP NAT</span>
          </p>
          <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
            <div className="rounded-lg bg-emerald-500/10 p-2">
              <p className="font-bold text-emerald-600 dark:text-emerald-400">{natAvail}</p>
              <p className="text-[10px] text-slate-500">Sẵn sàng</p>
            </div>
            <div className="rounded-lg bg-amber-500/10 p-2">
              <p className="font-bold text-amber-600 dark:text-amber-400">{natRes}</p>
              <p className="text-[10px] text-slate-500">Giữ chỗ</p>
            </div>
            <div className="rounded-lg bg-app p-2">
              <p className="font-bold">{natAss}</p>
              <p className="text-[10px] text-slate-500">Đã gán</p>
            </div>
          </div>
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
            <div className="h-full rounded-full bg-accent-400" style={{ width: `${natUsedPct}%` }} />
          </div>
        </div>

        {/* Alert / Inventory Status */}
        <div className="flex flex-col justify-between rounded-xl border border-border bg-surface p-5">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Tình trạng tồn kho IP</span>
              {lowStock ? (
                <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-600 dark:text-amber-400">
                  Cần bổ sung
                </span>
              ) : (
                <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                  Ổn định
                </span>
              )}
            </div>

            <div
              className={cn(
                'mt-3 rounded-xl border p-3.5 text-xs',
                lowStock
                  ? 'border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300'
                  : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300',
              )}
            >
              <div className="flex items-start gap-2">
                {lowStock ? (
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                ) : (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                )}
                <div>
                  <p className="font-semibold">
                    {lowStock ? 'Sắp hết IP trống để cấp phát!' : 'Kho IP sẵn sàng cấp đơn mới'}
                  </p>
                  <p className="mt-1 opacity-90">
                    Public còn {pubAvail} IP · NAT còn {natAvail} IP. Đơn hàng mới sẽ khóa IP tạm trong 15 phút.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="mt-3 text-left text-xs font-semibold text-primary-500 hover:underline"
          >
            + Nạp thêm dải IP ngay →
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-64">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm IP, Gateway, Node..."
              className="h-9 w-full rounded-lg border border-border bg-surface pl-9 pr-3 text-xs outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'ALL' | IpStatus)}
            className="h-9 rounded-lg border border-border bg-surface px-2.5 text-xs outline-none"
          >
            <option value="ALL">Tất cả trạng thái</option>
            <option value="AVAILABLE">AVAILABLE (Sẵn sàng)</option>
            <option value="RESERVED">RESERVED (Đang giữ)</option>
            <option value="ASSIGNED">ASSIGNED (Đã gán)</option>
          </select>

          <select
            value={nodeFilter}
            onChange={(e) => setNodeFilter(e.target.value)}
            className="h-9 rounded-lg border border-border bg-surface px-2.5 text-xs outline-none"
          >
            <option value="ALL">Tất cả Node</option>
            {nodes?.map((n) => (
              <option key={n.id} value={n.id}>
                {n.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex gap-1.5">
          {(
            [
              ['ALL', `Tất cả (${ips?.length ?? 0})`],
              ['PUBLIC_V4', `PUBLIC_V4 (${pubIps.length})`],
              ['INTERNAL_NAT', `INTERNAL_NAT (${natIps.length})`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTypeFilter(key)}
              className={cn(
                'h-9 rounded-full px-3 text-xs font-semibold active:scale-95',
                typeFilter === key
                  ? 'bg-primary-500 text-white'
                  : 'glass-hover border border-border bg-surface text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800',
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* IP Table */}
      <div className="overflow-x-auto rounded-xl border border-border bg-surface">
        <table className="w-full min-w-[780px] text-left text-sm">
          <thead className="border-b border-border bg-app/50 text-[11px] uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-4 py-3">Địa chỉ IP</th>
              <th className="px-4 py-3">Loại IP</th>
              <th className="px-4 py-3">Node Proxmox</th>
              <th className="px-4 py-3">CIDR / Gateway</th>
              <th className="px-4 py-3">Trạng thái</th>
              <th className="px-4 py-3">VPS / Giữ chỗ</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {isLoading ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-xs text-slate-500">
                  Đang tải danh sách IP...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-xs text-slate-500">
                  Không tìm thấy IP nào phù hợp.
                </td>
              </tr>
            ) : (
              filtered.map((ip) => (
                <tr key={ip.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      <code className="font-mono text-xs font-semibold">{ip.ipAddress}</code>
                      <button
                        type="button"
                        onClick={() => void handleCopy(ip.id, ip.ipAddress)}
                        aria-label="Sao chép IP"
                        className="glass-hover rounded-full p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-90 transition-[background-color,box-shadow,transform] duration-200"
                      >
                        {copiedId === ip.id ? (
                          <Check className="h-3 w-3 text-emerald-500" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                      </button>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={cn(
                        'rounded px-2 py-0.5 font-mono text-[11px] font-semibold',
                        ip.ipType === 'PUBLIC_V4'
                          ? 'bg-primary-50 text-primary-600 dark:bg-primary-500/15 dark:text-primary-400'
                          : 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
                      )}
                    >
                      {ip.ipType}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      <Server className="h-3.5 w-3.5 text-slate-400" />
                      {nodeNameMap.get(ip.nodeId) ?? ip.nodeId.slice(0, 8)}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-600 dark:text-slate-300">
                    /{ip.cidrPrefix} · GW {ip.gateway}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={cn(
                        'inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
                        ip.status === 'AVAILABLE' && 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
                        ip.status === 'RESERVED' && 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
                        ip.status === 'ASSIGNED' && 'bg-primary-50 text-primary-600 dark:bg-primary-500/15 dark:text-primary-400',
                      )}
                    >
                      {ip.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500">
                    {ip.vpsId ? (
                      <span className="font-mono font-medium text-slate-800 dark:text-slate-200">
                        {vpsNameMap.get(ip.vpsId) ?? ip.vpsId.slice(0, 8)}
                      </span>
                    ) : ip.reservedUntil ? (
                      <span>Giữ đến {formatDateTime(ip.reservedUntil)}</span>
                    ) : (
                      'Sẵn sàng cấp phát'
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        <div className="border-t border-border bg-app/40 px-4 py-2.5 text-[11px] text-slate-500">
          Hiển thị {filtered.length} / {ips?.length ?? 0} địa chỉ IP
        </div>
      </div>

      {/* Bulk Add IP Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <div className="w-full max-w-2xl rounded-2xl border border-border bg-elevated shadow-2xl">
            <div className="flex items-start justify-between border-b border-border px-6 py-4">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-500 text-white">
                  <Network className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="text-base font-bold">Thêm IP hàng loạt vào Pool</h2>
                  <p className="text-xs text-slate-500">
                    Nhập danh sách IP hoặc dải rút gọn (vd <code className="font-mono">103.179.188.45-50</code>) để kiểm
                    tra định dạng và trùng lặp.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Đóng"
                className="glass-hover rounded-full p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-90 transition-[background-color,box-shadow,transform] duration-200"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleBulkSubmit} className="space-y-4 p-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold">Cụm Node Proxmox đích</label>
                  <select
                    value={effectiveNodeId}
                    onChange={(e) => setNodeId(e.target.value)}
                    className="mt-1 h-9 w-full rounded-lg border border-border bg-app px-2.5 text-sm"
                  >
                    {nodes?.map((n) => (
                      <option key={n.id} value={n.id}>
                        {n.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold">Loại IP cấp phát</label>
                  <div className="mt-1 grid grid-cols-2 gap-2">
                    {(
                      [
                        ['PUBLIC_V4', 'PUBLIC_V4 (IP riêng)'],
                        ['INTERNAL_NAT', 'INTERNAL_NAT'],
                      ] as const
                    ).map(([t, label]) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setIpType(t)}
                        className={cn(
                          'h-9 rounded-full border px-2 text-xs font-semibold transition active:scale-95',
                          ipType === t
                            ? 'border-primary-500 bg-primary-50 text-primary-600 dark:bg-primary-500/15 dark:text-primary-400'
                            : 'glass-hover border-border bg-app text-slate-500',
                        )}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold">CIDR Subnet Prefix</label>
                  <input
                    required
                    type="number"
                    min={1}
                    max={32}
                    value={cidrPrefix}
                    onChange={(e) => setCidrPrefix(Number(e.target.value))}
                    className="mt-1 h-9 w-full rounded-lg border border-border bg-app px-3 font-mono text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold">Gateway mặc định</label>
                  <input
                    required
                    value={gateway}
                    onChange={(e) => setGateway(e.target.value)}
                    placeholder="103.179.188.1"
                    className="mt-1 h-9 w-full rounded-lg border border-border bg-app px-3 font-mono text-xs"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs">
                  <label className="font-semibold">Danh sách địa chỉ IP</label>
                  <span className="font-mono text-slate-500">{parsed.valid.length} IP hợp lệ</span>
                </div>
                <textarea
                  required
                  rows={5}
                  value={ipsText}
                  onChange={(e) => setIpsText(e.target.value)}
                  placeholder={'103.179.188.45\n103.179.188.46-50'}
                  className="mt-1.5 w-full rounded-xl border border-border bg-app p-3 font-mono text-xs outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>

              {/* Live Parse Summary */}
              {ipsText.trim() && (
                <div
                  className={cn(
                    'rounded-xl border p-3.5 text-xs',
                    parsed.invalid.length > 0
                      ? 'border-amber-500/30 bg-amber-500/10'
                      : 'border-primary-500/20 bg-primary-50/70 dark:bg-primary-500/10',
                  )}
                >
                  <p className="font-semibold">
                    Phân tích cú pháp: phát hiện {parsed.valid.length} IP hợp lệ.
                  </p>
                  <p className="mt-1 text-slate-600 dark:text-slate-300">
                    Dự kiến thêm <strong className="text-emerald-600 dark:text-emerald-400">{newCount} IP mới</strong>
                    {dupCount > 0 && (
                      <>
                        , bỏ qua <strong className="text-amber-600">{dupCount} IP đã tồn tại</strong> trên node
                      </>
                    )}
                    .
                  </p>
                  {parsed.invalid.length > 0 && (
                    <p className="mt-1 font-mono text-red-500">
                      Dòng sai định dạng: {parsed.invalid.join(', ')}
                    </p>
                  )}
                </div>
              )}

              <div className="flex justify-end gap-2 border-t border-border pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="glass-hover h-9 rounded-full border border-border px-4 text-xs font-medium active:scale-95 transition-[background-color,box-shadow,transform] duration-200"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  disabled={!effectiveNodeId || parsed.valid.length === 0 || addIps.isPending}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary-500 px-5 text-xs font-semibold text-white hover:bg-primary-600 disabled:opacity-50 active:scale-95 transition-[background-color,box-shadow,transform] duration-200 dark:bg-white dark:text-[#0B0E0F] dark:hover:bg-slate-200"
                >
                  <Upload className="h-3.5 w-3.5" />
                  {addIps.isPending ? 'Đang nạp...' : `Xác nhận nạp ${newCount} IP vào Pool`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}