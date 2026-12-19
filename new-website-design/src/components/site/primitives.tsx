import { useId, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, ArrowUpRight } from '../ui/icons'
import { cn } from '../../lib/utils'
import { useSvgMotion } from '../../lib/svgMotion'
import { ButtonLink } from '../ui/button'
import type { HeroMedia } from './hero'

export function PageIntro({
  title,
  description,
  aside,
  className,
}: {
  /** Retained for callers; decorative labels are no longer rendered. */
  eyebrow?: string
  title: string
  description?: string
  aside?: ReactNode
  className?: string
}) {
  return (
    <div className={cn('border-b border-line', className)} data-reveal>
      <div className="container-editorial py-12 lg:py-16">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-end">
          <div className="max-w-[760px]">
            <h1 className="text-display-lg text-ink-950">{title}</h1>
            {description ? <p className="mt-4 max-w-[62ch] text-lead text-ink-600">{description}</p> : null}
          </div>
          {aside ? <div className="lg:justify-self-end">{aside}</div> : null}
        </div>
      </div>
    </div>
  )
}

export function SectionHead({
  title,
  description,
  action,
  className,
}: {
  eyebrow?: string
  title: string
  description?: string
  action?: { label: string; to: string } | ReactNode
  className?: string
}) {
  return (
    <div data-reveal className={cn('flex flex-wrap items-end justify-between gap-x-10 gap-y-4', className)}>
      <div className="max-w-[62ch]">
        <h2 className="text-display-md text-ink-950">{title}</h2>
        {description ? <p className="mt-3 text-[0.9375rem] leading-7 text-ink-600">{description}</p> : null}
      </div>
      {action && typeof action === 'object' && 'label' in action && 'to' in action ? (
        <ButtonLink to={action.to} variant="outline" size="sm" iconRight={<ArrowRight className="h-3.5 w-3.5" />}>
          {action.label}
        </ButtonLink>
      ) : (
        action ?? null
      )}
    </div>
  )
}

export function LinkArrow({ to, children, className }: { to: string; children: ReactNode; className?: string }) {
  return (
    <Link
      to={to}
      className={cn(
        'group inline-flex items-center gap-1.5 text-[0.8125rem] font-semibold text-brand-800 transition-colors hover:text-brand-700',
        className,
      )}
    >
      {children}
      <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden />
    </Link>
  )
}

export function MetaDivider() {
  return <span aria-hidden className="inline-block h-3 w-px bg-ink-200" />
}

function JoinBandArt() {
  const ref = useSvgMotion<HTMLDivElement>()
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  return (
    <div ref={ref} aria-hidden className="motion pointer-events-none absolute inset-0">
      <svg viewBox="0 0 1440 560" preserveAspectRatio="none" className="h-full w-full" fill="none">
        <defs>
          <clipPath id={`join-slab-${uid}`}>
            <path d="M1010 -20H1460V580H930C904 386 936 162 1010 -20Z" />
          </clipPath>
          <clipPath id={`join-wedge-${uid}`}>
            <path d="M-20 400C130 438 286 480 500 580H-20Z" />
          </clipPath>
        </defs>
        <path d="M1010 -20H1460V580H930C904 386 936 162 1010 -20Z" fill="rgb(var(--brand-green))" />
        <g clipPath={`url(#join-slab-${uid})`}>
          {[0, 1, 2, 3, 4].map((index) => (
            <path
              key={index}
              d={`M900 ${70 + index * 96}C1040 ${34 + index * 96} 1240 ${118 + index * 96} 1470 ${62 + index * 96}`}
              stroke="rgb(255 255 255)"
              strokeOpacity="0.7"
              strokeWidth="3"
              vectorEffect="non-scaling-stroke"
              pathLength={1}
              data-draw
            />
          ))}
          <path
            d="M900 356C1050 290 1220 386 1470 286"
            stroke="rgb(255 255 255)"
            strokeWidth="4"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
            pathLength={1}
            data-flow
            style={{ animationDuration: '18s' }}
          />
        </g>
        <path d="M-20 400C130 438 286 480 500 580H-20Z" fill="rgb(var(--brand-green))" />
        <g clipPath={`url(#join-wedge-${uid})`}>
          <path
            d="M-20 456C120 476 250 514 420 566"
            stroke="rgb(255 255 255)"
            strokeWidth="3.4"
            vectorEffect="non-scaling-stroke"
            pathLength={1}
            data-draw
          />
        </g>
        <g className="motion-spin" style={{ animationDuration: '54s', transformOrigin: '1080px 280px' }}>
          <circle cx="1080" cy="280" r="252" stroke="rgb(255 255 255)" strokeWidth="3" strokeDasharray="20 16" />
          <circle cx="1080" cy="28" r="10" fill="rgb(255 255 255)" />
        </g>
        <path
          d="M-20 338C220 306 420 362 640 318C820 282 930 210 1040 150"
          stroke="rgb(255 255 255)"
          strokeWidth="3.6"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          pathLength={1}
          data-draw
        />
        <path
          d="M-20 338C220 306 420 362 640 318C820 282 930 210 1040 150"
          stroke="rgb(var(--brand-green))"
          strokeWidth="4"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          pathLength={1}
          data-flow
          style={{ animationDuration: '22s' }}
        />
      </svg>
    </div>
  )
}

