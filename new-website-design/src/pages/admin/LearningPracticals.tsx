import { useState } from 'react'
import { Link } from 'react-router-dom'
import { PageHeader } from '../../components/app/primitives'
import { Badge } from '../../components/ui/badge'
import { Button } from '../../components/ui/button'
import { Card, CardHeader } from '../../components/ui/card'
import { Input } from '../../components/ui/field'
import { Segmented } from '../../components/ui/tabs'
import { EmptyState } from '../../components/ui/misc'
import { useToast } from '../../context/ToastContext'
import { DemoTag, SubmissionBadge, formatDate } from '../../features/lms/components'
import { lmsActions, useLms } from '../../features/lms/store'
import type { PracticalSubmission } from '../../features/lms/types'

const FILTERS = ['queue', 'all', 'passed', 'changes_requested'] as const

export function AdminLearningPracticals() {
  const lms = useLms()
  const { push } = useToast()
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('queue')
  const [openId, setOpenId] = useState<string | null>(null)

  const visible = lms.submissions.filter((submission) => {
    if (filter === 'queue') return submission.state === 'under_review' || submission.state === 'submitted'
    if (filter === 'all') return true
    return submission.state === filter
  })

  return (
    <>
      <PageHeader
        title="Practical submissions"
        description="Review learner work, apply the published rubric and record feedback. Grading is local to the demo."
        breadcrumbs={[{ label: 'Learning management', to: '/admin/learning' }, { label: 'Practical submissions' }]}
      />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Segmented
          label="Submission filter"
          value={filter}
          onChange={(value) => setFilter(value as (typeof FILTERS)[number])}
          options={[
            { value: 'queue', label: 'Review queue', count: lms.submissions.filter((entry) => entry.state === 'under_review' || entry.state === 'submitted').length },
            { value: 'changes_requested', label: 'Changes requested' },
            { value: 'passed', label: 'Passed' },
            { value: 'all', label: 'All', count: lms.submissions.length },
          ]}
        />
        <p className="text-[0.6875rem] text-ink-400">Passing a required practical unlocks certification.</p>
      </div>

      {visible.length ? (
        <div className="space-y-3">
          {visible.map((submission) => {
            const course = lms.courses.find((entry) => entry.id === submission.courseId)
            const member = lms.members.find((entry) => entry.id === submission.memberId)
            const task = course?.practical
            return (
              <Card key={submission.id}>
                <div className="flex flex-wrap items-start justify-between gap-3 px-5 py-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <SubmissionBadge state={submission.state} />
                      <DemoTag />
                      {submission.grade !== undefined ? <Badge tone="neutral">{submission.grade}%</Badge> : null}
                    </div>
                    <p className="mt-1.5 text-[0.875rem] font-medium text-ink-900">{task?.title ?? submission.practicalId}</p>
                    <p className="text-[0.75rem] text-ink-500">
                      {member?.name} · {course?.title} · submitted {formatDate(submission.submittedAt)}
                    </p>
                    <p className="mt-1 text-[0.8125rem] leading-6 text-ink-600">{submission.content}</p>
                    {submission.fileName ? <p className="text-[0.6875rem] text-ink-400">Attached: {submission.fileName}</p> : null}
                    {submission.feedback ? (
                      <p className="mt-2 rounded-sm border border-line bg-surface-2/60 px-3 py-2 text-[0.75rem] leading-5 text-ink-600">
                        {submission.feedback}
                      </p>
                    ) : null}
                  </div>
                  <Button size="sm" variant="outline" onClick={() => setOpenId(openId === submission.id ? null : submission.id)}>
                    {openId === submission.id ? 'Close' : 'Grade'}
                  </Button>
                </div>
                {openId === submission.id ? (
                  <GradingForm
                    submission={submission}
                    criteria={task?.rubric ?? []}
                    onGrade={(result, scores, feedback) => {
                      const outcome = lmsActions.gradeSubmission(submission.id, result, scores, feedback)
                      push({ tone: outcome.ok ? 'success' : 'error', title: outcome.ok ? 'Grading saved' : 'Could not save', description: outcome.message })
                      if (outcome.ok) setOpenId(null)
                    }}
                  />
                ) : null}
              </Card>
            )
          })}
        </div>
      ) : (
        <EmptyState title="Nothing in this view" description="Submissions move here when a learner sends practical work, and leave the queue once graded." />
      )}

      <p className="mt-5 text-[0.6875rem] leading-5 text-ink-400">
        Grading history is retained: a resubmission is a new record, and no earlier feedback is overwritten. File storage is
        simulated; nothing is uploaded.
      </p>
      <p className="mt-2 text-[0.6875rem]">
        <Link to="/admin/learning/certificates" className="text-brand-800 hover:underline">Certificate administration</Link>
      </p>
    </>
  )
}

function GradingForm({
  submission,
  criteria,
  onGrade,
}: {
  submission: PracticalSubmission
  criteria: { label: string; points: number }[]
  onGrade: (result: 'passed' | 'changes_requested' | 'failed', scores: Record<string, number>, feedback: string) => void
}) {
  const [scores, setScores] = useState<Record<string, number>>(submission.rubricScores ?? {})
  const [feedback, setFeedback] = useState(submission.feedback ?? '')
  const total = criteria.reduce((sum, criterion) => sum + criterion.points, 0)
  const awarded = criteria.reduce((sum, criterion) => sum + (scores[criterion.label] ?? 0), 0)
  const percent = total ? Math.round((awarded / total) * 100) : 0

  return (
    <div className="border-t border-line px-5 py-4">
      <p className="text-[0.75rem] font-semibold uppercase tracking-[0.08em] text-ink-400">Rubric</p>
      <div className="mt-2 space-y-2">
        {criteria.map((criterion) => (
          <div key={criterion.label} className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[0.8125rem] text-ink-700">{criterion.label} <span className="text-[0.6875rem] text-ink-400">/ {criterion.points}</span></span>
            <div className="flex items-center gap-2">
              <Input
                type="number"
                min={0}
                max={criterion.points}
                value={scores[criterion.label] ?? ''}
                onChange={(event) => setScores((current) => ({ ...current, [criterion.label]: Math.max(0, Math.min(criterion.points, Number(event.target.value))) }))}
                aria-label={`Score for ${criterion.label}`}
                className="h-8 w-20"
              />
            </div>
          </div>
        ))}
      </div>
      <p className="mt-2 text-[0.75rem] text-ink-600">Awarded {awarded} of {total} points ({percent}%)</p>
      <label className="mt-3 block text-[0.75rem] font-medium text-ink-700">
        Reviewer feedback
        <textarea
          rows={2}
          value={feedback}
          onChange={(event) => setFeedback(event.target.value)}
          placeholder="What was done well and what needs changing"
          className="mt-1 w-full rounded-sm border border-ink-200 bg-surface px-3 py-2 text-[0.8125rem] text-ink-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-100"
        />
      </label>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button size="sm" disabled={!feedback.trim()} onClick={() => onGrade('passed', scores, feedback.trim())}>
          Pass submission
        </Button>
        <Button size="sm" variant="outline" disabled={!feedback.trim()} onClick={() => onGrade('changes_requested', scores, feedback.trim())}>
          Request changes
        </Button>
        <Button size="sm" variant="dangerSoft" disabled={!feedback.trim()} onClick={() => onGrade('failed', scores, feedback.trim())}>
          Fail
        </Button>
      </div>
      <p className="mt-2 text-[0.6875rem] text-ink-400">Feedback is required for every grading decision.</p>
    </div>
  )
}

export default AdminLearningPracticals
