import type { ReactNode } from 'react'
import { cn } from '../../lib/utils'
import { useSvgMotion } from '../../lib/svgMotion'

/* ---------------------------------------------------------------------------
   Hero line art.

   One composition for each public hero. Every composition is built from the
   same vocabulary — flowing curves, straight guides, brackets, nodes and small
   rings — but the arrangement, colour balance, weight and speed belong to the
   page. Nothing here is a filled background block: the artwork is lines and
   individual objects, placed around the hero content.

   Motion is shared: `data-draw` follows scroll progress, `data-flow` carries a
   travelling dash, `motion-spin` turns a ring, and `art-float` drifts one small
   group. Off-screen loops pause, and reduced motion shows the finished state.
   --------------------------------------------------------------------------- */

const GREEN = 'rgb(var(--brand-green))'
const BLUE = 'rgb(var(--brand-blue))'

function Frame({
  className,
  viewBox,
  children,
}: {
  className?: string
  viewBox: string
  children: ReactNode
}) {
  const ref = useSvgMotion<HTMLDivElement>()
  return (
    <div ref={ref} aria-hidden className={cn('motion pointer-events-none absolute inset-0', className ?? 'z-0')}>
      <svg viewBox={viewBox} preserveAspectRatio="none" className="h-full w-full" fill="none">
        {children}
      </svg>
    </div>
  )
}

/* A small ring with one dot. The object, not a background. */
function Node({ x, y, tone = 'green', r = 4 }: { x: number; y: number; tone?: 'green' | 'blue'; r?: number }) {
  const colour = tone === 'green' ? GREEN : BLUE
  return (
    <>
      <circle cx={x} cy={y} r={r + 7} stroke={colour} strokeOpacity="0.35" strokeWidth="1" />
      <circle cx={x} cy={y} r={r} fill={colour} fillOpacity="0.9" />
    </>
  )
}

/* Four short corners, the catalogue bracket, in one colour. */
function Corners({
  x,
  y,
  w,
  h,
  tone = 'green',
  len = 22,
  opacity = 0.6,
}: {
  x: number
  y: number
  w: number
  h: number
  tone?: 'green' | 'blue'
  len?: number
  opacity?: number
}) {
  const colour = tone === 'green' ? GREEN : BLUE
  const d = `M${x} ${y + len}V${y}H${x + len} M${x + w - len} ${y}H${x + w}V${y + len} M${x + w} ${y + h - len}V${y + h}H${x + w - len} M${x + len} ${y + h}H${x}V${y + h - len}`
  return <path d={d} stroke={colour} strokeOpacity={opacity} strokeWidth="1.5" pathLength={1} data-draw />
}

/* ---------------------------------------------------------------------------
   Mobile hero art.

   Phones get their own composition, not the desktop drawing squeezed into a
   narrow box. Two parts only: a small object in the empty strip above the copy,
   and a thin rail in the left margin. Both keep their proportions, so rings stay
   round, and neither crosses the text column. The corner keeps one travelling
   dash; the rail only draws once, so the page stays calm.
   --------------------------------------------------------------------------- */

export type MobileArtPage =
  | 'home'
  | 'about'
  | 'leadership'
  | 'projects'
  | 'topics'
  | 'learn'
  | 'members'
  | 'directory'
  | 'events'
  | 'news'
  | 'gallery'
  | 'contact'
  | 'elections'
  | 'verify'

function MobileMark({
  className,
  children,
}: {
  className?: string
  children: ReactNode
}) {
  return (
    <div aria-hidden className={cn('absolute', className)}>
      <svg viewBox="0 0 64 40" preserveAspectRatio="xMidYMid meet" fill="none" className="h-full w-full">
        {children}
      </svg>
    </div>
  )
}

