import { useId } from 'react'
import { useSvgMotion } from '../../lib/svgMotion'
import { cn } from '../../lib/utils'

/* ---------------------------------------------------------------------------
   Section compositions.

   The ornament library (`ornaments.tsx`) supplies the small linework: rules,
   arcs, paths and brackets. These are the larger compositions that carry a
   whole section: layered filled silhouettes, clipped contour groups, drawn
   ridges and orbital structures. Each one belongs to the content beside it, and
   each has its own shape, weight and speed so no two pages look templated.

   Motion is the shared model: `data-draw` follows scroll progress, `data-flow`
   carries one travelling dash, `motion-spin` turns a circular structure. The
   controller pauses loops off screen and reduced motion shows the finished
   state.
   --------------------------------------------------------------------------- */

const GREEN = 'rgb(var(--brand-green))'
const BLUE = 'rgb(var(--brand-blue))'

type FieldProps = {
  className?: string
  /** Seconds for one full loop of the travelling dash. */
  speed?: number
  /** Mirror the composition, so two pages can share a shape without matching. */
  flip?: boolean
}

function Field({ className, flip, children }: FieldProps & { children: React.ReactNode }) {
  const ref = useSvgMotion<HTMLDivElement>()
  return (
    <div
      ref={ref}
      aria-hidden
      className={cn('motion pointer-events-none absolute', flip && '-scale-x-100', className)}
    >
      {children}
    </div>
  )
}

/**
 * Atlas: two organic silhouettes that hold the section's edges, a clipped
 * contour group inside the green one, and a ring pair with one travelling dash.
 * Used where a section introduces a body of work.
 */
export function AtlasField({ className, speed = 26, flip }: FieldProps) {
  const uid = useId().replace(/:/g, '')

  return (
    <Field className={className} flip={flip}>
      <svg viewBox="0 0 1440 720" preserveAspectRatio="xMidYMid slice" className="h-full w-full" fill="none">
        <defs>
          <clipPath id={`atlas-green-${uid}`}>
            <path d="M-80 760 C 40 520 20 300 190 176 C 330 74 486 116 536 264 C 586 412 476 596 372 760 Z" />
          </clipPath>
          <clipPath id={`atlas-blue-${uid}`}>
            <path d="M1520 88 C 1330 92 1224 236 1248 402 C 1272 566 1412 668 1520 712 Z" />
          </clipPath>
        </defs>

        {/* The two filled silhouettes are the composition's weight. */}
        <path
          d="M-80 760 C 40 520 20 300 190 176 C 330 74 486 116 536 264 C 586 412 476 596 372 760 Z"
          fill={GREEN}
          fillOpacity="0.16"
        />
        <path
          d="M1520 88 C 1330 92 1224 236 1248 402 C 1272 566 1412 668 1520 712 Z"
          fill={BLUE}
          fillOpacity="0.17"
        />

        {/* Contours clipped to the green silhouette, drawn with scroll. */}
        <g clipPath={`url(#atlas-green-${uid})`} stroke={GREEN} strokeOpacity="0.44" strokeWidth="1.1">
          {[0, 1, 2, 3, 4, 5, 6, 7].map((index) => (
            <path
              key={index}
              d={`M-60 ${660 - index * 62} C 120 ${600 - index * 62} 300 ${470 - index * 62} 460 ${330 - index * 62}`}
              pathLength={1}
              data-draw
            />
          ))}
        </g>

        {/* A blue contour group inside the blue field, moving the other way. */}
        <g clipPath={`url(#atlas-blue-${uid})`} stroke={BLUE} strokeOpacity="0.46" strokeWidth="1.1">
          {[0, 1, 2, 3, 4, 5].map((index) => (
            <path
              key={index}
              d={`M1220 ${210 + index * 70} C 1330 ${230 + index * 70} 1420 ${260 + index * 70} 1540 ${250 + index * 70}`}
              pathLength={1}
              data-draw
            />
          ))}
        </g>

        <circle cx="180" cy="176" r="132" stroke={BLUE} strokeOpacity="0.46" strokeWidth="1.5" pathLength={1} data-draw />
        <circle cx="180" cy="176" r="82" stroke={GREEN} strokeOpacity="0.4" strokeWidth="1.5" pathLength={1} data-draw />
        <circle
          cx="180"
          cy="176"
          r="132"
          stroke={BLUE}
          strokeWidth="2.6"
          strokeLinecap="round"
          pathLength={1}
          data-flow
          style={{ animationDuration: `${speed}s` }}
        />

        <path
          d="M-40 640 C 260 566 520 534 760 566 C 1000 598 1220 640 1480 604"
          stroke={GREEN}
          strokeOpacity="0.62"
          strokeWidth="1.6"
          strokeLinecap="round"
          pathLength={1}
          data-draw
        />
        <circle cx="180" cy="176" r="5" fill={GREEN} />
        <circle cx="180" cy="46" r="3.5" fill={BLUE} />
      </svg>
    </Field>
  )
}

