import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useScroll, useTransform } from 'framer-motion';
import {
  Activity,
  ArrowRight,
  Bot,
  Check,
  ChevronDown,
  Cpu,
  Gamepad2,
  Globe,
  GraduationCap,
  KeyRound,
  Plus,
  QrCode,
  RefreshCw,
  Server,
  ShieldCheck,
  Sparkles,
  Terminal,
  TerminalSquare,
  X,
  Zap,
} from 'lucide-react';
import type { PlanView } from '@/api/types';
import { usePlans } from '@/hooks/useQueries';
import { cn, formatVnd } from '@/lib/format';

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

const VIEWPORT_ONCE = { once: true, amount: 0.15 } as const;

interface ShowcaseItem {
  id: string;
  eyebrow: string;
  title: string;
  desc: string;
  ctaLabel: string;
  ctaTo: string;
  image: string;
  icon: typeof Zap;
  reversed?: boolean;
}

const CORE_SHOWCASES: ShowcaseItem[] = [
  {
    id: 'provision',
    eyebrow: 'CẤP MÁY TỰ ĐỘNG',
    title: 'Khởi tạo VPS Proxmox trong 60 giây',
    desc: 'Chọn cấu hình, hệ điều hành Ubuntu / Debian / Alpine và chèn sẵn SSH Key. Hệ thống Cloud-Init tự động clone template, cấp phát IP và mở cổng kết nối ngay lập tức.',
    ctaLabel: 'Xem bảng giá & gói cước',
    ctaTo: '/pricing',
    image: '/images/hero/slide-1.jpg',
    icon: Zap,
  },
  {
    id: 'vietqr',
    eyebrow: 'THANH TOÁN VIETQR 24/7',
    title: 'Quét QR ngân hàng, không cần thẻ quốc tế',
    desc: 'Mỗi đơn hàng sinh một mã VietQR động với đúng số tiền và nội dung đối soát. Hỗ trợ MoMo, ZaloPay và toàn bộ ngân hàng Việt Nam — tự động kích hoạt ngay sau 5 giây.',
    ctaLabel: 'Thuê VPS ngay',
    ctaTo: '/app/vps/new',
    image: '/images/hero/slide-2.jpg',
    icon: QrCode,
    reversed: true,
  },
  {
    id: 'console',
    eyebrow: 'WEB CONSOLE & CỨU HỘ',
    title: 'Sửa lỗi SSH trực tiếp trên trình duyệt',
    desc: 'Lỡ tay khóa nhầm firewall UFW hay quên mật khẩu root? Mở Web Console (xterm.js) kết nối trực tiếp tới Serial Terminal hoặc cài lại toàn bộ hệ điều hành chỉ trong 30 giây.',
    ctaLabel: 'Khám phá tính năng',
    ctaTo: '/features',
    image: '/images/hero/slide-3.jpg',
    icon: TerminalSquare,
  },
];

interface BentoTestimonial {
  id: string;
  type: 'photo' | 'minimal';
  name: string;
  role: string;
  org: string;
  quote: string;
  image?: string;
}

const BENTO_TESTIMONIALS: BentoTestimonial[] = [
  {
    id: 'hust',
    type: 'photo',
    name: 'Minh Khôi',
    role: 'Sinh viên K66 Khoa học Máy tính',
    org: 'ĐH Bách Khoa Hà Nội',
    quote: 'Nhóm mình deploy toàn bộ đồ án microservices Spring Boot + PostgreSQL lên gói KVM 2GB. Thanh toán VietQR xong 45 giây là SSH vào được ngay.',
    image: '/images/hero/slide-1.jpg',
  },
  {
    id: 'uit',
    type: 'minimal',
    name: 'Gia Bảo',
    role: 'Thành viên CLB DevOps',
    org: 'ĐH Công nghệ Thông tin (UIT)',
    quote: 'Tính năng Web Console trên trình duyệt cứu mình mấy lần khi cấu hình nhầm iptables giữa đêm. Không cần mở ticket chờ support.',
  },
  {
    id: 'ptit',
    type: 'photo',
    name: 'Thảo Vy',
    role: 'Frontend & Bot Developer',
    org: 'Học viện CNBCVT (PTIT)',
    quote: 'Dùng email .edu.vn được giảm thẳng 20% cả lúc thuê mới lẫn gia hạn. Chạy bot Discord cho server câu lạc bộ ổn định cả học kỳ.',
    image: '/images/hero/slide-2.jpg',
  },
  {
    id: 'dut',
    type: 'minimal',
    name: 'Hoàng Nam',
    role: 'Năm 3 Kỹ thuật Phần mềm',
    org: 'ĐH Bách Khoa Đà Nẵng',
    quote: 'Giá sinh viên cực kỳ dễ tiếp cận, không cần làm thẻ Visa/Mastercard. Tháng nào cần chạy đồ án thì gia hạn tháng đó rất linh hoạt.',
  },
  {
    id: 'fpt',
    type: 'photo',
    name: 'Quốc Anh',
    role: 'Leader Team Hackathon',
    org: 'ĐH FPT',
    quote: 'Trước giờ demo 2 tiếng cần dựng thêm node Redis và Nginx reverse proxy — tạo đơn mới trên Kiro mất chưa đầy 1 phút là xong hạ tầng.',
    image: '/images/hero/slide-3.jpg',
  },
  {
    id: 'neu',
    type: 'minimal',
    name: 'Đức Thịnh',
    role: 'Nghiên cứu viên dữ liệu',
    org: 'ĐH Kinh tế Quốc dân',
    quote: 'Ping về Việt Nam dưới 5ms, cài Docker Compose chạy crawler thu thập dữ liệu khóa luận mượt hơn hẳn máy ảo local.',
  },
];

