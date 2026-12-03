import type { AvatarIcon, AvatarVariant } from '../../lib/avatar'

/**
 * One consistent, flat vector family for every default and chosen avatar.
 * Art is drawn in white with translucent accents so it stays legible on every
 * palette in both themes, at sizes from 24px to 80px.
 */
const shared = {
  viewBox: '0 0 64 64',
  fill: 'none',
  xmlns: 'http://www.w3.org/2000/svg',
  className: 'h-full w-full',
  'aria-hidden': true,
} as const

function Head({ cx = 32, cy = 25, r = 9 }: { cx?: number; cy?: number; r?: number }) {
  return <circle cx={cx} cy={cy} r={r} fill="currentColor" />
}

function Shoulders({ opacity = 1 }: { opacity?: number }) {
  return <path d="M14 54c0-9.4 8.1-15 18-15s18 5.6 18 15v2H14v-2Z" fill="currentColor" opacity={opacity} />
}

export function AvatarArt({ icon, variant }: { icon?: AvatarIcon | null; variant?: AvatarVariant | null }) {
  if (icon) {
    switch (icon) {
      case 'developer':
        return (
          <svg {...shared}>
            <Head cy={23} r={8} />
            <Shoulders opacity={0.92} />
            <path d="M21 31l-5 5 5 5M43 31l5 5-5 5M35 29l-6 14" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" opacity="0.85" />
          </svg>
        )
      case 'geometric':
        return (
          <svg {...shared}>
            <path d="M32 12 42 25 32 38 22 25 32 12Z" fill="currentColor" />
            <path d="M12 56c2-10 10-16 20-16s18 6 20 16H12Z" fill="currentColor" opacity="0.92" />
            <circle cx="32" cy="25" r="13" stroke="#fff" strokeWidth="1.4" opacity="0.35" />
          </svg>
        )
      case 'line':
        return (
          <svg {...shared}>
            <circle cx="32" cy="24" r="9.5" stroke="currentColor" strokeWidth="2.4" />
            <path d="M15 55c0-9.4 7.6-15 17-15s17 5.6 17 15" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M22 47c2.6 3 6.8 4.6 10 4.6S39.4 50 42 47" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" opacity="0.55" />
          </svg>
        )
      case 'minimal':
        return (
          <svg {...shared}>
            <path d="M23 27a9 9 0 1 1 18 0v2H23v-2Z" fill="currentColor" />
            <rect x="14" y="40" width="36" height="16" rx="8" fill="currentColor" opacity="0.92" />
          </svg>
        )
      case 'circuit':
        return (
          <svg {...shared}>
            <Head cy={23} r={7.5} />
            <path d="M12 56c0-9 8-15 20-15s20 6 20 15" stroke="currentColor" strokeWidth="9" strokeLinecap="round" opacity="0.92" />
            <path d="M32 14v-4M32 36v4M23 23h-6M47 23h-6M42 34l4 3" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" opacity="0.8" />
            <circle cx="17" cy="23" r="2" fill="#fff" opacity="0.9" />
            <circle cx="46" cy="37" r="2" fill="#fff" opacity="0.9" />
          </svg>
        )
      case 'analyst':
        return (
          <svg {...shared}>
            <Head cx={26} cy={22} r={7} />
            <path d="M10 54c0-8.4 6.6-14 16-14s16 5.6 16 14H10Z" fill="currentColor" opacity="0.92" />
            <rect x="40" y="34" width="5" height="12" rx="1.6" fill="#fff" opacity="0.75" />
            <rect x="47" y="28" width="5" height="18" rx="1.6" fill="#fff" opacity="0.85" />
            <rect x="54" y="22" width="5" height="24" rx="1.6" fill="#fff" opacity="0.95" />
          </svg>
        )
      case 'builder':
        return (
          <svg {...shared}>
            <Head cy={25} r={7.5} />
            <Shoulders opacity={0.92} />
            <path d="M45 15l5 2.9v5.8L45 26.6l-5-2.9v-5.8L45 15Z" stroke="#fff" strokeWidth="2" strokeLinejoin="round" opacity="0.85" />
            <circle cx="45" cy="20.8" r="2.2" fill="#fff" opacity="0.85" />
          </svg>
        )
      case 'creator':
        return (
          <svg {...shared}>
            <Head cx={27} cy={23} r={7.5} />
            <path d="M10 56c0-9 7-15 17-15s17 6 17 15H10Z" fill="currentColor" opacity="0.92" />
            <path d="M43 38l7-7 5 5-7 7-6.5 1.5L43 38Z" fill="#fff" opacity="0.85" />
            <path d="M44 42l-2 5 5-2" fill="#fff" opacity="0.55" />
          </svg>
        )
      case 'mentor':
        return (
          <svg {...shared}>
            <Head cx={24} cy={21} r={6.5} />
            <path d="M8 52c0-8 6-13 16-13s16 5 16 13H8Z" fill="currentColor" opacity="0.92" />
            <path d="M37 36h18v14H45l-8 5V36Z" fill="#fff" opacity="0.85" />
            <path d="M41 41h10M41 45h7" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" opacity="0.5" />
          </svg>
        )
      case 'community':
        return (
          <svg {...shared}>
            <Head cx={23} cy={23} r={6.5} />
            <Head cx={43} cy={25} r={5.5} />
            <path d="M8 55c0-8 6-13 15-13s15 5 15 13H8Z" fill="currentColor" opacity="0.92" />
            <path d="M32 55c0-7 5-11 12-11s12 4 12 11H32Z" fill="currentColor" opacity="0.7" />
          </svg>
        )
    }
  }

  if (variant === 'female') {
    return (
      <svg {...shared}>
        <path d="M20 29c-2-10 3-17 12-17s14 7 12 17l-3 9H23l-3-9Z" fill="currentColor" opacity="0.92" />
        <circle cx="32" cy="25" r="7.5" fill="#fff" opacity="0.92" />
        <path d="M14 56c0-9.4 8.1-15 18-15s18 5.6 18 15H14Z" fill="currentColor" />
      </svg>
    )
  }
  if (variant === 'male') {
    return (
      <svg {...shared}>
        <path d="M22 22c0-7 4.2-11 10-11s10 4 10 11v4H22v-4Z" fill="currentColor" />
        <circle cx="32" cy="25" r="7.5" fill="#fff" opacity="0.92" />
        <Shoulders />
        <path d="M27 44h10" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" opacity="0.4" />
      </svg>
    )
  }
  return (
    <svg {...shared}>
      <circle cx="32" cy="24" r="9.5" fill="currentColor" />
      <path d="M15 55c0-9.4 7.6-15 17-15s17 5.6 17 15H15Z" fill="currentColor" opacity="0.92" />
      <circle cx="32" cy="24" r="14" stroke="#fff" strokeWidth="1.4" opacity="0.3" />
    </svg>
  )
}
