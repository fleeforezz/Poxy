import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Activity,
  Calendar,
  Check,
  Copy,
  Cpu,
  HardDrive,
  KeyRound,
  Lightbulb,
  Loader2,
  Play,
  Power,
  RefreshCw,
  RotateCcw,
  Server,
  Terminal,
  Wifi,
} from 'lucide-react';
import { vpsApi } from '@/api/vps';
import { extractErrorMessage } from '@/api/client';
import { useOrders, useOsTemplates, usePlans, useVps, useVpsMetrics, useVpsPower } from '@/hooks/useQueries';
import { useAuthStore } from '@/stores/auth.store';
import { useUiStore } from '@/stores/ui.store';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { CopyField } from '@/components/shared/CopyField';
import { ConfirmModal } from '@/components/shared/ConfirmModal';
import { VpsConsole } from '@/components/shared/VpsConsole';
import { cn, formatBytes, formatDateTime, formatUptime, formatVnd } from '@/lib/format';

type Tab = 'overview' | 'metrics' | 'console' | 'reinstall' | 'orders';

export function VpsDetailPage() {
  const { id } = useParams<{ id: string }>();
  const qc = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const pushToast = useUiStore((s) => s.pushToast);

  const [tab, setTab] = useState<Tab>('overview');
  const [consoleMounted, setConsoleMounted] = useState(false);
  const [confirmPower, setConfirmPower] = useState<'stop' | 'reboot' | null>(null);
  const [confirmReinstall, setConfirmReinstall] = useState(false);
  const [selectedOsId, setSelectedOsId] = useState('');
  const [copiedSsh, setCopiedSsh] = useState(false);

  const { data: vps, isLoading } = useVps(id);
  const { data: templates } = useOsTemplates();
  const { data: plans } = usePlans();
  const { data: orders } = useOrders();

  const operable = vps?.status === 'RUNNING' || vps?.status === 'STOPPED';
  const { data: metrics } = useVpsMetrics(id, operable && tab === 'metrics');
  const power = useVpsPower(id ?? '');

  const plan = useMemo(() => plans?.find((p) => p.id === vps?.planId), [plans, vps?.planId]);
  const vpsOrders = useMemo(() => orders?.filter((o) => o.targetVpsId === id) ?? [], [orders, id]);

  const resetPw = useMutation({
    mutationFn: () => vpsApi.resetPassword(id!),
    onSuccess: (res) => {
      pushToast('success', `Mật khẩu mới: ${res.password}`);
      void qc.invalidateQueries({ queryKey: ['vps', id] });
    },
    onError: (err) => pushToast('error', extractErrorMessage(err)),
  });

  const reinstall = useMutation({
    mutationFn: (osTemplateId: string) => vpsApi.reinstall(id!, osTemplateId),
    onSuccess: () => {
      setConfirmReinstall(false);
      setTab('overview');
      pushToast('info', 'Đang cài lại hệ điều hành...');
      void qc.invalidateQueries({ queryKey: ['vps', id] });
    },
    onError: (err) => pushToast('error', extractErrorMessage(err)),
  });

  if (isLoading || !vps) {
    return <div className="h-80 animate-pulse rounded-xl bg-surface" />;
  }

  const compatibleOs = templates?.filter((t) => vps.planType === 'NAT' || t.vmType === vps.planType) ?? [];
  const daysLeft = vps.expiresAt ? Math.ceil((new Date(vps.expiresAt).getTime() - Date.now()) / (86400 * 1000)) : null;
  const expiringSoon = daysLeft !== null && daysLeft <= 3;

  const discountPct = user?.studentVerified && plan ? plan.studentDiscountPct : 0;
  const monthlyPrice = plan ? Math.floor((plan.priceMonthly * (100 - discountPct)) / 100) : 0;

  const cycleProgress = (() => {
    if (!vps.expiresAt || !vps.createdAt) return 50;
    const start = new Date(vps.createdAt).getTime();
    const end = new Date(vps.expiresAt).getTime();
    if (end <= start) return 100;
    return Math.min(100, Math.max(5, Math.round(((Date.now() - start) / (end - start)) * 100)));
  })();

  const sshCmd = vps.ipAddress ? `ssh ${vps.username}@${vps.ipAddress}` : '';

  const handleCopySsh = async () => {
    if (!sshCmd) return;
    await navigator.clipboard.writeText(sshCmd);
    setCopiedSsh(true);
    pushToast('info', 'Đã sao chép lệnh SSH');
    setTimeout(() => setCopiedSsh(false), 1500);
  };

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 text-slate-500">
          <Link to="/app/vps" className="hover:text-primary-500">
            VPS của tôi
          </Link>
          <span>/</span>
          <span className="font-semibold text-slate-800 dark:text-slate-200">{vps.hostname}</span>
          {vps.vmid && (
            <code className="rounded bg-surface px-2 py-0.5 font-mono text-[11px] border border-border">
              VMID #{vps.vmid}
            </code>
          )}
        </div>
        <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-medium">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Hạ tầng Proxmox VE
        </span>
      </div>

      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="playfair-display text-3xl tracking-tight text-primary-600 dark:text-[#E0B452]">{vps.hostname}</h1>
            <StatusBadge status={vps.status} />
          </div>
          <p className="mt-1.5 font-mono text-xs text-slate-500">
            IP: {vps.ipAddress ?? 'Đang cấp'} · {vps.planName} ({vps.planType}) · Kích hoạt:{' '}
            {formatDateTime(vps.createdAt)}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={!operable || vps.status === 'RUNNING' || power.isPending}
            onClick={() => power.mutate('start')}
            className="glass-hover inline-flex h-9 items-center gap-1.5 rounded-full border border-border bg-surface px-3 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 active:scale-95 transition-[background-color,box-shadow,transform] duration-200"
          >
            <Play className="h-3.5 w-3.5 text-emerald-500" /> Bật máy
          </button>
          <button
            type="button"
            disabled={!operable || vps.status === 'STOPPED' || power.isPending}
            onClick={() => setConfirmPower('stop')}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-red-500/30 bg-red-500/10 px-3 text-xs font-semibold text-red-600 hover:bg-red-500 hover:text-white dark:text-red-400 disabled:opacity-40 active:scale-95 transition-[background-color,box-shadow,transform] duration-200"
          >
            <Power className="h-3.5 w-3.5" /> Tắt máy
          </button>
          <button
            type="button"
            disabled={!operable || vps.status === 'STOPPED' || power.isPending}
            onClick={() => setConfirmPower('reboot')}
            className="glass-hover inline-flex h-9 items-center gap-1.5 rounded-full border border-border bg-surface px-3 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 active:scale-95 transition-[background-color,box-shadow,transform] duration-200"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Khởi động lại
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('console');
              setConsoleMounted(true);
            }}
            className="glass-hover inline-flex h-9 items-center gap-1.5 rounded-full border border-border bg-surface px-3 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition-[background-color,box-shadow,transform] duration-200"
          >
            <Terminal className="h-3.5 w-3.5 text-primary-500" /> Web Console
          </button>
          <Link
            to={`/app/vps/${vps.id}/renew`}
            className={cn(
              'inline-flex h-9 items-center gap-1.5 rounded-full bg-primary-500 px-3.5 text-xs font-semibold text-white hover:bg-primary-600 active:scale-95 dark:bg-white dark:text-[#0B0E0F] dark:hover:bg-slate-200',
              (vps.status === 'TERMINATED' || vps.status === 'PROVISIONING') && 'pointer-events-none opacity-40',
            )}
          >
            <Calendar className="h-3.5 w-3.5" /> Gia hạn
          </Link>
        </div>
      </div>

      {vps.status === 'SUSPENDED' && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-600 dark:text-red-400">
          <span>VPS đã bị tạm khóa do hết hạn. Hãy gia hạn ngay để máy tự động bật lại.</span>
          <Link
            to={`/app/vps/${vps.id}/renew`}
            className="rounded-full bg-red-500 px-4 py-1.5 text-xs font-semibold text-white active:scale-95 transition-[background-color,box-shadow,transform] duration-200"
          >
            Gia hạn ngay
          </Link>
        </div>
      )}

      {vps.status === 'PROVISIONING' && (
        <div className="flex items-center gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm">
          <Loader2 className="h-4 w-4 animate-spin text-amber-500" />
          VPS đang được khởi tạo/cài lại trên Proxmox. Trang sẽ tự cập nhật…
        </div>
      )}

      {/* 5 Tabs */}
      <div className="flex flex-wrap gap-1 border-b border-border">
        {(
          [
            ['overview', 'Tổng quan'],
            ['metrics', 'Giám sát & Hiệu năng'],
            ['console', 'Web Console (xterm.js)'],
            ['reinstall', 'Cài lại Hệ điều hành'],
            ['orders', `Lịch sử Đơn hàng (${vpsOrders.length})`],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => {
              setTab(k);
              if (k === 'console') setConsoleMounted(true);
            }}
            className={cn(
              'border-b-2 px-4 py-2.5 text-sm font-medium transition-colors active:scale-95',
              tab === k
                ? 'border-primary-500 text-primary-600 dark:text-primary-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200',
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Tab 1: Overview (3-column layout) */}
      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid gap-5 lg:grid-cols-12">
            {/* Col 1: Connection Info */}
            <div className="flex flex-col justify-between rounded-xl border border-border bg-surface p-5 lg:col-span-5">
              <div className="space-y-3.5">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold">Thông tin kết nối</h2>
                  <span className="rounded-full bg-primary-50 px-2.5 py-0.5 text-[11px] font-semibold text-primary-600 dark:bg-primary-500/15 dark:text-primary-400">
                    SSH Ready
                  </span>
                </div>

                <CopyField label="Địa chỉ IP công khai (IPv4)" value={vps.ipAddress ?? '—'} />

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-lg border border-border bg-app px-3 py-2">
                    <span className="block text-xs text-slate-500">Cổng SSH</span>
                    <code className="font-mono text-sm font-semibold">22</code>
                  </div>
                  <CopyField label="Tài khoản" value={vps.username} />
                </div>

                {vps.rootPassword && <CopyField label="Mật khẩu ban đầu" value={vps.rootPassword} secret />}

                {sshCmd && (
                  <div>
                    <span className="text-xs font-medium text-slate-500">Lệnh SSH 1-click:</span>
                    <div className="mt-1.5 flex items-center justify-between gap-2 rounded-xl bg-[#0B0E0F] px-3.5 py-2.5">
                      <code className="truncate font-mono text-xs text-emerald-300">{sshCmd}</code>
                      <button
                        type="button"
                        onClick={() => void handleCopySsh()}
                        className="rounded-full inline-flex shrink-0 items-center gap-1 rounded bg-white/10 px-2 py-1 text-[11px] font-medium text-white hover:bg-white/20 active:scale-95 transition-[background-color,box-shadow,transform] duration-200"
                      >
                        {copiedSsh ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                        Sao chép
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
                <button
                  type="button"
                  disabled={!operable || resetPw.isPending}
                  onClick={() => resetPw.mutate()}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary-500 hover:underline disabled:opacity-40 active:scale-95 transition-[background-color,box-shadow,transform] duration-200"
                >
                  <KeyRound className="h-3.5 w-3.5" />
                  {resetPw.isPending ? 'Đang đổi mật khẩu...' : 'Đổi mật khẩu tài khoản'}
                </button>
              </div>
            </div>

            {/* Col 2: Hardware Specs */}
            <div className="rounded-xl border border-border bg-surface p-5 lg:col-span-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold">Cấu hình phần cứng</h2>
                <span className="rounded bg-app px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  {vps.planName}
                </span>
              </div>

              <dl className="mt-4 space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <dt className="inline-flex items-center gap-2 text-slate-500">
                    <Cpu className="h-3.5 w-3.5" /> Vi xử lý (CPU)
                  </dt>
                  <dd className="font-semibold">{plan ? `${plan.vcpu} vCPU` : '—'}</dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="inline-flex items-center gap-2 text-slate-500">
                    <Server className="h-3.5 w-3.5" /> Bộ nhớ RAM
                  </dt>
                  <dd className="font-semibold">{plan ? `${plan.ramMb} MB` : '—'}</dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="inline-flex items-center gap-2 text-slate-500">
                    <HardDrive className="h-3.5 w-3.5" /> Ổ cứng NVMe
                  </dt>
                  <dd className="font-semibold">{plan ? `${plan.diskGb} GB SSD` : '—'}</dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="inline-flex items-center gap-2 text-slate-500">
                    <Wifi className="h-3.5 w-3.5" /> Băng thông cổng
                  </dt>
                  <dd className="font-semibold">{plan ? `${plan.bandwidthMbps} Mbps` : '—'}</dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="inline-flex items-center gap-2 text-slate-500">
                    <Terminal className="h-3.5 w-3.5" /> Hệ điều hành
                  </dt>
                  <dd className="font-semibold">{vps.osName}</dd>
                </div>
                <div className="flex items-center justify-between border-t border-border pt-3">
                  <dt className="text-slate-500">Loại ảo hóa</dt>
                  <dd className="font-semibold text-emerald-600 dark:text-emerald-400">
                    {vps.planType} · Proxmox VE
                  </dd>
                </div>
              </dl>
            </div>

            {/* Col 3: Billing & Expiry */}
            <div className="flex flex-col justify-between rounded-xl border border-border bg-surface p-5 lg:col-span-3">
              <div>
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold">Thời hạn dịch vụ</h2>
                  {expiringSoon && (
                    <span className="rounded bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-600 dark:text-amber-400">
                      Sắp hết hạn
                    </span>
                  )}
                </div>

                <div className="mt-4 rounded-xl border border-border bg-app p-3.5 text-center">
                  <p className="text-[11px] text-slate-500">Ngày hết hạn dự kiến:</p>
                  <p className="mt-1 text-base font-bold">{formatDateTime(vps.expiresAt)}</p>
                  {daysLeft !== null && (
                    <p
                      className={cn(
                        'mt-1.5 inline-block rounded px-2 py-0.5 text-[11px] font-semibold',
                        expiringSoon
                          ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                          : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
                      )}
                    >
                      {daysLeft <= 0 ? 'Đã quá hạn' : `Còn ${daysLeft} ngày`}
                    </p>
                  )}
                </div>

                <div className="mt-4 space-y-1.5 text-xs">
                  <div className="flex justify-between text-slate-500">
                    <span>Chu kỳ hiện tại:</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">{cycleProgress}% đã qua</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                    <div
                      className={cn('h-full rounded-full', expiringSoon ? 'bg-amber-500' : 'bg-primary-500')}
                      style={{ width: `${cycleProgress}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="mt-5 space-y-2">
                <Link
                  to={`/app/vps/${vps.id}/renew`}
                  className={cn(
                    'flex h-10 w-full items-center justify-center rounded-full bg-primary-500 px-3 text-xs font-semibold text-white hover:bg-primary-600 active:scale-95 dark:bg-white dark:text-[#0B0E0F] dark:hover:bg-slate-200',
                    (vps.status === 'TERMINATED' || vps.status === 'PROVISIONING') && 'pointer-events-none opacity-40',
                  )}
                >
                  {monthlyPrice > 0 ? `Gia hạn chỉ ${formatVnd(monthlyPrice)}/th` : 'Gia hạn ngay'}
                </Link>
                {discountPct > 0 && (
                  <p className="text-center text-[11px] text-slate-500">
                    Đã bao gồm giảm {discountPct}% sinh viên (.edu.vn)
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Student Tip Banner */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-primary-500/20 bg-primary-50/70 p-4 dark:bg-primary-500/10">
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-500 text-white">
                <Lightbulb className="h-4 w-4" />
              </span>
              <div className="text-xs">
                <p className="font-bold">Mẹo deploy đồ án nhanh cho sinh viên</p>
                <p className="mt-0.5 text-slate-600 dark:text-slate-300">
                  Khuyên dùng Docker Compose hoặc Nginx Reverse Proxy để chạy đồng thời Node.js, Spring Boot và
                  PostgreSQL trên cùng máy chủ này.
                </p>
              </div>
            </div>
            <Link
              to="/app/profile"
              className="glass-hover rounded-full border border-border bg-surface px-3.5 py-2 text-xs font-semibold hover:border-primary-500 active:scale-95 transition-[background-color,box-shadow,transform] duration-200"
            >
              Xem tài liệu nhanh
            </Link>
          </div>
        </div>
      )}

      {/* Tab 2: Metrics */}
      {tab === 'metrics' && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-border bg-surface p-5">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>CPU sử dụng</span>
              <Activity className="h-4 w-4 text-primary-500" />
            </div>
            <p className="mt-2 text-3xl font-bold">{metrics ? `${metrics.cpuPercent.toFixed(1)}%` : '—'}</p>
            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
              <div
                className="h-full rounded-full bg-primary-500"
                style={{ width: `${Math.min(100, metrics?.cpuPercent ?? 0)}%` }}
              />
            </div>
          </div>

          <div className="rounded-xl border border-border bg-surface p-5">
            <p className="text-xs text-slate-500">RAM đang dùng</p>
            <p className="mt-2 text-xl font-bold">
              {metrics ? `${formatBytes(metrics.memUsedBytes)} / ${formatBytes(metrics.memTotalBytes)}` : '—'}
            </p>
            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
              <div
                className="h-full rounded-full bg-accent-400"
                style={{
                  width: `${
                    metrics && metrics.memTotalBytes > 0
                      ? Math.min(100, (metrics.memUsedBytes / metrics.memTotalBytes) * 100)
                      : 0
                  }%`,
                }}
              />
            </div>
          </div>

          <div className="rounded-xl border border-border bg-surface p-5">
            <p className="text-xs text-slate-500">Lưu lượng mạng (In / Out)</p>
            <p className="mt-2 text-lg font-bold">
              {metrics ? `${formatBytes(metrics.netInBytes)} / ${formatBytes(metrics.netOutBytes)}` : '—'}
            </p>
            <p className="mt-2 text-xs text-slate-500">Cập nhật tự động mỗi 10s</p>
          </div>

          <div className="rounded-xl border border-border bg-surface p-5">
            <p className="text-xs text-slate-500">Thời gian hoạt động (Uptime)</p>
            <p className="mt-2 text-3xl font-bold">{metrics ? formatUptime(metrics.uptimeSeconds) : '—'}</p>
            <p className="mt-2 text-xs text-emerald-600 dark:text-emerald-400">● {metrics?.status ?? vps.status}</p>
          </div>
        </div>
      )}

      {/* Tab 3: Console (kept mounted once opened) */}
      {consoleMounted && (
        <div className={tab === 'console' ? 'block' : 'hidden'}>
          <VpsConsole vpsId={vps.id} running={vps.status === 'RUNNING'} />
        </div>
      )}

      {/* Tab 4: Reinstall OS */}
      {tab === 'reinstall' && (
        <div className="space-y-4 rounded-xl border border-border bg-surface p-6">
          <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-600 dark:text-red-400">
            Cài lại OS sẽ xóa <strong>toàn bộ dữ liệu</strong> trên VPS. Địa chỉ IP và ngày hết hạn được giữ nguyên.
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            {compatibleOs.map((os) => (
              <button
                key={os.id}
                type="button"
                onClick={() => setSelectedOsId(os.id)}
                className={cn(
                  'rounded-xl border p-4 text-left transition',
                  selectedOsId === os.id
                    ? 'border-primary-500 bg-primary-50/60 ring-1 ring-primary-500 dark:bg-primary-500/10'
                    : 'border-border bg-app hover:border-primary-500/40',
                )}
              >
                <p className="text-sm font-bold">{os.name}</p>
                <p className="mt-0.5 font-mono text-xs text-slate-500">{os.slug}</p>
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={!operable || !selectedOsId || reinstall.isPending}
            onClick={() => setConfirmReinstall(true)}
            className="inline-flex h-10 items-center gap-2 rounded-full bg-red-500 px-5 text-sm font-semibold text-white hover:bg-red-600 disabled:opacity-40 active:scale-95 transition-[background-color,box-shadow,transform] duration-200"
          >
            <RefreshCw className="h-4 w-4" /> Cài lại hệ điều hành
          </button>
        </div>
      )}

      {/* Tab 5: Order History */}
      {tab === 'orders' && (
        <div className="overflow-x-auto rounded-xl border border-border bg-surface">
          {vpsOrders.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">Chưa có đơn hàng nào gắn với VPS này.</div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border bg-app/50 uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Mã đơn</th>
                  <th className="px-4 py-3">Loại</th>
                  <th className="px-4 py-3">Thời hạn</th>
                  <th className="px-4 py-3">Số tiền</th>
                  <th className="px-4 py-3">Trạng thái</th>
                  <th className="px-4 py-3">Ngày tạo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {vpsOrders.map((o) => (
                  <tr key={o.id}>
                    <td className="px-4 py-3 font-mono font-semibold text-primary-500">
                      <Link to={`/app/orders/${o.id}/pay`} className="hover:underline">
                        #{o.orderCode}
                      </Link>
                    </td>
                    <td className="px-4 py-3">{o.orderType === 'NEW_VPS' ? 'Mua mới' : 'Gia hạn'}</td>
                    <td className="px-4 py-3">{o.months} tháng</td>
                    <td className="px-4 py-3 font-mono font-semibold">{formatVnd(o.totalAmount)}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={o.status} />
                    </td>
                    <td className="px-4 py-3 text-slate-500">{formatDateTime(o.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      <ConfirmModal
        open={confirmPower !== null}
        title={confirmPower === 'stop' ? 'Tắt VPS?' : 'Khởi động lại VPS?'}
        description="Các tiến trình đang chạy trên VPS có thể bị ngắt đột ngột."
        confirmText="Thực hiện"
        loading={power.isPending}
        onClose={() => setConfirmPower(null)}
        onConfirm={() => {
          if (confirmPower) {
            power.mutate(confirmPower, { onSuccess: () => setConfirmPower(null) });
          }
        }}
      />

      <ConfirmModal
        open={confirmReinstall}
        title="Xác nhận cài lại OS"
        description="Toàn bộ dữ liệu trên ổ đĩa VPS sẽ bị xóa vĩnh viễn và không thể khôi phục."
        confirmText="Cài lại ngay"
        requireMatchText={vps.hostname}
        loading={reinstall.isPending}
        onClose={() => setConfirmReinstall(false)}
        onConfirm={() => reinstall.mutate(selectedOsId)}
      />
    </div>
  );
}
