import { CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useUiStore } from '@/stores/ui.store';
import { cn } from '@/lib/format';

export function ToastContainer() {
  const { toasts, dismissToast } = useUiStore();

  return (
    <div className="fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={cn(
            'flex items-start gap-2.5 rounded-xl border border-border bg-elevated p-3.5 shadow-lg',
            t.type === 'error' && 'border-red-500/40',
            t.type === 'success' && 'border-emerald-500/40',
          )}
        >
          {t.type === 'success' && <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />}
          {t.type === 'error' && <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />}
          {t.type === 'info' && <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-500" />}
          <p className="flex-1 text-sm text-slate-800 dark:text-slate-100">{t.message}</p>
          <button
            type="button"
            onClick={() => dismissToast(t.id)}
            aria-label="Đóng thông báo"
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
