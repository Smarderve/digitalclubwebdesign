import { Link } from 'react-router-dom'
import { ArrowRight, Award, CheckCircle2 } from '../../components/ui/icons'
import { PageHeader } from '../../components/app/primitives'
import { Badge } from '../../components/ui/badge'
import { ButtonLink } from '../../components/ui/button'
import { Card, CardHeader } from '../../components/ui/card'
import { EmptyState, Progress } from '../../components/ui/misc'
import { AccessBadge, CourseProgress, formatDate, useLmsLearner } from '../../features/lms/components'
import { assessmentState, certificateEligibility, courseProgress, useLms } from '../../features/lms/store'

export function MyLearning() {
  const learner = useLmsLearner()
  const lms = useLms()

  const enrolled = lms.enrollments
    .filter((enrollment) => enrollment.memberId === learner.id)
    .map((enrollment) => ({ enrollment, course: lms.courses.find((course) => course.id === enrollment.courseId) }))
    .filter((entry): entry is { enrollment: typeof entry.enrollment; course: NonNullable<typeof entry.course> } => Boolean(entry.course))

  const active = enrolled.filter((entry) => !entry.enrollment.completedAt)
  const completed = enrolled.filter((entry) => entry.enrollment.completedAt)

  return (
    <>
      <PageHeader
        title="My learning"
        description="Everything you have joined, with the next action for each course."
        breadcrumbs={[{ label: 'Learning hub', to: '/member/learning' }, { label: 'My learning' }]}
        actions={<ButtonLink to="/member/learning/courses" size="sm" variant="outline">Browse catalogue</ButtonLink>}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-lg border border-line bg-surface p-4">
          <p className="text-[0.6875rem] uppercase tracking-[0.08em] text-ink-400">In progress</p>
          <p className="mt-1 text-[1.375rem] font-semibold text-ink-950">{active.length}</p>
        </div>
        <div className="rounded-lg border border-line bg-surface p-4">
          <p className="text-[0.6875rem] uppercase tracking-[0.08em] text-ink-400">Completed courses</p>
          <p className="mt-1 text-[1.375rem] font-semibold text-ink-950">{completed.length}</p>
        </div>
        <div className="rounded-lg border border-line bg-surface p-4">
          <p className="text-[0.6875rem] uppercase tracking-[0.08em] text-ink-400">Valid certificates</p>
          <p className="mt-1 text-[1.375rem] font-semibold text-ink-950">
            {lms.certificates.filter((certificate) => certificate.memberId === learner.id && certificate.status === 'valid').length}
          </p>
        </div>
      </div>

      <section className="mt-6">
        <h2 className="mb-3 text-[0.9375rem] font-semibold text-ink-950">Continue where you left off</h2>
        {active.length ? (
          <div className="space-y-3">
            {active.map(({ course, enrollment }) => {
              const nextLesson = course.modules.flatMap((module) => module.lessons).find((lesson) => !enrollment.completedLessonIds.includes(lesson.id))
              const final = course.assessments.find((assessment) => assessment.kind === 'final')
              const finalState = final ? assessmentState(course, final, learner, enrollment) : undefined
              return (
                <div key={course.id} className="rounded-lg border border-line bg-surface p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge tone="outline">{course.category}</Badge>
                        <AccessBadge access={course.access} />
                        {finalState?.passed ? <Badge tone="green">Final passed</Badge> : null}
                      </div>
                      <h3 className="mt-2 text-[0.9375rem] font-semibold text-ink-950">
                        <Link to={`/member/learning/courses/${course.id}`} className="hover:text-brand-900">{course.title}</Link>
                      </h3>
                      <p className="mt-0.5 text-[0.75rem] text-ink-500">
                        Enrolled {formatDate(enrollment.enrolledAt)} · {courseProgress(course, enrollment)}% complete
                      </p>
                    </div>
                    {nextLesson ? (
                      <ButtonLink to={`/member/learning/courses/${course.id}/lessons/${nextLesson.id}`} size="sm">
                        Resume
                      </ButtonLink>
                    ) : (
                      <ButtonLink to={`/member/learning/courses/${course.id}`} size="sm">
                        Final assessment
                      </ButtonLink>
                    )}
                  </div>
                  <div className="mt-3">
                    <CourseProgress course={course} enrollment={enrollment} />
                  </div>
                  {nextLesson ? (
                    <p className="mt-2 text-[0.6875rem] text-ink-400">Next lesson: {nextLesson.title}</p>
                  ) : null}
                </div>
              )
            })}
          </div>
        ) : (
          <EmptyState
            title="No active course"
            description="Join a course from the catalogue and its lessons, assessments and progress will appear here."
            action={<ButtonLink to="/member/learning/courses" size="sm">Browse courses</ButtonLink>}
          />
        )}
      </section>

      <section className="mt-8">
        <h2 className="mb-3 text-[0.9375rem] font-semibold text-ink-950">Completed</h2>
        {completed.length ? (
          <div className="grid gap-3 lg:grid-cols-2">
            {completed.map(({ course, enrollment }) => {
              const eligibility = certificateEligibility(course, learner)
              const valid = lms.certificates.find(
                (certificate) => certificate.memberId === learner.id && certificate.courseId === course.id && certificate.status === 'valid',
              )
              return (
                <div key={course.id} className="rounded-lg border border-line bg-surface p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[0.875rem] font-medium text-ink-900">{course.title}</p>
                      <p className="mt-0.5 flex items-center gap-1.5 text-[0.6875rem] text-ink-400">
                        <CheckCircle2 className="h-3 w-3 text-brand-600" aria-hidden />
                        Completed {enrollment.completedAt ? formatDate(enrollment.completedAt) : ''} · {course.version}
                      </p>
                    </div>
                    {valid ? <Badge tone="green">Certificate</Badge> : eligibility.eligible ? <Badge tone="amber">Certificate pending</Badge> : null}
                  </div>
                  <div className="mt-2">
                    <Progress value={100} max={100} />
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-3 text-[0.6875rem]">
                    <Link to={`/member/learning/courses/${course.id}`} className="inline-flex items-center gap-1 font-medium text-brand-800 hover:underline">
                      Review course <ArrowRight className="h-3 w-3" aria-hidden />
                    </Link>
                    {valid ? (
                      <Link to={`/member/learning/certificates/${valid.id}`} className="inline-flex items-center gap-1 text-ink-600 hover:underline">
                        <Award className="h-3 w-3" aria-hidden /> Certificate
                      </Link>
                    ) : null}
                  </div>
                </div>
              )
            })}
          </div>
        ) : (
          <Card>
            <CardHeader title="Nothing completed yet" description="Finish every lesson and pass the final assessment to complete a course." />
          </Card>
        )}
      </section>
    </>
  )
}

export default MyLearning
