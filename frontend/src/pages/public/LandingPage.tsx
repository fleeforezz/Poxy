import { Link } from 'react-router-dom';
import { ArrowRight, Check, Cpu, QrCode, ShieldCheck, Terminal } from 'lucide-react';
import { usePlans } from '@/hooks/useQueries';
import { formatVnd } from '@/lib/format';

export function LandingPage() {
  const { data: plans, isLoading } = usePlans();

  return (
    <div>
      {/* Hero */}
      <section className="mx-auto max-w-6xl px-4 py-16 md:py-24">
        <div className="grid items-center gap-10 md:grid-cols-2">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-50 px-3 py-1 text-xs font-semibold text-primary-600 dark:bg-primary-500/15 dark:text-primary-500">
              Proxmox VE • Cấp máy tự động ~1 phút
            </span>
            <h1 className="mt-4 text-4xl font-bold tracking-tight md:text-5xl">
              VPS cho sinh viên. Từ <span className="text-primary-500">30.000 ₫/tháng</span>.
            </h1>
            <p className="mt-4 text-base text-slate-600 dark:text-slate-300">
              Chạy đồ án web, Docker, bot Discord hay học Linux dễ dàng. Thanh toán VietQR theo từng đơn hàng, có sẵn
              Console &amp; Cài lại OS ngay trên trình duyệt.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                to="/app/vps/new"
                className="inline-flex h-11 items-center gap-2 rounded-lg bg-primary-500 px-6 text-sm font-semibold text-white hover:bg-primary-600"
              >
                Thuê VPS ngay <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/pricing"
                className="inline-flex h-11 items-center rounded-lg border border-border bg-surface px-6 text-sm font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Xem bảng giá
              </Link>
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-slate-900 p-5 font-mono text-xs text-slate-200 shadow-xl">
            <div className="mb-3 flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-red-500" />
              <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
              <span className="ml-2 text-slate-400">ssh ubuntu@203.0.113.11</span>
            </div>
            <p className="text-emerald-400">$ docker compose up -d</p>
            <p className="mt-1 text-slate-400">[+] Running 3/3</p>
            <p className="text-slate-300"> ✔ Container poxy-api Started</p>
            <p className="text-slate-300"> ✔ Container postgres Started</p>
            <p className="mt-2 text-cyan-400">Ubuntu 22.04 LTS • 1 vCPU • 1GB RAM • 20GB NVMe</p>
          </div>
        </div>
      </section>

      {/* Highlights */}
      <section className="border-y border-border bg-surface py-12">
        <div className="mx-auto grid max-w-6xl gap-6 px-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: Cpu, title: 'Khởi tạo ~1 phút', desc: 'Tự động clone từ Proxmox Cloud-Init sau khi tiền về.' },
            { icon: QrCode, title: 'Thanh toán VietQR', desc: 'Không cần thẻ Visa. Trả theo từng đơn hàng 1–12 tháng.' },
            { icon: Terminal, title: 'Cứu hộ dễ dàng', desc: 'Đổi mật khẩu, cài lại OS, xin vé Console ngay trên web.' },
            { icon: ShieldCheck, title: 'Ưu đãi sinh viên −20%', desc: 'Đăng ký bằng email .edu.vn được giảm giá tự động.' },
          ].map((f) => (
            <div key={f.title} className="rounded-xl border border-border bg-app p-5">
              <f.icon className="h-6 w-6 text-primary-500" />
              <h3 className="mt-3 text-base font-semibold">{f.title}</h3>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Pricing preview */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="text-2xl font-bold">Bảng giá sinh viên</h2>
            <p className="mt-1 text-sm text-slate-500">Minh bạch, không phí ẩn.</p>
          </div>
          <Link to="/pricing" className="text-sm font-medium text-primary-500 hover:underline">
            Xem tất cả →
          </Link>
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {isLoading
            ? [1, 2, 3].map((i) => <div key={i} className="h-64 animate-pulse rounded-xl bg-surface" />)
            : plans?.slice(0, 3).map((p) => (
                <div key={p.id} className="flex flex-col rounded-xl border border-border bg-surface p-6">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-semibold">{p.name}</h3>
                    <span className="rounded-full bg-primary-50 px-2.5 py-0.5 text-xs font-medium text-primary-600 dark:bg-primary-500/15 dark:text-primary-400">
                      {p.vmType}
                    </span>
                  </div>
                  <div className="mt-4">
                    <span className="text-3xl font-bold">{formatVnd(p.priceMonthly)}</span>
                    <span className="text-sm text-slate-500">/tháng</span>
                  </div>
                  <ul className="mt-4 flex-1 space-y-2 text-sm text-slate-600 dark:text-slate-300">
                    <li className="flex items-center gap-2"><Check className="h-4 w-4 text-emerald-500" /> {p.vcpu} vCPU</li>
                    <li className="flex items-center gap-2"><Check className="h-4 w-4 text-emerald-500" /> {p.ramMb} MB RAM</li>
                    <li className="flex items-center gap-2"><Check className="h-4 w-4 text-emerald-500" /> {p.diskGb} GB SSD NVMe</li>
                    <li className="flex items-center gap-2"><Check className="h-4 w-4 text-emerald-500" /> {p.bandwidthMbps} Mbps mạng</li>
                  </ul>
                  <Link
                    to={`/app/vps/new?planId=${p.id}`}
                    className="mt-6 flex h-10 items-center justify-center rounded-lg bg-primary-500 text-sm font-medium text-white hover:bg-primary-600"
                  >
                    Thuê ngay
                  </Link>
                </div>
              ))}
        </div>
      </section>
    </div>
  );
}
