import { useId, type CSSProperties } from 'react'
import { cn } from '../../lib/utils'
import { useSvgMotion } from '../../lib/svgMotion'

/* ---------------------------------------------------------------------------
   Decorative SVG for the whole site.

   Every ornament is built from the same parts, so the language stays one:

   - a solid brand slab or geometric body in green or blue, clipped with a
     contour drawing in the field colour (`--surface`) so the form reads first;
   - `data-draw` paths that draw with scroll progress (`--p`) and draw back when
     the visitor scrolls up;
   - `data-flow` paths carrying a travelling dash forever;
   - `motion-spin` groups that turn slowly where a circle is the subject.

   `--orn-green` and `--orn-blue` swap to white and the partner colour inside
   `.band-green` and `.band-blue`, so the same ornament adapts to solid fields.
   Nothing here carries meaning; all of it is `aria-hidden`.
   --------------------------------------------------------------------------- */

const ORN_GREEN = 'rgb(var(--orn-green))'
const ORN_BLUE = 'rgb(var(--orn-blue))'
const WHITE = 'rgb(255 255 255)'
const FIELD = 'rgb(var(--surface))'

type OrnamentProps = {
  className?: string
  /** Seconds for one full loop. Different pages use different speeds. */
  speed?: number
  /** Primary colour of the composition. */
  tone?: 'green' | 'blue' | 'white'
}

function tones(tone: OrnamentProps['tone'] = 'green') {
  const a = tone === 'blue' ? ORN_BLUE : tone === 'white' ? WHITE : ORN_GREEN
  const b = tone === 'blue' ? ORN_GREEN : tone === 'white' ? ORN_BLUE : ORN_BLUE
  return { a, b, detail: FIELD }
}

/** A hairline that draws on scroll and carries one travelling dash. */
export function FlowRule({ className, speed = 14, tone = 'green' }: OrnamentProps) {
  const ref = useSvgMotion<HTMLDivElement>()
  const { a, b } = tones(tone)
  return (
    <div ref={ref} aria-hidden className={cn('motion pointer-events-none absolute', className)}>
      <svg viewBox="0 0 1200 24" preserveAspectRatio="none" className="h-full w-full" fill="none">
        <path
          d="M0 12H1160"
          stroke={a}
          strokeOpacity="0.45"
          strokeWidth="2"
          vectorEffect="non-scaling-stroke"
          pathLength={1}
          data-draw
        />
        <path
          d="M0 12H1160"
          stroke={b}
          strokeWidth="2.4"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          pathLength={1}
          data-flow
          style={{ animationDuration: `${speed}s` }}
        />
        <path d="M1162 3L1176 12L1162 21L1148 12Z" fill={a} />
      </svg>
    </div>
  )
}

/** A solid contour slab with clipped terraces, for section backdrops. */
export function ContourField({
  className,
  speed = 22,
  tone = 'green',
  flip = false,
}: OrnamentProps & { flip?: boolean }) {
  const ref = useSvgMotion<HTMLDivElement>()
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const { a, b, detail } = tones(tone)
  const slab = 'M566 -10H170C242 66 202 148 152 208C102 268 118 320 166 370H566Z'
  return (
    <div
      ref={ref}
      aria-hidden
      className={cn('motion pointer-events-none absolute', flip && '-scale-x-100', className)}
    >
      <svg viewBox="0 0 560 360" className="h-full w-full" fill="none">
        <defs>
          <clipPath id={`orn-contour-${uid}`}>
            <path d={slab} />
          </clipPath>
        </defs>
        <path d={slab} fill={a} />
        <g clipPath={`url(#orn-contour-${uid})`}>
          {[0, 1, 2, 3].map((index) => {
            const d = `M-20 ${96 + index * 54}C110 ${98 + index * 54} 190 ${58 + index * 54} 290 ${26 + index * 54}C380 ${-4 + index * 54} 480 ${10 + index * 54} 580 ${42 + index * 54}`
            return (
              <path
                key={d}
                d={d}
                stroke={detail}
                strokeOpacity="0.72"
                strokeWidth="2.4"
                vectorEffect="non-scaling-stroke"
                pathLength={1}
                data-draw
              />
            )
          })}
          <path
            d="M-20 262C110 220 220 268 320 214C400 170 480 178 580 216"
            stroke={detail}
            strokeWidth="3.2"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
            pathLength={1}
            data-flow
            style={{ animationDuration: `${speed}s` }}
          />
        </g>
        <path
          d="M420 -10C452 76 500 142 566 186"
          stroke={b}
          strokeWidth="3"
          strokeLinecap="round"
          pathLength={1}
          data-flow
          style={{ animationDuration: `${speed + 5}s` }}
        />
        <circle cx="566" cy="186" r="9" fill={b} />
        <circle cx="152" cy="208" r="7" fill={detail} />
      </svg>
    </div>
  )
}