export function JoinBand({
  title,
  description,
  primary,
  secondary,
  media,
}: {
  eyebrow?: string
  title: string
  description: string
  primary?: { label: string; to: string }
  secondary?: { label: string; to: string }
  /** Optional editorial photograph; always presented as stock imagery in the caption. */
  media?: HeroMedia
}) {
  return (
    <section className="band-blue relative isolate overflow-hidden">
      <JoinBandArt />
      <div className="container-editorial relative z-10 grid gap-10 py-14 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:py-20">
        <div className="max-w-[680px]">
          <h2 className="text-display-md text-ink-950">{title}</h2>
          <p className="mt-3 max-w-[56ch] text-[0.9375rem] leading-7 text-ink-600">{description}</p>
          <div className="mt-6 flex flex-wrap gap-2.5">
            <ButtonLink to={primary?.to ?? '/auth/register'} size="lg">
              {primary?.label ?? 'Join the club'}
              <ArrowUpRight className="h-4 w-4" aria-hidden />
            </ButtonLink>
            <ButtonLink to={secondary?.to ?? '/contact'} variant="secondary" size="lg">
              {secondary?.label ?? 'Talk to the club'}
            </ButtonLink>
          </div>
        </div>
        {media ? (
          <figure className="relative overflow-hidden rounded-xl border-4 border-white">
            <img
              src={media.src}
              srcSet={media.srcSet}
              sizes="(min-width: 1024px) 44vw, 100vw"
              alt={media.alt}
              loading="lazy"
              className="aspect-[16/10] w-full object-cover transition-transform duration-700 ease-smooth hover:scale-[1.03]"
            />
          </figure>
        ) : null}
      </div>
    </section>
  )
}

/** Typographic cover used where no genuine photograph exists. Not a stock image. */
export function TypeCover({
  title,
  label,
  className,
  tone = 'green',
}: {
  title: string
  label?: string
  className?: string
  tone?: 'green' | 'charcoal' | 'soft'
}) {
  return (
    <div
      className={cn(
        'relative flex flex-col justify-between overflow-hidden p-5',
        tone === 'green' && 'bg-brand-100 text-brand-900',
        tone === 'charcoal' && 'bg-ink-50 text-ink-900',
        tone === 'soft' && 'bg-canvas text-ink-900',
        className,
      )}
    >
      <div className="relative flex items-start justify-between gap-4">
        <span
          className={cn(
            'text-[0.625rem] font-semibold',
            tone === 'soft' ? 'text-brand-700' : 'text-brand-700',
          )}
        >
          {label ?? 'KIUT Digital Club'}
        </span>
      </div>
      <div className="relative mt-10">
        <p
          className={cn(
            'max-w-[18ch] text-[1.375rem] font-semibold leading-tight tracking-tight',
            'text-ink-950',
          )}
        >
          {title}
        </p>
      </div>
    </div>
  )
}

export function PageNotFoundInline({ title, description }: { title: string; description: string }) {
  return (
    <div className="container-editorial py-24 text-center">
      <h1 className="mt-2 text-h1">{title}</h1>
      <p className="mx-auto mt-3 max-w-[52ch] text-ink-600">{description}</p>
      <ButtonLink to="/" className="mt-6" variant="outline">
        Back to home
      </ButtonLink>
    </div>
  )
}
