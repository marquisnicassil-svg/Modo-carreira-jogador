import { useEffect, useState } from 'react';
import { getClubAccent, getClubMonogram } from '../utils/careerEngine';
import { resolveClubLogo } from '../utils/clubLogos';

interface ClubCrestProps {
  name: string;
  logoUrl?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<ClubCrestProps['size']>, string> = {
  xs: 'h-7 w-7 rounded-lg text-[10px]',
  sm: 'h-9 w-9 rounded-xl text-xs',
  md: 'h-11 w-11 rounded-xl text-sm',
  lg: 'h-14 w-14 rounded-2xl text-base',
};

export function ClubCrest({
  name,
  logoUrl,
  size = 'md',
  className = '',
}: ClubCrestProps) {
  const resolved = resolveClubLogo(name, logoUrl);
  const effectiveUrl = resolved.logoUrl;
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [effectiveUrl, name]);

  const sizeClass = SIZE_CLASSES[size];

  if (effectiveUrl && !imgFailed) {
    return (
      <div
        className={`${sizeClass} shrink-0 flex items-center justify-center overflow-hidden border border-white/15 bg-white/95 p-1 ${className}`}
      >
        <img
          src={effectiveUrl}
          alt={name ? `Escudo ${name}` : 'Escudo do adversário'}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-contain"
        />
      </div>
    );
  }

  const accent = getClubAccent(name || 'CLB');
  const monogram = getClubMonogram(name || 'CLB');

  return (
    <div
      aria-hidden="true"
      className={`${sizeClass} shrink-0 flex items-center justify-center border-2 font-display font-extrabold ${className}`}
      style={{
        backgroundColor: accent.bg,
        borderColor: accent.ring,
        color: accent.text,
      }}
    >
      {monogram}
    </div>
  );
}
