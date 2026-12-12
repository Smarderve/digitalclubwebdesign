import { Fragment, useState } from 'react'
import { cn } from '../../lib/utils'
import { SAMPLE_PORTRAIT_NOTE, type LeadershipMember } from '../../data/leadership'

/* ---------------------------------------------------------------------------
   Leadership directory.

   One continuous portrait grid, ordered by the roster. Every portrait keeps its
   full name and title underneath, whether or not a portrait is selected.

   Selecting a portrait opens the approved adjacent information panel: a compact
   facts block that sits in the grid directly after the selected portrait, beside
   it on wide screens. It is part of the layout, not a separate profile column,
   modal, drawer or overlay. Choosing another leader moves the panel to that
   portrait. There is no open/close mode and no close button.

   The panel shows only facts the club supplied. No biography, qualification or
   responsibility is written here.
   --------------------------------------------------------------------------- */

const PANEL_ID = 'leadership-profile'
const PANEL_NAME_ID = 'leadership-profile-name'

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
      className={cn('flex h-full w-full items-center justify-center bg-ink-100', className)}
      role="img"
      aria-label={`Portrait of ${fullName} not yet supplied`}
    >
      <span aria-hidden className="text-[2rem] font-medium tracking-tight text-ink-400 sm:text-[2.5rem]">
        {initials(fullName)}
      </span>
    </div>
  )
}

/** Portrait photograph. Rectangular, natural colour, no border or shadow. */
export function LeadershipPortrait({
  member,
  eager = false,
  className,
}: {
  member: LeadershipMember
  /** Lead portraits load with the page; grid portraits stay lazy. */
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

/** One roster fact. The value is only rendered when the club supplied it. */
function Fact({ label, value }: { label: string; value?: string }) {
  if (!value) return null
  return (
    <div className="min-w-0">
      <dt className="text-[0.6875rem] leading-5 text-ink-500">{label}</dt>
      <dd className="text-[0.8125rem] leading-5 text-ink-900">{value}</dd>
    </div>
  )
}

/**
 * The directory: a header and one continuous grid. The selected portrait is
 * followed by its information panel, in the same grid, so the panel is always
 * beside the portrait it belongs to instead of standing on its own.
 */
export function LeadershipDirectory({ members }: { members: LeadershipMember[] }) {
  const ordered = [...members].filter((member) => member.active).sort((a, b) => a.displayOrder - b.displayOrder)

  const [selectedId, setSelectedId] = useState<string | null>(ordered[0]?.id ?? null)

  return (
    <section aria-labelledby="leadership-directory-title" className="section relative bg-surface" id="directory">
      <div className="container-editorial">
        {/* Header: a factual introduction on the left, the title and count on
            the right, held between two rules. */}
        <header className="border-t-2 border-ink-950 pt-5 sm:pt-6" data-reveal>
          <div className="grid gap-8 lg:grid-cols-12 lg:items-start lg:gap-x-10">
            <div className="max-w-[36ch] space-y-3 text-[0.75rem] leading-5 text-ink-600 lg:col-span-4">
              <p>
                The elected students who direct KIUT Digital Club, support its teams and represent its members.
              </p>
              <p className="text-ink-400">{SAMPLE_PORTRAIT_NOTE}</p>
            </div>

            <div className="flex items-start justify-between gap-5 lg:col-span-8">
              <h2
                id="leadership-directory-title"
                className="text-[clamp(2.25rem,5vw,4rem)] font-semibold leading-[0.95] tracking-[-0.04em] text-ink-950"
              >
                Meet the team
              </h2>
              <span
                aria-label={`${ordered.length} members`}
                className="tabular pt-1 text-[clamp(1.5rem,3.2vw,2.5rem)] font-medium leading-none tracking-[-0.03em] text-ink-500"
              >
                ({ordered.length})
              </span>
            </div>
          </div>
        </header>

        <div className="mt-5 border-t border-ink-950/25" />

        <ul
          aria-label="Leadership portraits"
          className="mt-8 grid grid-cols-2 items-start gap-x-4 gap-y-8 sm:mt-10 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4 lg:gap-x-6 lg:gap-y-10"
        >
          {ordered.map((member, index) => {
            const isSelected = member.id === selectedId
            return (
              <Fragment key={member.id}>
                <li className="min-w-0" data-reveal style={{ transitionDelay: `${Math.min(index, 5) * 60}ms` }}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(member.id)}
                    aria-pressed={isSelected}
                    aria-controls={isSelected ? PANEL_ID : undefined}
                    aria-label={`${member.fullName}, ${member.position}${
                      isSelected ? '. Selected.' : '. Show details.'
                    }`}
                    className="group block w-full text-left"
                  >
                    <span className="relative block">
                      <LeadershipPortrait member={member} />
                      {isSelected ? (
                        <span aria-hidden className="absolute inset-x-0 top-0 h-[3px] bg-brand-600" />
                      ) : null}
                    </span>
                    <span className="mt-3 block text-[0.9375rem] font-medium leading-snug text-ink-950">
                      {member.fullName}
                    </span>
                    <span className="mt-0.5 block text-[0.75rem] leading-5 text-ink-500">{member.position}</span>
                  </button>
                </li>

                {isSelected ? (
                  <li className="col-span-2 min-w-0 self-stretch">
                    <div
                      id={PANEL_ID}
                      role="region"
                      aria-labelledby={PANEL_NAME_ID}
                      className="animate-fade-up flex h-full flex-col border-t-2 border-brand-600 bg-canvas/70 p-5 sm:p-6"
                    >
                      <h3
                        id={PANEL_NAME_ID}
                        className="text-[clamp(1.25rem,1.9vw,1.625rem)] font-semibold leading-[1.1] tracking-[-0.03em] text-ink-950"
                      >
                        {member.fullName}
                      </h3>
                      <p className="mt-1 text-[0.8125rem] leading-6 text-ink-600">{member.position}</p>

                      <dl className="mt-5 grid grid-cols-2 gap-x-5 gap-y-3 border-t border-line pt-4">
                        <Fact label="Department" value={member.department} />
                        <Fact label="Session" value={member.academicSession} />
                        <Fact label="Programme" value={member.programme} />
                        <Fact label="Year of study" value={member.academicYear} />
                      </dl>

                      <p className="mt-auto pt-5 text-[0.8125rem] leading-6 text-ink-700">
                        KIUT Digital Club lists {member.fullName} as {member.position} for the{' '}
                        {member.academicSession} academic session.
                      </p>
                    </div>
                  </li>
                ) : null}
              </Fragment>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
