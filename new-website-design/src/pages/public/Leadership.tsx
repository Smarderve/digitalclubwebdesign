import { LeadershipGrid } from '../../components/site/LeadershipProfile'
import { LeadershipHero } from '../../components/site/LeadershipHero'
import { LeadershipStructure } from '../../components/site/LeadershipStructure'
import {
  EXECUTIVE_COMMITTEE,
  LEADERSHIP_TEAMS,
  SAMPLE_PORTRAIT_NOTE,
  membersByDepartment,
} from '../../data/leadership'

export function Leadership() {
  return (
    <>
      <LeadershipHero />

      {/* Executive committee: a white editorial directory with generous air. */}
      <section className="section border-b border-line bg-surface" id="executive-committee">
        <div className="container-editorial">
          <div className="max-w-[46ch]" data-reveal>
            <h2 className="text-[clamp(1.5rem,2.4vw,2rem)] font-semibold leading-[1.15] tracking-[-0.02em] text-ink-950">
              Executive Committee
            </h2>
            <p className="mt-3 text-[0.9375rem] leading-7 text-ink-600">
              Providing leadership, direction and oversight for KIUT Digital Club.
            </p>
            <p className="mt-3 text-[0.6875rem] leading-5 text-ink-400">{SAMPLE_PORTRAIT_NOTE}</p>
          </div>

          <div className="mt-12 lg:mt-14" data-reveal>
            <LeadershipGrid members={EXECUTIVE_COMMITTEE} columns="executive" />
          </div>
        </div>
      </section>

      {/* Operational departments: one directory, split by a rule per team. */}
      <section className="section bg-surface" id="teams">
        <div className="container-editorial">
          <div className="max-w-[52ch]" data-reveal>
            <h2 className="text-[clamp(1.5rem,2.4vw,2rem)] font-semibold leading-[1.15] tracking-[-0.02em] text-ink-950">
              Our Teams
            </h2>
            <p className="mt-3 text-[0.9375rem] leading-7 text-ink-600">
              The teams responsible for coordinating projects, communication and the activities that bring Digital
              Club initiatives to life.
            </p>
          </div>

          <div className="mt-10 border-t border-line">
            {LEADERSHIP_TEAMS.map((team) => {
              const members = membersByDepartment(team.department)
              return (
                <div
                  key={team.id}
                  id={team.id}
                  data-reveal
                  className="grid gap-6 border-b border-line py-10 lg:grid-cols-[minmax(0,0.72fr)_minmax(0,1.6fr)] lg:gap-14 lg:py-12"
                >
                  <div>
                    <h3 className="text-[1.0625rem] font-semibold leading-snug text-ink-950 sm:text-[1.125rem]">
                      {team.title}
                    </h3>
                    <p className="mt-2 max-w-[36ch] text-[0.8125rem] leading-6 text-ink-500">{team.description}</p>
                  </div>
                  <LeadershipGrid members={members} />
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Leadership structure: the same diagram, on the same white surface. */}
      <section className="section border-t border-line bg-surface" id="structure">
        <div className="container-editorial">
          <div className="max-w-[54ch]" data-reveal>
            <h2 className="text-[clamp(1.5rem,2.4vw,2rem)] font-semibold leading-[1.15] tracking-[-0.02em] text-ink-950">
              Leadership Structure
            </h2>
            <p className="mt-3 text-[0.9375rem] leading-7 text-ink-600">
              The executive positions in the order the club published them, followed by the operational teams that
              support them.
            </p>
          </div>
          <div className="mt-10 lg:mt-12" data-reveal>
            <LeadershipStructure />
          </div>
        </div>
      </section>
    </>
  )
}

export default Leadership
