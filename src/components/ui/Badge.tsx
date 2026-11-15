import React from 'react';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'available' | 'reserved' | 'sold' | 'verified' | 'neutral';
  size?: 'sm' | 'md';
  icon?: React.ReactNode;
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'neutral',
  size = 'md',
  icon,
  className = '',
}) => {
  const sizeClasses = {
    sm: 'px-2 py-0.5 text-[11px] gap-1',
    md: 'px-2.5 py-1 text-xs gap-1.5',
  };

  const variantClasses = {
    // Monochrome glass pills with high contrast
    available: 'bg-emerald-500/10 text-emerald-200 border-emerald-500/30',
    reserved: 'bg-amber-500/10 text-amber-200 border-amber-500/30',
    sold: 'bg-white/5 text-[#a2aab2] border-white/10 line-through',
    verified: 'bg-sky-500/10 text-sky-200 border-sky-500/30',
    neutral: 'bg-white/10 text-[#f6f7f8] border-white/15',
  };

  return (
    <span
      className={`inline-flex items-center font-medium rounded-full border backdrop-blur-sm tracking-wide ${sizeClasses[size]} ${variantClasses[variant]} ${className}`}
    >
      {icon && <span className="inline-flex shrink-0">{icon}</span>}
      {children}
    </span>
  );
};

