import { cn } from '../../lib/utils'

/**
 * Authored editorial artwork for public page backgrounds.
 *
 * The artwork lives in public/illustrations as composed SVG scenes. This
 * component only handles placement, cropping and motion; it deliberately
 * contains no placeholder people, icon geometry or diagrammatic stand-ins.
 */

export type ArtSceneName =
  | 'coding'
  | 'security'
  | 'design'
  | 'network'
  | 'robotics'
  | 'presentation'
  | 'study'
  | 'hackathon'
  | 'campus'
  | 'community'
  | 'belonging'
  | 'systems'
  | 'workshop'

const assetByScene: Record<ArtSceneName, string> = {
  coding: '/illustrations/collaboration.svg',
  security: '/illustrations/systems.svg',
  design: '/illustrations/workshop.svg',
  network: '/illustrations/systems.svg',
  robotics: '/illustrations/workshop.svg',
  presentation: '/illustrations/community.svg',
  study: '/illustrations/collaboration.svg',
  hackathon: '/illustrations/community.svg',
  campus: '/illustrations/belonging.svg',
  community: '/illustrations/community.svg',
  belonging: '/illustrations/belonging.svg',
  systems: '/illustrations/systems.svg',
  workshop: '/illustrations/workshop.svg',
}

/** Positions a composed scene behind page content without adding it to the reading order. */
export function ArtBackdrop({
  scene,
  className,
  tone = 'soft',
  flip = false,
  motion = true,
}: {
  scene: ArtSceneName
  className?: string
  tone?: 'soft' | 'medium' | 'strong'
  flip?: boolean
  motion?: boolean
}) {
  return (
    <div
      aria-hidden
      className={cn(
        'art-atmosphere pointer-events-none absolute select-none',
        tone === 'soft' && 'opacity-[0.09]',
        tone === 'medium' && 'opacity-[0.14]',
        tone === 'strong' && 'opacity-[0.2]',
        flip && '-scale-x-100',
        className,
      )}
    >
      <img
        src={assetByScene[scene]}
        alt=""
        className={cn('art-scene art-asset h-auto w-full', motion && 'art-drift')}
      />
    </div>
  )
}
