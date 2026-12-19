import { ArrowRight } from '../../components/ui/icons'
import { LEARNING_PATHS, SKILL_CATEGORIES } from '../../data/site'
import { JoinBand, SectionHead } from '../../components/site/primitives'
import { TopicsMasthead } from '../../components/site/mastheads'
import { StageTrack } from '../../components/site/ornaments'
import { SectionLines } from '../../components/site/heroArt'
import { Alert } from '../../components/ui'
import { ButtonLink } from '../../components/ui/button'
import { usePublicData } from '../../lib/usePublicData'
import { publicApi } from '../../lib/publicApi'

export function Topics() {
  const { data, loading, error } = usePublicData(() => publicApi.topics(), [])
  const topics = data?.topics ?? []

  return (
    <>
      <TopicsMasthead />

      <section className="section relative isolate overflow-hidden border-b border-line" data-reveal>
        <div className="container-editorial relative z-10">
          <SectionHead
            eyebrow="Technology stack"
            title="Comprehensive coverage of modern technologies"
            description="The club's topic areas group the tools and languages members work with across sessions and projects."
            action={{ label: 'Published notes', to: '/learn' }}
          />

          {error ? (
            <Alert tone="warning" title="Topics could not be loaded" className="mt-6">
              {error}
            </Alert>
          ) : null}

          <div className="mt-9 grid gap-x-12 gap-y-0 sm:grid-cols-2">
            {topics.length ? (
              topics.map((topic) => (
                <article key={topic.id} className="group border-t border-line py-5">
                  <h3 className="text-[1.0625rem] font-semibold text-ink-950">{topic.name}</h3>
                  <p className="mt-1 max-w-[52ch] text-[0.8125rem] leading-6 text-ink-500">{topic.description}</p>
                </article>
              ))
            ) : (
              <p className="border-t border-line py-5 text-[0.8125rem] text-ink-400 sm:col-span-2">
                {loading ? 'Loading topics…' : 'No topics have been published yet.'}
              </p>
            )}
          </div>

        </div>
      </section>
      <div className="relative h-24 w-full overflow-hidden sm:h-32">
        <SectionLines variant="weave" className="inset-0 h-full w-full" />
      </div>

      <section className="section border-b border-line bg-canvas/60">
        <div className="container-editorial">
          <SectionHead
            eyebrow="Learning paths"
            title="Structured journeys to build expertise"
            description="Each path describes the direction and a recommended stack. Members can combine paths as their interests develop."
          />
          <div className="mt-9 space-y-0 divide-y divide-line border-y border-line">
            {LEARNING_PATHS.map((path) => (
              <article key={path.slug} className="grid gap-5 py-7 lg:grid-cols-[1fr_280px] lg:gap-8">
                <div>
                  <h3 className="text-h3 text-ink-950">{path.title}</h3>
                  <p className="mt-2 max-w-[62ch] text-[0.875rem] leading-7 text-ink-600">{path.description}</p>
                </div>
                <div className="lg:border-l lg:border-line lg:pl-6">
                  <p className="text-[0.625rem] font-semibold text-ink-400">Typical stack</p>
                  <ul className="mt-2 flex flex-wrap gap-1.5">
                    {path.tags.map((tag) => (
                      <li key={tag} className="rounded-[4px] border border-line bg-surface px-2 py-0.5 text-[0.6875rem] font-medium text-ink-700">
                        {tag}
                      </li>
                    ))}
                  </ul>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section border-b border-line">
        <div className="container-editorial">
          <SectionHead
            eyebrow="Skill categories"
            title="Organised learning tracks"
            description="Beyond a single language or framework, these categories cover the breadth of a working technology practice."
          />
          <div data-reveal-group className="mt-9 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
            {SKILL_CATEGORIES.map((category) => (
              <div key={category.title} className="border-t border-line pt-5">
                <h3 className="text-[0.9375rem] font-semibold text-ink-950">{category.title}</h3>
                <p className="mt-1 text-[0.6875rem] font-semibold text-brand-700">{category.count}</p>
                <p className="mt-2 text-[0.8125rem] leading-6 text-ink-500">{category.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section border-b border-line bg-canvas/60">
        <div className="container-editorial grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <h2 className="mt-3 text-display-md text-ink-950">Topics become practice.</h2>
            <p className="mt-3 max-w-[40ch] text-[0.9375rem] leading-7 text-ink-600">
              The club's learning material is delivered through weekly sessions, warmup quizzes, workshops and project
              work. Published notes appear in the Learn library when the club releases them.
            </p>
            <div className="mt-5">
              <ButtonLink to="/learn" variant="outline" size="sm" iconRight={<ArrowRight className="h-3.5 w-3.5" />}>
                Open the learning library
              </ButtonLink>
            </div>
          </div>
          <ol className="grid gap-4 sm:grid-cols-3">
            {[
              { title: 'Pick a path', text: 'Choose a direction based on what you want to build.' },
              { title: 'Attend sessions', text: 'Weekly published sessions and workshops build the foundations.' },
              { title: 'Ship a project', text: 'Apply the skills in a project, competition or warmup challenge.' },
            ].map((item) => (
              <li key={item.title} className="border-t border-line pt-4">
                <p className="text-[0.875rem] font-semibold text-ink-950">{item.title}</p>
                <p className="mt-1 text-[0.75rem] leading-5 text-ink-500">{item.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
      <div className="relative h-24 w-full overflow-hidden sm:h-32">
        <StageTrack className="inset-0 h-full w-full" speed={25} />
      </div>

      <JoinBand
        eyebrow="Ready to learn?"
        title="Ready to master new technologies?"
        description="Join our workshops, hands-on sessions and expert-led training to build in-demand skills and advance your career in technology."
        primary={{ label: 'Join the club', to: '/auth/register' }}
        secondary={{ label: 'Talk to the club', to: '/contact' }}
      />
    </>
  )
}

export default Topics
