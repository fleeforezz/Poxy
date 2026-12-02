import { Link, isRouteErrorResponse, useRouteError } from 'react-router-dom';
import { AlertTriangle, Home, RefreshCw } from 'lucide-react';

export function RouteErrorPage() {
  const err = useRouteError();
  const detail = isRouteErrorResponse(err)
    ? `${err.status} ${err.statusText}`
    : err instanceof Error
      ? err.message
      : 'Đã xảy ra lỗi không mong muốn.';

  return (
    <div className="flex min-h-screen items-center justify-center bg-app px-4 py-16">
      <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-8 text-center shadow-sm">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-red-500/15 px-3 py-1 font-mono text-xs font-semibold text-red-600 dark:text-red-400">
          HTTP 500 Internal Error
        </span>

        <div className="mx-auto mt-6 flex h-20 w-20 items-center justify-center rounded-2xl border border-red-500/20 bg-red-500/10 text-red-500">
          <AlertTriangle className="h-10 w-10" />
        </div>

        <h1 className="mt-5 text-xl font-bold">Lỗi máy chủ hoặc giao diện</h1>
        <p className="mt-2 text-sm text-slate-500">
          Hệ thống gặp sự cố khi hiển thị trang này. Bạn có thể tải lại trang hoặc quay về trang chủ.
        </p>

        <pre className="mt-4 overflow-x-auto rounded-lg border border-border bg-app p-3 font-mono text-[11px] text-red-500">
          {detail}
        </pre>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-primary-500 px-5 text-xs font-semibold text-white shadow-sm shadow-primary-500/25 transition-[background-color,box-shadow,transform] duration-200 hover:bg-primary-600 active:scale-95 dark:bg-white dark:text-[#0B0E0F] dark:hover:bg-slate-200"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Thử tải lại
          </button>
          <Link
            to="/"
            className="glass-hover inline-flex h-10 items-center gap-1.5 rounded-full border border-slate-200/70 bg-white/60 px-4 text-xs font-semibold backdrop-blur-sm transition-[background-color,box-shadow,transform] duration-200 active:scale-95 dark:border-white/10 dark:bg-white/[0.06]"
          >
            <Home className="h-3.5 w-3.5" /> Về trang chủ
          </Link>
        </div>
      </div>
    </div>
  );
}
