import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Check } from 'lucide-react';
import { useCreateOrder, useOsTemplates, usePlans } from '@/hooks/useQueries';
import { useAuthStore } from '@/stores/auth.store';
import { cn, formatVnd } from '@/lib/format';

const MONTHS_OPTIONS = [1, 3, 6, 12];
const HOSTNAME_REGEX = /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/;

export function CheckoutPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const { data: plans, isLoading: plansLoading } = usePlans();
  const { data: templates } = useOsTemplates();
  const createOrder = useCreateOrder();

  const [selectedPlanId, setSelectedPlanId] = useState<string>(params.get('planId') ?? '');
  const [selectedOsId, setSelectedOsId] = useState<string>('');
  const [hostname, setHostname] = useState('my-student-vps');
  const [sshPublicKey, setSshPublicKey] = useState('');
  const [months, setMonths] = useState(1);

  const selectedPlan = plans?.find((p) => p.id === selectedPlanId) ?? plans?.find((p) => p.availableStock > 0);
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
  const gross = selectedPlan ? selectedPlan.priceMonthly * months : 0;
  const discountPct = user?.studentVerified && selectedPlan ? selectedPlan.studentDiscountPct : 0;
  const totalAmount = Math.floor((gross * (100 - discountPct)) / 100);

  const handleCreateOrder = async () => {
    if (!selectedPlan || !selectedOs || !hostnameValid) return;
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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Thuê VPS mới</h1>
        <p className="text-sm text-slate-500">Chọn cấu hình, tạo đơn hàng và thanh toán VietQR để kích hoạt tự động.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* 1. Chọn gói */}
          <section className="rounded-xl border border-border bg-surface p-5">
            <h2 className="text-base font-semibold">1. Chọn gói VPS</h2>
            {plansLoading ? (
              <div className="mt-4 h-28 animate-pulse rounded-lg bg-app" />
            ) : (
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {plans?.map((p) => {
                  const disabled = p.availableStock <= 0;
                  const active = selectedPlan?.id === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      disabled={disabled}
                      onClick={() => setSelectedPlanId(p.id)}
                      className={cn(
                        'flex flex-col rounded-xl border p-4 text-left transition',
                        active
                          ? 'border-primary-500 bg-primary-50/60 dark:bg-primary-500/10'
                          : 'border-border hover:border-primary-500/50',
                        disabled && 'cursor-not-allowed opacity-50',
                      )}
                    >
                      <div className="flex w-full items-center justify-between">
                        <span className="font-semibold">{p.name}</span>
                        <span className="text-xs font-medium text-primary-500">{p.vmType}</span>
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        {p.vcpu} vCPU • {p.ramMb} MB RAM • {p.diskGb} GB SSD
                      </p>
                      <div className="mt-3 flex w-full items-baseline justify-between">
                        <span className="font-bold">{formatVnd(p.priceMonthly)}/tháng</span>
                        <span className="text-xs text-slate-500">
                          {disabled ? 'Hết IP' : `Còn ${p.availableStock}`}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* 2. Hệ điều hành */}
          <section className="rounded-xl border border-border bg-surface p-5">
            <h2 className="text-base font-semibold">2. Chọn hệ điều hành</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {compatibleOs.map((os) => (
                <button
                  key={os.id}
                  type="button"
                  onClick={() => setSelectedOsId(os.id)}
                  className={cn(
                    'flex items-center justify-between rounded-xl border p-3.5 text-left',
                    selectedOs?.id === os.id
                      ? 'border-primary-500 bg-primary-50/60 dark:bg-primary-500/10'
                      : 'border-border hover:border-primary-500/50',
                  )}
                >
                  <div>
                    <p className="text-sm font-semibold">{os.name}</p>
                    <p className="font-mono text-xs text-slate-500">User: {os.defaultUser}</p>
                  </div>
                  {selectedOs?.id === os.id && <Check className="h-4 w-4 text-primary-500" />}
                </button>
              ))}
            </div>
          </section>

          {/* 3. Cấu hình & Thời hạn */}
          <section className="space-y-4 rounded-xl border border-border bg-surface p-5">
            <h2 className="text-base font-semibold">3. Cấu hình &amp; Thời hạn</h2>
            <div>
              <label className="block text-sm font-medium">Hostname</label>
              <input
                value={hostname}
                onChange={(e) => setHostname(e.target.value.toLowerCase())}
                className="mt-1.5 h-10 w-full rounded-lg border border-border bg-app px-3 font-mono text-sm outline-none focus:ring-2 focus:ring-primary-500"
              />
              {!hostnameValid && (
                <p className="mt-1 text-xs text-red-500">
                  Chỉ dùng chữ thường a–z, số 0–9, dấu gạch ngang (không ở đầu/cuối).
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium">Thời hạn thuê</label>
              <div className="mt-2 grid grid-cols-4 gap-2">
                {MONTHS_OPTIONS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMonths(m)}
                    className={cn(
                      'h-10 rounded-lg border text-sm font-medium',
                      months === m
                        ? 'border-primary-500 bg-primary-500 text-white'
                        : 'border-border bg-app hover:border-primary-500/50',
                    )}
                  >
                    {m} tháng
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium">SSH Public Key (tùy chọn)</label>
              <textarea
                rows={2}
                value={sshPublicKey}
                onChange={(e) => setSshPublicKey(e.target.value)}
                placeholder="ssh-ed25519 AAAA..."
                className="mt-1.5 w-full rounded-lg border border-border bg-app p-3 font-mono text-xs outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>
          </section>
        </div>

        {/* Summary */}
        <aside className="h-fit rounded-xl border border-border bg-surface p-5 lg:sticky lg:top-20">
          <h2 className="text-base font-semibold">Tóm tắt đơn hàng</h2>
          <dl className="mt-4 space-y-2.5 text-sm">
            <div className="flex justify-between">
              <dt className="text-slate-500">Gói VPS</dt>
              <dd className="font-medium">{selectedPlan?.name ?? '—'}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Hệ điều hành</dt>
              <dd className="font-medium">{selectedOs?.name ?? '—'}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Thời hạn</dt>
              <dd className="font-medium">{months} tháng</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Tạm tính</dt>
              <dd>{formatVnd(gross)}</dd>
            </div>
            {discountPct > 0 && (
              <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                <dt>Ưu đãi sinh viên</dt>
                <dd>−{discountPct}%</dd>
              </div>
            )}
            <div className="flex justify-between border-t border-border pt-3 text-base font-bold">
              <dt>Tổng thanh toán</dt>
              <dd className="text-primary-500">{formatVnd(totalAmount)}</dd>
            </div>
          </dl>

          <p className="mt-4 text-xs text-slate-500">
            IP được giữ chỗ trong 15 phút sau khi tạo đơn. VPS tự động kích hoạt sau khi thanh toán thành công.
          </p>

          <button
            type="button"
            disabled={!selectedPlan || !selectedOs || !hostnameValid || createOrder.isPending}
            onClick={() => void handleCreateOrder()}
            className="mt-4 h-11 w-full rounded-lg bg-primary-500 text-sm font-semibold text-white hover:bg-primary-600 disabled:opacity-50"
          >
            {createOrder.isPending ? 'Đang tạo đơn...' : 'Tạo đơn & Thanh toán'}
          </button>
        </aside>
      </div>
    </div>
  );
}
