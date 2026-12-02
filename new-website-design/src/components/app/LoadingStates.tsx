import type { ReactNode } from 'react'
import { Skeleton } from '../ui'
import { cn } from '../../lib/utils'

/**
 * Loading placeholders that follow the shape of the page they replace.
 *
 * Every composition is decorative: the wrapper carries `role="status"` and a
 * screen-reader label, and the bars themselves are `aria-hidden`. Reduced
 * motion is handled globally in `index.css` and by the `motion-reduce` class,
 * so no skeleton loops for people who ask for stillness.
 */

function StatusRegion({
  label,
  children,
  className,
}: {
  label: string
  children: ReactNode
  className?: string
}) {
  return (
    <div role="status" aria-busy="true" aria-live="polite" className={cn('skeleton-delayed', className)}>
      <span className="sr-only">{label}</span>
      {children}
    </div>
  )
}

export function SkeletonLine({ className }: { className?: string }) {
  return <Skeleton className={cn('h-3 w-full', className)} />
}

/** Paragraph-shaped lines. The last line is short, like real prose. */
export function SkeletonText({ lines = 3, className }: { lines?: number; className?: string }) {
  return (
    <div className={cn('space-y-2', className)} aria-hidden>
      {Array.from({ length: lines }).map((_, index) => (
        <SkeletonLine key={index} className={index === lines - 1 && lines > 1 ? 'w-3/5' : undefined} />
      ))}
    </div>
  )
}

export function PageHeadingSkeleton({ actions = true }: { actions?: boolean }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3" aria-hidden>
      <div className="space-y-2">
        <Skeleton className="h-6 w-44" />
        <Skeleton className="h-3.5 w-64 max-w-full" />
      </div>
      {actions ? (
        <div className="flex gap-2">
          <Skeleton className="h-8 w-24 rounded-md" />
          <Skeleton className="h-8 w-28 rounded-md" />
        </div>
      ) : null}
    </div>
  )
}

/** The metric strip several dashboards open with. */
export function StatStripSkeleton({ cells = 4 }: { cells?: number }) {
  return (
    <div className={cn('grid gap-px overflow-hidden rounded-lg border border-line bg-line', cells > 2 ? 'sm:grid-cols-4' : 'sm:grid-cols-2')} aria-hidden>
      {Array.from({ length: cells }).map((_, index) => (
        <div key={index} className="space-y-2 bg-surface px-4 py-3.5">
          <Skeleton className="h-2.5 w-20" />
          <Skeleton className="h-5 w-14" />
        </div>
      ))}
    </div>
  )
}

/** A ruled panel: heading, then list rows separated by rules (not cards). */
export function PanelSkeleton({ rows = 3, className, label = 'Loading content' }: { rows?: number; className?: string; label?: string }) {
  return (
    <StatusRegion label={label}>
    <div className={cn('overflow-hidden rounded-lg border border-line bg-surface', className)} aria-hidden>
      <div className="border-b border-line px-5 py-3.5">
        <Skeleton className="h-3.5 w-32" />
      </div>
      <div className="divide-y divide-line">
        {Array.from({ length: rows }).map((_, index) => (
          <div key={index} className="flex items-center justify-between gap-4 px-5 py-3.5">
            <div className="min-w-0 flex-1 space-y-2">
              <Skeleton className="h-3.5 w-2/5" />
              <Skeleton className="h-3 w-3/5" />
            </div>
            <Skeleton className="h-6 w-16 shrink-0" />
          </div>
        ))}
      </div>
    </div>
    </StatusRegion>
  )
}

/**
 * Table skeleton that keeps the real header and column structure. Column
 * widths are given by the caller so it lines up with the loaded table.
 */
