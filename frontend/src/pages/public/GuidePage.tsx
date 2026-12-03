import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  CreditCard,
  KeyRound,
  LifeBuoy,
  Server,
  Terminal,
} from 'lucide-react';
import { EditorialPageHeader, FadeIn, StaggerGrid, StaggerItem } from '@/components/ui/Motion';

const STEPS = [
  {
    step: '01',
    icon: Server,
    title: 'Chọn gói VPS & Hệ điều hành',
    desc: 'Vào mục Thuê VPS mới, chọn gói KVM hoặc NAT phù hợp. Lựa chọn hệ điều hành (Ubuntu 22.04/24.04, Debian 12, Alpine Linux...) và đặt hostname.',
  },
  {
    step: '02',
    icon: CreditCard,
    title: 'Quét mã VietQR thanh toán',
    desc: 'Mở app ngân hàng bất kỳ, quét mã VietQR với đúng nội dung chuyển khoản. Hệ thống tự động xác nhận giao dịch trong ~3–10 giây.',
  },
  {
    step: '03',
    icon: Terminal,
    title: 'Nhận thông tin & kết nối ngay',
    desc: 'Sau ~60 giây khởi tạo trên Proxmox, trang Chi tiết VPS sẽ hiển thị IP, cổng SSH, mật khẩu root và nút Web Console để bạn bắt đầu sử dụng.',
  },
];

export function GuidePage() {
  return (
    <div className="mx-auto max-w-6xl space-y-14 px-4 py-14">
      <EditorialPageHeader
        centered
        eyebrow={
          <span className="inline-flex items-center gap-1.5 rounded-full border border-primary-500/20 bg-primary-500/10 px-3.5 py-1 text-xs font-semibold text-primary-600 dark:border-white/15 dark:bg-white/10 dark:text-[#E0B452]">
            <BookOpen className="h-3.5 w-3.5" /> Hướng dẫn sử dụng Kiro
          </span>
        }
        title={
          <>
            Bắt đầu làm chủ Cloud VPS{' '}
            <span className="text-primary-600 dark:text-[#E0B452]">trong vài phút</span>
          </>
        }
        subtitle="Hướng dẫn từng bước từ lúc thuê máy, kết nối SSH bằng Terminal đến cứu hộ máy chủ qua Web Console."
      />

      {/* 3 Steps */}
      <StaggerGrid className="grid gap-5 md:grid-cols-3">
        {STEPS.map((s) => (
          <StaggerItem
            key={s.step}
            className="rounded-3xl border border-border bg-surface p-6 shadow-sm dark:border-white/[0.08]"
          >
            <div className="flex items-center justify-between">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-500 text-white shadow-sm shadow-primary-500/25 dark:bg-white dark:text-[#0B0E0F]">
                <s.icon className="h-5 w-5" />
              </span>
              <span className="font-mono text-xs font-bold text-slate-400">BƯỚC {s.step}</span>
            </div>
            <h2 className="mt-4 playfair-display text-xl text-slate-900 dark:text-white">{s.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{s.desc}</p>
          </StaggerItem>
        ))}
      </StaggerGrid>

      {/* SSH & Console Guides */}
      <FadeIn className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-3xl border border-border bg-surface p-6 dark:border-white/[0.08]">
          <h2 className="flex items-center gap-2 playfair-display text-xl text-slate-900 dark:text-white">
            <KeyRound className="h-5 w-5 text-primary-500 dark:text-[#E0B452]" /> Kết nối SSH vào VPS
          </h2>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            Mở PowerShell (Windows) hoặc Terminal (macOS/Linux) và chạy lệnh được cấp trong trang Chi tiết VPS:
          </p>
          <pre className="mt-4 overflow-x-auto rounded-2xl border border-border bg-[#0B0E0F] p-4 font-mono text-xs text-slate-100 dark:border-white/10">
{`# Kết nối bằng mật khẩu mặc định (KVM cổng 22)
ssh root@<IP_VPS>

# Nếu dùng VPS NAT, thêm tham số -p <cổng_SSH>
ssh -p 2222 root@<IP_VPS>

# Tạo SSH Key Ed25519 để đăng nhập không cần mật khẩu
ssh-keygen -t ed25519 -C "sv@kiro"`}
          </pre>
        </div>

        <div className="rounded-3xl border border-border bg-surface p-6 dark:border-white/[0.08]">
          <h2 className="flex items-center gap-2 playfair-display text-xl text-slate-900 dark:text-white">
            <LifeBuoy className="h-5 w-5 text-emerald-500" /> Cứu hộ khi lỗi mạng / quên mật khẩu
          </h2>
          <ul className="mt-4 space-y-3 text-sm text-slate-600 dark:text-slate-300">
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
              <span>
                Vào <strong>VPS của tôi → Chọn máy → Tab Web Console</strong> để thao tác trực tiếp ngay cả khi bạn lỡ
                chặn cổng 22 bằng UFW.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
              <span>
                Nếu quên mật khẩu root, dùng nút <strong>Đổi mật khẩu root</strong> trong tab Tổng quan để đặt lại nhanh.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
              <span>
                Muốn làm mới từ đầu? Dùng tính năng <strong>Cài lại Hệ điều hành</strong> và nhập tên hostname để xác
                nhận.
              </span>
            </li>
          </ul>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              to="/app/vps/new"
              className="inline-flex h-10 items-center gap-2 rounded-full bg-primary-500 px-5 text-xs font-semibold text-white shadow-sm shadow-primary-500/25 transition-[background-color,transform] duration-200 hover:bg-primary-600 active:scale-95 dark:bg-white dark:text-[#0B0E0F] dark:hover:bg-slate-200"
            >
              Thực hành tạo VPS ngay <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              to="/pricing"
              className="glass-hover inline-flex h-10 items-center rounded-full border border-border px-4 text-xs font-semibold active:scale-95 dark:border-white/10"
            >
              Xem bảng giá
            </Link>
          </div>
        </div>
      </FadeIn>
    </div>
  );
}
