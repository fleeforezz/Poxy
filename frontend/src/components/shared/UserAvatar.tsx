import { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { cn } from '@/lib/format';

export type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

interface UserAvatarProps {
  name?: string | null;
  email?: string | null;
  avatarUrl?: string | null;
  verified?: boolean;
  size?: AvatarSize;
  className?: string;
}

const sizeClasses: Record<AvatarSize, string> = {
  xs: 'size-6 text-[11px]',
  sm: 'size-8 text-xs',
  md: 'size-9 text-sm',
  lg: 'size-11 text-base',
  xl: 'size-16 text-xl',
};

/**
 * Displays the user's avatar image with automatic fallback to name/email initials.
 */
export function UserAvatar({
  name,
  email,
  avatarUrl,
  verified = false,
  size = 'md',
  className,
}: UserAvatarProps) {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [avatarUrl]);

  const initial = (name?.trim()?.[0] ?? email?.[0] ?? 'P').toUpperCase();
  const showImage = Boolean(avatarUrl && !imgError);

  return (
    <div
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary-500 to-primary-600 font-bold text-white shadow-sm shadow-primary-500/25',
        sizeClasses[size],
        className,
      )}
    >
      {showImage ? (
        <img
          src={avatarUrl!}
          alt={name ? `Ảnh đại diện của ${name}` : 'Ảnh đại diện'}
          onError={() => setImgError(true)}
          className="h-full w-full rounded-full object-cover"
        />
      ) : (
        <span>{initial}</span>
      )}
      {verified && (
        <span
          title="Đã xác thực sinh viên"
          className="absolute -bottom-0.5 -right-0.5 flex size-5 items-center justify-center rounded-full border-2 border-surface bg-emerald-500 text-white"
        >
          <Check className="h-3 w-3" />
        </span>
      )}
    </div>
  );
}
