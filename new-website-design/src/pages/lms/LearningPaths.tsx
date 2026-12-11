import { Link } from 'react-router-dom'
import { ArrowRight, CheckCircle2, Clock } from '../../components/ui/icons'
import { PageHeader } from '../../components/app/primitives'
import { Badge } from '../../components/ui/badge'
import { Progress } from '../../components/ui/misc'
import { Pagination } from '../../components/ui/misc'
import { AccessBadge, useLmsLearner } from '../../features/lms/components'
import { courseProgress, enrollmentFor, useLms } from '../../features/lms/store'
import { useState } from 'react'

export function LearningPaths() {
  const learner = useLmsLearner()
  const lms = useLms()
  const [page, setPage] = useState(1)

  return (
    <>
      <PageHeader
        title="Learning paths"
        description="Curated sequences of courses. A path is guidance, not a gate — every course can also be taken on its own."
        breadcrumbs={[{ label: 'Learning hub', to: '/member/learning' }, { label: 'Paths' }]}
      />

      <div data-reveal-group className="grid gap-5 lg:grid-cols-2">
        {lms.paths.map((path) => {
          const courses = path.courseIds.map((id) => lms.courses.find((course) => course.id === id)).filter(Boolean)
          const completed = courses.filter((course) => enrollmentFor(learner.id, course!.id)?.completedAt).length
          const percent = Math.round((completed / Math.max(1, courses.length)) * 100)
          return (
            <section key={path.id} className="rounded-lg border border-line bg-surface">
              <header className="border-b border-line px-5 py-4">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge tone="outline">{path.level}</Badge>
                  <span className="inline-flex items-center gap-1 text-[0.6875rem] text-ink-400">
                    <Clock className="h-3 w-3" aria-hidden /> {path.hours} hours
                  </span>
                  <span className="text-[0.6875rem] text-ink-400">{courses.length} courses</span>
                </div>
                <h2 className="mt-2 text-[1rem] font-semibold text-ink-950">{path.title}</h2>
                <p className="mt-1 text-[0.8125rem] leading-6 text-ink-500">{path.summary}</p>
                <div className="mt-3">
                  <Progress value={percent} max={100} label={`${completed} of ${courses.length} courses complete`} />
                </div>
              </header>
              <ol className="divide-y divide-line/70">
                {courses.map((course, index) => {
                  if (!course) return null
                  const enrollment = enrollmentFor(learner.id, course.id)
                  return (
                    <li key={course.id} className="flex items-center gap-3 px-5 py-3">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-ink-200 text-[0.6875rem] font-semibold tabular text-ink-500">
                        {enrollment?.completedAt ? <CheckCircle2 className="h-3.5 w-3.5 text-brand-600" aria-hidden /> : index + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <Link to={`/member/learning/courses/${course.id}`} className="block truncate text-[0.8125rem] font-medium text-ink-900 hover:text-brand-900">
                          {course.title}
                        </Link>
                        <p className="mt-0.5 flex flex-wrap items-center gap-2 text-[0.6875rem] text-ink-400">
                          <AccessBadge access={course.access} />
                          <span>{course.hours}h</span>
                          {enrollment ? <span>{courseProgress(course, enrollment)}% complete</span> : null}
                        </p>
                      </div>
                      <ArrowRight className="h-4 w-4 shrink-0 text-ink-300" aria-hidden />
                    </li>
                  )
                })}
              </ol>
              <footer className="flex items-center justify-between gap-2 border-t border-line px-5 py-3">
                <p className="text-[0.6875rem] text-ink-400">Course order is a recommendation.</p>
                <Link
                  to={`/member/learning/courses`}
                  className="text-[0.75rem] font-medium text-brand-800 hover:underline"
                >
                  Open catalogue
                </Link>
              </footer>
            </section>
          )
        })}
      </div>

      <div className="mt-6">
        <Pagination page={page} pageCount={1} onChange={setPage} totalLabel={`${lms.paths.length} learning paths`} />
      </div>

      <p className="mt-4 text-[0.6875rem] leading-5 text-ink-400">
        Paths and their descriptions are fictional demonstration content created for this prototype.
      </p>
    </>
  )
}

export default LearningPaths
