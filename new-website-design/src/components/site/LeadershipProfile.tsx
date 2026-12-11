import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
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

function academicLine(member: LeadershipMember) {
  return [member.programme, member.academicYear].filter(Boolean).join(' · ')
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

/** True only for pointers that can hover: a mouse or trackpad, not a finger. */
function useCanHover() {
  const [canHover, setCanHover] = useState(false)

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return
    const query = window.matchMedia('(hover: hover) and (pointer: fine)')
    const update = () => setCanHover(query.matches)
    update()
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])

  return canHover
}

/** Portrait photograph, shared by the page introduction and the directory. */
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

const FLIP_EASE = 'cubic-bezier(0.22, 0.61, 0.36, 1)'
const FLIP_MS = 780

type FaceField = { label: string; value: string | undefined; compactHidden?: boolean }

/**
 * A single directory entry: portrait, name, position, then academic details.
 *
 * The portrait turns over on hover (mouse), on tap (touch) and with Enter or
 * Space (keyboard). The reverse face carries only the facts recorded for the
 * member; no biography is invented. The name and position under the portrait
 * never turn, so the directory keeps its shape while a card is open.
 *
 * Layer order matters for a clean 3D turn: the lift, the perspective and the
 * tilt are separate elements. A transform on the perspective element flattens
 * the 3D scene in Chromium, so no transform is placed there.
 */
