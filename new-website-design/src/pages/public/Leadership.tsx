import { JoinBand } from '../../components/site/primitives'
import { LeadershipGrid, LeadershipPortrait } from '../../components/site/LeadershipProfile'
import { LeadershipStructure } from '../../components/site/LeadershipStructure'
import { cn } from '../../lib/utils'
import {
  CHAIRPERSON,
  EXECUTIVE_COMMITTEE,
  LEADERSHIP_SESSION,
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
      {/* Editorial introduction: chairperson portrait on the left, title on the right. */}
      <section className="container-editorial py-10 lg:py-16">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)] lg:items-center lg:gap-16">
          <figure
            className="w-full max-w-[420px]"
            data-reveal
            data-reveal-kind="image"
            style={{ transitionDelay: '120ms' }}
          >
            {CHAIRPERSON ? <LeadershipPortrait member={CHAIRPERSON} eager /> : null}
            {CHAIRPERSON && !CHAIRPERSON.portrait ? (
              <figcaption className="mt-2 text-[0.625rem] leading-5 text-ink-400">
                Chairperson portrait to be supplied.
              </figcaption>
            ) : null}
          </figure>

          <div className="min-w-0">
            <h1 className="text-display-lg text-ink-950" data-reveal>
              Our Leadership Team
            </h1>
            <p
              className="mt-4 max-w-[52ch] text-lead text-ink-600"
              data-reveal
              style={{ transitionDelay: '100ms' }}
            >
              Meet the people guiding our community, coordinating our initiatives and helping shape the future of
              technology at KIUT. Academic year {LEADERSHIP_SESSION}.
            </p>
            <p
              className="mt-6 max-w-[52ch] text-[0.6875rem] leading-5 text-ink-400"
              data-reveal
              style={{ transitionDelay: '180ms' }}
            >
              {SAMPLE_PORTRAIT_NOTE}
            </p>
          </div>
        </div>
      </section>

      {/* Executive committee. */}
      <section className="section" id="executive-committee">
        <div className="container-editorial">
          <div data-reveal>
            <SectionHeading
              title="Executive Committee"
              description="Providing leadership, direction and oversight for KIUT Digital Club."
            />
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