function MobileCorner({ page }: { page: MobileArtPage }) {
  const draw = { pathLength: 1, 'data-draw': true } as const
  const flow = (duration: number) => ({
    pathLength: 1,
    'data-flow': true,
    style: { animationDuration: `${duration}s` },
  })

  switch (page) {
    case 'home':
      return (
        <>
          <path d="M2 32C14 8 30 4 46 12C54 16 60 22 62 30" stroke={GREEN} strokeOpacity="0.55" strokeWidth="1.4" {...draw} />
          <path d="M2 32C14 8 30 4 46 12C54 16 60 22 62 30" stroke={GREEN} strokeOpacity="0.85" strokeWidth="1.4" {...flow(14)} />
          <circle cx="46" cy="12" r="7" stroke={BLUE} strokeOpacity="0.55" strokeWidth="1.2" />
          <circle cx="46" cy="12" r="2" fill={GREEN} />
        </>
      )
    case 'about':
      return (
        <>
          <path d="M2 36C16 30 24 10 40 8C50 6 58 10 62 16" stroke={GREEN} strokeOpacity="0.6" strokeWidth="1.4" {...draw} />
          <path d="M2 36C16 30 24 10 40 8C50 6 58 10 62 16" stroke={GREEN} strokeOpacity="0.9" strokeWidth="1.4" {...flow(16)} />
          <circle cx="40" cy="8" r="3" fill={GREEN} />
          <path d="M2 12H20" stroke={BLUE} strokeOpacity="0.4" strokeWidth="1.2" {...draw} />
        </>
      )
    case 'leadership':
      return (
        <>
          <path d="M2 10H22M2 10V28" stroke="rgb(255 255 255 / 0.5)" strokeWidth="4" {...draw} />
          <path d="M2 10H22M2 10V28" stroke={GREEN} strokeWidth="1.8" {...draw} />
          <circle cx="44" cy="20" r="9" stroke="rgb(255 255 255 / 0.45)" strokeWidth="4" />
          <circle cx="44" cy="20" r="9" stroke={BLUE} strokeOpacity="0.85" strokeWidth="1.5" />
          <circle cx="44" cy="20" r="2.4" fill={GREEN} />
        </>
      )
    case 'projects':
      return (
        <>
          <path d="M2 20H62" stroke={GREEN} strokeOpacity="0.5" strokeWidth="1.3" {...draw} />
          {[14, 30, 46].map((x) => (
            <path key={x} d={`M${x} 13V27`} stroke={BLUE} strokeOpacity="0.45" strokeWidth="1.2" {...draw} />
          ))}
          <path d="M2 20H62" stroke={GREEN} strokeOpacity="0.85" strokeWidth="1.4" {...flow(17)} />
          <circle cx="62" cy="20" r="2.6" fill={BLUE} />
        </>
      )
    case 'topics':
      return (
        <>
          <path d="M4 34C4 16 18 10 34 10H58" stroke={GREEN} strokeOpacity="0.6" strokeWidth="1.5" {...draw} />
          <path d="M34 24C44 24 48 18 58 18" stroke={BLUE} strokeOpacity="0.45" strokeWidth="1.3" {...draw} />
          <path d="M4 34C4 16 18 10 34 10H58" stroke={GREEN} strokeOpacity="0.85" strokeWidth="1.5" {...flow(18)} />
          <circle cx="34" cy="10" r="2.8" fill={GREEN} />
          <circle cx="58" cy="18" r="2.2" fill={BLUE} />
        </>
      )
    case 'learn':
      return (
        <>
          <path d="M4 30C16 8 48 8 60 30" stroke={GREEN} strokeOpacity="0.55" strokeWidth="1.5" {...draw} />
          <path d="M12 36C22 18 42 18 52 36" stroke={BLUE} strokeOpacity="0.4" strokeWidth="1.2" {...draw} />
          <path d="M4 30C16 8 48 8 60 30" stroke={GREEN} strokeOpacity="0.8" strokeWidth="1.5" {...flow(15)} />
          <circle cx="60" cy="30" r="2.6" fill={BLUE} />
        </>
      )
    case 'members':
      return (
        <>
          <path d="M4 32L20 14L36 24L58 8" stroke={GREEN} strokeOpacity="0.6" strokeWidth="1.4" {...draw} />
          <path d="M4 32L20 14L36 24L58 8" stroke={GREEN} strokeOpacity="0.85" strokeWidth="1.4" {...flow(16)} />
          <circle cx="20" cy="14" r="2.6" fill={GREEN} />
          <circle cx="36" cy="24" r="2.3" fill={BLUE} />
          <circle cx="58" cy="8" r="2.6" fill={GREEN} />
        </>
      )
    case 'directory':
      return (
        <>
          <path d="M4 14H60" stroke={GREEN} strokeOpacity="0.5" strokeWidth="1.3" {...draw} />
          {[14, 28, 42, 56].map((x, index) => (
            <path
              key={x}
              d={`M${x} ${index % 2 === 0 ? 8 : 11}V${index % 2 === 0 ? 20 : 23}`}
              stroke={index % 2 === 0 ? GREEN : BLUE}
              strokeOpacity="0.55"
              strokeWidth="1.2"
              {...draw}
            />
          ))}
          <circle cx="60" cy="14" r="2.6" fill={BLUE} />
        </>
      )
    case 'events':
      return (
        <>
          <path d="M4 24H60" stroke={BLUE} strokeOpacity="0.4" strokeWidth="1.3" {...draw} />
          {[16, 32, 48].map((x, index) => (
            <path key={x} d={`M${x} 24V${index === 1 ? 33 : 30}`} stroke={index === 0 ? GREEN : BLUE} strokeOpacity="0.55" strokeWidth="1.2" {...draw} />
          ))}
          <circle cx="48" cy="24" r="3" fill={GREEN} />
        </>
      )
    case 'news':
      return (
        <>
          <path d="M4 10H56" stroke={GREEN} strokeOpacity="0.55" strokeWidth="1.4" {...draw} />
          <path d="M4 20H40" stroke={BLUE} strokeOpacity="0.4" strokeWidth="1.2" {...draw} />
          <path d="M4 30H48" stroke={GREEN} strokeOpacity="0.3" strokeWidth="1.2" {...draw} />
          <path d="M4 10H56" stroke={GREEN} strokeOpacity="0.85" strokeWidth="1.5" {...flow(15)} />
          <circle cx="56" cy="10" r="2.6" fill={BLUE} />
        </>
      )
    case 'gallery':
      return (
        <>
          <rect x="2" y="10" width="22" height="16" stroke={GREEN} strokeOpacity="0.6" strokeWidth="1.3" {...draw} />
          <rect x="10" y="16" width="22" height="16" stroke={BLUE} strokeOpacity="0.45" strokeWidth="1.2" {...draw} />
          <path d="M38 24H58" stroke={GREEN} strokeOpacity="0.5" strokeWidth="1.3" {...draw} />
          <circle cx="58" cy="24" r="2.4" fill={GREEN} />
        </>
      )
    case 'contact':
      return (
        <>
          <path d="M4 20H40" stroke={BLUE} strokeOpacity="0.45" strokeWidth="1.3" {...draw} />
          {[12, 20, 28].map((x) => (
            <path key={x} d={`M${x} 14V26`} stroke={x === 20 ? GREEN : BLUE} strokeOpacity="0.5" strokeWidth="1.2" {...draw} />
          ))}
          <path d="M4 20H40" stroke={BLUE} strokeOpacity="0.8" strokeWidth="1.4" {...flow(15)} />
          <circle cx="50" cy="20" r="8" stroke={GREEN} strokeOpacity="0.55" strokeWidth="1.3" />
          <circle cx="50" cy="20" r="2.4" fill={GREEN} />
        </>
      )
    case 'elections':
      return (
        <>
          <path d="M2 32H16L24 22H36" stroke={GREEN} strokeOpacity="0.55" strokeWidth="1.4" {...draw} />
          <path d="M44 20L48 24L58 14" stroke={GREEN} strokeOpacity="0.9" strokeWidth="1.8" strokeLinecap="round" {...draw} />
          <path d="M2 32H16L24 22H36" stroke={GREEN} strokeOpacity="0.85" strokeWidth="1.4" {...flow(16)} />
          <circle cx="36" cy="22" r="2.4" fill={BLUE} />
        </>
      )
    default:
      return (
        <>
          <path d="M4 34C18 18 36 8 58 6" stroke={GREEN} strokeOpacity="0.5" strokeWidth="1.4" {...draw} />
          <path d="M6 12H26" stroke={BLUE} strokeOpacity="0.35" strokeWidth="1.2" {...draw} />
          <path d="M4 34C18 18 36 8 58 6" stroke={GREEN} strokeOpacity="0.85" strokeWidth="1.4" {...flow(16)} />
          <circle cx="58" cy="6" r="5" stroke={BLUE} strokeOpacity="0.45" strokeWidth="1.2" />
          <circle cx="58" cy="6" r="1.8" fill={BLUE} />
        </>
      )
  }
}

const RAIL_FOR: Record<MobileArtPage, 'curve' | 'rail' | 'steps' | 'branch' | 'signal'> = {
  home: 'curve',
  about: 'curve',
  leadership: 'curve',
  projects: 'rail',
  topics: 'branch',
  learn: 'curve',
  members: 'branch',
  directory: 'rail',
  events: 'steps',
  news: 'rail',
  gallery: 'steps',
  contact: 'signal',
  elections: 'steps',
  verify: 'signal',
}