interface PersonaTab {
  id: string;
  label: string;
  title: string;
  subtitle: string;
  image: string;
  command: string;
  outputLines: string[];
  badge: string;
}

const PERSONA_TABS: PersonaTab[] = [
  {
    id: 'web',
    label: 'Đồ án Web',
    title: 'Deploy Full-Stack & SSL trong vài phút',
    subtitle: 'Chạy Node.js, Spring Boot, Django hay Laravel với IPv4 riêng, Nginx reverse proxy và chứng chỉ SSL Let’s Encrypt miễn phí.',
    image: '/images/hero/hero-bg.jpg',
    command: 'kiro@web-app:~$ docker compose up -d --build',
    outputLines: [
      '✔ Network kiro_default   Created   0.1s',
      '✔ Container postgres-db  Healthy   1.4s',
      '✔ Container api-server   Started   0.6s',
      '→ Live at https://doan-sv.kiro.vn (TLS 1.3)',
    ],
    badge: 'KVM Dedicated · IPv4',
  },
  {
    id: 'bot',
    label: 'Bot & Crawler',
    title: 'Online 24/7 không lo nóng máy cá nhân',
    subtitle: 'Giữ bot Discord, Telegram, Webhook hay script crawl dữ liệu chạy liên tục cả học kỳ với gói NAT VPS siêu tiết kiệm.',
    image: '/images/hero/slide-2.jpg',
    command: 'kiro@bot-node:~$ pm2 status',
    outputLines: [
      '┌────┬─────────────────┬─────────┬────────┬──────────┐',
      '│ id │ name            │ mode    │ status │ cpu / mem│',
      '│ 0  │ discord-sv-bot  │ fork    │ online │ 0% / 48M │',
      '│ 1  │ price-watcher   │ fork    │ online │ 1% / 62M │',
    ],
    badge: 'NAT VPS · Tối ưu chi phí',
  },
  {
    id: 'linux',
    label: 'Học Linux & Docker',
    title: 'Sandbox thực hành quản trị hệ thống',
    subtitle: 'Toàn quyền root trên máy chủ Ubuntu, Debian hoặc Alpine. Thử nghiệm Bash script, CI/CD, Kubernetes và tự do cài lại OS bất cứ lúc nào.',
    image: '/images/hero/slide-1.jpg',
    command: 'root@lab-01:~# uname -a && systemctl status docker',
    outputLines: [
      'Linux lab-01 6.8.0-45-generic x86_64 GNU/Linux',
      '● docker.service - Docker Application Container Engine',
      '   Loaded: loaded (/lib/systemd/system/docker.service)',
      '   Active: active (running) since 45s ago',
    ],
    badge: 'Cloud-Init · Root Access',
  },
  {
    id: 'game',
    label: 'Server Game',
    title: 'Ping 3–5ms tại Datacenter Việt Nam',
    subtitle: 'Mở phòng Minecraft PaperMC, Terraria hoặc Valheim cho nhóm bạn chơi mượt mà, không giật lag như server đặt ở nước ngoài.',
    image: '/images/hero/slide-3.jpg',
    command: 'kiro@mc-sv:~$ java -Xms2G -Xmx3G -jar paper-1.21.jar --nogui',
    outputLines: [
      '[INFO]: Starting minecraft server version 1.21.1',
      '[INFO]: Preparing spawn area: 100%',
      '[INFO]: Done (2.418s)! For help, type "help"',
      '[INFO]: Latency: 4ms (VN-HN/HCM Backbone)',
    ],
    badge: 'NVMe Gen4 · Low Latency',
  },
];

