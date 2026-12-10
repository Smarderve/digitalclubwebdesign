import type { CSSProperties } from 'react'
import { cn } from '../../lib/utils'
import { useSvgMotion } from '../../lib/svgMotion'

/* ---------------------------------------------------------------------------
   Decorative SVG for the whole site.

   Every ornament is built from the same three parts, so the language stays one:

   - `data-draw`  a path that draws with scroll progress (`--p`, set by
                  useSvgMotion) and draws back when the visitor scrolls up.
   - `data-flow`  a path with a dashed segment that travels the path forever.
   - `motion-spin` a group that turns slowly, used only where a circle is the
                  subject.

   Each page gets the shape that fits its content, at its own size, speed and
   colour weight. Nothing here carries meaning; all of it is `aria-hidden`.
   --------------------------------------------------------------------------- */

const GREEN = 'rgb(var(--brand-green))'
const BLUE = 'rgb(var(--brand-blue))'

type OrnamentProps = {
  className?: string
  /** Seconds for one full loop. Different pages use different speeds. */
  speed?: number
  /** Draw with Digital Club Blue instead of KIUT Green. */
  tone?: 'green' | 'blue'
}

/** A hairline that draws on scroll and carries one travelling dash. */
export function FlowRule({ className, speed = 14, tone = 'green' }: OrnamentProps) {
  const ref = useSvgMotion<HTMLDivElement>()
  const colour = tone === 'blue' ? BLUE : GREEN
  return (
    <div ref={ref} aria-hidden className={cn('motion pointer-events-none absolute', className)}>
      <svg viewBox="0 0 1200 24" preserveAspectRatio="none" className="h-full w-full" fill="none">
        <path
          d="M0 12H1200"
          stroke={colour}
          strokeOpacity="0.3"
          strokeWidth="1.25"
          vectorEffect="non-scaling-stroke"
          pathLength={1}
          data-draw
        />
        <path
          d="M0 12H1200"
          stroke={colour}
          strokeOpacity="0.75"
          strokeWidth="1.25"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          pathLength={1}
          data-flow
          style={{ animationDuration: `${speed}s` }}
        />
      </svg>
    </div>
  )
}

/** Three offset curves that drift along themselves, for section backdrops. */
export function ContourField({
  className,
  speed = 22,
  tone = 'green',
  flip = false,
}: OrnamentProps & { flip?: boolean }) {
  const ref = useSvgMotion<HTMLDivElement>()
  const colour = tone === 'blue' ? BLUE : GREEN
  return (
    <div
      ref={ref}
      aria-hidden
      className={cn('motion pointer-events-none absolute', flip && '-scale-x-100', className)}
    >
      <svg viewBox="0 0 560 360" className="h-full w-full" fill="none">
        <path
          d="M-10 344C120 344 196 250 292 196C382 145 470 118 566 58"
          stroke={colour}
          strokeOpacity="0.24"
          strokeWidth="1"
          pathLength={1}
          data-draw
        />
        <path
          d="M-10 300C120 300 196 206 292 152C382 101 470 74 566 14"
          stroke={colour}
          strokeOpacity="0.32"
          strokeWidth="1"
          pathLength={1}
          data-flow
          style={{ animationDuration: `${speed}s` }}
        />
        <path
          d="M-10 256C120 256 196 162 292 108C382 57 470 30 566 -30"
          stroke={BLUE}
          strokeOpacity="0.22"
          strokeWidth="1"
          pathLength={1}
          data-draw
        />
      </svg>
    </div>
  )
}

/** One sweeping arc with two marked points: connection between sections. */
export function NodeArc({ className, speed = 18, tone = 'green' }: OrnamentProps) {
  const ref = useSvgMotion<HTMLDivElement>()
  const colour = tone === 'blue' ? BLUE : GREEN
  return (
    <div ref={ref} aria-hidden className={cn('motion pointer-events-none absolute', className)}>
      <svg viewBox="0 0 900 220" className="h-full w-full" fill="none">
        <path
          d="M-10 208C180 208 268 62 452 62C600 62 742 108 910 108"
          stroke={colour}
          strokeOpacity="0.4"
          strokeWidth="1.25"
          pathLength={1}
          data-draw
        />
        <path
          d="M-10 208C180 208 268 62 452 62C600 62 742 108 910 108"
          stroke={colour}
          strokeOpacity="0.7"
          strokeWidth="1.25"
          pathLength={1}
          data-flow
          style={{ animationDuration: `${speed}s` }}
        />
        <circle cx="452" cy="62" r="3" fill={colour} fillOpacity="0.75" />
        <circle cx="910" cy="108" r="3" fill={colour} fillOpacity="0.45" />
      </svg>
    </div>
  )
}

/**
 * A staged path: right angles between named points, for processes, brackets and
 * learning stages. The number of steps changes the shape, so two pages that
 * both need a process do not show the same line.
 */