function MobileRail({ variant }: { variant: 'curve' | 'rail' | 'steps' | 'branch' | 'signal' }) {
  const draw = { pathLength: 1, 'data-draw': true } as const
  if (variant === 'rail') {
    return (
      <>
        <path d="M10 0V200" stroke={GREEN} strokeOpacity="0.35" strokeWidth="1.2" {...draw} />
        {[32, 64, 96, 128, 160].map((y, index) => (
          <path
            key={y}
            d={`M10 ${y}H${index % 2 === 0 ? 17 : 4}`}
            stroke={index % 2 === 0 ? GREEN : BLUE}
            strokeOpacity="0.45"
            strokeWidth="1.2"
            {...draw}
          />
        ))}
        <circle cx="10" cy="128" r="2.4" fill={GREEN} />
      </>
    )
  }
  if (variant === 'steps') {
    return (
      <>
        <path d="M12 0V40H6V80H12V120H6V160H12V200" stroke={GREEN} strokeOpacity="0.4" strokeWidth="1.3" {...draw} />
        <circle cx="12" cy="120" r="2.4" fill={BLUE} />
      </>
    )
  }
  if (variant === 'branch') {
    return (
      <>
        <path d="M10 0V52H3M10 88H17M10 52V140H4" stroke={GREEN} strokeOpacity="0.4" strokeWidth="1.3" {...draw} />
        <circle cx="10" cy="88" r="2.4" fill={GREEN} />
        <circle cx="10" cy="140" r="2" fill={BLUE} />
      </>
    )
  }
  if (variant === 'signal') {
    return (
      <>
        <path d="M8 0C4 40 14 80 6 120C2 146 8 176 8 200" stroke={BLUE} strokeOpacity="0.35" strokeWidth="1.3" {...draw} />
        <path d="M14 48H4M14 120H4M14 164H6" stroke={GREEN} strokeOpacity="0.35" strokeWidth="1.1" {...draw} />
        <circle cx="6" cy="120" r="2.2" fill={GREEN} />
      </>
    )
  }
  return (
    <>
      <path d="M10 0C2 46 18 94 8 140C4 166 8 186 10 200" stroke={GREEN} strokeOpacity="0.4" strokeWidth="1.3" {...draw} />
      <path d="M10 44H16M10 108H4M10 162H16" stroke={BLUE} strokeOpacity="0.4" strokeWidth="1.1" {...draw} />
      <circle cx="8" cy="108" r="2.2" fill={GREEN} />
    </>
  )
}

/**
 * Phone-only hero decoration. The desktop drawing is hidden below `sm`; this
 * takes its place with two small, proportioned parts: a corner object above the
 * copy and a rail in the left margin. No element enters the text column.
 */
export function MobileHeroArt({ page, className }: { page: MobileArtPage; className?: string }) {
  return (
    <div
      aria-hidden
      className={cn('motion pointer-events-none absolute inset-0 z-0 lg:hidden', className)}
    >
      <MobileMark
        className={
          page === 'home'
            ? 'right-1 top-4 h-11 w-16'
            : page === 'leadership'
              ? 'right-5 top-24 h-10 w-16'
              : 'right-1 top-2 h-8 w-14'
        }
      >
        <MobileCorner page={page} />
      </MobileMark>

      {page !== 'leadership' ? (
        <div className="absolute left-0 top-14 h-[200px] w-5">
          <svg viewBox="0 0 20 200" preserveAspectRatio="xMidYMid meet" fill="none" className="h-full w-full">
            <MobileRail variant={RAIL_FOR[page]} />
          </svg>
        </div>
      ) : null}
    </div>
  )
}

/* ---------------------------------------------------------------------------
   Home — a weave. Three curves thread behind the copy and between the collage
   frames, with small rings, brackets and a slowly turning ring pair.
   --------------------------------------------------------------------------- */
export function HomeHeroArt() {
  return (
    <Frame viewBox="0 0 1440 820">
      <g strokeLinecap="round">
        <path
          d="M40 610 C 250 560 330 430 520 420 C 720 410 760 540 960 500 C 1140 464 1240 350 1410 330"
          stroke={GREEN}
          strokeOpacity="0.5"
          strokeWidth="1.8"
          pathLength={1}
          data-draw
        />
        <path
          d="M40 610 C 250 560 330 430 520 420 C 720 410 760 540 960 500 C 1140 464 1240 350 1410 330"
          stroke={GREEN}
          strokeOpacity="0.75"
          strokeWidth="1.8"
          pathLength={1}
          data-flow
          style={{ animationDuration: '19s' }}
        />
        <path
          d="M40 650 C 260 610 360 480 540 470 C 740 458 800 590 1000 548 C 1180 512 1270 400 1420 386"
          stroke={BLUE}
          strokeOpacity="0.4"
          strokeWidth="1.4"
          pathLength={1}
          data-draw
        />
        <path
          d="M-10 250 C 180 250 260 320 430 300 C 600 280 640 190 820 196 C 1000 202 1080 300 1260 280"
          stroke={BLUE}
          strokeOpacity="0.32"
          strokeWidth="1.2"
          pathLength={1}
          data-draw
        />
        <path
          d="M-10 250 C 180 250 260 320 430 300 C 600 280 640 190 820 196 C 1000 202 1080 300 1260 280"
          stroke={BLUE}
          strokeOpacity="0.65"
          strokeWidth="1.4"
          strokeLinecap="round"
          pathLength={1}
          data-flow
          style={{ animationDuration: '27s' }}
        />
      </g>

      <Corners x={690} y={120} w={230} h={150} tone="green" opacity={0.5} />
      <Corners x={1120} y={520} w={260} h={190} tone="blue" opacity={0.45} />

      <g className="art-float" style={{ animationDuration: '9s' }}>
        <circle cx="1180" cy="205" r="52" stroke={BLUE} strokeOpacity="0.45" strokeWidth="1.2" />
        <circle cx="1180" cy="205" r="24" stroke={GREEN} strokeOpacity="0.5" strokeWidth="1.2" />
        <circle cx="1180" cy="205" r="3.5" fill={GREEN} fillOpacity="0.85" />
        <circle cx="1232" cy="205" r="2.6" fill={BLUE} fillOpacity="0.8" />
      </g>

      <Node x={520} y={420} />
      <Node x={960} y={500} tone="blue" r={3.5} />
      <Node x={430} y={300} tone="blue" r={3} />

      <path d="M60 690H210" stroke={GREEN} strokeOpacity="0.55" strokeWidth="1.2" pathLength={1} data-draw />
      <path d="M172 690V724" stroke={BLUE} strokeOpacity="0.5" strokeWidth="1.2" pathLength={1} data-draw />
      <path d="M1260 120H1350" stroke={BLUE} strokeOpacity="0.45" strokeWidth="1.2" pathLength={1} data-draw />
    </Frame>
  )
}

