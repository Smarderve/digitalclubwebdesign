import type { ReactNode } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { Award, BookOpen, BookOpenCheck, CheckCircle2, Clock, Lock, MonitorPlay, ShieldCheck } from '../../components/ui/icons'
import { cn } from '../../lib/utils'
import { StatusText } from '../../components/ui/badge'
import { Progress } from '../../components/ui/misc'
import { useAuth } from '../../context/AuthContext'
import type { AccessKind, Course, Enrollment, LmsLesson, PracticalSubmission, SubmissionState } from './types'
import { learnerForName, useLms } from './store'

export const accessLabel: Record<AccessKind, string> = {
  free: 'Free',
  partial: 'Partially free',
  premium: 'Premium',
  'cert-restricted': 'Free · Premium certificate',
}

/** Course access is metadata, so it reads as a short label rather than a pill. */
export function AccessBadge({ access }: { access: AccessKind }) {
  const tone =
    access === 'partial' ? 'text-warning' : access === 'premium' ? 'text-ink-900' : access === 'cert-restricted' ? 'text-ink-600' : 'text-brand-800'
  return <span className={cn('text-[0.75rem] font-medium', tone)}>{accessLabel[access]}</span>
}

export function useLmsLearner() {
  const { user } = useAuth()
  useLms()
  return learnerForName(user?.name)
}

/** The LMS section links, identical on the real dashboard and its preview. */
export function LmsNav({ base, active }: { base: string; active: string }) {
  const items = [
    { label: 'Overview', to: base, key: 'overview' },
    { label: 'Courses', to: `${base}/courses`, key: 'courses' },
    { label: 'My learning', to: `${base}/my-learning`, key: 'my-learning' },
    { label: 'Paths', to: `${base}/paths`, key: 'paths' },
    { label: 'Certificates', to: `${base}/certificates`, key: 'certificates' },
    { label: 'Achievements', to: `${base}/achievements`, key: 'achievements' },
  ]
  return (
    <nav aria-label="Learning sections" className="mb-5 flex gap-1 overflow-x-auto border-b border-line pb-px scrollbar-thin">
      {items.map((item) => (
        <NavLink
          key={item.key}
          to={item.to}
          end={item.key === 'overview'}
          className={cn(
            'relative shrink-0 px-3 py-2.5 text-[0.8125rem] font-medium transition-colors',
            active === item.key
              ? 'text-brand-800 after:absolute after:inset-x-2 after:-bottom-px after:h-0.5 after:rounded-full after:bg-brand-700'
              : 'text-ink-500 hover:text-ink-900',
          )}
        >
          {item.label}
        </NavLink>
      ))}
    </nav>
  )
}

export function LessonKindMeta({ kind }: { kind: LmsLesson['kind'] }) {
  const map = {
    reading: { label: 'Reading', icon: BookOpen },
    video: { label: 'Video', icon: MonitorPlay },
    interactive: { label: 'Practice', icon: BookOpenCheck },
    code: { label: 'Code', icon: CheckCircle2 },
  } as const
  const entry = map[kind]
  const Icon = entry.icon
  return (
    <span className="inline-flex items-center gap-1 text-[0.6875rem] text-ink-400">
      <Icon className="h-3 w-3" aria-hidden />
      {entry.label}
    </span>
  )
}

const submissionTones: Record<SubmissionState, { label: string; tone: 'green' | 'amber' | 'red' | 'neutral' | 'blue' }> = {
  draft: { label: 'Draft', tone: 'neutral' },
  submitted: { label: 'Submitted', tone: 'blue' },
  under_review: { label: 'Under review', tone: 'amber' },
  changes_requested: { label: 'Changes requested', tone: 'amber' },
  passed: { label: 'Passed', tone: 'green' },
  failed: { label: 'Not passed', tone: 'red' },
}

export function SubmissionBadge({ state }: { state: PracticalSubmission['state'] }) {
  const entry = submissionTones[state]
  return <StatusText tone={entry.tone}>{entry.label}</StatusText>
}

