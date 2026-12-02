import type { ReactNode } from 'react'

/**
 * A short, quiet marker for a screen backed by seeded demonstration data.
 * It is text, not a pill: it labels the data, it is not a status of the
 * record itself.
 */
export function DemoBadge({ children = 'Sample data' }: { children?: ReactNode }) {
  return <span className="text-[0.6875rem] font-medium text-ink-400">{children}</span>
}

export function DemoNotice({ children }: { children?: ReactNode }) {
  return (
    <p className="mt-3 flex items-start gap-2 border-t border-line pt-3 text-[0.6875rem] leading-5 text-ink-400">
      <span aria-hidden className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-ink-300" />
      <span>
        {children ??
          'Sample records for demonstration. Edits stay in this browser and are never written to club records.'}
      </span>
    </p>
  )
}
