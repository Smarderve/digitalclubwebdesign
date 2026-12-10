import { Link } from 'react-router-dom'
import { ArrowRight, Award, BookOpen, CheckCircle2, Flame, Trophy } from '../../components/ui/icons'
import { PageHeader, MetricRow, SectionTitle } from '../../components/app/primitives'
import { Alert, Progress } from '../../components/ui/misc'
import { StatusText } from '../../components/ui/badge'
import { ButtonLink } from '../../components/ui/button'
import { Card } from '../../components/ui/card'
import { LmsNav, AccessBadge, CourseProgress, DemoTag, formatDate, useLmsLearner } from '../../features/lms/components'
import {
  courseProgress,
  leaderboard,
  memberAchievements,
  pointsFor,
  rankingFor,
  useLms,
  validCertificates,
} from '../../features/lms/store'

export function LearningHome() {
  const learner = useLmsLearner()
  const lms = useLms()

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
            <div className="divide-y divide-line border-y border-line">
              {enrollments.slice(0, 4).map((enrollment) => {
                const course = lms.courses.find((entry) => entry.id === enrollment.courseId)
                if (!course) return null
                return (
                  <Link
                    key={enrollment.courseId}
                    to={`/member/learning/courses/${course.id}`}
                    className="flex flex-wrap items-center justify-between gap-3 py-3 transition-colors hover:bg-surface-2/50"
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
            <ul className="divide-y divide-line border-y border-line">
              {achievements.slice(0, 4).map(({ achievement }) => (
                <li key={achievement.id} className="flex items-start gap-3 py-3">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700">
                    <Award className="h-4 w-4" aria-hidden />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[0.8125rem] font-medium text-ink-900">{achievement.name}</p>
                    <p className="text-[0.6875rem] leading-5 text-ink-500">{achievement.description}</p>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <div className="min-w-0">
          <Card>
            <div className="px-5 pb-1 pt-4">
              <h2 className="text-[0.875rem] font-semibold text-ink-950">Up next</h2>
              <p className="mt-0.5 text-[0.75rem] text-ink-500">Assessments and practical work waiting on you.</p>
            </div>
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
            <div className="border-t border-line px-5 pb-1 pt-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[0.875rem] font-semibold text-ink-950">Club leaderboard</h2>
                <Link to="/member/rankings" className="text-[0.75rem] font-medium text-brand-800 hover:underline">Rankings</Link>
              </div>
              <p className="mt-0.5 text-[0.75rem] text-ink-500">Same verified score everyone sees.</p>
            </div>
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
            <div className="border-t border-line px-5 py-3">
              <h2 className="text-[0.875rem] font-semibold text-ink-950">Warmups and sessions</h2>
            </div>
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
          <div data-reveal-group className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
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
