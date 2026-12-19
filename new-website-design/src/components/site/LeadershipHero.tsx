import type { CSSProperties } from 'react'
import { useSvgMotion } from '../../lib/svgMotion'

/* ---------------------------------------------------------------------------
   Leadership hero.

   The genuine club photograph fills the viewport. Over it sits one art-directed
   SVG composition built from the three approved colours only: a solid Digital
   Club Blue architectural slab in the upper right, a solid KIUT Green anchor on
   the left, white flowing paths linking the two, layered rings and a spinning
   dial, plus travelling points and drawing paths that follow scroll progress.
   The type sits on a solid KIUT Green field at the bottom, so the headline and
   sentence are white with a blue ridge above them.

   The artwork is decorative and never carries controls or meaning. Reduced
   motion shows every finished path with all loops stopped.
   --------------------------------------------------------------------------- */

const PHOTO_BASE = '/images/club/devfest-group-wide'
const GREEN = 'rgb(var(--brand-green))'
const BLUE = 'rgb(var(--brand-blue))'
const WHITE = 'rgb(255 255 255)'

/** One delay, in milliseconds, for the entrance sequence. */
const delay = (ms: number) => ({ '--lead-delay': `${ms}ms` }) as CSSProperties

function LeadershipDesktopArt() {
  const ref = useSvgMotion<HTMLDivElement>()

  return (
    <div ref={ref} aria-hidden className="motion pointer-events-none absolute inset-0 z-[1] hidden lg:block">
      <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" className="h-full w-full" fill="none">
        <defs>
          <clipPath id="lead-slab-blue">
            <path d="M1010 -20H1460V560C1284 508 1146 392 1070 226C1042 162 1022 78 1010 -20Z" />
          </clipPath>
          <clipPath id="lead-anchor-green">
            <path d="M-20 716C96 592 232 492 420 428C356 560 304 700 288 920H-20Z" />
          </clipPath>
          <clipPath id="lead-photo-window">
            <circle cx="1146" cy="214" r="118" />
          </clipPath>
        </defs>

        {/* Solid Digital Club Blue slab, layered with white architecture lines. */}
        <path
          d="M1010 -20H1460V560C1284 508 1146 392 1070 226C1042 162 1022 78 1010 -20Z"
          fill={BLUE}
        />
        <g clipPath="url(#lead-slab-blue)" stroke={WHITE} strokeOpacity="0.32" strokeWidth="1.6">
          {[0, 1, 2, 3, 4, 5].map((index) => (
            <path
              key={`slab-h-${index}`}
              d={`M960 ${40 + index * 74}C1120 ${20 + index * 74} 1300 ${66 + index * 74} 1480 ${30 + index * 74}`}
              pathLength={1}
              data-draw
            />
          ))}
          {[0, 1, 2, 3, 4].map((index) => (
            <path
              key={`slab-v-${index}`}
              d={`M${1080 + index * 86} -30L${1050 + index * 86} 590`}
              pathLength={1}
              data-draw
            />
          ))}
        </g>

        {/* Solid KIUT Green anchor in the lower left, with a blue inner facet. */}
        <path d="M-20 716C96 592 232 492 420 428C356 560 304 700 288 920H-20Z" fill={GREEN} />
        <path d="M-20 820C74 740 168 676 292 622C258 716 238 804 232 920H-20Z" fill={BLUE} />
        <g clipPath="url(#lead-anchor-green)" stroke={WHITE} strokeOpacity="0.42" strokeWidth="1.6">
          {[0, 1, 2, 3].map((index) => (
            <path
              key={`anchor-${index}`}
              d={`M-40 ${480 + index * 68}C90 ${520 + index * 68} 240 ${620 + index * 68} 340 ${800 + index * 68}`}
              pathLength={1}
              data-draw
            />
          ))}
        </g>

        {/* White contour sweeping across the photograph, drawing on scroll. */}
        <g strokeLinecap="round">
          <path
            d="M-60 372C170 250 384 232 606 330C824 426 1002 466 1210 394C1310 360 1388 306 1470 236"
            stroke={WHITE}
            strokeOpacity="0.92"
            strokeWidth="4"
            pathLength={1}
            data-draw
          />
          <path
            d="M-60 372C170 250 384 232 606 330C824 426 1002 466 1210 394C1310 360 1388 306 1470 236"
            stroke={WHITE}
            strokeWidth="4"
            strokeLinecap="round"
            pathLength={1}
            data-flow
            style={{ animationDuration: '18s' }}
          />
          <path
            d="M-40 442C190 336 370 330 562 408C790 500 972 548 1186 486C1296 454 1374 402 1460 338"
            stroke={GREEN}
            strokeWidth="5"
            pathLength={1}
            data-draw
          />
          <path
            d="M-40 442C190 336 370 330 562 408C790 500 972 548 1186 486C1296 454 1374 402 1460 338"
            stroke={BLUE}
            strokeWidth="3"
            pathLength={1}
            data-flow
            style={{ animationDuration: '23s' }}
          />
          <path
            d="M-30 520C210 430 400 436 580 502C792 582 980 612 1216 552"
            stroke={BLUE}
            strokeOpacity="0.9"
            strokeWidth="3"
            pathLength={1}
            data-draw
          />
        </g>

        {/* A white photo window (the photograph shows through) ringed in blue and green. */}
        <g className="art-float" style={{ animationDuration: '11s' }}>
          <g clipPath="url(#lead-photo-window)">
            <circle cx="1146" cy="214" r="146" stroke={WHITE} strokeWidth="5" pathLength={1} data-draw />
            <path
              d="M998 274L1294 154M1000 154L1290 286"
              stroke={WHITE}
              strokeOpacity="0.65"
              strokeWidth="2"
            />
          </g>
          <circle cx="1146" cy="214" r="146" stroke={GREEN} strokeWidth="7" pathLength={1} data-draw />
          <circle cx="1146" cy="214" r="172" stroke={WHITE} strokeOpacity="0.55" strokeWidth="2" strokeDasharray="4 12" />
          <circle cx="1146" cy="68" r="9" fill={GREEN} />
          <circle cx="1292" cy="214" r="6" fill={WHITE} />
        </g>

        {/* Slow dial turning around the blue slab. */}
        <g className="motion-spin" style={{ animationDuration: '46s', transformOrigin: '1146px 214px' }}>
          <circle
            cx="1146"
            cy="214"
            r="206"
            stroke={WHITE}
            strokeOpacity="0.55"
            strokeWidth="2"
            strokeDasharray="2 16"
          />
          <rect x="1338" y="200" width="28" height="28" transform="rotate(45 1352 214)" fill={GREEN} />
        </g>

        {/* Upper-left bracket and measured ticks. */}
        <path d="M64 96H188M64 96V206" stroke={WHITE} strokeWidth="5" pathLength={1} data-draw />
        <path d="M80 130H152M80 156H132M80 182H112" stroke={BLUE} strokeWidth="3" pathLength={1} data-draw />
        <g className="art-float" style={{ animationDuration: '9s' }}>
          <rect x="72" y="246" width="58" height="58" transform="rotate(45 101 275)" fill={GREEN} />
          <circle cx="101" cy="275" r="12" fill={WHITE} />
        </g>

        {/* Blue ridge cap where the photograph meets the green type field. */}
        <path d="M-20 900V752C160 706 332 742 506 792C700 848 884 858 1084 806C1240 766 1364 740 1460 748V900Z" fill={BLUE} />
        <path
          d="M-20 752C160 706 332 742 506 792C700 848 884 858 1084 806C1240 766 1364 740 1460 748"
          stroke={WHITE}
          strokeWidth="5"
          pathLength={1}
          data-draw
        />
        <path
          d="M-20 752C160 706 332 742 506 792C700 848 884 858 1084 806C1240 766 1364 740 1460 748"
          stroke={GREEN}
          strokeWidth="7"
          pathLength={1}
          data-flow
          style={{ animationDuration: '21s' }}
        />
      </svg>
    </div>
  )
}

