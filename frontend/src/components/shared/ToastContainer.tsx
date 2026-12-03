import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useUiStore } from '@/stores/ui.store';
import { cn } from '@/lib/format';

export function ToastContainer() {
  const { toasts, dismissToast } = useUiStore();

  return (
    <div className="fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0">
      <AnimatePresence initial={false}>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            layout
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, x: 24, scale: 0.96 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            role="status"
            className={cn(
              'flex items-start gap-2.5 rounded-2xl border border-border bg-elevated/95 p-3.5 shadow-xl backdrop-blur-xl dark:border-white/15',
              t.type === 'error' && 'border-red-500/40 dark:border-red-500/40',
              t.type === 'success' && 'border-emerald-500/40 dark:border-emerald-500/40',
              t.type === 'warning' && 'border-amber-500/40 dark:border-amber-500/40',
              t.type === 'info' && 'border-blue-500/30 dark:border-blue-500/30',
            )}
          >
            {t.type === 'success' && <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />}
            {t.type === 'error' && <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />}
            {t.type === 'warning' && <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />}
            {t.type === 'info' && <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-500" />}
            <p className="flex-1 text-sm text-slate-800 dark:text-slate-100">{t.message}</p>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              aria-label="Đóng thông báo"
              className="glass-hover grid size-6 shrink-0 place-items-center rounded-full text-slate-400 transition-[background-color,box-shadow,transform] duration-200 hover:text-slate-600 active:scale-90 dark:hover:text-slate-200"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
