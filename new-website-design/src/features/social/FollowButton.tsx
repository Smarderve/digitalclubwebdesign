import { Check, Clock, LockKeyhole, UserPlus } from '../../components/ui/icons'
import { useEffect, useState } from 'react'
import { Button, ButtonLink } from '../../components/ui/button'
import { cn } from '../../lib/utils'
import { useToast } from '../../context/ToastContext'
import { useAuth } from '../../context/AuthContext'
import { ApiError } from '../../lib/api'
import { memberApi, type FollowStatus } from '../../lib/memberApi'

export function FollowButton({
  memberId,
  displayName,
  size = 'sm',
  className,
}: {
  memberId: number
  displayName: string
  size?: 'xs' | 'sm' | 'md'
  className?: string
}) {
  const { user: viewer } = useAuth()
  const { push } = useToast()
  const [status, setStatus] = useState<FollowStatus | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const tap = size === 'xs' ? 'h-9 sm:h-7' : size === 'sm' ? 'h-9 sm:h-8' : undefined

  useEffect(() => {
    let cancelled = false
    if (!viewer) {
      setStatus(null)
      return
    }
    memberApi.followStatus(memberId).then(
      (next) => {
        if (!cancelled) {
          setStatus(next)
          setError(null)
        }
      },
      (cause) => {
        if (!cancelled) setError(cause instanceof Error ? cause.message : 'Could not load relationship.')
      },
    )
    return () => {
      cancelled = true
    }
  }, [memberId, viewer])

  if (!viewer) {
    return (
      <ButtonLink to="/auth/login" size={size} className={cn(tap, className)} iconLeft={<UserPlus className="h-3.5 w-3.5" aria-hidden />}>
        Follow
      </ButtonLink>
    )
  }

  if (error) return null
  if (!status || status.state === 'self') return null

  async function change() {
    setBusy(true)
    try {
      if (status?.state === 'following' || status?.state === 'request_pending') {
        await memberApi.unfollow(memberId)
        push({ tone: 'success', title: `You no longer follow ${displayName}.` })
      } else {
        const result = await memberApi.follow(memberId)
        push({ tone: 'success', title: result.state === 'requested' ? 'Follow request sent.' : `You now follow ${displayName}.` })
      }
      setStatus(await memberApi.followStatus(memberId))
    } catch (cause) {
      const message = cause instanceof ApiError ? cause.message : 'Could not update this relationship.'
      push({ tone: 'error', title: 'Action not completed', description: message })
    } finally {
      setBusy(false)
    }
  }

  if (status.state === 'blocked') {
    return <Button size={size} variant="outline" disabled className={cn(tap, className)}>Unavailable</Button>
  }
  if (status.state === 'following') {
    return <Button size={size} variant="outline" disabled={busy} className={cn('group', tap, className)} iconLeft={<Check className="h-3.5 w-3.5 text-brand-700" aria-hidden />} onClick={change} title="Unfollow">Following</Button>
  }
  if (status.state === 'request_pending') {
    return <Button size={size} variant="outline" disabled={busy} className={cn(tap, className)} iconLeft={<Clock className="h-3.5 w-3.5" aria-hidden />} onClick={change} title="Cancel follow request">Request pending</Button>
  }

  return <Button size={size} disabled={busy} className={cn(tap, className)} iconLeft={status.state === 'requested_you' ? <Check className="h-3.5 w-3.5" aria-hidden /> : <LockKeyhole className="h-3.5 w-3.5" aria-hidden />} onClick={change}>{status.state === 'requested_you' ? 'Follow back' : 'Follow'}</Button>
}
