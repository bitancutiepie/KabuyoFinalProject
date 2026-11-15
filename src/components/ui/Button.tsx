import React from 'react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'glass' | 'subtle' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  icon?: React.ReactNode;
  isLoading?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = 'glass',
  size = 'md',
  icon,
  isLoading = false,
  className = '',
  disabled,
  ...props
}) => {
  const sizeClasses = {
    sm: 'px-3.5 py-1.5 text-xs font-medium gap-1.5 rounded-xl',
    md: 'px-5 py-2.5 text-sm font-medium gap-2 rounded-xl',
    lg: 'px-7 py-3 text-base font-semibold gap-2.5 rounded-2xl',
  };

  const variantClasses = {
    // Primary: Solid white with dark ink text & dark icon
    primary:
      'bg-white text-[#0b0c0e] hover:bg-[#e4e7ea] shadow-lg hover:shadow-xl active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-white/80',
    // Glass: Frosted glass with subtle border & white ink
    glass:
      'bg-white/10 hover:bg-white/15 text-white border border-white/20 hover:border-white/35 backdrop-blur-md shadow-md active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-white/40',
    // Subtle: Darker glass with gentle hover
    subtle:
      'bg-white/5 hover:bg-white/10 text-[#b6bdc4] hover:text-white border border-white/10 hover:border-white/20 active:scale-[0.98]',
    // Danger: Subtle red-tinted glass for cancel/delete
    danger:
      'bg-red-500/15 hover:bg-red-500/25 text-red-200 border border-red-500/30 hover:border-red-500/50 active:scale-[0.98]',
  };

  return (
    <button
      disabled={disabled || isLoading}
      className={`inline-flex items-center justify-center transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer ${sizeClasses[size]} ${variantClasses[variant]} ${className}`}
      {...props}
    >
      {isLoading ? (
        <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
      ) : (
        icon && <span className="inline-flex shrink-0">{icon}</span>
      )}
      {children}
    </button>
  );
};

