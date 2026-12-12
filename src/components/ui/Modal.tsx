import React, { useEffect } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  maxWidthClass?: string;
}

export function Modal({
  open,
  onClose,
  title,
  children,
  maxWidthClass = 'max-w-lg',
}: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#152842]/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`w-full ${maxWidthClass} overflow-hidden rounded-2xl border-2 border-[#E2D3BC] bg-[#FFFBF2] text-[#1F3B60] shadow-xl`}
      >
        <div className="flex items-center justify-between gap-4 border-b-2 border-[#152842] bg-[#1F3B60] px-6 py-4 text-[#F5EAD8]">
          <h2
            id="modal-title"
            className="font-display text-xl font-bold text-[#F5EAD8]"
          >
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup jendela"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#2B7A9B]/60 bg-[#152842] text-[#F5EAD8] hover:bg-[#1E3658] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC24F]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}
