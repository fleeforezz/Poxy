import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Cpu,
  GraduationCap,
  KeyRound,
  Server,
  ShieldCheck,
  ShoppingBag,
  Terminal,
  Zap,
} from 'lucide-react';
import type { VmType } from '@/api/types';
import { useCreateOrder, useOsTemplates, usePlans } from '@/hooks/useQueries';
import { useAuthStore } from '@/stores/auth.store';
import { cn, formatVnd } from '@/lib/format';

const MONTHS_OPTIONS = [1, 3, 6, 12] as const;
const HOSTNAME_REGEX = /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/;

export function CheckoutPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const { data: plans, isLoading: plansLoading } = usePlans();
  const { data: templates } = useOsTemplates();
  const createOrder = useCreateOrder();

  const initialPlanId = params.get('planId') ?? '';
  const [step, setStep] = useState<1 | 2 | 3>(initialPlanId ? 2 : 1);
  const [planFilter, setPlanFilter] = useState<'ALL' | VmType>('ALL');
  const [selectedPlanId, setSelectedPlanId] = useState<string>(initialPlanId);
  const [selectedOsId, setSelectedOsId] = useState<string>('');
  const [hostname, setHostname] = useState('my-student-vps');
  const [sshPublicKey, setSshPublicKey] = useState('');
  const [months, setMonths] = useState<number>(1);
  const [acceptedTos, setAcceptedTos] = useState(true);

  const selectedPlan =
    plans?.find((p) => p.id === selectedPlanId) ?? plans?.find((p) => p.availableStock > 0);
  const compatibleOs =
    templates?.filter((t) => !selectedPlan || selectedPlan.vmType === 'NAT' || t.vmType === selectedPlan.vmType) ?? [];
  const selectedOs = compatibleOs.find((t) => t.id === selectedOsId) ?? compatibleOs[0];

  useEffect(() => {
    if (!selectedPlanId && selectedPlan) {
      setSelectedPlanId(selectedPlan.id);
    }
  }, [selectedPlanId, selectedPlan]);

  useEffect(() => {
    if (selectedOs && selectedOs.id !== selectedOsId) {
      setSelectedOsId(selectedOs.id);
    }
  }, [selectedOs, selectedOsId]);

  const hostnameValid = HOSTNAME_REGEX.test(hostname);
  const unitPrice = selectedPlan ? selectedPlan.priceMonthly : 0;
  const discountPct = user?.studentVerified && selectedPlan ? selectedPlan.studentDiscountPct : 0;
  const gross = unitPrice * months;
  const discountAmount = Math.floor((gross * discountPct) / 100);
  const totalAmount = gross - discountAmount;

  const canSubmit = Boolean(selectedPlan && selectedPlan.availableStock > 0 && selectedOs && hostnameValid && acceptedTos);

  const handleCreateOrder = async () => {
    if (!canSubmit || !selectedPlan || !selectedOs) return;
    const order = await createOrder.mutateAsync({
      orderType: 'NEW_VPS',
      planId: selectedPlan.id,
      osTemplateId: selectedOs.id,
      hostname,
      sshPublicKey: sshPublicKey.trim() || undefined,
      months,
    });
    navigate(`/app/orders/${order.id}/pay`);
  };

  const filteredPlans = plans?.filter((p) => planFilter === 'ALL' || p.vmType === planFilter) ?? [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs text-slate-500">Kiro / VPS của tôi / Thuê VPS mới</p>
          <h1 className="mt-1 playfair-display text-3xl tracking-tight text-slate-900 dark:text-white">
            Thuê máy chủ Cloud VPS mới
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Cấp máy tự động chỉ sau 60 giây, hỗ trợ thanh toán VietQR theo từng đơn hàng.
          </p>
        </div>

        {user?.studentVerified ? (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="h-3.5 w-3.5" /> Tài khoản sinh viên đã xác thực: Giảm {selectedPlan?.studentDiscountPct ?? 20}%
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1.5 text-xs text-slate-500">
            <GraduationCap className="h-3.5 w-3.5 text-primary-500" /> Dùng email .edu.vn để nhận ưu đãi sinh viên
          </span>
        )}
      </div>

      {/* 3-Step Stepper */}
      <div className="grid gap-3 rounded-xl border border-border bg-surface p-3 sm:grid-cols-3">
        {(
          [
            { n: 1, label: 'Chọn gói máy chủ' },
            { n: 2, label: 'Cấu hình chi tiết' },
            { n: 3, label: 'Xác nhận & Thanh toán' },
          ] as const
        ).map((s) => {
          const active = step === s.n;
          const done = step > s.n;
          return (
            <button
              key={s.n}
              type="button"
              disabled={s.n === 3 && (!selectedPlan || !selectedOs || !hostnameValid)}
              onClick={() => setStep(s.n)}
              className={cn(
                'flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-left transition',
                active && 'bg-primary-50 dark:bg-primary-500/15',
                !active && 'hover:bg-slate-50 dark:hover:bg-slate-800/50',
              )}
            >
              <span
                className={cn(
                  'flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold',
                  active && 'bg-primary-500 text-white',
                  done && 'bg-emerald-500 text-white',
                  !active && !done && 'border border-border bg-app text-slate-500',
                )}
              >
                {done ? <Check className="h-3.5 w-3.5" /> : s.n}
              </span>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Bước {s.n}</p>
                <p className={cn('text-xs font-semibold', active && 'text-primary-600 dark:text-primary-400')}>
                  {s.label}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Main 2-Column Content */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          {/* STEP 1: Select Plan */}
          {step === 1 && (
            <section className="space-y-4 rounded-xl border border-border bg-surface p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="flex items-center gap-2 text-base font-bold">
                  <Server className="h-4 w-4 text-primary-500" /> 1. Chọn gói máy chủ
                </h2>
                <div className="flex gap-1.5">
                  {(['ALL', 'KVM', 'NAT'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setPlanFilter(t)}
                      className={cn(
                        'h-8 rounded-full px-3 text-xs font-semibold active:scale-95',
                        planFilter === t
                          ? 'bg-primary-500 text-white'
                          : 'glass-hover border border-border bg-app text-slate-600 dark:text-slate-300',
                      )}
                    >
                      {t === 'ALL' ? 'Tất cả' : t}
                    </button>
                  ))}
                </div>
              </div>

              {plansLoading ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="h-32 animate-pulse rounded-xl bg-app" />
                  ))}
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {filteredPlans.map((p) => {
                    const disabled = p.availableStock <= 0;
                    const active = selectedPlan?.id === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        disabled={disabled}
                        onClick={() => setSelectedPlanId(p.id)}
                        className={cn(
                          'flex flex-col justify-between rounded-xl border p-4 text-left transition',
                          active
                            ? 'border-primary-500 bg-primary-50/60 ring-1 ring-primary-500 dark:bg-primary-500/10'
                            : 'border-border bg-app hover:border-primary-500/40',
                          disabled && 'cursor-not-allowed opacity-50',
                        )}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold">{p.name}</span>
                            <span className="rounded bg-primary-50 px-2 py-0.5 text-[10px] font-bold text-primary-600 dark:bg-primary-500/15 dark:text-primary-400">
                              {p.vmType}
                            </span>
                          </div>
                          <p className="mt-1.5 text-xs text-slate-500">
                            {p.vcpu} vCPU · {p.ramMb} MB RAM · {p.diskGb} GB NVMe · {p.bandwidthMbps} Mbps
                          </p>
                        </div>

                        <div className="mt-4 flex items-baseline justify-between border-t border-border pt-3">
                          <span className="text-base font-bold text-primary-500">
                            {formatVnd(p.priceMonthly)}
                            <span className="text-xs font-normal text-slate-500">/tháng</span>
                          </span>
                          <span className={cn('text-xs font-medium', disabled ? 'text-red-500' : 'text-emerald-600 dark:text-emerald-400')}>
                            {disabled ? 'Hết IP' : `Còn ${p.availableStock} máy`}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  disabled={!selectedPlan || selectedPlan.availableStock <= 0}
                  onClick={() => setStep(2)}
                  className="inline-flex h-10 items-center gap-2 rounded-full bg-primary-500 px-5 text-sm font-semibold text-white hover:bg-primary-600 disabled:opacity-50 active:scale-95 transition-[background-color,box-shadow,transform] duration-200 dark:bg-white dark:text-[#0B0E0F] dark:hover:bg-slate-200"
                >
                  Tiếp tục cấu hình <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </section>
          )}

          {/* STEP 2: Configure OS, Hostname, Duration, SSH Key */}
          {step === 2 && (
            <div className="space-y-5">
              {/* 1. OS */}
              <section className="rounded-xl border border-border bg-surface p-6">
                <div className="flex items-center justify-between">
                  <h2 className="flex items-center gap-2 text-base font-bold">
                    <Terminal className="h-4 w-4 text-primary-500" /> 1. Chọn Hệ điều hành (OS Image)
                  </h2>
                  <span className="text-xs text-slate-500">Đổi lại OS miễn phí bất kỳ lúc nào</span>
                </div>
                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  {compatibleOs.map((os) => {
                    const active = selectedOs?.id === os.id;
                    return (
                      <button
                        key={os.id}
                        type="button"
                        onClick={() => setSelectedOsId(os.id)}
                        className={cn(
                          'relative flex flex-col rounded-xl border p-4 text-left transition',
                          active
                            ? 'border-primary-500 bg-primary-50/60 ring-1 ring-primary-500 dark:bg-primary-500/10'
                            : 'border-border bg-app hover:border-primary-500/40',
                        )}
                      >
                        {active && (
                          <span className="absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full bg-primary-500 text-white">
                            <Check className="h-3 w-3" />
                          </span>
                        )}
                        <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-surface font-mono text-xs font-bold text-primary-600 dark:text-primary-400">
                          {os.name.slice(0, 2).toUpperCase()}
                        </span>
                        <p className="mt-3 text-sm font-bold">{os.name}</p>
                        <p className="mt-0.5 font-mono text-[11px] text-slate-500">User: {os.defaultUser}</p>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* 2. Hostname */}
              <section className="rounded-xl border border-border bg-surface p-6">
                <div className="flex items-center justify-between">
                  <h2 className="flex items-center gap-2 text-base font-bold">
                    <Cpu className="h-4 w-4 text-primary-500" /> 2. Đặt Hostname máy chủ
                  </h2>
                  {hostnameValid && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Hợp lệ
                    </span>
                  )}
                </div>
                <input
                  value={hostname}
                  onChange={(e) => setHostname(e.target.value.toLowerCase())}
                  placeholder="my-student-vps"
                  className="mt-3 h-10 w-full rounded-lg border border-border bg-app px-3 font-mono text-sm outline-none focus:ring-2 focus:ring-primary-500"
                />
                {!hostnameValid ? (
                  <p className="mt-1.5 text-xs text-red-500">
                    Chỉ dùng chữ thường a–z, số 0–9, dấu gạch ngang (không ở đầu hoặc cuối).
                  </p>
                ) : (
                  <p className="mt-1.5 text-xs text-slate-500">
                    Chỉ chứa chữ thường a–z, chữ số 0–9 và dấu gạch ngang (-). Không dấu cách.
                  </p>
                )}
              </section>

              {/* 3. Billing Cycle */}
              <section className="rounded-xl border border-border bg-surface p-6">
                <h2 className="flex items-center gap-2 text-base font-bold">
                  <Clock className="h-4 w-4 text-primary-500" /> 3. Chọn Thời hạn thuê (Chu kỳ thanh toán)
                </h2>
                <div className="mt-4 grid gap-3 sm:grid-cols-4">
                  {MONTHS_OPTIONS.map((m) => {
                    const active = months === m;
                    const priceForMonths = Math.floor((unitPrice * m * (100 - discountPct)) / 100);
                    return (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setMonths(m)}
                        className={cn(
                          'rounded-xl border p-3.5 text-left transition',
                          active
                            ? 'border-primary-500 bg-primary-50/60 ring-1 ring-primary-500 dark:bg-primary-500/10'
                            : 'border-border bg-app hover:border-primary-500/40',
                        )}
                      >
                        <p className="text-xs font-semibold text-slate-500">{m} tháng</p>
                        <p className="mt-1.5 text-base font-bold text-primary-500">{formatVnd(priceForMonths)}</p>
                        <p className="mt-0.5 text-[11px] text-slate-400">
                          {formatVnd(Math.floor(priceForMonths / m))}/tháng
                        </p>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* 4. SSH Key */}
              <section className="rounded-xl border border-border bg-surface p-6">
                <h2 className="flex items-center gap-2 text-base font-bold">
                  <KeyRound className="h-4 w-4 text-primary-500" /> 4. Cấu hình SSH Public Key (Tùy chọn)
                </h2>
                <textarea
                  rows={3}
                  value={sshPublicKey}
                  onChange={(e) => setSshPublicKey(e.target.value)}
                  placeholder="ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAA..."
                  className="mt-3 w-full rounded-xl border border-border bg-app p-3 font-mono text-xs outline-none focus:ring-2 focus:ring-primary-500"
                />
                <p className="mt-2 text-xs text-slate-500">
                  Nếu để trống, mật khẩu tài khoản mặc định ngẫu nhiên 16 ký tự sẽ được cấp và hiển thị trong trang quản
                  lý VPS.
                </p>
              </section>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="glass-hover inline-flex h-10 items-center gap-1.5 rounded-full border border-border bg-surface px-4 text-sm font-medium hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition-[background-color,box-shadow,transform] duration-200"
                >
                  <ArrowLeft className="h-4 w-4" /> Quay lại chọn gói
                </button>
                <button
                  type="button"
                  disabled={!selectedPlan || !selectedOs || !hostnameValid}
                  onClick={() => setStep(3)}
                  className="inline-flex h-10 items-center gap-2 rounded-full bg-primary-500 px-5 text-sm font-semibold text-white hover:bg-primary-600 disabled:opacity-50 active:scale-95 transition-[background-color,box-shadow,transform] duration-200 dark:bg-white dark:text-[#0B0E0F] dark:hover:bg-slate-200"
                >
                  Kiểm tra &amp; Xác nhận thanh toán <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: Confirm & Submit */}
          {step === 3 && (
            <section className="space-y-5 rounded-xl border border-border bg-surface p-6">
              <h2 className="flex items-center gap-2 text-base font-bold">
                <ShieldCheck className="h-4 w-4 text-primary-500" /> Xác nhận thông tin đơn hàng
              </h2>

              <dl className="grid gap-3 rounded-xl border border-border bg-app p-4 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs text-slate-500">Gói VPS</dt>
                  <dd className="mt-0.5 font-semibold">
                    {selectedPlan?.name} ({selectedPlan?.vmType})
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Hệ điều hành</dt>
                  <dd className="mt-0.5 font-semibold">{selectedOs?.name}</dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Hostname</dt>
                  <dd className="mt-0.5 font-mono font-semibold">{hostname}</dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Thời hạn</dt>
                  <dd className="mt-0.5 font-semibold">{months} tháng</dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-xs text-slate-500">SSH Public Key</dt>
                  <dd className="mt-0.5 truncate font-mono text-xs">
                    {sshPublicKey.trim() || 'Không dùng (dùng mật khẩu tự sinh)'}
                  </dd>
                </div>
              </dl>

              <label className="flex items-start gap-2.5 rounded-xl border border-border bg-app p-3.5 text-xs">
                <input
                  type="checkbox"
                  checked={acceptedTos}
                  onChange={(e) => setAcceptedTos(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded accent-primary-500"
                />
                <span className="text-slate-600 dark:text-slate-300">
                  Tôi cam kết không sử dụng VPS cho mục đích đào coin, DDoS, scan mạng hoặc phát tán spam. IP sẽ được
                  giữ chỗ trong 15 phút ngay khi tạo đơn.
                </span>
              </label>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="glass-hover inline-flex h-10 items-center gap-1.5 rounded-full border border-border bg-surface px-4 text-sm font-medium hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition-[background-color,box-shadow,transform] duration-200"
                >
                  <ArrowLeft className="h-4 w-4" /> Quay lại cấu hình
                </button>
                <button
                  type="button"
                  disabled={!canSubmit || createOrder.isPending}
                  onClick={() => void handleCreateOrder()}
                  className="inline-flex h-11 items-center gap-2 rounded-full bg-primary-500 px-6 text-sm font-semibold text-white hover:bg-primary-600 disabled:opacity-50 active:scale-95 transition-[background-color,box-shadow,transform] duration-200 dark:bg-white dark:text-[#0B0E0F] dark:hover:bg-slate-200"
                >
                  <Zap className="h-4 w-4" />
                  {createOrder.isPending ? 'Đang tạo đơn...' : 'Tạo đơn & Thanh toán VietQR'}
                </button>
              </div>
            </section>
          )}
        </div>

        {/* Right: Sticky Summary */}
        <aside className="space-y-4 lg:col-span-4">
          <div className="rounded-xl border border-border bg-surface p-5 lg:sticky lg:top-20">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold">Tóm tắt đơn hàng</h2>
              <ShoppingBag className="h-4 w-4 text-primary-500" />
            </div>

            {selectedPlan && (
              <div className="mt-4 rounded-xl border border-primary-500/20 bg-primary-50/60 p-4 dark:bg-primary-500/10">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-primary-700 dark:text-primary-400">{selectedPlan.name}</span>
                  <span className="rounded bg-surface px-2 py-0.5 text-[10px] font-bold text-primary-600">
                    {selectedPlan.vmType}
                  </span>
                </div>
                <ul className="mt-2 space-y-1 text-xs text-slate-600 dark:text-slate-300">
                  <li>• {selectedPlan.vcpu} vCPU · {selectedPlan.ramMb} MB RAM</li>
                  <li>• {selectedPlan.diskGb} GB SSD NVMe · {selectedPlan.bandwidthMbps} Mbps</li>
                </ul>
              </div>
            )}

            <dl className="mt-4 space-y-2 border-b border-border pb-4 text-xs">
              <div className="flex justify-between">
                <dt className="text-slate-500">Hệ điều hành:</dt>
                <dd className="font-semibold">{selectedOs?.name ?? '—'}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Hostname:</dt>
                <dd className="font-mono font-semibold">{hostname || '—'}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Thời hạn:</dt>
                <dd className="font-semibold">{months} tháng</dd>
              </div>
            </dl>

            <dl className="mt-4 space-y-2 text-xs">
              <div className="flex justify-between">
                <dt className="text-slate-500">Giá gốc ({months} tháng):</dt>
                <dd className="font-mono">{formatVnd(gross)}</dd>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                  <dt>Ưu đãi sinh viên (−{discountPct}%):</dt>
                  <dd className="font-mono font-semibold">−{formatVnd(discountAmount)}</dd>
                </div>
              )}
              <div className="flex items-baseline justify-between border-t border-border pt-3">
                <dt className="text-sm font-bold">Tổng thanh toán:</dt>
                <dd className="text-2xl font-bold text-primary-500">{formatVnd(totalAmount)}</dd>
              </div>
            </dl>

            <button
              type="button"
              disabled={
                (step === 1 && (!selectedPlan || selectedPlan.availableStock <= 0)) ||
                (step === 2 && (!selectedPlan || !selectedOs || !hostnameValid)) ||
                (step === 3 && (!canSubmit || createOrder.isPending))
              }
              onClick={() => {
                if (step < 3) setStep((step + 1) as 2 | 3);
                else void handleCreateOrder();
              }}
              className="mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-full bg-primary-500 text-sm font-semibold text-white hover:bg-primary-600 disabled:opacity-50 active:scale-95 transition-[background-color,box-shadow,transform] duration-200 dark:bg-white dark:text-[#0B0E0F] dark:hover:bg-slate-200"
            >
              <Zap className="h-4 w-4" />
              {step < 3
                ? 'Tiếp tục'
                : createOrder.isPending
                  ? 'Đang tạo đơn...'
                  : 'Tiến hành thanh toán'}
            </button>

            <div className="mt-4 grid grid-cols-3 gap-2 border-t border-border pt-3 text-center text-[11px] text-slate-500">
              <span>Cấp sau ~60s</span>
              <span>VietQR tự động</span>
              <span>Giữ IP 15 phút</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}