export function TableSkeleton({
  columns = 5,
  rows = 6,
  widths,
  label = 'Loading table',
}: {
  columns?: number
  rows?: number
  widths?: string[]
  label?: string
}) {
  const template = (widths ?? ['2fr', '1.4fr', '1fr', '1fr', '0.8fr']).slice(0, columns).join(' ')
  return (
    <StatusRegion label={label}>
      <div className="overflow-hidden rounded-lg border border-line bg-surface">
        <div className="border-b border-line bg-canvas/60 px-4 py-2.5" aria-hidden>
          <div className="grid gap-4" style={{ gridTemplateColumns: template }}>
            {Array.from({ length: columns }).map((_, index) => (
              <Skeleton key={index} className="h-2.5 w-16 max-w-full" />
            ))}
          </div>
        </div>
        <div className="divide-y divide-line" aria-hidden>
          {Array.from({ length: rows }).map((_, rowIndex) => (
            <div key={rowIndex} className="grid items-center gap-4 px-4 py-3" style={{ gridTemplateColumns: template }}>
              {Array.from({ length: columns }).map((_, columnIndex) => (
                <Skeleton
                  key={columnIndex}
                  className={cn('h-3', columnIndex === 0 ? 'w-4/5' : columnIndex === columns - 1 ? 'w-12' : 'w-3/5')}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
    </StatusRegion>
  )
}

/** Member dashboard: summary strip, a ruled panel and a narrower side panel. */
export function DashboardSkeleton({ label = 'Loading your dashboard' }: { label?: string }) {
  return (
    <StatusRegion label={label} className="space-y-5">
      <div className="rounded-lg border border-line bg-surface p-5" aria-hidden>
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="flex gap-8">
            <div className="space-y-2">
              <Skeleton className="h-2.5 w-16" />
              <Skeleton className="h-8 w-12" />
            </div>
            <div className="space-y-2">
              <Skeleton className="h-2.5 w-16" />
              <Skeleton className="h-8 w-12" />
            </div>
          </div>
          <Skeleton className="h-3 w-28" />
        </div>
        <Skeleton className="mt-5 h-2 w-full max-w-[440px] rounded-full" />
      </div>
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1.45fr_0.9fr]">
        <PanelSkeleton rows={5} />
        <PanelSkeleton rows={4} />
      </div>
    </StatusRegion>
  )
}

/** Editorial index (news, blogs): one lead article beside a ruled list. */
export function EditorialSkeleton({ label = 'Loading articles', lead = true }: { label?: string; lead?: boolean }) {
  return (
    <StatusRegion label={label} className="grid gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:items-start">
      {lead ? (
        <div className="space-y-3 border-t-2 border-ink-900/20 pt-5" aria-hidden>
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-9 w-11/12" />
          <Skeleton className="h-9 w-3/4" />
          <SkeletonText lines={3} className="max-w-[62ch] pt-1" />
          <Skeleton className="mt-2 h-3 w-32" />
        </div>
      ) : null}
      <div className="border-t border-line" aria-hidden>
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="space-y-2 border-b border-line py-4">
            <div className="flex items-baseline justify-between gap-3">
              <Skeleton className="h-2.5 w-20" />
              <Skeleton className="h-2.5 w-12" />
            </div>
            <Skeleton className="h-4 w-10/12" />
            <Skeleton className="h-3 w-full" />
            <Skeleton className="h-3 w-4/5" />
          </div>
        ))}
      </div>
    </StatusRegion>
  )
}

/** A single editorial record, with the real reading measure. */
export function ArticleSkeleton({ label = 'Loading article' }: { label?: string }) {
  return (
    <StatusRegion label={label} className="mx-auto max-w-[760px] space-y-4 py-2">
      <Skeleton className="h-3 w-24" />
      <Skeleton className="h-10 w-10/12" />
      <Skeleton className="h-10 w-7/12" />
      <SkeletonText lines={2} className="pt-2" />
      <SkeletonText lines={4} className="pt-3" />
      <SkeletonText lines={3} />
    </StatusRegion>
  )
}

/** Masonry gallery: same responsive columns and mixed aspect ratios. */
export function GalleryGridSkeleton({ label = 'Loading club media' }: { label?: string }) {
  const aspects = ['aspect-[4/5]', 'aspect-square', 'aspect-[4/3]', 'aspect-square', 'aspect-[4/5]', 'aspect-[4/3]']
  return (
    <StatusRegion label={label}>
      <div className="columns-1 gap-3 sm:columns-2 sm:gap-4 lg:columns-3 [&>*]:mb-3 sm:[&>*]:mb-4">
        {aspects.map((aspect, index) => (
          <div key={index} className="break-inside-avoid overflow-hidden border border-line bg-surface" aria-hidden>
            <Skeleton className={cn('w-full rounded-none', aspect)} />
            <div className="flex items-start justify-between gap-3 p-3">
              <div className="flex-1 space-y-1.5">
                <Skeleton className="h-3 w-3/5" />
                <Skeleton className="h-2.5 w-2/5" />
              </div>
              <Skeleton className="h-5 w-12 rounded-full" />
            </div>
          </div>
        ))}
      </div>
    </StatusRegion>
  )
}

/** Course detail: sectioned body with the single side panel. */
export function CourseSkeleton({ label = 'Loading course' }: { label?: string }) {
  return (
    <StatusRegion label={label} className="space-y-5">
      <div className="space-y-3">
        <Skeleton className="h-2.5 w-24" />
        <Skeleton className="h-8 w-8/12" />
        <SkeletonText lines={2} className="max-w-[62ch]" />
      </div>
      <div className="grid gap-5 lg:grid-cols-[1.6fr_0.9fr] lg:items-start">
        <div className="space-y-5">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="overflow-hidden rounded-lg border border-line bg-surface">
              <div className="border-b border-line px-5 py-3.5">
                <Skeleton className="h-3.5 w-40" />
              </div>
              <div className="space-y-3 px-5 py-4">
                <Skeleton className="h-3.5 w-3/4" />
                <SkeletonText lines={2} />
              </div>
            </div>
          ))}
        </div>
        <PanelSkeleton rows={3} />
      </div>
    </StatusRegion>
  )
}

