import { useSvgMotion } from '../../lib/svgMotion'

/* ---------------------------------------------------------------------------
   Leadership hero.

   The club photograph starts at the very top of the page, so the floating
   navbar sits over it. The type sits on a white shelf that rises out of the
   photograph along one drawn curve: a KIUT Green edge that draws with scroll
   and a Digital Club Blue contour that follows it. Nothing is placed on a face,
   and the photograph keeps its own colour.
   --------------------------------------------------------------------------- */

const PHOTO_BASE = '/images/club/devfest-crowd'

/* The shelf edge: shallow on the left, rising through the right of the frame. */
const SHELF = 'M0 120V78C220 46 430 96 660 92C890 88 1010 34 1200 40C1300 43 1380 56 1440 66V120Z'
const SHELF_EDGE = 'M0 78C220 46 430 96 660 92C890 88 1010 34 1200 40C1300 43 1380 56 1440 66'

export function LeadershipHero() {
  const motion = useSvgMotion<SVGSVGElement>()

  return (
    <section aria-labelledby="leadership-hero-title" className="relative isolate bg-surface">
      {/* Photograph from the top of the composition. */}
      <div className="relative h-[clamp(24rem,68vh,40rem)] w-full overflow-hidden">
        <img
          src={`${PHOTO_BASE}-1600.jpg`}
          sizes="100vw"
          alt="KIUT Digital Club members and guests together at the DevFest Dar es Salaam gathering"
          loading="eager"
          fetchPriority="high"
          decoding="async"
          width={1600}
          height={1333}
          className="lead-hero-img h-full w-full object-cover object-[50%_34%]"
        />
      </div>

      {/* White shelf: the transition from photograph to type. */}
      <div className="relative -mt-[46px] sm:-mt-[60px]">
        <svg
          ref={motion}
          aria-hidden
          viewBox="0 0 1440 120"
          preserveAspectRatio="none"
          fill="none"
          className="motion absolute inset-x-0 top-0 h-[64px] w-full"
        >
          <path d={SHELF} fill="rgb(var(--surface))" />
          <path
            d={SHELF_EDGE}
            stroke="rgb(var(--brand-green))"
            strokeOpacity="0.85"
            strokeWidth="1.5"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
            pathLength={1}
            data-draw
          />
          <path
            d={SHELF_EDGE}
            stroke="rgb(var(--brand-blue))"
            strokeOpacity="0.9"
            strokeWidth="1.5"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
            pathLength={1}
            data-flow
            style={{ animationDuration: '23s' }}
          />
        </svg>

        <div className="relative bg-surface pb-14 pt-[68px] sm:pb-16 sm:pt-[84px] lg:pb-20 lg:pt-24">
          <div className="container-editorial">
            <div className="grid gap-6 lg:grid-cols-12 lg:items-end lg:gap-x-12">
              <h1
                id="leadership-hero-title"
                className="max-w-[19ch] text-[clamp(2rem,3.6vw,3.25rem)] font-semibold leading-[1.05] tracking-[-0.03em] text-ink-950 lg:col-span-7"
              >
                The people who guide the club.
              </h1>
              <p className="max-w-[44ch] text-[0.9375rem] leading-7 text-ink-600 lg:col-span-4 lg:col-start-9 lg:pb-1.5">
                Elected students who direct KIUT Digital Club, support its teams and represent its members.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
