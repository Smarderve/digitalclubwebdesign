import { useSvgMotion } from '../../lib/svgMotion'

/* ---------------------------------------------------------------------------
   Leadership page compositions.

   Two large SVG fields accompany the sections after the portrait directory.
   Both are built only from KIUT Green, Digital Club Blue and white: solid
   geometric slabs, clipped contour grids, layered rings and drawing paths.
   Motion uses the shared controller: `data-draw` follows scroll progress,
   `data-flow` carries travelling dashes and `motion-spin` turns a dial. Reduced
   motion shows each finished state.
   --------------------------------------------------------------------------- */

const GREEN = 'rgb(var(--brand-green))'
const BLUE = 'rgb(var(--brand-blue))'
const WHITE = 'rgb(255 255 255)'

/**
 * Leadership structure field (sits on a solid Digital Club Blue section):
 * a green slab on the left, a clipped white architectural grid, a large ring
 * group on the right and travelling paths. The chart is drawn on top.
 */
export function StructureField() {
  const ref = useSvgMotion<HTMLDivElement>()

  return (
    <div ref={ref} aria-hidden className="motion pointer-events-none absolute inset-0 overflow-hidden">
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
        fill="none"
      >
        <defs>
          <clipPath id="lead-structure-left">
            <path d="M-20 -20H250C196 180 206 420 276 604C316 710 322 806 292 920H-20Z" />
          </clipPath>
          <clipPath id="lead-structure-right">
            <path d="M1460 84C1320 132 1234 246 1218 396C1200 560 1270 716 1460 816Z" />
          </clipPath>
        </defs>

        {/* Solid green slab anchored to the left edge. */}
        <path
          d="M-20 -20H250C196 180 206 420 276 604C316 710 322 806 292 920H-20Z"
          fill={GREEN}
        />
        <g clipPath="url(#lead-structure-left)" stroke={WHITE} strokeOpacity="0.5" strokeWidth="1.8">
          {[0, 1, 2, 3, 4, 5, 6].map((index) => (
            <path
              key={`left-h-${index}`}
              d={`M-30 ${100 + index * 110}C80 ${84 + index * 110} 190 ${110 + index * 110} 310 ${88 + index * 110}`}
              pathLength={1}
              data-draw
            />
          ))}
          {[0, 1, 2].map((index) => (
            <path
              key={`left-v-${index}`}
              d={`M${60 + index * 78} -30V930`}
              pathLength={1}
              data-draw
            />
          ))}
        </g>

        {/* Blue panel text sits over the centre; the right holds a ring cluster. */}
        <g transform="translate(1230 470)">
          <circle
            r="236"
            stroke={WHITE}
            strokeOpacity="0.5"
            strokeWidth="2.4"
            strokeDasharray="4 14"
            className="motion-spin"
            style={{ animationDuration: '52s' }}
          />
          <circle r="188" stroke={GREEN} strokeWidth="10" pathLength={1} data-draw />
          <circle r="132" stroke={WHITE} strokeWidth="6" pathLength={1} data-draw />
          <circle r="74" fill={GREEN} />
          <path d="M-188 0H188M0 -188V188" stroke={WHITE} strokeOpacity="0.6" strokeWidth="2.4" />
          <circle
            cx="0"
            cy="-188"
            r="10"
            fill={WHITE}
          />
        </g>

        {/* Solid green wedge beneath the chart at the right edge. */}
        <path d="M1460 640C1376 690 1320 760 1300 920H1460Z" fill={GREEN} />
        <path d="M1298 920C1320 838 1358 780 1418 738" stroke={WHITE} strokeWidth="5" pathLength={1} data-draw />

        {/* Flowing white path from left slab under the chart to the right ring. */}
        <g strokeLinecap="round">
          <path
            d="M-20 790C220 704 480 720 700 782C920 844 1120 820 1310 728"
            stroke={WHITE}
            strokeOpacity="0.85"
            strokeWidth="4"
            pathLength={1}
            data-draw
          />
          <path
            d="M-20 790C220 704 480 720 700 782C920 844 1120 820 1310 728"
            stroke={GREEN}
            strokeWidth="6"
            pathLength={1}
            data-flow
            style={{ animationDuration: '24s' }}
          />
          <path
            d="M-20 240C240 300 470 290 660 206C850 122 1070 98 1300 166"
            stroke={WHITE}
            strokeOpacity="0.55"
            strokeWidth="3"
            pathLength={1}
            data-draw
          />
        </g>

        {/* Top-right thin frame corner and white marker. */}
        <path d="M1140 64H1372V180" stroke={WHITE} strokeWidth="4" pathLength={1} data-draw />
        <rect x="1348" y="40" width="48" height="48" transform="rotate(45 1372 64)" fill={GREEN} />
        <circle cx="1140" cy="64" r="9" fill={WHITE} />
      </svg>
    </div>
  )
}

