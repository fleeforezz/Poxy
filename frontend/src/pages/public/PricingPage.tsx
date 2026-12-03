import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  Check,
  ChevronDown,
  GraduationCap,
  HelpCircle,
  Info,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { PlanView, VmType } from '@/api/types';
import { EASE_OUT, FadeIn, StaggerGrid } from '@/components/ui/Motion';
import { usePlans } from '@/hooks/useQueries';
import { cn, formatVnd } from '@/lib/format';

const PRICING_FAQS = [
  {
    q: 'Tôi không có thẻ Visa, thanh toán VietQR như thế nào?',
    a: 'Khi tạo đơn hàng, hệ thống tự động sinh mã VietQR với đúng số tiền và mã đơn. Bạn mở app ngân hàng hoặc ví MoMo/ZaloPay quét mã là hệ thống tự xác nhận trong vài giây.',
  },
  {
    q: 'VPS NAT khác VPS KVM IPv4 Dedicated thế nào?',
    a: 'VPS NAT dùng chung 1 IPv4 public và cấp dải port riêng để tiết kiệm chi phí, phù hợp chạy bot hoặc test web. VPS KVM Dedicated có 1 IPv4 riêng hoàn toàn, mở mọi port 1–65535 và cài Docker mượt mà.',
  },
  {
    q: 'Nếu lỡ làm hỏng hệ điều hành (OS), tôi có tự cài lại được không?',
    a: 'Được. Trong trang quản lý VPS có sẵn mục Cài lại OS (1-Click) và Serial Terminal (xterm.js) giúp bạn tự cứu hộ hoặc cài mới lại hệ điều hành bất cứ lúc nào.',
  },
  {
    q: 'Chính sách hoàn tiền nếu server không phù hợp?',
    a: 'Nếu VPS gặp lỗi phần cứng/hạ tầng từ phía Kiro và không thể khắc phục, bạn sẽ được hoàn tiền hoặc đổi sang node khác tương đương.',
  },
];

