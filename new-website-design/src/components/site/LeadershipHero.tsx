import type { CSSProperties } from 'react'
import { useSvgMotion } from '../../lib/svgMotion'
import { LeadershipHeroArt, MobileHeroArt } from './heroArt'

/* ---------------------------------------------------------------------------
   Leadership hero.

   The genuine club photograph fills the whole viewport. A Digital Club Blue
   shelf holds the headline and one sentence at the bottom edge. Its top edge is
   one long, asymmetric ridge: higher on the left where the headline starts, and
   lower on the right so more of the photograph stays open. A second blue line,
   one step above the ridge, and a green line on the ridge give the shelf a
   layered edge instead of a flat band. A green node marks the crest.

   The panel text is dark ink on the brand blue in every theme: the panel is a
   fixed brand surface, so the theme foreground ramp does not apply to it.
   --------------------------------------------------------------------------- */

const PHOTO_BASE = '/images/club/devfest-group-wide'

/** One delay, in milliseconds, for the entrance sequence. */
const delay = (ms: number) => ({ '--lead-delay': `${ms}ms` }) as CSSProperties

const BLUE = 'rgb(var(--brand-blue))'
const BLUE_DEEP = 'rgb(var(--brand-blue-hover))'
const GREEN = 'rgb(var(--brand-green))'

const VIEW_W = 1440
const VIEW_H = 96

/* The shelf edge. It stands tall at the left, where the headline starts, and
   settles into the shelf top about two thirds across, so the right side of the
   photograph stays open. */
const EDGE = 'M0 18 C 280 24 540 58 780 86 C 840 92 900 96 960 96 L1440 96'

/* A second shelf one step above and behind, in the deeper brand blue. It fades
   into the main edge before the open right side. */
const ECHO = 'M0 0 C 280 6 540 40 780 68 C 840 74 900 78 960 78'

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

      {/* Line art sits over the photograph, clear of faces and the shelf. */}
      <LeadershipHeroArt className="z-0 hidden lg:block" />
      <MobileHeroArt page="leadership" />

      {/* The type shelf. Its layered ridge is the page's main SVG shape. */}
      <div className="relative z-10 mt-auto">
        <svg
          ref={motion}
          aria-hidden
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          preserveAspectRatio="none"
          fill="none"
          className="motion pointer-events-none absolute inset-x-0 bottom-full h-[3.5rem] w-full sm:h-[4.5rem] lg:h-[6rem]"
        >
          <defs>
            <linearGradient id="lead-shelf" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="rgb(19 169 227)" />
              <stop offset="0.5" stopColor="rgb(19 169 227)" />
              <stop offset="1" stopColor="rgb(13 141 190)" />
            </linearGradient>
          </defs>

          {/* Two stacked shelves: the deeper blue rises behind the main one. */}
          <path d={`${ECHO} L960 96 L0 96 Z`} fill={BLUE_DEEP} />
          <path d={`${EDGE} L${VIEW_W} ${VIEW_H} L0 ${VIEW_H} Z`} fill="url(#lead-shelf)" />

          <path
            d={EDGE}
            stroke={GREEN}
            strokeWidth="2"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
            className="lead-draw"
            style={delay(420)}
          />
          <circle cx="780" cy="86" r="3.5" fill={GREEN} className="lead-node" style={delay(760)} />
        </svg>

        <div className="bg-[linear-gradient(105deg,rgb(19_169_227)_0%,rgb(19_169_227)_50%,rgb(13_141_190)_100%)] pb-10 pt-7 sm:pb-12 sm:pt-8 lg:pb-12 lg:pt-9">
          <div className="container-editorial">
            <div className="grid gap-4 lg:grid-cols-12 lg:items-end lg:gap-x-10">
              <h1
                id="leadership-hero-title"
                className="lead-rise text-[clamp(1.75rem,3.5vw,2.9rem)] font-semibold leading-[1.04] tracking-[-0.035em] text-[rgb(var(--lead-panel-ink))] lg:col-span-7"
                style={delay(180)}
              >
                The people who guide the club.
              </h1>

              <p
                className="lead-rise max-w-[46ch] text-[0.875rem] leading-6 text-[rgb(var(--lead-panel-ink-soft))] sm:text-[0.9375rem] sm:leading-7 lg:col-span-4 lg:col-start-9 lg:pb-1"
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
