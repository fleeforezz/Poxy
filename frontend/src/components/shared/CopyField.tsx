import { useState } from 'react';
import { Check, Copy, Eye, EyeOff } from 'lucide-react';
import { useUiStore } from '@/stores/ui.store';

interface CopyFieldProps {
  label?: string;
  value: string;
  secret?: boolean;
}

export function CopyField({ label, value, secret = false }: CopyFieldProps) {
  const [copied, setCopied] = useState(false);
  const [revealed, setRevealed] = useState(!secret);
  const pushToast = useUiStore((s) => s.pushToast);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(value);
    setCopied(true);
    pushToast('info', 'Đã sao chép vào clipboard');
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="flex flex-col gap-1">
      {label && <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</span>}
      <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-app px-3 py-2">
        <code className="truncate font-mono text-sm text-slate-900 dark:text-slate-100">
          {revealed ? value : '••••••••••••••••'}
        </code>
        <div className="flex shrink-0 items-center gap-1">
          {secret && (
            <button
              type="button"
              onClick={() => setRevealed((v) => !v)}
              aria-label={revealed ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
              className="glass-hover grid size-7 place-items-center rounded-full text-slate-500 transition-[background-color,box-shadow,transform] duration-200 active:scale-90 dark:text-slate-400"
            >
              {revealed ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          )}
          <button
            type="button"
            onClick={() => void handleCopy()}
            aria-label="Sao chép"
            className="glass-hover grid size-7 place-items-center rounded-full text-slate-500 transition-[background-color,box-shadow,transform] duration-200 active:scale-90 dark:text-slate-400"
          >
            {copied ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </div>
  );
}
