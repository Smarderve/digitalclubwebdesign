import { useSvgMotion } from '../../lib/svgMotion'

/* ---------------------------------------------------------------------------
   Leadership page compositions.

   The directory itself is plain: rules, photographs and type. These two fields
   belong to the sections that follow it. Each is a composition of layered filled
   shapes, clipped contour groups and drawn paths. Content keeps its own neutral
   surface, so portraits and type stay readable in day and night mode.

   Motion uses the shared controller: `data-draw` paths follow scroll progress and
   `data-flow` carries one travelling dash. Reduced motion shows the finished
   state.
   --------------------------------------------------------------------------- */

const GREEN = 'rgb(var(--brand-green))'
const BLUE = 'rgb(var(--brand-blue))'

/**
 * Leadership structure: two soft fields behind the chart, one green for the
 * committee column and one blue for the department row, with a drawn ring at
 * each outer edge. The chart itself is drawn on top.
 */
export function StructureField() {
  const ref = useSvgMotion<HTMLDivElement>()

  return (
    <div ref={ref} aria-hidden className="motion pointer-events-none absolute inset-0 overflow-hidden">
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
        fill="none"
      >
        <path d="M-80 120 C 120 120 240 220 268 400 C 296 580 210 740 60 900 L-80 900 Z" fill={GREEN} fillOpacity="0.09" />
        <path d="M1520 220 C 1380 220 1290 320 1272 460 C 1254 600 1330 720 1460 820 L1520 820 Z" fill={BLUE} fillOpacity="0.1" />
        <path d="M420 940 C 520 780 700 720 880 744 C 1040 766 1130 830 1200 940 Z" fill={GREEN} fillOpacity="0.07" />

        <circle cx="120" cy="250" r="118" stroke={BLUE} strokeOpacity="0.32" strokeWidth="1.6" pathLength={1} data-draw />
        <circle cx="120" cy="250" r="76" stroke={GREEN} strokeOpacity="0.4" strokeWidth="1.4" pathLength={1} data-draw />
        <circle cx="1320" cy="600" r="132" stroke={GREEN} strokeOpacity="0.3" strokeWidth="1.6" pathLength={1} data-draw />
        <circle
          cx="1320"
          cy="600"
          r="132"
          stroke={GREEN}
          strokeWidth="2.4"
          strokeLinecap="round"
          pathLength={1}
          data-flow
          style={{ animationDuration: '34s' }}
        />

        <path
          className="hidden lg:block"
          d="M-40 760 C 240 690 520 700 720 760 C 920 820 1180 812 1480 720"
          stroke={BLUE}
          strokeOpacity="0.35"
          strokeWidth="1.6"
          strokeLinecap="round"
          pathLength={1}
          data-draw
        />
      </svg>
    </div>
  )
}

/**
 * Community CTA: a composed field rather than a flat band. A green inlet and a
 * blue shelf hold the right half; a ring pair sits over them. The text column
 * keeps the neutral surface and never sits on a shape.
 */
export function CommunityArt() {
  const ref = useSvgMotion<HTMLDivElement>()

  return (
    <div ref={ref} aria-hidden className="motion pointer-events-none absolute inset-0 overflow-hidden">
      <svg
        viewBox="0 0 1440 560"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
        fill="none"
      >
        <defs>
          <clipPath id="lead-cta-clip">
            <path d="M700 560 C 790 420 860 250 1010 150 C 1140 64 1280 30 1450 24 L1450 560 Z" />
          </clipPath>
          <clipPath id="lead-cta-ring">
            <circle cx="1150" cy="292" r="146" />
          </clipPath>
        </defs>

        <path d="M700 560 C 790 420 860 250 1010 150 C 1140 64 1280 30 1450 24 L1450 560 Z" fill={GREEN} fillOpacity="0.16" />
        <path d="M980 560 C 1040 442 1150 356 1280 322 C 1350 304 1400 300 1450 302 L1450 560 Z" fill={BLUE} fillOpacity="0.18" />

        <g clipPath="url(#lead-cta-clip)" stroke={GREEN} strokeOpacity="0.34" strokeWidth="1.1">
          {[0, 1, 2, 3, 4, 5, 6].map((index) => (
            <path
              key={index}
              d={`M640 ${560 - index * 46} C 900 ${470 - index * 46} 1140 ${330 - index * 46} 1480 ${300 - index * 46}`}
              pathLength={1}
              data-draw
            />
          ))}
        </g>

        <circle cx="1150" cy="292" r="146" stroke={GREEN} strokeOpacity="0.65" strokeWidth="2" pathLength={1} data-draw />
        <circle cx="1150" cy="292" r="98" stroke={BLUE} strokeOpacity="0.8" strokeWidth="2" pathLength={1} data-draw />
        <g clipPath="url(#lead-cta-ring)">
          <circle
            cx="1150"
            cy="292"
            r="146"
            stroke={BLUE}
            strokeWidth="3.2"
            strokeLinecap="round"
            pathLength={1}
            data-flow
            style={{ animationDuration: '24s' }}
          />
        </g>

        <path
          d="M620 520 C 800 400 1010 372 1240 396 C 1330 406 1400 420 1460 442"
          stroke={BLUE}
          strokeOpacity="0.6"
          strokeWidth="1.8"
          strokeLinecap="round"
          pathLength={1}
          data-draw
        />
        <circle cx="1150" cy="292" r="7" fill={GREEN} />
        <circle cx="1150" cy="146" r="4" fill={BLUE} />
      </svg>

      {/* The club mark inside the ring pair, on large screens only. */}
      <img
        src="/brand/kiut-giraffe-mark.png"
        alt=""
        width={160}
        height={160}
        loading="lazy"
        className="absolute right-[14%] top-[52%] hidden h-24 w-24 -translate-y-1/2 object-contain lg:block xl:h-28 xl:w-28"
      />
    </div>
  )
}