/** A filled arc ribbon with a solid disc node, for connecting sections. */
export function NodeArc({ className, speed = 18, tone = 'green' }: OrnamentProps) {
  const ref = useSvgMotion<HTMLDivElement>()
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const { a, b, detail } = tones(tone)
  const arc = 'M-10 208C180 208 268 62 452 62C600 62 742 108 910 108'
  const ribbon = `${arc}L910 150C730 150 610 106 452 106C300 106 214 250 -10 250Z`
  return (
    <div ref={ref} aria-hidden className={cn('motion pointer-events-none absolute', className)}>
      <svg viewBox="0 0 900 220" className="h-full w-full" fill="none">
        <defs>
          <clipPath id={`orn-arc-${uid}`}>
            <path d={ribbon} />
          </clipPath>
        </defs>
        <path d={ribbon} fill={a} fillOpacity="0.92" />
        <g clipPath={`url(#orn-arc-${uid})`}>
          {[0, 1, 2].map((index) => (
            <path
              key={index}
              d={`M-10 ${222 + index * 12}C180 ${222 + index * 12} 272 ${76 + index * 12} 452 ${76 + index * 12}C600 ${76 + index * 12} 740 ${122 + index * 12} 910 ${122 + index * 12}`}
              stroke={detail}
              strokeOpacity="0.55"
              strokeWidth="2.2"
              pathLength={1}
              data-draw
              vectorEffect="non-scaling-stroke"
            />
          ))}
          <path
            d={arc}
            stroke={detail}
            strokeWidth="3.2"
            strokeLinecap="round"
            pathLength={1}
            data-flow
            style={{ animationDuration: `${speed}s` }}
            vectorEffect="non-scaling-stroke"
          />
        </g>
        <g className="motion-spin" style={{ animationDuration: '52s', transformOrigin: '452px 62px' }}>
          <circle cx="452" cy="62" r="26" fill={b} />
          <circle cx="452" cy="62" r="12" fill={detail} />
        </g>
        <circle cx="910" cy="108" r="9" fill={b} />
      </svg>
    </div>
  )
}

/**
 * A staged path: right angles between named points, for processes, brackets and
 * learning stages. Solid blocks mark each stop so the route reads as structure.
 */
export function PathChain({
  className,
  steps = 4,
  speed = 20,
  tone = 'green',
  flip = false,
}: OrnamentProps & { steps?: number; flip?: boolean }) {
  const ref = useSvgMotion<HTMLDivElement>()
  const { a, b, detail } = tones(tone)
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
        {points.map((point, index) => (
          <path
            key={point.x}
            d={`M${point.x - 16} ${point.y}H${point.x + 16}V170H${point.x - 16}Z`}
            fill={index % 2 === 0 ? a : b}
            fillOpacity="0.9"
          />
        ))}
        <path
          d={line}
          stroke={a}
          strokeWidth="3"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
          pathLength={1}
          data-draw
        />
        <path
          d={line}
          stroke={detail}
          strokeWidth="3"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
          pathLength={1}
          data-flow
          style={{ animationDuration: `${speed}s` }}
        />
        {points.map((point) => (
          <circle key={point.x} cx={point.x} cy={point.y} r="7" fill={detail} />
        ))}
      </svg>
    </div>
  )
}

/** A solid wave band with travelling crests, for calendars and floors. */
export function WaveLines({
  className,
  speed = 24,
  tone = 'green',
  flip = false,
}: OrnamentProps & { flip?: boolean }) {
  const ref = useSvgMotion<HTMLDivElement>()
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const { a, b, detail } = tones(tone)
  const crest = 'M-20 168C220 168 320 88 560 88C760 88 900 152 1220 152'
  const body = `${crest}V260H-20Z`
  return (
    <div
      ref={ref}
      aria-hidden
      className={cn('motion pointer-events-none absolute', flip && '-scale-y-100', className)}
    >
      <svg viewBox="0 0 1200 260" preserveAspectRatio="none" className="h-full w-full" fill="none">
        <defs>
          <clipPath id={`orn-wave-${uid}`}>
            <path d={body} />
          </clipPath>
        </defs>
        <path d={body} fill={a} />
        <g clipPath={`url(#orn-wave-${uid})`}>
          {[0, 1, 2].map((index) => (
            <path
              key={index}
              d={`M-20 ${198 + index * 24}C220 ${198 + index * 24} 320 ${118 + index * 24} 560 ${118 + index * 24}C760 ${118 + index * 24} 900 ${182 + index * 24} 1220 ${182 + index * 24}`}
              stroke={detail}
              strokeOpacity="0.5"
              strokeWidth="2.2"
              vectorEffect="non-scaling-stroke"
              pathLength={1}
              data-draw
            />
          ))}
          <path
            d={crest}
            stroke={detail}
            strokeWidth="3.4"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
            pathLength={1}
            data-flow
            style={{ animationDuration: `${speed}s` }}
          />
        </g>
        <path
          d="M-20 128C220 128 320 48 560 48C760 48 900 112 1220 112"
          stroke={b}
          strokeWidth="3"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          pathLength={1}
          data-draw
        />
        <circle cx="560" cy="48" r="9" fill={b} />
        <circle cx="900" cy="112" r="6" fill={a} />
      </svg>
    </div>
  )
}

