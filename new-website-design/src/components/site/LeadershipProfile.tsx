import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { cn } from '../../lib/utils'
import { Button, ButtonLink } from '../ui/button'
import { SAMPLE_PORTRAIT_NOTE, type LeadershipMember } from '../../data/leadership'

/* ---------------------------------------------------------------------------
   Leadership directory.

   One continuous portrait grid, ordered by the roster. Every portrait keeps its
   full name and title underneath, whether or not a profile is open. Selecting a
   portrait opens the approved adjacent information panel: the selected portrait
   at a larger size, with the name, position and verified facts beside it. The
   panel is part of the layout, never a modal, drawer or overlay, and it closes
   with its own button, a second press on the portrait, or Escape.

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
      aria-label={`Portrait of ${fullName} to be supplied`}
    >
      <span aria-hidden className="text-[2rem] font-medium tracking-tight text-ink-300 sm:text-[2.5rem]">
        {initials(fullName)}
      </span>
    </div>
  )
}

/** The programme and year, when the club records both. */
function academicLine(member: LeadershipMember) {
  return [member.programme, member.academicYear].filter(Boolean).join(', ')
}

/** The user asked the system to reduce motion. */
function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false)

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReduced(query.matches)
    update()
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])

  return reduced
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

/**
 * The directory: header, one continuous grid, and the adjacent panel.
 *
 * The first member is selected on arrival, so the page opens in the approved
 * composition. Closing the panel releases the grid to four columns.
 */
export function LeadershipDirectory({ members }: { members: LeadershipMember[] }) {
  const ordered = [...members].filter((member) => member.active).sort((a, b) => a.displayOrder - b.displayOrder)

  const [selectedId, setSelectedId] = useState<string | null>(ordered[0]?.id ?? null)
  const selected = ordered.find((member) => member.id === selectedId) ?? null

  const panelRef = useRef<HTMLDivElement>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const tileRefs = useRef<Record<string, HTMLButtonElement | null>>({})
  const focusPanel = useRef(false)
  const revealPanel = useRef(false)
  const reduced = usePrefersReducedMotion()

  /* A keyboard selection moves focus to the panel name. A pointer selection
     leaves focus on the portrait. Either way the panel is brought into view
     when it sits above the viewport, as it does on a phone. */
  useEffect(() => {
    if (!selectedId) return

    if (focusPanel.current) {
      focusPanel.current = false
      headingRef.current?.focus({ preventScroll: true })
    }

    if (revealPanel.current) {
      revealPanel.current = false
      const panel = panelRef.current
      if (!panel) return
      if (panel.getBoundingClientRect().bottom < 96) {
        panel.scrollIntoView({ block: 'start', behavior: reduced ? 'auto' : 'smooth' })
      }
    }
  }, [selectedId, reduced])

  const select = (member: LeadershipMember, event: MouseEvent<HTMLButtonElement>) => {
    if (selectedId === member.id) {
      closePanel()
      return
    }
    setSelectedId(member.id)
    revealPanel.current = true
    if (event.detail === 0) focusPanel.current = true
  }

  const closePanel = () => {
    const previous = selectedId
    setSelectedId(null)
    if (!previous) return
    window.requestAnimationFrame(() => tileRefs.current[previous]?.focus())
  }

  const details = selected ? academicLine(selected) : ''

  return (
    <section
      aria-labelledby="leadership-directory-title"
      className="section relative bg-surface"
      id="directory"
      onKeyDown={(event) => {
        if (event.key === 'Escape') closePanel()
      }}
    >
      <div className="container-editorial">
        {/* Header: a factual introduction on the left, the title and count on
            the right, held between two rules. */}
        <header className="border-t-2 border-ink-950 pt-5 sm:pt-6" data-reveal>
          <div className="grid gap-8 lg:grid-cols-12 lg:items-start lg:gap-x-10">
            <div className="max-w-[36ch] space-y-3 text-[0.75rem] leading-5 text-ink-600 lg:col-span-4">
              <p>
                The elected students who direct KIUT Digital Club, support its teams and represent its
                members.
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

        <div className="mt-8 grid gap-y-10 sm:mt-10 xl:grid-cols-12 xl:items-start xl:gap-x-10">
          {/* Adjacent information panel: the selected portrait with its facts
              directly beside it. Sticky on wide screens so it stays next to
              the grid while the reader moves through it. */}
          {selected ? (
            <div
              id={PANEL_ID}
              ref={panelRef}
              role="region"
              aria-labelledby={PANEL_NAME_ID}
              className="animate-fade-up scroll-mt-24 xl:sticky xl:top-28 xl:col-span-6"
            >
              <div className="grid gap-5 sm:grid-cols-[minmax(0,14rem)_minmax(0,1fr)] sm:items-start sm:gap-8 xl:gap-6">
                <div className="w-full max-w-[15rem] sm:max-w-none">
                  <LeadershipPortrait member={selected} />
                </div>

                <div key={selected.id} className="min-w-0 animate-fade-in">
                  <h3
                    id={PANEL_NAME_ID}
                    ref={headingRef}
                    tabIndex={-1}
                    className="text-[clamp(1.85rem,2.6vw,2.75rem)] font-semibold leading-[0.98] tracking-[-0.04em] text-ink-950 focus:outline-none"
                  >
                    {selected.fullName}
                  </h3>

                  <div className="mt-3 space-y-1 text-[0.8125rem] leading-5 text-ink-500">
                    <p>({selected.position})</p>
                    {details ? <p>({details})</p> : null}
                    <p>({selected.academicSession} session)</p>
                  </div>

                  <p className="mt-5 max-w-[38ch] text-[0.875rem] leading-6 text-ink-700">
                    KIUT Digital Club lists {selected.fullName} as {selected.position} for the{' '}
                    {selected.academicSession} academic session.
                  </p>

                  <div className="mt-6 flex flex-wrap items-center gap-2.5">
                    <Button type="button" variant="outline" className="rounded-full" onClick={closePanel}>
                      Close profile
                    </Button>
                    <ButtonLink href="#structure" variant="primary" className="rounded-full">
                      Leadership structure
                    </ButtonLink>
                  </div>
                </div>
              </div>
            </div>
          ) : null}

          <div className={selected ? 'xl:col-span-6' : 'xl:col-span-12'}>
            <ul
              aria-label="Leadership portraits"
              className={cn(
                'grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-x-5',
                selected ? 'lg:grid-cols-4 xl:grid-cols-3' : 'lg:grid-cols-4 xl:grid-cols-4',
              )}
            >
              {ordered.map((member, index) => {
                const isSelected = member.id === selectedId
                return (
                  <li
                    key={member.id}
                    className="min-w-0"
                    data-reveal
                    style={{ transitionDelay: `${Math.min(index, 5) * 60}ms` }}
                  >
                    <button
                      ref={(node) => {
                        tileRefs.current[member.id] = node
                      }}
                      type="button"
                      onClick={(event) => select(member, event)}
                      aria-pressed={isSelected}
                      aria-controls={selectedId ? PANEL_ID : undefined}
                      aria-label={`${member.fullName}, ${member.position}${
                        isSelected ? '. Selected. Close the profile panel.' : '. Open the profile panel.'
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
                      <span className="mt-0.5 block text-[0.75rem] leading-5 text-ink-500">
                        {member.position}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        </div>
      </div>
    </section>
  )
}