/** The only demo marker on a sensitive record: a short, local label. */
export function DemoTag({ className }: { className?: string }) {
  return (
    <span className={cn('text-[0.6875rem] text-ink-400', className)}>Demo record</span>
  )
}

export function CertificateDemoNote() {
  return (
    <p className="flex items-start gap-1.5 text-[0.6875rem] leading-5 text-ink-400">
      <ShieldCheck className="mt-px h-3 w-3 shrink-0" aria-hidden />
      Demonstration credential only — not a real KIUT Digital Club certificate.
    </p>
  )
}

export function CourseProgress({ course, enrollment }: { course: Course; enrollment?: Enrollment }) {
  const total = course.modules.reduce((sum, module) => sum + module.lessons.length, 0)
  const done = enrollment?.completedLessonIds.length ?? 0
  return (
    <div>
      <Progress
        value={done}
        max={Math.max(1, total)}
        label={`${done} of ${total} lessons`}
        tone={enrollment?.completedAt ? 'brand' : 'neutral'}
      />
    </div>
  )
}

export function LockNote({ children }: { children: ReactNode }) {
  return (
    <p className="mt-1 flex items-start gap-1.5 text-[0.75rem] leading-5 text-warning">
      <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
      <span>{children}</span>
    </p>
  )
}

export function MetricHint({ children }: { children: ReactNode }) {
  return <span className="text-[0.6875rem] text-ink-400">{children}</span>
}

export function formatDate(value: string, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' }) {
  return new Date(value).toLocaleDateString('en-GB', opts)
}

export function statusTone(status: string): 'green' | 'amber' | 'red' | 'neutral' | 'blue' | 'dark' {
  if (status === 'published' || status === 'valid' || status === 'passed' || status === 'active') return 'green'
  if (status === 'draft' || status === 'submitted') return 'amber'
  if (status === 'archived' || status === 'revoked' || status === 'failed') return 'red'
  return 'neutral'
}

/** Course cards are links, not forms: the card is the navigation surface. */
export function CourseCard({
  course,
  progress,
  enrolled,
  certificate,
  href,
}: {
  course: import('./types').Course
  progress?: number
  enrolled?: boolean
  certificate?: 'earned' | 'eligible' | 'locked'
  href: string
}) {
  return (
    <Link
      to={href}
      data-reveal
      data-reveal-type="fade"
      className="group flex h-full flex-col rounded-lg border border-line bg-surface p-5 transition-colors hover:border-ink-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-700"
    >
      <p className="text-[0.75rem] text-ink-500">
        {course.category} · {course.difficulty} · {accessLabel[course.access]}
      </p>
      <h3 className="mt-3 text-[0.9375rem] font-semibold leading-snug text-ink-950 group-hover:text-brand-900">
        {course.title}
      </h3>
      <p className="mt-1 line-clamp-3 text-[0.8125rem] leading-6 text-ink-500">{course.summary}</p>
      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.6875rem] text-ink-400">
        <span className="inline-flex items-center gap-1">
          <Clock className="h-3 w-3" aria-hidden />
          {course.hours}h
        </span>
        <span>{course.modules.length} modules</span>
        <span>{course.modules.reduce((sum, module) => sum + module.lessons.length, 0)} lessons</span>
        {course.certificate !== 'none' ? (
          <span className="inline-flex items-center gap-1">
            <Award className="h-3 w-3" aria-hidden />
            {course.certificate === 'premium' ? 'Premium certificate' : 'Certificate'}
          </span>
        ) : null}
      </div>
      <div className="mt-auto pt-4">
        {enrolled ? (
          <div className="space-y-1.5">
            <Progress value={progress ?? 0} max={100} label="Progress" />
            <span className="text-[0.6875rem] font-medium text-brand-800">
              {certificate === 'earned' ? 'Certificate earned' : 'Continue course'}
            </span>
          </div>
        ) : (
          <span className="text-[0.6875rem] font-medium text-ink-400">Open course</span>
        )}
      </div>
    </Link>
  )
}
