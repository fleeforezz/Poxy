import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Cpu,
  GraduationCap,
  KeyRound,
  QrCode,
  ShieldCheck,
  Sparkles,
  Terminal,
  Zap,
} from 'lucide-react';
import { EditorialPageHeader, FadeIn, StaggerGrid, StaggerItem } from '@/components/ui/Motion';

const CORE_FEATURES = [
  {
    icon: Zap,
    title: 'Cấp phát Cloud VPS tự động sau 60 giây',
    desc: 'Hệ thống kết nối trực tiếp Proxmox VE API để clone template, cấu hình Cloud-Init, gán IP tĩnh và khởi động máy ảo hoàn toàn tự động ngay khi nhận thanh toán.',
    tag: 'Proxmox VE API',
  },
  {
    icon: QrCode,
    title: 'Thanh toán VietQR 24/7 không cần thẻ Visa',
    desc: 'Hỗ trợ quét mã QR bằng mọi ứng dụng ngân hàng Việt Nam. Webhook đối soát giao dịch tự động mỗi 3 giây, không cần chờ duyệt thủ công.',
    tag: 'VietQR Auto',
  },
  {
    icon: Terminal,
    title: 'Web Console (xterm.js) cứu hộ ngay trên trình duyệt',
    desc: 'Truy cập trực tiếp màn hình Serial Terminal của VPS qua WebSocket bảo mật. Dễ dàng xử lý khi bị khóa SSH, cấu hình nhầm UFW/iptables hoặc quên mật khẩu.',
    tag: 'WebSocket Terminal',
  },
  {
    icon: Activity,
    title: 'Giám sát tài nguyên & điều khiển nguồn tức thì',
    desc: 'Theo dõi CPU, RAM, băng thông mạng theo thời gian thực và thực hiện Bật, Tắt, Khởi động lại hoặc Cài lại Hệ điều hành chỉ với một cú click.',
    tag: 'Live Telemetry',
  },
  {
    icon: KeyRound,
    title: 'Hỗ trợ SSH Public Key & Cloud-Init chuẩn Dev',
    desc: 'Tùy chọn gắn sẵn khóa SSH Ed25519/RSA khi khởi tạo máy hoặc nhận mật khẩu root ngẫu nhiên bảo mật. Đổi mật khẩu và cài lại OS miễn phí không giới hạn.',
    tag: 'SSH & Cloud-Init',
  },
  {
    icon: GraduationCap,
    title: 'Ưu đãi sinh viên (.edu.vn) giảm 20% trọn đời',
    desc: 'Tài khoản đăng ký bằng email .edu.vn được tự động giảm 20% cho cả đơn thuê mới và mọi chu kỳ gia hạn về sau.',
    tag: '−20% Sinh viên',
  },
];

