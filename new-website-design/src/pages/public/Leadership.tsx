import type { CSSProperties } from 'react'
import { JoinBand } from '../../components/site/primitives'
import { LeadershipGrid } from '../../components/site/LeadershipProfile'
import { LeadershipHero } from '../../components/site/LeadershipHero'
import { LeadershipStructure } from '../../components/site/LeadershipStructure'
import { cn } from '../../lib/utils'
import {
  EXECUTIVE_COMMITTEE,
  LEADERSHIP_TEAMS,
  SAMPLE_PORTRAIT_NOTE,
  membersByDepartment,
} from '../../data/leadership'

const delay = (ms: number) => ({ '--lead-delay': `${ms}ms` }) as CSSProperties

/** Centred heading used by every section: a title and one short description. */
function SectionHeading({
  title,
  description,
  className,
}: {
  title: string
  description?: string
  className?: string
}) {
  return (
    <div className={cn('mx-auto max-w-[62ch] text-center', className)}>
      <h2 className="text-display-md text-ink-950">{title}</h2>
      {description ? (
        <p className="mx-auto mt-3 max-w-[54ch] text-[0.9375rem] leading-7 text-ink-600">{description}</p>
      ) : null}
    </div>
  )
}

/**
 * A contour that opens the Executive Committee section. It draws once, when the
 * section enters the viewport, and then stays still.
 */
function CommitteeArc() {
  return (
    <div data-reveal className="lead-scroll-draw pointer-events-none absolute inset-x-0 top-0 hidden h-[110px] sm:block">
      <svg aria-hidden viewBox="0 0 1200 110" preserveAspectRatio="none" className="h-full w-full" fill="none">
        <path
          d="M-20 86 C 210 26 430 22 640 54 C 850 86 1028 64 1220 20"
          stroke="rgb(var(--brand-600) / 0.4)"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
        <path
          d="M-20 106 C 240 52 462 48 662 78 C 872 108 1040 90 1220 54"
          stroke="rgb(var(--brand-blue) / 0.3)"
          strokeWidth="1"
          strokeLinecap="round"
          style={delay(180)}
        />
        <circle cx="1220" cy="20" r="4" fill="rgb(var(--brand-600))" style={delay(1250)} />
        <circle
          cx="1220"
          cy="20"
          r="10"
          fill="none"
          stroke="rgb(var(--brand-600) / 0.4)"
          style={delay(1350)}
        />
      </svg>
    </div>
  )
}

/**
 * One line carries the eye from the executive committee into the teams it
 * supports. It runs across the top of the section and ends on a single node.
 */
function TeamsBridge() {
  return (
    <div data-reveal className="lead-scroll-draw pointer-events-none absolute inset-x-0 top-0 h-[120px]">
      <svg aria-hidden viewBox="0 0 1200 120" preserveAspectRatio="none" className="h-full w-full" fill="none">
        <path
          d="M-10 96 C 240 96 420 46 620 44 C 820 42 980 74 1140 58"
          stroke="rgb(var(--brand-600) / 0.26)"
          strokeWidth="1.1"
          strokeLinecap="round"
        />
        <path
          d="M620 44 C 700 44 760 52 820 66"
          stroke="rgb(var(--brand-blue) / 0.34)"
          strokeWidth="1"
          strokeLinecap="round"
          style={delay(520)}
        />
        <circle cx="1140" cy="58" r="3" fill="rgb(var(--brand-600) / 0.6)" style={delay(1500)} />
      </svg>
    </div>
  )
}

export function Leadership() {
  return (
    <>
      <LeadershipHero />

      {/* Executive committee. Light neutral surface, opened by one drawn contour. */}
      <section className="section relative overflow-hidden bg-surface-2" id="executive-committee">
        <CommitteeArc />
        <div className="container-editorial relative">
          <div data-reveal>
            <SectionHeading
              title="Executive Committee"
              description="Providing leadership, direction and oversight for KIUT Digital Club."
            />
            <p className="mx-auto mt-4 max-w-[54ch] text-center text-[0.6875rem] leading-5 text-ink-400">
              {SAMPLE_PORTRAIT_NOTE}
            </p>
          </div>
          <div className="mt-12">
            <LeadershipGrid members={EXECUTIVE_COMMITTEE} columns="executive" />
          </div>
        </div>
      </section>

      {/* Operational departments. White surface, entered along one drawn line. */}
      <section className="section relative overflow-hidden bg-surface pt-16 sm:pt-20 lg:pt-24" id="teams">
        <TeamsBridge />
        <div className="container-editorial relative">
          <div data-reveal>
            <SectionHeading
              title="Our Teams"
              description="The teams responsible for coordinating projects, communication and the activities that bring Digital Club initiatives to life."
            />
          </div>

          <div className="mt-14 space-y-14 lg:space-y-16">
            {LEADERSHIP_TEAMS.map((team) => {
              const members = membersByDepartment(team.department)
              return (
                <div key={team.id} id={team.id}>
                  <div className="mx-auto max-w-[52ch] text-center" data-reveal>
                    <h3 className="text-h3 text-ink-950">{team.title}</h3>
                    <p className="mt-2 text-[0.8125rem] leading-6 text-ink-500">{team.description}</p>
                  </div>
                  <div className="mt-8">
                    <LeadershipGrid members={members} />
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Leadership structure. The surface steps into a pale brand tint, held by
          one curved boundary rather than a divider rule. */}
      <section className="section relative bg-canvas pt-20 lg:pt-24" id="structure">
        <svg
          aria-hidden
          viewBox="0 0 1440 72"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-x-0 -top-[70px] h-[72px] w-full fill-canvas"
        >
          <path d="M0 72 L1440 72 L1440 26 C1120 58 900 6 620 26 C400 42 200 56 0 34 Z" />
        </svg>
        <div className="container-editorial">
          <div data-reveal>
            <SectionHeading
              title="Leadership Structure"
              description="The executive positions in the order the club published them, followed by the operational teams that support them."
            />
          </div>
          <div className="mt-12 lg:mt-14">
            <LeadershipStructure />
          </div>
        </div>
      </section>

      {/* Closing. No chairperson statement is published, because none was supplied. */}
      <div data-reveal>
        <JoinBand
          title="Be Part of Our Community"
          description="Discover opportunities to learn, collaborate and build through technology."
          primary={{ label: 'Join the club', to: '/auth/register' }}
          secondary={{ label: 'About the club', to: '/about' }}
        />
      </div>
    </>
  )
}

export default Leadership