function LeadershipMobileArt() {
  const ref = useSvgMotion<HTMLDivElement>()

  return (
    <div ref={ref} aria-hidden className="motion pointer-events-none absolute inset-0 z-[1] lg:hidden">
      <svg viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice" className="h-full w-full" fill="none">
        <defs>
          <clipPath id="lead-m-slab">
            <path d="M244 -20H410V340C340 312 292 250 268 168C256 126 248 62 244 -20Z" />
          </clipPath>
        </defs>

        <path
          d="M244 -20H410V340C340 312 292 250 268 168C256 126 248 62 244 -20Z"
          fill={BLUE}
        />
        <g clipPath="url(#lead-m-slab)" stroke={WHITE} strokeOpacity="0.4" strokeWidth="1.4">
          {[0, 1, 2, 3].map((index) => (
            <path
              key={index}
              d={`M230 ${40 + index * 62}C290 ${28 + index * 62} 350 ${48 + index * 62} 410 ${26 + index * 62}`}
              pathLength={1}
              data-draw
            />
          ))}
        </g>

        <path d="M-20 610C34 548 86 506 156 472C126 542 104 616 96 760H-20Z" fill={GREEN} />
        <path d="M-20 690C28 650 68 626 120 604C104 660 94 710 90 760H-20Z" fill={BLUE} />

        <g strokeLinecap="round">
          <path
            d="M-20 214C64 152 150 142 232 194C292 232 342 242 410 210"
            stroke={WHITE}
            strokeOpacity="0.95"
            strokeWidth="3"
            pathLength={1}
            data-draw
          />
          <path
            d="M-20 214C64 152 150 142 232 194C292 232 342 242 410 210"
            stroke={WHITE}
            strokeWidth="3"
            pathLength={1}
            data-flow
            style={{ animationDuration: '14s' }}
          />
          <path
            d="M-20 266C70 212 150 212 224 252C290 288 342 300 410 274"
            stroke={GREEN}
            strokeWidth="4"
            pathLength={1}
            data-draw
          />
        </g>

        <g className="art-float" style={{ animationDuration: '9s' }}>
          <circle cx="296" cy="180" r="52" stroke={GREEN} strokeWidth="5" pathLength={1} data-draw />
          <circle cx="296" cy="180" r="66" stroke={WHITE} strokeOpacity="0.55" strokeWidth="1.6" strokeDasharray="3 10" />
          <circle cx="296" cy="128" r="7" fill={GREEN} />
          <circle cx="348" cy="180" r="5" fill={WHITE} />
        </g>

        <g className="motion-spin" style={{ animationDuration: '38s', transformOrigin: '296px 180px' }}>
          <circle cx="296" cy="180" r="84" stroke={WHITE} strokeOpacity="0.45" strokeWidth="1.6" strokeDasharray="2 12" />
          <rect x="352" y="172" width="16" height="16" transform="rotate(45 360 180)" fill={BLUE} />
        </g>

        <path d="M34 66H104M34 66V116" stroke={WHITE} strokeWidth="4" pathLength={1} data-draw />
        <rect x="38" y="140" width="34" height="34" transform="rotate(45 55 157)" fill={GREEN} />

        <path d="M-20 844V690C86 660 186 686 282 718C330 734 370 734 410 720V844Z" fill={BLUE} />
        <path
          d="M-20 690C86 660 186 686 282 718C330 734 370 734 410 720"
          stroke={WHITE}
          strokeWidth="4"
          pathLength={1}
          data-draw
        />
        <path
          d="M-20 690C86 660 186 686 282 718C330 734 370 734 410 720"
          stroke={GREEN}
          strokeWidth="5"
          pathLength={1}
          data-flow
          style={{ animationDuration: '17s' }}
        />
      </svg>
    </div>
  )
}

