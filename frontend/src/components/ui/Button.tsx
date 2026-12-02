import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/format';

export type ButtonVariant = 'primary' | 'secondary' | 'glass' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-primary-500 text-white shadow-sm shadow-primary-500/25 hover:bg-primary-600 active:bg-primary-700 dark:bg-white dark:text-[#0B0E0F] dark:shadow-white/10 dark:hover:bg-slate-200',
  secondary:
    'glass-hover border border-slate-200/70 bg-white/60 text-slate-700 backdrop-blur-sm dark:border-white/10 dark:bg-white/[0.06] dark:text-slate-200',
  glass:
    'glass-hover bg-white/55 text-slate-700 backdrop-blur-md dark:bg-white/[0.07] dark:text-slate-100',
  ghost:
    'glass-hover bg-transparent text-slate-600 dark:text-slate-300',
  danger:
    'bg-red-500 text-white shadow-sm shadow-red-500/25 hover:bg-red-600 active:bg-red-700',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-xs',
  md: 'h-[38px] px-4 text-sm',
  lg: 'h-11 px-6 text-sm',
  icon: 'size-[38px] p-0',
};

/**
 * Reusable pill button synced with the glassmorphism aside & navigation design.
 */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', loading = false, disabled, children, type = 'button', ...props }, ref) => {
    const isIcon = size === 'icon';

    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || loading}
        className={cn(
          'inline-flex shrink-0 items-center justify-center gap-2 rounded-full font-semibold transition-[background-color,box-shadow,transform] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50',
          isIcon ? 'active:scale-90' : 'active:scale-95',
          variantClasses[variant],
          sizeClasses[size],
          className,
        )}
        {...props}
      >
        {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
        {children}
      </button>
    );
  },
);

Button.displayName = 'Button';
