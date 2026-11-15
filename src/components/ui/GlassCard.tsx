import React, { useRef, useCallback } from 'react';

interface GlassCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  variant?: 'default' | 'subtle' | 'elevated';
  interactive?: boolean;
}

export const GlassCard: React.FC<GlassCardProps> = ({
  children,
  className = '',
  variant = 'default',
  interactive = true,
  onMouseMove,
  ...props
}) => {
  const cardRef = useRef<HTMLDivElement>(null);

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (interactive && cardRef.current) {
        const rect = cardRef.current.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        cardRef.current.style.setProperty('--lg-mx', `${x}px`);
        cardRef.current.style.setProperty('--lg-my', `${y}px`);
      }
      if (onMouseMove) onMouseMove(e);
    },
    [interactive, onMouseMove]
  );

  const variantClass =
    variant === 'subtle'
      ? 'lg-glass-subtle'
      : variant === 'elevated'
      ? 'lg-glass shadow-2xl border-white/20'
      : 'lg-glass';

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      className={`rounded-2xl lg-edge-rim ${variantClass} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};

