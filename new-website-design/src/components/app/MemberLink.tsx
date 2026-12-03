import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { UserRound } from '../ui/icons'
import { cn } from '../../lib/utils'

/**
 * A member identity that always points at the member's real profile.
 *
 * The destination is the canonical public slug the API returns, never a display
 * name. When the backend withholds the slug (a private or unavailable profile),
 * the same name/avatar renders as plain text so the link cannot leak an identity
 * the API would refuse to show.
 */
export function MemberLink({
  slug,
  name,
  avatarUrl,
  variant = 'name',
  area = 'public',
  className,
  avatarClassName,
  children,
}: {
  slug?: string | null
  name: string
  avatarUrl?: string | null
  variant?: 'name' | 'avatar' | 'both'
  /** Member dashboard routes keep the dashboard frame; public routes use the site. */
  area?: 'public' | 'member'
  className?: string
  avatarClassName?: string
  children?: ReactNode
}) {
  const showAvatar = variant === 'avatar' || variant === 'both'
  const showName = variant === 'name' || variant === 'both'
  const label = children ?? name

  const content = (
    <>
      {showAvatar ? (
        avatarUrl ? (
          <img
            src={avatarUrl}
            alt=""
            loading="lazy"
            className={cn('h-9 w-9 shrink-0 rounded-full object-cover', avatarClassName)}
          />
        ) : (
          <span
            aria-hidden
            className={cn(
              'inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ink-100 text-ink-500',
              avatarClassName,
            )}
          >
            <UserRound className="h-4 w-4" />
          </span>
        )
      ) : null}
      {showName ? <span className={cn('min-w-0 truncate', variant === 'both' && 'font-medium text-ink-900')}>{label}</span> : null}
    </>
  )

  if (!slug) {
    return (
      <span className={cn('inline-flex min-w-0 items-center gap-2', className)} title={name}>
        {content}
      </span>
    )
  }

  const to = area === 'member' ? `/member/members/${slug}` : `/members/${slug}`
  return (
    <Link
      to={to}
      title={`Open ${name}'s profile`}
      aria-label={`Open ${name}'s profile`}
      data-member-link
      className={cn(
        'inline-flex min-w-0 items-center gap-2 rounded-sm transition-colors hover:text-brand-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-700',
        className,
      )}
    >
      {content}
    </Link>
  )
}

export default MemberLink
