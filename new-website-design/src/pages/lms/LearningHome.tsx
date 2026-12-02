import { useState } from 'react'
import { Link } from 'react-router-dom'
import * as Dialog from '@radix-ui/react-dialog'
import { ArrowRight, Award, BookOpen, CheckCircle2, Flame, Trophy, X } from 'lucide-react'
import { PageHeader, MetricRow, SectionTitle } from '../../components/app/primitives'
import { Alert, Progress } from '../../components/ui/misc'
import { StatusText } from '../../components/ui/badge'
import { Button, ButtonLink } from '../../components/ui/button'
import { Card, CardHeader } from '../../components/ui/card'
import { Select } from '../../components/ui/field'
import { useToast } from '../../context/ToastContext'
import { LmsNav, AccessBadge, CourseProgress, DemoTag, formatDate, useLmsLearner } from '../../features/lms/components'
import {
  courseProgress,
  leaderboard,
  lmsActions,
  memberAchievements,
  pointsFor,
  rankingFor,
  resetDemoState,
  useLms,
  validCertificates,
} from '../../features/lms/store'

export function LearningHome() {
  const learner = useLmsLearner()
  const lms = useLms()
  const { push } = useToast()
  const [resetOpen, setResetOpen] = useState(false)

  const enrollments = lms.enrollments.filter((enrollment) => enrollment.memberId === learner.id)
  const active = enrollments
    .map((enrollment) => ({ enrollment, course: lms.courses.find((course) => course.id === enrollment.courseId) }))
    .filter((entry): entry is { enrollment: typeof entry.enrollment; course: NonNullable<typeof entry.course> } => Boolean(entry.course) && !entry.enrollment.completedAt)
    .sort((a, b) => String(b.enrollment.enrolledAt).localeCompare(String(a.enrollment.enrolledAt)))
  const completed = enrollments.filter((enrollment) => enrollment.completedAt)
  const certificates = validCertificates(learner.id)
  const achievements = memberAchievements(learner.id).filter((entry) => entry.unlockedAt)
  const rank = rankingFor(learner.id)
  const points = pointsFor(learner.id)
  const next = active[0]
  const nextLesson = next
    ? next.course.modules.flatMap((module) => module.lessons).find((lesson) => !next.enrollment.completedLessonIds.includes(lesson.id))
    : undefined
  const top = leaderboard().slice(0, 4)

  return (
    <>
      <PageHeader
        title="Learning hub"
        description={`${learner.name} · ${learner.headline}`}
        breadcrumbs={[{ label: 'Home', to: '/member' }, { label: 'Learning hub' }]}
        actions={
          <ButtonLink to="/member/learning/courses" size="sm" iconRight={<ArrowRight className="h-3.5 w-3.5" />}>
            Browse courses
          </ButtonLink>
        }
      />
      <LmsNav base="/member/learning" active="overview" />

      <MetricRow
        items={[
          { label: 'Verified points', value: points.toLocaleString('en-GB'), hint: 'One ledger across the club', icon: <Trophy className="h-3.5 w-3.5" aria-hidden />, tone: 'brand' },
          { label: 'Club rank', value: `#${rank.rank}`, hint: `of ${rank.total} demo learners`, icon: <Trophy className="h-3.5 w-3.5" aria-hidden /> },
          { label: 'Certificates', value: certificates.length, hint: 'Valid demo credentials', icon: <Award className="h-3.5 w-3.5" aria-hidden /> },
          { label: 'Learning streak', value: `${learner.streak} days`, hint: 'Learning activity only', icon: <Flame className="h-3.5 w-3.5" aria-hidden />, tone: 'amber' },
        ]}
      />

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <section>
            <SectionTitle
              title={next ? 'Continue learning' : 'Start your first course'}
              description={next ? 'Pick up exactly where you stopped.' : 'Twelve demo courses are open in the catalogue.'}
              action={<Link to="/member/learning/my-learning" className="text-[0.75rem] font-medium text-brand-800 hover:underline">My learning</Link>}
            />
            {next ? (
              <Card className="p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[0.75rem] text-ink-500">{next.course.category}</span>
                      <AccessBadge access={next.course.access} />
                    </div>
                    <h3 className="mt-2 text-[1rem] font-semibold text-ink-950">{next.course.title}</h3>
                    <p className="mt-1 text-[0.8125rem] text-ink-500">
                      {nextLesson ? nextLesson.title : 'All lessons complete — finish the final assessment.'}
                    </p>
                  </div>
                  <ButtonLink
                    to={nextLesson ? `/member/learning/courses/${next.course.id}/lessons/${nextLesson.id}` : `/member/learning/courses/${next.course.id}`}
                    size="sm"
                  >
                    {nextLesson ? 'Resume lesson' : 'Open course'}
                  </ButtonLink>
                </div>
                <div className="mt-4">
                  <CourseProgress course={next.course} enrollment={next.enrollment} />
                </div>
                {nextLesson ? (
                  <p className="mt-2 text-[0.6875rem] text-ink-400">
                    Next: {nextLesson.title} · {nextLesson.minutes} min
                  </p>
                ) : null}
              </Card>
            ) : (
              <Card className="p-5">
                <p className="text-[0.875rem] text-ink-600">
                  You have no active course. Browse the catalogue, filter by access and enrol — progress is stored in this browser.
                </p>
                <ButtonLink to="/member/learning/courses" size="sm" className="mt-3">
                  Open the catalogue
                </ButtonLink>
              </Card>
            )}
          </section>

          <section>
            <SectionTitle title="Your courses" description={`${completed.length} completed · ${active.length} in progress`} />
            <div className="space-y-3">
              {enrollments.slice(0, 4).map((enrollment) => {
                const course = lms.courses.find((entry) => entry.id === enrollment.courseId)
                if (!course) return null
                return (
                  <Link
                    key={enrollment.courseId}
                    to={`/member/learning/courses/${course.id}`}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-surface px-4 py-3 transition-colors hover:border-ink-300"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-[0.8125rem] font-medium text-ink-900">{course.title}</p>
                      <p className="mt-0.5 text-[0.6875rem] text-ink-400">
                        {enrollment.completedAt ? `Completed ${formatDate(enrollment.completedAt)}` : 'In progress'} · {courseProgress(course, enrollment)}%
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="w-24">
                        <Progress value={courseProgress(course, enrollment)} max={100} />
                      </div>
                      <ChevronArrow />
                    </div>
                  </Link>
                )
              })}
              {enrollments.length === 0 ? <p className="text-[0.8125rem] text-ink-500">No enrollments yet.</p> : null}
            </div>
          </section>

          <section>
            <SectionTitle
              title="Achievements"
              description={`${achievements.length} of ${lms.achievements.length} unlocked`}
              action={<Link to="/member/learning/achievements" className="text-[0.75rem] font-medium text-brand-800 hover:underline">All achievements</Link>}
            />
            <div className="grid gap-2 sm:grid-cols-2">
              {achievements.slice(0, 4).map(({ achievement }) => (
                <div key={achievement.id} className="flex items-start gap-3 rounded-lg border border-line bg-surface p-3">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700">
                    <Award className="h-4 w-4" aria-hidden />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[0.8125rem] font-medium text-ink-900">{achievement.name}</p>
                    <p className="text-[0.6875rem] leading-5 text-ink-500">{achievement.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Up next" description="Assessments and practical work waiting on you." />
            <div className="divide-y divide-line/70">
              {active.slice(0, 3).map(({ course, enrollment }) => {
                const final = course.assessments.find((assessment) => assessment.kind === 'final')
                const finalDone = final
                  ? lms.attempts.some((attempt) => attempt.memberId === learner.id && attempt.assessmentId === final.id && attempt.passed)
                  : true
                return (
                  <div key={course.id} className="px-5 py-3.5">
                    <p className="text-[0.8125rem] font-medium text-ink-900">{course.title}</p>
                    <p className="mt-0.5 text-[0.6875rem] text-ink-500">
                      {enrollment.completedLessonIds.length} lessons done
                      {finalDone ? ' · final assessment passed' : final ? ' · final assessment pending' : ''}
                    </p>
                    {final && !finalDone ? (
                      <Link to={`/member/learning/courses/${course.id}`} className="mt-1 inline-flex text-[0.6875rem] font-semibold text-brand-800 hover:underline">
                        Open final assessment
                      </Link>
                    ) : null}
                  </div>
                )
              })}
              {active.length === 0 ? <p className="px-5 py-4 text-[0.8125rem] text-ink-500">Nothing pending.</p> : null}
            </div>
          </Card>

          <Card>
            <CardHeader title="Club leaderboard" description="Same verified score everyone sees." action={<Link to="/member/rankings" className="text-[0.75rem] font-medium text-brand-800 hover:underline">Rankings</Link>} />
            <ol className="divide-y divide-line/70">
              {top.map((entry, index) => (
                <li key={entry.member.id} className="flex items-center gap-3 px-5 py-3">
                  <span className="w-5 text-[0.75rem] font-semibold tabular text-ink-400">{index + 1}</span>
                  <span className="min-w-0 flex-1 truncate text-[0.8125rem] text-ink-800">
                    {entry.member.name}
                    {entry.member.id === learner.id ? <span className="ml-1 text-[0.6875rem] text-ink-400">(you)</span> : null}
                  </span>
                  <span className="text-[0.75rem] font-semibold tabular text-ink-900">{entry.points.toLocaleString('en-GB')}</span>
                </li>
              ))}
            </ol>
          </Card>

          <Card>
            <CardHeader title="Demo state" description="This browser only." />
            <div className="px-5 py-4">
              <p className="text-[0.75rem] leading-5 text-ink-500">
                Courses, points and certificates in the Learning Hub are simulated. Switch the demo learner to inspect Free and
                Premium states; resetting restores the seeded dataset.
              </p>
              <label className="mt-3 block text-[0.75rem] font-medium text-ink-700">
                Viewing as
                <Select
                  value={learner.id}
                  className="mt-1"
                  onChange={(event) => lmsActions.setActiveLearner(event.target.value)}
                  aria-label="Demo learner"
                >
                  {lms.members.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.name} — {member.plan}
                    </option>
                  ))}
                </Select>
              </label>
              <Button variant="outline" size="sm" className="mt-3" onClick={() => setResetOpen(true)}>
                Reset demo learning data
              </Button>
            </div>
          </Card>

          <Card>
            <CardHeader title="Warmups and sessions" />
            <div className="flex flex-col">
              <Link to="/member/quizzes" className="flex items-center justify-between border-b border-line/70 px-5 py-3 text-[0.8125rem] text-ink-800 hover:bg-surface-2">
                Warmup challenges <ArrowRight className="h-3.5 w-3.5 text-ink-400" aria-hidden />
              </Link>
              <Link to="/member/sessions/timetable" className="flex items-center justify-between px-5 py-3 text-[0.8125rem] text-ink-800 hover:bg-surface-2">
                Session timetable <ArrowRight className="h-3.5 w-3.5 text-ink-400" aria-hidden />
              </Link>
            </div>
          </Card>
        </div>
      </div>

      {certificates.length > 0 ? (
        <section className="mt-6">
          <SectionTitle title="Latest certificates" description="Demonstration credentials, clearly labelled." action={<Link to="/member/learning/certificates" className="text-[0.75rem] font-medium text-brand-800 hover:underline">All certificates</Link>} />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {certificates.slice(0, 3).map((certificate) => (
              <Link key={certificate.id} to={`/member/learning/certificates/${certificate.id}`} className="rounded-lg border border-line bg-surface p-4 hover:border-ink-300">
                <div className="flex items-center justify-between gap-2">
                  <StatusText tone="green">Valid</StatusText>
                  <DemoTag />
                </div>
                <p className="mt-2 text-[0.8125rem] font-medium text-ink-900">{certificate.courseTitle}</p>
                <p className="mt-0.5 text-[0.6875rem] text-ink-400">Issued {formatDate(certificate.issuedAt)}</p>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      <Dialog.Root open={resetOpen} onOpenChange={setResetOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-[75] bg-ink-950/40" />
          <Dialog.Content className="fixed left-1/2 top-1/2 z-[80] w-[min(92vw,420px)] -translate-x-1/2 -translate-y-1/2 rounded-xl border border-line bg-surface p-5 shadow-float focus:outline-none">
            <div className="flex items-start justify-between gap-3">
              <Dialog.Title className="text-[0.9375rem] font-semibold text-ink-950">Reset demo learning data?</Dialog.Title>
              <Dialog.Close aria-label="Close" className="rounded-full p-1 text-ink-500 hover:bg-ink-100">
                <X className="h-4 w-4" aria-hidden />
              </Dialog.Close>
            </div>
            <p className="mt-2 text-[0.8125rem] leading-6 text-ink-600">
              Enrollments, lesson progress, attempts, submissions, certificates, achievements and this browser's point ledger
              return to the seeded demo state. Nothing outside this browser is affected.
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <Dialog.Close asChild>
                <Button variant="outline" size="sm">Cancel</Button>
              </Dialog.Close>
              <Button
                variant="danger"
                size="sm"
                onClick={() => {
                  resetDemoState()
                  setResetOpen(false)
                  push({ tone: 'success', title: 'Demo learning data reset', description: 'Seeded courses, progress and points restored.' })
                }}
              >
                Reset data
              </Button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {active.length === 0 && completed.length === 0 ? (
        <div className="mt-6">
          <Alert tone="info" title="This is a demonstration catalogue">
            Every course, learner and certificate in the Learning Hub is fictional. Actions are stored locally in this browser.
          </Alert>
        </div>
      ) : null}

      <div className="mt-6 flex flex-wrap items-center gap-2 text-[0.6875rem] text-ink-400">
        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
        Outstanding work is tracked from the same records shown on this page.
        <BookOpen className="ml-3 h-3.5 w-3.5" aria-hidden />
        {lms.courses.length} courses · {lms.paths.length} learning paths
      </div>
    </>
  )
}

function ChevronArrow() {
  return <ArrowRight className="h-4 w-4 text-ink-300" aria-hidden />
}
