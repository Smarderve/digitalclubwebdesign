import type { MemberEvent } from './memberApi'
import type { PublicEvent } from './publicApi'

/**
 * Single KIUT Cyber Competition entry shown on the Digital Club website.
 * The CTF application owns registration and participation. Change the URL or
 * schedule through Vite environment variables without editing page logic.
 */
const appUrl = ((import.meta.env.VITE_CTF_APP_URL as string | undefined) ?? 'https://ctf-digital-club.vercel.app').replace(/\/+$/, '')

export const CTF_REGISTER_URL = `${appUrl}/register`

export const CTF_EVENT_SLUG = 'kiut-cyber-competition'
export const CTF_EVENT_TITLE = 'KIUT Cyber Competition'

const startsAt = (import.meta.env.VITE_CTF_EVENT_STARTS_AT as string | undefined) ?? '2027-02-20T05:00:00Z'
const endsAt = (import.meta.env.VITE_CTF_EVENT_ENDS_AT as string | undefined) ?? '2027-02-20T17:00:00Z'
const venue = (import.meta.env.VITE_CTF_EVENT_VENUE as string | undefined) ?? 'KIUT Campus, Gongo la Mboto'

const description =
  'Annual cybersecurity capture-the-flag competition for KIUT students and invited institutions. Register as a competitor to solve challenges and submit flags, or as an attendee to follow the competition.'

export const ctfPublicEvent: PublicEvent = {
  id: -1,
  title: CTF_EVENT_TITLE,
  slug: CTF_EVENT_SLUG,
  starts_at: startsAt,
  ends_at: endsAt,
  venue,
  category: 'hackathon',
  cover_url: null,
  description,
  status: 'upcoming',
  cancelled_reason: null,
  organizer: { display_name: 'KIUT Digital Club', public_slug: null, avatar_url: null, course: null },
  gallery: { status: 'published', photos: [] },
  rsvp: { state: 'open', opens_at: null, closes_at: null },
}

export const ctfMemberEvent: MemberEvent = {
  id: -1,
  title: CTF_EVENT_TITLE,
  description,
  starts_at: startsAt,
  ends_at: endsAt,
  venue,
  category: 'Competition',
  cover_url: null,
  capacity: null,
  registered_count: 0,
  check_in_points: 0,
  rsvp: null,
}

export function isCtfEvent(event: { id: number; title?: string; slug?: string }) {
  return event.id === ctfPublicEvent.id || event.slug === CTF_EVENT_SLUG || event.title === CTF_EVENT_TITLE
}

export function mergePublicEvents(events: PublicEvent[], scope: 'upcoming' | 'past') {
  const deduped = events.filter((event) => !isCtfEvent(event))
  const ctfStart = new Date(ctfPublicEvent.starts_at ?? '').getTime()
  const ctfInScope = scope === 'upcoming' ? ctfStart >= Date.now() : ctfStart < Date.now()
  const merged = ctfInScope ? [...deduped, ctfPublicEvent] : deduped
  return merged.sort((a, b) => {
    const aTime = a.starts_at ? new Date(a.starts_at).getTime() : 0
    const bTime = b.starts_at ? new Date(b.starts_at).getTime() : 0
    return scope === 'upcoming' ? aTime - bTime : bTime - aTime
  })
}

export function mergeMemberEvents(events: MemberEvent[]) {
  const deduped = events.filter((event) => !isCtfEvent(event))
  return [...deduped, ctfMemberEvent]
}

export function nextEventWithCtf(
  nextEvent: null | { id: number; title: string; starts_at: string; venue: string | null },
) {
  if (nextEvent && isCtfEvent(nextEvent)) {
    return { ...nextEvent, title: CTF_EVENT_TITLE, isCtf: true }
  }
  const ctfTime = new Date(ctfMemberEvent.starts_at).getTime()
  if (!nextEvent) return { ...ctfMemberEvent, isCtf: true }
  const nextTime = new Date(nextEvent.starts_at).getTime()
  if (ctfTime < nextTime) return { ...ctfMemberEvent, isCtf: true }
  return { ...nextEvent, isCtf: false }
}
