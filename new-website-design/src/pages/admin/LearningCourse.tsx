import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Plus } from 'lucide-react'
import { Alert } from '../../components/ui/misc'
import { Badge } from '../../components/ui/badge'
import { Button } from '../../components/ui/button'
import { Card, CardBody, CardHeader } from '../../components/ui/card'
import { Input, Select } from '../../components/ui/field'
import { TBody, TD, TH, THead, TR, TableWrap } from '../../components/ui/table'
import { useToast } from '../../context/ToastContext'
import { AccessBadge, formatDate, statusTone } from '../../features/lms/components'
import { courseById, lmsActions, useLms } from '../../features/lms/store'
import type { AccessKind } from '../../features/lms/types'

export function AdminLearningCourse() {
  const { courseId } = useParams()
  const lms = useLms()
  const { push } = useToast()
  const course = courseById(courseId)
  const [moduleTitle, setModuleTitle] = useState('')
  const [lessonFor, setLessonFor] = useState<string>('')
  const [lessonTitle, setLessonTitle] = useState('')
  const [assessmentTitle, setAssessmentTitle] = useState('')
  const [summary, setSummary] = useState(course?.summary ?? '')

  if (!course) {
    return (
      <Alert tone="danger" title="Course not found">
        <Link to="/admin/learning/courses" className="underline">Back to courses</Link>
      </Alert>
    )
  }

  const enrollments = lms.enrollments.filter((enrollment) => enrollment.courseId === course.id)
  const certificates = lms.certificates.filter((certificate) => certificate.courseId === course.id)

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <Link to="/admin/learning/courses" className="inline-flex items-center gap-1 text-[0.75rem] font-medium text-brand-800 hover:underline">
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden /> All courses
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={statusTone(course.status)}>{course.status}</Badge>
          <AccessBadge access={course.access} />
          {course.status !== 'published' ? (
            <Button
              size="sm"
              onClick={() => {
                const result = lmsActions.setCourseStatus(course.id, 'published')
                push({ tone: result.ok ? 'success' : 'error', title: result.ok ? 'Published' : 'Cannot publish', description: result.message })
              }}
            >
              Publish
            </Button>
          ) : (
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                lmsActions.setCourseStatus(course.id, 'archived')
                push({ tone: 'info', title: 'Course archived', description: 'Certificates and history are preserved.' })
              }}
            >
              Archive
            </Button>
          )}
        </div>
      </div>

      <div className="mb-6">
        <h1 className="text-[1.5rem] font-semibold leading-tight tracking-[-0.01em] text-ink-950">{course.title}</h1>
        <p className="mt-1 max-w-[70ch] text-[0.8125rem] leading-6 text-ink-500">{course.description}</p>
        <p className="mt-1 text-[0.6875rem] text-ink-400">
          {course.category} · {course.difficulty} · {course.hours}h · version {course.version} · updated {formatDate(course.updatedAt)} · owner {course.owner}
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <Card>
            <CardHeader
              title="Curriculum"
              description={`${course.modules.length} modules · ${course.modules.reduce((sum, module) => sum + module.lessons.length, 0)} lessons`}
            />
            <div className="divide-y divide-line/70">
              {course.modules.map((module, moduleIndex) => (
                <div key={module.id} className="px-5 py-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.08em] text-ink-400">Module {moduleIndex + 1}</p>
                      <p className="text-[0.875rem] font-medium text-ink-900">{module.title}</p>
                      <p className="mt-0.5 text-[0.75rem] text-ink-500">{module.summary}</p>
                    </div>
                    <Badge tone="outline">{module.lessons.length} lessons</Badge>
                  </div>
                  <ul className="mt-2 space-y-1 pl-1">
                    {module.lessons.map((lesson, lessonIndex) => (
                      <li key={lesson.id} className="flex flex-wrap items-center justify-between gap-2 text-[0.8125rem] text-ink-700">
                        <span>{lessonIndex + 1}. {lesson.title}</span>
                        <span className="text-[0.6875rem] text-ink-400">{lesson.kind} · {lesson.minutes} min</span>
                      </li>
                    ))}
                    {module.lessons.length === 0 ? <li className="text-[0.75rem] text-ink-400">No lessons yet.</li> : null}
                  </ul>
                </div>
              ))}
              {course.modules.length === 0 ? <p className="px-5 py-4 text-[0.8125rem] text-ink-500">This course has no modules. Add one below before publishing.</p> : null}
            </div>
            <div className="space-y-3 border-t border-line px-5 py-4">
              <div className="flex flex-col gap-2 sm:flex-row">
                <Input value={moduleTitle} onChange={(event) => setModuleTitle(event.target.value)} placeholder="New module title" aria-label="New module title" />
                <Button
                  size="sm"
                  iconLeft={<Plus className="h-3.5 w-3.5" />}
                  onClick={() => {
                    const result = lmsActions.addModule(course.id, moduleTitle)
                    push({ tone: result.ok ? 'success' : 'error', title: result.ok ? 'Module added' : 'Could not add module', description: result.message })
                    if (result.ok) setModuleTitle('')
                  }}
                >
                  Add module
                </Button>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Select value={lessonFor} onChange={(event) => setLessonFor(event.target.value)} aria-label="Module for the new lesson" className="sm:max-w-[220px]">
                  <option value="">Choose module</option>
                  {course.modules.map((module) => (
                    <option key={module.id} value={module.id}>{module.title}</option>
                  ))}
                </Select>
                <Input value={lessonTitle} onChange={(event) => setLessonTitle(event.target.value)} placeholder="New lesson title" aria-label="New lesson title" />
                <Button
                  size="sm"
                  variant="outline"
                  iconLeft={<Plus className="h-3.5 w-3.5" />}
                  disabled={!lessonFor}
                  onClick={() => {
                    const result = lmsActions.addLesson(course.id, lessonFor, lessonTitle)
                    push({ tone: result.ok ? 'success' : 'error', title: result.ok ? 'Lesson added' : 'Could not add lesson', description: result.message })
                    if (result.ok) setLessonTitle('')
                  }}
                >
                  Add lesson
                </Button>
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader title="Assessments" description="Module checks and final assessments, with their attempt rules." />
            <TableWrap>
              <THead>
                <TR>
                  <TH>Assessment</TH>
                  <TH>Type</TH>
                  <TH>Questions</TH>
                  <TH>Pass mark</TH>
                  <TH>Attempts</TH>
                  <TH>Taken</TH>
                </TR>
              </THead>
              <TBody>
                {course.assessments.map((assessment) => (
                  <TR key={assessment.id}>
                    <TD className="font-medium text-ink-900">{assessment.title}</TD>
                    <TD><Badge tone={assessment.kind === 'final' ? 'dark' : 'neutral'}>{assessment.kind}</Badge></TD>
                    <TD className="tabular">{assessment.questions.length}</TD>
                    <TD className="tabular">{assessment.passMark}%</TD>
                    <TD className="tabular">{assessment.attemptLimit}</TD>
                    <TD className="tabular">{lms.attempts.filter((attempt) => attempt.assessmentId === assessment.id).length}</TD>
                  </TR>
                ))}
                {course.assessments.length === 0 ? (
                  <TR><TD colSpan={6} className="text-ink-500">No assessments configured.</TD></TR>
                ) : null}
              </TBody>
            </TableWrap>
            <div className="flex flex-col gap-2 border-t border-line px-5 py-4 sm:flex-row">
              <Input value={assessmentTitle} onChange={(event) => setAssessmentTitle(event.target.value)} placeholder="New module check title" aria-label="New assessment title" />
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  const result = lmsActions.createAssessment(course.id, assessmentTitle, [
                    {
                      id: `${course.id}-new-q1`,
                      type: 'single',
                      prompt: 'Which statement best describes this module?',
                      options: ['A placeholder question', 'A second placeholder', 'A third placeholder', 'A fourth placeholder'],
                      answer: 0,
                      explanation: 'Placeholder questions must be replaced before publication.',
                    },
                  ])
                  push({ tone: result.ok ? 'success' : 'error', title: result.ok ? 'Assessment created' : 'Could not create', description: result.message })
                  if (result.ok) setAssessmentTitle('')
                }}
              >
                Add module check
              </Button>
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Access and certificate" />
            <CardBody className="space-y-3 text-[0.8125rem] text-ink-600">
              <p className="flex items-center justify-between gap-2"><span>Course access</span><AccessBadge access={course.access} /></p>
              <p className="flex items-center justify-between gap-2"><span>Free modules</span><span className="font-medium text-ink-900">{course.freeModules ?? '—'}</span></p>
              <p className="flex items-center justify-between gap-2"><span>Certificate</span><Badge tone={course.certificate === 'premium' ? 'dark' : 'green'}>{course.certificate}</Badge></p>
              <p className="flex items-center justify-between gap-2"><span>Practical required</span><span className="font-medium text-ink-900">{course.practical?.requiredForCertificate ? 'Yes' : 'No'}</span></p>
              <Select
                value={course.access}
                aria-label="Course access type"
                onChange={(event) => {
                  lmsActions.saveCourse({ ...course, access: event.target.value as AccessKind, updatedAt: new Date().toISOString() })
                  push({ tone: 'success', title: 'Access rule updated' })
                }}
              >
                <option value="free">Fully free</option>
                <option value="partial">Partially free</option>
                <option value="premium">Premium only</option>
                <option value="cert-restricted">Free learning · Premium certificate</option>
              </Select>
              <p className="text-[0.6875rem] leading-5 text-ink-400">
                In production these rules are enforced by the server. Here they change the local demo behaviour.
              </p>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Description" />
            <CardBody className="space-y-2">
              <Input value={summary} onChange={(event) => setSummary(event.target.value)} aria-label="Course summary" />
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  lmsActions.saveCourse({ ...course, summary: summary.trim() || course.summary, updatedAt: new Date().toISOString() })
                  push({ tone: 'success', title: 'Course saved' })
                }}
              >
                Save summary
              </Button>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Delivery" />
            <CardBody className="space-y-2 text-[0.8125rem] text-ink-600">
              <p className="flex items-center justify-between gap-2"><span>Enrollments</span><span className="font-medium text-ink-900">{enrollments.length}</span></p>
              <p className="flex items-center justify-between gap-2"><span>Completions</span><span className="font-medium text-ink-900">{enrollments.filter((entry) => entry.completedAt).length}</span></p>
              <p className="flex items-center justify-between gap-2"><span>Certificates issued</span><span className="font-medium text-ink-900">{certificates.length}</span></p>
              <p className="flex items-center justify-between gap-2"><span>Revoked</span><span className="font-medium text-ink-900">{certificates.filter((entry) => entry.status === 'revoked').length}</span></p>
            </CardBody>
          </Card>
        </div>
      </div>

      <p className="mt-5 text-[0.6875rem] leading-5 text-ink-400">
        Curriculum edits are stored in this browser. Published changes never rewrite certificates that were already issued;
        those keep their recorded course version.
      </p>
    </>
  )
}

export default AdminLearningCourse
