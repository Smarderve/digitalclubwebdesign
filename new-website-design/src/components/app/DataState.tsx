import type { ReactNode } from 'react'
import { AlertCircle, RefreshCw } from '../ui/icons'
import { Button } from '../ui/button'
import { EmptyState } from '../ui'
import { PanelSkeleton, TableSkeleton } from './LoadingStates'

/**
 * Loading placeholder sized like the list it replaces, so the page never jumps.
 * It draws ruled rows (the club's list style), not a generic card grid; pages
 * with a different shape use the compositions in `LoadingStates` directly.
 */
export function LoadingBlock({
  label = 'Loading your records…',
  rows = 3,
  variant = 'list',
  columns = 4,
}: {
  label?: string
  rows?: number
  variant?: 'list' | 'table'
  columns?: number
}) {
  if (variant === 'table') {
    return <TableSkeleton label={label} columns={columns} rows={rows} />
  }
  return <PanelSkeleton label={label} rows={rows} />
}

/** The server's message, never a generic "something went wrong" fallback. */
export function ErrorBlock({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="rounded-lg border border-danger-line bg-danger-soft px-5 py-4">
      <div className="flex items-start gap-2.5">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger" aria-hidden />
        <div className="min-w-0 flex-1">
          <p className="text-[0.8125rem] font-semibold text-ink-900">We couldn't load this information</p>
          <p className="mt-0.5 text-[0.8125rem] leading-5 text-ink-600">{message}</p>
          {onRetry ? (
            <Button
              variant="outline"
              size="sm"
              className="mt-3"
              onClick={onRetry}
              iconLeft={<RefreshCw className="h-3.5 w-3.5" />}
            >
              Try again
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  )
}

export function EmptyBlock({
  title,
  description,
  icon,
  action,
  compact,
}: {
  title: string
  description: string
  icon?: ReactNode
  action?: ReactNode
  compact?: boolean
}) {
  return <EmptyState title={title} description={description} icon={icon} action={action} compact={compact} />
}
