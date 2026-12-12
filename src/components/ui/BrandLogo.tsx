import React, { useState } from 'react';
import logoImg from '../../assets/images/fisikaseru_logo_1797066479815.webp';

interface BrandLogoProps {
  size?: number;
  className?: string;
}

export function BrandLogo({ size = 38, className = '' }: BrandLogoProps) {
  const [imgError, setImgError] = useState(false);

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#1F3B60] shadow-sm ${className}`}
      style={{ width: size, height: size }}
    >
      {imgError ? (
        <svg
          viewBox="0 0 64 64"
          className="h-full w-full"
          aria-hidden="true"
        >
          <rect width="64" height="64" rx="32" fill="#1F3B60" />
          <circle cx="32" cy="32" r="27" fill="none" stroke="#FFFBF2" strokeWidth="2.5" />
          <ellipse
            cx="32"
            cy="32"
            rx="19"
            ry="8"
            transform="rotate(-35 32 32)"
            fill="none"
            stroke="#2B7A9B"
            strokeWidth="2.4"
          />
          <ellipse
            cx="32"
            cy="32"
            rx="19"
            ry="8"
            transform="rotate(35 32 32)"
            fill="none"
            stroke="#2E9B6B"
            strokeWidth="2.4"
          />
          <circle cx="32" cy="29" r="9" fill="#FFC24F" />
          <rect x="28" y="38" width="8" height="6" rx="2" fill="#FFC24F" />
        </svg>
      ) : (
        <img
          src={logoImg}
          alt="Logo FisikaSeru"
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="h-full w-full object-cover scale-[1.34]"
        />
      )}
    </span>
  );
}
