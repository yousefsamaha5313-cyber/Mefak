import { useState } from 'react';
import { MEFAK_BRAND } from '../data/branding';

type LogoSize = 'xs' | 'sm' | 'md' | 'lg' | 'hero';

const SIZE_CLASSES: Record<LogoSize, string> = {
  xs: 'w-6 h-6 rounded-md',
  sm: 'w-8 h-8 rounded-lg',
  md: 'w-10 h-10 rounded-xl',
  lg: 'w-16 h-16 rounded-2xl',
  hero: 'w-14 h-14 sm:w-20 sm:h-20 rounded-2xl',
};

interface MefakBrandLogoProps {
  size?: LogoSize;
  className?: string;
  alt?: string;
  bordered?: boolean;
}

/**
 * Reusable official MEFAK logo component.
 * Preserves exact 1:1 original proportions, colors, and crisp rendering with zero distortion.
 */
export function MefakBrandLogo({
  size = 'sm',
  className = '',
  alt = `${MEFAK_BRAND.nameEn} ${MEFAK_BRAND.nameAr} Logo`,
  bordered = true,
}: MefakBrandLogoProps) {
  const [failed, setFailed] = useState(false);
  const sizeCls = SIZE_CLASSES[size];

  if (failed) {
    return (
      <div
        className={`${sizeCls} aspect-square bg-[#080a0f] flex items-center justify-center shrink-0 select-none ${
          bordered ? 'border border-[#f5a623]/70' : ''
        } ${className}`}
      >
        <span className="text-[10px] font-extrabold text-[#fbbf24] leading-none">
          {MEFAK_BRAND.nameEn}
        </span>
      </div>
    );
  }

  return (
    <img
      src={MEFAK_BRAND.logoUrl}
      alt={alt}
      referrerPolicy="no-referrer"
      draggable={false}
      onError={() => setFailed(true)}
      className={`${sizeCls} aspect-square object-contain bg-black shrink-0 select-none ${
        bordered ? 'border border-[#f5a623]/55 shadow-md' : ''
      } ${className}`}
    />
  );
}
