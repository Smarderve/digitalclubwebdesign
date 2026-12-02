import { useMemo, useState } from 'react'
import { Award, Lock, Trophy } from 'lucide-react'
import { PageHeader } from '../../components/app/primitives'
import { Badge } from '../../components/ui/badge'
import { Progress } from '../../components/ui/misc'
import { cn } from '../../lib/utils'
import { formatDate, useLmsLearner } from '../../features/lms/components'
import { memberAchievements, pointsFor, rankingFor, useLms } from '../../features/lms/store'
import type { AchievementGroup, AchievementMetric } from '../../features/lms/types'

const GROUPS: Array<AchievementGroup | 'All'> = [
  'All',
  'Getting started',
  'Course completion',
  'Certification',
  'Assessment performance',
  'Practical work',
  'Consistency',
  'Challenges',
  'Projects',
  'Community',
  'Advanced milestones',
]

export function Achievements() {
  const learner = useLmsLearner()
  const lms = useLms()
  const [group, setGroup] = useState<AchievementGroup | 'All'>('All')
  const entries = memberAchievements(learner.id)
  const points = pointsFor(learner.id)
  const rank = rankingFor(learner.id)

  const metrics = useMemo<Record<AchievementMetric, number>>(
    () => ({
      courses: lms.enrollments.filter((enrollment) => enrollment.memberId === learner.id && enrollment.completedAt).length,
      certificates: lms.certificates.filter((certificate) => certificate.memberId === learner.id && certificate.status === 'valid').length,
      practicals: lms.submissions.filter((submission) => submission.memberId === learner.id && submission.state === 'passed').length,
      quizzes: lms.warmups.filter((warmup) => warmup.completedBy.includes(learner.id)).length,
      perfect: lms.attempts.filter((attempt) => attempt.memberId === learner.id && attempt.score === 100).length,
      streak: learner.streak,
      competitions: learner.id === 'm1' || learner.id === 'm2' ? 3 : learner.id === 'm3' ? 1 : 0,
      projects: learner.id === 'm1' || learner.id === 'm2' ? 2 : learner.id === 'm4' ? 1 : 0,
      points,
    }),
    [lms, learner, points],
  )

  const visible = group === 'All' ? entries : entries.filter((entry) => entry.achievement.group === group)
  const unlocked = entries.filter((entry) => entry.unlockedAt)
  const titles = unlocked.map((entry) => entry.achievement.title).filter(Boolean)

  return (
    <>
      <PageHeader
        title="Achievements"
        description="Milestones unlocked by verified learning activity. Points are awarded once per achievement."
        breadcrumbs={[{ label: 'Learning hub', to: '/member/learning' }, { label: 'Achievements' }]}
        badge={<Badge tone="green">{unlocked.length} unlocked</Badge>}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-lg border border-line bg-surface p-4">
          <p className="text-[0.6875rem] uppercase tracking-[0.08em] text-ink-400">Unlocked</p>
          <p className="mt-1 text-[1.375rem] font-semibold text-ink-950">
            {unlocked.length} <span className="text-[0.875rem] font-normal text-ink-400">of {entries.length}</span>
          </p>
        </div>
        <div className="rounded-lg border border-line bg-surface p-4">
          <p className="text-[0.6875rem] uppercase tracking-[0.08em] text-ink-400">Verified points</p>
          <p className="mt-1 text-[1.375rem] font-semibold text-ink-950">{points.toLocaleString('en-GB')}</p>
        </div>
        <div className="rounded-lg border border-line bg-surface p-4">
          <p className="text-[0.6875rem] uppercase tracking-[0.08em] text-ink-400">Club rank</p>
          <p className="mt-1 text-[1.375rem] font-semibold text-ink-950">#{rank.rank} <span className="text-[0.875rem] font-normal text-ink-400">of {rank.total}</span></p>
        </div>
      </div>

      {titles.length ? (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-[0.6875rem] font-semibold uppercase tracking-[0.08em] text-ink-400">Titles</span>
          {titles.map((title) => (
            <Badge key={title} tone="dark">{title}</Badge>
          ))}
        </div>
      ) : null}

      <div className="mt-5 flex flex-wrap gap-1.5">
        {GROUPS.map((entry) => {
          const count = entry === 'All' ? entries.length : entries.filter((item) => item.achievement.group === entry).length
          return (
            <button
              key={entry}
              type="button"
              aria-pressed={group === entry}
              onClick={() => setGroup(entry)}
              className={cn(
                'inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-[0.75rem] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-700',
                group === entry ? 'border-ink-900 bg-ink-900 text-white' : 'border-ink-200 bg-surface text-ink-600 hover:bg-ink-50',
              )}
            >
              {entry}
              <span className={cn('tabular text-[0.625rem]', group === entry ? 'text-white/70' : 'text-ink-400')}>{count}</span>
            </button>
          )
        })}
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {visible.map(({ achievement, unlockedAt }) => {
          const progress = Math.min(100, Math.round(((metrics[achievement.metric] ?? 0) / achievement.threshold) * 100))
          return (
            <article
              key={achievement.id}
              className={cn(
                'rounded-lg border bg-surface p-4',
                unlockedAt ? 'border-brand-200' : 'border-line',
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <span
                  className={cn(
                    'flex h-9 w-9 items-center justify-center rounded-full',
                    unlockedAt ? 'bg-brand-50 text-brand-700' : 'bg-ink-50 text-ink-400',
                  )}
                >
                  {unlockedAt ? <Trophy className="h-4 w-4" aria-hidden /> : <Lock className="h-4 w-4" aria-hidden />}
                </span>
                <div className="flex flex-col items-end gap-1">
                  <Badge tone={achievement.tier === 'gold' ? 'amber' : achievement.tier === 'silver' ? 'neutral' : 'outline'}>
                    {achievement.tier}
                  </Badge>
                  <span className="text-[0.6875rem] font-medium text-ink-500">+{achievement.points} pts</span>
                </div>
              </div>
              <h3 className="mt-2 text-[0.875rem] font-semibold text-ink-950">{achievement.name}</h3>
              <p className="mt-0.5 text-[0.75rem] leading-5 text-ink-500">{achievement.description}</p>
              <div className="mt-3">
                {unlockedAt ? (
                  <p className="flex items-center gap-1.5 text-[0.6875rem] font-medium text-brand-800">
                    <Award className="h-3.5 w-3.5" aria-hidden />
                    Unlocked {formatDate(unlockedAt)}
                  </p>
                ) : (
                  <Progress value={progress} max={100} label={`${Math.min(metrics[achievement.metric] ?? 0, achievement.threshold)} / ${achievement.threshold}`} tone="neutral" />
                )}
              </div>
            </article>
          )
        })}
      </div>

      <p className="mt-5 text-[0.6875rem] leading-5 text-ink-400">
        Unlocks are evaluated from the same local demo records used by courses, certificates and the leaderboard. Visiting a
        page never awards points.
      </p>
    </>
  )
}

export default Achievements