/* ---------------------------------------------------------------------------
   About — an origin arc. One long rise from the lower left, a second quieter
   rise, three step ticks and two nodes.
   --------------------------------------------------------------------------- */
export function AboutHeroArt() {
  return (
    <Frame viewBox="0 0 1440 460">
      <path
        d="M40 420 C 220 410 300 250 470 190 C 640 130 760 250 920 220 C 1080 190 1200 120 1400 110"
        stroke={GREEN}
        strokeOpacity="0.8"
        strokeWidth="2"
        pathLength={1}
        data-draw
      />
      <path
        d="M40 420 C 220 410 300 250 470 190 C 640 130 760 250 920 220 C 1080 190 1200 120 1400 110"
        stroke={GREEN}
        strokeOpacity="0.95"
        strokeWidth="2"
        strokeLinecap="round"
        pathLength={1}
        data-flow
        style={{ animationDuration: '22s' }}
      />
      <path
        d="M40 450 C 240 440 330 290 500 230 C 670 170 790 290 950 260 C 1110 230 1230 160 1420 152"
        stroke={BLUE}
        strokeOpacity="0.55"
        strokeWidth="1.4"
        pathLength={1}
        data-draw
      />

      {[300, 470, 640].map((x, index) => (
        <path
          key={x}
          d={`M${x} ${314 - index * 34}V${352 - index * 34}`}
          stroke={index === 1 ? BLUE : GREEN}
          strokeOpacity="0.75"
          strokeWidth="1.3"
          pathLength={1}
          data-draw
        />
      ))}

      <g className="art-float hidden sm:inline" style={{ animationDuration: '11s' }}>
        <circle cx="1230" cy="92" r="44" stroke={GREEN} strokeOpacity="0.55" strokeWidth="1.2" />
        <circle cx="1230" cy="92" r="20" stroke={BLUE} strokeOpacity="0.55" strokeWidth="1.2" />
      </g>

      <Node x={470} y={190} r={3.5} />
      <Node x={920} y={220} tone="blue" r={3} />
      <Corners x={1140} y={300} w={240} h={130} tone="blue" opacity={0.35} />
    </Frame>
  )
}

/* ---------------------------------------------------------------------------
   Leadership — a low ridge of shoulders above the shelf edge, plus one bracket
   and two nodes. Designed to sit on the photograph without covering faces.
   --------------------------------------------------------------------------- */
export function LeadershipHeroArt({ className }: { className?: string }) {
  return (
    <Frame viewBox="0 0 1440 900" className={className}>
      {/* White under-strokes keep the brand lines readable on the photograph. */}
      <g strokeLinecap="round">
        <path
          d="M980 168 C 1120 118 1280 116 1420 148"
          stroke="rgb(255 255 255 / 0.45)"
          strokeWidth="4.5"
          pathLength={1}
          data-draw
        />
        <path
          d="M980 168 C 1120 118 1280 116 1420 148"
          stroke={GREEN}
          strokeOpacity="0.95"
          strokeWidth="2"
          pathLength={1}
          data-draw
        />
        <path
          d="M980 168 C 1120 118 1280 116 1420 148"
          stroke={BLUE}
          strokeWidth="2.4"
          pathLength={1}
          data-flow
          style={{ animationDuration: '16s' }}
        />
      </g>

      <path
        d="M96 82V202H216"
        stroke="rgb(255 255 255 / 0.45)"
        strokeWidth="4"
        pathLength={1}
        data-draw
      />
      <path d="M96 82V202H216" stroke={GREEN} strokeOpacity="0.95" strokeWidth="1.8" pathLength={1} data-draw />

      <path
        d="M1186 560V620H1280"
        stroke="rgb(255 255 255 / 0.45)"
        strokeWidth="4"
        pathLength={1}
        data-draw
      />
      <path d="M1186 560V620H1280" stroke={BLUE} strokeOpacity="0.95" strokeWidth="1.8" pathLength={1} data-draw />

      <g className="art-float hidden sm:inline" style={{ animationDuration: '10s' }}>
        <circle cx="1100" cy="190" r="46" stroke="rgb(255 255 255 / 0.4)" strokeWidth="4" />
        <circle cx="1100" cy="190" r="46" stroke={GREEN} strokeOpacity="0.9" strokeWidth="1.6" />
        <circle cx="1100" cy="190" r="22" stroke={BLUE} strokeOpacity="0.95" strokeWidth="1.6" />
        <circle cx="1100" cy="190" r="4" fill={BLUE} />
        <circle cx="1146" cy="190" r="3" fill={GREEN} />
      </g>

      <Node x={980} y={168} r={3.2} />
    </Frame>
  )
}

/* ---------------------------------------------------------------------------
   Projects — blueprint brackets and one measured guide.
   --------------------------------------------------------------------------- */
export function ProjectsHeroArt() {
  return (
    <Frame viewBox="0 0 1440 500">
      <Corners x={60} y={64} w={420} h={300} tone="green" len={34} opacity={0.6} />
      <Corners x={980} y={120} w={360} h={280} tone="blue" len={30} opacity={0.5} />

      <path d="M520 96H940" stroke={GREEN} strokeOpacity="0.5" strokeWidth="1.2" pathLength={1} data-draw />
      {[560, 660, 760, 860].map((x) => (
        <path key={x} d={`M${x} 88V104`} stroke={GREEN} strokeOpacity="0.55" strokeWidth="1.2" pathLength={1} data-draw />
      ))}
      <path d="M940 96L980 120" stroke={BLUE} strokeOpacity="0.45" strokeWidth="1.2" pathLength={1} data-draw />

      <path
        d="M120 430 C 320 400 520 380 720 394 C 920 408 1120 438 1360 408"
        stroke={BLUE}
        strokeOpacity="0.35"
        strokeWidth="1.2"
        pathLength={1}
        data-draw
      />
      <path
        d="M120 430 C 320 400 520 380 720 394 C 920 408 1120 438 1360 408"
        stroke={GREEN}
        strokeOpacity="0.7"
        strokeWidth="1.6"
        strokeLinecap="round"
        pathLength={1}
        data-flow
        style={{ animationDuration: '21s' }}
      />
      <Node x={980} y={120} tone="blue" r={3.2} />
      <Node x={720} y={394} r={3.2} />
    </Frame>
  )
}

/* ---------------------------------------------------------------------------
   Topics — a branch tree. One trunk rises and splits into four directions.
   --------------------------------------------------------------------------- */