const CAPABILITIES = [
  {
    icon: Terminal,
    title: 'Web Console xterm.js',
    desc: 'Truy cập terminal trực tiếp trên trình duyệt với cơ chế tự động kết nối lại qua WebSocket.',
  },
  {
    icon: RefreshCw,
    title: 'Cài lại OS trong 30 giây',
    desc: 'Chuyển đổi nhanh giữa Ubuntu, Debian, Alpine Linux khi cần làm mới môi trường thực hành.',
  },
  {
    icon: KeyRound,
    title: 'Đổi mật khẩu Root tức thì',
    desc: 'Đặt lại mật khẩu qua QEMU Guest Agent ngay trên Portal mà không cần vào chế độ rescue.',
  },
  {
    icon: ShieldCheck,
    title: 'SSH Public Key sẵn sàng',
    desc: 'Tự động nạp khóa SSH khi khởi tạo máy qua Cloud-Init để đăng nhập an toàn không cần mật khẩu.',
  },
  {
    icon: Activity,
    title: 'Giám sát tài nguyên trực quan',
    desc: 'Theo dõi trạng thái RUNNING, PROVISIONING, IP, port NAT và hạn dùng rõ ràng theo thời gian thực.',
  },
  {
    icon: GraduationCap,
    title: 'Ưu đãi .edu.vn giảm 20%',
    desc: 'Áp dụng tự động cho mọi đơn thuê mới và gia hạn khi xác thực bằng email trường đại học.',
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

const HERO_SERVICES = [
  { icon: Server, label: 'VPS KVM Dedicated IPv4', color: 'text-primary-500 dark:text-[#E0B452]' },
  { icon: Zap, label: 'VPS NAT Siêu Rẻ từ 30k', color: 'text-amber-500' },
  { icon: QrCode, label: 'Thanh toán VietQR 24/7', color: 'text-emerald-500' },
  { icon: TerminalSquare, label: 'Web Console xterm.js', color: 'text-cyan-500' },
  { icon: RefreshCw, label: 'Cài lại OS 1-Click 30s', color: 'text-primary-500 dark:text-[#E0B452]' },
  { icon: GraduationCap, label: 'Ưu đãi .edu.vn −20%', color: 'text-amber-500' },
  { icon: Cpu, label: 'Proxmox VE · NVMe Gen4', color: 'text-cyan-500' },
  { icon: ShieldCheck, label: 'Cloud-Init & SSH Key', color: 'text-emerald-500' },
];

function PlanCard({ plan, featured, soldOut }: { plan: PlanView; featured: boolean; soldOut: boolean }) {
  const [applyStudent, setApplyStudent] = useState(plan.studentDiscountPct > 0);
  const hasDiscount = plan.studentDiscountPct > 0 && applyStudent;
  const discounted = Math.floor((plan.priceMonthly * (100 - plan.studentDiscountPct)) / 100);

  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 24 },
        visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE_OUT } },
      }}
      whileHover={{ y: -4, transition: { duration: 0.25, ease: EASE_OUT } }}
      className={cn(
        'relative flex flex-col overflow-hidden rounded-3xl border bg-surface p-7 transition-shadow duration-300',
        featured
          ? 'border-primary-500/35 shadow-xl shadow-primary-500/10 dark:border-white/20 dark:shadow-black/50'
          : 'border-border shadow-sm hover:shadow-md dark:border-white/[0.08]',
      )}
    >
      {featured && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(90%_55%_at_50%_0%,rgba(200,162,90,0.22),transparent)]"
        />
      )}

      <div className="relative z-10 flex flex-1 flex-col">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{plan.name}</h3>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="playfair-display text-4xl tracking-tight text-slate-900 dark:text-white">
                {formatVnd(hasDiscount ? discounted : plan.priceMonthly)}
              </span>
              <span className="text-xs text-slate-400">/ tháng</span>
            </div>
            {hasDiscount && (
              <p className="mt-1 text-xs text-slate-400 line-through">{formatVnd(plan.priceMonthly)}</p>
            )}
          </div>
          {featured && (
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary-500/15 text-primary-600 dark:bg-white/10 dark:text-white">
              <Sparkles className="h-4 w-4" />
            </span>
          )}
        </div>

        <p className="mt-3 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
          {plan.vmType === 'NAT'
            ? 'Tối ưu cho bot Discord, crawler & học Linux.'
            : 'Hạ tầng KVM độc lập cho web app & đồ án.'}
        </p>

        {/* Student discount toggle row */}
        <div className="mt-5 flex items-center justify-between border-b border-border pb-4 dark:border-white/[0.08]">
          <button
            type="button"
            onClick={() => plan.studentDiscountPct > 0 && setApplyStudent((v) => !v)}
            disabled={plan.studentDiscountPct <= 0}
            className="inline-flex items-center gap-2.5 text-xs text-slate-600 disabled:opacity-60 dark:text-slate-300"
          >
            <span
              className={cn(
                'relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors duration-200',
                hasDiscount ? 'bg-[#8FA663]' : 'bg-slate-300 dark:bg-white/15',
              )}
            >
              <motion.span
                layout
                transition={{ type: 'spring', stiffness: 500, damping: 32 }}
                className={cn(
                  'inline-block size-3.5 rounded-full bg-white shadow',
                  hasDiscount ? 'translate-x-[18px]' : 'translate-x-1',
                )}
              />
            </span>
            <span>
              {plan.studentDiscountPct > 0 ? `Ưu đãi sinh viên −${plan.studentDiscountPct}%` : 'Giá tiêu chuẩn'}
            </span>
          </button>
          <span className="font-mono text-[11px] text-slate-400">{plan.code}</span>
        </div>

        <p className="mt-4 text-[10px] font-semibold uppercase tracking-widest text-slate-400">
          Cấu hình &amp; Tính năng
        </p>
        <ul className="mt-3.5 flex-1 space-y-2.5 text-xs text-slate-600 dark:text-slate-300">
          <li className="flex items-center gap-2.5">
            <Check className="h-3.5 w-3.5 shrink-0 text-primary-500 dark:text-primary-400" />
            <span>{plan.vcpu} vCPU hiệu năng cao</span>
          </li>
          <li className="flex items-center gap-2.5">
            <Check className="h-3.5 w-3.5 shrink-0 text-primary-500 dark:text-primary-400" />
            <span>{plan.ramMb >= 1024 ? `${plan.ramMb / 1024} GB` : `${plan.ramMb} MB`} RAM DDR4</span>
          </li>
          <li className="flex items-center gap-2.5">
            <Check className="h-3.5 w-3.5 shrink-0 text-primary-500 dark:text-primary-400" />
            <span>{plan.diskGb} GB SSD NVMe Gen4</span>
          </li>
          <li className="flex items-center gap-2.5">
            <Check className="h-3.5 w-3.5 shrink-0 text-primary-500 dark:text-primary-400" />
            <span>Băng thông {plan.bandwidthMbps} Mbps</span>
          </li>
          <li className="flex items-center gap-2.5">
            <Check className="h-3.5 w-3.5 shrink-0 text-primary-500 dark:text-primary-400" />
            <span>{plan.vmType === 'NAT' ? '1 IPv4 Shared (NAT + Port SSH)' : '1 IPv4 Dedicated riêng biệt'}</span>
          </li>
          <li className="flex items-center gap-2.5">
            <Check className="h-3.5 w-3.5 shrink-0 text-primary-500 dark:text-primary-400" />
            <span>{soldOut ? 'Tạm hết máy trống' : `Sẵn sàng (${plan.availableStock} máy trống)`}</span>
          </li>
        </ul>

        <Link
          to={soldOut ? '#' : `/app/vps/new?planId=${plan.id}`}
          aria-disabled={soldOut}
          className={cn(
            'mt-7 flex h-11 items-center justify-center rounded-full text-xs font-semibold transition-[background-color,box-shadow,transform] duration-200 active:scale-95',
            soldOut && 'pointer-events-none bg-slate-200 text-slate-400 dark:bg-white/5 dark:text-slate-500',
            !soldOut &&
              featured &&
              'bg-primary-500 text-white shadow-sm hover:bg-primary-600 dark:bg-white dark:text-[#0B0E0F] dark:hover:bg-slate-200',
            !soldOut &&
              !featured &&
              'glass-hover bg-slate-100 text-slate-800 dark:bg-white/[0.08] dark:text-slate-100',
          )}
        >
          {soldOut ? 'Hết hàng' : 'Thuê gói này'}
        </Link>
      </div>
    </motion.div>
  );
}

