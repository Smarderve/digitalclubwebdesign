import { useState } from 'react'
import { Dialog, DialogContent } from '../ui/dialog'
import { cn } from '../../lib/utils'
import type { LeadershipMember } from '../../data/leadership'

/**
 * Leadership portrait: a rectangular photograph that sits directly on the page,
 * with the name, position and academic details underneath. No card, no border,
 * no shadow. When no approved photograph exists, a neutral placeholder with the
 * member's initials is shown; it is never replaced with a stock or invented face.
 */
function initials(fullName: string) {
  return fullName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}

function PortraitPlaceholder({ fullName, className }: { fullName: string; className?: string }) {
  return (
    <div
      className={cn(
        'flex h-full w-full items-center justify-center bg-ink-100',
        className,
      )}
      role="img"
      aria-label={`Portrait of ${fullName} to be supplied`}
    >
      <span aria-hidden className="text-[2rem] font-medium tracking-tight text-ink-300 sm:text-[2.5rem]">
        {initials(fullName)}
      </span>
    </div>
  )
}

function academicLine(member: LeadershipMember) {
  return [member.programme, member.academicYear].filter(Boolean).join(' · ')
}

export function LeadershipPortrait({
  member,
  eager = false,
  className,
}: {
  member: LeadershipMember
  /** The introduction photograph loads with the page; grid portraits stay lazy. */
  eager?: boolean
  className?: string
}) {
  return (
    <div className={cn('media-zoom aspect-[4/5] w-full overflow-hidden bg-ink-100', className)}>
      {member.portrait ? (
        <img
          src={member.portrait}
          alt={
            member.samplePortrait
              ? `Sample portrait for ${member.fullName}, not a photograph of the member`
              : `${member.fullName}, ${member.position} of KIUT Digital Club`
          }
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          className="h-full w-full object-cover object-top"
        />
      ) : (
        <PortraitPlaceholder fullName={member.fullName} />
      )}
    </div>
  )
}

/** A single directory entry: portrait, name, position, then academic details. */
export function LeadershipCard({ member }: { member: LeadershipMember }) {
  const [open, setOpen] = useState(false)
  const details = academicLine(member)

  return (
    <article className="min-w-0">
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        className="group block w-full rounded-sm text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-4 focus-visible:ring-offset-surface"
      >
        <LeadershipPortrait member={member} />
        <h3 className="mt-4 text-[0.9375rem] font-medium leading-snug text-ink-950 sm:text-[1.0625rem]">
          {member.fullName}
        </h3>
        <p className="mt-1 text-[0.75rem] leading-5 text-ink-600 sm:text-[0.8125rem]">{member.position}</p>
        {details ? <p className="mt-0.5 text-[0.6875rem] leading-5 text-ink-400 sm:text-[0.75rem]">{details}</p> : null}
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          title={member.fullName}
          description={member.position}
          size="md"
        >
          <div className="mx-auto w-full max-w-[280px]">
            <LeadershipPortrait member={member} />
          </div>
          <dl className="mt-6 divide-y divide-line border-y border-line text-[0.8125rem]">
            <div className="flex items-baseline justify-between gap-6 py-2.5">
              <dt className="text-ink-500">Position</dt>
              <dd className="text-right font-medium text-ink-900">{member.position}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-6 py-2.5">
              <dt className="text-ink-500">Team</dt>
              <dd className="text-right text-ink-900">{member.department}</dd>
            </div>
            {member.programme ? (
              <div className="flex items-baseline justify-between gap-6 py-2.5">
                <dt className="text-ink-500">Programme</dt>
                <dd className="text-right text-ink-900">{member.programme}</dd>
              </div>
            ) : null}
            {member.academicYear ? (
              <div className="flex items-baseline justify-between gap-6 py-2.5">
                <dt className="text-ink-500">Year</dt>
                <dd className="text-right text-ink-900">{member.academicYear}</dd>
              </div>
            ) : null}
            <div className="flex items-baseline justify-between gap-6 py-2.5">
              <dt className="text-ink-500">Academic session</dt>
              <dd className="text-right text-ink-900">{member.academicSession}</dd>
            </div>
          </dl>
          {member.biography ? (
            <p className="mt-5 text-[0.875rem] leading-6 text-ink-600">{member.biography}</p>
          ) : null}
          {member.responsibilities?.length ? (
            <div className="mt-5">
              <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-ink-400">
                Responsibilities
              </p>
              <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[0.8125rem] leading-6 text-ink-600">
                {member.responsibilities.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          ) : null}
          {member.samplePortrait ? (
            <p className="mt-5 text-[0.6875rem] leading-5 text-ink-400">
              Sample photograph only. A real photograph of this member is not available yet.
            </p>
          ) : !member.portrait ? (
            <p className="mt-5 text-[0.6875rem] leading-5 text-ink-400">
              No approved photograph is available for this member yet.
            </p>
          ) : null}
        </DialogContent>
      </Dialog>
    </article>
  )
}

/** The shared portrait grid, used by the executive committee and every team. */
export function LeadershipGrid({
  members,
  columns = 'team',
}: {
  members: LeadershipMember[]
  columns?: 'team' | 'executive'
}) {
  /* Small teams keep a portrait-sized grid of their own; they are never
     squeezed into one narrow column of a four-column row. */
  const layout =
    members.length === 1
      ? 'max-w-[280px] grid-cols-1'
      : members.length === 2
        ? 'max-w-[584px] grid-cols-2'
        : columns === 'executive'
          ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 xl:grid-cols-5'
          : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4'

  return (
    <ul className={cn('mx-auto grid gap-x-5 gap-y-9 sm:gap-x-6 sm:gap-y-10', layout)}>
      {members.map((member, index) => (
        <li
          key={member.id}
          className="min-w-0"
          data-reveal
          style={{ transitionDelay: `${Math.min(index, 5) * 70}ms` }}
        >
          <LeadershipCard member={member} />
        </li>
      ))}
    </ul>
  )
}
