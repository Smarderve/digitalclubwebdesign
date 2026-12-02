import { useState } from 'react'
import { PageHeader, MetricRow } from '../../components/app/primitives'
import { Badge } from '../../components/ui/badge'
import { Button } from '../../components/ui/button'
import { Card, CardHeader } from '../../components/ui/card'
import { Input, Select } from '../../components/ui/field'
import { TBody, TD, TH, THead, TR, TableWrap } from '../../components/ui/table'
import { Segmented } from '../../components/ui/tabs'
import { useToast } from '../../context/ToastContext'
import { formatDate } from '../../features/lms/components'
import { lmsActions, pointsFor, useLms } from '../../features/lms/store'

export function AdminLearningAchievements() {
  const lms = useLms()
  const { push } = useToast()
  const [tab, setTab] = useState<'achievements' | 'points' | 'audit'>('achievements')
  const [memberId, setMemberId] = useState(lms.members[0]?.id ?? '')
  const [amount, setAmount] = useState('50')
  const [reason, setReason] = useState('')

  const totalPoints = lms.ledger.reduce((sum, entry) => sum + entry.amount, 0)

  return (
    <>
      <PageHeader
        title="Achievements, points and audit"
        description="One unified ledger powers points, ranks and achievement rewards. Adjustments require a reason."
        breadcrumbs={[{ label: 'Learning management', to: '/admin/learning' }, { label: 'Achievements & points' }]}
      />

      <MetricRow
        items={[
          { label: 'Achievements', value: lms.achievements.length, hint: `${lms.achievements.filter((entry) => entry.active).length} active` },
          { label: 'Unlocks', value: lms.unlocks.length, hint: 'Across demo learners' },
          { label: 'Ledger entries', value: lms.ledger.length, hint: 'Every award and reversal' },
          { label: 'Points in circulation', value: totalPoints.toLocaleString('en-GB'), hint: 'Sum of all ledger entries' },
        ]}
      />

      <div className="mt-4">
        <Segmented
          label="Section"
          value={tab}
          onChange={(value) => setTab(value as 'achievements' | 'points' | 'audit')}
          options={[
            { value: 'achievements', label: 'Achievements', count: lms.achievements.length },
            { value: 'points', label: 'Point ledger', count: lms.ledger.length },
            { value: 'audit', label: 'Audit log', count: lms.audit.length },
          ]}
        />
      </div>

      {tab === 'achievements' ? (
        <Card className="mt-4">
          <TableWrap>
            <THead>
              <TR>
                <TH>Achievement</TH>
                <TH>Group</TH>
                <TH>Criterion</TH>
                <TH>Reward</TH>
                <TH>Unlocked by</TH>
                <TH>Status</TH>
              </TR>
            </THead>
            <TBody>
              {lms.achievements.map((achievement) => (
                <TR key={achievement.id}>
                  <TD>
                    <span className="font-medium text-ink-900">{achievement.name}</span>
                    {achievement.title ? <Badge tone="dark" className="ml-2">{achievement.title}</Badge> : null}
                    <p className="text-[0.6875rem] text-ink-400">{achievement.description}</p>
                  </TD>
                  <TD className="text-[0.75rem] text-ink-600">{achievement.group}</TD>
                  <TD className="text-[0.75rem] text-ink-600">
                    {achievement.metric} ≥ {achievement.threshold}
                  </TD>
                  <TD className="tabular">+{achievement.points}</TD>
                  <TD className="tabular">{lms.unlocks.filter((unlock) => unlock.achievementId === achievement.id).length}</TD>
                  <TD><Badge tone={achievement.active ? 'green' : 'neutral'}>{achievement.active ? 'active' : 'inactive'}</Badge></TD>
                </TR>
              ))}
            </TBody>
          </TableWrap>
        </Card>
      ) : null}

      {tab === 'points' ? (
        <div className="mt-4 grid gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          <Card>
            <CardHeader title="Point transactions" description="Newest first. Reversals keep the original entry." />
            <TableWrap>
              <THead>
                <TR>
                  <TH>Learner</TH>
                  <TH>Amount</TH>
                  <TH>Reason</TH>
                  <TH>Kind</TH>
                  <TH>Date</TH>
                </TR>
              </THead>
              <TBody>
                {lms.ledger.slice(0, 60).map((entry) => {
                  const member = lms.members.find((candidate) => candidate.id === entry.memberId)
                  return (
                    <TR key={entry.id}>
                      <TD className="text-ink-800">{member?.name ?? entry.memberId}</TD>
                      <TD className={`tabular font-medium ${entry.amount < 0 ? 'text-danger' : 'text-ink-900'}`}>
                        {entry.amount > 0 ? '+' : ''}{entry.amount}
                      </TD>
                      <TD className="max-w-[280px] truncate text-[0.75rem] text-ink-600">{entry.reason}</TD>
                      <TD><Badge tone="outline">{entry.kind}</Badge></TD>
                      <TD className="whitespace-nowrap text-[0.6875rem] text-ink-400">{formatDate(entry.createdAt, { day: 'numeric', month: 'short' })}</TD>
                    </TR>
                  )
                })}
              </TBody>
            </TableWrap>
          </Card>

          <div className="space-y-4">
            <Card>
              <CardHeader title="Manual adjustment" description="Audited and reversible." />
              <div className="space-y-3 px-5 py-4">
                <label className="block text-[0.75rem] font-medium text-ink-700">
                  Learner
                  <Select value={memberId} onChange={(event) => setMemberId(event.target.value)} className="mt-1">
                    {lms.members.map((member) => (
                      <option key={member.id} value={member.id}>{member.name}</option>
                    ))}
                  </Select>
                </label>
                <label className="block text-[0.75rem] font-medium text-ink-700">
                  Amount (negative to deduct)
                  <Input type="number" value={amount} onChange={(event) => setAmount(event.target.value)} className="mt-1" />
                </label>
                <label className="block text-[0.75rem] font-medium text-ink-700">
                  Reason
                  <Input value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Why is this adjustment needed?" className="mt-1" />
                </label>
                <Button
                  size="sm"
                  onClick={() => {
                    const result = lmsActions.adjustPoints(memberId, Number(amount), reason)
                    push({ tone: result.ok ? 'success' : 'error', title: result.ok ? 'Adjustment recorded' : 'Could not adjust', description: result.message })
                    if (result.ok) setReason('')
                  }}
                >
                  Record adjustment
                </Button>
                <p className="text-[0.6875rem] leading-5 text-ink-400">
                  Current total for this learner: {pointsFor(memberId).toLocaleString('en-GB')} points. Reversals are new
                  entries, never edits.
                </p>
              </div>
            </Card>

            <Card>
              <CardHeader title="Leaderboard" description="Unified score, no Premium advantage." />
              <ol className="divide-y divide-line/70">
                {lms.members
                  .map((member) => ({ member, points: pointsFor(member.id) }))
                  .sort((a, b) => b.points - a.points)
                  .slice(0, 8)
                  .map((entry, index) => (
                    <li key={entry.member.id} className="flex items-center gap-3 px-5 py-2.5 text-[0.8125rem]">
                      <span className="w-4 text-[0.75rem] tabular text-ink-400">{index + 1}</span>
                      <span className="min-w-0 flex-1 truncate text-ink-800">{entry.member.name}</span>
                      <Badge tone={entry.member.plan === 'premium' ? 'green' : 'neutral'}>{entry.member.plan}</Badge>
                      <span className="tabular text-[0.75rem] font-medium text-ink-900">{entry.points}</span>
                    </li>
                  ))}
              </ol>
            </Card>
          </div>
        </div>
      ) : null}

      {tab === 'audit' ? (
        <Card className="mt-4">
          <CardHeader title="Audit history" description="Consequential operations, newest first." />
          <ul className="divide-y divide-line/70">
            {lms.audit.map((event) => (
              <li key={event.id} className="px-5 py-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[0.8125rem] font-medium text-ink-900">{event.action}</p>
                  <span className="text-[0.6875rem] text-ink-400">{formatDate(event.at, { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                </div>
                <p className="mt-0.5 text-[0.8125rem] leading-6 text-ink-600">{event.detail}</p>
                <p className="mt-0.5 text-[0.6875rem] text-ink-400">{event.actor}</p>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

      <p className="mt-5 text-[0.6875rem] leading-5 text-ink-400">
        Points are awarded only from verified demo events (course completion, assessment pass, practical pass, certificate,
        warmup, achievement). Viewing a page never creates a transaction.
      </p>
    </>
  )
}

export default AdminLearningAchievements
