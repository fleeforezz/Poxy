import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bot,
  Check,
  ChevronDown,
  Gamepad2,
  Globe,
  GraduationCap,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Terminal,
  TerminalSquare,
  Zap,
} from 'lucide-react';
import type { PlanView } from '@/api/types';
import { usePlans } from '@/hooks/useQueries';
import { cn, formatVnd } from '@/lib/format';

const FEATURES = [
  {
    icon: Zap,
    title: 'Cấp máy tự động ~1 phút',
    desc: 'Hệ thống tự động kích hoạt VPS ngay sau khi nhận tiền chuyển khoản QR, không chờ duyệt thủ công.',
  },
  {
    icon: QrCode,
    title: 'Thanh toán QR không cần thẻ',
    desc: 'Quét mã VietQR trên MoMo, ZaloPay hoặc bất kỳ app ngân hàng nào. Tự động nhận diện cú pháp chuẩn xác.',
  },
  {
    icon: TerminalSquare,
    title: 'Console & Cài lại OS trên web',
    desc: 'Khóa nhầm hoặc lỗi cấu hình? Mở Web Console cấp cứu hoặc cài lại toàn bộ hệ điều hành trong 30 giây.',
  },
  {
    icon: GraduationCap,
    title: 'Giá ưu đãi sinh viên',
    desc: 'Giảm thêm 20% khi xác thực email trường (.edu.vn). Cam kết giá hạt dẻ, rõ ràng minh bạch giá và cấu hình.',
  },
];

const STEPS = [
  {
    title: 'Chọn gói & hệ điều hành',
    desc: 'Chọn dung lượng RAM, CPU phù hợp và chọn hệ điều hành bạn quen dùng: Ubuntu 24.04/22.04, Debian 12 hoặc Alpine Linux siêu nhẹ.',
    hint: 'Hỗ trợ: Cloud-Init Template',
    badgeCls: 'bg-primary-500',
  },
  {
    title: 'Quét QR thanh toán',
    desc: 'Hệ thống sinh mã VietQR động với đúng số tiền và nội dung chuyển khoản. Mở MoMo hoặc app ngân hàng quét là xác nhận trong 5 giây.',
    hint: 'Khởi tạo: Tự động 24/7',
    badgeCls: 'bg-emerald-600',
  },
  {
    title: 'Nhận IP, mật khẩu & dùng ngay',
    desc: 'Máy chủ tự boot chỉ sau 45 giây. Bạn có thể copy thông tin IP, port máy, mật khẩu root hoặc mở Web Console trực tiếp tại Dashboard.',
    hint: 'SSH: Sẵn sàng không cần đợi',
    badgeCls: 'bg-primary-600',
  },
];

const USE_CASES = [
  {
    icon: Globe,
    title: 'Chạy đồ án Web',
    desc: 'Deploy Node.js, Python Django/FastAPI, PHP Laravel hoặc đồ án Java Spring Boot mượt mà. Cài đặt Nginx reverse proxy, SSL Let’s Encrypt miễn phí và trỏ tên miền chỉ trong vài phút.',
    tags: ['Node.js', 'Python', 'Spring Boot'],
  },
  {
    icon: Bot,
    title: 'Bot Discord & Telegram',
    desc: 'Giữ bot cộng đồng, bot của lớp hoặc công cụ cá nhân chạy online 24/7/365 mà không cần cắm laptop qua đêm gây nóng máy chai pin. Kết nối ổn định với Webhook/API.',
    tags: ['Discord.js', 'Telebot', 'PM2'],
  },
  {
    icon: Terminal,
    title: 'Học Linux & Docker',
    desc: 'Môi trường sandbox an toàn tuyệt đối để thực hành lệnh hệ điều hành, Quản trị mạng, Viết bash script, container hóa ứng dụng với Docker & Docker-Compose và thực hành CI/CD.',
    tags: ['Docker', 'Ubuntu', 'Bash Script'],
  },
  {
    icon: Gamepad2,
    title: 'Server Game nhỏ',
    desc: 'Tạo phòng riêng host server Minecraft vừa đủ cho nhóm bạn (PaperMC, Spigot) hoặc Terraria, Valheim với ping cực thấp chỉ 3–5ms nhờ máy chủ đặt tại trung tâm dữ liệu Việt Nam.',
    tags: ['Minecraft', 'Ping <5ms', 'Độ trễ thấp'],
  },
];

