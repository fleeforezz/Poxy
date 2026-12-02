import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bot,
  Code2,
  Container,
  Gamepad2,
  Globe,
  Terminal,
} from 'lucide-react';

const USE_CASES = [
  {
    icon: Globe,
    title: 'Deploy Đồ án Web & API Backend',
    badge: 'Gợi ý: KVM 2GB – 4GB RAM',
    desc: 'Chạy đồng thời Frontend (React/Next.js), Backend (Spring Boot, Node.js, FastAPI), Database (PostgreSQL, MySQL, Redis) và gắn tên miền SSL HTTPS miễn phí.',
    tags: ['Docker Compose', 'Nginx', 'Let’s Encrypt', '1 IPv4 Riêng'],
  },
  {
    icon: Bot,
    title: 'Chạy Bot Discord, Telegram & Crawler 24/7',
    badge: 'Gợi ý: NAT Mini / Pro (từ 30k)',
    desc: 'Không cần treo máy tính cá nhân qua đêm. Chạy ổn định bot nhạc, bot thông báo lớp học, webhook hoặc script Python thu thập dữ liệu liên tục.',
    tags: ['Python', 'Node.js', 'PM2', 'Systemd'],
  },
  {
    icon: Container,
    title: 'Học Linux, Docker & DevOps thực chiến',
    badge: 'Gợi ý: KVM 2GB+',
    desc: 'Toàn quyền root để thực hành cấu hình firewall, SSH hardening, CI/CD runner (GitHub Actions self-hosted), reverse proxy và giám sát container.',
    tags: ['Ubuntu / Debian', 'Docker', 'UFW', 'CI/CD'],
  },
  {
    icon: Gamepad2,
    title: 'Server Game nhỏ cho nhóm bạn & CLB',
    badge: 'Gợi ý: KVM 4GB RAM',
    desc: 'Tự dựng máy chủ Minecraft Paper/Fabric, Terraria hoặc các game nhẹ cùng nhóm bạn học với độ trễ thấp tại cụm máy chủ Việt Nam.',
    tags: ['Low Ping VN', 'Full Root', 'KVM Dedicated'],
  },
];

export function UseCasesPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-12 px-4 py-12">
      {/* Header */}
      <section className="space-y-4 text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-primary-500/20 bg-primary-500/10 px-3.5 py-1 text-xs font-semibold text-primary-600 dark:text-primary-400">
          <Code2 className="h-3.5 w-3.5" /> Ứng dụng thực tế của Cloud VPS
        </span>
        <h1 className="text-3xl font-bold tracking-tight md:text-4xl">
          Bạn có thể <span className="text-primary-500">dùng VPS Poxy làm gì?</span>
        </h1>
        <p className="mx-auto max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          Từ việc chạy một con bot nhỏ cho đến triển khai hệ thống microservices cho khóa luận tốt nghiệp, mỗi máy chủ
          độc lập giúp bạn thoải mái thử nghiệm mà không ảnh hưởng máy cá nhân.
        </p>
      </section>

      {/* Grid */}
      <section className="grid gap-5 md:grid-cols-2">
        {USE_CASES.map((u) => (
          <div key={u.title} className="flex flex-col justify-between rounded-2xl border border-border bg-surface p-6 shadow-sm">
            <div>
              <div className="flex items-start justify-between gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-primary-500/12 text-primary-500">
                  <u.icon className="h-5 w-5" />
                </span>
                <span className="rounded-full bg-cyan-500/10 px-2.5 py-1 text-[11px] font-semibold text-cyan-600 dark:text-cyan-400">
                  {u.badge}
                </span>
              </div>
              <h2 className="mt-4 text-lg font-bold">{u.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{u.desc}</p>
              <div className="mt-4 flex flex-wrap gap-1.5">
                {u.tags.map((t) => (
                  <span
                    key={t}
                    className="rounded-full bg-app px-2.5 py-0.5 font-mono text-[11px] font-medium text-slate-600 dark:text-slate-300"
                  >
                    {t}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-6 pt-2">
              <Link
                to="/app/vps/new"
                className="glass-hover inline-flex h-9 items-center gap-1.5 rounded-full border border-border px-4 text-xs font-semibold active:scale-95"
              >
                Chọn cấu hình phù hợp <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        ))}
      </section>

      {/* Bottom CTA */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-primary-600 to-primary-500 p-8 text-white shadow-lg">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-bold">
            <Terminal className="h-5 w-5" /> Sẵn sàng khởi chạy project của bạn?
          </h2>
          <p className="mt-1 text-sm text-white/85">
            Chỉ từ 30.000 ₫/tháng · Giảm thêm 20% khi dùng email sinh viên (.edu.vn).
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            to="/pricing"
            className="inline-flex h-10 items-center gap-2 rounded-full bg-white px-5 text-sm font-semibold text-primary-600 shadow-sm transition-[background-color,transform] duration-200 hover:bg-primary-50 active:scale-95"
          >
            Xem bảng giá <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            to="/guide"
            className="glass-hover inline-flex h-10 items-center rounded-full border border-white/30 bg-white/15 px-5 text-sm font-semibold text-white active:scale-95"
          >
            Đọc hướng dẫn
          </Link>
        </div>
      </section>
    </div>
  );
}
