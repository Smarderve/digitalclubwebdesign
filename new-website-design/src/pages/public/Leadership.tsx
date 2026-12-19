import { ButtonLink } from '../../components/ui/button'
import { LeadershipDirectory } from '../../components/site/LeadershipProfile'
import { LeadershipHero } from '../../components/site/LeadershipHero'
import { LeadershipStructure } from '../../components/site/LeadershipStructure'
import { CommunityArt, StructureField } from '../../components/site/LeadershipArt'
import { LEADERSHIP_MEMBERS } from '../../data/leadership'

export function Leadership() {
  return (
    <>
      <LeadershipHero />

      {/* One continuous, rank-ordered portrait grid with the adjacent panel. */}
      <LeadershipDirectory members={LEADERSHIP_MEMBERS} />

      {/* Leadership structure. A full Digital Club Blue field with the chart drawn on top. */}
      <section className="section band-blue relative isolate overflow-hidden pt-20 lg:pt-24" id="structure">
        <StructureField />
        <div className="container-editorial relative">
          <div className="grid gap-4 lg:grid-cols-12 lg:items-end lg:gap-x-10" data-reveal>
            <h2 className="text-display-md text-ink-950 lg:col-span-7">Leadership structure</h2>
            <p className="max-w-[48ch] text-[0.9375rem] leading-7 text-ink-600 lg:col-span-5">
              The executive positions in the order the club published them, followed by the operational
              teams that support them.
            </p>
          </div>
          <div className="card-on-band mt-12 rounded-2xl border border-white/40 p-4 sm:p-6 lg:mt-14 lg:p-8">
            <LeadershipStructure />
          </div>
        </div>
      </section>

      {/* Closing CTA. A KIUT Green field with a blue slab and white detail. */}
      <section
        className="section band-green relative isolate overflow-hidden"
        aria-labelledby="community-cta-title"
        id="community"
      >
        <CommunityArt />
        <div className="container-editorial relative py-4 sm:py-6 lg:py-8">
          <div data-reveal className="max-w-[34rem]">
            <h2 id="community-cta-title" className="text-display-md text-ink-950">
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
