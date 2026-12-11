import type { CSSProperties } from 'react'
import { useSvgMotion } from '../../lib/svgMotion'

/* ---------------------------------------------------------------------------
   Leadership hero.

   One full-bleed club photograph. A green field rises from the lower left on
   one drawn edge; three blue contour lines follow above and below it, and two
   concentric blue arcs turn through the right of the frame. The headline and
   one short paragraph sit on the green field, so no face is covered.

   Scroll drives the edge, the contours and the arcs; a travelling dash and a
   slow turning arc keep the composition alive while it is on screen. Colour
   comes only from KIUT Green, Digital Club Blue and white.
   --------------------------------------------------------------------------- */

const PHOTO_BASE = '/images/club/devfest-group-wide'

/** One delay, in milliseconds, for the entrance sequence. */
const delay = (ms: number) => ({ '--lead-delay': `${ms}ms` }) as CSSProperties

/* The field edge. The fill, the contours and the exit line follow it. */
const EDGE = 'M0 150 C 300 140 640 158 940 196 C 1140 220 1300 226 1440 222'
/* Contours sit inside the field, below the edge, so no line crosses a face. */
const CONTOUR_1 = 'M0 202 C 300 192 640 210 940 248 C 1140 272 1300 278 1440 274'
const CONTOUR_2 = 'M0 254 C 300 244 640 262 940 300 C 1140 324 1300 330 1440 326'

/** The line leaves the field here and is continued by the section below. */
const EXIT_X = 1408