const FAQS = [
  {
    q: 'Thanh toán thế nào? Có cần thẻ Visa/Mastercard không?',
    a: 'Không cần thẻ quốc tế. Bạn chỉ cần quét mã VietQR bằng app ngân hàng hoặc ví điện tử bất kỳ. Hệ thống tự ghi nhận chuyển khoản đúng nội dung và cấp VPS ngay sau đó.',
  },
  {
    q: 'Hết hạn thì máy chủ có bị xóa ngay không?',
    a: 'Khi hết hạn, VPS sẽ bị tạm khóa (tắt máy). Bạn có thêm thời gian lưu trữ để thanh toán gia hạn và tự động bật lại; quá thời gian gia hạn, máy và dữ liệu mới bị xóa.',
  },
  {
    q: 'Lỡ quên pass hoặc khóa cổng SSH thì có mất dữ liệu không?',
    a: 'Không mất. Bạn có thể dùng nút Đặt lại mật khẩu hoặc mở Console trực tiếp trên web để vào sửa lại firewall. Chỉ khi bạn chọn Cài lại OS thì dữ liệu ổ cứng mới bị xóa.',
  },
  {
    q: 'Có được dùng để đào coin (crypto mining) hay scan mạng không?',
    a: 'Không. Mọi hành vi đào coin, DDoS, spam port 25 hay scan mạng đều bị cấm theo Điều khoản sử dụng và máy vi phạm sẽ bị khóa ngay lập tức.',
  },
];

function PlanCard({ plan, featured, soldOut }: { plan: PlanView; featured: boolean; soldOut: boolean }) {
  const hasDiscount = plan.studentDiscountPct > 0;
  const discounted = Math.floor((plan.priceMonthly * (100 - plan.studentDiscountPct)) / 100);

  return (
    <div
      className={cn(
        'relative flex flex-col rounded-xl border bg-surface p-6 shadow-sm transition',
        featured ? 'border-primary-500 ring-1 ring-primary-500 md:-translate-y-2' : 'border-border',
      )}
    >
      {featured && (
        <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-primary-500 px-3 py-0.5 text-[11px] font-semibold text-white">
          ★ Phổ biến nhất
        </span>
      )}

      <div className="flex items-start justify-between">
        <div>
          <h3 className="text-base font-bold uppercase tracking-tight">{plan.name}</h3>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {plan.vmType === 'NAT' ? 'Chạy Bot & Test Web Linux' : 'Đồ án & Web App độc lập'}
          </p>
        </div>
        {hasDiscount && (
          <span className="rounded-md bg-red-500/10 px-1.5 py-0.5 text-[11px] font-bold text-red-500">
            −{plan.studentDiscountPct}%
          </span>
        )}
      </div>

      <div className="mt-4 flex items-baseline gap-2">
        <span className="text-3xl font-bold tracking-tight text-primary-500">
          {formatVnd(hasDiscount ? discounted : plan.priceMonthly)}
        </span>
        {hasDiscount && (
          <span className="text-xs text-slate-400 line-through">{formatVnd(plan.priceMonthly)}</span>
        )}
        <span className="text-xs text-slate-500">/ tháng</span>
      </div>

      <ul className="mt-5 flex-1 space-y-2.5 border-t border-border pt-4 text-sm text-slate-600 dark:text-slate-300">
        <li className="flex items-center gap-2">
          <Check className="h-4 w-4 shrink-0 text-emerald-500" />
          <span><strong>{plan.vcpu} vCPU</strong> hiệu năng cao</span>
        </li>
        <li className="flex items-center gap-2">
          <Check className="h-4 w-4 shrink-0 text-emerald-500" />
          <span><strong>{plan.ramMb >= 1024 ? `${plan.ramMb / 1024} GB` : `${plan.ramMb} MB`} RAM</strong> DDR4</span>
        </li>
        <li className="flex items-center gap-2">
          <Check className="h-4 w-4 shrink-0 text-emerald-500" />
          <span><strong>{plan.diskGb} GB SSD</strong> NVMe</span>
        </li>
        <li className="flex items-center gap-2">
          <Check className="h-4 w-4 shrink-0 text-emerald-500" />
          <span><strong>{plan.bandwidthMbps} Mbps</strong> Băng thông</span>
        </li>
        <li className="flex items-center gap-2">
          <Check className="h-4 w-4 shrink-0 text-emerald-500" />
          <span>{plan.vmType === 'NAT' ? '1 IPv4 Shared (NAT + Port SSH)' : '1 IPv4 Dedicated riêng biệt'}</span>
        </li>
      </ul>

      <div className="mt-5 flex items-center justify-between text-xs">
        <span className={cn('inline-flex items-center gap-1.5 font-medium', soldOut ? 'text-slate-500' : 'text-emerald-600 dark:text-emerald-400')}>
          <span className={cn('h-1.5 w-1.5 rounded-full', soldOut ? 'bg-slate-400' : 'bg-emerald-500')} />
          {soldOut ? 'Hết hàng' : `Còn ${plan.availableStock} máy`}
        </span>
        <span className="font-mono text-[11px] text-slate-400">{plan.code}</span>
      </div>

      <Link
        to={soldOut ? '#' : `/app/vps/new?planId=${plan.id}`}
        aria-disabled={soldOut}
        className={cn(
          'mt-3 flex h-10 items-center justify-center rounded-full text-sm font-semibold transition-[background-color,box-shadow,transform] duration-200 active:scale-95',
          soldOut && 'pointer-events-none bg-slate-200 text-slate-400 dark:bg-slate-800',
          !soldOut && featured && 'bg-primary-500 text-white shadow-sm shadow-primary-500/25 hover:bg-primary-600',
          !soldOut &&
            !featured &&
            'glass-hover bg-primary-50/80 text-primary-600 hover:bg-primary-500 hover:text-white dark:bg-primary-500/15 dark:text-primary-400 dark:hover:bg-primary-500 dark:hover:text-white',
        )}
      >
        {soldOut ? 'Hết hàng' : 'Thuê gói này'}
      </Link>
    </div>
  );
}