export function TopicsHeroArt() {
  return (
    <Frame viewBox="0 0 1440 520">
      <path
        d="M150 470V300C150 260 176 240 216 240H300"
        stroke={GREEN}
        strokeOpacity="0.75"
        strokeWidth="1.8"
        pathLength={1}
        data-draw
      />
      <g stroke={BLUE} strokeOpacity="0.55" strokeWidth="1.4" strokeLinecap="round">
        <path d="M300 240C420 240 440 150 560 150C650 150 690 118 760 118" pathLength={1} data-draw />
        <path d="M300 240C440 240 470 340 600 340C690 340 720 366 790 366" pathLength={1} data-draw />
        <path d="M300 240C470 240 540 210 660 214C780 218 840 190 960 192" pathLength={1} data-draw />
        <path d="M300 240C500 240 600 300 740 302C850 304 930 330 1040 330" pathLength={1} data-draw />
      </g>

      <path
        d="M300 240C420 240 440 150 560 150C650 150 690 118 760 118"
        stroke={GREEN}
        strokeOpacity="0.7"
        strokeWidth="1.6"
        strokeLinecap="round"
        pathLength={1}
        data-flow
        style={{ animationDuration: '23s' }}
      />

      <Node x={300} y={240} r={3.6} />
      <Node x={760} y={118} tone="blue" r={3} />
      <Node x={790} y={366} tone="blue" r={3} />
      <Node x={960} y={192} r={3} />
      <Node x={1040} y={330} tone="blue" r={2.8} />

      <path d="M1260 300V430H1380" stroke={GREEN} strokeOpacity="0.35" strokeWidth="1.2" pathLength={1} data-draw />
    </Frame>
  )
}

/* ---------------------------------------------------------------------------
   Learn — open page arcs and ruled lines, like a book held open.
   --------------------------------------------------------------------------- */
export function LearnHeroArt() {
  return (
    <Frame viewBox="0 0 1440 400">
      <path
        d="M700 330C820 250 980 226 1130 246C1250 262 1330 300 1400 336"
        stroke={GREEN}
        strokeOpacity="0.8"
        strokeWidth="2"
        pathLength={1}
        data-draw
      />
      <path
        d="M700 330C820 250 980 226 1130 246C1250 262 1330 300 1400 336"
        stroke={GREEN}
        strokeOpacity="0.95"
        strokeWidth="2"
        strokeLinecap="round"
        pathLength={1}
        data-flow
        style={{ animationDuration: '17s' }}
      />
      <path
        d="M720 358C840 286 990 264 1130 282C1240 296 1320 330 1384 362"
        stroke={BLUE}
        strokeOpacity="0.5"
        strokeWidth="1.4"
        pathLength={1}
        data-draw
      />

      {[0, 1, 2, 3].map((index) => (
        <path
          key={index}
          d={`M${900 + index * 34} ${276 + index * 4}H${1120 + index * 26}`}
          stroke={BLUE}
          strokeOpacity={0.62 - index * 0.07}
          strokeWidth="1.3"
          pathLength={1}
          data-draw
        />
      ))}

      <g className="art-float hidden sm:inline" style={{ animationDuration: '12s' }}>
        <circle cx="1300" cy="112" r="38" stroke={BLUE} strokeOpacity="0.6" strokeWidth="1.2" />
        <circle cx="1300" cy="112" r="4" fill={GREEN} fillOpacity="0.85" />
      </g>

      <path d="M60 330H300" stroke={BLUE} strokeOpacity="0.55" strokeWidth="1.3" pathLength={1} data-draw />
      <Node x={700} y={330} r={3.4} />
      <Node x={1400} y={336} tone="blue" r={2.6} />
    </Frame>
  )
}

/* ---------------------------------------------------------------------------
   Members — a constellation around the portrait, joined by thin connectors.
   --------------------------------------------------------------------------- */
export function MembersHeroArt() {
  return (
    <Frame viewBox="0 0 1440 500">
      <path
        d="M80 400L260 300L420 350L600 230L760 280L930 160"
        stroke={GREEN}
        strokeOpacity="0.75"
        strokeWidth="1.5"
        pathLength={1}
        data-draw
      />
      <path
        d="M420 350L520 460L700 420L860 480"
        stroke={BLUE}
        strokeOpacity="0.55"
        strokeWidth="1.3"
        pathLength={1}
        data-draw
      />
      <path
        d="M80 400L260 300L420 350L600 230L760 280L930 160"
        stroke={GREEN}
        strokeOpacity="0.9"
        strokeWidth="1.7"
        strokeLinecap="round"
        pathLength={1}
        data-flow
        style={{ animationDuration: '24s' }}
      />

      <g className="art-float hidden sm:inline" style={{ animationDuration: '10s' }}>
        <circle cx="1150" cy="150" r="58" stroke={BLUE} strokeOpacity="0.55" strokeWidth="1.3" />
        <circle cx="1150" cy="150" r="30" stroke={GREEN} strokeOpacity="0.6" strokeWidth="1.3" />
      </g>

      <Node x={260} y={300} r={3} />
      <Node x={420} y={350} tone="blue" r={3.4} />
      <Node x={600} y={230} r={3} />
      <Node x={760} y={280} tone="blue" r={2.8} />
      <Node x={930} y={160} r={3} />
      <path d="M90 120H220V190" stroke={BLUE} strokeOpacity="0.4" strokeWidth="1.2" pathLength={1} data-draw />
    </Frame>
  )
}

/* ---------------------------------------------------------------------------
   Events — a date orbit: an arc with day ticks, a scheduled node and a small
   calendar outline.
   --------------------------------------------------------------------------- */
