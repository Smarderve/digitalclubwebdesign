import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import * as Dialog from '@radix-ui/react-dialog'
import { ArrowLeft, ArrowRight, CalendarDays, Clock, MapPin, Ticket, X } from '../../components/ui/icons'
import { PageNotFoundInline } from '../../components/site/primitives'
import { Alert, Badge, ButtonLink } from '../../components/ui'
import { ArticleSkeleton } from '../../components/app/LoadingStates'
import { MemberLink } from '../../components/app/MemberLink'
import { IntroArt, MobileHeroArt } from '../../components/site/heroArt'
import { usePublicData } from '../../lib/usePublicData'
import { publicApi, type PublicEventStatus } from '../../lib/publicApi'
import { formatDate } from '../../lib/utils'

const CATEGORY_LABELS: Record<string, string> = {
  workshop: 'Workshop',
  hackathon: 'Hackathon',
  tech_talk: 'Tech talk',
  social_event: 'Social event',
}

function statusMeta(status: PublicEventStatus) {
  switch (status) {
    case 'ongoing':
      return { label: 'Happening now', tone: 'green' as const }
    case 'completed':
      return { label: 'Completed', tone: 'neutral' as const }
    case 'cancelled':
      return { label: 'Cancelled', tone: 'red' as const }
    default:
      return { label: 'Upcoming', tone: 'amber' as const }
  }
}

