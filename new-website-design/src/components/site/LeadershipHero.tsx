import { FlowRule } from './ornaments'

/* ---------------------------------------------------------------------------
   Leadership hero.

   An editorial split: one genuine club photograph on one side, the headline
   and its supporting sentence on the other. The photograph keeps its own
   colour and is never covered. One drawn green rule gives the text block its
   base and carries a slow travelling dash; that is the only decoration.
   --------------------------------------------------------------------------- */

const PHOTO_BASE = '/images/club/devfest-crowd'

export function LeadershipHero() {
  return (
    <section aria-labelledby="leadership-hero-title" className="border-b border-line bg-surface">
      <div className="grid lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.18fr)]">
        {/* Type block. Below the large breakpoint it follows the photograph. */}
        <div className="order-2 flex flex-col justify-center px-4 py-12 sm:px-6 lg:order-1 lg:py-16 lg:pl-[max(1.5rem,calc((100vw-80rem)/2))] lg:pr-12 xl:pr-16">
          <h1
            id="leadership-hero-title"
            className="max-w-[18ch] text-[clamp(2rem,3.1vw,3rem)] font-semibold leading-[1.08] tracking-[-0.025em] text-ink-950"
          >
            The people who guide the club.
          </h1>
          <p className="mt-5 max-w-[42ch] text-[0.9375rem] leading-7 text-ink-600">
            Elected students who direct KIUT Digital Club, support its teams and represent its members.
          </p>
          <div className="relative mt-9 h-px w-40 bg-line">
            <FlowRule className="inset-0 h-full w-full" speed={17} />
          </div>
        </div>

        {/* Photograph: the whole frame on wide screens, a band above the type
            on narrow screens. No overlay, no grade. */}
        <div className="relative order-1 aspect-[4/3] w-full overflow-hidden bg-surface-2 sm:aspect-[16/10] lg:order-2 lg:aspect-auto lg:h-full lg:min-h-[34rem]">
          <img
            src={`${PHOTO_BASE}-1600.jpg`}
            sizes="(min-width: 1024px) 60vw, 100vw"
            alt="KIUT Digital Club members and guests together at the DevFest Dar es Salaam gathering"
            loading="eager"
            fetchPriority="high"
            decoding="async"
            width={1600}
            height={1333}
            className="lead-hero-img h-full w-full object-cover object-[50%_35%]"
          />
        </div>
      </div>
    </section>
  )
}
