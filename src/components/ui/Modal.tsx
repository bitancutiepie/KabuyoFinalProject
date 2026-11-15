import React, { useEffect } from 'react';
import { GlassCard } from './GlassCard';
import { X } from '@phosphor-icons/react';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  maxWidth?: string;
}

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  children,
  maxWidth = 'max-w-xl',
}) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.body.style.overflow = 'unset';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/75 backdrop-blur-md transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Dialog content */}
      <div className={`relative w-full ${maxWidth} z-10 animate-in fade-in zoom-in-95 duration-200`}>
        <GlassCard variant="elevated" className="p-6 md:p-8 border border-white/25">
          <div className="flex items-center justify-between pb-4 border-b border-white/10">
            {title && <h3 className="text-xl font-bold font-heading text-white">{title}</h3>}
            <button
              onClick={onClose}
              className="p-1.5 rounded-xl text-[#b6bdc4] hover:text-white hover:bg-white/10 transition-colors ml-auto cursor-pointer"
              aria-label="Close modal"
            >
              <X size={20} weight="bold" />
            </button>
          </div>
          <div className="mt-4">{children}</div>
        </GlassCard>
      </div>
    </div>
  );
};

