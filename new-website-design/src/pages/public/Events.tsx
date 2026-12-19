import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarX2, MapPin } from '../../components/ui/icons'
import { JoinBand, SectionHead } from '../../components/site/primitives'
import { EventsMasthead } from '../../components/site/mastheads'
import { StageTrack } from '../../components/site/ornaments'
import { SectionLines } from '../../components/site/heroArt'
import { ButtonLink } from '../../components/ui/button'
import { Alert, Badge, EmptyState } from '../../components/ui'
import { usePublicData } from '../../lib/usePublicData'
import { publicApi, type PublicEvent } from '../../lib/publicApi'
import { CTF_REGISTER_URL, isCtfEvent, mergePublicEvents } from '../../lib/ctfCompetition'
import { cn, formatDate } from '../../lib/utils'

const categories = [
  { value: 'all', label: 'All' },
  { value: 'workshop', label: 'Workshop' },
  { value: 'hackathon', label: 'Hackathon' },
  { value: 'tech_talk', label: 'Tech talk' },
  { value: 'social_event', label: 'Social event' },
]

function timeOf(event: PublicEvent) {
  if (!event.starts_at) return undefined
  return new Date(event.starts_at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
}

function labelOf(category: string) {
  return categories.find((item) => item.value === category)?.label ?? category.replace(/_/g, ' ')
}

export function Events() {
  const [category, setCategory] = useState('all')
  const { data, loading, error } = usePublicData(
    () =>
      Promise.all([
        publicApi.events({ scope: 'upcoming', per_page: 50 }),
        publicApi.events({ scope: 'past', per_page: 50 }),
      ]),
    [],
  )
  const upcoming = mergePublicEvents(data?.[0].items ?? [], 'upcoming')
  const past = mergePublicEvents(data?.[1].items ?? [], 'past')
  const match = (event: PublicEvent) => category === 'all' || event.category === category
  const filteredUpcoming = upcoming.filter(match)
  const filteredPast = past.filter(match)

  return (
    <>
      <EventsMasthead />

      <section className="section band-green relative isolate overflow-hidden" id="calendar">
        <div className="container-editorial relative z-10">
          <div className="flex flex-wrap items-end justify-between gap-4" data-reveal>
            <div>
              <h2 className="mt-2 text-display-md text-ink-950">What's on</h2>
            </div>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter events by category">
              {categories.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  aria-pressed={category === item.value}
                  onClick={() => setCategory(item.value)}
                  className={cn(
                    'rounded-full border px-3 py-1.5 text-[0.75rem] font-medium transition-colors',
                    category === item.value
                      ? 'border-brand-700 bg-brand-700 text-white'
                      : 'border-ink-200 bg-surface text-ink-600 hover:border-ink-300',
                  )}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {error ? (
            <Alert tone="warning" title="Events could not be loaded" className="mt-6">
              {error}
            </Alert>
          ) : null}

          <div data-reveal-group className="mt-8 grid gap-10 lg:grid-cols-[1.1fr_0.9fr]">
            <div>
              <div className="mb-2 flex items-center justify-between">
                <h3 className="text-[0.9375rem] font-semibold text-ink-950">Upcoming</h3>
                <span className="text-[0.6875rem] text-ink-400">
                  {loading ? 'Loading…' : `${filteredUpcoming.length} published`}
                </span>
              </div>
              <div data-reveal-group className="divide-y divide-line border-y border-line">
                {filteredUpcoming.length ? (
                  filteredUpcoming.map((event) => {
                    const start = event.starts_at ? new Date(event.starts_at) : null
                    const isCtf = isCtfEvent(event)
                    return (
                      <article key={event.id} className="group grid gap-4 py-5 sm:grid-cols-[84px_1fr] lg:grid-cols-[84px_1fr_auto]">
                        <div className="flex items-baseline gap-2 border-l-2 border-brand-600 pl-3 sm:flex-col sm:items-start sm:gap-0.5 sm:self-stretch">
                          <p className="font-mono text-[0.6875rem] text-brand-800">
                            {start ? start.toLocaleDateString('en-GB', { month: 'short' }) : '—'}
                          </p>
                          <p className="text-[1.75rem] font-semibold leading-none tracking-tight text-ink-950 sm:mt-1">
                            {start ? start.toLocaleDateString('en-GB', { day: '2-digit' }) : '—'}
                          </p>
                          <p className="text-[0.6875rem] text-ink-400">
                            {start ? start.toLocaleDateString('en-GB', { weekday: 'short' }) : ''}
                          </p>
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-[1.0625rem] font-semibold text-ink-950 group-hover:text-brand-800">
                              {isCtf ? (
                                event.title
                              ) : (
                                <Link to={`/events/${event.id}`} className="hover:text-brand-800 hover:underline">
                                  {event.title}
                                </Link>
                              )}
                            </h3>
                            <Badge tone={event.rsvp.state === 'open' ? 'green' : 'neutral'}>
                              {event.rsvp.state === 'open' ? 'Registration open' : 'Registration closed'}
                            </Badge>
                          </div>
                          <p className="mt-1 text-[0.75rem] text-ink-500">
                            {[timeOf(event), event.venue ?? 'Venue to be announced', labelOf(event.category)]
                              .filter(Boolean)
                              .join(' · ')}
                          </p>
                          <p className="mt-2 max-w-[58ch] text-[0.8125rem] leading-6 text-ink-600">{event.description}</p>
                        </div>
                        <div className="sm:col-start-2 lg:self-center">
                          {isCtf ? (
                            <ButtonLink href={CTF_REGISTER_URL} size="sm" variant="outline">
                              Register
                            </ButtonLink>
                          ) : (
                            <ButtonLink to={`/events/${event.id}/rsvp`} size="sm" variant="outline">
                              Register
                            </ButtonLink>
                          )}
                        </div>
                      </article>
                    )
                  })
                ) : (
                  <EmptyState
                    icon={<CalendarX2 className="h-4 w-4" aria-hidden />}
                    title="No upcoming events published"
                    description="The club has not published a future event for this category. Past events remain available below, and members can see member-only events after signing in."
                    className="my-4 border-0 bg-transparent py-10"
                  />
                )}
              </div>
            </div>

            <div id="archive">
              <div className="mb-2 flex items-center justify-between">
                <h3 className="text-[0.9375rem] font-semibold text-ink-950">Past events · archive</h3>
                <span className="text-[0.6875rem] text-ink-400">Archive</span>
              </div>
              <div className="card-on-band rounded-lg border border-white/60 p-5">
                {filteredPast.length ? (
                  filteredPast.map((event) => (
                    <article key={event.id}>
                      <div className="flex items-center justify-between gap-3">
                        <Badge tone={event.status === 'cancelled' ? 'red' : 'neutral'}>{event.status === 'cancelled' ? 'Cancelled' : 'Ended'}</Badge>
                        <span className="text-[0.6875rem] text-ink-400">
                          {event.starts_at ? formatDate(event.starts_at, { day: 'numeric', month: 'long', year: 'numeric' }) : ''}
                        </span>
                      </div>
                      <h4 className="mt-3 text-h3 text-ink-950">
                        {isCtfEvent(event) ? (
                          event.title
                        ) : (
                          <Link to={`/events/${event.id}`} className="hover:text-brand-800 hover:underline">
                            {event.title}
                          </Link>
                        )}
                      </h4>
                      <p className="mt-1 text-[0.75rem] text-ink-500">
                        {timeOf(event)} · {event.venue ?? 'Venue not recorded'}
                      </p>
                      <p className="mt-3 text-[0.8125rem] leading-6 text-ink-600">{event.description}</p>
                      <ul className="mt-3 flex flex-wrap gap-1.5">
                        <li className="rounded-[4px] border border-line bg-surface px-2 py-0.5 text-[0.6875rem] text-ink-600">
                          {labelOf(event.category)}
                        </li>
                      </ul>
                      <div className="mt-4 flex items-center justify-between border-t border-line pt-3">
                        <span className="text-[0.6875rem] text-ink-400">Registration closed</span>
                        {isCtfEvent(event) ? (
                          <span className="text-[0.6875rem] text-ink-400">Competition ended</span>
                        ) : (
                          <Link to={`/events/${event.id}`} className="text-[0.6875rem] font-semibold text-brand-800 hover:underline">
                            Event record
                          </Link>
                        )}
                      </div>
                    </article>
                  ))
                ) : (
                  <p className="py-8 text-center text-[0.8125rem] text-ink-500">
                    {loading ? 'Loading…' : 'No past events in this category.'}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
      <div className="band-green relative h-28 w-full overflow-hidden sm:h-36">
        <SectionLines variant="arc" tone="on-green" className="inset-0 h-full w-full" />
      </div>

      <section className="section band-blue relative isolate overflow-hidden">
        <div className="container-editorial relative z-10">
          <SectionHead
            eyebrow="Competitions & challenges"
            title="Hackathons and coding challenges"
            description="Current competitions, submissions and leaderboards are member-only. Public dates appear in the event calendar above when the club publishes them."
          />
          <div className="card-on-band mt-6 rounded-lg border border-white/60 border-dashed p-5">
            <p className="text-[0.8125rem] leading-6 text-ink-500">
              Sign in as a member to see competition briefs, eligibility rules and submission windows.
            </p>
            <div className="mt-3">
              <ButtonLink to="/auth/login" size="sm" variant="outline">
                Member sign in
              </ButtonLink>
            </div>
          </div>
        </div>
      </section>
      <div className="band-blue relative h-28 w-full overflow-hidden sm:h-36">
        <SectionLines variant="weave" tone="on-blue" className="inset-0 h-full w-full" />
      </div>

      <section className="section relative isolate overflow-hidden border-b border-line">
        <div className="container-editorial relative z-10">
          <SectionHead eyebrow="How RSVP works" title="Three steps, reviewed by a person" />
          <div data-reveal-group className="mt-8 grid gap-6 sm:grid-cols-3">
            {[
              { title: 'Submit the form', text: 'Provide your details and any access needs.' },
              { title: 'Organiser review', text: 'Your RSVP is reviewed by the event organiser. Capacity and eligibility are checked.' },
              { title: 'Confirmation', text: 'You receive an email confirmation once your RSVP is approved.' },
            ].map((item) => (
              <div key={item.title} className="border-t border-line pt-5">
                <h3 className="text-[0.9375rem] font-semibold text-ink-950">{item.title}</h3>
                <p className="mt-1 text-[0.8125rem] leading-6 text-ink-500">{item.text}</p>
              </div>
            ))}
          </div>
          <div className="mt-6 flex items-start gap-2 rounded-md border border-line bg-canvas px-4 py-3">
            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-400" aria-hidden />
            <p className="text-[0.75rem] leading-5 text-ink-500">
              Club sessions take place at the KIUT Tech Lab unless an event specifies another venue.
            </p>
          </div>
        </div>
      </section>
      <div className="relative h-24 w-full overflow-hidden sm:h-32">
        <StageTrack className="inset-0 h-full w-full" speed={21} />
      </div>

      <JoinBand
        eyebrow="Never miss an event"
        title="Events are announced to members first."
        description="Join the club to see member events, RSVP inside the dashboard and receive organiser updates. Public events remain open to everyone."
        primary={{ label: 'Join the club', to: '/auth/register' }}
        secondary={{ label: 'Contact the club', to: '/contact' }}
      />
    </>
  )
}

export default Events