export function PathChain({
  className,
  steps = 4,
  speed = 20,
  tone = 'green',
  flip = false,
}: OrnamentProps & { steps?: number; flip?: boolean }) {
  const ref = useSvgMotion<HTMLDivElement>()
  const colour = tone === 'blue' ? BLUE : GREEN
  const span = 1160 / steps
  const points = Array.from({ length: steps + 1 }, (_, index) => ({
    x: 20 + index * span,
    y: index % 2 === 0 ? 120 : 60,
  }))
  const line = points
    .map((point, index) => (index === 0 ? `M${point.x} ${point.y}` : `L${point.x} ${point.y}`))
    .join(' ')
  return (
    <div ref={ref} aria-hidden className={cn('motion pointer-events-none absolute', flip && '-scale-y-100', className)}>
      <svg viewBox="0 0 1200 170" preserveAspectRatio="none" className="h-full w-full" fill="none">
        <path
          d={line}
          stroke={colour}
          strokeOpacity="0.34"
          strokeWidth="1.25"
          vectorEffect="non-scaling-stroke"
          pathLength={1}
          data-draw
        />
        <path
          d={line}
          stroke={colour}
          strokeOpacity="0.7"
          strokeWidth="1.25"
          vectorEffect="non-scaling-stroke"
          pathLength={1}
          data-flow
          style={{ animationDuration: `${speed}s` }}
        />
        {points.map((point) => (
          <circle key={point.x} cx={point.x} cy={point.y} r="2.6" fill={colour} fillOpacity="0.5" />
        ))}
      </svg>
    </div>
  )
}

/** Geometric corners for catalogue and editorial pages. */
export function BracketTrail({ className, speed = 26, tone = 'green' }: OrnamentProps) {
  const ref = useSvgMotion<HTMLDivElement>()
  const colour = tone === 'blue' ? BLUE : GREEN
  return (
    <div ref={ref} aria-hidden className={cn('motion pointer-events-none absolute', className)}>
      <svg viewBox="0 0 240 240" className="h-full w-full" fill="none">
        <path
          d="M200 24H40V204H200V96"
          stroke={colour}
          strokeOpacity="0.3"
          strokeWidth="1"
          pathLength={1}
          data-draw
        />
        <path
          d="M200 24H40V204H200V96"
          stroke={colour}
          strokeOpacity="0.5"
          strokeWidth="1"
          pathLength={1}
          data-flow
          style={{ animationDuration: `${speed}s` }}
        />
        <path d="M224 48V228H52" stroke={BLUE} strokeOpacity="0.22" strokeWidth="1" pathLength={1} data-draw />
      </svg>
    </div>
  )
}

/** Two orbits and one node, for the sign-in and registration pages. */
export function BrandOrbit({ className }: { className?: string }) {
  const ref = useSvgMotion<HTMLDivElement>()
  return (
    <div ref={ref} aria-hidden className={cn('motion pointer-events-none absolute', className)}>
      <svg viewBox="0 0 400 400" className="h-full w-full" fill="none">
        <g className="motion-spin" style={{ animationDuration: '64s' }}>
          <circle cx="200" cy="200" r="150" stroke={GREEN} strokeOpacity="0.2" strokeWidth="1" strokeDasharray="3 11" />
          <circle cx="350" cy="200" r="3.5" fill={GREEN} fillOpacity="0.55" />
        </g>
        <g className="motion-spin motion-spin-reverse" style={{ animationDuration: '46s' }}>
          <circle cx="200" cy="200" r="104" stroke={BLUE} strokeOpacity="0.24" strokeWidth="1" strokeDasharray="2 9" />
          <circle cx="96" cy="200" r="2.6" fill={BLUE} fillOpacity="0.5" />
        </g>
        <path
          d="M64 330C104 268 152 236 200 236C248 236 296 268 336 330"
          stroke={GREEN}
          strokeOpacity="0.3"
          strokeWidth="1"
          pathLength={1}
          data-draw
        />
      </svg>
    </div>
  )
}

/**
 * A curved boundary between two sections. The fill takes the colour of the
 * section below, and the edge is drawn on scroll.
 */
export function Seam({
  className,
  fillClass,
  flip = false,
  speed = 18,
}: {
  className?: string
  fillClass: string
  flip?: boolean
  speed?: number
}) {
  const ref = useSvgMotion<HTMLDivElement>()
  return (
    <div
      ref={ref}
      aria-hidden
      className={cn('motion pointer-events-none absolute inset-x-0', flip && '-scale-y-100', className)}
    >
      <svg viewBox="0 0 1440 96" preserveAspectRatio="none" className="h-full w-full" fill="none">
        <path d="M0 96L1440 96L1440 40C1140 76 900 18 620 34C400 46 200 62 0 44Z" className={fillClass} />
        <path
          d="M0 44C200 62 400 46 620 34C900 18 1140 76 1440 40"
          stroke={GREEN}
          strokeOpacity="0.34"
          strokeWidth="1"
          vectorEffect="non-scaling-stroke"
          pathLength={1}
          data-draw
        />
        <path
          d="M0 44C200 62 400 46 620 34C900 18 1140 76 1440 40"
          stroke={GREEN}
          strokeOpacity="0.45"
          strokeWidth="1"
          vectorEffect="non-scaling-stroke"
          pathLength={1}
          data-flow
          style={{ animationDuration: `${speed}s` }}
        />
      </svg>
    </div>
  )
}

/** Inline style helper for one delay, in milliseconds. */
export const motionDelay = (ms: number) => ({ '--motion-delay': `${ms}ms` }) as CSSProperties
