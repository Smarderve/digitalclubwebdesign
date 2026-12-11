import type { CSSProperties } from 'react'
import { ButtonLink } from '../../components/ui/button'
import { LeadershipGrid } from '../../components/site/LeadershipProfile'
import { LeadershipHero } from '../../components/site/LeadershipHero'
import { LeadershipStructure } from '../../components/site/LeadershipStructure'
import {
  CommitteeBackdrop,
  CommunityArt,
  StructureField,
  TeamArch,
  TeamsField,
} from '../../components/site/LeadershipArt'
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

export function Leadership() {
  return (
    <>
      <LeadershipHero />

      {/* Executive committee. Neutral surface, held by a layered green and blue field. */}
      <section className="section relative overflow-hidden bg-surface" id="executive-committee">
        <CommitteeBackdrop />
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

      {/* Operational departments. Each group opens through its own arch. */}
      <section className="section relative overflow-hidden bg-surface pt-16 sm:pt-20 lg:pt-24" id="teams">
        <TeamsField />
        <div className="container-editorial relative">
          <div data-reveal>
            <SectionHeading
              title="Our Teams"
              description="The teams responsible for coordinating projects, communication and the activities that bring Digital Club initiatives to life."
            />
          </div>

          <div className="mt-14 space-y-14 lg:space-y-16">
            {LEADERSHIP_TEAMS.map((team, teamIndex) => {
              const members = membersByDepartment(team.department)
              return (
                <div key={team.id} id={team.id} className="relative">
                  <TeamArch index={teamIndex} />
                  <div className="relative mx-auto max-w-[52ch] text-center" data-reveal>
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

      {/* Leadership structure. The chart sits on two soft brand fields and a ring pair. */}
      <section className="section relative overflow-hidden border-t border-line bg-surface pt-20 lg:pt-24" id="structure">
        <StructureField />
        <div className="container-editorial relative">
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

      {/* Closing CTA. A composed green and blue field, not a flat band. */}
      <section
        className="relative overflow-hidden bg-surface"
        aria-labelledby="community-cta-title"
        id="community"
      >
        <CommunityArt />
        <div className="container-editorial relative py-16 sm:py-20 lg:py-24">
          <div data-reveal className="max-w-[34rem]">
            <p className="eyebrow">Community</p>
            <h2 id="community-cta-title" className="mt-3 text-display-md text-ink-950">
              Be Part of Our Community
            </h2>
            <p className="mt-4 text-lead leading-8 text-ink-700">
              Discover opportunities to learn, collaborate and build through technology.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink to="/auth/register" size="lg">
                Join the club
              </ButtonLink>
              <ButtonLink to="/about" variant="outline" size="lg">
                About the club
              </ButtonLink>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}

export default Leadership
