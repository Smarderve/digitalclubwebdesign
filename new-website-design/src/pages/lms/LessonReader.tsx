import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, CheckCircle2, Download, ExternalLink, Lock, MonitorPlay } from '../../components/ui/icons'
import { Alert } from '../../components/ui/misc'
import { Badge } from '../../components/ui/badge'
import { Button, ButtonLink } from '../../components/ui/button'
import { Card, CardBody, CardHeader } from '../../components/ui/card'
import { useToast } from '../../context/ToastContext'
import { LessonKindMeta, LockNote, useLmsLearner } from '../../features/lms/components'
import { courseById, enrollmentFor, lessonAccess, lmsActions, moduleLocked, useLms } from '../../features/lms/store'

export function LessonReader() {
  const { courseId, lessonId } = useParams()
  const learner = useLmsLearner()
  const lms = useLms()
  const { push } = useToast()
  const navigate = useNavigate()
  const [answer, setAnswer] = useState<number | null>(null)
  const [checked, setChecked] = useState(false)

  const course = courseById(courseId)
  const enrollment = course ? enrollmentFor(learner.id, course.id) : undefined
  const located = course
    ? course.modules
        .map((module, moduleIndex) => ({ module, moduleIndex }))
        .map((entry) => ({ ...entry, lesson: entry.module.lessons.find((lesson) => lesson.id === lessonId) }))
        .find((entry) => entry.lesson)
    : undefined

  if (!course || !located?.lesson || !located.lesson) {
    return (
      <Alert tone="danger" title="Lesson not found">
        This lesson is not part of the demonstration catalogue. <Link to="/member/learning/courses" className="underline">Back to courses</Link>
      </Alert>
    )
  }

  const lesson = located.lesson
  const lessonIndexInModule = located.module.lessons.findIndex((entry) => entry.id === lesson.id)
  const flat = course.modules.flatMap((module, moduleIndex) =>
    module.lessons.map((entry) => ({ lesson: entry, module, moduleIndex })),
  )
  const position = flat.findIndex((entry) => entry.lesson.id === lesson.id)
  const previous = position > 0 ? flat[position - 1] : undefined
  const next = position < flat.length - 1 ? flat[position + 1] : undefined
  const access = lessonAccess(course, located.moduleIndex, learner)
  const moduleState = moduleLocked(course, enrollment, located.moduleIndex, learner)
  const blocked = !access.allowed || !moduleState.allowed || !enrollment
  const complete = Boolean(enrollment?.completedLessonIds.includes(lesson.id))

  if (blocked) {
    return (
      <Card>
        <CardHeader
          title={lesson.title}
          description={`Module ${located.moduleIndex + 1} · ${located.module.title}`}
          action={<Badge tone="amber">Locked</Badge>}
        />
        <CardBody className="space-y-4">
          <div className="flex items-start gap-2.5">
            <Lock className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden />
            <div>
              <p className="text-[0.875rem] font-medium text-ink-900">
                {!enrollment ? 'Enrol to open this lesson' : moduleState.reason ?? 'This lesson is locked.'}
              </p>
              <p className="mt-1 text-[0.8125rem] leading-6 text-ink-500">
                {!enrollment
                  ? 'Course progress is tracked per learner, so the course must be joined before lessons open.'
                  : 'The lock explains the requirement; it is not a paywall you can bypass in the browser.'}
              </p>
            </div>
          </div>
          {!enrollment ? (
            <Button
              size="sm"
              onClick={() => {
                const result = lmsActions.enroll(learner.id, course.id)
                push({ tone: result.ok ? 'success' : 'error', title: result.ok ? 'Enrolled' : 'Could not enrol', description: result.message })
              }}
            >
              Enrol in {course.title}
            </Button>
          ) : null}
          <ButtonLink to={`/member/learning/courses/${course.id}`} variant="outline" size="sm">
            Back to course
          </ButtonLink>
        </CardBody>
      </Card>
    )
  }

  const markComplete = () => {
    const result = lmsActions.completeLesson(learner.id, course.id, lesson.id)
    push({ tone: result.ok ? 'success' : 'error', title: result.ok ? 'Lesson complete' : 'Could not save', description: result.message })
    if (result.ok) {
      if (next) navigate(`/member/learning/courses/${course.id}/lessons/${next.lesson.id}`)
      else navigate(`/member/learning/courses/${course.id}`)
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_270px]">
      <div>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-[0.75rem] text-ink-500">
          <Link to={`/member/learning/courses/${course.id}`} className="inline-flex items-center gap-1 text-brand-800 hover:underline">
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden /> {course.title}
          </Link>
          <span>
            Module {located.moduleIndex + 1} · lesson {lessonIndexInModule + 1} of {located.module.lessons.length}
          </span>
        </div>

        <article className="rounded-lg border border-line bg-surface">
          <header className="border-b border-line px-6 py-5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="outline">{located.module.title}</Badge>
              <LessonKindMeta kind={lesson.kind} />
              <span className="text-[0.6875rem] text-ink-400">{lesson.minutes} min</span>
              {complete ? <Badge tone="green">Complete</Badge> : null}
            </div>
            <h1 className="mt-2 text-[1.4rem] font-semibold leading-snug tracking-[-0.01em] text-ink-950">{lesson.title}</h1>
          </header>

          <div className="space-y-4 px-6 py-5">
            {lesson.kind === 'video' ? (
              <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-ink-200 bg-surface-2 px-6 py-10 text-center">
                <MonitorPlay className="h-6 w-6 text-ink-400" aria-hidden />
                <p className="text-[0.8125rem] font-medium text-ink-800">Sample video lesson</p>
                <p className="max-w-[46ch] text-[0.75rem] leading-5 text-ink-500">
                  Video embeds are replaced with this placeholder in the offline demo so no external request is made.
                </p>
              </div>
            ) : null}

            {lesson.notes.map((paragraph, index) => (
              <p key={index} className="max-w-[72ch] text-[0.875rem] leading-7 text-ink-700">
                {paragraph}
              </p>
            ))}

            {lesson.resources.length ? (
              <div className="rounded-md border border-line bg-surface-2/40 p-4">
                <h2 className="text-[0.75rem] font-semibold uppercase tracking-[0.08em] text-ink-400">Resources</h2>
                <ul className="mt-2 space-y-1.5">
                  {lesson.resources.map((resource) => (
                    <li key={resource.label}>
                      {resource.url === '#' ? (
                        <span className="inline-flex items-center gap-1.5 text-[0.8125rem] text-ink-600">
                          <Download className="h-3.5 w-3.5 text-ink-400" aria-hidden />
                          {resource.label}
                        </span>
                      ) : (
                        <a
                          href={resource.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 text-[0.8125rem] text-brand-800 hover:underline"
                        >
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                          {resource.label}
                          <span className="text-[0.6875rem] text-ink-400">({resource.kind})</span>
                        </a>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {lesson.knowledgeCheck ? (
              <section aria-label="Knowledge check" className="rounded-md border border-line p-4">
                <h2 className="text-[0.75rem] font-semibold uppercase tracking-[0.08em] text-ink-400">Knowledge check</h2>
                <p className="mt-2 text-[0.875rem] font-medium text-ink-900">{lesson.knowledgeCheck.prompt}</p>
                <div className="mt-3 space-y-1.5">
                  {lesson.knowledgeCheck.options.map((option, index) => (
                    <label key={option} className="flex cursor-pointer items-start gap-2 text-[0.8125rem] text-ink-700">
                      <input
                        type="radio"
                        name={`check-${lesson.id}`}
                        value={index}
                        checked={answer === index}
                        onChange={() => {
                          setAnswer(index)
                          setChecked(false)
                        }}
                        className="mt-1"
                      />
                      {option}
                    </label>
                  ))}
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <Button size="sm" variant="outline" disabled={answer === null} onClick={() => setChecked(true)}>
                    Check answer
                  </Button>
                  {checked && answer !== null ? (
                    <p className={`text-[0.8125rem] ${answer === lesson.knowledgeCheck.answer ? 'text-brand-800' : 'text-danger'}`}>
                      {answer === lesson.knowledgeCheck.answer ? 'Correct. ' : 'Not quite. '}
                      {lesson.knowledgeCheck.explanation}
                    </p>
                  ) : null}
                </div>
                <p className="mt-2 text-[0.6875rem] text-ink-400">
                  Knowledge checks give feedback only; points come from assessments and practical work.
                </p>
              </section>
            ) : null}
          </div>

          <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-6 py-4">
            <div className="flex flex-wrap items-center gap-2">
              {previous ? (
                <ButtonLink
                  to={`/member/learning/courses/${course.id}/lessons/${previous.lesson.id}`}
                  variant="outline"
                  size="sm"
                  iconLeft={<ArrowLeft className="h-3.5 w-3.5" />}
                >
                  Previous
                </ButtonLink>
              ) : null}
              {next ? (
                <ButtonLink
                  to={`/member/learning/courses/${course.id}/lessons/${next.lesson.id}`}
                  variant="ghost"
                  size="sm"
                  iconRight={<ArrowRight className="h-3.5 w-3.5" />}
                >
                  Next lesson
                </ButtonLink>
              ) : null}
            </div>
            <Button size="sm" onClick={markComplete} disabled={complete} iconLeft={<CheckCircle2 className="h-4 w-4" />}>
              {complete ? 'Completed' : 'Mark lesson complete'}
            </Button>
          </footer>
        </article>
      </div>

      <aside className="space-y-4">
        <Card>
          <CardHeader title="Course progress" />
          <CardBody className="space-y-3">
            <p className="text-[0.75rem] text-ink-500">
              {enrollment.completedLessonIds.length} of {flat.length} lessons complete
            </p>
            <ol className="space-y-1">
              {flat.map((entry) => {
                const done = enrollment.completedLessonIds.includes(entry.lesson.id)
                const active = entry.lesson.id === lesson.id
                return (
                  <li key={entry.lesson.id}>
                    <Link
                      to={`/member/learning/courses/${course.id}/lessons/${entry.lesson.id}`}
                      className={`flex items-start gap-2 rounded-sm px-2 py-1.5 text-[0.75rem] leading-5 ${
                        active ? 'bg-brand-50 font-medium text-brand-900' : 'text-ink-600 hover:bg-surface-2'
                      }`}
                    >
                      <CheckCircle2 className={`mt-0.5 h-3 w-3 shrink-0 ${done ? 'text-brand-600' : 'text-ink-300'}`} aria-hidden />
                      <span className="min-w-0">{entry.lesson.title}</span>
                    </Link>
                  </li>
                )
              })}
            </ol>
          </CardBody>
        </Card>
        <p className="text-[0.6875rem] leading-5 text-ink-400">
          Lesson content is fictional demonstration material. Marking a lesson complete is stored in this browser only.
        </p>
      </aside>
    </div>
  )
}

export default LessonReader