/**
 * Lattice: a structural field of masts, rungs and nodes over two filled slabs.
 * Used for learning paths, project records and anything read as a structure.
 */
export function LatticeField({ className, speed = 22, flip }: FieldProps) {
  const uid = useId().replace(/:/g, '')
  const masts = [120, 340, 560, 780, 1000]

  return (
    <Field className={className} flip={flip}>
      <svg viewBox="0 0 1120 720" preserveAspectRatio="xMidYMid slice" className="h-full w-full" fill="none">
        <defs>
          <clipPath id={`lattice-${uid}`}>
            <path d="M640 720 C 700 540 800 420 980 356 C 1060 328 1104 322 1140 324 L1140 720 Z" />
          </clipPath>
        </defs>

        <path
          d="M640 720 C 700 540 800 420 980 356 C 1060 328 1104 322 1140 324 L1140 720 Z"
          fill={BLUE}
          fillOpacity="0.18"
        />
        <path d="M-40 60 C 120 34 280 60 360 148 L360 0 L-40 0 Z" fill={GREEN} fillOpacity="0.16" />

        {/* Rungs first, then masts, so the lattice reads as one drawn structure. */}
        <g stroke={GREEN} strokeOpacity="0.46" strokeWidth="1.2">
          {[196, 336, 476].map((y) => (
            <path
              key={y}
              d={`M96 ${y} C 340 ${y - 26} 700 ${y - 26} 1040 ${y}`}
              pathLength={1}
              data-draw
            />
          ))}
        </g>
        <g stroke={BLUE} strokeOpacity="0.62" strokeWidth="1.4">
          {masts.map((x, index) => (
            <path
              key={x}
              d={`M${x} ${118 + index * 8} L${x} ${596 - index * 12}`}
              pathLength={1}
              data-draw
            />
          ))}
        </g>

        {/* Nodes mark the intersections; the outer ones stay empty. */}
        {masts.map((x, column) =>
          [196, 336, 476].map((y, row) =>
            (column + row) % 2 === 0 ? (
              <circle
                key={`${x}-${y}`}
                cx={x}
                cy={y - 18 + column * 4}
                r={row === 1 ? 5 : 3.5}
                fill={column % 2 === 0 ? GREEN : BLUE}
                fillOpacity="0.85"
              />
            ) : (
              <circle
                key={`${x}-${y}`}
                cx={x}
                cy={y - 18 + column * 4}
                r="4.5"
                stroke={column % 2 === 0 ? BLUE : GREEN}
                strokeOpacity="0.78"
                strokeWidth="1.2"
              />
            ),
          ),
        )}

        {/* Clipped hatch inside the blue slab. */}
        <g clipPath={`url(#lattice-${uid})`} stroke={BLUE} strokeOpacity="0.46" strokeWidth="1.1">
          {[0, 1, 2, 3, 4, 5].map((index) => (
            <path
              key={index}
              d={`M600 ${740 - index * 54} C 820 ${660 - index * 54} 1000 ${520 - index * 54} 1180 ${470 - index * 54}`}
              pathLength={1}
              data-draw
            />
          ))}
        </g>

        {/* One path leaves the lattice and travels, forever. */}
        <path
          d="M120 596 C 340 596 440 476 560 476 C 700 476 780 336 780 336"
          stroke={GREEN}
          strokeWidth="2.4"
          strokeLinecap="round"
          pathLength={1}
          data-flow
          style={{ animationDuration: `${speed}s` }}
        />
        <circle cx="780" cy="336" r="5" fill={GREEN} />
      </svg>
    </Field>
  )
}

/**
 * Ridge: layered ridges that rise from the bottom edge, with a contour group
 * inside the blue ridge and a long drawn ridge line. Used for programmes,
 * calendars and galleries, where the content reads as a sequence.
 */