export function EventsHeroArt() {
  return (
    <Frame viewBox="0 0 1440 420">
      <g className="hidden sm:inline">
      <path
        d="M60 350C200 180 380 80 600 78C820 76 960 168 1080 258"
        stroke={GREEN}
        strokeOpacity="0.55"
        strokeWidth="1.8"
        pathLength={1}
        data-draw
      />
      <path
        d="M60 350C200 180 380 80 600 78C820 76 960 168 1080 258"
        stroke={GREEN}
        strokeOpacity="0.8"
        strokeWidth="1.8"
        strokeLinecap="round"
        pathLength={1}
        data-flow
        style={{ animationDuration: '20s' }}
      />
      <path
        d="M100 372C240 220 400 130 600 128C800 126 940 206 1050 288"
        stroke={BLUE}
        strokeOpacity="0.35"
        strokeWidth="1.2"
        pathLength={1}
        data-draw
      />

      {[
        [300, 168],
        [420, 110],
        [560, 82],
        [700, 92],
        [830, 134],
        [940, 198],
      ].map(([x, y], index) => (
        <path
          key={x}
          d={`M${x} ${y}V${y + 18}`}
          stroke={index % 2 === 0 ? GREEN : BLUE}
          strokeOpacity="0.6"
          strokeWidth="1.3"
          pathLength={1}
          data-draw
        />
      ))}
      </g>

      <path
        d="M1150 120H1350V300H1150Z"
        stroke={BLUE}
        strokeOpacity="0.4"
        strokeWidth="1.2"
        pathLength={1}
        data-draw
      />
      <path d="M1150 168H1350" stroke={GREEN} strokeOpacity="0.45" strokeWidth="1.2" pathLength={1} data-draw />
      <path d="M1204 96V132M1240 96V132M1300 96V132" stroke={BLUE} strokeOpacity="0.4" strokeWidth="1.2" />

      <g className="art-float" style={{ animationDuration: '8s' }}>
        <circle cx="600" cy="78" r="7" stroke={GREEN} strokeOpacity="0.5" strokeWidth="1.2" />
        <circle cx="600" cy="78" r="3" fill={GREEN} />
      </g>
      <Node x={1080} y={258} tone="blue" r={3.4} />
    </Frame>
  )
}

/* ---------------------------------------------------------------------------
   News — bulletin lines: three rules of different lengths, one blue marker and
   a broadcast arc pair.
   --------------------------------------------------------------------------- */
export function NewsHeroArt() {
  return (
    <Frame viewBox="0 0 1440 360">
      <g strokeLinecap="round">
        <path d="M60 96H520" stroke={GREEN} strokeOpacity="0.5" strokeWidth="1.6" pathLength={1} data-draw />
        <path d="M60 136H360" stroke={BLUE} strokeOpacity="0.4" strokeWidth="1.2" pathLength={1} data-draw />
        <path d="M60 176H460" stroke={GREEN} strokeOpacity="0.3" strokeWidth="1.2" pathLength={1} data-draw />
        <path d="M60 96H520" stroke={GREEN} strokeOpacity="0.75" strokeWidth="1.8" pathLength={1} data-flow style={{ animationDuration: '16s' }} />
      </g>

      <path d="M560 96V176" stroke={BLUE} strokeOpacity="0.5" strokeWidth="1.2" pathLength={1} data-draw />
      <path d="M520 96H600" stroke={BLUE} strokeOpacity="0.5" strokeWidth="1.2" pathLength={1} data-draw />

      <g className="art-float" style={{ animationDuration: '9s' }}>
        <path d="M1230 84C1300 110 1300 190 1230 216" stroke={GREEN} strokeOpacity="0.45" strokeWidth="1.3" pathLength={1} data-draw />
        <path d="M1272 60C1364 100 1364 200 1272 240" stroke={BLUE} strokeOpacity="0.35" strokeWidth="1.2" pathLength={1} data-draw />
        <circle cx="1200" cy="150" r="5" fill={GREEN} fillOpacity="0.85" />
      </g>

      <Node x={520} y={96} tone="blue" r={3.2} />
      <path d="M1080 300H1360" stroke={BLUE} strokeOpacity="0.3" strokeWidth="1.1" pathLength={1} data-draw />
    </Frame>
  )
}

/* ---------------------------------------------------------------------------
   Gallery — three offset frames with a travelling line and corner ticks.
   --------------------------------------------------------------------------- */
export function GalleryHeroArt() {
  return (
    <Frame viewBox="0 0 1440 420">
      {/* Frame trail in the open space between the heading and the aside. */}
      <g className="hidden sm:inline">
      <rect x="680" y="16" width="132" height="84" stroke={GREEN} strokeOpacity="0.7" strokeWidth="1.4" pathLength={1} data-draw />
      <rect x="706" y="40" width="132" height="84" stroke={BLUE} strokeOpacity="0.6" strokeWidth="1.3" pathLength={1} data-draw />
      <rect
        x="732"
        y="64"
        width="132"
        height="84"
        stroke={GREEN}
        strokeOpacity="0.95"
        strokeWidth="1.6"
        pathLength={1}
        data-flow
        style={{ animationDuration: '25s' }}
      />
      <path d="M900 130H980" stroke={BLUE} strokeOpacity="0.55" strokeWidth="1.4" pathLength={1} data-draw />
      <path d="M900 130H960M900 130V190" stroke={GREEN} strokeOpacity="0.7" strokeWidth="1.3" />
      </g>
      <path d="M40 60V210" stroke={GREEN} strokeOpacity="0.55" strokeWidth="1.3" pathLength={1} data-draw />
      <path d="M40 60H92M40 210H92" stroke={BLUE} strokeOpacity="0.45" strokeWidth="1.2" pathLength={1} data-draw />

      <path
        d="M900 130C1040 92 1180 88 1320 110C1370 118 1410 128 1440 140"
        stroke={BLUE}
        strokeOpacity="0.55"
        strokeWidth="1.5"
        pathLength={1}
        data-draw
      />
      <path
        d="M900 130C1040 92 1180 88 1320 110C1370 118 1410 128 1440 140"
        stroke={GREEN}
        strokeOpacity="0.9"
        strokeWidth="1.7"
        strokeLinecap="round"
        pathLength={1}
        data-flow
        style={{ animationDuration: '21s' }}
      />

      <Node x={900} y={130} r={3.2} />
      <circle cx="1320" cy="110" r="4" fill={BLUE} fillOpacity="0.85" />
      <circle cx="40" cy="60" r="3" fill={GREEN} fillOpacity="0.9" />
    </Frame>
  )
}

/* ---------------------------------------------------------------------------
   Contact — signal rings leaving a point, with one connector to the copy.
   --------------------------------------------------------------------------- */
export function ContactHeroArt() {
  return (
    <Frame viewBox="0 0 1440 460">
      {/* A short signal line and one ring pair sit at the right of the copy. */}
      <path
        d="M1180 150C1270 130 1350 128 1440 140"
        stroke={GREEN}
        strokeOpacity="0.8"
        strokeWidth="1.7"
        pathLength={1}
        data-draw
      />
      <path
        d="M1180 150C1270 130 1350 128 1440 140"
        stroke={BLUE}
        strokeWidth="2"
        pathLength={1}
        data-flow
        style={{ animationDuration: '17s' }}
      />
      <path
        d="M980 232H1240"
        stroke={BLUE}
        strokeOpacity="0.55"
        strokeWidth="1.3"
        pathLength={1}
        data-draw
      />
      {[1010, 1080, 1150, 1220].map((x, index) => (
        <path
          key={x}
          d={`M${x} 224V240`}
          stroke={index % 2 === 0 ? GREEN : BLUE}
          strokeOpacity="0.7"
          strokeWidth="1.2"
          pathLength={1}
          data-draw
        />
      ))}
      <g className="art-float" style={{ animationDuration: '9s' }}>
        <circle cx="1240" cy="150" r="34" stroke={GREEN} strokeOpacity="0.55" strokeWidth="1.2" />
        <circle cx="1240" cy="150" r="16" stroke={BLUE} strokeOpacity="0.55" strokeWidth="1.2" />
      </g>
      <Node x={980} y={232} r={3.2} />
      <circle cx="1240" cy="150" r="4" fill={BLUE} fillOpacity="0.8" />
      <Corners x={60} y={60} w={220} h={110} tone="green" opacity={0.4} />
    </Frame>
  )
}

