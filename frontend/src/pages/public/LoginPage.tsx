import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff } from 'lucide-react';
import { authApi } from '@/api/auth';
import { extractErrorMessage } from '@/api/client';
import { useAuthStore } from '@/stores/auth.store';
import { useUiStore } from '@/stores/ui.store';

const schema = z.object({
  email: z.string().email('Email không hợp lệ'),
  password: z.string().min(1, 'Vui lòng nhập mật khẩu'),
});
type FormData = z.infer<typeof schema>;

export function LoginPage() {
  const [showPw, setShowPw] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const setSession = useAuthStore((s) => s.setSession);
  const pushToast = useUiStore((s) => s.pushToast);
  const navigate = useNavigate();
  const [params] = useSearchParams();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  const onSubmit = async (data: FormData) => {
    setServerError(null);
    try {
      const res = await authApi.login(data);
      setSession(res.accessToken, res.user);
      pushToast('success', 'Đăng nhập thành công');
      const redirect = params.get('redirect');
      navigate(redirect && redirect.startsWith('/') ? redirect : res.user.role === 'ADMIN' ? '/admin' : '/app');
    } catch (err) {
      setServerError(extractErrorMessage(err, 'Email hoặc mật khẩu không đúng'));
    }
  };

  return (
    <div className="mx-auto flex max-w-md flex-col px-4 py-16">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="rounded-3xl border border-border bg-surface p-8 shadow-sm dark:border-white/[0.08]"
      >
        <div className="mb-4 flex items-center gap-2.5">
          <img src="/images/logos/64x64.svg" alt="Kiro logo" className="h-9 w-9 rounded-xl object-cover shadow-sm" />
          <span className="text-base font-bold tracking-tight text-slate-900 dark:text-white">Kiro</span>
        </div>
        <h1 className="playfair-display text-3xl text-slate-900 dark:text-white">Đăng nhập</h1>
        <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">Quản lý VPS và đơn hàng của bạn.</p>

        {serverError && (
          <div className="mt-4 rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-600 dark:text-red-400">
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
          <div>
            <label className="block text-sm font-medium">Email</label>
            <input
              type="email"
              {...register('email')}
              placeholder="ban@student.edu.vn"
              className="mt-1.5 h-10 w-full rounded-lg border border-border bg-app px-3 text-sm outline-none focus:ring-2 focus:ring-primary-500"
            />
            {errors.email && <p className="mt-1 text-xs text-red-500">{errors.email.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium">Mật khẩu</label>
            <div className="relative mt-1.5">
              <input
                type={showPw ? 'text' : 'password'}
                {...register('password')}
                className="h-10 w-full rounded-lg border border-border bg-app px-3 pr-10 text-sm outline-none focus:ring-2 focus:ring-primary-500"
              />
              <button
                type="button"
                onClick={() => setShowPw((v) => !v)}
                aria-label="Hiện/ẩn mật khẩu"
                className="glass-hover absolute right-1.5 top-1.5 grid size-7 place-items-center rounded-full text-slate-400 transition-[background-color,box-shadow,transform] duration-200 active:scale-90"
              >
                {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {errors.password && <p className="mt-1 text-xs text-red-500">{errors.password.message}</p>}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="h-10 w-full rounded-full bg-primary-500 text-sm font-semibold text-white shadow-sm shadow-primary-500/25 transition-[background-color,box-shadow,transform] duration-200 hover:bg-primary-600 active:scale-95 disabled:opacity-50 dark:bg-white dark:text-[#0B0E0F] dark:hover:bg-slate-200"
          >
            {isSubmitting ? 'Đang đăng nhập...' : 'Đăng nhập'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-500">
          Chưa có tài khoản?{' '}
          <Link to="/register" className="font-medium text-primary-500 hover:underline">
            Đăng ký ngay
          </Link>
        </p>
      </motion.div>
    </div>
  );
}
