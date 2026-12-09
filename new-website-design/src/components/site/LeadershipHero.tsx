import type { CSSProperties } from 'react'
import { LEADERSHIP_SESSION } from '../../data/leadership'

/* ---------------------------------------------------------------------------
   Leadership hero.

   White page, oversized heading, and one wide group photograph held in a
   restrained rectangle. The photograph arrives through an opening clip, the
   heading and its note rise in sequence, and a small set of contour lines is
   drawn around the frame. Nothing keeps moving afterwards.

   The photograph is a sample image. The caption says so, so no reader can take
   the people in it for club members.
   --------------------------------------------------------------------------- */

const PHOTO_BASE = '/images/leadership/sample-group-team'

const delay = (ms: number) => ({ '--lead-delay': `${ms}ms` }) as CSSProperties

export function LeadershipHero() {
  return (
    <section aria-labelledby="leadership-hero-title" className="relative isolate overflow-hidden bg-surface">
      <div className="container-editorial pt-8 lg:pt-12">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,25rem)] lg:items-end lg:gap-16">
          <h1
            id="leadership-hero-title"
            className="lead-rise text-display-xl text-ink-950 lg:text-[clamp(3rem,5.6vw,5rem)] lg:leading-[0.94]"
          >
            The people who <span className="text-brand-700">guide</span> the club.
          </h1>

          <div className="lead-rise min-w-0 lg:pb-2" style={delay(120)}>
            <p className="max-w-[42ch] text-[0.9375rem] leading-7 text-ink-600 sm:text-[1rem] sm:leading-8">
              Elected students who direct KIUT Digital Club, support its teams and represent its members.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2">
              <p className="font-mono text-[0.625rem] uppercase tracking-[0.16em] text-ink-500">
                Academic year {LEADERSHIP_SESSION}
              </p>
              <a
                href="#executive-committee"
                className="group inline-flex items-center gap-2 text-[0.8125rem] font-semibold text-ink-900 underline decoration-line decoration-1 underline-offset-4 transition-colors hover:text-brand-800"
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
      </div>

      <figure className="container-editorial mt-8 pb-12 sm:pb-14 lg:mt-11 lg:pb-20">
        <div className="relative">
          {/* Linework in the space above the frame: two shallow contours and one
              node, drawn once as the photograph opens. Never over the image. */}
          <svg
            aria-hidden
            viewBox="0 0 1240 44"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-x-0 -top-[46px] hidden h-[44px] w-full lg:block"
            fill="none"
          >
            <path
              d="M0 34 C 230 12 470 30 700 26 C 900 23 1080 10 1204 16"
              stroke="rgb(var(--brand-600) / 0.5)"
              strokeWidth="1.2"
              strokeLinecap="round"
              className="lead-draw"
              style={delay(620)}
            />
            <path
              d="M0 42 C 260 24 500 40 740 36 C 940 33 1110 22 1216 28"
              stroke="rgb(var(--brand-blue) / 0.32)"
              strokeWidth="1"
              strokeLinecap="round"
              className="lead-draw"
              style={delay(760)}
            />
            <circle cx="1204" cy="16" r="4" fill="rgb(var(--brand-600))" className="lead-node" style={delay(1180)} />
            <circle
              cx="1204"
              cy="16"
              r="10"
              fill="none"
              stroke="rgb(var(--brand-600) / 0.4)"
              className="lead-node"
              style={delay(1240)}
            />
          </svg>

          <div className="lead-hero-mask relative aspect-[16/10] w-full overflow-hidden rounded-sm bg-ink-100 sm:aspect-[16/9]">
            <img
              src={`${PHOTO_BASE}-1392.jpg`}
              srcSet={`${PHOTO_BASE}-800.jpg 800w, ${PHOTO_BASE}-1392.jpg 1392w`}
              sizes="(min-width: 1260px) 1200px, 100vw"
              alt="A group of university students standing together in a campus courtyard"
              loading="eager"
              decoding="async"
              width={1392}
              height={752}
              className="lead-photo h-full w-full object-cover object-[50%_58%]"
            />
          </div>
        </div>

        <figcaption className="mt-3 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 text-[0.625rem] leading-5 text-ink-400">
          <span>Sample group photograph. The people shown are not club members.</span>
          <span className="font-mono uppercase tracking-[0.14em]">KIUT Digital Club · {LEADERSHIP_SESSION}</span>
        </figcaption>
      </figure>
    </section>
  )
}
