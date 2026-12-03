import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle } from 'lucide-react';

interface ConfirmModalProps {
  open: boolean;
  title: string;
  description: string;
  confirmText?: string;
  requireMatchText?: string;
  loading?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

export function ConfirmModal({
  open,
  title,
  description,
  confirmText = 'Xác nhận',
  requireMatchText,
  loading = false,
  onConfirm,
  onClose,
}: ConfirmModalProps) {
  const [typed, setTyped] = useState('');
  const canSubmit = !requireMatchText || typed.trim() === requireMatchText;

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => {
              setTyped('');
              onClose();
            }}
            className="fixed inset-0 bg-black/55 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 6 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 w-full max-w-md rounded-3xl border border-border bg-elevated p-6 shadow-2xl dark:border-white/15"
          >
            <div className="flex items-start gap-3">
              <div className="rounded-full bg-red-500/15 p-2 text-red-500">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div className="flex-1">
                <h3 className="playfair-display text-lg text-slate-900 dark:text-white">{title}</h3>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{description}</p>
              </div>
            </div>

            {requireMatchText && (
              <div className="mt-4">
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                  Nhập <code className="font-mono font-semibold text-red-500">{requireMatchText}</code> để xác nhận:
                </label>
                <input
                  value={typed}
                  onChange={(e) => setTyped(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-xl border border-border bg-app px-3 text-sm outline-none focus:ring-2 focus:ring-primary-500"
                  placeholder={requireMatchText}
                />
              </div>
            )}

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setTyped('');
                  onClose();
                }}
                className="glass-hover h-10 rounded-full border border-slate-200/70 bg-white/60 px-4 text-sm font-semibold backdrop-blur-sm transition-[background-color,box-shadow,transform] duration-200 active:scale-95 dark:border-white/10 dark:bg-white/[0.06]"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={!canSubmit || loading}
                onClick={() => {
                  setTyped('');
                  onConfirm();
                }}
                className="h-10 rounded-full bg-red-500 px-4 text-sm font-semibold text-white shadow-sm shadow-red-500/25 transition-[background-color,box-shadow,transform] duration-200 hover:bg-red-600 active:scale-95 disabled:opacity-50"
              >
                {loading ? 'Đang xử lý...' : confirmText}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
