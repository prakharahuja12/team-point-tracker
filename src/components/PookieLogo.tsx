import { useId } from 'react';

interface PookieLogoProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASS: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'h-8 w-8',
  md: 'h-9 w-9 sm:h-10 sm:w-10',
  lg: 'h-12 w-12',
};

export function PookieLogo({ size = 'md', className = '' }: PookieLogoProps) {
  const uid = useId().replace(/:/g, '');
  const bgId = `pookie-bg-${uid}`;
  const sheenId = `pookie-sheen-${uid}`;
  const goldId = `pookie-gold-${uid}`;

  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 drop-shadow-sm transition-transform duration-200 ease-out ${SIZE_CLASS[size]} ${className}`}
    >
      <defs>
        <linearGradient
          id={bgId}
          x1="4"
          y1="2"
          x2="44"
          y2="46"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="52%" stopColor="#2563EB" />
          <stop offset="100%" stopColor="#4F46E5" />
        </linearGradient>
        <linearGradient
          id={sheenId}
          x1="24"
          y1="3"
          x2="24"
          y2="23"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.48" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
        <linearGradient
          id={goldId}
          x1="24"
          y1="22"
          x2="24"
          y2="30"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
      </defs>

      <rect x="2" y="2" width="44" height="44" rx="13" fill={`url(#${bgId})`} />
      <rect
        x="2.75"
        y="2.75"
        width="42.5"
        height="42.5"
        rx="12.25"
        stroke="#FFFFFF"
        strokeOpacity="0.38"
        strokeWidth="1.5"
      />
      <path
        d="M13 4.5H35C39.694 4.5 43.5 8.306 43.5 13V17.5C37.5 21 31 22.5 24 22.5C17 22.5 10.5 21 4.5 17.5V13C4.5 8.306 8.306 4.5 13 4.5Z"
        fill={`url(#${sheenId})`}
      />

      {/* Crown Crest */}
      <path
        d="M12.5 20.5L16.2 31.2C16.6 32.3 17.6 33 18.8 33H29.2C30.4 33 31.4 32.3 31.8 31.2L35.5 20.5C35.8 19.6 34.8 18.8 34 19.3L29.1 22.4L25 15.2C24.55 14.4 23.45 14.4 23 15.2L18.9 22.4L14 19.3C13.2 18.8 12.2 19.6 12.5 20.5Z"
        fill="#FFFFFF"
      />

      {/* Heart Charm */}
      <path
        d="M24 29.6C24 29.6 20.4 27.3 20.4 24.9C20.4 23.7 21.3 22.8 22.4 22.8C23.1 22.8 23.7 23.2 24 23.7C24.3 23.2 24.9 22.8 25.6 22.8C26.7 22.8 27.6 23.7 27.6 24.9C27.6 27.3 24 29.6 24 29.6Z"
        fill={`url(#${goldId})`}
      />

      {/* Trophy Base Bar */}
      <rect
        x="17"
        y="35"
        width="14"
        height="2.8"
        rx="1.4"
        fill="#FFFFFF"
        fillOpacity="0.92"
      />

      {/* Sparkles */}
      <path
        d="M36.8 10.5L37.5 12.4L39.4 13.1L37.5 13.8L36.8 15.7L36.1 13.8L34.2 13.1L36.1 12.4L36.8 10.5Z"
        fill="#FEF08A"
      />
      <circle cx="11.5" cy="13.5" r="1.4" fill="#E0F2FE" fillOpacity="0.92" />
    </svg>
  );
}