/* ---------------------------------------------------------------------------
   Elections — a ballot path: a step up, a check turn and a marked box.
   --------------------------------------------------------------------------- */
export function ElectionsHeroArt() {
  return (
    <Frame viewBox="0 0 1440 440">
      <path
        d="M60 380H240L340 300H520L620 220H820L920 150H1120"
        stroke={GREEN}
        strokeOpacity="0.55"
        strokeWidth="1.8"
        pathLength={1}
        data-draw
      />
      <path
        d="M60 380H240L340 300H520L620 220H820L920 150H1120"
        stroke={GREEN}
        strokeOpacity="0.8"
        strokeWidth="1.8"
        strokeLinecap="round"
        pathLength={1}
        data-flow
        style={{ animationDuration: '20s' }}
      />
      <path
        d="M60 410H260L360 330H540L640 250H840L940 180H1140"
        stroke={BLUE}
        strokeOpacity="0.32"
        strokeWidth="1.2"
        pathLength={1}
        data-draw
      />

      <path d="M1180 130H1360V300H1180Z" stroke={BLUE} strokeOpacity="0.4" strokeWidth="1.2" pathLength={1} data-draw />
      <path d="M1210 212L1246 246L1320 174" stroke={GREEN} strokeOpacity="0.8" strokeWidth="1.8" strokeLinecap="round" pathLength={1} data-draw />

      <Node x={240} y={380} r={3} />
      <Node x={620} y={220} tone="blue" r={3.2} />
      <Node x={1120} y={150} r={3.4} />
    </Frame>
  )
}

/* ---------------------------------------------------------------------------
   Directory (students, alumni, members hub) — a roster rail of ticks.
   --------------------------------------------------------------------------- */
export function DirectoryHeroArt() {
  return (
    <Frame viewBox="0 0 1440 380">
      <path d="M130 60V330" stroke={GREEN} strokeOpacity="0.8" strokeWidth="1.6" pathLength={1} data-draw />
      {[60, 114, 168, 222, 276, 330].map((y, index) => (
        <path
          key={y}
          d={`M130 ${y}H${index % 2 === 0 ? 200 : 176}`}
          stroke={index % 2 === 0 ? GREEN : BLUE}
          strokeOpacity="0.75"
          strokeWidth="1.3"
          pathLength={1}
          data-draw
        />
      ))}

      <path
        d="M760 300C900 262 1040 250 1180 270C1270 283 1330 300 1400 320"
        stroke={BLUE}
        strokeOpacity="0.55"
        strokeWidth="1.4"
        pathLength={1}
        data-draw
      />
      <path
        d="M760 300C900 262 1040 250 1180 270C1270 283 1330 300 1400 320"
        stroke={GREEN}
        strokeOpacity="0.9"
        strokeWidth="1.7"
        strokeLinecap="round"
        pathLength={1}
        data-flow
        style={{ animationDuration: '19s' }}
      />
      <g className="art-float hidden sm:inline" style={{ animationDuration: '10s' }}>
        <circle cx="1200" cy="118" r="44" stroke={GREEN} strokeOpacity="0.55" strokeWidth="1.2" />
        <circle cx="1200" cy="118" r="20" stroke={BLUE} strokeOpacity="0.55" strokeWidth="1.2" />
        <circle cx="1200" cy="118" r="3.4" fill={GREEN} fillOpacity="0.85" />
      </g>
      <Node x={760} y={300} r={3.2} />
    </Frame>
  )
}

/* ---------------------------------------------------------------------------
   Intro art for public record pages (news, events, elections, RSVP, member
   profile, verification). Two variants keep the pages distinct.
   --------------------------------------------------------------------------- */
export function IntroArt({ variant = 'wave' }: { variant?: 'wave' | 'compass' }) {
  if (variant === 'compass') {
    return (
      <Frame viewBox="0 0 1440 420">
        <path
          d="M1050 380C1050 230 1170 108 1330 92"
          stroke={GREEN}
          strokeOpacity="0.55"
          strokeWidth="1.8"
          pathLength={1}
          data-draw
        />
        <path
          d="M1050 380C1050 230 1170 108 1330 92"
          stroke={GREEN}
          strokeOpacity="0.8"
          strokeWidth="1.8"
          pathLength={1}
          data-flow
          style={{ animationDuration: '19s' }}
        />
        <path
          d="M1108 380C1108 260 1208 160 1330 146"
          stroke={BLUE}
          strokeOpacity="0.4"
          strokeWidth="1.3"
          pathLength={1}
          data-draw
        />
        <circle cx="1330" cy="92" r="28" stroke={BLUE} strokeOpacity="0.45" strokeWidth="1.2" />
        <circle cx="1330" cy="92" r="3.4" fill={BLUE} fillOpacity="0.85" />
        <path d="M60 360H300" stroke={BLUE} strokeOpacity="0.35" strokeWidth="1.2" pathLength={1} data-draw />
        <path d="M60 330H210" stroke={GREEN} strokeOpacity="0.45" strokeWidth="1.2" pathLength={1} data-draw />
        <Node x={300} y={360} r={3} />
      </Frame>
    )
  }

  return (
    <Frame viewBox="0 0 1440 380">
      <path
        d="M60 300C240 300 360 190 560 190C760 190 860 286 1060 286C1180 286 1280 232 1400 200"
        stroke={GREEN}
        strokeOpacity="0.5"
        strokeWidth="1.7"
        pathLength={1}
        data-draw
      />
      <path
        d="M60 300C240 300 360 190 560 190C760 190 860 286 1060 286C1180 286 1280 232 1400 200"
        stroke={GREEN}
        strokeOpacity="0.8"
        strokeWidth="1.7"
        strokeLinecap="round"
        pathLength={1}
        data-flow
        style={{ animationDuration: '18s' }}
      />
      <path
        d="M60 330C250 330 380 222 570 222C770 222 880 316 1070 316C1190 316 1290 262 1400 232"
        stroke={BLUE}
        strokeOpacity="0.34"
        strokeWidth="1.2"
        pathLength={1}
        data-draw
      />
      <g className="art-float" style={{ animationDuration: '10s' }}>
        <circle cx="1200" cy="118" r="38" stroke={BLUE} strokeOpacity="0.4" strokeWidth="1.1" />
        <circle cx="1200" cy="118" r="3.4" fill={GREEN} fillOpacity="0.85" />
      </g>
      <Node x={560} y={190} r={3.2} />
      <Node x={1060} y={286} tone="blue" r={3} />
      <Corners x={680} y={70} w={250} h={90} tone="blue" opacity={0.35} len={18} />
    </Frame>
  )
}

