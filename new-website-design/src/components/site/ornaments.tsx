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
const WHITE = 'rgb(255 255 255)'

type OrnamentProps = {
  className?: string
  /** Seconds for one full loop. Different pages use different speeds. */
  speed?: number
  /** Draw with Digital Club Blue, or white on a saturated brand field. */
  tone?: 'green' | 'blue' | 'white'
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

/** Long horizontal waveforms, for calendars, feeds and gallery floors. */
export function WaveLines({
  className,
  speed = 24,
  tone = 'green',
  flip = false,
}: OrnamentProps & { flip?: boolean }) {
  const ref = useSvgMotion<HTMLDivElement>()
  const colour = tone === 'blue' ? BLUE : GREEN
  return (
    <div
      ref={ref}
      aria-hidden
      className={cn('motion pointer-events-none absolute', flip && '-scale-y-100', className)}
    >
      <svg viewBox="0 0 1200 260" preserveAspectRatio="none" className="h-full w-full" fill="none">
        <path
          d="M-20 196C220 196 320 116 560 116C760 116 900 180 1220 180"
          stroke={colour}
          strokeOpacity="0.2"
          strokeWidth="1"
          vectorEffect="non-scaling-stroke"
          pathLength={1}
          data-draw
        />
        <path
          d="M-20 168C220 168 320 88 560 88C760 88 900 152 1220 152"
          stroke={colour}
          strokeOpacity="0.55"
          strokeWidth="1.25"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          pathLength={1}
          data-flow
          style={{ animationDuration: `${speed}s` }}
        />
        <path
          d="M-20 140C220 140 320 60 560 60C760 60 900 124 1220 124"
          stroke={BLUE}
          strokeOpacity="0.22"
          strokeWidth="1"
          vectorEffect="non-scaling-stroke"
          pathLength={1}
          data-draw
        />
        <circle cx="560" cy="88" r="3" fill={colour} fillOpacity="0.6" />
        <circle cx="900" cy="152" r="2.5" fill={BLUE} fillOpacity="0.5" />
      </svg>
    </div>
  )
}

/** Staggered frames that draw open, for catalogues and image floors. */
export function FrameGrid({ className, speed = 28, tone = 'green' }: OrnamentProps) {
  const ref = useSvgMotion<HTMLDivElement>()
  const colour = tone === 'blue' ? BLUE : GREEN
  return (
    <div ref={ref} aria-hidden className={cn('motion pointer-events-none absolute', className)}>
      <svg viewBox="0 0 560 460" className="h-full w-full" fill="none">
        <rect
          x="24"
          y="24"
          width="320"
          height="250"
          stroke={colour}
          strokeOpacity="0.28"
          strokeWidth="1"
          pathLength={1}
          data-draw
        />
        <rect
          x="108"
          y="104"
          width="320"
          height="250"
          stroke={colour}
          strokeOpacity="0.5"
          strokeWidth="1"
          pathLength={1}
          data-flow
          style={{ animationDuration: `${speed}s` }}
        />
        <rect
          x="192"
          y="184"
          width="320"
          height="250"
          stroke={BLUE}
          strokeOpacity="0.2"
          strokeWidth="1"
          pathLength={1}
          data-draw
        />
        <path d="M24 24H60M24 24V60" stroke={colour} strokeOpacity="0.55" strokeWidth="1.25" />
        <path d="M512 184H476M512 184V220" stroke={BLUE} strokeOpacity="0.4" strokeWidth="1.25" />
      </svg>
    </div>
  )
}

/** A curved learning route with staged stops, for programmes and pathways. */
export function StageTrack({ className, speed = 22, tone = 'green', flip = false }: OrnamentProps & { flip?: boolean }) {
  const ref = useSvgMotion<HTMLDivElement>()
  const colour = tone === 'blue' ? BLUE : GREEN
  return (
    <div
      ref={ref}
      aria-hidden
      className={cn('motion pointer-events-none absolute', flip && '-scale-x-100', className)}
    >
      <svg viewBox="0 0 1200 280" preserveAspectRatio="none" className="h-full w-full" fill="none">
        <path
          d="M20 236C220 236 250 106 440 106C630 106 660 210 850 210C1040 210 1070 74 1180 74"
          stroke={colour}
          strokeOpacity="0.24"
          strokeWidth="1.25"
          vectorEffect="non-scaling-stroke"
          pathLength={1}
          data-draw
        />
        <path
          d="M20 236C220 236 250 106 440 106C630 106 660 210 850 210C1040 210 1070 74 1180 74"
          stroke={colour}
          strokeOpacity="0.65"
          strokeWidth="1.5"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          pathLength={1}
          data-flow
          style={{ animationDuration: `${speed}s` }}
        />
        <path
          d="M20 276C220 276 250 146 440 146C630 146 660 250 850 250C1040 250 1070 114 1180 114"
          stroke={BLUE}
          strokeOpacity="0.2"
          strokeWidth="1"
          vectorEffect="non-scaling-stroke"
          pathLength={1}
          data-draw
        />
        {[
          { cx: 20, cy: 236, r: 3 },
          { cx: 440, cy: 106, r: 3.4 },
          { cx: 850, cy: 210, r: 3.4 },
          { cx: 1180, cy: 74, r: 3 },
        ].map((node) => (
          <circle key={node.cx} cx={node.cx} cy={node.cy} r={node.r} fill={colour} fillOpacity="0.65" />
        ))}
      </svg>
    </div>
  )
}

/** A quiet measurement grid for dashboard surfaces. */
export function SignalField({ className, speed = 18, tone = 'green' }: OrnamentProps) {
  const ref = useSvgMotion<HTMLDivElement>()
  const colour = tone === 'blue' ? BLUE : GREEN
  const ticks = Array.from({ length: 13 }, (_, index) => 24 + index * 96)
  return (
    <div ref={ref} aria-hidden className={cn('motion pointer-events-none absolute', className)}>
      <svg viewBox="0 0 1200 280" preserveAspectRatio="none" className="h-full w-full" fill="none">
        <path d="M0 232H1200" stroke={colour} strokeOpacity="0.16" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        <path
          d="M0 176H1200"
          stroke={colour}
          strokeOpacity="0.55"
          strokeWidth="1.25"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          pathLength={1}
          data-flow
          style={{ animationDuration: `${speed}s` }}
        />
        {ticks.map((x, index) => (
          <path
            key={x}
            d={`M${x} ${index % 3 === 0 ? 150 : 196}V232`}
            stroke={index % 3 === 0 ? colour : BLUE}
            strokeOpacity={index % 3 === 0 ? 0.32 : 0.18}
            strokeWidth="1"
            vectorEffect="non-scaling-stroke"
            pathLength={1}
            data-draw
          />
        ))}
      </svg>
    </div>
  )
}

/** Quarter arcs and fixed nodes, for verification, contact and identity. */
export function CompassArc({ className, speed = 26, tone = 'green' }: OrnamentProps) {
  const ref = useSvgMotion<HTMLDivElement>()
  const colour = tone === 'blue' ? BLUE : tone === 'white' ? WHITE : GREEN
  return (
    <div ref={ref} aria-hidden className={cn('motion pointer-events-none absolute', className)}>
      <svg viewBox="0 0 420 420" className="h-full w-full" fill="none">
        <path
          d="M30 396C30 194 194 30 396 30"
          stroke={colour}
          strokeOpacity="0.22"
          strokeWidth="1"
          pathLength={1}
          data-draw
        />
        <path
          d="M70 396C70 220 220 70 396 70"
          stroke={colour}
          strokeOpacity="0.55"
          strokeWidth="1.25"
          strokeLinecap="round"
          pathLength={1}
          data-flow
          style={{ animationDuration: `${speed}s` }}
        />
        <path
          d="M110 396C110 246 246 110 396 110"
          stroke={BLUE}
          strokeOpacity="0.22"
          strokeWidth="1"
          pathLength={1}
          data-draw
        />
        <circle cx="70" cy="396" r="3" fill={colour} fillOpacity="0.6" />
        <circle cx="396" cy="70" r="3" fill={BLUE} fillOpacity="0.55" />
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

/**
 * Two orbits and one node, for the sign-in and registration pages. The white
 * tone is for the green sign-in field, where green linework would vanish.
 */
export function BrandOrbit({
  className,
  tone = 'green',
}: {
  className?: string
  tone?: 'green' | 'blue' | 'white'
}) {
  const ref = useSvgMotion<HTMLDivElement>()
  const outer = tone === 'blue' ? BLUE : tone === 'white' ? WHITE : GREEN
  const inner = tone === 'white' ? WHITE : BLUE
  return (
    <div ref={ref} aria-hidden className={cn('motion pointer-events-none absolute', className)}>
      <svg viewBox="0 0 400 400" className="h-full w-full" fill="none">
        <g className="motion-spin" style={{ animationDuration: '64s' }}>
          <circle cx="200" cy="200" r="150" stroke={outer} strokeOpacity="0.2" strokeWidth="1" strokeDasharray="3 11" />
          <circle cx="350" cy="200" r="3.5" fill={outer} fillOpacity="0.55" />
        </g>
        <g className="motion-spin motion-spin-reverse" style={{ animationDuration: '46s' }}>
          <circle cx="200" cy="200" r="104" stroke={inner} strokeOpacity="0.24" strokeWidth="1" strokeDasharray="2 9" />
          <circle cx="96" cy="200" r="2.6" fill={inner} fillOpacity="0.5" />
        </g>
        <path
          d="M64 330C104 268 152 236 200 236C248 236 296 268 336 330"
          stroke={outer}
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
