import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Camera,
  Check,
  CheckCircle2,
  Container,
  Globe,
  GraduationCap,
  KeyRound,
  LifeBuoy,
  Link2,
  LogOut,
  MessageSquare,
  Monitor,
  Moon,
  Palette,
  ShieldCheck,
  Sun,
  Terminal,
  Trash2,
  Upload,
  User as UserIcon,
  Users,
  X,
} from 'lucide-react';
import { authApi } from '@/api/auth';
import { extractErrorMessage } from '@/api/client';
import { UserAvatar } from '@/components/shared/UserAvatar';
import { useAuthStore } from '@/stores/auth.store';
import { useUiStore, type ThemeMode } from '@/stores/ui.store';
import { cn } from '@/lib/format';

interface QuickDoc {
  id: string;
  icon: typeof Terminal;
  readTime: string;
  title: string;
  summary: string;
  content: string[];
}

const QUICK_DOCS: QuickDoc[] = [
  {
    id: 'ssh',
    icon: KeyRound,
    readTime: '3 phút đọc',
    title: 'Kết nối SSH & Cấu hình Key',
    summary: 'Hướng dẫn tạo cặp khóa ED25519 trên Terminal và đăng nhập VPS an toàn.',
    content: [
      '1. Tạo SSH key trên máy cá nhân: ssh-keygen -t ed25519 -C "sv@kiro"',
      '2. Xem public key: cat ~/.ssh/id_ed25519.pub và dán vào bước Tạo đơn VPS.',
      '3. Kết nối vào VPS: ssh ubuntu@<IP_VPS> (hoặc user mặc định của OS).',
    ],
  },
  {
    id: 'dns',
    icon: Globe,
    readTime: '4 phút đọc',
    title: 'Trỏ Tên miền (DNS) về VPS',
    summary: 'Cấu hình A Record, CNAME và bật SSL miễn phí với Let’s Encrypt.',
    content: [
      '1. Mở trang quản lý DNS tên miền (Cloudflare, Namecheap, Tenten...).',
      '2. Tạo bản ghi Type: A · Name: @ (hoặc api) · Value: <IP_VPS_KVM>.',
      '3. Cài Certbot trên Ubuntu: sudo apt install certbot python3-certbot-nginx -y.',
    ],
  },
  {
    id: 'docker',
    icon: Container,
    readTime: '5 phút đọc',
    title: 'Docker, Compose & Nginx Proxy',
    summary: 'Cài đặt môi trường chạy đồ án Node.js, Spring Boot, Python và PostgreSQL.',
    content: [
      '1. Cài Docker nhanh: curl -fsSL https://get.docker.com | sh',
      '2. Thêm user vào nhóm docker: sudo usermod -aG docker $USER',
      '3. Chạy project: docker compose up -d rồi trỏ Nginx proxy_pass tới port ứng dụng.',
    ],
  },
  {
    id: 'rescue',
    icon: LifeBuoy,
    readTime: '2 phút cứu hộ',
    title: 'Cứu hộ Server khi lỗi SSH',
    summary: 'Truy cập Web Console (xterm.js) từ Dashboard để mở lại firewall hoặc đổi mật khẩu.',
    content: [
      '1. Vào VPS của tôi → chọn VPS → chuyển sang tab Console.',
      '2. Nhấn Enter để hiện dấu nhắc login và đăng nhập bằng user/mật khẩu ở tab Tổng quan.',
      '3. Kiểm tra tường lửa (sudo ufw status) hoặc dùng nút Đặt lại mật khẩu nếu quên pass.',
    ],
  },
];