/** Staggered filled frames with clipped corners, for catalogues and floors. */
export function FrameGrid({ className, speed = 28, tone = 'green' }: OrnamentProps) {
  const ref = useSvgMotion<HTMLDivElement>()
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const { a, b, detail } = tones(tone)
  const frames = [
    { x: 24, y: 24, fill: a, lines: 4, draw: true },
    { x: 108, y: 104, fill: b, lines: 3, draw: false },
    { x: 192, y: 184, fill: a, lines: 2, draw: true },
  ]
  return (
    <div ref={ref} aria-hidden className={cn('motion pointer-events-none absolute', className)}>
      <svg viewBox="0 0 560 460" className="h-full w-full" fill="none">
        <defs>
          {frames.map((frame, index) => (
            <clipPath key={index} id={`orn-frame-${uid}-${index}`}>
              <rect x={frame.x} y={frame.y} width="320" height="250" />
            </clipPath>
          ))}
        </defs>
        {frames.map((frame, index) => (
          <g key={index}>
            <rect x={frame.x} y={frame.y} width="320" height="250" fill={frame.fill} />
            <g clipPath={`url(#orn-frame-${uid}-${index})`}>
              {Array.from({ length: frame.lines }, (_, line) => (
                <path
                  key={line}
                  d={`M${frame.x + 20} ${frame.y + 56 + line * 46}H${frame.x + 300}`}
                  stroke={detail}
                  strokeOpacity="0.55"
                  strokeWidth="2.4"
                  pathLength={1}
                  data-draw
                />
              ))}
              <path
                d={`M${frame.x} ${frame.y + 200}H${frame.x + 320}`}
                stroke={detail}
                strokeOpacity="0.9"
                strokeWidth="3.2"
                pathLength={1}
                data-flow
                style={{ animationDuration: `${speed + index * 4}s` }}
              />
            </g>
          </g>
        ))}
        <path d="M24 24H84M24 24V84" stroke={detail} strokeWidth="4" />
        <circle cx="512" cy="184" r="9" fill={b} />
      </svg>
    </div>
  )
}

/** A curved route with solid stop plates, for programmes and pathways. */
export function StageTrack({ className, speed = 22, tone = 'green', flip = false }: OrnamentProps & { flip?: boolean }) {
  const ref = useSvgMotion<HTMLDivElement>()
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const { a, b, detail } = tones(tone)
  const route = 'M20 236C220 236 250 106 440 106C630 106 660 210 850 210C1040 210 1070 74 1180 74'
  const stops = [
    { cx: 20, cy: 236 },
    { cx: 440, cy: 106 },
    { cx: 850, cy: 210 },
    { cx: 1180, cy: 74 },
  ]
  const ridge = 'M0 280V246C200 246 240 116 440 116C630 116 660 220 850 220C1020 220 1060 112 1150 88L1200 94V280Z'
  return (
    <div
      ref={ref}
      aria-hidden
      className={cn('motion pointer-events-none absolute', flip && '-scale-x-100', className)}
    >
      <svg viewBox="0 0 1200 280" preserveAspectRatio="none" className="h-full w-full" fill="none">
        <defs>
          <clipPath id={`orn-stage-${uid}`}>
            <path d={ridge} />
          </clipPath>
        </defs>
        <path d={ridge} fill={a} fillOpacity="0.9" />
        <g clipPath={`url(#orn-stage-${uid})`}>
          {[0, 1, 2].map((index) => (
            <path
              key={index}
              d={`M0 ${252 + index * 14}C200 ${252 + index * 14} 240 ${122 + index * 14} 440 ${122 + index * 14}C630 ${122 + index * 14} 660 ${226 + index * 14} 850 ${226 + index * 14}C1020 ${226 + index * 14} 1060 ${120 + index * 14} 1200 ${112 + index * 14}`}
              stroke={detail}
              strokeOpacity="0.55"
              strokeWidth="2.2"
              vectorEffect="non-scaling-stroke"
              pathLength={1}
              data-draw
            />
          ))}
          <path
            d={route}
            stroke={detail}
            strokeWidth="3.2"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
            pathLength={1}
            data-flow
            style={{ animationDuration: `${speed}s` }}
          />
        </g>
        {stops.map((stop, index) => (
          <g key={stop.cx} className={index === 1 || index === 3 ? 'motion-spin' : undefined} style={index === 1 || index === 3 ? { animationDuration: `${38 + index * 8}s`, transformOrigin: `${stop.cx}px ${stop.cy}px` } : undefined}>
            <circle cx={stop.cx} cy={stop.cy} r={index === 1 || index === 2 ? 14 : 10} fill={index % 2 === 0 ? b : detail} />
            <circle cx={stop.cx} cy={stop.cy} r={index === 1 || index === 2 ? 5 : 4} fill={index % 2 === 0 ? detail : b} />
          </g>
        ))}
      </svg>
    </div>
  )
}

