import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  ArrowRight,
  AtSign,
  CheckCircle2,
  Circle,
  Eye,
  EyeOff,
  GraduationCap,
  Lock,
  ShieldCheck,
  Sparkles,
  Star,
  TerminalSquare,
  User,
  Users,
  Zap,
} from 'lucide-react';
import { authApi } from '@/api/auth';
import { extractErrorMessage } from '@/api/client';
import { useAuthStore } from '@/stores/auth.store';
import { useUiStore } from '@/stores/ui.store';
import { cn } from '@/lib/format';

const schema = z
  .object({
    fullName: z.string().min(2, 'Nhập họ tên tối thiểu 2 ký tự').max(120),
    email: z.string().email('Email không hợp lệ'),
    password: z.string().min(8, 'Mật khẩu tối thiểu 8 ký tự').max(72),
    confirmPassword: z.string(),
    acceptTerms: z.literal(true, {
      errorMap: () => ({ message: 'Bạn cần đồng ý Điều khoản sử dụng để tiếp tục' }),
    }),
    newsletter: z.boolean().optional(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Mật khẩu nhập lại không khớp',
    path: ['confirmPassword'],
  });

type FormData = z.infer<typeof schema>;

const PERKS = [
  {
    icon: Zap,
    title: 'Khởi tạo siêu tốc ~60s',
    desc: 'Thanh toán VietQR khớp tự động 100%. Nhận IP & root password ngay trên Dashboard.',
  },
  {
    icon: TerminalSquare,
    title: 'Web Console & Cài lại OS 1-Click',
    desc: 'Thoải mái thử nghiệm, phá hỏng và cài lại Ubuntu/Debian không giới hạn trong 30 giây.',
  },
  {
    icon: GraduationCap,
    title: 'Giảm 20% với email .edu.vn',
    desc: 'Tự động áp dụng ưu đãi sinh viên ngay khi đăng ký bằng email trường đại học.',
  },
  {
    icon: Users,
    title: 'Hỗ trợ sinh viên làm đồ án',
    desc: 'Phù hợp chạy Docker, Nginx, Spring Boot, Node.js và thực hành quản trị Linux.',
  },
];

export function RegisterPage() {
  const [showPw, setShowPw] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const setSession = useAuthStore((s) => s.setSession);
  const pushToast = useUiStore((s) => s.pushToast);
  const navigate = useNavigate();

  const {
    register,
    watch,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { acceptTerms: true, newsletter: true },
  });

  const passwordVal = watch('password') ?? '';
  const emailVal = (watch('email') ?? '').trim().toLowerCase();
  const isEduEmail = emailVal.endsWith('.edu.vn');

  const hasLen = passwordVal.length >= 8;
  const hasCase = /[a-z]/.test(passwordVal) && /[A-Z]/.test(passwordVal);
  const hasNumOrSpec = /[0-9!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(passwordVal);
  const strengthScore = (hasLen ? 1 : 0) + (hasCase ? 1 : 0) + (hasNumOrSpec ? 1 : 0);

  const strengthLabel =
    passwordVal.length === 0
      ? 'Chưa nhập'
      : strengthScore === 3
        ? 'Mạnh'
        : strengthScore === 2
          ? 'Trung bình'
          : 'Yếu';

  const onSubmit = async (data: FormData) => {
    setServerError(null);
    try {
      const res = await authApi.register({
        fullName: data.fullName,
        email: data.email,
        password: data.password,
      });
      setSession(res.accessToken, res.user);
      pushToast('success', 'Đăng ký tài khoản thành công');
      navigate('/app');
    } catch (err) {
      setServerError(extractErrorMessage(err));
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="grid gap-8 lg:grid-cols-12"
      >
        {/* Left: Form */}
        <div className="rounded-3xl border border-border bg-surface p-6 shadow-sm dark:border-white/[0.08] sm:p-8 lg:col-span-7">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-400/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-primary-600 dark:text-accent-400">
              <span className="h-1.5 w-1.5 rounded-full bg-accent-400" /> Tạo tài khoản sinh viên
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
              <Zap className="h-3 w-3" /> Cấp VPS tự động
            </span>
          </div>

          <h1 className="mt-4 playfair-display text-3xl tracking-tight text-slate-900 dark:text-white">Bắt đầu với Kiro</h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Khởi tạo máy chủ Cloud VPS chỉ trong 1 phút. Hoàn toàn tự động, thanh toán VietQR không cần thẻ tín dụng.
          </p>

          {serverError && (
            <div className="mt-4 rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-600 dark:text-red-400">
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
            {/* Full name */}
            <div>
              <div className="flex items-center justify-between text-xs">
                <label className="font-semibold text-slate-700 dark:text-slate-200">Họ và tên</label>
                <span className="text-slate-400">Bắt buộc</span>
              </div>
              <div className="relative mt-1.5">
                <User className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <input
                  {...register('fullName')}
                  placeholder="Nguyễn Văn Dev"
                  className="h-10 w-full rounded-lg border border-border bg-app pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>
              {errors.fullName && <p className="mt-1 text-xs text-red-500">{errors.fullName.message}</p>}
            </div>

            {/* Email */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-1 text-xs">
                <label className="font-semibold text-slate-700 dark:text-slate-200">Địa chỉ Email</label>
                <span className="inline-flex items-center gap-1 font-medium text-primary-600 dark:text-primary-400">
                  <GraduationCap className="h-3.5 w-3.5" /> Dùng email <code className="font-mono">.edu.vn</code> để
                  giảm 20%
                </span>
              </div>
              <div className="relative mt-1.5">
                <AtSign className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="email"
                  {...register('email')}
                  placeholder="tensinhvien@hust.edu.vn hoặc user@gmail.com"
                  className="h-10 w-full rounded-lg border border-border bg-app pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>
              {isEduEmail && (
                <p className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Nhận diện email sinh viên — Tự động áp dụng ưu đãi −20%
                </p>
              )}
              {errors.email && <p className="mt-1 text-xs text-red-500">{errors.email.message}</p>}
            </div>

            {/* Password */}
            <div>
              <div className="flex items-center justify-between text-xs">
                <label className="font-semibold text-slate-700 dark:text-slate-200">Mật khẩu</label>
                <span className="text-slate-400">(Tối thiểu 8 ký tự)</span>
              </div>
              <div className="relative mt-1.5">
                <Lock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <input
                  type={showPw ? 'text' : 'password'}
                  {...register('password')}
                  placeholder="••••••••••••"
                  className="h-10 w-full rounded-lg border border-border bg-app pl-9 pr-10 text-sm outline-none focus:ring-2 focus:ring-primary-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  aria-label="Hiện/ẩn mật khẩu"
                  className="glass-hover absolute right-1.5 top-1.5 grid size-7 place-items-center rounded-full text-slate-400 transition-[background-color,box-shadow,transform] duration-200 hover:text-slate-600 active:scale-90"
                >
                  {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.password && <p className="mt-1 text-xs text-red-500">{errors.password.message}</p>}

              {/* Password strength meter */}
              <div className="mt-2.5 rounded-lg border border-border bg-app p-3">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-500">Độ an toàn:</span>
                  <span
                    className={cn(
                      'font-semibold',
                      strengthScore === 3 && 'text-emerald-500',
                      strengthScore === 2 && 'text-amber-500',
                      strengthScore === 1 && 'text-red-500',
                      strengthScore === 0 && 'text-slate-400',
                    )}
                  >
                    {strengthLabel}
                  </span>
                </div>
                <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                  {[1, 2, 3].map((step) => (
                    <div
                      key={step}
                      className={cn(
                        'h-1.5 rounded-full transition-colors',
                        strengthScore >= step
                          ? strengthScore === 3
                            ? 'bg-emerald-500'
                            : strengthScore === 2
                              ? 'bg-amber-500'
                              : 'bg-red-500'
                          : 'bg-slate-200 dark:bg-slate-700',
                      )}
                    />
                  ))}
                </div>
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px]">
                  {[
                    { ok: hasLen, label: '≥ 8 ký tự' },
                    { ok: hasCase, label: 'Hoa & thường' },
                    { ok: hasNumOrSpec, label: 'Số / ký tự đặc biệt' },
                  ].map((item) => (
                    <span
                      key={item.label}
                      className={cn(
                        'inline-flex items-center gap-1',
                        item.ok ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400',
                      )}
                    >
                      {item.ok ? <CheckCircle2 className="h-3 w-3" /> : <Circle className="h-3 w-3" />}
                      {item.label}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Confirm Password */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                Nhập lại mật khẩu
              </label>
              <div className="relative mt-1.5">
                <ShieldCheck className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <input
                  type={showPw ? 'text' : 'password'}
                  {...register('confirmPassword')}
                  placeholder="••••••••••••"
                  className="h-10 w-full rounded-lg border border-border bg-app pl-9 pr-10 text-sm outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>
              {errors.confirmPassword && (
                <p className="mt-1 text-xs text-red-500">{errors.confirmPassword.message}</p>
              )}
            </div>

            {/* Checkboxes */}
            <div className="space-y-2 pt-1 text-xs text-slate-600 dark:text-slate-400">
              <label className="flex items-start gap-2">
                <input
                  type="checkbox"
                  {...register('acceptTerms')}
                  className="mt-0.5 h-4 w-4 rounded border-border accent-primary-500"
                />
                <span>
                  Tôi đồng ý với <span className="font-medium text-primary-500">Điều khoản sử dụng</span> và{' '}
                  <span className="font-medium text-primary-500">Chính sách bảo mật (AUP)</span> của Kiro.
                </span>
              </label>
              {errors.acceptTerms && <p className="text-xs text-red-500">{errors.acceptTerms.message}</p>}

              <label className="flex items-start gap-2">
                <input
                  type="checkbox"
                  {...register('newsletter')}
                  className="mt-0.5 h-4 w-4 rounded border-border accent-primary-500"
                />
                <span>Nhận thông báo cập nhật hạ tầng, coupon sinh viên và lịch bảo trì hệ thống qua email.</span>
              </label>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-primary-500 text-sm font-semibold text-white shadow-sm shadow-primary-500/25 transition-[background-color,box-shadow,transform] duration-200 hover:bg-primary-600 active:scale-95 disabled:opacity-50 dark:bg-white dark:text-[#0B0E0F] dark:hover:bg-slate-200"
            >
              {isSubmitting ? 'Đang tạo tài khoản...' : 'Tạo tài khoản ngay'} <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4 text-xs text-slate-500">
            <span>
              Đã có tài khoản Kiro?{' '}
              <Link to="/login" className="font-semibold text-primary-500 hover:underline">
                Đăng nhập ngay
              </Link>
            </span>
            <Link to="/#faq" className="hover:text-primary-500">
              Cần trợ giúp?
            </Link>
          </div>
        </div>

        {/* Right: Dark Showcase Panel */}
        <aside className="hidden flex-col justify-between rounded-2xl border border-slate-800 bg-[#0B0E0F] p-7 text-slate-100 shadow-xl lg:col-span-5 lg:flex">
          <div>
            {/* Mini Terminal */}
            <div className="overflow-hidden rounded-xl border border-white/10 bg-black/40">
              <div className="flex items-center justify-between border-b border-white/10 bg-white/5 px-3.5 py-2">
                <div className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-red-500" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                </div>
                <span className="font-mono text-[11px] text-slate-400">bash · kiro-cli</span>
                <span className="w-6" />
              </div>
              <div className="space-y-1.5 p-4 font-mono text-xs leading-relaxed">
                <p className="text-slate-300">
                  <span className="text-accent-400">$</span> kiro register --student
                </p>
                <p className="text-emerald-400">✓ Auto-verifying student domain (.edu.vn)... OK!</p>
                <p className="text-cyan-300">✓ 20% discount: EDU-AUTOPASS applied</p>
                <p className="text-amber-300">✓ Ready to deploy KVM / NAT instance in 60s</p>
                <p className="pt-1 text-slate-400">
                  root@kiro:~# <span className="inline-block h-3.5 w-1.5 animate-pulse bg-accent-400 align-middle" />
                </p>
              </div>
            </div>

            {/* Perks */}
            <div className="mt-6">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
                <Sparkles className="h-4 w-4 text-accent-400" /> Đặc quyền thành viên Kiro
              </h2>
              <div className="mt-3 space-y-2.5">
                {PERKS.map((p) => (
                  <div
                    key={p.title}
                    className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/[0.04] p-3.5"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-500/20 text-primary-400">
                      <p.icon className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-xs font-semibold text-white">{p.title}</p>
                      <p className="mt-0.5 text-[11px] leading-relaxed text-slate-400">{p.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Testimonial + Trust footer */}
          <div className="mt-6 space-y-4">
            <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold text-white">Phạm Minh Tuấn</p>
                  <p className="text-[11px] text-slate-400">Sinh viên Năm 3 - ĐH Bách Khoa HN</p>
                </div>
                <div className="flex gap-0.5 text-amber-400">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star key={s} className="h-3 w-3 fill-current" />
                  ))}
                </div>
              </div>
              <p className="mt-2.5 text-[11px] italic leading-relaxed text-slate-300">
                &ldquo;Mình dùng Kiro để host project tốt nghiệp và làm bài tập lớn Hệ điều hành. Quét mã VietQR là có
                VPS chạy liền, mạng trong nước ping mượt mà giá sinh viên.&rdquo;
              </p>
            </div>

            <div className="flex items-center justify-between border-t border-white/10 pt-3 text-[11px] text-slate-400">
              <span>Bảo mật JWT</span>
              <span>Không lưu thẻ tín dụng</span>
              <span>Cấp máy tự động</span>
            </div>
          </div>
        </aside>
      </motion.div>
    </div>
  );
}