export function LeadershipHero() {
  return (
    <section
      aria-labelledby="leadership-hero-title"
      className="lead-hero relative isolate flex min-h-[100svh] flex-col justify-end overflow-hidden bg-blue"
    >
      {/* The photograph fills the hero. No tint, grade or colour overlay. */}
      <div className="absolute inset-0 overflow-hidden">
        <img
          src={`${PHOTO_BASE}-1600.jpg`}
          srcSet={`${PHOTO_BASE}-800.jpg 800w, ${PHOTO_BASE}-1600.jpg 1600w`}
          sizes="100vw"
          alt="KIUT Digital Club members together at the DevFest gathering in Dar es Salaam"
          loading="eager"
          {...({ fetchpriority: 'high' } as Record<string, string>)}
          decoding="async"
          width={1600}
          height={1066}
          className="lead-hero-img h-full w-full object-cover object-[50%_38%]"
        />
      </div>

      <LeadershipDesktopArt />
      <LeadershipMobileArt />

      {/* Solid green type field at the bottom, with a blue detail rule. */}
      <div className="relative z-10 mt-auto bg-[rgb(var(--brand-green))] pb-10 pt-8 sm:pb-12 sm:pt-9 lg:pb-14 lg:pt-10">
        <div aria-hidden className="absolute inset-x-0 top-0 h-1.5 bg-[rgb(var(--brand-blue))]" />
        <div className="container-editorial">
          <div className="grid gap-4 lg:grid-cols-12 lg:items-end lg:gap-x-10">
            <h1
              id="leadership-hero-title"
              className="lead-rise text-[clamp(2rem,4vw,3.4rem)] font-semibold leading-[1.02] tracking-[-0.04em] text-white lg:col-span-7"
              style={delay(160)}
            >
              The people who guide the club.
            </h1>

            <p
              className="lead-rise max-w-[46ch] border-l-2 border-blue pl-4 text-[0.9375rem] leading-7 text-white lg:col-span-4 lg:col-start-9 lg:pb-1"
              style={delay(300)}
            >
              Elected students who direct KIUT Digital Club, support its teams and represent its members.
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