/**
 * Community CTA composition (sits on a solid KIUT Green section): a large
 * Digital Club Blue slab with clipped white contours on the right, a solid
 * white disc cut by blue rings and a layered green/blue ribbon flowing across.
 */
export function CommunityArt() {
  const ref = useSvgMotion<HTMLDivElement>()

  return (
    <div ref={ref} aria-hidden className="motion pointer-events-none absolute inset-0 overflow-hidden">
      <svg
        viewBox="0 0 1440 560"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
        fill="none"
      >
        <defs>
          <clipPath id="lead-cta-slab">
            <path d="M760 580C812 436 870 268 1016 156C1130 70 1280 32 1460 20V580Z" />
          </clipPath>
          <clipPath id="lead-cta-ring">
            <circle cx="1136" cy="286" r="152" />
          </clipPath>
        </defs>

        <path
          d="M760 580C812 436 870 268 1016 156C1130 70 1280 32 1460 20V580Z"
          fill={BLUE}
        />

        <g clipPath="url(#lead-cta-slab)" stroke={WHITE} strokeOpacity="0.5" strokeWidth="2">
          {[0, 1, 2, 3, 4, 5, 6, 7].map((index) => (
            <path
              key={`cta-${index}`}
              d={`M680 ${640 - index * 72}C940 ${520 - index * 72} 1180 ${360 - index * 72} 1480 ${332 - index * 72}`}
              pathLength={1}
              data-draw
            />
          ))}
          {[0, 1, 2, 3].map((index) => (
            <path
              key={`cta-v-${index}`}
              d={`M${900 + index * 120} 40L${820 + index * 120} 600`}
              pathLength={1}
              data-draw
            />
          ))}
        </g>

        {/* Solid white disc clipped by blue rings. */}
        <g clipPath="url(#lead-cta-ring)">
          <circle cx="1136" cy="286" r="152" fill={WHITE} />
          {[0, 1, 2, 3].map((index) => (
            <path
              key={`disc-${index}`}
              d={`M940 ${196 + index * 60}H1336`}
              stroke={BLUE}
              strokeWidth="12"
              opacity={index % 2 === 0 ? 1 : 0.7}
            />
          ))}
          <circle
            cx="1136"
            cy="286"
            r="152"
            stroke={BLUE}
            strokeWidth="14"
            className="motion-spin"
            strokeDasharray="46 24"
          />
        </g>

        <circle cx="1136" cy="286" r="194" stroke={WHITE} strokeWidth="5" pathLength={1} data-draw />
        <circle
          cx="1136"
          cy="286"
          r="222"
          stroke={WHITE}
          strokeOpacity="0.7"
          strokeWidth="2.4"
          strokeDasharray="3 13"
          className="motion-spin motion-spin-reverse"
          style={{ animationDuration: '44s' }}
        />

        {/* Flowing white ribbon connecting the headline column to the slab. */}
        <g strokeLinecap="round">
          <path
            d="M520 472C700 392 856 362 1020 388C1180 414 1310 474 1470 492"
            stroke={WHITE}
            strokeOpacity="0.9"
            strokeWidth="5"
            pathLength={1}
            data-draw
          />
          <path
            d="M520 472C700 392 856 362 1020 388C1180 414 1310 474 1470 492"
            stroke={BLUE}
            strokeWidth="7"
            pathLength={1}
            data-flow
            style={{ animationDuration: '23s' }}
          />
          <path
            d="M560 520C730 456 884 432 1040 456C1190 480 1314 526 1464 544"
            stroke={WHITE}
            strokeOpacity="0.65"
            strokeWidth="3"
            pathLength={1}
            data-draw
          />
        </g>

        {/* Left-edge anchor: a blue slab with a white geometric notch. */}
        <path d="M-20 340H96C104 420 96 492 66 580H-20Z" fill={BLUE} />
        <rect x="34" y="320" width="46" height="46" transform="rotate(45 57 343)" fill={WHITE} />
        <circle cx="96" cy="580" r="10" fill={WHITE} />
      </svg>
    </div>
  )
}
