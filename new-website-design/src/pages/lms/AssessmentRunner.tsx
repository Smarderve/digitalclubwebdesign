import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, CheckCircle2, Clock, Lock, TriangleAlert } from '../../components/ui/icons'
import { Alert } from '../../components/ui/misc'
import { StatusText } from '../../components/ui/badge'
import { Button, ButtonLink } from '../../components/ui/button'
import { Card, CardBody, CardHeader } from '../../components/ui/card'
import { useToast } from '../../context/ToastContext'
import { formatDate, useLmsLearner } from '../../features/lms/components'
import { assessmentState, attemptsFor, courseById, enrollmentFor, lmsActions } from '../../features/lms/store'
import type { Assessment, Question } from '../../features/lms/types'

type Answers = Record<string, number | number[] | boolean | string>

export function AssessmentRunner() {
  const { courseId, assessmentId } = useParams()
  const learner = useLmsLearner()
  const { push } = useToast()
  const [answers, setAnswers] = useState<Answers>({})
  const [result, setResult] = useState<{ score: number; passed: boolean } | null>(null)

  const course = courseById(courseId)
  const assessment = course?.assessments.find((entry) => entry.id === assessmentId)
  const enrollment = course ? enrollmentFor(learner.id, course.id) : undefined

  if (!course || !assessment) {
    return (
      <Alert tone="danger" title="Assessment not found">
        This assessment is not part of the demonstration catalogue. <Link to="/member/learning/courses" className="underline">Back to courses</Link>
      </Alert>
    )
  }

  const state = assessmentState(course, assessment, learner, enrollment)
  const history = attemptsFor(learner.id, assessment.id).slice(0, 5)
  const review = result ? null : state.attempts[0]

  if (!state.allowed) {
    return (
      <Card>
        <CardHeader title={assessment.title} description={course.title} action={<StatusText tone="amber">Locked</StatusText>} />
        <CardBody className="space-y-3">
          <p className="flex items-start gap-2 text-[0.875rem] leading-6 text-ink-700">
            <Lock className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden />
            {state.reason ?? 'Complete the required modules first.'}
          </p>
          <ButtonLink to={`/member/learning/courses/${course.id}`} variant="outline" size="sm">
            Back to course
          </ButtonLink>
        </CardBody>
      </Card>
    )
  }

  const submit = () => {
    const outcome = lmsActions.submitAttempt(learner.id, course.id, assessment.id, answers)
    if (!outcome.ok) {
      push({ tone: 'error', title: 'Could not submit', description: outcome.message })
      return
    }
    setResult({ score: outcome.score ?? 0, passed: Boolean(outcome.passed) })
    push({
      tone: outcome.passed ? 'success' : 'info',
      title: outcome.passed ? `Passed with ${outcome.score}%` : `Scored ${outcome.score}%`,
      description: outcome.passed ? 'Result recorded in your demo learning record.' : 'Read the feedback, then retake when attempts allow.',
    })
  }

  if (result) {
    return <ResultView course={course} assessment={assessment} score={result.score} passed={result.passed} answers={answers} />
  }

  if (review && state.remaining === 0) {
    return (
      <div className="space-y-4">
        <Card>
          <CardHeader title={assessment.title} description={course.title} action={<StatusText tone="red">No attempts left</StatusText>} />
          <CardBody className="space-y-3">
            <p className="text-[0.875rem] leading-6 text-ink-700">
              This assessment allows {assessment.attemptLimit} attempts and all of them have been used. The latest result was{' '}
              <strong>{review.score}%</strong> and {review.passed ? 'it passed' : 'it did not pass'}.
            </p>
            <div className="flex gap-2">
              <ButtonLink to={`/member/learning/courses/${course.id}`} size="sm">Back to course</ButtonLink>
              <ButtonLink to="/member/learning/achievements" variant="outline" size="sm">Achievements</ButtonLink>
            </div>
          </CardBody>
        </Card>
        <AttemptHistory history={history} />
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[0.75rem] text-ink-500">
        <Link to={`/member/learning/courses/${course.id}`} className="inline-flex items-center gap-1 text-brand-800 hover:underline">
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden /> {course.title}
        </Link>
        <span className="inline-flex items-center gap-3">
          <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" aria-hidden />{assessment.timeLimitMin} min</span>
          <span>{state.remaining} of {assessment.attemptLimit} attempts left</span>
        </span>
      </div>

      <Card>
        <CardHeader
          title={assessment.title}
          description={`${assessment.questions.length} questions · pass mark ${assessment.passMark}% · ${assessment.kind === 'final' ? 'final assessment' : 'module check'}`}
        />
        <CardBody className="space-y-6">
          {assessment.questions.map((question, index) => (
            <QuestionField
              key={question.id}
              question={question}
              index={index}
              value={answers[question.id]}
              onChange={(value) => setAnswers((current) => ({ ...current, [question.id]: value }))}
            />
          ))}
          <div className="flex flex-wrap items-center gap-3 border-t border-line pt-4">
            <Button onClick={submit} disabled={Object.keys(answers).length === 0}>
              Submit assessment
            </Button>
            <p className="text-[0.6875rem] text-ink-400">
              Answers are graded in this browser. A demo score is recorded once per attempt.
            </p>
          </div>
        </CardBody>
      </Card>

      <AttemptHistory history={history} />
    </div>
  )
}

function QuestionField({
  question,
  index,
  value,
  onChange,
}: {
  question: Question
  index: number
  value: number | number[] | boolean | string | undefined
  onChange: (value: number | number[] | boolean | string) => void
}) {
  return (
    <fieldset>
      <legend className="text-[0.875rem] font-medium leading-6 text-ink-900">
        {index + 1}. {question.prompt}
      </legend>
      <div className="mt-2 space-y-1.5">
        {question.type === 'single' && question.options
          ? question.options.map((option, optionIndex) => (
              <label key={option} className="flex cursor-pointer items-start gap-2 text-[0.8125rem] leading-6 text-ink-700">
                <input
                  type="radio"
                  name={question.id}
                  checked={value === optionIndex}
                  onChange={() => onChange(optionIndex)}
                  className="mt-1"
                />
                {option}
              </label>
            ))
          : null}
        {question.type === 'multi' && question.options
          ? question.options.map((option, optionIndex) => {
              const selected = Array.isArray(value) ? value : []
              return (
                <label key={option} className="flex cursor-pointer items-start gap-2 text-[0.8125rem] leading-6 text-ink-700">
                  <input
                    type="checkbox"
                    checked={selected.includes(optionIndex)}
                    onChange={() =>
                      onChange(
                        selected.includes(optionIndex)
                          ? selected.filter((entry) => entry !== optionIndex)
                          : [...selected, optionIndex],
                      )
                    }
                    className="mt-1"
                  />
                  {option}
                </label>
              )
            })
          : null}
        {question.type === 'boolean' ? (
          <div className="flex gap-4">
            {[
              { label: 'True', value: true },
              { label: 'False', value: false },
            ].map((option) => (
              <label key={option.label} className="flex cursor-pointer items-center gap-2 text-[0.8125rem] text-ink-700">
                <input type="radio" name={question.id} checked={value === option.value} onChange={() => onChange(option.value)} />
                {option.label}
              </label>
            ))}
          </div>
        ) : null}
        {question.type === 'short' ? (
          <input
            value={typeof value === 'string' ? value : ''}
            onChange={(event) => onChange(event.target.value)}
            aria-label={question.prompt}
            placeholder="Type your answer"
            className="h-9 w-full max-w-md rounded-sm border border-ink-200 bg-surface px-3 text-[0.8125rem] text-ink-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-100"
          />
        ) : null}
      </div>
    </fieldset>
  )
}

function AttemptHistory({ history }: { history: ReturnType<typeof attemptsFor> }) {
  if (!history.length) return null
  return (
    <Card>
      <CardHeader title="Attempt history" description="Every attempt is kept; scores are never rewritten." />
      <div className="divide-y divide-line/70">
        {history.map((attempt) => (
          <div key={attempt.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-[0.8125rem]">
            <span className="text-ink-600">{formatDate(attempt.submittedAt, { day: 'numeric', month: 'short', year: 'numeric' })}</span>
            <span className="flex items-center gap-3">
              <span className="tabular font-medium text-ink-900">{attempt.score}%</span>
              <StatusText tone={attempt.passed ? 'green' : 'red'}>{attempt.passed ? 'Passed' : 'Not passed'}</StatusText>
            </span>
          </div>
        ))}
      </div>
    </Card>
  )
}

function ResultView({
  course,
  assessment,
  score,
  passed,
  answers,
}: {
  course: NonNullable<ReturnType<typeof courseById>>
  assessment: Assessment
  score: number
  passed: boolean
  answers: Answers
}) {
  return (
    <div className="space-y-4">
      <Card>
        <CardHeader
          title={passed ? 'Assessment passed' : 'Not passed yet'}
          description={`${assessment.title} · ${course.title}`}
          action={<span className="text-[0.875rem] font-semibold text-ink-900">{score}%</span>}
        />
        <CardBody className="space-y-4">
          <div
            className={`flex items-start gap-2.5 rounded-md border px-4 py-3 ${
              passed ? 'border-brand-200 bg-brand-50/70' : 'border-warning-line bg-warning-soft'
            }`}
          >
            {passed ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" aria-hidden />
            ) : (
              <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden />
            )}
            <div>
              <p className="text-[0.8125rem] font-medium text-ink-900">
                {passed
                  ? 'The result is recorded and counts toward course completion.'
                  : `The pass mark is ${assessment.passMark}%. The attempt is recorded and can be retried according to the attempt limit.`}
              </p>
              <p className="mt-0.5 text-[0.75rem] text-ink-500">
                Demo result only. No real grade, certificate or club record is created.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            {assessment.questions.map((question, index) => {
              const given = answers[question.id]
              const correct = isAnswerCorrect(question, given)
              return (
                <div key={question.id} className="rounded-md border border-line p-4">
                  <p className="text-[0.8125rem] font-medium text-ink-900">
                    {index + 1}. {question.prompt}
                  </p>
                  <p className={`mt-1 text-[0.75rem] font-medium ${correct ? 'text-brand-800' : 'text-danger'}`}>
                    {correct ? 'Correct' : 'Incorrect'}
                  </p>
                  <p className="mt-1 text-[0.8125rem] leading-6 text-ink-600">{question.explanation}</p>
                </div>
              )
            })}
          </div>

          <div className="flex flex-wrap gap-2">
            <ButtonLink to={`/member/learning/courses/${course.id}`} size="sm">
              Back to course
            </ButtonLink>
            <ButtonLink to="/member/learning/certificates" variant="outline" size="sm">
              Certificates
            </ButtonLink>
          </div>
        </CardBody>
      </Card>
    </div>
  )
}

function isAnswerCorrect(question: Question, given: number | number[] | boolean | string | undefined): boolean {
  if (given === undefined) return false
  if (question.type === 'single') return given === question.answer
  if (question.type === 'boolean') return Boolean(given) === question.answer
  if (question.type === 'multi') {
    const a = Array.isArray(given) ? [...given].sort() : []
    const b = Array.isArray(question.answer) ? [...question.answer].sort() : []
    return a.length === b.length && a.every((value, index) => value === b[index])
  }
  const accepted = Array.isArray(question.answer) ? question.answer : []
  return accepted.some((value) => String(value).toLowerCase().trim() === String(given).toLowerCase().trim())
}

export default AssessmentRunner