/** Solid measurement bars with a travelling signal, for dashboard headers. */
export function SignalField({ className, speed = 18, tone = 'green' }: OrnamentProps) {
  const ref = useSvgMotion<HTMLDivElement>()
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const { a, b, detail } = tones(tone)
  const ticks = Array.from({ length: 9 }, (_, index) => 40 + index * 140)
  const tall = [40, 220, 90, 260, 140, 220, 80, 260, 170]
  return (
    <div ref={ref} aria-hidden className={cn('motion pointer-events-none absolute', className)}>
      <svg viewBox="0 0 1200 280" preserveAspectRatio="none" className="h-full w-full" fill="none">
        <defs>
          <clipPath id={`orn-signal-${uid}`}>
            <path d="M0 280V138H1200V280Z" />
          </clipPath>
        </defs>
        <path d="M0 280V138H1200V280Z" fill={a} fillOpacity="0.92" />
        <g clipPath={`url(#orn-signal-${uid})`}>
          {ticks.map((x, index) => (
            <path
              key={x}
              d={`M${x} ${280 - tall[index]}V280`}
              stroke={detail}
              strokeOpacity="0.8"
              strokeWidth="8"
              pathLength={1}
              data-draw
            />
          ))}
          <path
            d="M0 192H1200"
            stroke={detail}
            strokeWidth="3.6"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
            pathLength={1}
            data-flow
            style={{ animationDuration: `${speed}s` }}
          />
        </g>
        <path
          d="M0 106H1200"
          stroke={b}
          strokeWidth="3"
          vectorEffect="non-scaling-stroke"
          pathLength={1}
          data-draw
        />
        <circle cx="940" cy="106" r="8" fill={b} />
      </svg>
    </div>
  )
}

/** Solid quarter-disc and arcs, for verification, contact and identity. */
export function CompassArc({ className, speed = 26, tone = 'green' }: OrnamentProps) {
  const ref = useSvgMotion<HTMLDivElement>()
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const { a, b, detail } = tones(tone)
  const disc = 'M396 396H176C176 274 274 176 396 176Z'
  return (
    <div ref={ref} aria-hidden className={cn('motion pointer-events-none absolute', className)}>
      <svg viewBox="0 0 420 420" className="h-full w-full" fill="none">
        <defs>
          <clipPath id={`orn-compass-${uid}`}>
            <path d={disc} />
          </clipPath>
        </defs>
        <g className="motion-spin" style={{ animationDuration: '70s', transformOrigin: '396px 396px' }}>
          <circle cx="396" cy="396" r="248" stroke={b} strokeWidth="3" strokeDasharray="18 14" />
          <circle cx="148" cy="396" r="10" fill={b} />
        </g>
        <path d={disc} fill={a} />
        <g clipPath={`url(#orn-compass-${uid})`}>
          {[0, 1, 2, 3].map((index) => (
            <path
              key={index}
              d={`M${150 + index * 40} 400C${150 + index * 40} ${262 + index * 24} ${262 + index * 20} ${150 + index * 40} 400 ${150 + index * 40}`}
              stroke={detail}
              strokeOpacity="0.62"
              strokeWidth="2.4"
              pathLength={1}
              data-draw
            />
          ))}
          <path
            d="M176 396C176 274 274 176 396 176"
            stroke={detail}
            strokeWidth="3.6"
            strokeLinecap="round"
            pathLength={1}
            data-flow
            style={{ animationDuration: `${speed}s` }}
          />
        </g>
        <circle cx="70" cy="396" r="8" fill={a} />
        <circle cx="396" cy="70" r="8" fill={b} />
      </svg>
    </div>
  )
}