/** Assessment: question stem then answer options, no timer implied. */
export function QuizSkeleton({ label = 'Preparing your attempt' }: { label?: string }) {
  return (
    <StatusRegion label={label} className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-3 w-16" />
      </div>
      <div className="rounded-lg border border-line bg-surface p-5">
        <div className="space-y-3" aria-hidden>
          <Skeleton className="h-4 w-4/5" />
          <Skeleton className="h-4 w-3/5" />
        </div>
        <div className="mt-5 space-y-2.5" aria-hidden>
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="flex items-center gap-3 rounded-md border border-line px-3.5 py-3">
              <Skeleton className="h-4 w-4 rounded-full" />
              <Skeleton className="h-3 w-2/5" />
            </div>
          ))}
        </div>
      </div>
      <div className="flex justify-end gap-2">
        <Skeleton className="h-8 w-24 rounded-md" />
      </div>
    </StatusRegion>
  )
}

/** Digital ID / certificate: the document keeps its printed aspect ratio. */
export function DocumentSkeleton({ label = 'Loading your digital ID' }: { label?: string }) {
  return (
    <StatusRegion label={label} className="space-y-5">
      <div className="mx-auto w-full max-w-[420px] overflow-hidden rounded-xl border border-line bg-surface" aria-hidden>
        <Skeleton className="h-2 w-full rounded-none" />
        <div className="space-y-4 p-5">
          <div className="flex items-center gap-3">
            <Skeleton className="h-12 w-12 rounded-full" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-3.5 w-3/5" />
              <Skeleton className="h-2.5 w-2/5" />
            </div>
          </div>
          <Skeleton className="aspect-[85.6/54] w-full rounded-md" />
          <div className="grid grid-cols-2 gap-3">
            <Skeleton className="h-3 w-full" />
            <Skeleton className="h-3 w-full" />
            <Skeleton className="h-3 w-3/4" />
            <Skeleton className="h-3 w-2/3" />
          </div>
        </div>
      </div>
      <PanelSkeleton rows={2} />
    </StatusRegion>
  )
}

/** Article cards in a reading column. */
export function ArticleListSkeleton({ cards = 3, label = 'Loading articles' }: { cards?: number; label?: string }) {
  return (
    <StatusRegion label={label} className="mt-4 space-y-4">
      {Array.from({ length: cards }).map((_, index) => (
        <div key={index} className="grid gap-4 border-b border-line pb-4 sm:grid-cols-[180px_1fr]" aria-hidden>
          <Skeleton className="aspect-[4/3] w-full rounded-md" />
          <div className="space-y-2">
            <Skeleton className="h-2.5 w-24" />
            <Skeleton className="h-4 w-4/5" />
            <SkeletonText lines={2} />
          </div>
        </div>
      ))}
    </StatusRegion>
  )
}

/** Profile: avatar and metadata beside the biography sections. */
export function ProfileSkeleton({ label = 'Loading profile' }: { label?: string }) {
  return (
    <StatusRegion label={label} className="space-y-6">
      <div className="flex flex-wrap items-start gap-4">
        <Skeleton className="h-20 w-20 rounded-full" />
        <div className="min-w-0 flex-1 space-y-2.5">
          <Skeleton className="h-6 w-52 max-w-full" />
          <Skeleton className="h-3 w-40" />
          <Skeleton className="h-3 w-64 max-w-full" />
        </div>
      </div>
      <PanelSkeleton rows={3} />
    </StatusRegion>
  )
}

/** A grid of editorial person cards (leaders, members). */
export function ProfileGridSkeleton({ cards = 6, label = 'Loading profiles' }: { cards?: number; label?: string }) {
  return (
    <StatusRegion label={label}>
      <div className="mt-6 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: cards }).map((_, index) => (
          <div key={index} className="space-y-3" aria-hidden>
            <Skeleton className="aspect-[4/3] w-full rounded-lg" />
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-3 w-1/2" />
            <SkeletonText lines={2} />
          </div>
        ))}
      </div>
    </StatusRegion>
  )
}

