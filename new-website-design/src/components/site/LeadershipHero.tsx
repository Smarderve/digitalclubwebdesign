import type { CSSProperties } from 'react'
import { useSvgMotion } from '../../lib/svgMotion'

/* ---------------------------------------------------------------------------
   Leadership hero.

   The genuine club photograph fills the whole viewport. The headline and one
   sentence sit in a Digital Club Blue panel that rises from the bottom edge
   along a drawn curve, so the type belongs to the photograph instead of sitting
   in a separate band under it. The panel is the page's blue graphic block; a
   KIUT Green line runs the same edge.

   The panel text is dark ink on the brand blue in every theme: the panel is a
   fixed brand surface, so the theme foreground ramp does not apply to it.
   --------------------------------------------------------------------------- */

const PHOTO_BASE = '/images/club/devfest-group-wide'

/** One delay, in milliseconds, for the entrance sequence. */
const delay = (ms: number) => ({ '--lead-delay': `${ms}ms` }) as CSSProperties

const BLUE = 'rgb(var(--brand-blue))'
const GREEN = 'rgb(var(--brand-green))'

/* The panel edge, used by the fill and by the green line above it. */
const EDGE = 'M0 104 C 300 44 640 18 980 30 C 1140 36 1300 56 1440 82'

export function LeadershipHero() {
  /* Scroll progress for the drawn edge, and the pause flag for the loop. */
  const motion = useSvgMotion<SVGSVGElement>()

  return (
    <section
      aria-labelledby="leadership-hero-title"
      className="lead-hero relative isolate flex min-h-[100svh] flex-col justify-end overflow-hidden"
    >
      {/* The photograph fills the hero. No tint, grade or colour overlay. */}
      <div className="absolute inset-0 overflow-hidden">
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
          className="lead-hero-img h-full w-full object-cover object-[50%_38%]"
        />
      </div>

      {/* The type panel. Its curved top edge is the page's main SVG shape. */}
      <div className="relative z-10 mt-auto">
        <svg
          ref={motion}
          aria-hidden
          viewBox="0 0 1440 104"
          preserveAspectRatio="none"
          fill="none"
          className="motion pointer-events-none absolute inset-x-0 bottom-full h-[3.25rem] w-full sm:h-[5rem] lg:h-[6.5rem]"
        >
          <path d={`${EDGE} L1440 104 L0 104 Z`} fill={BLUE} />
          <path
            d={EDGE}
            stroke={GREEN}
            strokeWidth="2"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
            className="lead-draw"
            style={delay(420)}
          />
        </svg>

        <div className="bg-[rgb(var(--brand-blue))] pb-12 pt-8 sm:pb-14 sm:pt-10 lg:pb-16 lg:pt-12">
          <div className="container-editorial">
            <div className="grid gap-5 lg:grid-cols-12 lg:items-end lg:gap-x-10">
              <h1
                id="leadership-hero-title"
                className="lead-rise text-[clamp(2rem,4.6vw,4rem)] font-semibold leading-[1.02] tracking-[-0.035em] text-[rgb(var(--lead-panel-ink))] lg:col-span-7"
                style={delay(180)}
              >
                The people who guide the club.
              </h1>

              <p
                className="lead-rise max-w-[44ch] text-[0.9375rem] leading-7 text-[rgb(var(--lead-panel-ink-soft))] lg:col-span-4 lg:col-start-9 lg:pb-1.5"
                style={delay(320)}
              >
                Elected students who direct KIUT Digital Club, support its teams and represent its members.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