/** A solid corner bracket with a partner-colour outline. */
export function BracketTrail({ className, speed = 26, tone = 'green' }: OrnamentProps) {
  const ref = useSvgMotion<HTMLDivElement>()
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const { a, b, detail } = tones(tone)
  const body = 'M200 24H40V204H200V96H156V160H84V68H200Z'
  return (
    <div ref={ref} aria-hidden className={cn('motion pointer-events-none absolute', className)}>
      <svg viewBox="0 0 240 240" className="h-full w-full" fill="none">
        <defs>
          <clipPath id={`orn-bracket-${uid}`}>
            <path d={body} />
          </clipPath>
        </defs>
        <path d={body} fill={a} />
        <g clipPath={`url(#orn-bracket-${uid})`}>
          <path
            d="M40 68H200M40 114H200M40 160H200"
            stroke={detail}
            strokeOpacity="0.55"
            strokeWidth="2.2"
            pathLength={1}
            data-draw
          />
          <path
            d="M40 24V204H200"
            stroke={detail}
            strokeWidth="3.4"
            pathLength={1}
            data-flow
            style={{ animationDuration: `${speed}s` }}
          />
        </g>
        <path d="M224 48V228H52" stroke={b} strokeWidth="3.2" pathLength={1} data-draw />
        <circle cx="224" cy="48" r="8" fill={b} />
      </svg>
    </div>
  )
}

/**
 * Two solid orbit segments and a cut disc, for the sign-in and registration
 * pages and the not-found page.
 */
export function BrandOrbit({
  className,
  tone = 'green',
}: {
  className?: string
  tone?: 'green' | 'blue' | 'white'
}) {
  const ref = useSvgMotion<HTMLDivElement>()
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const { a, b, detail } = tones(tone)
  const outerRing = 'M200 200L200 38A162 162 0 0 1 340 119Z'
  const innerRing = 'M200 200L200 88A112 112 0 0 0 104 254Z'
  return (
    <div ref={ref} aria-hidden className={cn('motion pointer-events-none absolute', className)}>
      <svg viewBox="0 0 400 400" className="h-full w-full" fill="none">
        <defs>
          <clipPath id={`orn-orbit-outer-${uid}`}>
            <path d={outerRing} />
          </clipPath>
          <clipPath id={`orn-orbit-inner-${uid}`}>
            <path d={innerRing} />
          </clipPath>
        </defs>
        <g className="motion-spin" style={{ animationDuration: '64s', transformOrigin: '200px 200px' }}>
          <path d={outerRing} fill={a} fillOpacity="0.9" />
          <g clipPath={`url(#orn-orbit-outer-${uid})`}>
            {[0, 1].map((index) => (
              <path
                key={index}
                d={`M40 ${200 + index * 34}A${160 - index * 34} ${160 - index * 34} 0 0 1 360 ${200 + index * 34}`}
                stroke={detail}
                strokeOpacity="0.6"
                strokeWidth="2.4"
                pathLength={1}
                data-draw
              />
            ))}
            <path
              d="M200 38A162 162 0 0 1 360 200"
              stroke={detail}
              strokeWidth="3.4"
              pathLength={1}
              data-flow
              style={{ animationDuration: '22s' }}
            />
          </g>
          <circle cx="340" cy="119" r="10" fill={b} />
        </g>
        <g className="motion-spin motion-spin-reverse" style={{ animationDuration: '46s', transformOrigin: '200px 200px' }}>
          <path d={innerRing} fill={b} />
          <g clipPath={`url(#orn-orbit-inner-${uid})`}>
            <path
              d="M312 200A112 112 0 0 1 200 312"
              stroke={detail}
              strokeOpacity="0.7"
              strokeWidth="3"
              pathLength={1}
              data-draw
            />
          </g>
          <circle cx="104" cy="254" r="8" fill={detail} />
        </g>
        <path
          d="M70 330C108 274 152 242 200 242C248 242 292 274 330 330"
          stroke={a}
          strokeWidth="3.2"
          pathLength={1}
          data-draw
        />
        <circle cx="200" cy="200" r="14" fill={a} />
        <circle cx="200" cy="200" r="5" fill={detail} />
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
          stroke={ORN_GREEN}
          strokeWidth="2.4"
          vectorEffect="non-scaling-stroke"
          pathLength={1}
          data-draw
        />
        <path
          d="M0 44C200 62 400 46 620 34C900 18 1140 76 1440 40"
          stroke={ORN_BLUE}
          strokeWidth="2.8"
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