/** Upcoming events: dated rows beside the archive panel. */
export function EventListSkeleton({ label = 'Loading events' }: { label?: string }) {
  return (
    <StatusRegion label={label} className="grid gap-10 lg:grid-cols-[1.1fr_0.9fr]">
      <div className="divide-y divide-line border-y border-line" aria-hidden>
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="grid gap-4 py-5 sm:grid-cols-[84px_1fr]">
            <div className="space-y-2 border-l-2 border-brand-200 pl-3">
              <Skeleton className="h-2.5 w-8" />
              <Skeleton className="h-6 w-9" />
              <Skeleton className="h-2.5 w-8" />
            </div>
            <div className="space-y-2">
              <Skeleton className="h-4 w-3/5" />
              <Skeleton className="h-3 w-2/5" />
              <SkeletonText lines={2} />
              <Skeleton className="h-8 w-24 rounded-md" />
            </div>
          </div>
        ))}
      </div>
      <div className="rounded-lg border border-line bg-canvas/60 p-5" aria-hidden>
        <Skeleton className="h-3.5 w-24" />
        <div className="mt-4 space-y-3">
          <Skeleton className="h-4 w-4/5" />
          <Skeleton className="h-3 w-2/5" />
          <SkeletonText lines={3} />
        </div>
      </div>
    </StatusRegion>
  )
}

/** Settings: field-shaped rows inside the existing form panels. */
export function FormSkeleton({ fields = 4, label = 'Loading settings' }: { fields?: number; label?: string }) {
  return (
    <StatusRegion label={label} className="space-y-5">
      <div className="rounded-lg border border-line bg-surface" aria-hidden>
        <div className="border-b border-line px-5 py-3.5">
          <Skeleton className="h-3.5 w-36" />
        </div>
        <div className="grid gap-4 px-5 py-4 sm:grid-cols-2">
          {Array.from({ length: fields }).map((_, index) => (
            <div key={index} className="space-y-1.5">
              <Skeleton className="h-2.5 w-24" />
              <Skeleton className="h-9 w-full rounded-md" />
            </div>
          ))}
        </div>
        <div className="flex justify-end gap-2 border-t border-line px-5 py-3">
          <Skeleton className="h-8 w-20 rounded-md" />
          <Skeleton className="h-8 w-24 rounded-md" />
        </div>
      </div>
    </StatusRegion>
  )
}

/**
 * Session restoration: the dashboard frame drawn immediately, so the visitor
 * sees the shell and its destination shape rather than a white screen.
 */
export function BootLoadingScreen({ label = 'Restoring your session' }: { label?: string }) {
  return (
    <div className="min-h-screen bg-canvas" role="status" aria-busy="true" aria-live="polite">
      <span className="sr-only">{label}</span>
      <span aria-hidden className="fixed inset-x-0 top-0 z-[90] h-0.5 bg-brand-600/70" />
      <div aria-hidden className="fixed bottom-3 left-3 top-3 hidden w-[232px] flex-col gap-3 lg:flex">
        <div className="rail-block flex h-16 shrink-0 items-center gap-2.5 rounded-2xl p-2">
          <div className="h-9 w-9 shrink-0 rounded-md bg-ink-100" />
          <div className="min-w-0 flex-1 space-y-1.5">
            <Skeleton className="h-3 w-28" />
            <Skeleton className="h-2.5 w-20" />
          </div>
        </div>
        <div className="rail-block flex min-h-0 flex-1 flex-col justify-center gap-2 rounded-2xl p-3">
          {Array.from({ length: 7 }).map((_, index) => (
            <div key={index} className="flex h-11 items-center gap-3 px-2">
              <Skeleton className="h-5 w-5 rounded-sm" />
              <Skeleton className={cn('h-3', index % 2 ? 'w-24' : 'w-32')} />
            </div>
          ))}
        </div>
        <div className="rail-block h-14 shrink-0 rounded-2xl" />
      </div>
      <div className="min-h-screen lg:pl-[256px]" aria-hidden>
        <div className="sticky top-3 z-20 px-3 sm:px-4 lg:px-5">
          <div className="rail-block flex h-12 items-center rounded-2xl px-3 sm:h-14">
            <Skeleton className="h-3.5 w-32" />
          </div>
        </div>
        <div className="mx-auto w-full max-w-[1320px] px-4 pb-10 pt-6 sm:px-6 lg:px-5 lg:pt-7">
          <PageHeadingSkeleton />
          <div className="mt-5">
            <DashboardSkeleton label={label} />
          </div>
        </div>
      </div>
    </div>
  )
}