export function LandingPage() {
  const { data: plans, isLoading } = usePlans();
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  const featuredPlans = (plans ?? []).slice(0, 3);
  const middleIdx = featuredPlans.length === 3 ? 1 : -1;

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[480px] bg-gradient-to-b from-primary-50/80 via-transparent to-transparent dark:from-primary-500/10" />
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 md:grid-cols-2 md:py-20">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-primary-500/20 bg-primary-50 px-3 py-1 text-xs font-semibold text-primary-600 dark:bg-primary-500/15 dark:text-primary-400">
              <Sparkles className="h-3.5 w-3.5" />
              Ưu đãi kỳ học mới: Giảm 20% cho sinh viên với email .edu.vn
            </span>
            <h1 className="mt-5 text-4xl font-bold leading-[1.15] tracking-tight md:text-5xl">
              VPS cho sinh viên.
              <br />
              <span className="text-primary-500 underline decoration-accent-400/60 decoration-4 underline-offset-4">
                Từ 30.000 ₫/tháng.
              </span>
            </h1>
            <p className="mt-4 max-w-lg text-base text-slate-600 dark:text-slate-300">
              Triển khai trong 1 phút, thanh toán bằng QR, console ngay trên web. Phục vụ học tập, làm đồ án và chạy
              bot nhẹ nhàng.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                to="/app/vps/new"
                className="inline-flex h-11 items-center gap-2 rounded-full bg-primary-500 px-6 text-sm font-semibold text-white shadow-sm shadow-primary-500/25 transition-[background-color,box-shadow,transform] duration-200 hover:bg-primary-600 active:scale-95"
              >
                Thuê ngay <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/pricing"
                className="glass-hover inline-flex h-11 items-center rounded-full border border-slate-200/70 bg-white/60 px-6 text-sm font-semibold backdrop-blur-sm transition-[background-color,box-shadow,transform] duration-200 active:scale-95 dark:border-white/10 dark:bg-white/[0.06]"
              >
                Xem bảng giá
              </Link>
            </div>
            <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <Zap className="h-3.5 w-3.5 text-amber-500" /> Cấp máy tức thì
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" /> 99.9% Uptime
              </span>
              <span className="inline-flex items-center gap-1.5">
                <RefreshCw className="h-3.5 w-3.5 text-primary-500" /> Không tự động trừ
              </span>
            </div>
          </div>

          {/* Terminal Mockup */}
          <div className="overflow-hidden rounded-xl border border-slate-700/60 bg-[#0B1020] shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 bg-white/5 px-4 py-2.5">
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-red-500" />
                <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
              </div>
              <span className="font-mono text-[11px] text-slate-400">poxy-vps · ssh · bash</span>
              <span className="w-8" />
            </div>
            <div className="space-y-2 p-5 font-mono text-xs leading-relaxed text-slate-200">
              <p className="rounded bg-white/5 px-2.5 py-1">
                <span className="text-accent-400">localhost ~ $</span> poxy provision --plan sv-pro
              </p>
              <p className="text-emerald-400">[✓] Khởi tạo VM thành công (0.8s)</p>
              <p className="text-cyan-300">[✓] IP Allocated: 103.179.xx.xx (VLAN Isolated)</p>
              <p className="text-slate-300">[✓] OS Installed: Ubuntu 24.04 LTS (Ready for SSH)</p>
              <p className="pt-1 text-slate-300">
                <span className="text-emerald-400">root@sv-pro:~#</span> uname -a &amp;&amp; free -h
              </p>
              <p className="border-t border-white/10 pt-2 text-[11px] text-slate-400">
                • Port 22: SSH · Web Console: xterm.js Active · Ping: 2ms
              </p>
            </div>
            <div className="flex items-center justify-between border-t border-white/10 bg-white/[0.03] px-4 py-2 text-[11px] text-slate-400">
              <span>Hệ thống cấp phát tự động 24/7</span>
              <span className="inline-flex items-center gap-1 rounded bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-400">
                ● ONLINE
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 4 Feature Cards */}
      <section id="tinh-nang" className="mx-auto max-w-6xl px-4 py-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f) => (
            <div key={f.title} className="rounded-xl border border-border bg-surface p-5 shadow-sm">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-50 text-primary-600 dark:bg-primary-500/15 dark:text-primary-400">
                <f.icon className="h-5 w-5" />
              </span>
              <h3 className="mt-3 text-sm font-semibold">{f.title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Pricing */}
      <section id="bang-gia" className="mx-auto max-w-6xl px-4 py-16">
        <div className="text-center">
          <span className="text-xs font-bold uppercase tracking-widest text-primary-500">Bảng giá minh bạch</span>
          <h2 className="mt-2 text-2xl font-bold md:text-3xl">Chọn cấu hình phù hợp với túi tiền sinh viên</h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Không phí ẩn, không yêu cầu thẻ tín dụng quốc tế, thanh toán minh bạch từng tháng.
          </p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {isLoading
            ? [1, 2, 3].map((i) => <div key={i} className="h-80 animate-pulse rounded-xl bg-surface" />)
            : featuredPlans.map((p, i) => (
                <PlanCard key={p.id} plan={p} featured={i === middleIdx} soldOut={p.availableStock <= 0} />
              ))}
        </div>
        {!isLoading && featuredPlans.length === 0 && (
          <p className="mt-8 text-center text-sm text-slate-500">Chưa có gói nào đang mở bán.</p>
        )}

        <div className="mt-8 text-center">
          <Link
            to="/pricing"
            className="glass-hover inline-flex h-10 items-center gap-2 rounded-full border border-slate-200/70 bg-white/60 px-5 text-sm font-semibold backdrop-blur-sm transition-[background-color,box-shadow,transform] duration-200 active:scale-95 dark:border-white/10 dark:bg-white/[0.06]"
          >
            Xem tất cả các gói cước khác <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* 3 Steps */}
      <section id="huong-dan" className="border-y border-border bg-surface py-16">
        <div className="mx-auto max-w-6xl px-4">
          <div className="text-center">
            <h2 className="text-2xl font-bold md:text-3xl">Khởi tạo VPS chỉ với 3 bước đơn giản</h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Không cần thẻ Visa phức tạp, không phải đợi email duyệt tài khoản thủ công.
            </p>
          </div>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <div key={s.title} className="rounded-xl border border-border bg-app p-5">
                <span
                  className={cn(
                    'flex h-9 w-9 items-center justify-center rounded-lg text-sm font-bold text-white',
                    s.badgeCls,
                  )}
                >
                  {i + 1}
                </span>
                <h3 className="mt-4 text-base font-semibold">{s.title}</h3>
                <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">{s.desc}</p>
                <p className="mt-3 inline-block rounded-md border border-border bg-surface px-2.5 py-1 text-[11px] font-medium text-slate-500">
                  {s.hint}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Use cases */}
      <section id="dung-lam-gi" className="mx-auto max-w-6xl px-4 py-16">
        <div className="grid items-end gap-4 md:grid-cols-2">
          <div>
            <span className="inline-block rounded-full bg-accent-400/15 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-primary-600 dark:text-accent-400">
              Tiện ích đa dạng
            </span>
            <h2 className="mt-2 text-2xl font-bold md:text-3xl">Bạn có thể làm gì với VPS Poxy?</h2>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400 md:text-right">
            Môi trường máy chủ độc lập toàn quyền root, thỏa sức thử nghiệm đồ án thực tế mà không sợ hỏng máy cá nhân.
          </p>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2">
          {USE_CASES.map((u) => (
            <div key={u.title} className="rounded-xl border border-border bg-surface p-5 shadow-sm">
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-600 dark:bg-primary-500/15 dark:text-primary-400">
                  <u.icon className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="text-base font-semibold">{u.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{u.desc}</p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {u.tags.map((t) => (
                      <span
                        key={t}
                        className="rounded-md bg-primary-50 px-2 py-0.5 font-mono text-[11px] font-medium text-primary-600 dark:bg-primary-500/15 dark:text-primary-400"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-3xl px-4 pb-16">
        <div className="text-center">
          <h2 className="text-2xl font-bold md:text-3xl">Câu hỏi thường gặp</h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Mọi điều bạn cần biết trước khi bắt đầu thuê máy chủ tại Poxy.
          </p>
        </div>
        <div className="mt-8 space-y-3">
          {FAQS.map((f, i) => {
            const open = openFaq === i;
            return (
              <div key={f.q} className="rounded-xl border border-border bg-surface">
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={() => setOpenFaq(open ? null : i)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold"
                >
                  {f.q}
                  <ChevronDown
                    className={cn('h-4 w-4 shrink-0 text-slate-400 transition-transform', open && 'rotate-180')}
                  />
                </button>
                {open && (
                  <p className="border-t border-border px-5 py-3.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {f.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-6xl px-4 pb-16">
        <div className="rounded-2xl bg-gradient-to-r from-primary-600 to-primary-500 px-6 py-12 text-center text-white shadow-lg">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold">
            <Sparkles className="h-3.5 w-3.5" /> Khởi chạy tức thì
          </span>
          <h2 className="mt-4 text-2xl font-bold md:text-3xl">Sẵn sàng có VPS đầu tiên cho kỳ học này?</h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-white/85">
            Chỉ mất 1 phút để triển khai, không ràng buộc hợp đồng, dùng tháng nào trả tháng đó, hỗ trợ nhiệt tình từ
            cộng đồng sinh viên công nghệ.
          </p>
          <Link
            to="/register"
            className="mt-6 inline-flex h-11 items-center rounded-full bg-white px-6 text-sm font-semibold text-primary-600 shadow-sm transition-[background-color,box-shadow,transform] duration-200 hover:bg-primary-50 active:scale-95"
          >
            Đăng ký miễn phí ngay
          </Link>
          <p className="mt-4 text-[11px] text-white/75">
            Ưu đãi −20% tự động khi đăng ký bằng email sinh viên (.edu.vn)
          </p>
        </div>
      </section>
    </div>
  );
}
