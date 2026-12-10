import type { CSSProperties } from 'react'
import { LEADERSHIP_SESSION } from '../../data/leadership'

/* ---------------------------------------------------------------------------
   Leadership hero.

   One full-bleed group photograph. Over it, a drawn survey: the ground climbs
   from the lower left, cut by a single curve that is traced twice, marked with
   short ticks, and carried out of the hero into the Executive Committee below.

   The headline sits in the ground the curve leaves open, so it never covers a
   face. Each line rises on its own. Everything holds still afterwards.

   Below the large breakpoint the photograph becomes a wide band and the type
   moves under it: the same cut, recomposed rather than shrunk.

   The photograph is a sample image, and the caption says so.
   --------------------------------------------------------------------------- */

const PHOTO_BASE = '/images/leadership/sample-group-team'

/** One delay, in milliseconds, for the entrance sequence. */
const delay = (ms: number) => ({ '--lead-delay': `${ms}ms` }) as CSSProperties

/* The ground edge. The fill, both contours and the ticks all follow this line. */
const EDGE = 'M0 96 C 420 104 760 148 1080 236 C 1210 266 1330 262 1440 268'
const EDGE_INNER = 'M0 74 C 420 82 760 126 1080 214 C 1210 244 1330 240 1440 246'

/** Points sampled on EDGE, used for the ticks that measure the cut. */
const TICKS = [
  { x: 180, y: 102 },
  { x: 470, y: 124 },
  { x: 760, y: 164 },
  { x: 1050, y: 228 },
  { x: 1330, y: 264 },
]

function Masthead({ variant }: { variant: 'photo' | 'ground' }) {
  return (
    <div
      className={
        variant === 'photo'
          ? 'lead-rise hidden items-center justify-between gap-6 border-t border-white/25 pt-3 lg:flex'
          : 'flex items-baseline justify-between gap-4 pb-4 lg:hidden'
      }
      style={delay(60)}
    >
      <span
        className={
          variant === 'photo'
            ? 'font-mono text-[0.625rem] uppercase tracking-[0.2em] text-white/75'
            : 'font-mono text-[0.5625rem] uppercase tracking-[0.12em] text-white/75 sm:text-[0.625rem] sm:tracking-[0.2em]'
        }
      >
        KIUT Digital Club
      </span>
      <span
        className={
          variant === 'photo'
            ? 'font-mono text-[0.625rem] uppercase tracking-[0.2em] text-white/60'
            : 'font-mono text-[0.5625rem] uppercase tracking-[0.12em] text-white/60 sm:text-[0.625rem] sm:tracking-[0.2em]'
        }
      >
        Academic year {LEADERSHIP_SESSION}
      </span>
    </div>
  )
}

