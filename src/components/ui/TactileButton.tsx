import React from 'react';

type Variant =
  | 'primary'
  | 'secondary'
  | 'success'
  | 'danger'
  | 'data'
  | 'indigo'
  | 'neutral';
type Size = 'sm' | 'md' | 'lg';

interface TactileButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  active?: boolean;
}

const VARIANT_CLASSES: Record<Variant, string> = {
  primary:
    'bg-[#FFC24F] hover:bg-[#F5B43B] text-[#1F3B60] border-[#E09F2D] shadow-[0_3px_0_0_#E09F2D] active:shadow-none',
  secondary:
    'bg-[#2B7A9B] hover:bg-[#236580] text-[#FFFBF2] border-[#152842] shadow-[0_3px_0_0_#152842] active:shadow-none',
  success:
    'bg-[#2E9B6B] hover:bg-[#248057] text-[#FFFBF2] border-[#185A3D] shadow-[0_3px_0_0_#185A3D] active:shadow-none',
  danger:
    'bg-[#C84432] hover:bg-[#B23827] text-[#FFFBF2] border-[#8F2A1D] shadow-[0_3px_0_0_#8F2A1D] active:shadow-none',
  data:
    'bg-[#2B7A9B] hover:bg-[#236580] text-[#FFFBF2] border-[#152842] shadow-[0_3px_0_0_#152842] active:shadow-none',
  indigo:
    'bg-[#1F3B60] hover:bg-[#152842] text-[#F5EAD8] border-[#152842] shadow-[0_3px_0_0_#152842] active:shadow-none',
  neutral:
    'bg-[#FFFBF2] hover:bg-white text-[#1F3B60] border-[#E2D3BC] shadow-[0_3px_0_0_#D2BFA3] active:shadow-none',
};

const SIZE_CLASSES: Record<Size, string> = {
  sm: 'px-3.5 py-2 text-xs sm:text-sm min-h-[44px]',
  md: 'px-4 py-2.5 text-sm min-h-[44px]',
  lg: 'px-6 py-3 text-base min-h-[48px]',
};

export function TactileButton({
  variant = 'neutral',
  size = 'md',
  active = false,
  className = '',
  children,
  type = 'button',
  ...props
}: TactileButtonProps) {
  return (
    <button
      type={type}
      className={`tactile-btn inline-flex items-center justify-center gap-2 rounded-xl border font-semibold whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC24F] focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed ${
        VARIANT_CLASSES[variant]
      } ${SIZE_CLASSES[size]} ${active ? 'ring-2 ring-[#FFC24F] ring-offset-1' : ''} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
