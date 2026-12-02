import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Inbox } from 'lucide-react';

interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description?: string;
  actionLabel?: string;
  actionTo?: string;
  onAction?: () => void;
  secondaryLabel?: string;
  onSecondary?: () => void;
}

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  actionTo,
  onAction,
  secondaryLabel,
  onSecondary,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-surface px-6 py-12 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-border bg-app text-primary-500 shadow-sm">
        {icon ?? <Inbox className="h-6 w-6" />}
      </div>
      <h3 className="mt-4 text-base font-bold">{title}</h3>
      {description && <p className="mt-1.5 max-w-md text-xs leading-relaxed text-slate-500">{description}</p>}

      {(actionLabel || secondaryLabel) && (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          {actionLabel && actionTo && (
            <Link
              to={actionTo}
              className="inline-flex h-[38px] items-center rounded-full bg-primary-500 px-4 text-xs font-semibold text-white shadow-sm shadow-primary-500/25 transition-[background-color,box-shadow,transform] duration-200 hover:bg-primary-600 active:scale-95 dark:bg-white dark:text-[#0B0E0F] dark:hover:bg-slate-200"
            >
              {actionLabel}
            </Link>
          )}
          {actionLabel && !actionTo && onAction && (
            <button
              type="button"
              onClick={onAction}
              className="inline-flex h-[38px] items-center rounded-full bg-primary-500 px-4 text-xs font-semibold text-white shadow-sm shadow-primary-500/25 transition-[background-color,box-shadow,transform] duration-200 hover:bg-primary-600 active:scale-95 dark:bg-white dark:text-[#0B0E0F] dark:hover:bg-slate-200"
            >
              {actionLabel}
            </button>
          )}
          {secondaryLabel && onSecondary && (
            <button
              type="button"
              onClick={onSecondary}
              className="glass-hover inline-flex h-[38px] items-center rounded-full border border-slate-200/70 bg-white/60 px-4 text-xs font-semibold backdrop-blur-sm transition-[background-color,box-shadow,transform] duration-200 active:scale-95 dark:border-white/10 dark:bg-white/[0.06]"
            >
              {secondaryLabel}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