export function LeadershipHero() {
  return (
    <section
      aria-labelledby="leadership-hero-title"
      className="lead-hero relative isolate flex flex-col overflow-hidden lg:min-h-[52rem]"
    >
      {/* Photograph: the whole hero on wide screens, a wide band above the type below. */}
      <div className="lead-hero-media relative aspect-[3/2] w-full overflow-hidden sm:aspect-[16/9] lg:absolute lg:inset-0 lg:aspect-auto lg:h-full">
        <img
          src={`${PHOTO_BASE}-1392.jpg`}
          srcSet={`${PHOTO_BASE}-800.jpg 800w, ${PHOTO_BASE}-1392.jpg 1392w`}
          sizes="100vw"
          alt="A group of university students standing together in a campus courtyard"
          loading="eager"
          fetchPriority="high"
          decoding="async"
          width={1392}
          height={752}
          className="lead-hero-img h-full w-full object-cover object-[50%_46%]"
        />
        <div aria-hidden className="lead-hero-scrim absolute inset-0" />
      </div>

      {/* The ground, its two contours, the ticks and the line that leaves for the
          next section. Widescreen only; the band below uses its own cut. */}
      <svg
        aria-hidden
        viewBox="0 0 1440 480"
        preserveAspectRatio="none"
        fill="none"
        className="pointer-events-none absolute inset-x-0 bottom-0 hidden h-[30rem] w-full lg:block"
      >
        <path d={`${EDGE} L1440 480 L0 480 Z`} fill="rgb(var(--lead-ground))" />

        <path
          d={EDGE}
          stroke="rgb(var(--brand-green) / 0.55)"
          strokeWidth="1.25"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          className="lead-draw"
          style={delay(560)}
        />
        <path
          d={EDGE_INNER}
          stroke="rgb(var(--brand-blue) / 0.5)"
          strokeWidth="1"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          className="lead-draw"
          style={delay(700)}
        />

        {TICKS.map((tick, index) => (
          <path
            key={tick.x}
            d={`M${tick.x} ${tick.y - 17} L${tick.x} ${tick.y + 17}`}
            stroke="rgb(var(--brand-green) / 0.34)"
            strokeWidth="1"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
            className="lead-draw"
            style={delay(1180 + index * 90)}
          />
        ))}

        <circle cx="470" cy="124" r="3" fill="rgb(var(--brand-green))" className="lead-node" style={delay(1260)} />
        <circle
          cx="470"
          cy="124"
          r="9"
          fill="none"
          stroke="rgb(var(--brand-green) / 0.35)"
          vectorEffect="non-scaling-stroke"
          className="lead-node"
          style={delay(1340)}
        />
        <circle cx="1050" cy="228" r="3" fill="rgb(var(--brand-green))" className="lead-node" style={delay(1420)} />
        <circle
          cx="1050"
          cy="228"
          r="9"
          fill="none"
          stroke="rgb(var(--brand-green) / 0.35)"
          vectorEffect="non-scaling-stroke"
          className="lead-node"
          style={delay(1500)}
        />

        {/* Leaves the hero at the lower right, and is picked up by the section below. */}
        <path
          d="M1386 266 C 1396 336 1392 414 1400 480"
          stroke="rgb(var(--brand-green) / 0.45)"
          strokeWidth="1"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          className="lead-draw"
          style={delay(900)}
        />
      </svg>

      <div className="relative z-10 flex flex-1 flex-col">
        <div className="container-editorial pt-6 lg:pt-9">
          <Masthead variant="photo" />
        </div>

        {/* The type field. On wide screens it rests on the ground; below it sits
            under the photograph, opened by the same cut. */}
        <div className="lead-hero-field relative mt-auto bg-[rgb(var(--lead-ground))] pb-8 lg:absolute lg:inset-x-0 lg:bottom-0 lg:mt-0 lg:bg-transparent lg:pb-9">
          <svg
            aria-hidden
            viewBox="0 0 390 96"
            preserveAspectRatio="none"
            fill="none"
            className="absolute inset-x-0 bottom-full h-[6rem] w-full lg:hidden"
          >
            <path d="M0 72 C 120 74 260 62 390 44 L390 96 L0 96 Z" fill="rgb(var(--lead-ground))" />
            <path
              d="M0 58 C 120 60 260 48 390 30"
              stroke="rgb(var(--brand-green) / 0.5)"
              strokeWidth="1"
              vectorEffect="non-scaling-stroke"
              className="lead-draw"
              style={delay(360)}
            />
            <path
              d="M0 45 C 120 47 260 35 390 17"
              stroke="rgb(var(--brand-blue) / 0.4)"
              strokeWidth="1"
              vectorEffect="non-scaling-stroke"
              className="lead-draw"
              style={delay(480)}
            />
            {[
              { x: 84, y: 72 },
              { x: 208, y: 67 },
              { x: 332, y: 52 },
            ].map((tick, index) => (
              <path
                key={tick.x}
                d={`M${tick.x} ${tick.y - 12} L${tick.x} ${tick.y + 12}`}
                stroke="rgb(var(--brand-green) / 0.34)"
                strokeWidth="1"
                vectorEffect="non-scaling-stroke"
                className="lead-draw"
                style={delay(900 + index * 90)}
              />
            ))}
          </svg>

          <div className="container-editorial relative pt-7 lg:pt-0">
            <Masthead variant="ground" />

            <div className="grid gap-7 lg:grid-cols-12 lg:items-end lg:gap-x-10 lg:gap-y-6 lg:pt-[7.5rem] xl:pt-[10.5rem]">
              <h1
                id="leadership-hero-title"
                className="text-display-xl text-white lg:col-span-7 lg:row-start-1 lg:text-[clamp(2.75rem,4.6vw,4rem)] lg:leading-[0.9] xl:text-[clamp(3.25rem,5.2vw,5.25rem)]"
              >
                <span className="lead-rise block" style={delay(220)}>
                  The people
                </span>
                <span className="lead-rise block" style={delay(330)}>
                  who <span className="text-[rgb(var(--brand-green))]">guide</span>
                </span>
                <span className="lead-rise block" style={delay(440)}>
                  the club.
                </span>
              </h1>

              <div className="lg:col-span-7 lg:row-start-2 xl:col-span-5 xl:col-start-8 xl:row-start-1 xl:pb-1">
                <p
                  className="lead-rise max-w-[44ch] text-[0.9375rem] leading-7 text-white/80 sm:text-base sm:leading-8"
                  style={delay(600)}
                >
                  Elected students who direct KIUT Digital Club, support its teams and represent its members.
                </p>
                <div className="lead-rise mt-5" style={delay(690)}>
                  <a
                    href="#executive-committee"
                    className="group inline-flex items-center gap-2 text-[0.8125rem] font-semibold text-white underline decoration-white/35 decoration-1 underline-offset-4 transition-colors hover:decoration-[rgb(var(--brand-green))]"
                  >
                    Executive Committee
                    <svg
                      aria-hidden
                      viewBox="0 0 16 16"
                      className="h-3.5 w-3.5 transition-transform duration-300 ease-smooth group-hover:translate-y-0.5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                    >
                      <path d="M8 3v10M4 9l4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </a>
                </div>
              </div>
            </div>

            <p
              className="lead-rise mt-7 border-t border-white/10 pt-3 text-[0.625rem] leading-5 text-white/60 lg:mt-6"
              style={delay(760)}
            >
              Sample group photograph. The people shown are not club members.
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
