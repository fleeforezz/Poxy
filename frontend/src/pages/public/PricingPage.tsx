import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, RefreshCw } from 'lucide-react';
import type { VmType } from '@/api/types';
import { usePlans } from '@/hooks/useQueries';
import { cn, formatVnd } from '@/lib/format';

export function PricingPage() {
  const { data: plans, isLoading, isError, refetch } = usePlans();
  const [filter, setFilter] = useState<'ALL' | VmType>('ALL');

  const filtered = plans?.filter((p) => filter === 'ALL' || p.vmType === filter) ?? [];

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <div className="text-center">
        <h1 className="text-3xl font-bold">Bảng giá VPS</h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          Dùng email <code className="font-mono text-primary-500">.edu.vn</code> để tự động giảm giá sinh viên khi tạo đơn.
        </p>
      </div>

      <div className="mt-8 flex justify-center gap-2">
        {(['ALL', 'KVM', 'NAT'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setFilter(t)}
            className={cn(
              'rounded-lg px-4 py-2 text-sm font-medium',
              filter === t
                ? 'bg-primary-500 text-white'
                : 'border border-border bg-surface text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800',
            )}
          >
            {t === 'ALL' ? 'Tất cả' : t === 'KVM' ? 'KVM (IP riêng)' : 'NAT (Siêu rẻ)'}
          </button>
        ))}
      </div>

      {isLoading && (
        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {[1, 2, 3].map((i) => <div key={i} className="h-72 animate-pulse rounded-xl bg-surface" />)}
        </div>
      )}

      {isError && (
        <div className="mt-10 rounded-xl border border-border bg-surface p-8 text-center">
          <p className="text-sm text-red-500">Không tải được bảng giá từ máy chủ.</p>
          <button
            type="button"
            onClick={() => void refetch()}
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-primary-500 px-4 py-2 text-sm text-white"
          >
            <RefreshCw className="h-4 w-4" /> Thử lại
          </button>
        </div>
      )}

      {!isLoading && !isError && (
        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {filtered.map((p) => {
            const outOfStock = p.availableStock <= 0;
            return (
              <div key={p.id} className="flex flex-col rounded-xl border border-border bg-surface p-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold">{p.name}</h3>
                  <span className="rounded-full bg-primary-50 px-2.5 py-0.5 text-xs font-medium text-primary-600 dark:bg-primary-500/15 dark:text-primary-400">
                    {p.vmType}
                  </span>
                </div>
                <div className="mt-4 flex items-baseline gap-2">
                  <span className="text-3xl font-bold">{formatVnd(p.priceMonthly)}</span>
                  <span className="text-sm text-slate-500">/tháng</span>
                </div>
                {p.studentDiscountPct > 0 && (
                  <p className="mt-1 text-xs font-medium text-cyan-600 dark:text-cyan-400">
                    Giảm {p.studentDiscountPct}% cho tài khoản sinh viên
                  </p>
                )}
                <ul className="mt-5 flex-1 space-y-2 text-sm text-slate-600 dark:text-slate-300">
                  <li className="flex items-center gap-2"><Check className="h-4 w-4 text-emerald-500" /> {p.vcpu} vCPU</li>
                  <li className="flex items-center gap-2"><Check className="h-4 w-4 text-emerald-500" /> {p.ramMb} MB RAM</li>
                  <li className="flex items-center gap-2"><Check className="h-4 w-4 text-emerald-500" /> {p.diskGb} GB SSD</li>
                  <li className="flex items-center gap-2"><Check className="h-4 w-4 text-emerald-500" /> {p.bandwidthMbps} Mbps</li>
                </ul>
                <div className="mt-4 text-xs text-slate-500">
                  {outOfStock ? 'Hết IP khả dụng' : `Còn ${p.availableStock} máy trống`}
                </div>
                <Link
                  to={outOfStock ? '#' : `/app/vps/new?planId=${p.id}`}
                  aria-disabled={outOfStock}
                  className={cn(
                    'mt-3 flex h-10 items-center justify-center rounded-lg text-sm font-medium text-white',
                    outOfStock ? 'pointer-events-none bg-slate-400' : 'bg-primary-500 hover:bg-primary-600',
                  )}
                >
                  {outOfStock ? 'Hết hàng' : 'Thuê ngay'}
                </Link>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
