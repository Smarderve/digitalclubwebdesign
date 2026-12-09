import type { CSSProperties } from 'react'
import { useEffect, useRef } from 'react'
import { LEADERSHIP_SESSION } from '../../data/leadership'

/* ---------------------------------------------------------------------------
   Leadership hero.

   A full-bleed group photograph, graded into the two club colours instead of
   carrying a flat dark filter. The frame is not a rectangle: an SVG clip lifts
   the lower-right corner of the photograph, so the page surface flows into the
   image as one long curve, and the    linework runs off the frame at the same moment.

   Every animated layer settles into a fixed final state. With reduced motion
   the finished composition is shown at once (see index.css).
   --------------------------------------------------------------------------- */

const PHOTO_BASE = '/images/club/devfest-team'

const delay = (ms: number) => ({ '--lead-delay': `${ms}ms` }) as CSSProperties

export function LeadershipHero() {
  const frameRef = useRef<HTMLDivElement>(null)

  /* Controlled parallax: the photograph drifts up to 48px as the hero leaves
     the viewport. Frame-rate matched, passive, and skipped when the visitor
     asks for reduced motion. */
  useEffect(() => {
    const frame = frameRef.current
    if (!frame) return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return

    let frameId = 0
    const paint = () => {
      frameId = 0
      const rect = frame.getBoundingClientRect()
      const progress = Math.min(Math.max(-rect.top / (rect.height || 1), 0), 1)
      frame.style.setProperty('--lead-parallax', `${(progress * 48).toFixed(2)}px`)
    }
    const request = () => {
      if (!frameId) frameId = window.requestAnimationFrame(paint)
    }

    paint()
    window.addEventListener('scroll', request, { passive: true })
    window.addEventListener('resize', request)
    return () => {
      window.removeEventListener('scroll', request)
      window.removeEventListener('resize', request)
      if (frameId) window.cancelAnimationFrame(frameId)
    }
  }, [])

  return (
    <section aria-labelledby="leadership-hero-title" className="relative isolate bg-[#061F16] lg:bg-surface">
      {/* One designed edge: the photograph holds the frame until a shallow curve
          lifts its lower-right corner, revealing the page surface beneath. */}
      <svg aria-hidden className="absolute h-0 w-0" focusable="false">
        <defs>
          <clipPath id="leadership-frame-cut" clipPathUnits="objectBoundingBox">
            <path d="M0,0 L1,0 L1,0.845 C0.86,0.90 0.745,0.955 0.62,0.955 C0.42,0.955 0.20,0.985 0,1 L0,0 Z" />
          </clipPath>
        </defs>
      </svg>

      <div
        ref={frameRef}
        className="relative flex flex-col justify-end overflow-hidden pb-14 sm:pb-16 lg:min-h-[calc(100svh-4.25rem)] lg:pb-32 lg:pt-36"
      >
        {/* A 2px brand-green seam runs along the cut, so the edge reads as a drawn
            line rather than a place where the photograph simply stops. */}
        <div
          aria-hidden
          className="lead-frame absolute -inset-[2px] hidden h-[80vw] bg-[#06AC6A] sm:h-[56vw] lg:inset-0 lg:block lg:h-full"
        />

        {/* Photography and its grade, cut by the same edge. Phones and tablets
            give the group a wide plate at the top instead of a tall crop. */}
        <div
          aria-hidden
          className="lead-frame absolute inset-x-0 top-0 h-[80vw] sm:h-[56vw] lg:inset-0 lg:h-full"
        >
          <div className="lead-parallax absolute inset-0">
            <img
              src={`${PHOTO_BASE}-1600.jpg`}
              srcSet={`${PHOTO_BASE}-800.jpg 800w, ${PHOTO_BASE}-1600.jpg 1600w`}
              sizes="100vw"
              alt=""
              loading="eager"
              decoding="sync"
              className="lead-media-in h-full w-full object-cover object-[52%_44%] brightness-[0.9] contrast-[1.06] saturate-[0.72] lg:object-[50%_42%]"
            />
            {/* Two-colour grade: green at the left, club blue at the right. */}
            <div className="absolute inset-0 bg-[linear-gradient(108deg,#072A1D_0%,#0B5137_26%,#06AC6A_58%,#13A9E3_104%)] opacity-[0.32] mix-blend-color" />
            {/* Depth: shade the lower band, keep every face readable. */}
            <div className="absolute inset-0 bg-[linear-gradient(to_top,rgba(4,26,19,0.96)_0%,rgba(4,26,19,0.8)_26%,rgba(4,26,19,0.3)_52%,rgba(4,26,19,0.02)_74%,rgba(4,26,19,0.34)_100%)]" />
            <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(4,26,19,0.72)_0%,rgba(4,26,19,0.32)_32%,rgba(4,26,19,0)_58%)]" />
          </div>
        </div>

        {/* Artwork: one set of contour lines, and a connected structure that
            speaks to a committee rather than to a network diagram. */}
        <svg
          aria-hidden
          viewBox="0 0 1200 760"
          preserveAspectRatio="xMidYMid slice"
          className="absolute inset-x-0 top-0 h-[80vw] w-full sm:h-[56vw] lg:inset-0 lg:h-full"
          fill="none"
        >
          <path d="M520 -90 A 660 660 0 0 1 1250 470" stroke="#13A9E3" strokeOpacity="0.4" strokeWidth="1.1" />
          <path d="M650 -90 A 800 800 0 0 1 1250 640" stroke="#13A9E3" strokeOpacity="0.18" strokeWidth="1" />

          <path
            d="M-40 340 C 180 300 336 250 566 282 C 762 310 878 386 1124 350"
            stroke="#3ED89B"
            strokeOpacity="0.85"
            strokeWidth="1.6"
            strokeLinecap="round"
            className="lead-draw"
            style={delay(320)}
          />
          <path
            d="M-40 500 C 220 442 424 388 646 414 C 842 438 986 512 1240 466"
            stroke="#3ED89B"
            strokeOpacity="0.45"
            strokeWidth="1.3"
            strokeLinecap="round"
            className="lead-draw"
            style={delay(460)}
          />
          <path
            d="M-60 690 C 244 616 474 582 702 622 C 902 658 1042 712 1240 674"
            stroke="#8FD6F6"
            strokeOpacity="0.38"
            strokeWidth="1.2"
            strokeLinecap="round"
            className="lead-draw"
            style={delay(600)}
          />

          {/* A small connected structure over the open ground on the right. */}
          <g className="hidden lg:block">
            <g stroke="#8FD6F6" strokeOpacity="0.5" strokeWidth="1" className="lead-draw" style={delay(900)}>
              <path d="M812 570 L930 498 L1054 558 L972 654 L812 570" strokeLinejoin="round" />
              <path d="M930 498 L930 452" strokeOpacity="0.45" />
              <path d="M1054 558 L1104 588" strokeOpacity="0.45" />
            </g>
            {[
              [812, 570, 840],
              [930, 498, 960],
              [1054, 558, 1020],
              [972, 654, 1080],
            ].map(([cx, cy, start]) => (
              <circle
                key={`${cx}-${cy}`}
                cx={cx}
                cy={cy}
                r="3.6"
                fill="#BFE9FF"
                className="lead-node"
                style={delay(start)}
              />
            ))}
            <circle
              cx="930"
              cy="452"
              r="3"
              fill="none"
              stroke="#BFE9FF"
              strokeOpacity="0.7"
              className="lead-node"
              style={delay(1140)}
            />
          </g>
        </svg>

        {/* On phones and tablets the photograph is a wide plate in normal flow,
            so the composition is rebuilt instead of squeezed. */}
        <div aria-hidden className="h-[80vw] sm:h-[56vw] lg:hidden" />

        <div className="container-editorial relative z-10 pt-10 lg:pt-0">
          <h1
            id="leadership-hero-title"
            className="max-w-[16ch] text-white [text-wrap:balance] text-display-lg sm:text-display-xl lg:text-[clamp(3.2rem,7.4vw,7.25rem)] lg:leading-[0.92] lg:tracking-[-0.045em]"
          >
            <span className="lead-rise block" style={delay(160)}>
              The people who
            </span>
            <span className="lead-rise block" style={delay(300)}>
              <span className="text-[#3ED89B]">guide</span> the club.
            </span>
          </h1>

          <div
            className="lead-rise mt-8 flex flex-col gap-6 border-t border-white/20 pt-5 sm:mt-10 lg:flex-row lg:items-end lg:justify-between lg:gap-10"
            style={delay(520)}
          >
            <p className="max-w-[44ch] text-[0.9375rem] leading-7 text-white/80 sm:text-[1.0625rem] sm:leading-8">
              Elected students who direct KIUT Digital Club, support its teams and represent its members.
            </p>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 lg:justify-end">
              <p className="font-mono text-[0.625rem] uppercase tracking-[0.18em] text-white/55">
                Academic year {LEADERSHIP_SESSION}
              </p>
              <a
                href="#executive-committee"
                className="group inline-flex items-center gap-2 text-[0.8125rem] font-semibold text-white"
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

        <p className="absolute bottom-4 left-5 z-10 font-mono text-[0.5625rem] uppercase tracking-[0.14em] text-white/45 sm:left-6 lg:left-8">
          Club archive · DevFest Dar es Salaam
        </p>
      </div>
    </section>
  )
}