function PlanGridCard({
  plan,
  featured,
  months,
}: {
  plan: PlanView;
  featured: boolean;
  months: 1 | 3;
}) {
  const soldOut = plan.availableStock <= 0;
  const lowStock = plan.availableStock > 0 && plan.availableStock <= 3;
  const hasDiscount = plan.studentDiscountPct > 0;
  const unitPrice = hasDiscount
    ? Math.floor((plan.priceMonthly * (100 - plan.studentDiscountPct)) / 100)
    : plan.priceMonthly;
  const displayPrice = unitPrice * months;
  const originalPrice = plan.priceMonthly * months;

  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 20 },
        visible: { opacity: 1, y: 0, transition: { duration: 0.45, ease: EASE_OUT } },
      }}
      whileHover={{ y: -4, transition: { duration: 0.2 } }}
      className={cn(
        'relative flex flex-col overflow-hidden rounded-3xl border bg-surface p-7 transition-shadow duration-300',
        featured
          ? 'border-primary-500/35 shadow-xl shadow-primary-500/10 dark:border-white/20 dark:shadow-black/50'
          : 'border-border shadow-sm hover:shadow-md dark:border-white/[0.08]',
        soldOut && 'opacity-80',
      )}
    >
      {featured && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(85%_55%_at_50%_100%,rgba(200,162,90,0.22),transparent)]"
        />
      )}

      <div className="relative z-10 flex flex-1 flex-col">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold">{plan.name}</h3>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="playfair-display text-4xl tracking-tight text-slate-900 dark:text-white">
                {formatVnd(displayPrice)}
              </span>
              <span className="text-xs text-slate-400">/ {months === 1 ? 'tháng' : '3 tháng'}</span>
            </div>
            {hasDiscount && (
              <p className="mt-0.5 text-xs text-slate-400 line-through">{formatVnd(originalPrice)}</p>
            )}
          </div>
          {featured && (
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-white">
              <Sparkles className="h-4 w-4" />
            </span>
          )}
        </div>

        <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
          {plan.vmType === 'NAT'
            ? 'Gói tiết kiệm tối đa cho học tập, chạy bot nhẹ và thực hành lệnh Linux.'
            : 'Môi trường ảo hóa KVM độc lập, hỗ trợ chạy Docker, web app và đồ án.'}
        </p>

        <div className="mt-4 flex items-center justify-between border-b border-border pb-4">
          <div className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
            <span
              className={cn(
                'relative inline-flex h-5 w-9 shrink-0 items-center rounded-full',
                hasDiscount ? 'bg-[#8FA663]' : 'bg-slate-300 dark:bg-white/15',
              )}
            >
              <span
                className={cn(
                  'inline-block size-3.5 rounded-full bg-white shadow',
                  hasDiscount ? 'translate-x-[18px]' : 'translate-x-1',
                )}
              />
            </span>
            <span>{hasDiscount ? `Ưu đãi sinh viên −${plan.studentDiscountPct}%` : 'Giá tiêu chuẩn'}</span>
          </div>
          <span className="font-mono text-[11px] text-slate-400">{plan.code}</span>
        </div>

        <p className="mt-4 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
          Cấu hình &amp; Tính năng
        </p>
        <ul className="mt-3 flex-1 space-y-2.5 text-xs text-slate-600 dark:text-slate-300">
          <li className="flex items-center gap-2">
            <Check className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span>{plan.vcpu} vCPU hiệu năng cao</span>
          </li>
          <li className="flex items-center gap-2">
            <Check className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span>
              {plan.ramMb >= 1024 ? `${(plan.ramMb / 1024).toFixed(0)} GB` : `${plan.ramMb} MB`} RAM DDR4
            </span>
          </li>
          <li className="flex items-center gap-2">
            <Check className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span>{plan.diskGb} GB SSD NVMe</span>
          </li>
          <li className="flex items-center gap-2">
            <Check className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span>Băng thông {plan.bandwidthMbps} Mbps</span>
          </li>
          <li className="flex items-center gap-2">
            <Check className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span>{plan.vmType === 'NAT' ? 'Shared IPv4 + NAT' : '1 IPv4 Dedicated'}</span>
          </li>
          <li className="flex items-center gap-2">
            <Check className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span>
              {soldOut ? 'Hết hàng' : lowStock ? `Sắp hết (còn ${plan.availableStock} máy)` : `Còn ${plan.availableStock} máy`}
            </span>
          </li>
        </ul>

        <Link
          to={soldOut ? '#' : `/app/vps/new?planId=${plan.id}`}
          aria-disabled={soldOut}
          className={cn(
            'mt-6 flex h-10 items-center justify-center gap-1.5 rounded-full text-xs font-semibold transition-[background-color,box-shadow,transform] duration-200 active:scale-95',
            soldOut && 'pointer-events-none bg-slate-200 text-slate-400 dark:bg-white/5 dark:text-slate-500',
            !soldOut &&
              featured &&
              'bg-primary-500 text-white shadow-sm hover:bg-primary-600 dark:bg-white dark:text-[#0B0E0F] dark:hover:bg-slate-200',
            !soldOut &&
              !featured &&
              'glass-hover bg-slate-100 text-slate-800 dark:bg-white/[0.08] dark:text-slate-100',
          )}
        >
          {soldOut ? 'Tạm hết hàng' : featured ? 'Thuê gói này ngay →' : 'Thuê ngay →'}
        </Link>
      </div>
    </motion.div>
  );
}