export function FeaturesPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-14 px-4 py-14">
      <div className="space-y-6 text-center">
        <EditorialPageHeader
          centered
          eyebrow={
            <span className="inline-flex items-center gap-1.5 rounded-full border border-primary-500/20 bg-primary-500/10 px-3.5 py-1 text-xs font-semibold text-primary-600 dark:border-white/15 dark:bg-white/10 dark:text-[#E0B452]">
              <Sparkles className="h-3.5 w-3.5" /> Kiến trúc &amp; Tính năng hệ thống Kiro
            </span>
          }
          title={
            <>
              Mọi công cụ cần thiết cho{' '}
              <span className="text-primary-600 dark:text-[#E0B452]">học tập &amp; triển khai đồ án</span>
            </>
          }
          subtitle="Kiro được thiết kế tối giản, minh bạch chi phí và tự động hóa toàn bộ vòng đời máy chủ ảo từ lúc đặt đơn, thanh toán VietQR đến quản trị và cứu hộ VPS."
        />
        <FadeIn delay={0.1} className="flex flex-wrap justify-center gap-3">
          <Link
            to="/app/vps/new"
            className="inline-flex h-11 items-center gap-2 rounded-full bg-primary-500 px-6 text-sm font-semibold text-white shadow-sm shadow-primary-500/25 transition-[background-color,transform] duration-200 hover:bg-primary-600 active:scale-95 dark:bg-white dark:text-[#0B0E0F] dark:hover:bg-slate-200"
          >
            Thuê VPS ngay <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            to="/pricing"
            className="glass-hover inline-flex h-11 items-center rounded-full border border-slate-200/70 bg-white/60 px-6 text-sm font-semibold backdrop-blur-sm transition-[background-color,transform] duration-200 active:scale-95 dark:border-white/10 dark:bg-white/[0.06]"
          >
            Xem bảng giá
          </Link>
        </FadeIn>
      </div>

      {/* Feature Grid */}
      <StaggerGrid className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {CORE_FEATURES.map((f) => (
          <StaggerItem
            key={f.title}
            className="rounded-3xl border border-border bg-surface p-6 shadow-sm transition-shadow hover:shadow-md dark:border-white/[0.08]"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-500/12 text-primary-600 dark:bg-white/10 dark:text-[#E0B452]">
                <f.icon className="h-5 w-5" />
              </span>
              <span className="rounded-full bg-primary-500/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-primary-600 dark:bg-white/[0.08] dark:text-[#E0B452]">
                {f.tag}
              </span>
            </div>
            <h2 className="mt-4 playfair-display text-xl leading-snug text-slate-900 dark:text-white">{f.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{f.desc}</p>
          </StaggerItem>
        ))}
      </StaggerGrid>

      {/* KVM vs NAT Comparison */}
      <FadeIn className="rounded-3xl border border-border bg-surface p-6 dark:border-white/[0.08] md:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 playfair-display text-2xl text-slate-900 dark:text-white">
              <Cpu className="h-5 w-5 text-primary-500 dark:text-[#E0B452]" /> Hai dòng máy chủ tối ưu chi phí
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Chọn đúng loại hạ tầng phù hợp với bài toán của bạn.
            </p>
          </div>
          <Link
            to="/use-cases"
            className="glass-hover inline-flex h-9 items-center gap-1.5 rounded-full border border-border px-4 text-xs font-semibold active:scale-95 dark:border-white/10"
          >
            Xem gợi ý dùng làm gì <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mt-6 grid gap-5 md:grid-cols-2">
          <div className="rounded-2xl border border-primary-500/25 bg-app p-6 dark:border-white/10">
            <div className="flex items-center justify-between">
              <h3 className="playfair-display text-lg text-primary-600 dark:text-[#E0B452]">VPS KVM Dedicated IPv4</h3>
              <ShieldCheck className="h-5 w-5 text-primary-500 dark:text-[#E0B452]" />
            </div>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              <li>• 1 địa chỉ IPv4 công khai độc quyền (mở full port 1–65535).</li>
              <li>• Nhân Linux độc lập, chạy Docker, Docker Compose, Kubernetes nhẹ mượt mà.</li>
              <li>• Phù hợp deploy đồ án Web, API Backend, database và gắn tên miền SSL.</li>
            </ul>
          </div>

          <div className="rounded-2xl border border-amber-500/25 bg-app p-6 dark:border-white/10">
            <div className="flex items-center justify-between">
              <h3 className="playfair-display text-lg text-amber-600 dark:text-amber-400">VPS NAT Siêu Rẻ</h3>
              <Zap className="h-5 w-5 text-amber-500" />
            </div>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              <li>• Chia sẻ IPv4 công khai kèm dải port NAT riêng, giá chỉ từ 30.000 ₫/tháng.</li>
              <li>• Đầy đủ quyền root, kết nối SSH qua port riêng được cấp sẵn.</li>
              <li>• Phù hợp chạy Bot Discord/Telegram, crawler, học Linux cơ bản 24/7.</li>
            </ul>
          </div>
        </div>
      </FadeIn>
    </div>
  );
}
