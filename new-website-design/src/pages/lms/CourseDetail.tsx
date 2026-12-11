import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Award, CheckCircle2, Clock, FileText, Lock, ShieldCheck } from '../../components/ui/icons'
import { PageHeader } from '../../components/app/primitives'
import { Alert, Progress } from '../../components/ui/misc'
import { StatusText } from '../../components/ui/badge'
import { Button, ButtonLink } from '../../components/ui/button'
import { Card } from '../../components/ui/card'
import { useToast } from '../../context/ToastContext'
import {
  AccessBadge,
  CertificateDemoNote,
  CourseProgress,
  DemoTag,
  LessonKindMeta,
  LockNote,
  SubmissionBadge,
  accessLabel,
  formatDate,
  useLmsLearner,
} from '../../features/lms/components'
import {
  assessmentState,
  certificateEligibility,
  courseById,
  courseProgress,
  enrollmentFor,
  lmsActions,
  moduleComplete,
  moduleLocked,
  submissionFor,
  useLms,
} from '../../features/lms/store'

export function CourseDetail() {
  const { courseId } = useParams()
  const learner = useLmsLearner()
  const lms = useLms()
  const { push } = useToast()
  const course = courseById(courseId)
  const [practicalText, setPracticalText] = useState('')
  const [practicalFile, setPracticalFile] = useState('')

  if (!course) {
    return (
      <Alert tone="danger" title="Course not found">
        This course is not part of the demonstration catalogue. <Link to="/member/learning/courses" className="underline">Back to courses</Link>
      </Alert>
    )
  }

  const enrollment = enrollmentFor(learner.id, course.id)
  const eligibility = certificateEligibility(course, learner)
  const practical = course.practical ? submissionFor(learner.id, course.practical.id) : undefined
  const progress = courseProgress(course, enrollment)
  const totalLessons = course.modules.reduce((sum, module) => sum + module.lessons.length, 0)
  const nextLesson = course.modules
    .flatMap((module, moduleIndex) => module.lessons.map((lesson) => ({ lesson, moduleIndex })))
    .find(({ lesson }) => !enrollment?.completedLessonIds.includes(lesson.id))

  const enroll = () => {
    const result = lmsActions.enroll(learner.id, course.id)
    push({ tone: result.ok ? 'success' : 'error', title: result.ok ? 'Enrolled' : 'Could not enrol', description: result.message })
  }

  return (
    <>
      <PageHeader
        title={course.title}
        description={course.summary}
        breadcrumbs={[{ label: 'Learning hub', to: '/member/learning' }, { label: 'Courses', to: '/member/learning/courses' }, { label: course.title }]}
        actions={
          enrollment ? (
            nextLesson ? (
              <ButtonLink to={`/member/learning/courses/${course.id}/lessons/${nextLesson.lesson.id}`} size="sm">
                {progress === 0 ? 'Start course' : 'Resume course'}
              </ButtonLink>
            ) : (
              <ButtonLink to={`/member/learning/courses/${course.id}`} size="sm" variant="outline">
                Review curriculum
              </ButtonLink>
            )
          ) : (
            <Button size="sm" onClick={enroll} disabled={course.status !== 'published'}>
              Enrol in this course
            </Button>
          )
        }
      />

      <div className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-2 text-[0.75rem] text-ink-500">
        <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" aria-hidden />{course.hours} hours</span>
        <span>{course.modules.length} modules</span>
        <span>{totalLessons} lessons</span>
        <span>Version {course.version}</span>
        <span>Updated {formatDate(course.updatedAt)}</span>
      </div>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)] lg:gap-10">
        <div className="min-w-0 space-y-8">
          <section>
            <h2 className="text-[0.9375rem] font-semibold text-ink-950">About this course</h2>
            <p className="mt-2 max-w-[68ch] text-[0.875rem] leading-6 text-ink-600">{course.description}</p>
            <div className="mt-4">
              <h3 className="text-[0.8125rem] font-semibold text-ink-900">What you will be able to do</h3>
              <ul className="mt-2 space-y-1.5">
                {course.outcomes.map((outcome) => (
                  <li key={outcome} className="flex gap-2 text-[0.8125rem] leading-6 text-ink-700">
                    <CheckCircle2 className="mt-1 h-3.5 w-3.5 shrink-0 text-brand-600" aria-hidden />
                    {outcome}
                  </li>
                ))}
              </ul>
            </div>
            <p className="mt-4 text-[0.8125rem] leading-6 text-ink-700">
              <span className="font-medium text-ink-900">Prerequisites: </span>
              {course.prerequisites.length ? course.prerequisites.join(' · ') : 'None'}
            </p>
          </section>

          <section className="border-t border-line pt-6">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2 className="text-[0.9375rem] font-semibold text-ink-950">Curriculum</h2>
                <p className="mt-0.5 text-[0.75rem] text-ink-500">
                  {course.modules.length} modules · {totalLessons} lessons
                </p>
              </div>
              {enrollment ? <span className="text-[0.75rem] text-ink-500">{progress}% complete</span> : null}
            </div>
            <div className="mt-3 border-y border-line">
              {course.modules.map((module, moduleIndex) => {
                const lock = moduleLocked(course, enrollment, moduleIndex, learner)
                const done = moduleComplete(enrollment, module.id)
                return (
                  <details key={module.id} open={moduleIndex === 0} className="group border-b border-line last:border-b-0">
                    <summary className="flex cursor-pointer list-none flex-wrap items-start justify-between gap-3 py-4 hover:bg-surface-2/60">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-[0.75rem] text-ink-500">Module {moduleIndex + 1}</span>
                          {done ? <span className="text-[0.6875rem] text-brand-800">Complete</span> : null}
                          {!lock.allowed ? <StatusText tone="amber">Locked</StatusText> : null}
                        </div>
                        <p className="mt-1 text-[0.9375rem] font-semibold text-ink-950">{module.title}</p>
                        <p className="mt-0.5 text-[0.8125rem] text-ink-500">{module.summary}</p>
                        {!lock.allowed && lock.reason ? <LockNote>{lock.reason}</LockNote> : null}
                      </div>
                      <span className="text-[0.6875rem] text-ink-400">{module.lessons.length} lessons</span>
                    </summary>
                    <ul className="border-t border-line/70 bg-surface-2/30">
                      {module.lessons.map((lesson) => {
                        const complete = enrollment?.completedLessonIds.includes(lesson.id)
                        return (
                          <li key={lesson.id}>
                            <Link
                              to={
                                enrollment && lock.allowed
                                  ? `/member/learning/courses/${course.id}/lessons/${lesson.id}`
                                  : `/member/learning/courses/${course.id}`
                              }
                              className="flex flex-wrap items-center justify-between gap-2 py-3 pl-6 pr-2 hover:bg-surface-2"
                            >
                              <span className="min-w-0">
                                <span className="flex items-center gap-2 text-[0.8125rem] text-ink-800">
                                  {complete ? (
                                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-brand-600" aria-hidden />
                                  ) : lock.allowed ? (
                                    <FileText className="h-3.5 w-3.5 shrink-0 text-ink-300" aria-hidden />
                                  ) : (
                                    <Lock className="h-3.5 w-3.5 shrink-0 text-ink-300" aria-hidden />
                                  )}
                                  <span className="truncate">{lesson.title}</span>
                                </span>
                              </span>
                              <span className="flex items-center gap-3">
                                <LessonKindMeta kind={lesson.kind} />
                                <span className="text-[0.6875rem] text-ink-400">{lesson.minutes} min</span>
                              </span>
                            </Link>
                          </li>
                        )
                      })}
                    </ul>
                  </details>
                )
              })}
            </div>
          </section>

          <section className="border-t border-line pt-6">
            <h2 className="text-[0.9375rem] font-semibold text-ink-950">Assessments</h2>
            <p className="mt-0.5 text-[0.75rem] text-ink-500">Module checks and the final assessment.</p>
            <div className="mt-3 divide-y divide-line border-y border-line">
              {course.assessments.map((assessment) => {
                const state = assessmentState(course, assessment, learner, enrollment)
                const best = state.attempts.reduce((max, attempt) => Math.max(max, attempt.score), 0)
                return (
                  <div key={assessment.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-[0.875rem] font-medium text-ink-900">{assessment.title}</p>
                        <span className="text-[0.75rem] text-ink-500">{assessment.kind === 'final' ? 'Final' : 'Module check'}</span>
                        {state.passed ? <StatusText tone="green">Passed</StatusText> : null}
                      </div>
                      <p className="mt-1 text-[0.6875rem] text-ink-500">
                        {assessment.questions.length} questions · pass mark {assessment.passMark}% · {assessment.attemptLimit} attempts
                        {state.attempts.length ? ` · best ${best}%` : ''}
                      </p>
                      {!state.allowed && state.reason ? <LockNote>{state.reason}</LockNote> : null}
                    </div>
                    {state.allowed ? (
                      <ButtonLink
                        to={`/member/learning/courses/${course.id}/assessments/${assessment.id}`}
                        size="sm"
                        variant={state.passed ? 'outline' : 'primary'}
                      >
                        {state.passed ? 'Review result' : state.attempts.length ? 'Retake' : 'Start'}
                      </ButtonLink>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[0.6875rem] font-medium text-ink-400">
                        <Lock className="h-3.5 w-3.5" aria-hidden /> Locked
                      </span>
                    )}
                  </div>
                )
              })}
            </div>
          </section>

          {course.practical ? (
            <section className="border-t border-line pt-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-[0.9375rem] font-semibold text-ink-950">{course.practical.title}</h2>
                  <p className="mt-0.5 text-[0.75rem] text-ink-500">
                    Required for certification · pass mark {course.practical.passMark}%
                  </p>
                </div>
                {practical ? <SubmissionBadge state={practical.state} /> : null}
              </div>

              <p className="mt-3 max-w-[68ch] text-[0.8125rem] leading-6 text-ink-600">{course.practical.brief}</p>

              <div data-reveal-group className="mt-4 grid gap-5 sm:grid-cols-2">
                <div>
                  <h3 className="text-[0.8125rem] font-semibold text-ink-900">Objectives</h3>
                  <ul className="mt-1.5 space-y-1 text-[0.8125rem] text-ink-700">
                    {course.practical.objectives.map((objective) => (
                      <li key={objective} className="flex gap-2">
                        <span aria-hidden className="text-ink-300">•</span>
                        {objective}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="text-[0.8125rem] font-semibold text-ink-900">Deliverables</h3>
                  <p className="mt-1.5 text-[0.8125rem] leading-6 text-ink-700">{course.practical.deliverables}</p>
                  <p className="mt-1 text-[0.6875rem] text-ink-400">{course.practical.acceptedFiles}</p>
                </div>
              </div>

              <div className="mt-4">
                <h3 className="text-[0.8125rem] font-semibold text-ink-900">Rubric</h3>
                <ul className="mt-1.5 grid gap-1 sm:grid-cols-2">
                  {course.practical.rubric.map((criterion) => (
                    <li key={criterion.label} className="flex justify-between gap-3 text-[0.8125rem] text-ink-700">
                      <span>{criterion.label}</span>
                      <span className="tabular text-ink-500">{criterion.points} pts</span>
                    </li>
                  ))}
                </ul>
              </div>

              {practical ? (
                <div className="mt-4 border-l-2 border-line pl-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[0.8125rem] font-medium text-ink-900">Latest submission</p>
                    <span className="text-[0.6875rem] text-ink-400">{formatDate(practical.submittedAt)}</span>
                  </div>
                  <p className="mt-1 text-[0.8125rem] leading-6 text-ink-600">{practical.content}</p>
                  {practical.fileName ? <p className="mt-1 text-[0.6875rem] text-ink-400">Attached: {practical.fileName}</p> : null}
                  {practical.grade !== undefined ? (
                    <p className="mt-2 text-[0.75rem] font-medium text-ink-800">Graded {practical.grade}%</p>
                  ) : null}
                  {practical.feedback ? (
                    <p className="mt-1 text-[0.8125rem] leading-6 text-ink-600">{practical.feedback}</p>
                  ) : (
                    <p className="mt-1 text-[0.75rem] text-ink-500">A demo reviewer will grade this submission.</p>
                  )}
                </div>
              ) : null}

              <div className="mt-5 space-y-2">
                <label htmlFor="practical-submission" className="text-[0.75rem] font-medium text-ink-700">
                  {practical ? 'Submit a revised response' : 'Submit your work'}
                </label>
                <textarea
                  id="practical-submission"
                  rows={3}
                  value={practicalText}
                  onChange={(event) => setPracticalText(event.target.value)}
                  placeholder="Summarise what you built and where the evidence is. No real personal data."
                  className="w-full rounded-sm border border-ink-200 bg-surface px-3 py-2 text-[0.8125rem] text-ink-900 placeholder:text-ink-400 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-100"
                />
                <input
                  value={practicalFile}
                  onChange={(event) => setPracticalFile(event.target.value)}
                  placeholder="Optional file name, e.g. submission-demo.zip"
                  aria-label="Optional file name"
                  className="h-9 w-full max-w-sm rounded-sm border border-ink-200 bg-surface px-3 text-[0.8125rem] text-ink-900 placeholder:text-ink-400 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-100"
                />
                <div className="flex flex-wrap items-center gap-3">
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={!enrollment || practicalText.trim().length < 10}
                    onClick={() => {
                      const result = lmsActions.submitPractical(learner.id, course.id, course.practical!.id, practicalText.trim(), practicalFile.trim() || undefined)
                      push({ tone: result.ok ? 'success' : 'error', title: result.ok ? 'Submitted' : 'Could not submit', description: result.message })
                      if (result.ok) {
                        setPracticalText('')
                        setPracticalFile('')
                      }
                    }}
                  >
                    Submit for review
                  </Button>
                  <p className="text-[0.6875rem] text-ink-400">Stored in this browser only. No file is uploaded.</p>
                </div>
                {!enrollment ? <p className="text-[0.6875rem] text-warning">Enrol first to submit practical work.</p> : null}
              </div>
            </section>
          ) : null}
        </div>

        <div className="min-w-0 space-y-6">
          {/* One side panel: progress, access and certificate read as parts of
              the same decision, so they share a border and dividers. */}
          <Card>
            <div className="px-5 py-4">
              <h2 className="text-[0.875rem] font-semibold text-ink-950">Your progress</h2>
              {enrollment ? (
                <div className="mt-3 space-y-3">
                  <CourseProgress course={course} enrollment={enrollment} />
                  <p className="text-[0.75rem] text-ink-500">
                    Enrolled {formatDate(enrollment.enrolledAt)}
                    {enrollment.completedAt ? ` · completed ${formatDate(enrollment.completedAt)}` : ''}
                  </p>
                </div>
              ) : (
                <div className="mt-3 space-y-3">
                  <Progress value={0} max={100} label="Not enrolled" />
                  <p className="text-[0.8125rem] leading-6 text-ink-500">
                    Enrolling stores your place in this course in the browser. Opening a lesson never awards points.
                  </p>
                  <Button size="sm" onClick={enroll}>Enrol now</Button>
                </div>
              )}
            </div>

            <div className="border-t border-line px-5 py-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[0.875rem] font-semibold text-ink-950">Access</h2>
                <AccessBadge access={course.access} />
              </div>
              <p className="mt-2 text-[0.75rem] leading-5 text-ink-500">
                {course.access === 'free'
                  ? 'Every module, assessment and certificate is open to all members.'
                  : course.access === 'partial'
                    ? `Modules 1–${course.freeModules ?? 2} are free. Later modules need verified Premium access; the certificate follows the same rule.`
                    : course.access === 'premium'
                      ? 'This course and its certificate require verified Premium entitlement.'
                      : 'Learning content is free. The certification assessment and certificate require Premium.'}
              </p>
              <p className="mt-2 flex items-center justify-between gap-2 border-t border-line/70 pt-2 text-[0.75rem]">
                <span className="text-ink-500">Your demo plan</span>
                <span className="font-medium text-ink-700">{learner.plan === 'premium' ? 'Premium' : 'Free'}</span>
              </p>
              <p className="mt-1.5 text-[0.6875rem] leading-5 text-ink-400">
                Premium changes what you can open. It never changes points, ranking or grading.
              </p>
            </div>

            <div className="border-t border-line px-5 py-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-[0.875rem] font-semibold text-ink-950">Certificate</h2>
                <span className="text-[0.6875rem] text-ink-400">
                  {course.certificate === 'premium' ? 'Premium certificate' : 'Included'}
                </span>
              </div>
              {eligibility.certificate ? (
                <div className="mt-3 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <StatusText tone="green">Valid demo certificate</StatusText>
                    <DemoTag />
                  </div>
                  <p className="text-[0.8125rem] text-ink-700">
                    Issued {formatDate(eligibility.certificate.issuedAt)} · {eligibility.certificate.id}
                  </p>
                  <ButtonLink to={`/member/learning/certificates/${eligibility.certificate.id}`} size="sm" variant="outline">
                    Open certificate
                  </ButtonLink>
                </div>
              ) : (
                <div className="mt-3 space-y-2.5">
                  <ul className="space-y-1.5">
                    <Requirement done={eligibility.lessonsDone} label="All lessons complete" />
                    <Requirement done={eligibility.finalPassed} label="Final assessment passed" />
                    {course.practical ? <Requirement done={eligibility.practicalPassed} label="Practical assessment passed" /> : null}
                    <Requirement done={eligibility.premiumOk} label={course.certificate === 'premium' ? 'Verified Premium entitlement' : 'Certificate included'} />
                  </ul>
                  <CertificateDemoNote />
                </div>
              )}
            </div>
          </Card>

          <div className="flex items-center justify-between gap-2 text-[0.75rem]">
            <Link to="/member/learning/courses" className="inline-flex items-center gap-1 text-brand-800 hover:underline">
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden /> All courses
            </Link>
            <Link to="/member/learning/paths" className="inline-flex items-center gap-1 text-ink-500 hover:text-ink-900">
              Learning paths <ArrowRight className="h-3.5 w-3.5" aria-hidden />
            </Link>
          </div>

          <p className="flex items-start gap-1.5 text-[0.6875rem] leading-5 text-ink-400">
            <ShieldCheck className="mt-px h-3 w-3 shrink-0" aria-hidden />
            Demonstration course. Progress and certificates are simulated and stored in this browser.
          </p>
          <p className="flex items-start gap-1.5 text-[0.6875rem] leading-5 text-ink-400">
            <Award className="mt-px h-3 w-3 shrink-0" aria-hidden />
            {accessLabel[course.access]} · issued by KIUT Digital Club (demo).
          </p>
        </div>
      </div>
    </>
  )
}

function Requirement({ done, label }: { done: boolean; label: string }) {
  return (
    <li className="flex items-center gap-2 text-[0.8125rem] text-ink-700">
      <CheckCircle2 className={`h-3.5 w-3.5 shrink-0 ${done ? 'text-brand-600' : 'text-ink-300'}`} aria-hidden />
      <span className={done ? '' : 'text-ink-500'}>{label}</span>
    </li>
  )
}

export default CourseDetail