function dateTime(value: string | null, options?: Intl.DateTimeFormatOptions) {
  if (!value) return '—'
  return formatDate(value, options ?? { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
}

function timeOnly(value: string | null) {
  if (!value) return null
  return new Date(value).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
}

export function EventDetail() {
  const { id = '' } = useParams()
  const { data: event, loading, error } = usePublicData(() => publicApi.eventDetail(id), [id])
  const [lightbox, setLightbox] = useState<number | null>(null)

  const photos = event?.gallery.status === 'published' ? event.gallery.photos : []

  useEffect(() => {
    if (lightbox === null) return
    const onKeyDown = (keyEvent: KeyboardEvent) => {
      if (keyEvent.key === 'ArrowRight') setLightbox((current) => (current === null ? null : (current + 1) % photos.length))
      if (keyEvent.key === 'ArrowLeft') setLightbox((current) => (current === null ? null : (current - 1 + photos.length) % photos.length))
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [lightbox, photos.length])

  if (loading) {
    return (
      <div className="container-editorial py-12">
        <ArticleSkeleton label="Loading event" />
      </div>
    )
  }

  if (error || !event) {
    return (
      <PageNotFoundInline
        title="Event not found"
        description="This event does not exist or is not published. Past events remain available from the archive."
      />
    )
  }

  const status = statusMeta(event.status)
  const startTime = timeOnly(event.starts_at)
  const endTime = timeOnly(event.ends_at)
  const registrationOpen = event.status === 'upcoming' && event.rsvp.state === 'open'

  return (
    <div className="container-editorial relative isolate py-8 lg:py-12">
      <div className="hidden lg:block">
        <IntroArt />
      </div>
      <MobileHeroArt page="events" />
      <Link to="/events" className="relative z-10 inline-flex items-center gap-1.5 text-[0.75rem] font-medium text-ink-500 hover:text-brand-800">
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
        All events
      </Link>

      <article className="relative z-10 mt-6">
        <div className="flex flex-wrap items-center gap-2" data-reveal>
          <Badge tone={status.tone}>{status.label}</Badge>
          <Badge tone="outline">{CATEGORY_LABELS[event.category] ?? event.category.replace(/_/g, ' ')}</Badge>
        </div>
        <h1 className="mt-4 max-w-[24ch] text-display-lg text-ink-950" data-reveal>{event.title}</h1>

        <dl
          data-reveal
          className="mt-5 grid gap-x-8 gap-y-3 border-y border-line py-4 text-[0.8125rem] sm:grid-cols-2 lg:grid-cols-4"
        >
          <div>
            <dt className="flex items-center gap-1.5 text-[0.6875rem] font-medium text-ink-500">
              <CalendarDays className="h-3.5 w-3.5" aria-hidden />
              Date
            </dt>
            <dd className="mt-1 font-medium text-ink-900">{dateTime(event.starts_at)}</dd>
          </div>
          <div>
            <dt className="flex items-center gap-1.5 text-[0.6875rem] font-medium text-ink-500">
              <Clock className="h-3.5 w-3.5" aria-hidden />
              Time
            </dt>
            <dd className="mt-1 font-medium text-ink-900">
              {startTime ? `${startTime}${endTime ? `–${endTime}` : ''}` : 'Time to be announced'}
            </dd>
          </div>
          <div>
            <dt className="flex items-center gap-1.5 text-[0.6875rem] font-medium text-ink-500">
              <MapPin className="h-3.5 w-3.5" aria-hidden />
              Venue
            </dt>
            <dd className="mt-1 font-medium text-ink-900">{event.venue || 'Venue to be announced'}</dd>
          </div>
          <div>
            <dt className="flex items-center gap-1.5 text-[0.6875rem] font-medium text-ink-500">
              <Ticket className="h-3.5 w-3.5" aria-hidden />
              Registration
            </dt>
            <dd className="mt-1 font-medium text-ink-900">
              {registrationOpen ? 'Open' : event.status === 'upcoming' ? 'Closed' : 'Closed'}
            </dd>
          </div>
        </dl>

        {event.organizer ? (
          <p className="mt-4 flex flex-wrap items-center gap-1.5 text-[0.8125rem] text-ink-600">
            Organised by
            <MemberLink
              slug={event.organizer.public_slug}
              name={event.organizer.display_name}
              avatarUrl={event.organizer.avatar_url}
              avatar={event.organizer.avatar}
              variant="both"
              className="font-medium text-ink-900"
              avatarClassName="h-6 w-6"
            />
          </p>
        ) : null}

        {event.status === 'cancelled' ? (
          <Alert tone="warning" title="This event was cancelled" className="mt-5">
            {event.cancelled_reason || 'The club cancelled this event. The page stays available for the record.'}
          </Alert>
        ) : null}

        {event.cover_url ? (
          <img
            src={event.cover_url}
            alt={`${event.title} cover`}
            data-reveal
            data-reveal-type="clip"
            className="mt-6 aspect-[16/9] w-full rounded-lg border border-line object-cover"
          />
        ) : null}

        <div className="prose-club mt-6 max-w-[70ch]" data-reveal>
          {(event.description || '').split(/\n\n+/).filter(Boolean).map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
          ))}
          {!event.description ? <p className="text-ink-500">No further details have been published for this event.</p> : null}
        </div>

        {registrationOpen ? (
          <div className="mt-6 flex flex-wrap items-center gap-3 rounded-lg border border-line bg-surface p-5" data-reveal>
            <div className="min-w-0 flex-1">
              <p className="text-[0.875rem] font-semibold text-ink-950">Registration is open</p>
              <p className="mt-0.5 text-[0.75rem] text-ink-500">
                Reserve a place and the club will confirm your attendance.
              </p>
            </div>
            <ButtonLink to={`/events/${event.id}/rsvp`} iconRight={<ArrowRight className="h-3.5 w-3.5" />}>
              Register for this event
            </ButtonLink>
          </div>
        ) : null}

        {photos.length ? (
          <section className="mt-10 border-t border-line pt-6" aria-labelledby="event-gallery-heading">
            <h2 id="event-gallery-heading" className="text-h3 text-ink-950">Event photographs</h2>
            <p className="mt-1 text-[0.75rem] text-ink-500">{photos.length} published photograph{photos.length === 1 ? '' : 's'}.</p>
            <ul data-reveal-group className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {photos.map((photo, index) => (
                <li key={photo.id}>
                  <button
                    type="button"
                    onClick={() => setLightbox(index)}
                    className="group block w-full overflow-hidden rounded-lg border border-line bg-surface text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-700"
                    aria-label={`Open photograph ${index + 1}${photo.caption ? `: ${photo.caption}` : ''}`}
                  >
                    <img src={photo.url} alt={photo.alt_text} loading="lazy" className="aspect-[4/3] w-full object-cover" />
                    {photo.caption ? (
                      <span className="block px-3 py-2 text-[0.75rem] leading-5 text-ink-600">{photo.caption}</span>
                    ) : null}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ) : event.status === 'completed' ? (
          <p className="mt-10 border-t border-line pt-5 text-[0.8125rem] text-ink-500">
            Event photos are being prepared.
          </p>
        ) : null}
      </article>

      <Dialog.Root open={lightbox !== null} onOpenChange={(open) => !open && setLightbox(null)}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-[90] bg-ink-950/80" />
          <Dialog.Content className="fixed inset-0 z-[95] flex flex-col items-center justify-center p-4 focus:outline-none">
            <Dialog.Title className="sr-only">{event.title} photograph</Dialog.Title>
            {lightbox !== null && photos[lightbox] ? (
              <>
                <img
                  src={photos[lightbox].url}
                  alt={photos[lightbox].alt_text}
                  className="max-h-[80vh] max-w-full rounded-md object-contain"
                />
                <p className="mt-3 max-w-[70ch] text-center text-[0.8125rem] text-white/90">
                  {photos[lightbox].caption || photos[lightbox].alt_text}
                  <span className="ml-2 text-white/50">{lightbox + 1} / {photos.length}</span>
                </p>
                <div className="mt-4 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setLightbox((current) => (current === null ? null : (current - 1 + photos.length) % photos.length))}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                    aria-label="Previous photograph"
                  >
                    <ArrowLeft className="h-4 w-4" aria-hidden />
                  </button>
                  <button
                    type="button"
                    onClick={() => setLightbox((current) => (current === null ? null : (current + 1) % photos.length))}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                    aria-label="Next photograph"
                  >
                    <ArrowRight className="h-4 w-4" aria-hidden />
                  </button>
                </div>
              </>
            ) : null}
            <Dialog.Close
              className="absolute right-4 top-4 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              aria-label="Close photograph"
            >
              <X className="h-4 w-4" aria-hidden />
            </Dialog.Close>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  )
}

export default EventDetail
