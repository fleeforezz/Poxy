import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { KeyRound, Loader2, Play, Power, RefreshCw, RotateCcw } from 'lucide-react';
import { vpsApi } from '@/api/vps';
import { extractErrorMessage } from '@/api/client';
import { useCreateOrder, useOsTemplates, useVps, useVpsMetrics, useVpsPower } from '@/hooks/useQueries';
import { useUiStore } from '@/stores/ui.store';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { CopyField } from '@/components/shared/CopyField';
import { ConfirmModal } from '@/components/shared/ConfirmModal';
import { VpsConsole } from '@/components/shared/VpsConsole';
import { cn, formatBytes, formatDateTime, formatUptime } from '@/lib/format';

type Tab = 'overview' | 'metrics' | 'console' | 'reinstall';

export function VpsDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const pushToast = useUiStore((s) => s.pushToast);

  const [tab, setTab] = useState<Tab>('overview');
  const [consoleMounted, setConsoleMounted] = useState(false);
  const [confirmPower, setConfirmPower] = useState<'stop' | 'reboot' | null>(null);
  const [confirmReinstall, setConfirmReinstall] = useState(false);
  const [selectedOsId, setSelectedOsId] = useState('');
  const [renewMonths, setRenewMonths] = useState(1);

  const { data: vps, isLoading } = useVps(id);
  const { data: templates } = useOsTemplates();
  const operable = vps?.status === 'RUNNING' || vps?.status === 'STOPPED';
  const { data: metrics } = useVpsMetrics(id, operable && tab === 'metrics');
  const power = useVpsPower(id ?? '');
  const createOrder = useCreateOrder();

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
    return <div className="h-72 animate-pulse rounded-xl bg-surface" />;
  }

  const compatibleOs =
    templates?.filter((t) => vps.planType === 'NAT' || t.vmType === vps.planType) ?? [];

  const handleRenew = async () => {
    const order = await createOrder.mutateAsync({
      orderType: 'RENEW_VPS',
      targetVpsId: vps.id,
      months: renewMonths,
    });
    navigate(`/app/orders/${order.id}/pay`);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold">{vps.hostname}</h1>
            <StatusBadge status={vps.status} />
          </div>
          <p className="mt-1 font-mono text-xs text-slate-500">
            {vps.ipAddress ?? '—'} • {vps.planName} ({vps.planType}) • {vps.osName}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={!operable || vps.status === 'RUNNING' || power.isPending}
            onClick={() => power.mutate('start')}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-600 px-3 text-xs font-medium text-white disabled:opacity-40"
          >
            <Play className="h-3.5 w-3.5" /> Bật
          </button>
          <button
            type="button"
            disabled={!operable || vps.status === 'STOPPED' || power.isPending}
            onClick={() => setConfirmPower('reboot')}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-surface px-3 text-xs font-medium disabled:opacity-40"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Khởi động lại
          </button>
          <button
            type="button"
            disabled={!operable || vps.status === 'STOPPED' || power.isPending}
            onClick={() => setConfirmPower('stop')}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-red-500 px-3 text-xs font-medium text-white disabled:opacity-40"
          >
            <Power className="h-3.5 w-3.5" /> Tắt
          </button>
        </div>
      </div>

      {vps.status === 'SUSPENDED' && (
        <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-600 dark:text-red-400">
          VPS đã bị tạm khóa do hết hạn. Hãy gia hạn ngay bên dưới để máy tự động bật lại.
        </div>
      )}

      {vps.status === 'PROVISIONING' && (
        <div className="flex items-center gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm">
          <Loader2 className="h-4 w-4 animate-spin text-amber-500" />
          VPS đang được khởi tạo/cài lại trên Proxmox. Trang sẽ tự cập nhật...
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-2 border-b border-border">
        {(
          [
            ['overview', 'Tổng quan'],
            ['metrics', 'Giám sát'],
            ['console', 'Console'],
            ['reinstall', 'Cài lại OS'],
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
              'border-b-2 px-4 py-2.5 text-sm font-medium',
              tab === k ? 'border-primary-500 text-primary-500' : 'border-transparent text-slate-500 hover:text-slate-800',
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="grid gap-6 md:grid-cols-2">
          <div className="space-y-4 rounded-xl border border-border bg-surface p-5">
            <h2 className="text-base font-semibold">Thông tin kết nối</h2>
            <CopyField label="Địa chỉ IP" value={vps.ipAddress ?? '—'} />
            <CopyField label="Username" value={vps.username} />
            {vps.rootPassword && <CopyField label="Mật khẩu khởi tạo" value={vps.rootPassword} secret />}
            {vps.ipAddress && (
              <CopyField label="Lệnh SSH" value={`ssh ${vps.username}@${vps.ipAddress}`} />
            )}
            <button
              type="button"
              disabled={!operable || resetPw.isPending}
              onClick={() => resetPw.mutate()}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
            >
              <KeyRound className="h-3.5 w-3.5" />
              {resetPw.isPending ? 'Đang đổi...' : 'Đặt lại mật khẩu mới'}
            </button>
          </div>

          <div className="space-y-4 rounded-xl border border-border bg-surface p-5">
            <h2 className="text-base font-semibold">Thời hạn &amp; Gia hạn</h2>
            <div className="text-sm">
              <p className="text-slate-500">Hết hạn vào:</p>
              <p className="mt-1 text-base font-semibold">{formatDateTime(vps.expiresAt)}</p>
            </div>

            <div className="border-t border-border pt-4">
              <label className="block text-xs font-medium text-slate-500">Chọn thời gian gia hạn</label>
              <div className="mt-2 flex gap-2">
                {[1, 3, 6, 12].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setRenewMonths(m)}
                    className={cn(
                      'h-9 flex-1 rounded-lg border text-xs font-medium',
                      renewMonths === m ? 'border-primary-500 bg-primary-500 text-white' : 'border-border',
                    )}
                  >
                    {m} tháng
                  </button>
                ))}
              </div>
              <button
                type="button"
                disabled={vps.status === 'TERMINATED' || vps.status === 'PROVISIONING' || createOrder.isPending}
                onClick={() => void handleRenew()}
                className="mt-3 h-10 w-full rounded-lg bg-primary-500 text-sm font-semibold text-white hover:bg-primary-600 disabled:opacity-40"
              >
                {createOrder.isPending ? 'Đang tạo đơn...' : `Gia hạn ${renewMonths} tháng`}
              </button>
            </div>
          </div>
        </div>
      )}

      {tab === 'metrics' && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-border bg-surface p-4">
            <p className="text-xs text-slate-500">CPU</p>
            <p className="mt-2 text-2xl font-bold">{metrics ? `${metrics.cpuPercent.toFixed(1)}%` : '—'}</p>
          </div>
          <div className="rounded-xl border border-border bg-surface p-4">
            <p className="text-xs text-slate-500">RAM</p>
            <p className="mt-2 text-lg font-bold">
              {metrics ? `${formatBytes(metrics.memUsedBytes)} / ${formatBytes(metrics.memTotalBytes)}` : '—'}
            </p>
          </div>
          <div className="rounded-xl border border-border bg-surface p-4">
            <p className="text-xs text-slate-500">Network In / Out</p>
            <p className="mt-2 text-sm font-semibold">
              {metrics ? `${formatBytes(metrics.netInBytes)} / ${formatBytes(metrics.netOutBytes)}` : '—'}
            </p>
          </div>
          <div className="rounded-xl border border-border bg-surface p-4">
            <p className="text-xs text-slate-500">Uptime</p>
            <p className="mt-2 text-2xl font-bold">{metrics ? formatUptime(metrics.uptimeSeconds) : '—'}</p>
          </div>
        </div>
      )}

      {consoleMounted && (
        <div className={tab === 'console' ? 'block' : 'hidden'}>
          <VpsConsole vpsId={vps.id} running={vps.status === 'RUNNING'} />
        </div>
      )}

      {tab === 'reinstall' && (
        <div className="space-y-4 rounded-xl border border-border bg-surface p-5">
          <div className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-600 dark:text-red-400">
            Cài lại OS sẽ xóa <strong>toàn bộ dữ liệu</strong> trên VPS. IP và ngày hết hạn được giữ nguyên.
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {compatibleOs.map((os) => (
              <button
                key={os.id}
                type="button"
                onClick={() => setSelectedOsId(os.id)}
                className={cn(
                  'rounded-xl border p-3.5 text-left',
                  selectedOsId === os.id
                    ? 'border-primary-500 bg-primary-50/60 dark:bg-primary-500/10'
                    : 'border-border',
                )}
              >
                <p className="text-sm font-semibold">{os.name}</p>
                <p className="font-mono text-xs text-slate-500">{os.slug}</p>
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={!operable || !selectedOsId || reinstall.isPending}
            onClick={() => setConfirmReinstall(true)}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-red-500 px-4 text-sm font-semibold text-white hover:bg-red-600 disabled:opacity-40"
          >
            <RefreshCw className="h-4 w-4" /> Cài lại hệ điều hành
          </button>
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