/* A quiet second motif for the lower sections that used the large filled
   fields. It is a line group only: no fills, no clip paths, no big blocks. */
export function SectionLines({
  variant = 'weave',
  className,
}: {
  variant?: 'weave' | 'rail' | 'arc'
  className?: string
}) {
  return (
    <div className={cn('pointer-events-none absolute', className)} aria-hidden>
      {/* Desktop keeps the full line group. Phones get one short, proportioned
          motif so the drawing is not squeezed into a narrow band. */}
      <div className="hidden h-full w-full sm:block">
        <SectionLinesBody variant={variant} />
      </div>
      <div className="motion absolute left-0 top-0 h-8 w-36 sm:hidden">
        <svg viewBox="0 0 144 32" preserveAspectRatio="xMinYMid meet" fill="none" className="h-full w-full">
          {variant === 'rail' ? (
            <>
              <path d="M0 24H140" stroke={GREEN} strokeOpacity="0.45" strokeWidth="1.3" data-draw pathLength={1} />
              {[30, 66, 102].map((x) => (
                <path key={x} d={`M${x} 16V30`} stroke={BLUE} strokeOpacity="0.4" strokeWidth="1.2" data-draw pathLength={1} />
              ))}
              <circle cx="140" cy="24" r="2.4" fill={GREEN} />
            </>
          ) : variant === 'arc' ? (
            <>
              <path d="M2 30C24 6 52 4 76 10C104 18 124 24 142 28" stroke={GREEN} strokeOpacity="0.5" strokeWidth="1.4" data-draw pathLength={1} />
              <path d="M2 30C24 6 52 4 76 10C104 18 124 24 142 28" stroke={GREEN} strokeOpacity="0.8" strokeWidth="1.4" data-flow pathLength={1} style={{ animationDuration: '16s' }} />
              <circle cx="76" cy="10" r="2.4" fill={BLUE} />
            </>
          ) : (
            <>
              <path d="M0 22C24 22 32 10 54 10C80 10 86 22 108 22C124 22 132 16 144 12" stroke={GREEN} strokeOpacity="0.5" strokeWidth="1.4" data-draw pathLength={1} />
              <path d="M0 22C24 22 32 10 54 10C80 10 86 22 108 22C124 22 132 16 144 12" stroke={GREEN} strokeOpacity="0.8" strokeWidth="1.4" data-flow pathLength={1} style={{ animationDuration: '17s' }} />
              <circle cx="54" cy="10" r="2.4" fill={BLUE} />
            </>
          )}
        </svg>
      </div>
    </div>
  )
}

function SectionLinesBody({ variant }: { variant: 'weave' | 'rail' | 'arc' }) {
  if (variant === 'rail') {
    return (
      <Frame viewBox="0 0 1200 300">
        <path d="M40 220H1160" stroke={GREEN} strokeOpacity="0.35" strokeWidth="1.2" pathLength={1} data-draw />
        {[120, 280, 440, 600, 760, 920, 1080].map((x, index) => (
          <path
            key={x}
            d={`M${x} ${index % 3 === 0 ? 186 : 200}V236`}
            stroke={index % 3 === 0 ? GREEN : BLUE}
            strokeOpacity={index % 3 === 0 ? 0.55 : 0.3}
            strokeWidth="1.2"
            pathLength={1}
            data-draw
          />
        ))}
        <path
          d="M40 220H1160"
          stroke={GREEN}
          strokeOpacity="0.7"
          strokeWidth="1.5"
          pathLength={1}
          data-flow
          style={{ animationDuration: '20s' }}
        />
      </Frame>
    )
  }

  if (variant === 'arc') {
    return (
      <Frame viewBox="0 0 1200 320">
        <path
          d="M40 300C180 120 360 40 600 40C840 40 1020 120 1160 300"
          stroke={BLUE}
          strokeOpacity="0.35"
          strokeWidth="1.4"
          pathLength={1}
          data-draw
        />
        <path
          d="M120 300C260 160 420 96 600 96C780 96 940 160 1080 300"
          stroke={GREEN}
          strokeOpacity="0.55"
          strokeWidth="1.4"
          pathLength={1}
          data-draw
        />
        <path
          d="M120 300C260 160 420 96 600 96C780 96 940 160 1080 300"
          stroke={GREEN}
          strokeOpacity="0.75"
          strokeWidth="1.5"
          pathLength={1}
          data-flow
          style={{ animationDuration: '23s' }}
        />
        <circle cx={600} cy={96} r="4" fill={GREEN} fillOpacity="0.8" />
        <circle cx={600} cy={40} r="3" fill={BLUE} fillOpacity="0.7" />
      </Frame>
    )
  }

  return (
    <Frame viewBox="0 0 1200 300">
      <path
        d="M-10 250C160 240 260 140 420 140C600 140 660 230 820 220C980 210 1060 130 1210 120"
        stroke={GREEN}
        strokeOpacity="0.45"
        strokeWidth="1.5"
        pathLength={1}
        data-draw
      />
      <path
        d="M-10 250C160 240 260 140 420 140C600 140 660 230 820 220C980 210 1060 130 1210 120"
        stroke={GREEN}
        strokeOpacity="0.7"
        strokeWidth="1.5"
        pathLength={1}
        data-flow
        style={{ animationDuration: '18s' }}
      />
      <path
        d="M-10 280C170 270 280 176 440 176C610 176 680 262 840 252C1000 242 1080 166 1210 156"
        stroke={BLUE}
        strokeOpacity="0.3"
        strokeWidth="1.2"
        pathLength={1}
        data-draw
      />
      <path d="M60 60H220" stroke={BLUE} strokeOpacity="0.3" strokeWidth="1.1" pathLength={1} data-draw />
      <circle cx="420" cy="140" r="3.2" fill={GREEN} fillOpacity="0.8" />
      <circle cx="820" cy="220" r="3" fill={BLUE} fillOpacity="0.7" />
    </Frame>
  )
}