export function PricingPage() {
  const { data: plans, isLoading, isError, refetch } = usePlans();
  const [filter, setFilter] = useState<'ALL' | VmType>('ALL');
  const [months, setMonths] = useState<1 | 3>(1);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const filtered = plans?.filter((p) => filter === 'ALL' || p.vmType === filter) ?? [];
  const comparePlans = (plans ?? []).slice(0, 4);
  const featuredId = filtered.find((p) => p.vmType === 'KVM' && p.availableStock > 0)?.id ?? filtered[0]?.id;

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-12">
      {/* Header */}
      <FadeIn className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="playfair-display text-3xl tracking-tight text-slate-900 dark:text-white md:text-5xl">
            Bảng giá VPS Sinh Viên — <span className="text-primary-600 dark:text-[#E0B452]">Minh bạch &amp; Tiết kiệm</span>
          </h1>
          <p className="mt-3 max-w-2xl text-sm text-slate-600 dark:text-slate-400">
            Không phí ẩn, không bắt buộc thẻ tín dụng quốc tế. Thanh toán quét mã VietQR tự động kích hoạt máy chỉ sau
            60 giây.
          </p>
        </div>
        <span className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3.5 py-1.5 text-xs font-medium text-slate-600 dark:border-white/10 dark:text-slate-300">
          <span className="h-2 w-2 rounded-full bg-emerald-500" /> Hạ tầng Proxmox VE · Hỗ trợ IPv4
        </span>
      </FadeIn>

      {/* Student Discount Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-primary-500/25 bg-primary-50/70 p-4 dark:bg-primary-500/10">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary-500 text-white">
            <GraduationCap className="h-5 w-5" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-semibold">Tự động giảm thêm 20% sinh viên</p>
              <span className="rounded bg-primary-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-primary-600 dark:text-primary-400">
                EDU AUTO-PASS
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
              Dùng email trường đại học (<code className="font-mono text-primary-600 dark:text-primary-400">*.edu.vn</code>)
              khi đăng ký/thanh toán. Hệ thống tự động trừ tiền ngay, không cần chờ duyệt thủ công.
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-lg border border-primary-500/20 bg-surface px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200">
          <ShieldCheck className="h-4 w-4 text-emerald-500" /> Áp dụng mọi kỳ gia hạn
        </span>
      </div>

      {/* Filter Tabs + Cycle Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          {(
            [
              ['ALL', 'Tất cả gói'],
              ['KVM', 'KVM Dedicated IPv4'],
              ['NAT', 'VPS NAT Siêu Rẻ'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={cn(
                'inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-semibold transition-[background-color,box-shadow,transform] duration-200 active:scale-95',
                filter === key
                  ? 'bg-primary-500 text-white shadow-sm shadow-primary-500/25'
                  : 'glass-hover border border-slate-200/70 bg-white/60 text-slate-600 backdrop-blur-sm dark:border-white/10 dark:bg-white/[0.06] dark:text-slate-300',
              )}
            >
              {label}
              {key === 'NAT' && (
                <span
                  className={cn(
                    'rounded-full px-1.5 py-0.5 text-[10px]',
                    filter === 'NAT' ? 'bg-white/20 text-white' : 'bg-amber-500/15 text-amber-600',
                  )}
                >
                  TIẾT KIỆM
                </span>
              )}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1 rounded-full border border-slate-200/70 bg-white/60 p-1 text-xs backdrop-blur-sm dark:border-white/10 dark:bg-white/[0.06]">
          <button
            type="button"
            onClick={() => setMonths(1)}
            className={cn(
              'rounded-full px-3.5 py-1.5 font-semibold transition-[background-color,box-shadow,transform] duration-200 active:scale-95',
              months === 1 ? 'bg-primary-500 text-white shadow-sm shadow-primary-500/25' : 'glass-hover text-slate-600 dark:text-slate-300',
            )}
          >
            Theo tháng
          </button>
          <button
            type="button"
            onClick={() => setMonths(3)}
            className={cn(
              'rounded-full px-3.5 py-1.5 font-semibold transition-[background-color,box-shadow,transform] duration-200 active:scale-95',
              months === 3 ? 'bg-primary-500 text-white shadow-sm shadow-primary-500/25' : 'glass-hover text-slate-600 dark:text-slate-300',
            )}
          >
            Theo kỳ học (3 tháng)
          </button>
        </div>
      </div>

      {/* NAT vs KVM Info Boxes */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="flex items-start gap-3 rounded-xl border border-amber-500/25 bg-surface p-4">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-500/15 text-amber-600">
            <Info className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-xs font-bold uppercase tracking-wide">VPS NAT IPv4 (Chia sẻ IPv4 + Port riêng)</h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              Dùng chung IPv4 với các máy khác và được cấp sẵn dải port NAT để tiết kiệm chi phí tối đa. Rất phù hợp
              chạy bot Discord/Telegram hoặc học Linux cơ bản.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3 rounded-xl border border-primary-500/25 bg-surface p-4">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-600 dark:bg-primary-500/15 dark:text-primary-400">
            <ShieldCheck className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-xs font-bold uppercase tracking-wide">VPS KVM Dedicated IPv4 (1 IPv4 tĩnh độc quyền)</h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              Mỗi máy có 1 IPv4 riêng hoàn toàn (mở full port 1–65535), chạy nhân Linux độc lập, cài Docker mượt mà và
              phù hợp cho đồ án web/production demo.
            </p>
          </div>
        </div>
      </div>

      {/* Plans Grid */}
      {isLoading ? (
        <div className="grid gap-6 md:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-80 animate-pulse rounded-xl bg-surface" />
          ))}
        </div>
      ) : isError ? (
        <div className="rounded-xl border border-border bg-surface p-8 text-center">
          <p className="text-sm text-red-500">Không tải được bảng giá từ máy chủ.</p>
          <button
            type="button"
            onClick={() => void refetch()}
            className="mt-4 inline-flex h-10 items-center gap-2 rounded-full bg-primary-500 px-4 text-sm font-semibold text-white shadow-sm shadow-primary-500/25 transition-[background-color,box-shadow,transform] duration-200 hover:bg-primary-600 active:scale-95 dark:bg-white dark:text-[#0B0E0F] dark:hover:bg-slate-200"
          >
            <RefreshCw className="h-4 w-4" /> Thử lại
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-surface p-10 text-center text-sm text-slate-500">
          Chưa có gói nào thuộc phân khúc này.
        </div>
      ) : (
        <StaggerGrid className="grid gap-6 md:grid-cols-3">
          {filtered.map((plan) => (
            <PlanGridCard key={plan.id} plan={plan} featured={plan.id === featuredId} months={months} />
          ))}
        </StaggerGrid>
      )}

      {/* Detailed Comparison Table */}
      {comparePlans.length > 0 && (
        <section className="space-y-4 pt-4">
          <div>
            <h2 className="text-2xl font-bold">So sánh chi tiết thông số kỹ thuật</h2>
            <p className="mt-1 text-sm text-slate-500">
              Đối chiếu trực quan giúp bạn chọn đúng tài nguyên thực sự cần, không lãng phí chi phí.
            </p>
          </div>

          <div className="overflow-x-auto rounded-xl border border-border bg-surface">
            <table className="w-full min-w-[640px] text-left text-xs">
              <thead className="border-b border-border bg-app/60">
                <tr>
                  <th className="px-4 py-3.5 text-sm font-semibold">Tính năng kỹ thuật</th>
                  {comparePlans.map((p) => (
                    <th key={p.id} className="px-4 py-3.5 text-center">
                      <p className="text-sm font-bold text-primary-600 dark:text-primary-400">{p.name}</p>
                      <p className="font-normal text-slate-500">{formatVnd(p.priceMonthly)}/tháng</p>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                <tr className="bg-app/40 font-semibold text-slate-500">
                  <td colSpan={comparePlans.length + 1} className="px-4 py-2">
                    1. CẤU HÌNH PHẦN CỨNG MÁY CHỦ
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">Số nhân xử lý (vCPU)</td>
                  {comparePlans.map((p) => (
                    <td key={p.id} className="px-4 py-3 text-center font-semibold">
                      {p.vcpu} vCPU
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">Dung lượng RAM</td>
                  {comparePlans.map((p) => (
                    <td key={p.id} className="px-4 py-3 text-center font-semibold">
                      {p.ramMb >= 1024 ? `${p.ramMb / 1024} GB` : `${p.ramMb} MB`}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">Ổ cứng lưu trữ SSD</td>
                  {comparePlans.map((p) => (
                    <td key={p.id} className="px-4 py-3 text-center font-semibold">
                      {p.diskGb} GB NVMe
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">Công nghệ ảo hóa</td>
                  {comparePlans.map((p) => (
                    <td key={p.id} className="px-4 py-3 text-center">
                      {p.vmType === 'NAT' ? 'NAT / Proxmox' : 'KVM (QEMU) Proxmox'}
                    </td>
                  ))}
                </tr>

                <tr className="bg-app/40 font-semibold text-slate-500">
                  <td colSpan={comparePlans.length + 1} className="px-4 py-2">
                    2. MẠNG, ĐỊA CHỈ IP &amp; BĂNG THÔNG
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">Loại địa chỉ IPv4</td>
                  {comparePlans.map((p) => (
                    <td key={p.id} className="px-4 py-3 text-center">
                      <span
                        className={cn(
                          'inline-block rounded px-2 py-0.5 font-medium',
                          p.vmType === 'NAT'
                            ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                            : 'bg-primary-50 text-primary-600 dark:bg-primary-500/15 dark:text-primary-400',
                        )}
                      >
                        {p.vmType === 'NAT' ? 'Shared NAT IPv4' : '1 IPv4 Dedicated'}
                      </span>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">Cổng mạng (Bandwidth)</td>
                  {comparePlans.map((p) => (
                    <td key={p.id} className="px-4 py-3 text-center font-semibold">
                      {p.bandwidthMbps} Mbps
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">Mở port / Firewall</td>
                  {comparePlans.map((p) => (
                    <td key={p.id} className="px-4 py-3 text-center">
                      {p.vmType === 'NAT' ? 'Port được cấp sẵn' : 'Toàn quyền (1–65535)'}
                    </td>
                  ))}
                </tr>

                <tr className="bg-app/40 font-semibold text-slate-500">
                  <td colSpan={comparePlans.length + 1} className="px-4 py-2">
                    3. TÍNH NĂNG QUẢN TRỊ SINH VIÊN
                  </td>
                </tr>
                {['Web Console (xterm.js) trực tiếp', 'Cài lại OS 1-Click (Ubuntu, Debian...)', 'Hỗ trợ kỹ thuật sinh viên'].map(
                  (feat) => (
                    <tr key={feat}>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{feat}</td>
                      {comparePlans.map((p) => (
                        <td key={p.id} className="px-4 py-3 text-center">
                          <Check className="mx-auto h-4 w-4 text-emerald-500" />
                        </td>
                      ))}
                    </tr>
                  ),
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Course Recommendations + FAQ */}
      <section className="grid gap-6 pt-2 lg:grid-cols-12">
        <div className="rounded-xl border border-border bg-surface p-6 lg:col-span-5">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-primary-500 text-white">
            <HelpCircle className="h-5 w-5" />
          </span>
          <h2 className="mt-4 text-lg font-bold">Bạn chưa biết chọn gói nào phù hợp với môn học?</h2>
          <p className="mt-1 text-xs text-slate-500">
            Đừng mua dư phí phạm ngân sách. Dưới đây là gợi ý cấu hình từ giảng viên &amp; sinh viên đi trước:
          </p>

          <div className="mt-5 space-y-3">
            {[
              {
                title: 'Lập trình Web 1 / Nhập môn mạng',
                desc: 'Chạy Apache/Nginx, PHP, Python cơ bản hoặc học SSH & lệnh Linux.',
                badge: 'Gợi ý: NAT / 1GB',
              },
              {
                title: 'Đồ án chuyên ngành / Docker / ReactJS',
                desc: 'Cần IP riêng để gắn domain và chạy container Docker không lỗi.',
                badge: 'Gợi ý: KVM 2GB+',
              },
              {
                title: 'Khóa luận tốt nghiệp / Microservices',
                desc: 'Chạy nhiều service cùng lúc (Spring Boot, Postgres, Redis, Nginx).',
                badge: 'Gợi ý: KVM 4GB+',
              },
            ].map((rec) => (
              <Link
                key={rec.title}
                to="/app/vps/new"
                className="block rounded-xl border border-border bg-app p-3.5 transition hover:border-primary-500"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold">{rec.title}</p>
                  <span className="shrink-0 rounded bg-primary-50 px-2 py-0.5 text-[10px] font-semibold text-primary-600 dark:bg-primary-500/15 dark:text-primary-400">
                    {rec.badge}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-slate-500">{rec.desc}</p>
              </Link>
            ))}
          </div>
        </div>

        <div className="space-y-3 lg:col-span-7">
          <h2 className="text-lg font-bold">Câu hỏi thường gặp về thanh toán &amp; máy chủ</h2>
          {PRICING_FAQS.map((f, i) => {
            const open = openFaq === i;
            return (
              <div key={f.q} className="overflow-hidden rounded-2xl border border-border bg-surface dark:border-white/[0.08]">
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={() => setOpenFaq(open ? null : i)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold"
                >
                  {f.q}
                  <ChevronDown
                    className={cn('h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200', open && 'rotate-180')}
                  />
                </button>
                <AnimatePresence initial={false}>
                  {open && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.25, ease: EASE_OUT }}
                      className="overflow-hidden"
                    >
                      <p className="border-t border-border px-5 py-3.5 text-sm leading-relaxed text-slate-600 dark:border-white/[0.08] dark:text-slate-400">
                        {f.a}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </section>

      {/* Bottom CTA */}
      <FadeIn className="relative overflow-hidden rounded-3xl border border-border bg-surface p-8 shadow-lg dark:border-white/10 dark:bg-[#121618] md:flex md:items-center md:justify-between md:p-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(75%_65%_at_50%_100%,rgba(161,98,7,0.2),transparent)] dark:bg-[radial-gradient(75%_65%_at_50%_100%,rgba(224,180,82,0.16),transparent)]"
        />
        <div className="relative z-10 max-w-xl">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-primary-500/20 bg-primary-500/10 px-3 py-1 text-[11px] font-semibold text-primary-600 dark:border-white/15 dark:bg-white/10 dark:text-[#E0B452]">
            <Sparkles className="h-3.5 w-3.5" /> Dành riêng cho sinh viên Việt Nam
          </span>
          <h2 className="mt-3 playfair-display text-2xl text-slate-900 dark:text-white md:text-3xl">
            Sẵn sàng khởi tạo Cloud VPS đầu tiên của bạn?
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Khởi động server ngay bây giờ chỉ từ 30.000 ₫. Thanh toán VietQR tiện lợi, quản lý toàn bộ qua Web Portal.
          </p>
        </div>
        <div className="relative z-10 mt-6 flex flex-wrap gap-3 md:mt-0">
          <Link
            to="/app/vps/new"
            className="inline-flex h-11 items-center gap-2 rounded-full bg-primary-500 px-5 text-sm font-semibold text-white shadow-sm transition-[background-color,box-shadow,transform] duration-200 hover:bg-primary-600 active:scale-95 dark:bg-white dark:text-[#0B0E0F] dark:hover:bg-slate-200"
          >
            Bắt đầu ngay bây giờ <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            to="/app"
            className="glass-hover inline-flex h-11 items-center rounded-full border border-border bg-white/70 px-5 text-sm font-semibold text-slate-800 backdrop-blur-sm transition-[background-color,box-shadow,transform] duration-200 active:scale-95 dark:border-white/10 dark:bg-white/[0.06] dark:text-white"
          >
            Vào Portal
          </Link>
        </div>
      </FadeIn>
    </div>
  );
}