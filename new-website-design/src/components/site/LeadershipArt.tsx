import { useSvgMotion } from '../../lib/svgMotion'

/* ---------------------------------------------------------------------------
   Leadership page compositions.

   These are designed SVG fields, not divider lines. Each one is a small
   composition of layered filled shapes, clipped contour groups and drawn
   paths. They sit behind content that keeps its own neutral surface, so the
   portraits and the neutral type stay readable in both day and night mode.

   Motion uses the shared controller: `data-draw` paths follow scroll progress
   and `data-flow` carries one travelling dash. Reduced motion shows the
   finished state.
   --------------------------------------------------------------------------- */

const GREEN = 'rgb(var(--brand-green))'
const BLUE = 'rgb(var(--brand-blue))'

/**
 * Executive Committee: a layered field at the section shoulders. A green
 * shoulder at the top right carries a clipped contour group; a blue shelf holds
 * the lower right; a green inlet opens the left edge. Portraits sit in the
 * centre, clear of every shape.
 */
export function CommitteeBackdrop() {
  const ref = useSvgMotion<HTMLDivElement>()

  return (
    <div ref={ref} aria-hidden className="motion pointer-events-none absolute inset-0 overflow-hidden">
      <svg
        viewBox="0 0 1440 720"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
        fill="none"
      >
        <defs>
          <clipPath id="lead-exec-clip">
            <path d="M1010 -70 C 1180 30 1310 150 1450 214 L1450 -70 Z" />
          </clipPath>
        </defs>

        {/* Green shoulder, and the contour group it carries. */}
        <path d="M1010 -70 C 1180 30 1310 150 1450 214 L1450 -70 Z" fill={GREEN} fillOpacity="0.17" />
        <g clipPath="url(#lead-exec-clip)" stroke={GREEN} strokeOpacity="0.4" strokeWidth="1.2">
          {[0, 1, 2, 3, 4, 5].map((index) => (
            <path
              key={index}
              d={`M820 ${60 + index * 46} C 1020 ${20 + index * 46} 1240 ${110 + index * 46} 1460 ${150 + index * 46}`}
              pathLength={1}
              data-draw
            />
          ))}
        </g>

        {/* Blue shelf along the lower right. */}
        <path d="M1090 720 C 1150 600 1300 520 1450 512 L1450 720 Z" fill={BLUE} fillOpacity="0.14" />
        <g clipPath="url(#lead-exec-clip)" stroke={BLUE} strokeOpacity="0.25" strokeWidth="1">
          <path d="M980 220 C 1140 260 1300 214 1460 240" pathLength={1} data-draw />
        </g>

        {/* Green inlet at the left edge. */}
        <path d="M-60 100 C 110 96 210 184 248 330 C 286 470 236 590 120 720 L-60 720 Z" fill={GREEN} fillOpacity="0.1" />

        {/* One long blue contour that holds the lower edge of the portraits.
            Large screens only: at tablet and phone widths the crop would carry
            the curve through the portraits instead of around them. */}
        <g className="hidden lg:block">
          <path
            d="M120 720 C 260 566 430 512 620 528 C 810 544 930 612 1010 720"
            stroke={BLUE}
            strokeOpacity="0.55"
            strokeWidth="2"
            strokeLinecap="round"
            pathLength={1}
            data-draw
          />
          <path
            d="M120 720 C 260 566 430 512 620 528 C 810 544 930 612 1010 720"
            stroke={BLUE}
            strokeWidth="2.6"
            strokeLinecap="round"
            pathLength={1}
            data-flow
            style={{ animationDuration: '26s' }}
          />
          <circle cx="620" cy="528" r="5" fill={GREEN} />
        </g>
      </svg>
    </div>
  )
}

/**
 * Operational teams: one field for the whole section, with two large organic
 * silhouettes and a drawn blue arc. Each department then gets its own arch
 * (`TeamArch`), so the groups keep separate identities inside one language.
 */
