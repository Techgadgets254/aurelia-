import React from 'react';
import { useSite } from '../context/SiteContext.tsx';

interface BrandLogoProps {
  variant?: 'header' | 'footer' | 'curtain';
  light?: boolean;
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  variant = 'header',
  light = false,
  className = '',
}) => {
  const { settings } = useSite();

  const iconSize =
    variant === 'curtain'
      ? 'w-11 h-11'
      : variant === 'footer'
        ? 'w-9 h-9'
        : 'w-5 h-5 sm:w-6 sm:h-6';

  const nameClasses =
    variant === 'curtain'
      ? 'text-xs sm:text-sm tracking-[0.28em] mt-3'
      : variant === 'footer'
        ? 'text-[11px] sm:text-xs tracking-[0.2em] mt-2'
        : 'text-[8px] sm:text-[9px] tracking-[0.18em] mt-1 max-w-[168px] sm:max-w-none truncate';

  return (
    <span
      className={`inline-flex flex-col items-center justify-center text-center select-none min-w-0 ${className}`}
    >
      {settings.logoUrl ? (
        <img
          src={settings.logoUrl}
          alt={settings.businessName}
          referrerPolicy="no-referrer"
          className={`${iconSize} object-contain shrink-0`}
        />
      ) : (
        <svg
          viewBox="0 0 40 40"
          fill="none"
          aria-hidden="true"
          className={`${iconSize} shrink-0 transition-colors duration-300 ${
            light ? 'text-[#e6cfb4]' : 'text-[#8f6a43]'
          }`}
        >
          {/* Octagonal Architectural Estate Seal */}
          <path
            d="M20 3L33.5 10.75V26.25L20 34L6.5 26.25V10.75L20 3Z"
            stroke="currentColor"
            strokeWidth="1.4"
          />
          {/* Inner Architectural Arch & Apex Keystone */}
          <path
            d="M13 27V19.5C13 15.634 16.134 12.5 20 12.5C23.866 12.5 27 15.634 27 19.5V27"
            stroke={light ? '#ffffff' : '#161616'}
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          <path
            d="M20 12.5V27M15.5 21.5H24.5"
            stroke="currentColor"
            strokeWidth="1.25"
            strokeLinecap="round"
          />
        </svg>
      )}
      <span
        className={`font-display font-semibold uppercase leading-none whitespace-nowrap transition-colors duration-300 ${nameClasses} ${
          light ? 'text-white' : 'text-[#161616]'
        }`}
      >
        {settings.businessName}
      </span>
    </span>
  );
};