export function LeadershipHero() {
  const svgMotion = useSvgMotion<SVGSVGElement>()

  return (
    <section
      aria-labelledby="leadership-hero-title"
      className="lead-hero relative isolate flex flex-col overflow-hidden lg:min-h-[44rem]"
    >
      {/* Photograph: the whole hero on wide screens, a band above the type below. */}
      <div className="lead-hero-media relative aspect-[3/2] w-full overflow-hidden lg:absolute lg:inset-0 lg:aspect-auto lg:h-full">
        <img
          src={`${PHOTO_BASE}-1600.jpg`}
          srcSet={`${PHOTO_BASE}-800.jpg 800w, ${PHOTO_BASE}-1600.jpg 1600w`}
          sizes="100vw"
          alt="KIUT Digital Club members together at the DevFest gathering in Dar es Salaam"
          loading="eager"
          fetchPriority="high"
          decoding="async"
          width={1600}
          height={1066}
          className="lead-hero-img h-full w-full object-cover object-[50%_32%]"
        />
      </div>

      {/* Wide screens: the green field, the blue contours, the turning arcs and
          the line that leaves for the next section. */}
      <svg
        ref={svgMotion}
        aria-hidden
        viewBox="0 0 1440 520"
        preserveAspectRatio="none"
        fill="none"
        className="motion pointer-events-none absolute inset-x-0 bottom-0 hidden h-[30rem] w-full lg:block"
      >
        <defs>
          <clipPath id="lead-field-fill">
            <path d={`${EDGE} L1440 520 L0 520 Z`} />
          </clipPath>
        </defs>

        <path d={`${EDGE} L1440 520 L0 520 Z`} fill="rgb(var(--brand-green))" />

        {/* A blue disc in the lower right of the field carries the second brand
            colour at full strength, clear of every face. */}
        <circle cx="1390" cy="300" r="118" fill="rgb(var(--brand-blue))" />

        {/* Contours inside the field, parallel to its edge: one draws with the
            scroll, one travels, one holds. */}
        <path
          d={CONTOUR_1}
          stroke="rgb(var(--brand-blue))"
          strokeOpacity="0.95"
          strokeWidth="2"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          pathLength={1}
          data-draw
        />
        <path
          d={CONTOUR_2}
          stroke="rgb(var(--brand-blue))"
          strokeOpacity="0.8"
          strokeWidth="2"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          pathLength={1}
          data-draw
        />
        <path
          d={CONTOUR_2}
          stroke="rgb(255 255 255)"
          strokeOpacity="0.95"
          strokeWidth="2"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          pathLength={1}
          data-flow
          style={{ animationDuration: '19s' }}
        />
        <path
          d={EDGE}
          stroke="rgb(255 255 255)"
          strokeOpacity="0.95"
          strokeWidth="2"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          pathLength={1}
          data-draw
        />
        <path
          d={EDGE}
          stroke="rgb(var(--brand-blue))"
          strokeOpacity="0.95"
          strokeWidth="3"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          pathLength={1}
          data-flow
          style={{ animationDuration: '24s' }}
        />

        {/* Two concentric arcs turning through the right of the frame. */}
        <g className="motion-spin" style={{ animationDuration: '72s' }}>
          <circle
            cx="1390"
            cy="300"
            r="92"
            stroke="rgb(255 255 255)"
            strokeOpacity="0.9"
            strokeWidth="2.5"
            strokeDasharray="18 14"
            fill="none"
          />
        </g>
        <g className="motion-spin motion-spin-reverse" style={{ animationDuration: '48s' }}>
          <circle
            cx="1390"
            cy="300"
            r="58"
            stroke="rgb(255 255 255)"
            strokeOpacity="0.75"
            strokeWidth="2"
            strokeDasharray="6 12"
            fill="none"
          />
        </g>
        <circle cx="1390" cy="300" r="7" fill="rgb(255 255 255)" />

        {/* The line leaves the field here and is picked up by the section below. */}
        <path
          d={`M${EXIT_X} 222 L${EXIT_X} 520`}
          stroke="rgb(255 255 255)"
          strokeOpacity="0.9"
          strokeWidth="2"
          vectorEffect="non-scaling-stroke"
          pathLength={1}
          data-draw
        />
      </svg>

      {/* The type field. It rests on the field; below the large breakpoint it
          sits under the photograph, opened by the same cut. */}
      <div className="relative mt-auto bg-[rgb(var(--brand-green))] pb-10 pt-8 sm:pb-12 lg:absolute lg:inset-x-0 lg:bottom-0 lg:mt-0 lg:bg-transparent lg:pb-14 lg:pt-0">
        <svg
          aria-hidden
          viewBox="0 0 390 80"
          preserveAspectRatio="none"
          fill="none"
          className="motion absolute inset-x-0 bottom-full h-[5rem] w-full lg:hidden"
        >
          <path d="M0 52 C 130 54 260 40 390 26 L390 80 L0 80 Z" fill="rgb(var(--brand-green))" />
          <path
            d="M0 42 C 130 44 260 30 390 16"
            stroke="rgb(var(--brand-blue))"
            strokeOpacity="0.9"
            strokeWidth="2"
            vectorEffect="non-scaling-stroke"
            pathLength={1}
            data-draw
          />
          <path
            d="M0 20 C 130 22 260 8 390 -6"
            stroke="rgb(var(--brand-blue))"
            strokeOpacity="0.9"
            strokeWidth="2"
            vectorEffect="non-scaling-stroke"
            pathLength={1}
            data-flow
            style={{ animationDuration: '17s' }}
          />
        </svg>

        <div className="container-editorial">
          <div className="grid gap-5 lg:grid-cols-12 lg:items-end lg:gap-x-10">
            <h1
              id="leadership-hero-title"
              className="lead-rise text-[clamp(1.9rem,4vw,3.5rem)] font-semibold leading-[1.06] tracking-[-0.03em] text-white lg:col-span-7"
              style={delay(180)}
            >
              The people who guide the club.
            </h1>

            <p
              className="lead-rise max-w-[46ch] text-[0.9375rem] leading-7 text-white lg:col-span-4 lg:col-start-9 lg:pb-1.5"
              style={delay(320)}
            >
              Elected students who direct KIUT Digital Club, support its teams and represent its members.
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