export function TeamsField() {
  const ref = useSvgMotion<HTMLDivElement>()

  return (
    <div ref={ref} aria-hidden className="motion pointer-events-none absolute inset-0 overflow-hidden">
      <svg
        viewBox="0 0 1440 1600"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
        fill="none"
      >
        <path d="M1450 40 C 1250 120 1180 300 1240 470 C 1300 640 1430 700 1450 706 Z" fill={GREEN} fillOpacity="0.12" />
        <path d="M-40 980 C 140 940 250 1040 292 1180 C 334 1320 288 1480 190 1600 L-40 1600 Z" fill={BLUE} fillOpacity="0.12" />

        {/* The long arc and the contour floor belong to the wide layout. Below
            that width the crop would carry them across team names. */}
        <g className="hidden lg:block">
          <path
            d="M1160 120 C 1320 220 1380 380 1320 540 C 1260 700 1120 780 960 800"
            stroke={GREEN}
            strokeOpacity="0.45"
            strokeWidth="1.8"
            strokeLinecap="round"
            pathLength={1}
            data-draw
          />
          <path
            d="M1160 120 C 1320 220 1380 380 1320 540 C 1260 700 1120 780 960 800"
            stroke={GREEN}
            strokeWidth="2.4"
            strokeLinecap="round"
            pathLength={1}
            data-flow
            style={{ animationDuration: '30s' }}
          />
          <circle cx="960" cy="800" r="5" fill={GREEN} />
          <g stroke={GREEN} strokeOpacity="0.22" strokeWidth="1">
            {[0, 1, 2, 3, 4].map((index) => (
              <path
                key={index}
                d={`M-20 ${1400 + index * 34} C 240 ${1330 + index * 34} 520 ${1470 + index * 34} 780 ${1430 + index * 34}`}
                pathLength={1}
                data-draw
              />
            ))}
          </g>
        </g>
      </svg>
    </div>
  )
}

/**
 * One department arch: a stacked green and blue opening behind the team title,
 * with a clipped contour group inside it. It frames the heading and ends on two
 * nodes, so the composition connects to the portrait grid underneath.
 */
export function TeamArch({ index }: { index: number }) {
  const ref = useSvgMotion<HTMLDivElement>()
  const clip = `lead-team-clip-${index}`
  const arch = 'M60 214 C 60 86 160 24 280 24 C 400 24 500 86 500 214 Z'
  const arc = 'M60 214 C 60 86 160 24 280 24 C 400 24 500 86 500 214'

  return (
    <div
      ref={ref}
      aria-hidden
      className="motion pointer-events-none absolute left-1/2 top-[-2.75rem] w-[330px] -translate-x-1/2 sm:top-[-3.75rem] sm:w-[540px]"
    >
      <svg viewBox="0 0 560 220" className="h-auto w-full" fill="none">
        <defs>
          <clipPath id={clip}>
            <path d={arch} />
          </clipPath>
        </defs>

        <path d={arch} fill={GREEN} fillOpacity="0.1" />
        <path d="M112 214 C 112 114 190 64 280 64 C 370 64 448 114 448 214 Z" fill={BLUE} fillOpacity="0.08" />

        <g clipPath={`url(#${clip})`} stroke={GREEN} strokeOpacity="0.3" strokeWidth="1">
          {[0, 1, 2, 3, 4].map((line) => (
            <path
              key={line}
              d={`M40 ${198 - line * 34} C 170 ${152 - line * 34} 390 ${152 - line * 34} 520 ${198 - line * 34}`}
              pathLength={1}
              data-draw
            />
          ))}
        </g>

        <path d={arc} stroke={GREEN} strokeWidth="1.8" pathLength={1} data-draw />
        <path
          d={arc}
          stroke={BLUE}
          strokeWidth="2.6"
          strokeLinecap="round"
          pathLength={1}
          data-flow
          style={{ animationDuration: '22s' }}
        />
        <circle cx="60" cy="214" r="4" fill={GREEN} />
        <circle cx="500" cy="214" r="4" fill={BLUE} />
      </svg>
    </div>
  )
}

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
