import type { CSSProperties } from 'react'
import { useSvgMotion } from '../../lib/svgMotion'

/* ---------------------------------------------------------------------------
   Leadership hero.

   One full-bleed club photograph. A single dark ground rises from the lower
   left along one drawn curve; the headline and one short paragraph sit in it,
   so no face is covered. A vertical hairline leaves the ground at the right and
   is picked up by the Executive Committee section below.

   The photograph is a genuine club photograph from a DevFest gathering.
   --------------------------------------------------------------------------- */

const PHOTO_BASE = '/images/club/devfest-group-wide'

/** One delay, in milliseconds, for the entrance sequence. */
const delay = (ms: number) => ({ '--lead-delay': `${ms}ms` }) as CSSProperties

/* The ground edge. The fill, the drawn hairline and the exit line follow it. */
const EDGE = 'M0 96 C 320 104 680 122 960 128 C 1160 132 1300 130 1440 126'

/** The line leaves the ground here and is continued by the section below. */
const EXIT_X = 1408

export function LeadershipHero() {
  /* Same viewport control as every other ornament: the travelling dash stops
     once the hero leaves the screen. The mobile band carries its own SVG, so it
     needs its own controller. */
  const heroMotion = useSvgMotion<SVGSVGElement>()
  const mobileHeroMotion = useSvgMotion<SVGSVGElement>()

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
        <div aria-hidden className="lead-hero-scrim absolute inset-0" />
      </div>

      {/* Wide screens: the ground, its drawn edge, and the line that leaves. */}
      <svg
        ref={heroMotion}
        aria-hidden
        viewBox="0 0 1440 352"
        preserveAspectRatio="none"
        fill="none"
        className="motion pointer-events-none absolute inset-x-0 bottom-0 hidden h-[22rem] w-full lg:block"
      >
        <path d={`${EDGE} L1440 352 L0 352 Z`} fill="rgb(var(--lead-ground))" />

        <path
          d={EDGE}
          stroke="rgb(var(--brand-green) / 0.6)"
          strokeWidth="1.25"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          className="lead-draw"
          style={delay(420)}
        />

        {/* The draw reveals the cut once; this dash keeps it alive. */}
        <path
          d={EDGE}
          stroke="rgb(var(--brand-green) / 0.5)"
          strokeWidth="1"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          pathLength={1}
          data-flow
          style={{ animationDuration: '22s' }}
        />

        <path
          d={`M${EXIT_X} 126 L${EXIT_X} 352`}
          stroke="rgb(var(--brand-green) / 0.4)"
          strokeWidth="1"
          vectorEffect="non-scaling-stroke"
          className="lead-draw"
          style={delay(900)}
        />
        <circle
          cx={EXIT_X}
          cy="126"
          r="3"
          fill="rgb(var(--brand-green))"
          className="lead-node"
          style={delay(1000)}
        />
      </svg>

      {/* The type field. It rests on the ground; below the large breakpoint it
          sits under the photograph, opened by the same cut. */}
      <div className="relative mt-auto bg-[rgb(var(--lead-ground))] pb-10 pt-8 sm:pb-12 lg:absolute lg:inset-x-0 lg:bottom-0 lg:mt-0 lg:bg-transparent lg:pb-14 lg:pt-0">
        <svg
          ref={mobileHeroMotion}
          aria-hidden
          viewBox="0 0 390 80"
          preserveAspectRatio="none"
          fill="none"
          className="motion absolute inset-x-0 bottom-full h-[5rem] w-full lg:hidden"
        >
          <path d="M0 46 C 130 48 260 36 390 24 L390 80 L0 80 Z" fill="rgb(var(--lead-ground))" />
          <path
            d="M0 36 C 130 38 260 26 390 14"
            stroke="rgb(var(--brand-green) / 0.55)"
            strokeWidth="1"
            vectorEffect="non-scaling-stroke"
            className="lead-draw"
            style={delay(320)}
          />
          <path
            d="M0 36 C 130 38 260 26 390 14"
            stroke="rgb(var(--brand-green) / 0.5)"
            strokeWidth="1"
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
              The people who <span className="text-[rgb(var(--brand-green))]">guide</span> the club.
            </h1>

            <p
              className="lead-rise max-w-[46ch] text-[0.9375rem] leading-7 text-white/75 lg:col-span-4 lg:col-start-9 lg:pb-1.5"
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
