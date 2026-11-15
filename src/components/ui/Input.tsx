import React, { forwardRef } from 'react';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, helperText, leftIcon, rightIcon, className = '', id, ...props }, ref) => {
    const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

    return (
      <div className="w-full flex flex-col gap-1.5">
        {label && (
          <label htmlFor={inputId} className="text-xs font-semibold uppercase tracking-wider text-[#b6bdc4]">
            {label}
          </label>
        )}
        <div className="relative flex items-center">
          {leftIcon && (
            <div className="absolute left-3.5 text-[#a8afb7] pointer-events-none flex items-center">
              {leftIcon}
            </div>
          )}
          <input
            id={inputId}
            ref={ref}
            className={`w-full bg-white/[0.04] border ${
              error ? 'border-red-400/60 focus:border-red-400' : 'border-white/15 focus:border-white/40'
            } rounded-xl px-4 py-2.5 text-sm text-[#f6f7f8] placeholder:text-[#7b828a] backdrop-blur-md transition-all duration-200 outline-none focus:bg-white/[0.07] focus:ring-1 ${
              error ? 'focus:ring-red-400/40' : 'focus:ring-white/20'
            } ${leftIcon ? 'pl-10' : ''} ${rightIcon ? 'pr-10' : ''} ${className}`}
            {...props}
          />
          {rightIcon && (
            <div className="absolute right-3.5 text-[#a8afb7] flex items-center">
              {rightIcon}
            </div>
          )}
        </div>
        {error && <span className="text-xs text-red-300 font-medium pl-1">{error}</span>}
        {!error && helperText && <span className="text-xs text-[#a2aab2] pl-1">{helperText}</span>}
      </div>
    );
  }
);

Input.displayName = 'Input';

