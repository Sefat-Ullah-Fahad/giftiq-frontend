'use client';

import React, { memo, useEffect, useState } from 'react';
import { User } from 'lucide-react';
import { getInitials, isValidAvatarUrl } from '@/lib/avatar';

interface UserAvatarProps {
  name?: string | null;
  avatarUrl?: string | null;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  showInitials?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<UserAvatarProps['size']>, string> = {
  xs: 'w-7 h-7 text-[0.6875rem]',
  sm: 'w-9 h-9 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-14 h-14 text-lg',
  xl: 'w-20 h-20 text-2xl',
};

const ICON_SIZES: Record<NonNullable<UserAvatarProps['size']>, string> = {
  xs: 'w-3.5 h-3.5',
  sm: 'w-4 h-4',
  md: 'w-4 h-4',
  lg: 'w-6 h-6',
  xl: 'w-9 h-9',
};

export const UserAvatar = memo(function UserAvatar({
  name,
  avatarUrl,
  size = 'sm',
  showInitials = true,
  className = '',
}: UserAvatarProps) {
  const [failed, setFailed] = useState(false);
  const cleanUrl = avatarUrl && isValidAvatarUrl(avatarUrl) ? avatarUrl.trim() : '';

  useEffect(() => {
    setFailed(false);
  }, [cleanUrl]);

  if (cleanUrl && !failed) {
    return (
      <img
        src={cleanUrl}
        alt={name ? `${name}'s profile picture` : 'User avatar'}
        referrerPolicy="no-referrer"
        decoding="async"
        onError={() => setFailed(true)}
        className={`${SIZE_CLASSES[size]} rounded-full object-cover object-center shrink-0 bg-[#F4EDE7] ${className}`}
      />
    );
  }

  return (
    <span
      aria-label={name ? `${name}'s avatar` : 'User avatar'}
      className={`${SIZE_CLASSES[size]} rounded-full bg-[#231F20] text-white font-semibold inline-flex items-center justify-center shrink-0 select-none ${className}`}
    >
      {showInitials && name?.trim() ? (
        getInitials(name)
      ) : (
        <User className={ICON_SIZES[size]} strokeWidth={2} />
      )}
    </span>
  );
});
