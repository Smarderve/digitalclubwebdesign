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

      {/* Executive committee. The hero's cut edge opens into this section. */}
      <section className="section relative pt-20 sm:pt-24 lg:pt-28" id="executive-committee">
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

      {/* Operational departments. */}
      <section className="section pt-0" id="teams">
        <div className="container-editorial">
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

      {/* Leadership structure, drawn as one continuous chart. */}
      <section className="section pt-0" id="structure">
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
