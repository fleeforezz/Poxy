import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Home, SearchX } from 'lucide-react';

export function NotFoundPage() {
  const navigate = useNavigate();

  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4 py-16">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-md rounded-3xl border border-border bg-surface p-8 text-center shadow-sm dark:border-white/[0.08]"
      >
        <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-50 px-3 py-1 font-mono text-xs font-semibold text-primary-600 dark:bg-primary-500/15 dark:text-primary-400">
          HTTP 404 Not Found
        </span>

        <div className="mx-auto mt-6 flex h-20 w-20 items-center justify-center rounded-full border border-border bg-app text-primary-500 dark:border-white/10">
          <SearchX className="h-10 w-10" />
        </div>

        <p className="mt-4 playfair-display text-5xl tracking-tight text-slate-300 dark:text-slate-700">404</p>
        <h1 className="mt-2 playfair-display text-2xl text-slate-900 dark:text-white">Không tìm thấy trang yêu cầu</h1>
        <p className="mt-2 text-sm text-slate-500">
          Đường dẫn có thể đã bị thay đổi, nhập sai hoặc tài nguyên bạn đang tìm không còn tồn tại trên hệ thống.
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/"
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-primary-500 px-5 text-xs font-semibold text-white shadow-sm shadow-primary-500/25 transition-[background-color,box-shadow,transform] duration-200 hover:bg-primary-600 active:scale-95 dark:bg-white dark:text-[#0B0E0F] dark:hover:bg-slate-200"
          >
            <Home className="h-3.5 w-3.5" /> Về trang chủ
          </Link>
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="glass-hover inline-flex h-10 items-center gap-1.5 rounded-full border border-slate-200/70 bg-white/60 px-4 text-xs font-semibold backdrop-blur-sm transition-[background-color,box-shadow,transform] duration-200 active:scale-95 dark:border-white/10 dark:bg-white/[0.06]"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Quay lại trang trước
          </button>
        </div>
      </motion.div>
    </div>
  );
}