function ShowcaseVisual({ item }: { item: ShowcaseItem }) {
  return (
    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-black/10 bg-[#0B0E0F] dark:border-white/10">
      <img
        src={item.image}
        alt={item.title}
        loading="lazy"
        className="h-full w-full object-cover opacity-75 transition-transform duration-700 group-hover:scale-105"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-black/10" />

      {/* Frosted glass UI mockup inspired by Kero */}
      <div className="absolute inset-0 flex items-center justify-center p-5 sm:p-8">
        {item.id === 'provision' && (
          <div className="w-full max-w-sm rounded-2xl border border-white/20 bg-[#121618]/80 p-4 text-white shadow-2xl backdrop-blur-xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
              <div className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-white/25" />
                <span className="size-2.5 rounded-full bg-white/25" />
                <span className="size-2.5 rounded-full bg-white/25" />
              </div>
              <span className="font-mono text-[10px] text-white/60">proxmox-node-01</span>
            </div>
            <div className="mt-3.5 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-white/90">ubuntu-24.04-cloudinit</span>
                <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 font-mono text-[10px] text-emerald-300">
                  RUNNING
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                <motion.div
                  initial={{ width: '15%' }}
                  whileInView={{ width: '100%' }}
                  viewport={{ once: true }}
                  transition={{ duration: 1.2, ease: EASE_OUT }}
                  className="h-full rounded-full bg-gradient-to-r from-[#E0B452] to-emerald-400"
                />
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1 font-mono text-[10px] text-white/65">
                <div className="rounded-lg bg-white/[0.06] px-2.5 py-1.5">IP: 103.162.xx.48</div>
                <div className="rounded-lg bg-white/[0.06] px-2.5 py-1.5">Boot: 42s</div>
              </div>
            </div>
          </div>
        )}

        {item.id === 'vietqr' && (
          <div className="w-full max-w-sm rounded-2xl border border-white/20 bg-[#121618]/80 p-4 text-white shadow-2xl backdrop-blur-xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="grid size-8 place-items-center rounded-xl bg-[#E0B452]/20 text-[#E0B452]">
                  <QrCode className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-xs font-semibold">VietQR Tự động</p>
                  <p className="font-mono text-[10px] text-white/55">KIRO-ORD-8492</p>
                </div>
              </div>
              <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                Đã thanh toán
              </span>
            </div>
            <div className="mt-3.5 rounded-xl border border-white/10 bg-white/[0.04] p-3">
              <div className="flex items-baseline justify-between">
                <span className="text-[11px] text-white/60">Tổng thanh toán (.edu.vn −20%)</span>
                <span className="playfair-display text-xl text-white">32.000 ₫</span>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {['Vietcombank', 'MB Bank', 'MoMo', 'ZaloPay'].map((bank) => (
                  <span key={bank} className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] text-white/75">
                    {bank}
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}

        {item.id === 'console' && (
          <div className="w-full max-w-sm rounded-2xl border border-white/20 bg-[#0B0E0F]/85 p-4 text-white shadow-2xl backdrop-blur-xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
              <span className="inline-flex items-center gap-1.5 font-mono text-[10px] text-emerald-400">
                <span className="size-1.5 animate-pulse rounded-full bg-emerald-400" />
                wss://kiro.vn/ws/console
              </span>
              <span className="font-mono text-[10px] text-white/50">xterm.js</span>
            </div>
            <div className="mt-3 space-y-1.5 font-mono text-[11px] leading-relaxed text-white/80">
              <p className="text-[#E0B452]">root@kiro-sv01:~# ufw allow 22/tcp</p>
              <p className="text-white/60">Rule updated (v6)</p>
              <p className="text-[#E0B452]">root@kiro-sv01:~# systemctl restart ssh</p>
              <p className="flex items-center gap-1 text-emerald-300">
                ✓ SSH port 22 restored
                <span className="inline-block h-3.5 w-1.5 animate-pulse bg-white/80" />
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function EditorialStatement() {
  const ref = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start 85%', 'center 45%'],
  });
  const opacity = useTransform(scrollYProgress, [0, 1], [0.28, 1]);

  return (
    <section ref={ref} className="mx-auto max-w-5xl px-4 py-20">
      {/* Vignetted oval landscape */}
      <div className="relative mx-auto h-52 max-w-2xl overflow-hidden rounded-full sm:h-64">
        <img
          src="/images/hero/hero-bg.jpg"
          alt="Hạ tầng Kiro Cloud"
          loading="lazy"
          className="h-full w-full object-cover opacity-80"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_30%,var(--bg-app)_82%)]"
        />
      </div>

      <motion.p
        style={{ opacity }}
        className="mx-auto mt-10 max-w-3xl text-center playfair-display text-2xl leading-[1.35] tracking-tight text-slate-900 dark:text-white sm:text-4xl"
      >
        Từ đồ án môn học đầu tiên đến hệ thống production thực thụ — Kiro mang đến hạ tầng Proxmox VE ổn định, minh
        bạch và vừa túi tiền cho mọi sinh viên công nghệ.
      </motion.p>
    </section>
  );
}

export function LandingPage() {
  const { data: plans, isLoading } = usePlans();
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [activeTabId, setActiveTabId] = useState<string>(PERSONA_TABS[0].id);
  const [selectedTestimonial, setSelectedTestimonial] = useState<BentoTestimonial | null>(null);

  const featuredPlans = (plans ?? []).slice(0, 3);
  const middleIdx = featuredPlans.length === 3 ? 1 : -1;
  const activePersona = PERSONA_TABS.find((t) => t.id === activeTabId) ?? PERSONA_TABS[0];

  useEffect(() => {
    if (!selectedTestimonial) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedTestimonial(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedTestimonial]);

  return (
    <div>
      {/* 1. Hero with 100vh Static Atmospheric Background + Staggered Entrance */}
      <section className="relative isolate -mt-[66px] flex min-h-screen flex-col justify-between overflow-hidden pt-[66px]">
        <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
          <img
            src="/images/hero/hero-bg.jpg"
            alt="Cảnh quan nền Kiro Cloud"
            loading="eager"
            className="h-full w-full object-cover opacity-75"
          />
        </div>
        <div className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-b from-[#13292E]/65 via-[#0b0e0f]/45 to-app dark:to-[#0b0e0f]" />

        <div className="relative z-20 mx-auto flex max-w-4xl flex-1 flex-col items-center justify-center px-4 py-20 text-center">
          <motion.span
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: EASE_OUT }}
            className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1 text-xs font-medium text-white/90 backdrop-blur-md"
          >
            <GraduationCap className="h-3.5 w-3.5 text-[#E0B452]" />
            Giảm 20% tự động cho email .edu.vn
          </motion.span>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.08, ease: EASE_OUT }}
            className="playfair-display text-4xl leading-[1.1] tracking-tight text-white drop-shadow-sm sm:text-6xl md:text-[64px]"
          >
            Cloud VPS cho sinh viên
            <br />
            từ 30.000 ₫/tháng
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.16, ease: EASE_OUT }}
            className="mt-6 max-w-2xl text-sm leading-relaxed text-white/80 sm:text-base"
          >
            Triển khai tự động trong 60 giây trên hạ tầng Proxmox VE, thanh toán VietQR 24/7 và cứu hộ tức thì qua Web
            Console.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.24, ease: EASE_OUT }}
            className="mt-8 flex flex-wrap items-center justify-center gap-3"
          >
            <Link
              to="/app/vps/new"
              className="inline-flex h-11 items-center gap-2 rounded-full bg-primary-500 px-7 text-sm font-semibold text-white shadow-lg shadow-primary-500/30 transition-[background-color,box-shadow,transform] duration-200 hover:bg-primary-600 active:scale-95 dark:bg-white dark:text-[#0B0E0F] dark:hover:bg-slate-200"
            >
              Thuê VPS ngay <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/pricing"
              className="inline-flex h-11 items-center gap-2 rounded-full border border-white/25 bg-white/10 px-6 text-sm font-semibold text-white backdrop-blur-md transition-[background-color,transform] duration-200 hover:bg-white/20 active:scale-95"
            >
              Xem bảng giá
            </Link>
          </motion.div>
        </div>

        {/* Bottom Infinite Services Marquee */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.35 }}
          className="relative z-20 mx-auto w-full max-w-5xl px-4 pb-10"
        >
          <div className="overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_10%,black_90%,transparent)]">
            <motion.div
              animate={{ x: ['0%', '-50%'] }}
              transition={{ duration: 30, ease: 'linear', repeat: Infinity }}
              className="flex w-max items-center gap-3"
            >
              {[0, 1].map((dup) => (
                <div key={dup} className="flex shrink-0 items-center gap-3 pr-3" aria-hidden={dup === 1}>
                  {HERO_SERVICES.map((svc) => (
                    <span
                      key={`${dup}-${svc.label}`}
                      className="inline-flex shrink-0 items-center gap-2 rounded-full border border-slate-900/10 bg-white/60 px-4 py-1.5 text-xs font-semibold tracking-wide text-slate-700 backdrop-blur-md dark:border-white/10 dark:bg-white/[0.06] dark:text-white/85"
                    >
                      <svc.icon className={cn('h-3.5 w-3.5 shrink-0', svc.color)} />
                      {svc.label}
                    </span>
                  ))}
                </div>
              ))}
            </motion.div>
          </div>
        </motion.div>
      </section>

      {/* 2. Core Features — 3 Large Alternating Showcase Cards (Kero Style) */}
      <section id="tinh-nang" className="mx-auto max-w-6xl px-4 py-20">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={VIEWPORT_ONCE}
          transition={{ duration: 0.5, ease: EASE_OUT }}
          className="mx-auto max-w-2xl text-center"
        >
          <h2 className="playfair-display text-3xl tracking-tight text-slate-900 dark:text-white sm:text-5xl">
            Hạ tầng tối ưu cho sinh viên công nghệ
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-slate-400 sm:text-base">
            Mọi thao tác thuê, thanh toán và cứu hộ máy chủ được thiết kế gọn gàng trong một nền tảng duy nhất.
          </p>
        </motion.div>

        <div className="mt-14 space-y-6">
          {CORE_SHOWCASES.map((item) => (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 28 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={VIEWPORT_ONCE}
              transition={{ duration: 0.55, ease: EASE_OUT }}
              className="group grid items-center gap-8 rounded-3xl border border-border bg-surface p-6 shadow-sm dark:border-white/[0.08] sm:p-8 lg:grid-cols-2 lg:gap-12 lg:p-10"
            >
              <div className={cn(item.reversed && 'lg:order-2')}>
                <ShowcaseVisual item={item} />
              </div>

              <div className={cn('flex flex-col items-start', item.reversed && 'lg:order-1')}>
                <span className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-primary-600 dark:text-primary-400">
                  <item.icon className="h-3.5 w-3.5" />
                  {item.eyebrow}
                </span>
                <h3 className="mt-3 playfair-display text-2xl leading-snug text-slate-900 dark:text-white sm:text-3xl">
                  {item.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{item.desc}</p>
                <Link
                  to={item.ctaTo}
                  className="glass-hover mt-6 inline-flex h-10 items-center gap-2 rounded-full border border-border bg-slate-100/80 px-5 text-xs font-semibold text-slate-900 transition-[background-color,transform] duration-200 active:scale-95 dark:border-white/10 dark:bg-white/[0.07] dark:text-white"
                >
                  {item.ctaLabel} <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* 3. Student Bento Grid Testimonials with Lightbox Modal */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={VIEWPORT_ONCE}
          transition={{ duration: 0.5, ease: EASE_OUT }}
          className="mx-auto max-w-2xl text-center"
        >
          <h2 className="playfair-display text-3xl tracking-tight text-slate-900 dark:text-white sm:text-5xl">
            Được tin dùng bởi sinh viên các trường kỹ thuật
          </h2>
          <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
            Nhấn vào dấu <span className="font-mono font-semibold">+</span> trên từng thẻ để xem chia sẻ chi tiết.
          </p>
        </motion.div>

        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={VIEWPORT_ONCE}
          variants={{
            hidden: {},
            visible: { transition: { staggerChildren: 0.06 } },
          }}
          className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
        >
          {BENTO_TESTIMONIALS.map((t) => (
            <motion.button
              key={t.id}
              type="button"
              onClick={() => setSelectedTestimonial(t)}
              variants={{
                hidden: { opacity: 0, y: 20 },
                visible: { opacity: 1, y: 0, transition: { duration: 0.45, ease: EASE_OUT } },
              }}
              whileHover={{ y: -3, transition: { duration: 0.2 } }}
              className={cn(
                'group relative flex min-h-[260px] flex-col justify-between overflow-hidden rounded-3xl border p-6 text-left transition-shadow',
                t.type === 'photo'
                  ? 'border-white/10 bg-[#0B0E0F] text-white'
                  : 'border-border bg-surface text-slate-900 hover:shadow-md dark:border-white/[0.08] dark:text-white',
              )}
            >
              {t.type === 'photo' && t.image && (
                <>
                  <img
                    src={t.image}
                    alt={t.org}
                    loading="lazy"
                    className="absolute inset-0 h-full w-full object-cover opacity-55 transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/30" />
                </>
              )}

              <div className="relative z-10 flex w-full items-center justify-between">
                <span
                  className={cn(
                    'rounded-full px-3 py-1 text-[11px] font-semibold',
                    t.type === 'photo'
                      ? 'bg-white/15 text-white backdrop-blur-md'
                      : 'bg-primary-500/10 text-primary-600 dark:bg-white/[0.08] dark:text-primary-400',
                  )}
                >
                  {t.org}
                </span>
                <span
                  className={cn(
                    'grid size-8 place-items-center rounded-full transition-transform duration-200 group-hover:rotate-90',
                    t.type === 'photo'
                      ? 'bg-white/15 text-white backdrop-blur-md'
                      : 'bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-white',
                  )}
                >
                  <Plus className="h-4 w-4" />
                </span>
              </div>

              <div className="relative z-10 mt-6">
                <p
                  className={cn(
                    'line-clamp-3 playfair-display text-lg leading-snug',
                    t.type === 'photo' ? 'text-white' : 'text-slate-800 dark:text-slate-100',
                  )}
                >
                  “{t.quote}”
                </p>
                <p
                  className={cn(
                    'mt-4 text-xs font-medium',
                    t.type === 'photo' ? 'text-white/75' : 'text-slate-500 dark:text-slate-400',
                  )}
                >
                  {t.name} · {t.role}
                </p>
              </div>
            </motion.button>
          ))}
        </motion.div>
      </section>

      {/* Testimonial Lightbox Modal */}
      <AnimatePresence>
        {selectedTestimonial && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setSelectedTestimonial(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.25, ease: EASE_OUT }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-lg rounded-3xl border border-border bg-elevated p-8 shadow-2xl dark:border-white/15"
            >
              <button
                type="button"
                onClick={() => setSelectedTestimonial(null)}
                aria-label="Đóng"
                className="glass-hover absolute right-5 top-5 grid size-9 place-items-center rounded-full bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-white"
              >
                <X className="h-4 w-4" />
              </button>
              <span className="inline-block rounded-full bg-primary-500/12 px-3 py-1 text-xs font-semibold text-primary-600 dark:text-primary-400">
                {selectedTestimonial.org}
              </span>
              <p className="mt-5 playfair-display text-2xl leading-relaxed text-slate-900 dark:text-white">
                “{selectedTestimonial.quote}”
              </p>
              <div className="mt-6 border-t border-border pt-4 dark:border-white/10">
                <p className="text-sm font-semibold text-slate-900 dark:text-white">{selectedTestimonial.name}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{selectedTestimonial.role}</p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 4. Pricing Tier Cards */}
      <section id="bang-gia" className="mx-auto max-w-6xl px-4 py-20">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={VIEWPORT_ONCE}
          transition={{ duration: 0.5, ease: EASE_OUT }}
          className="text-center"
        >
          <span className="text-xs font-bold uppercase tracking-widest text-primary-500">Bảng giá minh bạch</span>
          <h2 className="mt-2 playfair-display text-3xl tracking-tight text-slate-900 dark:text-white sm:text-5xl">
            Chọn cấu hình phù hợp với túi tiền
          </h2>
          <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
            Không phí ẩn, không yêu cầu thẻ tín dụng quốc tế, thanh toán minh bạch từng tháng.
          </p>
        </motion.div>

        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={VIEWPORT_ONCE}
          variants={{
            hidden: {},
            visible: { transition: { staggerChildren: 0.08 } },
          }}
          className="mt-12 grid gap-6 md:grid-cols-3"
        >
          {isLoading
            ? [1, 2, 3].map((i) => <div key={i} className="h-96 animate-pulse rounded-3xl bg-surface" />)
            : featuredPlans.map((p, i) => (
                <PlanCard key={p.id} plan={p} featured={i === middleIdx} soldOut={p.availableStock <= 0} />
              ))}
        </motion.div>
        {!isLoading && featuredPlans.length === 0 && (
          <p className="mt-8 text-center text-sm text-slate-500">Chưa có gói nào đang mở bán.</p>
        )}

        <div className="mt-10 text-center">
          <Link
            to="/pricing"
            className="glass-hover inline-flex h-10 items-center gap-2 rounded-full border border-slate-200/70 bg-white/60 px-6 text-sm font-semibold backdrop-blur-sm transition-[background-color,box-shadow,transform] duration-200 active:scale-95 dark:border-white/10 dark:bg-white/[0.06]"
          >
            Xem tất cả các gói cước khác <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* 5. Interactive Use-Case Showcase + 6-Item Capability Grid */}
      <section id="dung-lam-gi" className="mx-auto max-w-6xl px-4 py-16">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={VIEWPORT_ONCE}
          transition={{ duration: 0.5, ease: EASE_OUT }}
          className="text-center"
        >
          <h2 className="playfair-display text-3xl tracking-tight text-slate-900 dark:text-white sm:text-5xl">
            Một máy chủ, mọi bài toán thực tế
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-slate-600 dark:text-slate-400">
            Môi trường độc lập toàn quyền root, sẵn sàng cho đồ án web, bot tự động hay server game cuối tuần.
          </p>
        </motion.div>

        {/* Pill Tab Bar with Framer Motion layoutId */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-2">
          {PERSONA_TABS.map((tab) => {
            const active = tab.id === activeTabId;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTabId(tab.id)}
                className={cn(
                  'relative rounded-full px-5 py-2 text-xs font-semibold transition-colors duration-200',
                  active
                    ? 'text-white dark:text-[#0B0E0F]'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white',
                )}
              >
                {active && (
                  <motion.span
                    layoutId="persona-active-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-primary-500 shadow-sm dark:bg-white"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Wide Framed Showcase */}
        <div className="relative mt-8 overflow-hidden rounded-3xl border border-border bg-[#0B0E0F] p-6 sm:p-10 dark:border-white/10">
          <AnimatePresence mode="wait">
            <motion.div
              key={activePersona.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.3, ease: EASE_OUT }}
              className="relative z-10 grid items-center gap-8 lg:grid-cols-2"
            >
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-semibold text-[#E0B452] backdrop-blur-md">
                  {activePersona.id === 'web' && <Globe className="h-3.5 w-3.5" />}
                  {activePersona.id === 'bot' && <Bot className="h-3.5 w-3.5" />}
                  {activePersona.id === 'linux' && <Terminal className="h-3.5 w-3.5" />}
                  {activePersona.id === 'game' && <Gamepad2 className="h-3.5 w-3.5" />}
                  {activePersona.badge}
                </span>
                <h3 className="mt-4 playfair-display text-2xl text-white sm:text-3xl">{activePersona.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-white/75">{activePersona.subtitle}</p>
                <Link
                  to="/use-cases"
                  className="mt-6 inline-flex h-10 items-center gap-2 rounded-full bg-white px-5 text-xs font-semibold text-[#0B0E0F] transition-transform duration-200 hover:bg-slate-200 active:scale-95"
                >
                  Xem hướng dẫn chi tiết <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div className="rounded-2xl border border-white/15 bg-[#121618]/85 p-5 shadow-2xl backdrop-blur-xl">
                <div className="flex items-center gap-1.5 border-b border-white/10 pb-3">
                  <span className="size-2.5 rounded-full bg-white/25" />
                  <span className="size-2.5 rounded-full bg-white/25" />
                  <span className="size-2.5 rounded-full bg-white/25" />
                  <span className="ml-2 font-mono text-[11px] text-white/50">Kiro Terminal</span>
                </div>
                <div className="mt-4 space-y-1.5 font-mono text-xs leading-relaxed">
                  <p className="text-[#E0B452]">{activePersona.command}</p>
                  {activePersona.outputLines.map((line) => (
                    <p key={line} className="text-white/75">
                      {line}
                    </p>
                  ))}
                </div>
              </div>
            </motion.div>
          </AnimatePresence>

          {/* Background atmospheric image */}
          <img
            src={activePersona.image}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-0 h-full w-full object-cover opacity-30 transition-opacity duration-500"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-0 bg-gradient-to-r from-[#0B0E0F]/95 via-[#0B0E0F]/80 to-[#0B0E0F]/65"
          />
        </div>

        {/* 3x2 Capability Grid */}
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={VIEWPORT_ONCE}
          variants={{
            hidden: {},
            visible: { transition: { staggerChildren: 0.05 } },
          }}
          className="mt-16 grid gap-8 sm:grid-cols-2 lg:grid-cols-3"
        >
          {CAPABILITIES.map((cap) => (
            <motion.div
              key={cap.title}
              variants={{
                hidden: { opacity: 0, y: 16 },
                visible: { opacity: 1, y: 0, transition: { duration: 0.45, ease: EASE_OUT } },
              }}
              className="flex flex-col items-center text-center"
            >
              <span className="grid size-11 place-items-center rounded-full border border-border bg-surface text-primary-600 shadow-sm dark:border-white/10 dark:bg-[#1A2023] dark:text-[#E0B452]">
                <cap.icon className="h-5 w-5" />
              </span>
              <h3 className="mt-4 text-sm font-semibold text-slate-900 dark:text-white">{cap.title}</h3>
              <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-slate-600 dark:text-slate-400">{cap.desc}</p>
            </motion.div>
          ))}
        </motion.div>
      </section>

      {/* 6. Editorial Scroll-Reveal Statement */}
      <EditorialStatement />

      {/* 7. FAQ with Smooth Framer Motion Accordion */}
      <section id="faq" className="mx-auto max-w-3xl px-4 pb-20">
        <div className="text-center">
          <h2 className="playfair-display text-3xl tracking-tight text-slate-900 dark:text-white sm:text-4xl">
            Câu hỏi thường gặp
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Mọi điều bạn cần biết trước khi bắt đầu thuê máy chủ tại Kiro.
          </p>
        </div>
        <div className="mt-8 space-y-3">
          {FAQS.map((f, i) => {
            const open = openFaq === i;
            return (
              <div
                key={f.q}
                className="overflow-hidden rounded-2xl border border-border bg-surface dark:border-white/[0.08]"
              >
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={() => setOpenFaq(open ? null : i)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-slate-900 dark:text-white"
                >
                  {f.q}
                  <ChevronDown
                    className={cn(
                      'h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200',
                      open && 'rotate-180',
                    )}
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

      {/* 8. Bottom Conversion CTA */}
      <section className="mx-auto max-w-6xl px-4 pb-20">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={VIEWPORT_ONCE}
          transition={{ duration: 0.55, ease: EASE_OUT }}
          className="relative overflow-hidden rounded-3xl border border-border bg-surface px-6 py-14 text-center shadow-lg dark:border-white/10 dark:bg-[#121618]"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(75%_65%_at_50%_100%,rgba(161,98,7,0.22),transparent)] dark:bg-[radial-gradient(75%_65%_at_50%_100%,rgba(224,180,82,0.18),transparent)]"
          />
          <div className="relative z-10">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-primary-500/25 bg-primary-500/10 px-3.5 py-1 text-[11px] font-semibold text-primary-600 dark:border-white/15 dark:bg-white/10 dark:text-[#E0B452]">
              <Sparkles className="h-3.5 w-3.5" /> Khởi chạy tức thì
            </span>
            <h2 className="mt-5 playfair-display text-3xl tracking-tight text-slate-900 dark:text-white sm:text-5xl">
              Sẵn sàng có VPS đầu tiên cho kỳ học này?
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Chỉ mất 1 phút để triển khai, không ràng buộc hợp đồng, dùng tháng nào trả tháng đó, ưu đãi −20% tự động
              với email .edu.vn.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/register"
                className="inline-flex h-11 items-center gap-2 rounded-full bg-primary-500 px-7 text-sm font-semibold text-white shadow-sm transition-[background-color,transform] duration-200 hover:bg-primary-600 active:scale-95 dark:bg-white dark:text-[#0B0E0F] dark:hover:bg-slate-200"
              >
                Đăng ký miễn phí ngay <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/pricing"
                className="glass-hover inline-flex h-11 items-center rounded-full border border-border bg-white/70 px-6 text-sm font-semibold text-slate-800 transition-[background-color,transform] duration-200 active:scale-95 dark:border-white/10 dark:bg-white/[0.06] dark:text-white"
              >
                Xem bảng giá
              </Link>
            </div>
          </div>
        </motion.div>
      </section>
    </div>
  );
}