export function RidgeField({ className, speed = 30, flip }: FieldProps) {
  const uid = useId().replace(/:/g, '')

  return (
    <Field className={className} flip={flip}>
      <svg viewBox="0 0 1440 620" preserveAspectRatio="none" className="h-full w-full" fill="none">
        <defs>
          <clipPath id={`ridge-blue-${uid}`}>
            <path d="M-20 620 L-20 452 C 240 404 430 452 640 512 C 860 576 1130 548 1460 462 L1460 620 Z" />
          </clipPath>
        </defs>

        <path
          d="M-20 620 L-20 452 C 240 404 430 452 640 512 C 860 576 1130 548 1460 462 L1460 620 Z"
          fill={BLUE}
          fillOpacity="0.19"
        />
        <path
          d="M-20 620 L-20 540 C 300 494 560 556 820 594 C 1080 632 1270 604 1460 556 L1460 620 Z"
          fill={GREEN}
          fillOpacity="0.21"
        />

        <g clipPath={`url(#ridge-blue-${uid})`} stroke={GREEN} strokeOpacity="0.46" strokeWidth="1.1">
          {[0, 1, 2, 3, 4, 5, 6].map((index) => (
            <path
              key={index}
              d={`M-60 ${612 - index * 34} C 260 ${556 - index * 34} 520 ${612 - index * 34} 820 ${648 - index * 34} C 1080 ${680 - index * 34} 1280 ${646 - index * 34} 1500 ${588 - index * 34}`}
              pathLength={1}
              data-draw
            />
          ))}
        </g>

        <path
          d="M-20 452 C 240 404 430 452 640 512 C 860 576 1130 548 1460 462"
          stroke={BLUE}
          strokeOpacity="0.75"
          strokeWidth="1.8"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          pathLength={1}
          data-draw
        />
        <path
          d="M-20 540 C 300 494 560 556 820 594 C 1080 632 1270 604 1460 556"
          stroke={GREEN}
          strokeWidth="2.4"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          pathLength={1}
          data-flow
          style={{ animationDuration: `${speed}s` }}
        />

        {/* Short ticks measure the ridge. They stay clear of the copy above. */}
        <g stroke={BLUE} strokeOpacity="0.66" strokeWidth="1.2" vectorEffect="non-scaling-stroke">
          {[80, 260, 440, 620, 800, 980, 1160, 1340].map((x, index) => (
            <path
              key={x}
              d={`M${x} 620 L${x} ${560 + (index % 3) * 12}`}
              pathLength={1}
              data-draw
            />
          ))}
        </g>
      </svg>
    </Field>
  )
}

/**
 * Orbit: a filled quarter disc with a clipped radial group and a wide orbital
 * arc that crosses the section. Used beside notices and stories.
 */
export function OrbitField({ className, speed = 34, flip }: FieldProps) {
  const uid = useId().replace(/:/g, '')

  return (
    <Field className={className} flip={flip}>
      <svg viewBox="0 0 1200 600" preserveAspectRatio="xMidYMid slice" className="h-full w-full" fill="none">
        <defs>
          <clipPath id={`orbit-quarter-${uid}`}>
            <path d="M0 0 H430 A430 430 0 0 1 0 430 Z" />
          </clipPath>
        </defs>

        <path d="M0 0 H430 A430 430 0 0 1 0 430 Z" fill={GREEN} fillOpacity="0.17" />

        <g clipPath={`url(#orbit-quarter-${uid})`} stroke={GREEN} strokeOpacity="0.46" strokeWidth="1.1">
          {[0, 1, 2, 3, 4, 5, 6].map((index) => (
            <path key={index} d={`M${40 + index * 58} 0 L0 ${40 + index * 58}`} pathLength={1} data-draw />
          ))}
        </g>

        <circle cx="0" cy="0" r="300" stroke={BLUE} strokeOpacity="0.46" strokeWidth="1.5" pathLength={1} data-draw />
        <circle cx="0" cy="0" r="214" stroke={GREEN} strokeOpacity="0.52" strokeWidth="1.5" pathLength={1} data-draw />
        <circle
          cx="0"
          cy="0"
          r="300"
          stroke={BLUE}
          strokeWidth="2.6"
          strokeLinecap="round"
          pathLength={1}
          data-flow
          style={{ animationDuration: `${speed}s` }}
        />

        <path
          d="M-40 560 C 220 520 390 330 620 268 C 830 210 1010 236 1240 320"
          stroke={BLUE}
          strokeOpacity="0.78"
          strokeWidth="1.8"
          strokeLinecap="round"
          pathLength={1}
          data-draw
        />
        <path
          d="M-40 596 C 250 566 430 390 660 330 C 870 276 1040 300 1240 372"
          stroke={GREEN}
          strokeOpacity="0.35"
          strokeWidth="1.2"
          pathLength={1}
          data-draw
        />

        <circle cx="620" cy="268" r="5" fill={GREEN} />
        <circle cx="900" cy="248" r="4" fill={BLUE} />
        <circle cx="0" cy="300" r="4" fill={BLUE} />
      </svg>
    </Field>
  )
}
