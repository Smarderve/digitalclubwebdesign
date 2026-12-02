import { Link } from 'react-router-dom'
import { Award, BookOpen, ClipboardList, Users } from '../../components/ui/icons'
import { PageHeader, MetricRow, SectionTitle } from '../../components/app/primitives'
import { Badge } from '../../components/ui/badge'
import { Card, CardHeader } from '../../components/ui/card'
import { TBody, TD, TH, THead, TR, TableWrap } from '../../components/ui/table'
import { Progress } from '../../components/ui/misc'
import { formatDate, statusTone } from '../../features/lms/components'
import { courseProgress, enrollmentFor, pointsFor, useLms } from '../../features/lms/store'

export function AdminLearningDashboard() {
  const lms = useLms()
  const published = lms.courses.filter((course) => course.status === 'published')
  const enrollments = lms.enrollments
  const completions = enrollments.filter((enrollment) => enrollment.completedAt)
  const pending = lms.submissions.filter((submission) => submission.state === 'under_review' || submission.state === 'submitted')
  const valid = lms.certificates.filter((certificate) => certificate.status === 'valid')
  const attempted = lms.attempts
  const averageScore = attempted.length ? Math.round(attempted.reduce((sum, attempt) => sum + attempt.score, 0) / attempted.length) : 0
  const completionRate = enrollments.length ? Math.round((completions.length / enrollments.length) * 100) : 0

  return (
    <>
      <PageHeader
        title="Learning management"
        description="Courses, curriculum, assessment results and practical grading across the demonstration platform."
        actions={
          <>
            <Link to="/admin/learning/practicals" className="inline-flex h-8 items-center gap-1.5 rounded-sm border border-ink-200 bg-surface px-3 text-small font-medium text-ink-800 hover:bg-ink-50">
              Review queue · {pending.length}
            </Link>
            <Link to="/admin/learning/courses" className="inline-flex h-8 items-center gap-1.5 rounded-sm bg-[rgb(var(--btn-primary))] px-3 text-small font-medium text-white hover:bg-[rgb(var(--btn-primary-hover))]">
              Manage courses
            </Link>
          </>
        }
      />

      <MetricRow
        items={[
          { label: 'Published courses', value: published.length, hint: `${lms.courses.length} total including drafts`, icon: <BookOpen className="h-3.5 w-3.5" aria-hidden />, tone: 'brand' },
          { label: 'Enrollments', value: enrollments.length, hint: `${completionRate}% completion rate`, icon: <Users className="h-3.5 w-3.5" aria-hidden /> },
          { label: 'Pending reviews', value: pending.length, hint: 'Practical submissions waiting', icon: <ClipboardList className="h-3.5 w-3.5" aria-hidden />, tone: 'amber' },
          { label: 'Valid certificates', value: valid.length, hint: `${lms.certificates.length - valid.length} revoked`, icon: <Award className="h-3.5 w-3.5" aria-hidden /> },
        ]}
      />

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader
            title="Course performance"
            description="Derived from the same enrollments, attempts and certificates shown to learners."
            action={<Link to="/admin/learning/courses" className="text-[0.75rem] font-medium text-brand-800 hover:underline">All courses</Link>}
          />
          <TableWrap>
            <THead>
              <TR>
                <TH>Course</TH>
                <TH>Status</TH>
                <TH>Enrolled</TH>
                <TH>Completed</TH>
                <TH>Avg. assessment</TH>
              </TR>
            </THead>
            <TBody>
              {lms.courses.map((course) => {
                const courseEnrollments = enrollments.filter((enrollment) => enrollment.courseId === course.id)
                const done = courseEnrollments.filter((enrollment) => enrollment.completedAt).length
                const scores = attempted.filter((attempt) => attempt.courseId === course.id)
                const average = scores.length ? Math.round(scores.reduce((sum, attempt) => sum + attempt.score, 0) / scores.length) : null
                return (
                  <TR key={course.id}>
                    <TD>
                      <Link to={`/admin/learning/courses/${course.id}`} className="font-medium text-ink-900 hover:text-brand-900">
                        {course.title}
                      </Link>
                      <p className="text-[0.6875rem] text-ink-400">{course.category} · v{course.version}</p>
                    </TD>
                    <TD><Badge tone={statusTone(course.status)}>{course.status}</Badge></TD>
                    <TD className="tabular">{courseEnrollments.length}</TD>
                    <TD className="tabular">{done}</TD>
                    <TD className="tabular">{average === null ? '—' : `${average}%`}</TD>
                  </TR>
                )
              })}
            </TBody>
          </TableWrap>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Assessment performance" description={`${attempted.length} recorded attempts · average ${averageScore}%`} />
            <div className="space-y-3 px-5 py-4">
              {['web-foundations', 'javascript', 'net-config', 'ethical-hacking', 'fullstack'].map((courseId) => {
                const course = lms.courses.find((entry) => entry.id === courseId)
                if (!course) return null
                const scores = attempted.filter((attempt) => attempt.courseId === courseId)
                const average = scores.length ? Math.round(scores.reduce((sum, attempt) => sum + attempt.score, 0) / scores.length) : 0
                return (
                  <div key={courseId}>
                    <div className="flex items-center justify-between gap-2 text-[0.75rem]">
                      <span className="truncate text-ink-700">{course.title}</span>
                      <span className="tabular text-ink-500">{average}%</span>
                    </div>
                    <Progress value={average} max={100} className="mt-1" />
                  </div>
                )
              })}
            </div>
          </Card>

          <Card>
            <CardHeader title="Recent activity" description="Audited admin operations." action={<Link to="/admin/learning/achievements" className="text-[0.75rem] font-medium text-brand-800 hover:underline">Audit log</Link>} />
            <ul className="divide-y divide-line/70">
              {lms.audit.slice(0, 5).map((event) => (
                <li key={event.id} className="px-5 py-3">
                  <p className="text-[0.8125rem] font-medium text-ink-900">{event.action}</p>
                  <p className="mt-0.5 text-[0.75rem] leading-5 text-ink-500">{event.detail}</p>
                  <p className="mt-1 text-[0.6875rem] text-ink-400">{formatDate(event.at, { day: 'numeric', month: 'short' })} · {event.actor}</p>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>

      <section className="mt-6">
        <SectionTitle
          title="Enrollments and progress"
          description="Every learner, their plan and their learning position."
          action={<Link to="/admin/learning/courses" className="text-[0.75rem] font-medium text-brand-800 hover:underline">Course structure</Link>}
        />
        <Card>
          <TableWrap>
            <THead>
              <TR>
                <TH>Learner</TH>
                <TH>Plan</TH>
                <TH>Enrolled</TH>
                <TH>Completed</TH>
                <TH>Certificates</TH>
                <TH>Points</TH>
                <TH>Latest course</TH>
              </TR>
            </THead>
            <TBody>
              {lms.members.map((member) => {
                const mine = enrollments.filter((enrollment) => enrollment.memberId === member.id)
                const latest = mine[mine.length - 1]
                const course = latest ? lms.courses.find((entry) => entry.id === latest.courseId) : undefined
                const enrollment = course ? enrollmentFor(member.id, course.id) : undefined
                return (
                  <TR key={member.id}>
                    <TD>
                      <span className="block font-medium text-ink-900">{member.name}</span>
                      <span className="text-[0.6875rem] text-ink-400">{member.email}</span>
                    </TD>
                    <TD><Badge tone={member.plan === 'premium' ? 'green' : 'neutral'}>{member.plan}</Badge></TD>
                    <TD className="tabular">{mine.length}</TD>
                    <TD className="tabular">{mine.filter((entry) => entry.completedAt).length}</TD>
                    <TD className="tabular">{lms.certificates.filter((certificate) => certificate.memberId === member.id && certificate.status === 'valid').length}</TD>
                    <TD className="tabular">{pointsFor(member.id).toLocaleString('en-GB')}</TD>
                    <TD>
                      {course ? (
                        <span>
                          <Link to={`/admin/learning/courses/${course.id}`} className="text-ink-800 hover:text-brand-900">{course.title}</Link>
                          <span className="ml-1 text-[0.6875rem] text-ink-400">{courseProgress(course, enrollment)}%</span>
                        </span>
                      ) : (
                        <span className="text-ink-400">No enrollments</span>
                      )}
                    </TD>
                  </TR>
                )
              })}
            </TBody>
          </TableWrap>
        </Card>
      </section>

      <p className="mt-5 text-[0.6875rem] leading-5 text-ink-400">
        All numbers on this page are derived from the local demonstration records. No learner data leaves this browser.
      </p>
    </>
  )
}

export default AdminLearningDashboard
