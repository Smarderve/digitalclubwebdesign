import { useMemo, useState } from 'react'
import { PageHeader } from '../../components/app/primitives'
import { Progress } from '../../components/ui/misc'
import { Select } from '../../components/ui/field'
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
      />

      {/* Summary: one divided strip, not three separate panels. */}
      <dl data-reveal-group className="grid gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-3">
        <div className="bg-surface px-4 py-3.5">
          <dt className="text-[0.75rem] text-ink-500">Unlocked</dt>
          <dd className="mt-1 text-[1.375rem] font-semibold leading-none tabular text-ink-950">
            {unlocked.length}{' '}
            <span className="text-[0.8125rem] font-normal text-ink-400">of {entries.length}</span>
          </dd>
        </div>
        <div className="bg-surface px-4 py-3.5">
          <dt className="text-[0.75rem] text-ink-500">Verified points</dt>
          <dd className="mt-1 text-[1.375rem] font-semibold leading-none tabular text-ink-950">
            {points.toLocaleString('en-GB')}
          </dd>
        </div>
        <div className="bg-surface px-4 py-3.5">
          <dt className="text-[0.75rem] text-ink-500">Club rank</dt>
          <dd className="mt-1 text-[1.375rem] font-semibold leading-none tabular text-ink-950">
            #{rank.rank}{' '}
            <span className="text-[0.8125rem] font-normal text-ink-400">of {rank.total}</span>
          </dd>
        </div>
      </dl>

      {titles.length ? (
        <p className="mt-3 text-[0.75rem] leading-5 text-ink-500">
          <span className="text-ink-400">Titles earned: </span>
          <span className="text-ink-800">{titles.join(' · ')}</span>
        </p>
      ) : null}

      <div className="mt-5 flex flex-wrap items-end justify-between gap-3">
        <label className="text-[0.75rem] font-medium text-ink-600">
          Group
          <Select
            value={group}
            onChange={(event) => setGroup(event.target.value as AchievementGroup | 'All')}
            aria-label="Filter achievements by group"
            className="mt-1 h-8 min-w-[190px] text-[0.75rem]"
          >
            {GROUPS.map((entry) => (
              <option key={entry} value={entry}>
                {entry === 'All' ? 'All groups' : entry}
              </option>
            ))}
          </Select>
        </label>
        <p className="text-[0.75rem] text-ink-500">
          {visible.length} {visible.length === 1 ? 'achievement' : 'achievements'}
        </p>
      </div>

      <ul className="mt-3 divide-y divide-line border-y border-line">
        {visible.map(({ achievement, unlockedAt }) => {
          const current = Math.min(metrics[achievement.metric] ?? 0, achievement.threshold)
          const progress = Math.min(100, Math.round((current / achievement.threshold) * 100))
          return (
            <li key={achievement.id} className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3 py-4">
              <div className="min-w-0 max-w-[62ch]">
                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                  <h3 className={cn('text-[0.875rem] font-semibold', unlockedAt ? 'text-ink-950' : 'text-ink-700')}>
                    {achievement.name}
                  </h3>
                  {unlockedAt ? null : <span className="text-[0.6875rem] text-ink-400">Locked</span>}
                </div>
                <p className="mt-0.5 text-[0.75rem] leading-5 text-ink-500">{achievement.description}</p>
                <div className="mt-2 max-w-[320px]">
                  {unlockedAt ? (
                    <p className="text-[0.6875rem] font-medium text-brand-800">Unlocked {formatDate(unlockedAt)}</p>
                  ) : (
                    <Progress value={progress} max={100} label={`${current} / ${achievement.threshold}`} tone="neutral" />
                  )}
                </div>
              </div>
              <div className="shrink-0 text-right">
                <p className="text-[0.8125rem] font-semibold tabular text-ink-900">+{achievement.points} pts</p>
                <p className="mt-0.5 text-[0.6875rem] capitalize text-ink-400">{achievement.tier}</p>
              </div>
            </li>
          )
        })}
      </ul>

      {visible.length === 0 ? (
        <p className="border-b border-line py-4 text-[0.8125rem] text-ink-500">No achievements in this group.</p>
      ) : null}

      <p className="mt-4 text-[0.6875rem] leading-5 text-ink-400">
        Unlocks are evaluated from the same local demo records used by courses, certificates and the leaderboard. Visiting a
        page never awards points.
      </p>
    </>
  )
}

export default Achievements