async function compressImageToDataUrl(file: File, maxSize = 256): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Không đọc được file ảnh'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('File ảnh không hợp lệ'));
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Không thể xử lý ảnh'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const webp = canvas.toDataURL('image/webp', 0.85);
        resolve(webp.startsWith('data:image/webp') ? webp : canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function ProfilePage() {
  const { user, setUser, logout } = useAuthStore();
  const { theme, setTheme, pushToast } = useUiStore();
  const navigate = useNavigate();
  const [activeDoc, setActiveDoc] = useState<QuickDoc | null>(null);
  const [avatarLoading, setAvatarLoading] = useState(false);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [urlDraft, setUrlDraft] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    void authApi.me().then(setUser).catch(() => {});
  }, [setUser]);

  const saveAvatar = async (nextUrl: string | null) => {
    setAvatarLoading(true);
    try {
      const updated = await authApi.updateMe({ avatarUrl: nextUrl ?? '' });
      setUser(updated);
      pushToast('success', nextUrl ? 'Đã cập nhật ảnh đại diện' : 'Đã xóa ảnh đại diện');
      setShowUrlInput(false);
      setUrlDraft('');
    } catch (err) {
      pushToast('error', extractErrorMessage(err));
    } finally {
      setAvatarLoading(false);
    }
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      pushToast('error', 'Vui lòng chọn tệp hình ảnh (PNG, JPG, WebP)');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      pushToast('error', 'Kích thước ảnh tối đa 5 MB');
      return;
    }
    try {
      const dataUrl = await compressImageToDataUrl(file);
      await saveAvatar(dataUrl);
    } catch (err) {
      pushToast('error', extractErrorMessage(err));
    }
  };

  const themeCards: { id: ThemeMode; label: string; desc: string; icon: typeof Sun }[] = [
    {
      id: 'light',
      label: 'Chế độ Sáng',
      desc: 'Nền sáng thanh lịch, độ tương phản cao, tối ưu khi học tập trên giảng đường ban ngày.',
      icon: Sun,
    },
    {
      id: 'dark',
      label: 'Chế độ Tối',
      desc: 'Tông màu #0B0E0F chuẩn developer, dịu mắt khi làm đồ án và code xuyên đêm.',
      icon: Moon,
    },
    {
      id: 'system',
      label: 'Theo hệ thống',
      desc: 'Tự động đồng bộ theo cấu hình của hệ điều hành (Windows / macOS / Linux).',
      icon: Monitor,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs text-slate-500">Kiro / Tài khoản &amp; Cài đặt / Hồ sơ cá nhân</p>
          <h1 className="mt-1 playfair-display text-3xl tracking-tight text-slate-900 dark:text-white">
            Hồ sơ cá nhân &amp; Cài đặt
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Quản lý thông tin tài khoản, đặc quyền ưu đãi sinh viên, cấu hình giao diện và kênh hỗ trợ kỹ thuật nhanh.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Phiên đang hoạt động
        </span>
      </div>

      {/* Row 1: Account Info + Student Status */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Account Card */}
        <div className="rounded-xl border border-border bg-surface p-6 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-semibold">
              <UserIcon className="h-4 w-4 text-primary-500" /> Thông tin tài khoản
            </h2>
            <span className="rounded-full bg-primary-50 px-2.5 py-0.5 text-[11px] font-semibold text-primary-600 dark:bg-primary-500/15 dark:text-primary-400">
              {user?.role ?? 'USER'}
            </span>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-4 rounded-xl border border-border bg-app p-4">
            <div className="relative shrink-0">
              <UserAvatar
                size="xl"
                name={user?.fullName}
                email={user?.email}
                avatarUrl={user?.avatarUrl}
                verified={user?.studentVerified}
              />
              <button
                type="button"
                disabled={avatarLoading}
                onClick={() => fileInputRef.current?.click()}
                aria-label="Đổi ảnh đại diện"
                title="Tải ảnh đại diện lên"
                className="glass-hover absolute -left-1 -top-1 grid size-7 place-items-center rounded-full border border-border bg-surface text-slate-700 shadow-sm transition-[background-color,box-shadow,transform] duration-200 active:scale-90 disabled:opacity-50 dark:text-slate-200"
              >
                <Camera className="h-3.5 w-3.5" />
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                onChange={(e) => void handleFileChange(e)}
                className="hidden"
              />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-base font-bold">{user?.fullName ?? '—'}</p>
                {user?.studentVerified && (
                  <span className="rounded bg-primary-50 px-2 py-0.5 text-[10px] font-semibold text-primary-600 dark:bg-primary-500/15 dark:text-primary-400">
                    Student Tier
                  </span>
                )}
              </div>
              <p className="mt-1 truncate font-mono text-xs text-slate-500">UID: {user?.id ?? '—'}</p>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={avatarLoading}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex h-8 items-center gap-1.5 rounded-full bg-primary-500 px-3 text-xs font-semibold text-white shadow-sm shadow-primary-500/25 transition-[background-color,box-shadow,transform] duration-200 hover:bg-primary-600 active:scale-95 disabled:opacity-50 dark:bg-white dark:text-[#0B0E0F] dark:hover:bg-slate-200"
                >
                  <Upload className="h-3.5 w-3.5" />
                  {avatarLoading ? 'Đang lưu...' : 'Tải ảnh lên'}
                </button>
                <button
                  type="button"
                  disabled={avatarLoading}
                  onClick={() => {
                    setUrlDraft(user?.avatarUrl?.startsWith('http') ? user.avatarUrl : '');
                    setShowUrlInput((v) => !v);
                  }}
                  className="glass-hover inline-flex h-8 items-center gap-1.5 rounded-full border border-slate-200/70 bg-white/60 px-3 text-xs font-semibold backdrop-blur-sm transition-[background-color,box-shadow,transform] duration-200 active:scale-95 disabled:opacity-50 dark:border-white/10 dark:bg-white/[0.06]"
                >
                  <Link2 className="h-3.5 w-3.5" /> Dán URL
                </button>
                {user?.avatarUrl && (
                  <button
                    type="button"
                    disabled={avatarLoading}
                    onClick={() => void saveAvatar(null)}
                    className="inline-flex h-8 items-center gap-1 rounded-full px-3 text-xs font-semibold text-red-500 transition-[background-color,transform] duration-200 hover:bg-red-500/10 active:scale-95 disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Xóa ảnh
                  </button>
                )}
              </div>
            </div>
          </div>

          {showUrlInput && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!urlDraft.trim()) return;
                void saveAvatar(urlDraft.trim());
              }}
              className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-border bg-app p-3"
            >
              <input
                type="url"
                required
                value={urlDraft}
                onChange={(e) => setUrlDraft(e.target.value)}
                placeholder="https://example.com/avatar.png"
                className="h-9 min-w-[200px] flex-1 rounded-lg border border-border bg-surface px-3 text-xs outline-none focus:ring-2 focus:ring-primary-500"
              />
              <button
                type="submit"
                disabled={avatarLoading}
                className="h-9 rounded-full bg-primary-500 px-4 text-xs font-semibold text-white transition-[background-color,transform] duration-200 hover:bg-primary-600 active:scale-95 disabled:opacity-50 dark:bg-white dark:text-[#0B0E0F] dark:hover:bg-slate-200"
              >
                Lưu URL
              </button>
              <button
                type="button"
                onClick={() => setShowUrlInput(false)}
                className="glass-hover h-9 rounded-full border border-slate-200/70 bg-white/60 px-3 text-xs font-semibold active:scale-95 dark:border-white/10 dark:bg-white/[0.06]"
              >
                Hủy
              </button>
            </form>
          )}

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-border bg-app p-3.5">
              <p className="text-xs text-slate-500">Email Học tập / Công việc</p>
              <p className="mt-1 truncate font-mono text-xs font-semibold">{user?.email ?? '—'}</p>
              <p
                className={cn(
                  'mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium',
                  user?.studentVerified ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500',
                )}
              >
                {user?.studentVerified ? (
                  <>
                    <CheckCircle2 className="h-3 w-3" /> Edu domain verified
                  </>
                ) : (
                  'Email tiêu chuẩn'
                )}
              </p>
            </div>

            <div className="rounded-xl border border-border bg-app p-3.5">
              <p className="text-xs text-slate-500">Phương thức bảo mật</p>
              <p className="mt-1 text-xs font-semibold">JWT Bearer Token</p>
              <p className="mt-1.5 inline-flex items-center gap-1 text-[11px] text-slate-500">
                <ShieldCheck className="h-3 w-3 text-primary-500" /> Mật khẩu mã hóa BCrypt
              </p>
            </div>
          </div>
        </div>

        {/* Student Verification Card */}
        <div className="flex flex-col justify-between rounded-xl border border-border bg-surface p-6 lg:col-span-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              {user?.studentVerified ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="h-3.5 w-3.5" /> ĐÃ XÁC THỰC SINH VIÊN
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-600 dark:text-amber-400">
                  CHƯA XÁC THỰC SINH VIÊN
                </span>
              )}
              <GraduationCap className="h-5 w-5 text-primary-500" />
            </div>

            <div className="mt-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Trạng thái ưu đãi</p>
              <p className="mt-1 text-sm font-bold">
                {user?.studentVerified
                  ? 'Tài khoản Sinh viên (.edu.vn)'
                  : 'Tài khoản Tiêu chuẩn'}
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                {user?.studentVerified
                  ? 'Tự động giảm giá sinh viên khi đặt đơn mới và gia hạn.'
                  : 'Đăng ký bằng email .edu.vn để tự động nhận ưu đãi giảm 20%.'}
              </p>
            </div>

            <div className="mt-4 rounded-xl border border-primary-500/20 bg-primary-50/70 p-4 dark:bg-primary-500/10">
              <p className="text-xs font-semibold text-primary-700 dark:text-primary-400">Đặc quyền tài khoản Kiro:</p>
              <ul className="mt-2.5 space-y-2 text-xs text-slate-600 dark:text-slate-300">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                  <span>Giảm 20% cho mọi chu kỳ thuê và gia hạn VPS (tài khoản .edu.vn)</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                  <span>Thanh toán VietQR kích hoạt tự động trong ~1 phút</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                  <span>Web Console (xterm.js) &amp; Cài lại OS 1-Click</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* Row 2: Appearance */}
      <div className="rounded-xl border border-border bg-surface p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-base font-semibold">
              <Palette className="h-4 w-4 text-primary-500" /> Giao diện hiển thị (Appearance)
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Tùy chỉnh không gian làm việc phù hợp với thói quen lập trình ban ngày và code đêm.
            </p>
          </div>
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-3">
          {themeCards.map((card) => {
            const active = theme === card.id;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => setTheme(card.id)}
                className={cn(
                  'flex flex-col rounded-xl border p-4 text-left transition',
                  active
                    ? 'border-primary-500 bg-primary-50/40 ring-1 ring-primary-500 dark:bg-primary-500/10'
                    : 'border-border bg-app hover:border-primary-500/50',
                )}
              >
                <div className="flex w-full items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-sm font-semibold">
                    <card.icon className="h-4 w-4 text-primary-500" />
                    {card.label}
                  </span>
                  {active && (
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary-500 text-white">
                      <Check className="h-3 w-3" />
                    </span>
                  )}
                </div>

                {/* Mini Preview */}
                <div className="mt-3 h-20 w-full overflow-hidden rounded-lg border border-border">
                  {card.id === 'light' && (
                    <div className="h-full bg-[#F8FAFC] p-2.5">
                      <div className="flex gap-1">
                        <span className="h-2 w-2 rounded-full bg-red-400" />
                        <span className="h-2 w-2 rounded-full bg-amber-400" />
                        <span className="h-2 w-2 rounded-full bg-emerald-400" />
                      </div>
                      <div className="mt-2.5 h-2.5 w-2/3 rounded bg-slate-200" />
                      <div className="mt-1.5 h-2.5 w-1/2 rounded bg-primary-500/30" />
                    </div>
                  )}
                  {card.id === 'dark' && (
                    <div className="h-full bg-[#0B0E0F] p-2.5">
                      <div className="flex gap-1">
                        <span className="h-2 w-2 rounded-full bg-red-500" />
                        <span className="h-2 w-2 rounded-full bg-amber-500" />
                        <span className="h-2 w-2 rounded-full bg-emerald-500" />
                      </div>
                      <div className="mt-2.5 h-2.5 w-2/3 rounded bg-slate-700" />
                      <div className="mt-1.5 h-2.5 w-1/2 rounded bg-primary-500/50" />
                    </div>
                  )}
                  {card.id === 'system' && (
                    <div className="grid h-full grid-cols-2">
                      <div className="bg-[#F8FAFC] p-2.5">
                        <div className="h-2.5 w-3/4 rounded bg-slate-200" />
                        <div className="mt-1.5 h-2.5 w-1/2 rounded bg-primary-500/30" />
                      </div>
                      <div className="bg-[#0B0E0F] p-2.5">
                        <div className="h-2.5 w-3/4 rounded bg-slate-700" />
                        <div className="mt-1.5 h-2.5 w-1/2 rounded bg-primary-500/50" />
                      </div>
                    </div>
                  )}
                </div>

                <p className="mt-3 text-xs leading-relaxed text-slate-500">{card.desc}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Row 3: Support & Quick Docs */}
      <div className="space-y-4">
        <div>
          <h2 className="text-lg font-bold">Kênh hỗ trợ &amp; Cẩm nang Sinh viên</h2>
          <p className="text-xs text-slate-500">
            Giải đáp sự cố trong quá trình deploy đồ án, lab bài tập lớn và quản trị hệ thống.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Support channels */}
          <div className="space-y-4 lg:col-span-5">
            <div className="rounded-xl border border-border bg-surface p-5">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-50 text-primary-600 dark:bg-primary-500/15 dark:text-primary-400">
                    <Users className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold">Discord Kiro Devs</h3>
                    <p className="text-xs text-emerald-600 dark:text-emerald-400">● Cộng đồng sinh viên CNTT</p>
                  </div>
                </div>
                <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[10px] text-slate-500 dark:bg-slate-800">
                  #community
                </span>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                Nhóm trao đổi về đồ án môn học, hướng dẫn cài Docker, Nginx và giải đáp lỗi máy chủ từ các bạn đi
                trước.
              </p>
              <a
                href="https://discord.com"
                target="_blank"
                rel="noreferrer"
                className="mt-4 flex h-9 items-center justify-center gap-2 rounded-lg bg-primary-500 text-xs font-semibold text-white hover:bg-primary-600"
              >
                <Users className="h-3.5 w-3.5" /> Tham gia máy chủ Discord
              </a>
            </div>

            <div className="rounded-xl border border-border bg-surface p-5">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-500/10 text-primary-600 dark:text-primary-400">
                    <MessageSquare className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold">Zalo Kỹ thuật Khẩn cấp</h3>
                    <p className="text-xs text-slate-500">Hỗ trợ đối soát &amp; sự cố nhanh</p>
                  </div>
                </div>
                <span className="rounded bg-primary-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-primary-600 dark:text-primary-400">
                  SLA Nhanh
                </span>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                Kênh ưu tiên xử lý đối soát giao dịch chuyển khoản sai số tiền hoặc sự cố không truy cập được VPS.
              </p>
              <a
                href="https://zalo.me"
                target="_blank"
                rel="noreferrer"
                className="mt-4 flex h-9 items-center justify-center gap-2 rounded-lg border border-border bg-app text-xs font-semibold hover:border-primary-500 hover:text-primary-600"
              >
                <MessageSquare className="h-3.5 w-3.5" /> Chat Zalo Hỗ trợ
              </a>
            </div>
          </div>

          {/* Quick Docs */}
          <div className="rounded-xl border border-border bg-surface p-5 lg:col-span-7">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-sm font-semibold">
                <BookOpen className="h-4 w-4 text-primary-500" /> Tài liệu thực hành nhanh (Quick Docs)
              </h3>
              <span className="text-xs text-slate-400">Bấm vào thẻ để xem lệnh</span>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {QUICK_DOCS.map((doc) => (
                <button
                  key={doc.id}
                  type="button"
                  onClick={() => setActiveDoc(doc)}
                  className="flex flex-col justify-between rounded-xl border border-border bg-app p-4 text-left transition hover:border-primary-500"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-50 text-primary-600 dark:bg-primary-500/15 dark:text-primary-400">
                        <doc.icon className="h-4 w-4" />
                      </span>
                      <span className="text-[11px] text-slate-400">{doc.readTime}</span>
                    </div>
                    <h4 className="mt-3 text-xs font-semibold">{doc.title}</h4>
                    <p className="mt-1 text-[11px] leading-relaxed text-slate-500">{doc.summary}</p>
                  </div>
                  <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-primary-500">
                    Đọc hướng dẫn <ArrowRight className="h-3 w-3" />
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Row 4: Logout */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-surface p-4">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-red-500/10 text-red-500">
            <LogOut className="h-4 w-4" />
          </span>
          <div>
            <p className="text-sm font-semibold">Đăng xuất phiên làm việc</p>
            <p className="text-xs text-slate-500">Xóa Access Token khỏi trình duyệt hiện tại và quay về trang đăng nhập.</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            logout();
            navigate('/login');
          }}
          className="inline-flex h-9 items-center gap-1.5 rounded-full bg-red-500/10 px-4 text-xs font-semibold text-red-600 hover:bg-red-500 hover:text-white dark:text-red-400 active:scale-95 transition-[background-color,box-shadow,transform] duration-200"
        >
          <LogOut className="h-3.5 w-3.5" /> Đăng xuất an toàn
        </button>
      </div>

      {/* Quick Doc Modal */}
      {activeDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-border bg-elevated p-6 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-50 text-primary-600 dark:bg-primary-500/15 dark:text-primary-400">
                  <activeDoc.icon className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="text-base font-bold">{activeDoc.title}</h3>
                  <p className="text-xs text-slate-500">{activeDoc.readTime}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveDoc(null)}
                aria-label="Đóng tài liệu"
                className="glass-hover rounded-full p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-90 transition-[background-color,box-shadow,transform] duration-200"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-3 text-xs text-slate-600 dark:text-slate-300">{activeDoc.summary}</p>
            <div className="mt-4 space-y-2 rounded-xl border border-border bg-app p-4 font-mono text-xs leading-relaxed">
              {activeDoc.content.map((line) => (
                <p key={line}>{line}</p>
              ))}
            </div>
            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setActiveDoc(null)}
                className="h-9 rounded-full bg-primary-500 px-4 text-xs font-semibold text-white hover:bg-primary-600 active:scale-95 transition-[background-color,box-shadow,transform] duration-200 dark:bg-white dark:text-[#0B0E0F] dark:hover:bg-slate-200"
              >
                Đã hiểu
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