export function LeadershipCard({ member }: { member: LeadershipMember }) {
  const [open, setOpen] = useState(false)
  const [tilt, setTilt] = useState({ x: 0, y: 0 })
  const frame = useRef<HTMLDivElement>(null)
  const reduced = usePrefersReducedMotion()
  const canHover = useCanHover()

  const details = academicLine(member)
  const flippable = Boolean(member.portrait)

  /* No photograph yet: an entry is a line of record, not an empty frame. The
     portrait frame and its turn return as soon as a real photograph is set. */
  if (!member.portrait) {
    return (
      <article className="border-t border-line pt-3">
        <h3 className="text-[0.9375rem] font-medium leading-snug text-ink-950 sm:text-[1.0625rem]">
          {member.fullName}
        </h3>
        <p className="mt-1 text-[0.75rem] leading-5 text-ink-600 sm:text-[0.8125rem]">{member.position}</p>
        {details ? (
          <p className="mt-0.5 text-[0.6875rem] leading-5 text-ink-400 sm:text-[0.75rem]">{details}</p>
        ) : null}
      </article>
    )
  }

  const fields: FaceField[] = [
    { label: 'Team', value: member.department, compactHidden: true },
    { label: 'Programme', value: member.programme },
    { label: 'Year', value: member.academicYear },
    { label: 'Session', value: member.academicSession, compactHidden: true },
  ]

  const handlePointerMove = (event: PointerEvent<HTMLButtonElement>) => {
    if (!canHover || reduced || open || !frame.current) return
    const rect = frame.current.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    const x = (event.clientX - rect.left) / rect.width - 0.5
    const y = (event.clientY - rect.top) / rect.height - 0.5
    setTilt({ x: -y * 3.2, y: x * 3.2 })
  }

  const handlePointerEnter = () => {
    if (canHover && flippable) setOpen(true)
  }

  const handlePointerLeave = () => {
    if (!canHover) return
    setOpen(false)
    setTilt({ x: 0, y: 0 })
  }

  const handleClick = () => {
    // A mouse flips on hover; a tap needs its own toggle.
    if (canHover || !flippable) return
    setOpen((value) => !value)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'Escape') {
      setOpen(false)
      setTilt({ x: 0, y: 0 })
      return
    }
    if (event.key !== 'Enter' && event.key !== ' ') return
    event.preventDefault()
    if (flippable) setOpen((value) => !value)
  }

  /* The back-face lines follow the turn, one after another. Under reduced
     motion they switch at once, without movement. */
  const item = (index: number) => ({
    opacity: open ? 1 : 0,
    transform: reduced || open ? 'none' : 'translateY(6px)',
    transition: reduced
      ? 'none'
      : `opacity 300ms ${FLIP_EASE} ${240 + index * 65}ms, transform 300ms ${FLIP_EASE} ${240 + index * 65}ms`,
  })

  return (
    <article className="min-w-0">
      <button
        type="button"
        onClick={handleClick}
        onKeyDown={handleKeyDown}
        onPointerEnter={handlePointerEnter}
        onPointerLeave={handlePointerLeave}
        onPointerMove={handlePointerMove}
        aria-pressed={flippable ? open : undefined}
        aria-label={
          flippable
            ? `${member.fullName}, ${member.position}. ${open ? 'Hide profile details' : 'Show profile details'}`
            : `${member.fullName}, ${member.position}`
        }
        className="group block w-full rounded-sm text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-4 focus-visible:ring-offset-surface"
      >
        {/* Lift: a plain 2D transform on the outside of the 3D scene. */}
        <div
          style={{
            transform: open && canHover ? 'translateY(-4px)' : 'none',
            transition: reduced ? 'none' : `transform 320ms ${FLIP_EASE}`,
          }}
        >
          <div className="relative w-full select-none [perspective:1000px]">
            {/* Tilt: pointer position only, never while the card is open. */}
            <div
              ref={frame}
              className="h-full w-full"
              style={{
                transformStyle: 'preserve-3d',
                transform: `rotateX(${open ? 0 : tilt.x}deg) rotateY(${open ? 0 : tilt.y}deg)`,
                transition: reduced ? 'none' : 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              <div
                className="relative aspect-[4/5] w-full"
                style={{
                  transformStyle: 'preserve-3d',
                  transform: reduced ? 'none' : `rotateY(${open ? 180 : 0}deg)`,
                  transition: reduced ? 'none' : `transform ${FLIP_MS}ms ${FLIP_EASE}`,
                }}
              >
                {/* Front face: the photograph. */}
                <div
                  className="absolute inset-0"
                  style={{
                    backfaceVisibility: reduced ? 'visible' : 'hidden',
                    WebkitBackfaceVisibility: reduced ? 'visible' : 'hidden',
                    opacity: reduced && open ? 0 : 1,
                    transition: reduced ? 'opacity 180ms ease' : 'none',
                  }}
                >
                  <div className="h-full w-full overflow-hidden bg-ink-100">
                    {member.portrait ? (
                      <img
                        src={member.portrait}
                        alt={
                          member.samplePortrait
                            ? `Sample portrait for ${member.fullName}, not a photograph of the member`
                            : `${member.fullName}, ${member.position} of KIUT Digital Club`
                        }
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover object-top"
                      />
                    ) : (
                      <PortraitPlaceholder fullName={member.fullName} />
                    )}
                  </div>
                </div>

                {/* Reverse face: the verified profile facts. */}
                <div
                  aria-hidden={!open}
                  className="absolute inset-0"
                  style={{
                    backfaceVisibility: reduced ? 'visible' : 'hidden',
                    WebkitBackfaceVisibility: reduced ? 'visible' : 'hidden',
                    transform: reduced ? 'none' : 'rotateY(180deg)',
                    opacity: reduced && !open ? 0 : 1,
                    transition: reduced ? 'opacity 180ms ease' : 'none',
                  }}
                >
                  <div className="flex h-full w-full flex-col overflow-hidden bg-surface-3 px-3.5 py-3 text-ink-950 sm:p-4">
                    <p className="text-[0.8125rem] font-medium leading-snug sm:text-[0.9375rem]" style={item(0)}>
                      {member.fullName}
                    </p>
                    <p className="mt-1 text-[0.6875rem] leading-snug text-brand-700" style={item(1)}>
                      {member.position}
                    </p>

                    <dl className="mt-2.5 space-y-1.5 sm:mt-3">
                      {fields
                        .filter((field) => Boolean(field.value))
                        .map((field, index) => (
                          <div
                            key={field.label}
                            className={cn(field.compactHidden && 'hidden sm:block')}
                            style={item(index + 2)}
                          >
                            <dt className="text-[0.625rem] leading-tight text-ink-500">{field.label}</dt>
                            <dd className="text-[0.6875rem] leading-snug text-ink-900 sm:text-[0.75rem]">
                              {field.value}
                            </dd>
                          </div>
                        ))}
                    </dl>

                    {member.samplePortrait ? (
                      <p
                        className="mt-auto hidden pt-3 text-[0.625rem] leading-snug text-ink-400 sm:block"
                        style={item(fields.length + 2)}
                      >
                        Sample photograph
                      </p>
                    ) : null}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <h3 className="mt-4 text-[0.9375rem] font-medium leading-snug text-ink-950 sm:text-[1.0625rem]">
          {member.fullName}
        </h3>
        <p className="mt-1 text-[0.75rem] leading-5 text-ink-600 sm:text-[0.8125rem]">{member.position}</p>
        {details ? (
          <p className="mt-0.5 text-[0.6875rem] leading-5 text-ink-400 sm:text-[0.75rem]">{details}</p>
        ) : null}
      </button>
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
