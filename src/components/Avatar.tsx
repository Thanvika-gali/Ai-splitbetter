import React, { useState } from 'react';

interface AvatarProps {
  name: string;
  url?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

export const Avatar: React.FC<AvatarProps> = ({ name, url, size = 'md', className = '' }) => {
  const [imageError, setImageError] = useState(false);

  const getInitials = (n: string) => {
    const parts = n.split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return n.slice(0, Math.min(n.length, 2)).toUpperCase();
  };

  // Generate a consistent gradient based on the user's name
  const getGradientClass = (n: string) => {
    const colors = [
      'from-blue-400 to-indigo-500 text-blue-50',
      'from-emerald-400 to-teal-500 text-emerald-50',
      'from-violet-400 to-fuchsia-500 text-violet-50',
      'from-rose-400 to-pink-500 text-rose-50',
      'from-amber-400 to-orange-500 text-amber-50',
      'from-sky-400 to-cyan-500 text-sky-50',
    ];
    let sum = 0;
    for (let i = 0; i < n.length; i++) {
      sum += n.charCodeAt(i);
    }
    return colors[sum % colors.length];
  };

  const sizes = {
    xs: 'w-6 h-6 text-[10px]',
    sm: 'w-8 h-8 text-xs',
    md: 'w-10 h-10 text-sm font-medium',
    lg: 'w-12 h-12 text-base font-medium',
    xl: 'w-20 h-20 text-2xl font-semibold',
  };

  const gradient = getGradientClass(name);
  const initials = getInitials(name);

  return (
    <div
      className={`relative rounded-full overflow-hidden flex items-center justify-center select-none shrink-0 border border-slate-100 ${sizes[size]} ${className}`}
    >
      {url && !imageError ? (
        <img
          src={url}
          alt={name}
          className="w-full h-full object-cover"
          onError={() => setImageError(true)}
        />
      ) : (
        <div className={`w-full h-full bg-gradient-to-tr ${gradient} flex items-center justify-center font-sans tracking-wide`}>
          {initials}
        </div>
      )}
    </div>
  );
};
