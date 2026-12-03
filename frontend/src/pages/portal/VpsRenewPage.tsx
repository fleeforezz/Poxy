import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  Cpu,
  GraduationCap,
  Headphones,
  Lightbulb,
  ShieldCheck,
  Terminal,
  Zap,
} from 'lucide-react';
import { useCreateOrder, usePlans, useVps } from '@/hooks/useQueries';
import { useAuthStore } from '@/stores/auth.store';
import { useUiStore } from '@/stores/ui.store';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { cn, formatDateTime, formatVnd } from '@/lib/format';

const MONTHS_OPTIONS = [1, 3, 6, 12] as const;

export function VpsRenewPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const pushToast = useUiStore((s) => s.pushToast);

  const { data: vps, isLoading } = useVps(id);
  const { data: plans } = usePlans();
  const createOrder = useCreateOrder();

  const [months, setMonths] = useState<number>(6);
  const [copiedIp, setCopiedIp] = useState(false);

  const plan = useMemo(() => plans?.find((p) => p.id === vps?.planId), [plans, vps?.planId]);

  if (isLoading || !vps) {
    return <div className="h-80 animate-pulse rounded-xl bg-surface" />;
  }

  const nowMs = Date.now();
  const currentExpMs = vps.expiresAt ? new Date(vps.expiresAt).getTime() : nowMs;
  const isSuspendedOrExpired = vps.status === 'SUSPENDED' || currentExpMs < nowMs;
  const baseMs = isSuspendedOrExpired ? nowMs : currentExpMs;
  const addDays = months * 30;
  const newExpIso = new Date(baseMs + addDays * 86400 * 1000).toISOString();

  const daysLeft = vps.expiresAt ? Math.ceil((currentExpMs - nowMs) / (86400 * 1000)) : null;
  const expiringSoon = daysLeft !== null && daysLeft <= 3;

  const unitPrice = plan?.priceMonthly ?? 0;
  const discountPct = user?.studentVerified && plan ? plan.studentDiscountPct : 0;
  const gross = unitPrice * months;
  const discountAmount = Math.floor((gross * discountPct) / 100);
  const totalAmount = gross - discountAmount;
  const effectiveMonthly = Math.floor(totalAmount / months);

  const canRenew = vps.status !== 'TERMINATED' && vps.status !== 'ERROR' && vps.status !== 'PROVISIONING';

  const handleCopyIp = async () => {
    if (!vps.ipAddress) return;
    await navigator.clipboard.writeText(vps.ipAddress);
    setCopiedIp(true);
    pushToast('info', 'Đã sao chép địa chỉ IP');
    setTimeout(() => setCopiedIp(false), 1500);
  };

  const handleCreateRenewOrder = async () => {
    if (!canRenew) return;
    const order = await createOrder.mutateAsync({
      orderType: 'RENEW_VPS',
      targetVpsId: vps.id,
      months,
    });
    navigate(`/app/orders/${order.id}/pay`);
  };

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
        <Link to={`/app/vps/${vps.id}`} className="inline-flex items-center gap-1.5 font-medium text-slate-600 hover:text-primary-500 dark:text-slate-300">
          <ArrowLeft className="h-3.5 w-3.5" /> Quay lại chi tiết VPS
        </Link>

        <div className="flex items-center gap-2">
          {vps.vmid && (
            <code className="rounded-lg border border-border bg-surface px-2.5 py-1 font-mono text-[11px]">
              VMID #{vps.vmid}
            </code>
          )}
          <StatusBadge status={vps.status} />
        </div>
      </div>

      {/* Main 2-Column */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Column */}
        <div className="space-y-6 lg:col-span-8">
          {/* Card 1: VPS Info Header */}
          <div className="rounded-xl border border-border bg-surface p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-primary-500">
                  Dịch vụ {vps.status}
                </p>
                <h1 className="mt-1 playfair-display text-3xl tracking-tight text-slate-900 dark:text-white">
                  Gia hạn máy chủ <span className="text-primary-500">{vps.hostname}</span>
                </h1>
              </div>

              {discountPct > 0 && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Ưu đãi SV: −{discountPct}%
                </span>
              )}
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-4">
              <div className="rounded-xl border border-border bg-app p-3">
                <p className="text-[11px] text-slate-500">Địa chỉ IPv4</p>
                <div className="mt-1 flex items-center justify-between gap-1">
                  <code className="truncate font-mono text-xs font-bold">{vps.ipAddress ?? '—'}</code>
                  {vps.ipAddress && (
                    <button type="button" onClick={() => void handleCopyIp()} aria-label="Sao chép IP">
                      {copiedIp ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5 text-slate-400" />}
                    </button>
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-border bg-app p-3">
                <p className="text-[11px] text-slate-500">Loại ảo hóa</p>
                <p className="mt-1 text-xs font-bold">{vps.planType} Proxmox</p>
              </div>

              <div className="rounded-xl border border-border bg-app p-3">
                <p className="text-[11px] text-slate-500">Cấu hình gói</p>
                <p className="mt-1 inline-flex items-center gap-1 text-xs font-bold">
                  <Cpu className="h-3.5 w-3.5 text-primary-500" />
                  {plan ? `${plan.vcpu} vCPU / ${plan.ramMb} MB` : vps.planName}
                </p>
              </div>

              <div className="rounded-xl border border-border bg-app p-3">
                <p className="text-[11px] text-slate-500">Hệ điều hành</p>
                <p className="mt-1 inline-flex items-center gap-1 truncate text-xs font-bold">
                  <Terminal className="h-3.5 w-3.5 text-primary-500" />
                  {vps.osName}
                </p>
              </div>
            </div>
          </div>

          {/* Card 2: Expiry Transition */}
          <div className="rounded-xl border border-border bg-surface p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-base font-bold">
                <Calendar className="h-4 w-4 text-primary-500" /> Chuyển đổi thời hạn dịch vụ
              </h2>
              <span className="rounded-full bg-primary-50 px-3 py-0.5 text-xs font-semibold text-primary-600 dark:bg-primary-500/15 dark:text-primary-400">
                +{months} tháng ({addDays} ngày)
              </span>
            </div>

            <div className="mt-4 grid items-center gap-4 md:grid-cols-11">
              <div className="rounded-xl border border-border bg-app p-4 md:col-span-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-500">Thời hạn hiện tại</span>
                  {expiringSoon && (
                    <span className="rounded bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-600 dark:text-amber-400">
                      {daysLeft !== null && daysLeft <= 0 ? 'Đã hết hạn' : 'Sắp hết'}
                    </span>
                  )}
                </div>
                <p className="mt-2 text-xl font-bold">{formatDateTime(vps.expiresAt)}</p>
                <p className="mt-1 text-xs text-slate-500">
                  {daysLeft !== null
                    ? daysLeft <= 0
                      ? 'Tính cộng dồn từ thời điểm thanh toán'
                      : `Còn ${daysLeft} ngày sử dụng`
                    : 'Chưa có hạn sử dụng'}
                </p>
              </div>

              <div className="flex flex-col items-center justify-center md:col-span-1">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-500 text-white shadow">
                  <ArrowRight className="h-4 w-4" />
                </span>
                <span className="mt-1 text-[10px] font-semibold text-primary-500">Gia hạn</span>
              </div>

              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/[0.04] p-4 md:col-span-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-500">Hạn mới sau gia hạn</span>
                  <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                    {isSuspendedOrExpired ? 'Kích hoạt lại' : 'Đã cộng dồn'}
                  </span>
                </div>
                <p className="mt-2 text-xl font-bold text-emerald-600 dark:text-emerald-400">
                  {formatDateTime(newExpIso)}
                </p>
                <p className="mt-1 inline-flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Tự động nối tiếp không gián đoạn
                </p>
              </div>
            </div>
          </div>

          {/* Card 3: Cycle Selection */}
          <div className="rounded-xl border border-border bg-surface p-6">
            <div>
              <h2 className="text-base font-bold">Chọn chu kỳ gia hạn</h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Chọn thời gian gia hạn phù hợp với kế hoạch đồ án và học tập của bạn.
              </p>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-4">
              {MONTHS_OPTIONS.map((m) => {
                const active = months === m;
                const priceM = Math.floor((unitPrice * m * (100 - discountPct)) / 100);
                const perMonth = Math.floor(priceM / m);
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMonths(m)}
                    className={cn(
                      'relative flex flex-col justify-between rounded-xl border p-4 text-left transition',
                      active
                        ? 'border-primary-500 bg-primary-50/60 ring-1 ring-primary-500 dark:bg-primary-500/10'
                        : 'border-border bg-app hover:border-primary-500/40',
                    )}
                  >
                    {m === 6 && (
                      <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 rounded-full bg-primary-500 px-2.5 py-0.5 text-[10px] font-bold text-white">
                        KHUYÊN DÙNG
                      </span>
                    )}
                    <div>
                      <p className="text-sm font-bold">{m} Tháng</p>
                      <p className="mt-2 text-base font-bold text-primary-500">{formatVnd(perMonth)}</p>
                      <p className="text-[11px] text-slate-500">/ tháng</p>
                    </div>
                    <p className="mt-3 border-t border-border pt-2 text-xs font-semibold">
                      Tổng: {formatVnd(priceM)}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-primary-500/20 bg-primary-50/60 p-4 text-xs dark:bg-primary-500/10">
              <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
              <div>
                <p className="font-bold">Lưu ý quan trọng khi gia hạn tại Kiro:</p>
                <p className="mt-0.5 leading-relaxed text-slate-600 dark:text-slate-300">
                  Nếu máy chủ của bạn từng bị tạm khóa (SUSPENDED do quá hạn), hệ thống sẽ lập tức khởi động lại VM và
                  giữ nguyên cấu hình cũ cùng toàn bộ dữ liệu sau khi xác nhận thanh toán.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Sticky Payment Summary */}
        <aside className="space-y-4 lg:col-span-4">
          <div className="rounded-xl border border-border bg-surface p-5 lg:sticky lg:top-20">
            <h2 className="text-base font-bold">Chi tiết thanh toán</h2>

            <dl className="mt-4 space-y-2.5 border-b border-border pb-4 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Máy chủ:</dt>
                <dd className="font-mono font-bold">{vps.hostname}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Gói cấu hình:</dt>
                <dd className="font-semibold">{vps.planName}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Thời gian gia hạn:</dt>
                <dd className="font-semibold text-primary-500">
                  {months} Tháng (+{addDays} ngày)
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Thời hạn mới dự kiến:</dt>
                <dd className="font-semibold text-emerald-600 dark:text-emerald-400">
                  {formatDateTime(newExpIso)}
                </dd>
              </div>
            </dl>

            <dl className="mt-4 space-y-2 border-b border-border pb-4 text-xs">
              <div className="flex justify-between">
                <dt className="text-slate-500">Giá niêm yết (Gốc):</dt>
                <dd className="font-mono">{formatVnd(gross)}</dd>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                  <dt>Ưu đãi SV (−{discountPct}%):</dt>
                  <dd className="font-mono font-semibold">−{formatVnd(discountAmount)}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-slate-500">Thuế GTGT (VAT):</dt>
                <dd className="font-mono">0 ₫</dd>
              </div>
            </dl>

            <div className="mt-4">
              <div className="flex items-baseline justify-between">
                <span className="text-sm font-bold">Tổng thanh toán</span>
                <span className="text-3xl font-bold text-primary-500">{formatVnd(totalAmount)}</span>
              </div>
              <p className="mt-1 text-right text-xs text-slate-500">
                Tương đương: {formatVnd(effectiveMonthly)} / tháng
              </p>
            </div>

            <button
              type="button"
              disabled={!canRenew || createOrder.isPending}
              onClick={() => void handleCreateRenewOrder()}
              className="mt-5 flex h-11 w-full items-center justify-center gap-2 rounded-full bg-primary-500 px-4 text-sm font-semibold text-white hover:bg-primary-600 disabled:opacity-50 active:scale-95 transition-[background-color,box-shadow,transform] duration-200 dark:bg-white dark:text-[#0B0E0F] dark:hover:bg-slate-200"
            >
              {createOrder.isPending ? 'Đang tạo đơn...' : 'Tạo đơn gia hạn & Thanh toán VietQR'}
              <ArrowRight className="h-4 w-4" />
            </button>

            <ul className="mt-4 space-y-2 border-t border-border pt-4 text-xs text-slate-500">
              <li className="flex items-center gap-2">
                <Zap className="h-3.5 w-3.5 text-emerald-500" /> Kích hoạt gia hạn tức thì (~60 giây)
              </li>
              <li className="flex items-center gap-2">
                <ShieldCheck className="h-3.5 w-3.5 text-primary-500" /> Giữ nguyên IP {vps.ipAddress ?? ''} &amp; dữ liệu
              </li>
              <li className="flex items-center gap-2">
                <Headphones className="h-3.5 w-3.5 text-primary-500" /> Hỗ trợ kỹ thuật 24/7 cho sinh viên
              </li>
            </ul>
          </div>

          {user?.studentVerified && (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-primary-500/20 bg-primary-50/70 p-4 text-xs dark:bg-primary-500/10">
              <div className="flex items-center gap-2.5">
                <GraduationCap className="h-5 w-5 text-primary-500" />
                <div>
                  <p className="font-semibold">Tài khoản sinh viên: {user.email}</p>
                  <p className="text-slate-500">Đã áp dụng mức chiết khấu sinh viên</p>
                </div>
              </div>
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
