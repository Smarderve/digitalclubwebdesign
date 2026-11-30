import { ArrowRight, ArrowUpRight, LayoutDashboard } from 'lucide-react'
import { ButtonLink } from '../ui/button'
import { clubMedia, media, type HeroMedia } from './hero'
import { homeForRole, useAuth } from '../../context/AuthContext'
import { cn } from '../../lib/utils'

/**
 * Home hero — an editorial photograph collage.
 *
 * The headline and copy sit on the left and are centred against the image
 * composition on wide screens. The photographs are real club records; no
 * decorative line work or floating backing shapes are added around them.
 */

/* Club photography: students at the DevFest and API Conference 2026 events. */
const portraitLead = clubMedia(
  '/images/club/devfest-students',
  'KIUT Digital Club students together at the DevFest 2026 event',
)
const codeDetail = media('/images/development/code-screen', 'A screen showing program code')
const labWide = clubMedia(
  '/images/club/api-conference-2026',
  'Club members at the API Conference 2026',
  [600, 900],
)
const hardwareDetail = clubMedia('/images/club/devfest-steps', 'KIUT Digital Club members after a DevFest event')

function HeroImageFrame({
  image,
  sizes,
  ratio,
  priority,
  radius = 'rounded-[3px]',
  fill,
  className,
}: {
  image: HeroMedia
  sizes: string
  /** Fixed aspect ratio for frames that size themselves. */
  ratio?: string
  /** Fill the parent cell instead of using an aspect ratio. */
  fill?: boolean
  priority?: boolean
  radius?: string
  className?: string
}) {
  return (
    <div className={cn('relative', fill && 'h-full min-h-0', className)}>
      <div className={cn('media-zoom relative overflow-hidden bg-ink-100', radius, fill && 'h-full')}>
        <img
          src={image.src}
          srcSet={image.srcSet}
          sizes={sizes}
          alt={image.alt}
          loading={priority ? 'eager' : 'lazy'}
          decoding={priority ? 'sync' : 'async'}
          className={cn('block w-full object-cover', fill ? 'h-full' : ratio)}
        />
      </div>
    </div>
  )
}

/**
 * Stacked mosaic for phones and tablets, where the image column is too narrow
 * for the layered desktop collage. Laid out in normal flow so no photograph can
 * be clipped or drift outside the viewport.
 */
function HeroStackedCollage() {
  return (
    <div className="grid gap-3 lg:hidden">
      <HeroImageFrame
        image={labWide}
        sizes="92vw"
        ratio="aspect-[16/10]"
        priority
        radius="rounded-[3px]"
      />
      <div className="grid aspect-[3/2] grid-cols-[0.97fr_1.03fr] gap-3">
        <HeroImageFrame fill image={portraitLead} sizes="45vw" priority />
        <div className="grid min-h-0 grid-rows-[1.15fr_1fr] gap-3">
          <HeroImageFrame fill image={codeDetail} sizes="45vw" />
          <HeroImageFrame fill image={hardwareDetail} sizes="45vw" />
        </div>
      </div>
    </div>
  )
}

/**
 * Four photographs in a static editorial grid. Only shown from 1024px up,
 * where the column is wide enough for the lead image to carry the composition.
 */
function HeroImageCollage() {
  return (
    <div className="hidden gap-3 lg:grid">
      <HeroImageFrame
        image={labWide}
        sizes="(min-width: 1024px) 46vw, 92vw"
        ratio="aspect-[16/9]"
        priority
      />
      <div className="grid grid-cols-2 gap-3">
        <HeroImageFrame
          image={portraitLead}
          sizes="(min-width: 1024px) 23vw, 45vw"
          ratio="aspect-[4/3]"
          priority
        />
        <div className="grid gap-3">
          <HeroImageFrame
            image={codeDetail}
            sizes="(min-width: 1024px) 23vw, 45vw"
            ratio="aspect-[16/7]"
          />
          <HeroImageFrame
            image={hardwareDetail}
            sizes="(min-width: 1024px) 23vw, 45vw"
            ratio="aspect-[16/7]"
          />
        </div>
      </div>
    </div>
  )
}

function HeroCopy() {
  const { user } = useAuth()

  return (
    <div className="max-w-[620px]">
      <h1 className="max-w-[20ch] text-[2.125rem] font-semibold leading-[1.18] tracking-[-0.03em] text-ink-950 sm:text-[2.625rem] lg:text-[clamp(3rem,3.55vw,3.5rem)] lg:leading-[1.12]">
        Technology is better when we explore it together.
      </h1>

      <p className="mt-7 max-w-[46ch] text-[1rem] leading-7 text-ink-600">
        KIUT Digital Club brings students together to explore technology, exchange ideas, develop practical skills and
        collaborate on projects, competitions and creative initiatives.
      </p>

      <div className="mt-8 flex flex-wrap items-center gap-x-3 gap-y-2">
        {user ? (
          <ButtonLink to={homeForRole(user.role)} size="lg" iconRight={<LayoutDashboard className="h-4 w-4" />}>
            Open dashboard
          </ButtonLink>
        ) : (
          <ButtonLink to="/auth/register" size="lg" iconRight={<ArrowRight className="h-4 w-4" />}>
            Join the club
          </ButtonLink>
        )}
        <ButtonLink to="/about" variant="ghost" size="lg" iconRight={<ArrowUpRight className="h-4 w-4" />}>
          How the club works
        </ButtonLink>
      </div>
    </div>
  )
}

export function HomeHero() {
  return (
    <section className="relative isolate flex min-h-[calc(100svh-4.25rem)] flex-col justify-center overflow-hidden border-b border-line bg-surface pb-12 pt-12 sm:min-h-[calc(100svh-5rem)] sm:pb-14 sm:pt-14 lg:py-14">
      <div className="container-editorial w-full">
        <div className="grid gap-y-8 md:grid-cols-[minmax(0,0.86fr)_minmax(0,1.14fr)] md:items-center md:gap-x-10 lg:gap-x-16">
          <div className="md:col-start-1">
            <HeroCopy />
          </div>

          <div className="w-full min-w-0 md:col-start-2">
            <HeroStackedCollage />
            <HeroImageCollage />
          </div>
        </div>
      </div>
    </section>
  )
}
