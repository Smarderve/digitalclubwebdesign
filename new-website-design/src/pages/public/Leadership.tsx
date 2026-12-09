import { JoinBand } from '../../components/site/primitives'
import { LeadershipGrid, LeadershipPortrait } from '../../components/site/LeadershipProfile'
import {
  CHAIRPERSON,
  EXECUTIVE_COMMITTEE,
  LEADERSHIP_SESSION,
  LEADERSHIP_TEAMS,
  membersByDepartment,
} from '../../data/leadership'

/** Section heading used by the directory: a title and one short description. */
function DirectoryHeading({ title, description }: { title: string; description: string }) {
  return (
    <div className="max-w-[62ch]">
      <h2 className="text-display-md text-ink-950">{title}</h2>
      <p className="mt-3 text-[0.9375rem] leading-7 text-ink-600">{description}</p>
    </div>
  )
}

export function Leadership() {
  return (
    <>
      {/* 01 — Editorial introduction: portrait on the left, title on the right. */}
      <section className="border-b border-line">
        <div className="container-editorial py-10 lg:py-16">
          <div className="grid gap-8 lg:grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)] lg:items-center lg:gap-16">
            <figure className="w-full max-w-[420px]">
              {CHAIRPERSON ? <LeadershipPortrait member={CHAIRPERSON} eager /> : null}
              {CHAIRPERSON && !CHAIRPERSON.portrait ? (
                <figcaption className="mt-2 text-[0.625rem] leading-5 text-ink-400">
                  Chairperson portrait to be supplied.
                </figcaption>
              ) : null}
            </figure>

            <div className="min-w-0">
              <p className="font-mono text-[0.625rem] uppercase tracking-[0.16em] text-ink-500">
                KIUT Digital Club · Academic year {LEADERSHIP_SESSION}
              </p>
              <h1 className="mt-4 text-display-lg text-ink-950">Our Leadership Team</h1>
              <p className="mt-4 max-w-[52ch] text-lead text-ink-600">
                Meet the people guiding our community, coordinating our initiatives and helping shape the future of
                technology at KIUT.
              </p>
              <div aria-hidden className="mt-8 h-px w-16 bg-brand-500" />
            </div>
          </div>
        </div>
      </section>

      {/* 02 — Executive committee. */}
      <section className="border-b border-line" id="executive-committee" data-reveal>
        <div className="container-editorial py-12 lg:py-16">
          <DirectoryHeading
            title="Executive Committee"
            description="Providing leadership, direction and oversight for KIUT Digital Club."
          />
          <div className="mt-10">
            <LeadershipGrid members={EXECUTIVE_COMMITTEE} columns="executive" />
          </div>
        </div>
      </section>

      {/* 03 — Operational departments, separated by rules and whitespace. */}
      <section className="border-b border-line" id="teams" data-reveal>
        <div className="container-editorial pt-12 lg:pt-16">
          <DirectoryHeading
            title="Our Teams"
            description="Meet the teams responsible for coordinating projects, communication and the activities that bring Digital Club initiatives to life."
          />
        </div>

        {LEADERSHIP_TEAMS.map((team, index) => {
          const members = membersByDepartment(team.department)
          return (
            <div key={team.id} className="container-editorial">
              <div
                className={`grid gap-8 border-t border-line py-10 first:border-t-0 lg:grid-cols-[minmax(0,0.42fr)_minmax(0,1fr)] lg:gap-14 ${
                  index === 0 ? 'mt-10' : ''
                }`}
                id={team.id}
              >
                <div className="min-w-0">
                  <p className="font-mono text-[0.625rem] text-brand-700">
                    {String(index + 1).padStart(2, '0')}
                  </p>
                  <h3 className="mt-2 text-h3 text-ink-950">{team.title}</h3>
                  <p className="mt-2 max-w-[42ch] text-[0.8125rem] leading-6 text-ink-500">{team.description}</p>
                </div>
                <div className="min-w-0">
                  <LeadershipGrid members={members} />
                </div>
              </div>
            </div>
          )
        })}
        <div className="pb-12 lg:pb-16" />
      </section>

      {/* 04 — Leadership structure, kept compact. */}
      <section className="border-b border-line bg-canvas/50" id="structure" data-reveal>
        <div className="container-editorial py-12 lg:py-16">
          <div className="grid gap-10 lg:grid-cols-[minmax(0,0.42fr)_minmax(0,1fr)] lg:gap-14">
            <DirectoryHeading
              title="Leadership Structure"
              description="The executive positions in the order the club presented them, followed by the operational teams that support them."
            />

            <div className="min-w-0">
              <ol className="relative ml-1.5 border-l border-brand-400 pl-6">
                {EXECUTIVE_COMMITTEE.map((member) => (
                  <li key={member.id} className="relative py-3">
                    <span
                      aria-hidden
                      className="absolute -left-[27.5px] top-[1.35rem] h-2 w-2 rounded-full border border-brand-500 bg-surface"
                    />
                    <p className="font-mono text-[0.5625rem] uppercase tracking-[0.16em] text-ink-500">
                      {member.position}
                    </p>
                    <p className="mt-0.5 text-[0.9375rem] font-medium text-ink-950">{member.fullName}</p>
                  </li>
                ))}
              </ol>

              <div className="mt-6 border-t border-line pt-5">
                <p className="font-mono text-[0.5625rem] uppercase tracking-[0.16em] text-ink-500">
                  Operational departments
                </p>
                <ul className="mt-3 grid grid-cols-2 gap-x-5 gap-y-2 sm:grid-cols-4">
                  {LEADERSHIP_TEAMS.map((team) => (
                    <li key={team.id} className="text-[0.8125rem] leading-6 text-ink-700">
                      {team.title}
                    </li>
                  ))}
                </ul>
              </div>

              <p className="mt-5 max-w-[62ch] text-[0.6875rem] leading-5 text-ink-400">
                The chart above reproduces the order published by the club. Reporting lines between the operational
                departments are not confirmed.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 05 — Closing. No fabricated chairperson statement is published here. */}
      <JoinBand
        eyebrow="Join the community"
        title="Be Part of Our Community"
        description="Discover opportunities to learn, collaborate and build through technology."
        primary={{ label: 'Join the club', to: '/auth/register' }}
        secondary={{ label: 'About the club', to: '/about' }}
      />
    </>
  )
}

export default Leadership
